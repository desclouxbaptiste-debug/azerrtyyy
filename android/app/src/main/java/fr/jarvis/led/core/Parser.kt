package fr.jarvis.led

import java.text.Normalizer
import kotlin.random.Random

sealed class Action {
    data class Power(val on: Boolean) : Action()
    data class Color(val hue: Int, val sat: Int) : Action()
    data class Brightness(val percent: Int) : Action()
    data class Effect(val id: Int) : Action()
    data class Speed(val percent: Int) : Action()
}

/**
 * Résultat d'une phrase : les commandes à envoyer, un résumé à afficher (vide = pas compris)
 * et ce que Jarvis dit qu'il fait, en morceaux ([parts] : « je la mets en rouge », « à 40 % »)
 * et en une phrase ([speech] : « je la mets en rouge, à 40 % »).
 */
class Parsed(val actions: List<Action>, val summary: String, val parts: List<String> = emptyList()) {
    val speech: String get() = Parser.spoken(parts)
}

/** Comprend les phrases en français : couleurs, effets, ambiances, luminosité, vitesse, marche/arrêt. */
object Parser {
    class Col(val re: String, val name: String, val hue: Int, val sat: Int, val base: String?)
    class Fx(val re: String, val id: Int, val name: String, val say: String, val variant: String? = null)
    class Mood(val re: String, val name: String, val hue: Int = 0, val sat: Int = 100, val bri: Int? = null, val fx: Int? = null)

    // Les noms composés d'abord : « bleu ciel » avant « bleu ».
    val COLORS = listOf(
        Col("blanc chaud", "blanc chaud", 32, 35, "blanc"),
        Col("blanc froid", "blanc froid", 210, 10, "blanc"),
        Col("bleue? ciel", "bleu ciel", 200, 75, "bleu"),
        Col("bleue? clair", "bleu clair", 205, 55, "bleu"),
        Col("bleue? (?:fonce|marine|nuit|roi)", "bleu profond", 235, 100, "bleu"),
        Col("vert (?:clair|pomme|anis)", "vert pomme", 95, 100, "vert"),
        Col("vert (?:fonce|sapin|foret)", "vert sapin", 135, 100, "vert"),
        Col("vert d eau", "vert d'eau", 160, 50, "cyan"),
        Col("rose (?:clair|pale|bonbon|pastel)", "rose pastel", 330, 45, null),
        Col("rouges?", "rouge", 0, 100, "rouge"),
        Col("oranges?", "orange", 22, 100, null),
        Col("jaunes?", "jaune", 52, 100, "jaune"),
        Col("dore(?:e|s|es)?", "doré", 42, 85, "jaune"),
        Col("citron", "citron", 62, 100, "jaune"),
        Col("vert(?:e|s|es)?", "vert", 120, 100, "vert"),
        Col("menthe", "menthe", 150, 60, "vert"),
        Col("turquoise", "turquoise", 172, 100, "cyan"),
        Col("cyan", "cyan", 185, 100, "cyan"),
        Col("bleu(?:e|s|es)?", "bleu", 240, 100, "bleu"),
        Col("indigo", "indigo", 258, 100, "violet"),
        Col("violet(?:te|s|tes)?|pourpre", "violet", 280, 100, "violet"),
        Col("mauve", "mauve", 285, 55, "violet"),
        Col("lavande|lilas", "lavande", 268, 40, "violet"),
        Col("magenta|fuchsia", "fuchsia", 310, 100, "violet"),
        Col("roses?", "rose", 330, 75, null),
        Col("saumon", "saumon", 8, 55, null),
        Col("corail", "corail", 12, 75, "rouge"),
        Col("peche", "pêche", 22, 50, null),
        Col("ambre", "ambre", 35, 100, null),
        Col("blanc(?:he|s|hes)?", "blanc", 0, 0, "blanc"),
    )

    // Variantes d'effets par couleur (numéros des effets de l'appli MR Star)
    private val VAR = mapOf(
        "breathe" to mapOf("rouge" to 48, "vert" to 49, "bleu" to 50, "cyan" to 51, "jaune" to 52, "violet" to 53, "blanc" to 54),
        "run" to mapOf("rouge" to 84, "vert" to 85, "bleu" to 86, "jaune" to 87, "cyan" to 88, "violet" to 89, "blanc" to 90),
        "tail" to mapOf("rouge" to 77, "vert" to 78, "bleu" to 79, "jaune" to 80, "cyan" to 81, "violet" to 82, "blanc" to 83),
        "open" to mapOf("rouge" to 38, "vert" to 39, "bleu" to 40, "jaune" to 41, "cyan" to 42, "violet" to 43, "blanc" to 44),
    )

