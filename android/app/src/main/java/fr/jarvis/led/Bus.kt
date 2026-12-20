package fr.jarvis.led

import android.os.Handler
import android.os.Looper

/** État partagé entre le service Jarvis et l'écran ; l'écran se redessine à chaque changement. */
object Bus {
    private val main = Handler(Looper.getMainLooper())
    private val listeners = LinkedHashSet<() -> Unit>()

    @Volatile var state = ""      // ce que fait Jarvis (« Dis « OK Jarvis » », « Oui ? »…)
    @Volatile var heard = ""      // dernière phrase entendue
    @Volatile var reply = ""      // ce que Jarvis a fait
    @Volatile var miss = ""       // ce que Jarvis a entendu la dernière fois qu'il a cru entendre son nom

    fun listen(l: () -> Unit) { listeners += l }
    fun unlisten(l: () -> Unit) { listeners -= l }
    fun changed() { main.post { listeners.toList().forEach { it() } } }
}

/** Surnoms appris : les mots que la reconnaissance française entend quand tu dis « Jarvis ». */
object Names {
    private fun prefs(c: android.content.Context) = c.getSharedPreferences("led", android.content.Context.MODE_PRIVATE)

    fun learned(c: android.content.Context): Set<String> =
        prefs(c).getString("names", "")!!.split(",").filter { it.isNotBlank() }.toSet()

    /**
     * Le mot à proposer comme surnom : celui qui suit « ok » / « hé » (« ok jamais » → « jamais »),
     * ou le premier mot d'une phrase très courte. Rien pour une phrase de conversation.
     */
    fun guess(heard: String): String? {
        val w = heard.trim().split(" ").filter { it.isNotEmpty() }
        val word = when {
            w.size >= 2 && w[0] in setOf("ok", "okay", "hé", "hey", "eh") -> w[1]
            w.size in 1..2 -> w[0]
            else -> return null
        }
        return word.takeIf { it.length >= 3 && it !in setOf("jarvis", "ok", "okay") }
    }

    fun learn(c: android.content.Context, word: String) {
        prefs(c).edit().putString("names", (learned(c) + word).joinToString(",")).apply()
    }

    fun forget(c: android.content.Context) { prefs(c).edit().remove("names").apply() }
}
