package fr.jarvis.led

import android.content.Context
import android.media.AudioAttributes
import android.os.Bundle
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

/**
 * La voix de Jarvis : la synthèse vocale du téléphone (hors ligne), en français.
 * Pendant qu'il parle, [busy] est vrai : le service n'écoute plus le micro pour ne pas s'entendre.
 */
class Voice(context: Context, private val onReady: (() -> Unit)? = null) {
    companion object {
        private const val TAIL_MS = 300L          // écho de la pièce après la fin de la phrase
        private val MALE = Regex("x-fr[bd]-|smtm\\d|(?<!fe)male", RegexOption.IGNORE_CASE)

        fun talkOn(c: Context) = c.getSharedPreferences("led", Context.MODE_PRIVATE).getBoolean("talk", true)

        /** Durée maximale d'une phrase, au cas où la synthèse ne signale jamais la fin. */
        private fun longest(chars: Int) = 1200L + 95L * chars
    }

    private val prefs = context.getSharedPreferences("led", Context.MODE_PRIVATE)
    @Volatile var ready = false; private set
    /** Vrai si le téléphone a au moins une voix française. */
    @Volatile var french = false; private set
    @Volatile private var quietAt = 0L
    @Volatile private var current = ""
    @Volatile private var currentLen = 0
    @Volatile private var applied: String? = null
    private val count = AtomicInteger()
    private val after = AtomicReference<(() -> Unit)?>(null)
    private val tts = TextToSpeech(context.applicationContext) { status -> if (status == TextToSpeech.SUCCESS) setUp() }

    private fun now() = SystemClock.elapsedRealtime()

    private fun setUp() {
        try {
            tts.setAudioAttributes(AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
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
        (tts.voices ?: emptySet()).filter {
            it.locale.language == "fr" && !it.isNetworkConnectionRequired &&
                TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in (it.features ?: emptySet())
        }.sortedWith(compareBy({ it.locale.country != "FR" }, { !MALE.containsMatchIn(it.name) }, { it.name }))
    } catch (_: Exception) { emptyList() }

    /** Numéro (à partir de 0) de la voix choisie dans [voices]. */
    fun index(): Int {
        val v = voices()
        val name = prefs.getString("voice", null)
        return v.indexOfFirst { it.name == name }.coerceAtLeast(0)
    }

    /** Passe à la voix suivante et renvoie son numéro. */
    fun next(): Int {
        val v = voices()
        if (v.isEmpty()) return 0
        val i = (index() + 1) % v.size
        prefs.edit().putString("voice", v[i].name).apply()
        applyChoice()
        return i
    }

    private fun applyChoice() {
        val v = voices()
        val chosen = v.firstOrNull { it.name == prefs.getString("voice", null) } ?: v.firstOrNull() ?: return
        if (applied == chosen.name) return
        try { tts.voice = chosen; applied = chosen.name } catch (_: Exception) {}
    }

    /**
     * Dit [text] (en coupant la phrase en cours). [then] sera rendu par [takeAfter] une fois la phrase finie.
     * Renvoie false si la voix n'est pas prête.
     */
    fun say(text: String, then: (() -> Unit)? = null): Boolean {
        if (!ready) return false
        applyChoice()   // la voix a pu être changée depuis l'écran
        val id = "jarvis-" + count.incrementAndGet()
        current = id
        currentLen = text.length
        after.set(then)
        quietAt = now() + longest(text.length) + 1500   // la synthèse met parfois un moment à démarrer
        val r = try { tts.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), id) } catch (_: Exception) { TextToSpeech.ERROR }
        if (r != TextToSpeech.SUCCESS) { quietAt = 0L; return false }
        return true
    }

    fun busy(now: Long) = now < quietAt

    /** La suite prévue après la dernière phrase, une seule fois, quand elle est finie. */
    fun takeAfter(now: Long): (() -> Unit)? = if (busy(now)) null else after.getAndSet(null)

    fun shutdown() { try { tts.stop(); tts.shutdown() } catch (_: Exception) {} }
}
