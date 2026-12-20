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
            val line = Talk.done(p, true, r = Random(seed))
            assertTrue(line, line.contains("Je la mets en rouge."))
            assertTrue(line, line.endsWith("monsieur ?"))
            assertFalse(line, Talk.done(p, true, ask = false, r = Random(seed)).contains("?"))
            assertTrue(Talk.yes(Random(seed)).contains("monsieur"))
        }
        assertTrue(Talk.done(p, false).startsWith("Hélas"))
        assertEquals("Bonsoir, monsieur. Je suis à l'écoute.", Talk.hello(21))
        assertEquals("Bonjour, monsieur. Je suis à l'écoute.", Talk.hello(9))
    }

    @Test fun politesse() {
        assertEquals("Je vous en prie, monsieur.", Talk.social("non merci")!!.line)
        assertEquals("Très bien, monsieur.", Talk.social("non c'est tout")!!.line)
        assertFalse(Talk.social("c'est tout")!!.listen)
        assertTrue(Talk.social("oui")!!.listen)
        assertNull(Talk.social("rouge"))
        assertNull(Talk.social("elle eux dé"))
    }
}
