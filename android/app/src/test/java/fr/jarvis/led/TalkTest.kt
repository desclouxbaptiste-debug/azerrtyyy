package fr.jarvis.led

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class TalkTest {
    private fun speech(s: String, st: LedState = LedState()) = Parser.parse(s, st).speech

    @Test fun ceQueJarvisDitQuIlFait() {
        assertEquals("je la mets en rouge", speech("mets la LED en rouge"))
        assertEquals("je la mets en bleu ciel, à 40 %", speech("bleu ciel à quarante pour cent"))
        assertEquals("je lance la respiration en violet", speech("violet qui respire"))
        assertEquals("je lance l'arc-en-ciel", speech("arc en ciel"))
        assertEquals("je passe en ambiance chill", speech("ambiance chill"))
        assertEquals("j'éteins la lumière", speech("éteins la LED"))
        assertEquals("je baisse la lumière à 60 %", speech("baisse la lumière"))
        assertEquals("je mets la lumière à fond", speech("à fond"))
        assertEquals("j'allume la lumière et je la mets en rouge", speech("allume en rouge", LedState().apply { on = false }))
    }

    @Test fun reponsesDeMajordome() {
        val p = Parser.parse("mets la LED en rouge", LedState())
        for (seed in 0..20) {
            val line = Talk.done(p, true, r = Random(seed)).text
            assertTrue(line, line.contains("Je la mets en rouge."))
            assertTrue(line, line.endsWith("monsieur ?"))
            assertFalse(line, Talk.done(p, true, ask = false, r = Random(seed)).text.contains("?"))
            assertTrue(Talk.yes(Random(seed)).text.contains("monsieur"))
        }
        assertTrue(Talk.done(p, false).text.startsWith("Hélas"))
        assertEquals("Bonsoir, monsieur. Je suis à l'écoute.", Talk.hello(21).text)
        assertEquals("Bonjour, monsieur. Je suis à l'écoute.", Talk.hello(9).text)
    }

    @Test fun politesse() {
        assertEquals("Je vous en prie, monsieur.", Talk.social("non merci")!!.line.text)
        assertEquals("Très bien, monsieur.", Talk.social("non c'est tout")!!.line.text)
        assertFalse(Talk.social("c'est tout")!!.listen)
        assertTrue(Talk.social("oui")!!.listen)
        assertNull(Talk.social("rouge"))
        assertNull(Talk.social("elle eux dé"))
    }

    @Test fun phrasesEnregistrees() {
        val all = Talk.catalog()
        // Chaque phrase a son propre fichier
        assertEquals(all.size, all.map(Talk::clipName).toSet().size)
        assertEquals("a-40-pc", Talk.clipName("À 40 %."))
        assertEquals("oui-monsieur", Talk.clipName("Oui, monsieur ?"))
        // Toute réponse à une commande courante se joue avec des phrases du catalogue
        val phrases = listOf("mets la LED en rouge", "bleu ciel à quarante pour cent", "violet qui respire", "bleu ciel qui respire",
            "arc en ciel", "ambiance chill", "éteins", "allume", "baisse la lumière", "à fond", "plus vite", "change de couleur",
            "mode fête", "veilleuse", "rouge à cinquante pour cent", "lumière à trente")
        for (s in phrases) for (seed in 0..5) {
            val line = Talk.done(Parser.parse(s, LedState()), true, r = Random(seed))
            for (c in line.clips) assertTrue("« $s » : $c", c in all)
        }
        // La phrase lue par la synthèse vocale reste naturelle
        assertEquals("je baisse la lumière à 60 %", speech("baisse la lumière"))
        assertEquals(listOf("Je baisse la lumière.", "À 60 %."), Parser.parse("baisse la lumière", LedState()).parts.map(Talk::sentence))
        assertEquals("je lance la respiration en bleu", speech("bleu ciel qui respire"))
    }

    @Test fun voixEnregistreeComplete() {
        // Si la voix réaliste est dans l'appli, toutes les phrases doivent y être, et rien d'autre
        val files = java.io.File("src/main/assets/voice").list()?.map { it.removeSuffix(".mp3") }?.toSet() ?: return
        if (files.isEmpty()) return
        assertEquals(Talk.catalog().map(Talk::clipName).toSet(), files)
    }
}
