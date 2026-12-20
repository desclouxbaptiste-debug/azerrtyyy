package fr.jarvis.led

/** Mots que les reconnaissances vocales ont le droit d'entendre. */
object Vocab {
    /** Le petit détecteur anglais ne connaît que ces mots. */
    const val WAKE_GRAMMAR = "[\"okay jarvis\", \"hey jarvis\", \"jarvis\", \"[unk]\"]"

    /**
     * Vocabulaire des commandes. Le limiter rend la reconnaissance bien plus fiable.
     * « elle », « eux », « dé » captent « LED » épelé à la française (L-E-D).
     * « oui », « non merci », « c'est tout »… servent à répondre à Jarvis quand il demande « Autre chose ? ».
     */
    val CMD_WORDS = """
        ok okay jarvis hé elle eux dé aide
        mets met mettre la le les led leds lumière lumières lampe ruban en du de des au à et qui un une mode ambiance couleur
        allume allumer rallume éteins éteint éteindre coupe plus moins fort vite lent lentement rapide baisse augmente monte diminue
        fond maximum minimum moitié luminosité intensité vitesse pour cent hasard surprise change autre clair sombre doux
        rouge orange jaune vert verte bleu bleue violet violette rose blanc blanche chaud froid ciel foncé marine nuit pomme sapin
        turquoise cyan indigo mauve lavande lilas magenta fuchsia saumon corail pêche ambre doré citron pastel
        arc multicolore flash clignote respire respiration court tourne comète vague rideau scintille paillettes saute boucle automatique dégradé
        coucher soleil chill détente calme zen romantique veilleuse lecture travail cinéma film océan mer forêt nature feu cheminée fête soirée gaming noël
        oui non merci c'est tout rien ça ira parfait stop laisse tomber
        zéro deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt trente quarante cinquante soixante
    """.trim().split(Regex("\\s+"))
    val CMD_GRAMMAR = (CMD_WORDS + "[unk]").joinToString(",", "[", "]") { "\"$it\"" }
}