    val FX = listOf(
        Fx("arc en ciel|arc ciel|multicolore|toutes les couleurs|degrade|fondu", 10, "Arc-en-ciel", "l'arc-en-ciel"),
        Fx("strob\\w*|flash\\w*|clignot\\w*", 7, "Stroboscope", "le stroboscope"),
        Fx("respir\\w*|pulse|pulsation|battement|souffle", 45, "Respiration", "la respiration", "breathe"),
        Fx("chenillard|course|defil\\w*|qui court|qui tourne", 91, "Chenillard", "le chenillard", "run"),
        Fx("trainee|etoile filante|comete", 76, "Comète", "la comète", "tail"),
        Fx("vague|vagues|cascade|riviere", 55, "Vague", "la vague"),
        Fx("rideau|ouverture", 35, "Rideau", "le rideau", "open"),
        Fx("scintill\\w*|paillette\\w*|petill\\w*|etincel\\w*", 26, "Scintillement", "le scintillement"),
        Fx("saut\\w*|sautill\\w*", 4, "Sauts de couleur", "les sauts de couleur"),
        Fx("boucle|automatique|mode auto|demo", 1, "Boucle auto", "la boucle automatique"),
    )

    val MOODS = listOf(
        Mood("coucher de soleil|soleil couchant|sunset", "Coucher de soleil", 16, 100, 60),
        Mood("chill|detente|calme|zen|relax\\w*", "Chill", 265, 70, 40),
        Mood("romanti\\w*|amour|love", "Romantique", 342, 90, 30),
        Mood("nuit|dodo|dormir|veilleuse|sommeil", "Veilleuse", 25, 100, 6),
        Mood("lecture|lire|travail|bosser|etudier|devoirs", "Lecture", 0, 0, 100),
        Mood("cinema|film|serie|netflix", "Cinéma", 232, 100, 12),
        Mood("ocean|mer|plage|piscine", "Océan", 195, 90, 70),
        Mood("foret|nature|jungle", "Forêt", 125, 85, 55),
        Mood("feu|cheminee|braise", "Feu de cheminée", 14, 100, 45),
        Mood("fete|soiree|party|teuf", "Fête", fx = 1),
        Mood("gaming|gamer|jeu video|jeux video|playstation|ps5", "Gaming", bri = 100, fx = 10),
        Mood("noel", "Noël", fx = 58),
    )

    private const val OFF = "eteins|eteint|eteindre|eteignez|eteigne|coupe|off|extinction"
    private const val ON = "allume|allumer|allumez|rallume|on"
    private const val RANDOM = "hasard|surprise|aleatoire|n importe|au pif|change de couleur|autre couleur"

    /** Minuscules, sans accents ni ponctuation, entouré d'espaces pour chercher des mots entiers. */
    fun norm(s: String): String {
        val n = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
        return " " + n.replace("%", " % ").replace(Regex("[^a-z0-9%]+"), " ").trim().replace(Regex("\\s+"), " ") + " "
    }

    private fun has(t: String, re: String) = Regex(" (?:$re) ").containsMatchIn(t)

    /**
     * La couleur dite en dernier : la reconnaissance vocale ajoute parfois un mot parasite
     * avant la vraie couleur (« menthe dé rouge » pour « mets la LED en rouge »).
     * À position égale, le nom composé gagne (« bleu ciel » plutôt que « bleu »).
     */
    private fun findColor(t: String): Col? {
        var best: Col? = null
        var at = -1
        for (c in COLORS) {
            val pos = Regex("(?= (?:${c.re}) )").findAll(t).lastOrNull()?.range?.first ?: continue
            if (pos > at) { best = c; at = pos }
        }
        return best
    }

    // ---------- Nombres dits en lettres (la reconnaissance hors ligne écrit « trente », pas « 30 ») ----------
    private val UNITS = mapOf(
        "zero" to 0, "un" to 1, "une" to 1, "deux" to 2, "trois" to 3, "quatre" to 4, "cinq" to 5, "six" to 6,
        "sept" to 7, "huit" to 8, "neuf" to 9, "dix" to 10, "onze" to 11, "douze" to 12, "treize" to 13,
        "quatorze" to 14, "quinze" to 15, "seize" to 16,
    )
    private val TENS = mapOf("vingt" to 20, "vingts" to 20, "trente" to 30, "quarante" to 40, "cinquante" to 50, "soixante" to 60)

