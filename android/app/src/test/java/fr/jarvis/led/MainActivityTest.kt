package fr.jarvis.led

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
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
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowLooper
import org.robolectric.shadows.ShadowToast
import java.io.File

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w393dp-h852dp-xxhdpi")
class MainActivityTest {
    private fun all(v: View): List<View> = listOf(v) + if (v is ViewGroup) (0 until v.childCount).flatMap { all(v.getChildAt(it)) } else emptyList()
    private inline fun <reified T : View> View.find(text: String) =
        all(this).filterIsInstance<T>().first { (it as? TextView)?.text?.toString() == text }

    @Test fun ecranEtBoutons() {
        val act = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        val root = act.window.decorView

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
