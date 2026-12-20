package fr.jarvis.led

import android.os.SystemClock
import android.widget.TextView
import android.view.View
import android.view.ViewGroup
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.shadows.ShadowLooper
import java.io.File

/** La voix enregistrée (si les phrases sont dans assets/voice) : choisie d'abord, et jouée sans planter. */
@RunWith(RobolectricTestRunner::class)
class VoiceHdTest {
    @Test fun voixEnregistree() {
        assumeTrue("pas encore de voix enregistrée", File("src/main/assets/voice").list()?.isNotEmpty() == true)
        val v = Voice(RuntimeEnvironment.getApplication())
        assertTrue(v.hd)
        assertEquals(Voice.HD, v.choice())
        assertTrue(v.usingHd() && v.canSpeak())
        val line = Talk.done(Parser.parse("bleu ciel à quarante pour cent", LedState()), true)
        assertTrue(v.say(line))
        assertTrue(v.busy(SystemClock.elapsedRealtime()))
        ShadowLooper.idleMainLooper()   // les phrases défilent (le lecteur de test ne joue pas de son)

        val act = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        ShadowLooper.idleMainLooper()
        fun all(x: View): List<View> = listOf(x) + if (x is ViewGroup) (0 until x.childCount).flatMap { all(x.getChildAt(it)) } else emptyList()
        assertTrue(all(act.window.decorView).filterIsInstance<TextView>().any { it.text.startsWith("Voix réaliste de Jarvis") })
    }
}