    /** Lit un nombre à partir du mot i : renvoie (valeur, nombre de mots lus), ou (0, 0). */
    private fun readNumber(tk: List<String>, i: Int): Pair<Int, Int> {
        fun at(k: Int) = tk.getOrNull(k) ?: ""
        if (at(i) == "cent") return 100 to 1
        var v = 0
        var j = i
        if (at(i) == "quatre" && at(i + 1).startsWith("vingt")) { v = 80; j = i + 2 }
        else TENS[at(i)]?.let { v = it; j = i + 1 }
        if (v > 0) {
            if (at(j) == "et") {
                val u = UNITS[at(j + 1)]
                if (u == 1 || u == 11) return (v + u) to (j + 2 - i)
            }
            val u = UNITS[at(j)]
            if (u != null) {
                if (u == 10 && (v == 60 || v == 80)) {
                    val u2 = UNITS[at(j + 1)]
                    if (u2 != null && u2 in 7..9) return (v + 10 + u2) to (j + 2 - i)
                    return (v + 10) to (j + 1 - i)
                }
                val ok = if (v == 60 || v == 80) u in 1..16 else u in 1..9
                if (ok) return (v + u) to (j + 1 - i)
            }
            return v to (j - i)
        }
        val u = UNITS[at(i)] ?: return 0 to 0
        if (u == 10) {
            val u2 = UNITS[at(i + 1)]
            if (u2 != null && u2 in 7..9) return (10 + u2) to 2
        }
        // « un » / « une » sont surtout des articles : nombre seulement devant « % »
        if (u == 1 && at(i + 1) != "%") return 0 to 0
        return u to 1
    }

    fun numbersToDigits(t: String): String {
        val tk = t.trim().split(" ").filter { it.isNotEmpty() }
        val out = ArrayList<String>()
        var i = 0
        while (i < tk.size) {
            val (v, used) = readNumber(tk, i)
            if (used > 0) { out += v.toString(); i += used } else { out += tk[i]; i++ }
        }
        return " " + out.joinToString(" ") + " "
    }

    private fun pct(v: Int) = v.coerceIn(1, 100)

