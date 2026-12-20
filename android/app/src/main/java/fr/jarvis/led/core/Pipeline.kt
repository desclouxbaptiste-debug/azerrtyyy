package fr.jarvis.led

/** Une reconnaissance vocale : on lui donne du son, elle rend du texte (au format JSON de Vosk). */
interface Rec {
    fun accept(data: ShortArray, n: Int): Boolean
    fun result(): String
    fun partial(): String
    fun finalResult(): String
    fun reset()
    fun close()
}

/** Ce que l'écoute signale à l'appli. */
interface Events {
    /** Jarvis a entendu son nom : il écoute la commande. */
    fun wake()
    /** Après son nom, la personne s'est tue : elle attend une réponse (« Oui, monsieur ? »). */
    fun ready()
    /** Retour à l'écoute du nom. */
    fun idle()
    /** Début de commande entendu (pour l'afficher pendant qu'on parle). */
    fun partial(text: String)
    /** Une phrase complète : renvoie true si elle a été comprise et exécutée. */
    fun command(text: String): Boolean
    /** Rien de compris avant la fin du délai. */
    fun failed(lastText: String)
    /** Fausse alerte : ce que le français a entendu à la place de « Jarvis ». */
    fun miss(heard: String)
}

/**
 * L'écoute de Jarvis, en trois étapes, sur des morceaux de son de 0,1 s :
 * 1. un petit détecteur (anglais, vocabulaire réduit à « jarvis ») repère un « Jarvis » possible ;
 *    il réagit vite et consomme peu, mais se trompe souvent ;
 * 2. la reconnaissance française libre réécoute la dernière seconde et demie : si elle n'entend pas
 *    « jarvis » (ou un surnom appris) en 2,5 s, c'est une fausse alerte ;
 * 3. la commande est reconnue parmi le vocabulaire des lumières, d'une traite ou après la réponse de Jarvis.
 *
 * Pendant que Jarvis parle, l'appli ne donne plus de son au pipeline (sinon il s'entendrait :
 * « je vous écoute » devient « jaune coupe »), puis rouvre l'écoute avec [listen].
 */
