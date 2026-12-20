package fr.jarvis.led

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

/**
 * La voix de Jarvis, au choix :
 * - la voix réaliste : des phrases courtes enregistrées une fois (dossier assets/voice, voir [Talk.catalog]),
 *   jouées l'une après l'autre ;
 * - une voix française de la synthèse vocale du téléphone (hors ligne).
 * Pendant qu'il parle, [busy] est vrai : le service n'écoute plus le micro pour ne pas s'entendre.
 */
class Voice(context: Context, private val onReady: (() -> Unit)? = null) {
    companion object {
        /** Nom de la voix enregistrée dans les réglages. */
        const val HD = "jarvis-hd"
        private const val TAIL_MS = 300L          // écho de la pièce après la fin de la phrase
        private const val GAP_MS = 90L            // respiration entre deux phrases enregistrées
        private val MALE = Regex("x-fr[bd]-|smtm\\d|(?<!fe)male", RegexOption.IGNORE_CASE)

        fun talkOn(c: Context) = c.getSharedPreferences("led", Context.MODE_PRIVATE).getBoolean("talk", true)

        /** Durée maximale d'une phrase, au cas où la fin ne serait jamais signalée. */
        private fun longest(chars: Int) = 1200L + 95L * chars
    }

    private val app = context.applicationContext
    private val prefs = app.getSharedPreferences("led", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val attrs = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANT)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()

    /** Les phrases enregistrées présentes dans l'appli (noms de [Talk.clipName]). */
    val clips: Set<String> = try {
        app.assets.list("voice")?.filter { it.endsWith(".mp3") }?.map { it.removeSuffix(".mp3") }?.toSet() ?: emptySet()
    } catch (_: Exception) { emptySet() }
    val hd get() = clips.isNotEmpty()

    /** La synthèse vocale du téléphone est prête. */
    @Volatile var ready = false; private set
    /** Le téléphone a au moins une voix française. */
    @Volatile var french = false; private set
    @Volatile private var ttsOk = false        // la synthèse a démarré
    @Volatile private var quietAt = 0L
    @Volatile private var current = ""
    @Volatile private var currentLen = 0
    @Volatile private var applied: String? = null
    private var player: MediaPlayer? = null     // seulement sur le fil principal
    private val count = AtomicInteger()
    private val after = AtomicReference<(() -> Unit)?>(null)
    private val tts = TextToSpeech(app) { status -> if (status == TextToSpeech.SUCCESS) setUp() else { ready = true; onReady?.invoke() } }

    private fun now() = SystemClock.elapsedRealtime()

