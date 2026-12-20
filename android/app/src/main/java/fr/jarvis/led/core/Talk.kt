package fr.jarvis.led

import kotlin.random.Random

/**
 * Ce que Jarvis répond à voix haute, à la manière d'un majordome :
 * « Oui, monsieur ? », « Bien sûr. Je la mets en rouge. Autre chose, monsieur ? »…
 *
 * Chaque réponse est une [Line] : le texte entier (pour la synthèse vocale du téléphone)
 * et la suite de phrases courtes enregistrées une fois pour toutes (la voix réaliste, voir [catalog]).
 */
object Talk {
    const val SIR = "monsieur"

    /** Une réponse : [text] à lire d'un coup, ou les [clips] enregistrés à jouer l'un après l'autre. */
    class Line(val text: String, val clips: List<String>) {
        constructor(text: String) : this(text, listOf(text))
        override fun toString() = text
    }

    /** Une réponse, et si Jarvis attend ensuite une autre commande (sans redire « OK Jarvis »). */
    class Answer(val line: Line, val listen: Boolean)

    private val HELLO = listOf("Bonjour, $SIR. Je suis à l'écoute.", "Bonsoir, $SIR. Je suis à l'écoute.")
    private val YES = listOf("Oui, $SIR ?", "Je vous écoute, $SIR.", "À votre service, $SIR.")
    private val OK = listOf("Bien sûr.", "Tout de suite.", "Avec plaisir.", "Entendu.", "Oui, bien sûr.")
    private val MORE = listOf("Autre chose, $SIR ?", "Que puis-je faire d'autre, $SIR ?", "Désirez-vous autre chose, $SIR ?")
    private const val UNREACHABLE = "Hélas, $SIR, je n'arrive pas à joindre la lumière."
    private const val PARDON = "Pardon, $SIR ? Je n'ai pas compris."
    private const val SORRY = "Désolé, $SIR, je n'ai pas compris."
    private const val THANKS = "Je vous en prie, $SIR."
    private const val FINE = "Très bien, $SIR."
    private const val DONE = "C'est fait."
    const val SAMPLE = "Voici ma voix, $SIR. Elle vous convient ?"

    fun hello(hour: Int) = Line(HELLO[if (hour in 5..17) 0 else 1])

    /** Quand on l'appelle puis qu'on attend (« Oui, monsieur ? » deux fois sur quatre). */
    fun yes(r: Random = Random) = Line(listOf(YES[0], YES[0], YES[1], YES[2]).random(r))

    /** Après une commande exécutée ; [ask] : propose de continuer (« Autre chose, monsieur ? »). */
    fun done(p: Parsed, connected: Boolean, ask: Boolean = true, r: Random = Random): Line {
        if (!connected) return Line(UNREACHABLE)
        val ok = OK.random(r)
        val more = if (ask) MORE.random(r) else null
        val what = if (p.parts.isEmpty()) DONE else sentence(p.speech)
        val clips = listOf(ok) + (if (p.parts.isEmpty()) listOf(DONE) else p.parts.map(::sentence)) + listOfNotNull(more)
        return Line(listOfNotNull(ok, what, more).joinToString(" "), clips)
    }

    fun pardon() = Line(PARDON)
    fun sorry() = Line(SORRY)
    fun sample() = Line(SAMPLE)

    /** « merci », « non merci », « c'est tout », « oui »… : une réponse polie, ou null si ce n'est pas ça. */
    fun social(text: String): Answer? {
        val t = Parser.norm(text)
        fun has(re: String) = Regex(" (?:$re) ").containsMatchIn(t)
        return when {
            has("merci") -> Answer(Line(THANKS), false)
            has("non|c est tout|rien|ca ira|stop|laisse tomber|parfait") -> Answer(Line(FINE), false)
            has("oui|ok|okay") -> Answer(Line(YES[1]), true)
            else -> null
        }
    }

    /** « je la mets en rouge » → « Je la mets en rouge. » */
    fun sentence(s: String) = s.replaceFirstChar { it.uppercase() } + "."

    /** Toutes les phrases courtes que Jarvis peut dire : ce qu'il faut enregistrer pour sa voix réaliste. */
    fun catalog(): List<String> =
        (HELLO + YES + OK + MORE + listOf(UNREACHABLE, PARDON, SORRY, THANKS, FINE, DONE, SAMPLE) +
            Parser.allParts().map(::sentence)).distinct()

    /** Nom du fichier d'une phrase enregistrée : « À 40 %. » → « a-40-pc ». */
    fun clipName(text: String) =
        Parser.norm(text).trim().replace("%", "pc").replace(' ', '-')
}
