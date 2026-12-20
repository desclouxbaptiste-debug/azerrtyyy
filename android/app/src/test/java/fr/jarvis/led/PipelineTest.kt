package fr.jarvis.led

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Le pipeline avec de faux reconnaisseurs : chaque morceau de son porte un mot (ou du silence). */
class PipelineTest {
    private val words = listOf("", "ok", "jarvis", "rouge", "bleu", "zut", "mets", "en")

    private inner class FakeRec(private val wake: Boolean) : Rec {
        private val heard = ArrayList<String>()
        private var last = ""
        override fun accept(data: ShortArray, n: Int): Boolean {
            val w = words[data[0].toInt()]
            if (w.isNotEmpty()) { heard += w; return false }
            if (wake || heard.isEmpty()) return false
            last = heard.joinToString(" "); heard.clear(); return true
        }
        override fun result() = "{\"text\" : \"$last\"}"
        override fun partial() = "{\"partial\" : \"${heard.joinToString(" ")}\"}"
        override fun finalResult() = "{\"text\" : \"${heard.joinToString(" ")}\"}".also { heard.clear() }
        override fun reset() { heard.clear() }
        override fun close() {}
    }

    private val log = ArrayList<String>()
    private var t = 0L
    private val p = Pipeline(FakeRec(true), { FakeRec(false) }, { FakeRec(false) }, { emptySet() }, object : Events {
        override fun wake() { log += "wake@$t" }
        override fun ready() { log += "ready@$t" }
        override fun idle() { log += "idle" }
        override fun partial(text: String) {}
        override fun command(text: String) = (text in setOf("rouge", "bleu", "mets en rouge")).also { if (it) log += "cmd:$text@$t" }
        override fun failed(lastText: String) { log += "failed:$lastText@$t" }
        override fun miss(heard: String) { log += "miss:$heard" }
    })

    private fun say(vararg w: String) = w.forEach { feed(words.indexOf(it)) }
    private fun silence(chunks: Int) = repeat(chunks) { feed(0) }
    // Un mot = du son fort ; le premier échantillon dit quel mot c'est
    private fun feed(i: Int) {
        val chunk = ShortArray(Pipeline.CHUNK) { if (i == 0) 0 else 2000 }
        chunk[0] = i.toShort()
        p.feed(chunk, t); t += 100
    }

    @Test fun pauseApresLeNomPuisReponse() {
        say("ok", "jarvis"); silence(8)
        assertEquals("wake@200", log[0])
        assertEquals("ready@700", log[1])   // 0,5 s de silence après le nom → « Oui, monsieur ? »
        // Jarvis a parlé (micro coupé), puis l'appli rouvre l'écoute
        t += 1500
        p.listen(t)
        say("mets", "en", "rouge"); silence(2)
        assertTrue(log.toString(), log.any { it.startsWith("cmd:mets en rouge") })
    }

    @Test fun petitePauseApresLeNomPasDeOui() {
        // « OK Jarvis, … mets en rouge » : la reconnaissance n'a pas encore écrit « mets », mais on entend parler
        val chunk = ShortArray(Pipeline.CHUNK) { 2000 }   // du son sans mot reconnu
        silence(20)   // le calme de la pièce avant qu'on parle
        say("ok", "jarvis"); silence(2)
        repeat(3) { p.feed(chunk.copyOf().also { it[0] = 0 }, t); t += 100 }
        silence(6)
        assertTrue(log.toString(), log.none { it.startsWith("ready") })
    }

    @Test fun dUneTraitePasDeOui() {
        say("ok", "jarvis", "rouge"); silence(10)
        assertEquals(listOf("wake@200", "cmd:rouge@300", "idle"), log)
    }

    @Test fun autreChoseSansRedireLeNom() {
        say("ok", "jarvis", "rouge"); silence(3)
        t += 3000
        p.listen(t)   // « Autre chose, monsieur ? »
        say("bleu"); silence(2)
        assertTrue(log.toString(), log.any { it.startsWith("cmd:bleu") })
        // Puis le silence : Jarvis abandonne au bout de 7 s
        log.clear()
        t += 1000
        p.listen(t)
        silence(75)
        assertTrue(log.toString(), log.any { it.startsWith("failed:") })
    }

    @Test fun phrasePasCompriseAbandonPlusVite() {
        say("ok", "jarvis", "zut"); silence(40)
        val failed = log.first { it.startsWith("failed:zut") }
        assertTrue(failed, failed.substringAfter("@").toLong() <= 300 + 100 + Pipeline.RETRY_MS + 200)
        assertTrue(log.none { it.startsWith("ready") })
    }
}
