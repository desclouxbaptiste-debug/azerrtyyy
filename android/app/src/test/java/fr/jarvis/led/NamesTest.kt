package fr.jarvis.led

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class NamesTest {
    @Test fun surnomPropose() {
        assertEquals("jamais", Names.guess("ok jamais"))
        assertEquals("gervais", Names.guess("hé gervais mets la lumière en rouge"))
        assertEquals("jean-louis", Names.guess("jean-louis"))
        assertNull(Names.guess("j'ai acheter des chaussures en solde au marché"))
        assertNull(Names.guess(""))
        assertNull(Names.guess("ok"))
    }

    @Test fun commandeApresLeNom() {
        assertEquals("mets en rouge", Pipeline.afterWake("ok jarvis mets en rouge", setOf("jarvis")))
        assertEquals("rouge", Pipeline.afterWake("ok jamais rouge", setOf("jarvis", "jamais")))
        assertEquals("bleu", Pipeline.afterWake("bleu", setOf("jarvis")))
        assertEquals("rouge", Pipeline.field("{\n  \"text\" : \"rouge\"\n}", "text"))
        assertEquals("bleu ciel", Pipeline.field("{\n  \"partial\" : \"bleu ciel\"\n}", "partial"))
    }
}
