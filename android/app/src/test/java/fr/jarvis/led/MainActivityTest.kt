package fr.jarvis.led

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.speech.tts.TextToSpeech
import android.speech.tts.Voice as TtsVoice
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.ScrollView
import android.widget.TextView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowLooper
import org.robolectric.shadows.ShadowTextToSpeech
import org.robolectric.shadows.ShadowToast
import java.io.File
import java.util.Locale

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w393dp-h852dp-xxhdpi")
class MainActivityTest {
    private fun all(v: View): List<View> = listOf(v) + if (v is ViewGroup) (0 until v.childCount).flatMap { all(v.getChildAt(it)) } else emptyList()
    private inline fun <reified T : View> View.find(text: String) =
        all(this).filterIsInstance<T>().first { (it as? TextView)?.text?.toString() == text }

    @Test fun ecranEtBoutons() {
        // Deux voix françaises sur le « téléphone » : une voix de femme, une voix d'homme
        ShadowTextToSpeech.addLanguageAvailability(Locale.FRANCE)
        ShadowTextToSpeech.addVoice(TtsVoice("fr-fr-x-fra-local", Locale.FRANCE, TtsVoice.QUALITY_HIGH, TtsVoice.LATENCY_NORMAL, false, emptySet()))
        ShadowTextToSpeech.addVoice(TtsVoice("fr-fr-x-frd-local", Locale.FRANCE, TtsVoice.QUALITY_HIGH, TtsVoice.LATENCY_NORMAL, false, emptySet()))
        val act = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        val root = act.window.decorView
        val tts = shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance())
        tts.onInitListener.onInit(TextToSpeech.SUCCESS)
        ShadowLooper.idleMainLooper()
        assertEquals("fr-fr-x-frd-local", tts.currentVoice?.name)   // la voix d'homme d'abord
        assertTrue(all(root).filterIsInstance<TextView>().any { it.text.startsWith("Voix du téléphone, 1 sur 2") })

        // Activer Jarvis sans la voix téléchargée : un message l'explique
        root.find<Button>("Activer Jarvis").performClick()
        assertTrue(ShadowToast.getTextOfLatestToast().contains("Télécharge d'abord la voix"))

        // Bouton de couleur rapide
        root.find<Button>("Rouge").performClick()
        ShadowLooper.idleMainLooper()
        assertEquals("Rouge (lumière pas connectée)", Bus.reply)

        // Commande écrite
        val input = all(root).filterIsInstance<EditText>().first()
        input.setText("bleu ciel à quarante pour cent")
        root.find<Button>("Envoyer").performClick()
        ShadowLooper.idleMainLooper()
        assertEquals("Bleu ciel · luminosité 40 % (lumière pas connectée)", Bus.reply)
        // Jarvis le dit (lumière pas connectée ici : il s'en excuse)
        assertEquals("Hélas, monsieur, je n'arrive pas à joindre la lumière.", tts.lastSpokenText)

        // Changer de voix : il essaie la suivante et la fait entendre
        root.find<Button>("Changer de voix").performClick()
        ShadowLooper.idleMainLooper()
        assertEquals("fr-fr-x-fra-local", tts.currentVoice?.name)
        assertTrue(tts.lastSpokenText.startsWith("Voici ma voix"))
        root.find<Button>("Écouter").performClick()
        assertTrue(tts.lastSpokenText, tts.lastSpokenText.contains("Je la mets en rouge. ") && tts.lastSpokenText.endsWith("monsieur ?"))
        root.find<Button>("Changer de voix").performClick()   // retour à la première pour la capture
        ShadowLooper.idleMainLooper()

        // Capture de tout l'écran (contenu défilant compris)
        System.getProperty("shot")?.let { path ->
            val scroll = all(root).filterIsInstance<ScrollView>().first()
            val col = scroll.getChildAt(0)
            val bmp = Bitmap.createBitmap(col.width, col.height, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            c.drawColor(Color.rgb(7, 7, 11))
            col.draw(c)
            File(path).outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