    fun parse(raw: String, st: LedState): Parsed {
        var t = norm(raw).replace(" pour cent ", " % ").replace(" pourcent ", " % ").replace(" pourcents ", " % ")
        t = numbersToDigits(t)
        if (has(t, OFF)) return Parsed(listOf(Action.Power(false)), "Lumière éteinte", listOf(OFF_SAY))

        val acts = ArrayList<Action>()
        val done = ArrayList<String>()
        val say = ArrayList<String>()
        var on = st.on
        fun ensureOn() { if (!on) { acts += Action.Power(true); on = true } }

        if (has(t, ON)) { acts += Action.Power(true); on = true; done += "Allumée"; say += ON_SAY }

        // Vitesse des effets
        var speedDone = false
        if (has(t, "plus vite|accelere\\w*|plus rapide|vitesse max\\w*")) {
            acts += Action.Speed(pct(st.speed + 25)); speedDone = true; done += "Plus vite"; say += FASTER
        } else if (has(t, "moins vite|ralenti\\w*|plus lent|plus lentement|vitesse min\\w*")) {
            acts += Action.Speed(pct(st.speed - 25)); speedDone = true; done += "Plus lent"; say += SLOWER
        }

        // Luminosité
        var bri: Int? = null
        val m = Regex(" (\\d{1,3}) % ").find(t)
            ?: Regex(" (?:lumiere|luminosite|intensite|puissance)\\D{0,14}?(\\d{1,3}) ").find(t)
        when {
            m != null -> bri = m.groupValues[1].toInt()
            !speedDone && has(t, "a fond|maximum|max|plein pot|full") -> bri = 100
            !speedDone && has(t, "minimum|au mini|tres faible|tres bas") -> bri = 5
            has(t, "moitie|a moitie") -> bri = 50
            !speedDone && has(t, "plus fort|plus lumineu\\w*|plus de lumiere|augmente\\w*|monte\\w*|plus clair|plus intense") -> bri = st.bri + 20
            !speedDone && has(t, "moins fort|moins lumineu\\w*|baisse\\w*|diminue\\w*|tamise\\w*|plus sombre|plus doux|moins de lumiere|plus faible") -> bri = st.bri - 20
        }

        // Effet, ambiance ou couleur. Une couleur l'emporte sur une ambiance,
        // sauf si on dit « ambiance » ou « mode » (« bleu nuit » est une couleur, « ambiance nuit » non).
        var moodBri = false
        val color = findColor(t)
        var mood = MOODS.firstOrNull { has(t, it.re) }
        if (mood != null && color != null && !has(t, "ambiance|mode")) mood = null
        val col = if (mood != null) null else color
        val fx = FX.firstOrNull { has(t, it.re) }
        if (fx != null) {
            ensureOn()
            val id = if (col?.base != null && fx.variant != null) VAR[fx.variant]?.get(col.base) else null
            if (id != null && col != null) { acts += Action.Effect(id); done += fx.name + " " + col.name; say += "je lance ${fx.say} en ${col.base}" }
            else { acts += Action.Effect(fx.id); done += fx.name; say += "je lance ${fx.say}" }
        } else if (mood != null) {
            ensureOn()
            acts += if (mood.fx != null) Action.Effect(mood.fx) else Action.Color(mood.hue, mood.sat)
            if (mood.bri != null && bri == null) { bri = mood.bri; moodBri = true }
            done += "Ambiance " + mood.name.lowercase()
            say += "je passe en ambiance " + mood.name.lowercase()
        } else if (col != null) {
            ensureOn()
            acts += Action.Color(col.hue, col.sat)
            done += col.name.replaceFirstChar { it.uppercase() }
            say += "je la mets en ${col.name}"
        } else if (has(t, RANDOM)) {
            ensureOn()
            acts += Action.Color(Random.nextInt(360), 100)
            done += "Couleur surprise"
            say += SURPRISE
        }

        if (bri != null) {
            val b = pct(bri)
            acts += Action.Brightness(b)
            done += "luminosité $b %"
            if (!moodBri) {
                if (say.isEmpty()) say += when {
                    b == 100 -> FULL
                    b > st.bri -> BRI_VERBS[0]
                    b < st.bri -> BRI_VERBS[1]
                    else -> BRI_VERBS[2]
                }
                if (say.last() != FULL) say += "à $b %"
            }
        }
        return Parsed(acts, done.joinToString(" · "), say)
    }

    private const val OFF_SAY = "j'éteins la lumière"
    private const val ON_SAY = "j'allume la lumière"
    private const val FASTER = "j'accélère l'effet"
    private const val SLOWER = "je ralentis l'effet"
    private const val SURPRISE = "je choisis une couleur au hasard"
    private const val FULL = "je mets la lumière à fond"
    private val BRI_VERBS = listOf("j'augmente la lumière", "je baisse la lumière", "je règle la lumière")
    /** Les pourcentages enregistrés pour la voix de Jarvis (les autres sont seulement affichés). */
    val SPOKEN_PERCENTS = (5..100 step 5).toList()

    /** « j'allume la lumière » + « je la mets en rouge » + « à 40 % » → « j'allume la lumière et je la mets en rouge, à 40 % ». */
    fun spoken(parts: List<String>): String {
        val out = StringBuilder()
        for ((i, part) in parts.withIndex()) {
            if (i > 0) out.append(if (!part.startsWith("à ")) " et " else if (parts[i - 1] in BRI_VERBS) " " else ", ")
            out.append(part)
        }
        return out.toString()
    }

    /** Tous les morceaux que Jarvis peut dire après une commande (pour enregistrer sa voix). */
    fun allParts(): List<String> {
        val out = ArrayList<String>()
        out += listOf(OFF_SAY, ON_SAY, FASTER, SLOWER, SURPRISE, FULL) + BRI_VERBS
        for (fx in FX) {
            out += "je lance ${fx.say}"
            VAR[fx.variant]?.keys?.forEach { out += "je lance ${fx.say} en $it" }
        }
        MOODS.forEach { out += "je passe en ambiance " + it.name.lowercase() }
        COLORS.forEach { out += "je la mets en ${it.name}" }
        SPOKEN_PERCENTS.forEach { out += "à $it %" }
        return out.distinct()
    }
}
