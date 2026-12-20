package fr.jarvis.led

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.ToneGenerator
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import org.vosk.Recognizer
import kotlin.concurrent.thread

/**
 * Service au premier plan : Jarvis écoute en permanence, même écran éteint.
 * Le micro alimente [Pipeline] ; les phrases comprises par [Parser] partent à la lumière via [Led].
 */
class JarvisService : Service() {
    companion object {
        @Volatile var running = false
            private set
        private const val STOP = "fr.jarvis.led.STOP"
        private const val CHANNEL = "jarvis"
        private const val ID = 1

        fun start(c: Context) { c.startForegroundService(Intent(c, JarvisService::class.java)) }
        fun stop(c: Context) { c.startService(Intent(c, JarvisService::class.java).setAction(STOP)) }
        fun beepsOn(c: Context) = c.getSharedPreferences("led", MODE_PRIVATE).getBoolean("beeps", true)
    }

    @Volatile private var stopping = false
    private var worker: Thread? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var tones: ToneGenerator? = null
    private val main = Handler(Looper.getMainLooper())

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        Led.init(this)
        getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel(CHANNEL, "Jarvis", NotificationManager.IMPORTANCE_LOW))
        tones = try { ToneGenerator(AudioManager.STREAM_MUSIC, 80) } catch (_: Exception) { null }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == STOP) { stopSelf(); return START_NOT_STICKY }
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID, note("Dis «\u00A0OK Jarvis\u00A0»"), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
            else startForeground(ID, note("Dis «\u00A0OK Jarvis\u00A0»"))
        } catch (_: Exception) {
            // Android refuse de relancer l'écoute sans que l'appli soit ouverte : on s'arrête proprement
            stopSelf()
            return START_NOT_STICKY
        }
        if (worker == null) {
            stopping = false
            wakeLock = (getSystemService(POWER_SERVICE) as PowerManager)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jarvis:ecoute")
                .apply { setReferenceCounted(false); acquire() }
            worker = thread(name = "jarvis") { listen() }
            Led.connectSaved()
        }
        running = true
        Bus.changed()
        return START_STICKY
    }

    override fun onDestroy() {
        stopping = true
        try { worker?.join(1500) } catch (_: InterruptedException) {}
        worker = null
        wakeLock?.release()
        tones?.release()
        running = false
        Bus.state = ""
        Bus.changed()
        super.onDestroy()
    }

    private fun note(text: String): Notification {
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 1, Intent(this, JarvisService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)
        val icon = Icon.createWithResource(this, R.drawable.ic_stat)
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Jarvis écoute")
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(Notification.Action.Builder(icon, "Arrêter", stop).build())
            .build()
    }

    private fun show(state: String) {
        Bus.state = state
        Bus.changed()
        getSystemService(NotificationManager::class.java).notify(ID, note(state))
    }

    private fun tone(type: Int, ms: Int) {
        if (beepsOn(this)) try { tones?.startTone(type, ms) } catch (_: Exception) {}
    }

    @Suppress("DEPRECATION")
    private fun buzz() {
        try { getSystemService(Vibrator::class.java)?.vibrate(VibrationEffect.createOneShot(40, VibrationEffect.DEFAULT_AMPLITUDE)) } catch (_: Exception) {}
    }

    /** Adapte un reconnaisseur Vosk à l'interface [Rec] du pipeline. */
    private class VoskRec(private val r: Recognizer) : Rec {
        override fun accept(data: ShortArray, n: Int) = r.acceptWaveForm(data, n)
        override fun result(): String = r.result
        override fun partial(): String = r.partialResult
        override fun finalResult(): String = r.finalResult
        override fun reset() = r.reset()
        override fun close() = r.close()
    }

    private val events = object : Events {
        override fun wake() {
            Bus.heard = ""
            Bus.miss = ""
            tone(ToneGenerator.TONE_PROP_BEEP, 120)
            buzz()
            show("Oui ? Je t'écoute…")
        }

        override fun idle() = show("Dis «\u00A0OK Jarvis\u00A0»")

        override fun partial(text: String) {
            if (text != Bus.heard) { Bus.heard = text; Bus.changed() }
        }

        override fun command(text: String) = execute(text)

        override fun failed(lastText: String) {
            Bus.heard = lastText
            Bus.reply = if (lastText.isBlank()) "Je n'ai rien entendu" else "Pas compris"
            Bus.changed()
            tone(ToneGenerator.TONE_PROP_NACK, 200)
        }

        override fun miss(heard: String) { if (heard.isNotBlank()) { Bus.miss = heard; Bus.changed() } }
    }

    private fun listen() {
        var rec: AudioRecord? = null
        var pipeline: Pipeline? = null
        try {
            show("Préparation de la voix…")
            val wakeModel = Models.wake(this)
            val cmdModel = Models.cmd(this)
            val rate = Pipeline.RATE
            val minBuf = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
            @Suppress("MissingPermission")
            val r = AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, rate, AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT, maxOf(minBuf, rate * 2))
            rec = r
            if (r.state != AudioRecord.STATE_INITIALIZED) throw IllegalStateException("micro indisponible")
            val p = Pipeline(
                wake = VoskRec(Recognizer(wakeModel, rate.toFloat(), Vocab.WAKE_GRAMMAR)),
                newFree = { VoskRec(Recognizer(cmdModel, rate.toFloat())) },
                newCmd = { VoskRec(Recognizer(cmdModel, rate.toFloat(), Vocab.CMD_GRAMMAR)) },
                names = { Names.learned(this) },
                ev = events,
            )
            pipeline = p
            val buf = ShortArray(Pipeline.CHUNK)
            r.startRecording()
            show("Dis «\u00A0OK Jarvis\u00A0»")
            while (!stopping) {
                val n = r.read(buf, 0, buf.size)
                if (n <= 0) { Thread.sleep(20); continue }
                p.feed(buf.copyOf(n), SystemClock.elapsedRealtime())
            }
        } catch (e: Throwable) {
            Bus.state = "Erreur : ${e.message}"
            Bus.changed()
            main.post { stopSelf() }
        } finally {
            try { rec?.stop() } catch (_: Exception) {}
            rec?.release()
            pipeline?.close()
        }
    }

    private fun execute(text: String): Boolean {
        val p = Parser.parse(text, Led.state)
        if (p.summary.isEmpty()) return false
        Led.apply(p.actions)
        Bus.heard = text
        Bus.reply = p.summary + if (Led.connected) "" else " (lumière pas connectée)"
        Bus.changed()
        tone(ToneGenerator.TONE_PROP_ACK, 150)
        return true
    }
}