class Pipeline(
    private val wake: Rec,
    private val newFree: () -> Rec,
    private val newCmd: () -> Rec,
    private val names: () -> Set<String>,
    private val ev: Events,
) {
    companion object {
        const val RATE = 16000
        const val CHUNK = RATE / 10
        const val RING = 15
        const val VERIFY_MS = 2500L
        const val COMMAND_MS = 7000L
        /** Silence après le nom au-delà duquel Jarvis répond « Oui ? ». */
        const val ASK_MS = 500L
        /** Après une phrase pas comprise, on attend encore la suite au plus ce temps. */
        const val RETRY_MS = 3000L
        private const val IDLE = 0
        private const val VERIFY = 1
        private const val COMMAND = 2

        /** Lit un champ texte d'un résultat Vosk, par exemple {"text" : "rouge"}. */
        fun field(json: String, key: String): String =
            Regex("\"$key\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"").find(json)?.groupValues?.get(1) ?: ""

        /** Garde ce qui suit le dernier « jarvis » (ou surnom) : c'est la commande. */
        fun afterWake(text: String, names: Set<String>): String {
            val words = text.trim().split(" ").filter { it.isNotEmpty() }
            val i = words.indexOfLast { it in names }
            return if (i >= 0) words.drop(i + 1).joinToString(" ") else text.trim()
        }

        private val WAKE_WORD = Regex("\\bjarvis\\b")

        /** Volume moyen d'un morceau de son. */
        fun level(chunk: ShortArray): Double {
            var sum = 0.0
            for (v in chunk) sum += v.toDouble() * v
            return if (chunk.isEmpty()) 0.0 else Math.sqrt(sum / chunk.size)
        }
    }

    private var phase = IDLE
    private var since = 0L
    private var deadline = 0L
    private var askAt = 0L        // moment où répondre « Oui ? » si rien n'est dit (0 = non)
    private val quiet = ArrayDeque<Double>()   // volume des dernières secondes au repos : le bruit de fond
    private var loudRun = 0
    private var sawQuiet = false
    private var lastText = ""
    private var current = setOf("jarvis")
    private val ring = ArrayDeque<ShortArray>()
    private val pending = ArrayList<String>()
    private val freeHeard = ArrayList<String>()   // ce que le français a entendu pendant la vérification
    private var free: Rec? = null
    private var cmd: Rec? = null

    fun feed(chunk: ShortArray, now: Long) {
        when (phase) {
            IDLE -> listenForName(chunk, now)
            VERIFY -> verify(chunk, now)
            COMMAND -> command(chunk, now)
        }
    }

    /** On parle si le son dépasse nettement le bruit de fond. */
    private fun speaking(chunk: ShortArray): Boolean {
        val floor = quiet.sorted().getOrNull(quiet.size / 5) ?: 0.0
        return level(chunk) > maxOf(floor * 3, 250.0)
    }

    private fun listenForName(chunk: ShortArray, now: Long) {
        quiet.addLast(level(chunk))
        while (quiet.size > 50) quiet.removeFirst()
        ring.addLast(chunk)
        while (ring.size > RING) ring.removeFirst()
        val final = wake.accept(chunk, chunk.size)
        val heard = if (final) field(wake.result(), "text") else field(wake.partial(), "partial")
        if (!WAKE_WORD.containsMatchIn(heard)) return
        wake.reset()
        current = setOf("jarvis") + names()
        val f = newFree()
        val c = newCmd()
        for (b in ring) { f.accept(b, b.size); c.accept(b, b.size) }
        ring.clear()
        free = f
        cmd = c
        pending.clear()
        freeHeard.clear()
        lastText = ""
        phase = VERIFY
        since = now
    }

    private fun verify(chunk: ShortArray, now: Long) {
        val f = free ?: return
        val c = cmd ?: return
        val finalFree = f.accept(chunk, chunk.size)
        if (c.accept(chunk, chunk.size)) pending += field(c.result(), "text")
        val heard = if (finalFree) field(f.result(), "text").also { if (it.isNotBlank()) freeHeard += it }
            else field(f.partial(), "partial")
        if (heard.split(" ").any { it in current }) {
            f.close()
            free = null
            phase = COMMAND
            deadline = now + COMMAND_MS
            ev.wake()
            // La commande a peut-être déjà été dite d'une traite (« OK Jarvis, mets en rouge »)
            val said = pending.toList()
            pending.clear()
            for (p in said) if (tryCommand(afterWake(p, current))) { finish(); return }
            // Si on parle encore après le nom, pas de « Oui ? » : la commande arrive
            val talking = said.any { afterWake(it, current).isNotBlank() } ||
                afterWake(field(c.partial(), "partial"), current).isNotBlank()
            askAt = if (talking) 0L else now + ASK_MS
            loudRun = 0
            sawQuiet = false
        } else if (now - since > VERIFY_MS) {
            val rest = field(f.finalResult(), "text")
            ev.miss((freeHeard + rest).filter { it.isNotBlank() }.joinToString(" "))
            reset()
        }
    }

    private fun command(chunk: ShortArray, now: Long) {
        val c = cmd ?: return
        val final = c.accept(chunk, chunk.size)
        val timeUp = now > deadline
        if (final || timeUp) {
            val text = afterWake(field(if (final) c.result() else c.finalResult(), "text"), current)
            if (tryCommand(text)) { finish(); return }
            if (timeUp) { ev.failed(lastText); finish(); return }
            if (text.isNotBlank()) { askAt = 0L; deadline = minOf(deadline, now + RETRY_MS) }
        } else {
            val p = afterWake(field(c.partial(), "partial"), current)
            if (p.isNotBlank()) { askAt = 0L; ev.partial(p) }
        }
        if (askAt > 0) {
            // On parle encore après le nom (la fin de « Jarvis » ne compte pas) : pas de « Oui ? »
            if (speaking(chunk)) { loudRun++; if (sawQuiet || loudRun >= 3) askAt = 0L }
            else { loudRun = 0; sawQuiet = true }
        }
        if (askAt in 1..now) { askAt = 0L; ev.ready() }
    }

    /** Écoute une commande tout de suite, sans « OK Jarvis » (après « Oui, monsieur ? » ou « Autre chose ? »). */
    fun listen(now: Long) {
        free?.close(); free = null
        cmd?.close(); cmd = newCmd()
        current = setOf("jarvis") + names()
        pending.clear()
        lastText = ""
        askAt = 0L
        phase = COMMAND
        deadline = now + COMMAND_MS
    }

    private fun tryCommand(text: String): Boolean {
        if (text.isBlank()) return false
        lastText = text
        return ev.command(text)
    }

    private fun finish() {
        reset()
        ev.idle()
    }

    private fun reset() {
        free?.close(); free = null
        cmd?.close(); cmd = null
        pending.clear()
        askAt = 0L
        wake.reset()
        phase = IDLE
    }

    fun close() {
        reset()
        wake.close()
    }
}
