package fr.jarvis.led

import kotlin.random.Random

/**
 * Ce que Jarvis répond à voix haute, à la manière d'un majordome :
 * « Oui, monsieur ? », « Bien sûr. Je la mets en rouge. Autre chose, monsieur ? »…
 */
object Talk {
    const val SIR = "monsieur"

    /** Une réponse, et si Jarvis attend ensuite une autre commande (sans redire « OK Jarvis »). */
    class Answer(val line: String, val listen: Boolean)

    fun hello(hour: Int) = (if (hour in 5..17) "Bonjour" else "Bonsoir") + ", $SIR. Je suis à l'écoute."

    /** Quand on l'appelle puis qu'on attend. */
    fun yes(r: Random = Random) = listOf("Oui, $SIR ?", "Oui, $SIR ?", "Je vous écoute, $SIR.", "À votre service, $SIR.").random(r)

    /** Après une commande exécutée ; [ask] : propose de continuer (« Autre chose, monsieur ? »). */
    fun done(p: Parsed, connected: Boolean, ask: Boolean = true, r: Random = Random): String {
        if (!connected) return "Hélas, $SIR, je n'arrive pas à joindre la lumière."
        val ok = listOf("Bien sûr.", "Tout de suite.", "Avec plaisir.", "Entendu.", "Oui, bien sûr.").random(r)
        val what = sentence(p.speech)
        if (!ask) return "$ok $what"
        val more = listOf("Autre chose, $SIR ?", "Que puis-je faire d'autre, $SIR ?", "Désirez-vous autre chose, $SIR ?").random(r)
        return "$ok $what $more"
    }

    fun pardon() = "Pardon, $SIR ? Je n'ai pas compris."
    fun sorry() = "Désolé, $SIR, je n'ai pas compris."

    /** « merci », « non merci », « c'est tout », « oui »… : une réponse polie, ou null si ce n'est pas ça. */
    fun social(text: String): Answer? {
        val t = Parser.norm(text)
        fun has(re: String) = Regex(" (?:$re) ").containsMatchIn(t)
        return when {
            has("merci") -> Answer("Je vous en prie, $SIR.", false)
            has("non|c est tout|rien|ca ira|stop|laisse tomber|parfait") -> Answer("Très bien, $SIR.", false)
            has("oui|ok|okay") -> Answer("Je vous écoute, $SIR.", true)
            else -> null
        }
    }

    private fun sentence(s: String) = if (s.isEmpty()) "C'est fait." else s.replaceFirstChar { it.uppercase() } + "."
}