    private fun setUp() {
        ttsOk = true
        try {
            tts.setAudioAttributes(attrs)
            tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String?) { if (id == current) quietAt = now() + longest(currentLen) }
                override fun onDone(id: String?) { if (id == current) quietAt = now() + TAIL_MS }
                @Deprecated("Deprecated in Java")
                override fun onError(id: String?) { if (id == current) quietAt = now() + TAIL_MS }
                override fun onError(id: String?, errorCode: Int) { if (id == current) quietAt = now() + TAIL_MS }
            })
            tts.setPitch(0.92f)
            tts.setSpeechRate(1.0f)
            val lang = tts.setLanguage(Locale.FRANCE)
            french = voices().isNotEmpty() || lang >= TextToSpeech.LANG_AVAILABLE
            applyChoice()
        } catch (_: Exception) {}
        ready = true
        onReady?.invoke()
    }

    /** Les voix françaises installées sur le téléphone, les voix d'homme de France d'abord. */
    fun voices(): List<android.speech.tts.Voice> = try {
        if (!ttsOk) emptyList()
        else (tts.voices ?: emptySet()).filter {
            it.locale.language == "fr" && !it.isNetworkConnectionRequired &&
                TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in (it.features ?: emptySet())
        }.sortedWith(compareBy({ it.locale.country != "FR" }, { !MALE.containsMatchIn(it.name) }, { it.name }))
    } catch (_: Exception) { emptyList() }

    /** Les voix au choix : la voix enregistrée d'abord, puis celles du téléphone. */
    fun options(): List<String> = (if (hd) listOf(HD) else emptyList()) + voices().map { it.name }

    /** La voix choisie (par défaut la première de [options]). */
    fun choice(): String {
        val o = options()
        return prefs.getString("voice", null)?.takeIf { it in o } ?: o.firstOrNull() ?: ""
    }

    fun index() = options().indexOf(choice()).coerceAtLeast(0)
    fun usingHd() = hd && choice() == HD

    /** Jarvis peut parler : voix enregistrée, ou voix française du téléphone. */
    fun canSpeak() = usingHd() || (ready && french)

    /** Passe à la voix suivante et renvoie son numéro. */
    fun next(): Int {
        val o = options()
        if (o.isEmpty()) return 0
        val i = (index() + 1) % o.size
        prefs.edit().putString("voice", o[i]).apply()
        applyChoice()
        return i
    }

    private fun applyChoice() {
        if (!ttsOk) return
        val v = voices()
        val chosen = v.firstOrNull { it.name == choice() } ?: v.firstOrNull() ?: return
        if (applied == chosen.name) return
        try { tts.voice = chosen; applied = chosen.name } catch (_: Exception) {}
    }

    /** Les fichiers à jouer pour [line], ou null s'il manque une phrase (la voix du téléphone dit alors tout). */
    private fun recorded(line: Talk.Line): List<String>? {
        val out = ArrayList<String>()
        for (c in line.clips) {
            val name = Talk.clipName(c)
            if (name in clips) out += name
            else if (!c.startsWith("À ")) return null   // un pourcentage pas enregistré : on le saute
        }
        return out.takeIf { it.isNotEmpty() }
    }

    /**
     * Dit [line] (en coupant la phrase en cours). [then] sera rendu par [takeAfter] une fois la phrase finie.
     * Renvoie false si Jarvis ne peut pas parler.
     */
    fun say(line: Talk.Line, then: (() -> Unit)? = null): Boolean {
        val files = if (usingHd()) recorded(line) else null
        val phone = ready && french
        if (files == null && !phone) return false
        val id = "jarvis-" + count.incrementAndGet()
        current = id
        currentLen = line.text.length
        after.set(then)
        quietAt = now() + longest(line.text.length) + 1500   // le son met parfois un moment à démarrer
        if (files != null) {
            if (phone) try { tts.stop() } catch (_: Exception) {}
            main.post { play(id, files, 0) }
            return true
        }
        main.post { stopPlayer() }
        applyChoice()   // la voix a pu être changée depuis l'écran
        val r = try { tts.speak(line.text, TextToSpeech.QUEUE_FLUSH, Bundle(), id) } catch (_: Exception) { TextToSpeech.ERROR }
        if (r != TextToSpeech.SUCCESS) { quietAt = 0L; return false }
        return true
    }

    private fun stopPlayer() {
        try { player?.release() } catch (_: Exception) {}
        player = null
    }

    /** Joue les phrases enregistrées l'une après l'autre (sur le fil principal). */
    private fun play(id: String, files: List<String>, i: Int) {
        if (id != current) return
        stopPlayer()
        if (i >= files.size) { quietAt = now() + TAIL_MS; return }
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(attrs)
            app.assets.openFd("voice/${files[i]}.mp3").use { mp.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
            mp.setOnCompletionListener { main.postDelayed({ play(id, files, i + 1) }, GAP_MS) }
            mp.setOnErrorListener { _, _, _ -> main.post { play(id, files, i + 1) }; true }
            mp.prepare()
            player = mp
            quietAt = now() + mp.duration + 1500
            mp.start()
        } catch (_: Exception) {
            play(id, files, i + 1)
        }
    }

    fun busy(now: Long) = now < quietAt

    /** La suite prévue après la dernière phrase, une seule fois, quand elle est finie. */
    fun takeAfter(now: Long): (() -> Unit)? = if (busy(now)) null else after.getAndSet(null)

    fun shutdown() {
        current = ""
        main.post { stopPlayer() }
        try { tts.stop(); tts.shutdown() } catch (_: Exception) {}
    }
}
