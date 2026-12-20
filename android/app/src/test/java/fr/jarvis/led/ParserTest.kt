package fr.jarvis.led

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ParserTest {
    private fun run(s: String, st: LedState = LedState()) = Parser.parse(s, st)

    @Test fun couleurs() {
        assertEquals(listOf(Action.Color(0, 100)), run("mets la LED en rouge").actions)
        assertEquals(listOf(Action.Color(200, 75)), run("bleu ciel").actions)
        assertEquals(listOf(Action.Color(32, 35)), run("blanc chaud").actions)
        assertEquals("Vert", run("mets les LED en verte").summary)
    }

    @Test fun nombresEnLettres() {
        assertEquals(" 30 % ", Parser.numbersToDigits(" trente % "))
        assertEquals(" 75 ", Parser.numbersToDigits(" soixante quinze "))
        assertEquals(" 99 ", Parser.numbersToDigits(" quatre vingt dix neuf "))
        assertEquals(" 21 ", Parser.numbersToDigits(" vingt et un "))
        assertEquals(" 17 ", Parser.numbersToDigits(" dix sept "))
        assertEquals(" mets une couleur ", Parser.numbersToDigits(" mets une couleur "))
        assertEquals(listOf(Action.Color(200, 75), Action.Brightness(40)), run("bleu ciel à quarante pour cent").actions)
        assertEquals(listOf(Action.Brightness(30)), run("luminosité trente").actions)
        assertEquals(listOf(Action.Brightness(100)), run("cent pour cent").actions)
    }

    @Test fun effetsEtAmbiances() {
        assertEquals(listOf(Action.Effect(53)), run("violet qui respire").actions)
        assertEquals(listOf(Action.Effect(10)), run("arc-en-ciel").actions)
        assertEquals(listOf(Action.Effect(84)), run("rouge qui court").actions)
        assertEquals(listOf(Action.Color(265, 70), Action.Brightness(40)), run("ambiance chill").actions)
        assertEquals(listOf(Action.Effect(1)), run("mode fête").actions)
        assertEquals(listOf(Action.Effect(58)), run("ambiance de Noël").actions)
    }

    @Test fun marcheArretEtReglages() {
        assertEquals(listOf(Action.Power(false)), run("éteins la LED").actions)
        val off = LedState().apply { on = false }
        assertEquals(listOf(Action.Power(true), Action.Color(120, 100)), run("allume en vert", off).actions)
        assertEquals(listOf(Action.Power(true), Action.Color(0, 100)), run("rouge", off).actions)
        assertEquals(listOf(Action.Brightness(60)), run("baisse la lumière").actions)
        assertEquals(listOf(Action.Brightness(100)), run("à fond").actions)
        assertEquals(listOf(Action.Speed(75)), run("plus vite").actions)
    }

    /** Phrases telles que la reconnaissance vocale hors ligne les a vraiment transcrites pendant les essais. */
    @Test fun transcriptionsReelles() {
        assertEquals(listOf(Action.Color(0, 100)), run("okay jarvis met la le dé rouge").actions)
        assertEquals(listOf(Action.Color(0, 100)), run("ok jarvis menthe dé rouge").actions)
        assertEquals(listOf(Action.Color(330, 75)), run("mets les elle dodo rose").actions)
        assertEquals(listOf(Action.Color(120, 100)), run("mets noël des vert").actions)
        assertEquals(listOf(Action.Color(200, 75), Action.Brightness(40)), run("bleue ciel quarante pour cent").actions)
        assertEquals(listOf(Action.Effect(10)), run("arc ciel").actions)
        assertEquals(listOf(Action.Effect(53)), run("violette respire").actions)
        assertEquals(listOf(Action.Power(false)), run("éteint les elle dé").actions)
        assertEquals(listOf(Action.Color(32, 35)), run("allume blanc chaud").actions.filterIsInstance<Action.Color>())
        assertEquals(listOf(Action.Color(235, 100)), run("bleu nuit").actions)
        assertEquals(listOf(Action.Color(25, 100), Action.Brightness(6)), run("ambiance nuit").actions)
    }

    @Test fun phrasesInconnues() {
        assertTrue(run("bonjour ça va").summary.isEmpty())
        assertTrue(run("").summary.isEmpty())
    }
}
