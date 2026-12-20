package fr.jarvis.led

import org.junit.Assert.assertTrue
import org.junit.Test
import org.vosk.LibVosk
import org.vosk.LogLevel
import org.vosk.Model
import org.vosk.Recognizer
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

class VoiceTest {
    private class DesktopRec(private val r: Recognizer) : Rec {
        override fun accept(data: ShortArray, n: Int) = r.acceptWaveForm(data, n)
        override fun result(): String = r.result
        override fun partial(): String = r.partialResult
        override fun finalResult(): String = r.finalResult
        override fun reset() = r.reset()
        override fun close() = r.close()
    }

    private fun pcm(f: File): ShortArray {
        val b = ByteBuffer.wrap(f.readBytes()).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
        return ShortArray(b.remaining()).also { b.get(it) }
    }

    @Test fun ecouteDeJarvis() {
        LibVosk.setLogLevel(LogLevel.WARNINGS)
        val models = System.getProperty("models")
        val audio = File(System.getProperty("audio"))
        val en = Model("$models/vosk-model-small-en-us-0.15")
        val fr = Model("$models/vosk-model-small-fr-0.22")
        val rate = Pipeline.RATE.toFloat()
        var good = 0
        var total = 0
        val report = StringBuilder()
        for (line in File(audio, "cases.tsv").readLines().filter { it.isNotBlank() }) {
            val (file, expected) = line.split("\t").let { it[0] to it.getOrElse(1) { "" } }
            val log = ArrayList<String>()
            val state = LedState()
            val done = ArrayList<String>()
            // Comme sur le téléphone : pendant que Jarvis parle, le micro est coupé, puis l'écoute reprend
            var t = 0L
            var muteUntil = 0L
            var after: (() -> Unit)? = null
            lateinit var p: Pipeline
            fun speak(line: String, ms: Long, listen: Boolean) {
                log += "Jarvis « $line »"
                muteUntil = t + ms
                after = if (listen) ({ p.listen(t) }) else null
            }
            val ev = object : Events {
                override fun wake() { log += "bip" }
                override fun ready() = speak(Talk.yes().text, 1500, true)
                override fun idle() {}
                override fun partial(text: String) {}
                override fun command(text: String): Boolean {
                    val r = Parser.parse(text, state)
                    if (r.summary.isEmpty()) {
                        val a = Talk.social(text) ?: run { log += "?« $text »"; return false }
                        done += a.line.text
                        speak(a.line.text, 1200, a.listen)
                        return true
                    }
                    done += r.summary
                    log += "« $text » → ${r.summary}"
                    speak(Talk.done(r, true).text, 4000, true)
                    return true
                }
                override fun failed(lastText: String) { if (lastText.isNotBlank()) log += "pas compris « $lastText »" }
                override fun miss(heard: String) { log += "fausse alerte « $heard »" }
            }
            p = Pipeline(
                DesktopRec(Recognizer(en, rate, Vocab.WAKE_GRAMMAR)),
                { DesktopRec(Recognizer(fr, rate)) },
                { DesktopRec(Recognizer(fr, rate, Vocab.CMD_GRAMMAR)) },
                { emptySet() },
                ev,
            )
            val samples = pcm(File(audio, file)) + ShortArray(Pipeline.RATE * 8)   // 8 s de silence après
            for (i in samples.indices step Pipeline.CHUNK) {
                if (t >= muteUntil) {
                    after?.let { after = null; it() }
                    p.feed(samples.copyOfRange(i, minOf(i + Pipeline.CHUNK, samples.size)), t)
                }
                t += 100
            }
            p.close()
            val ok = if (expected.isEmpty()) "bip" !in log else done.joinToString(" / ") == expected
            total++
            if (ok) good++
            report.append(String.format("%-4s %-22s attendu %-36s | %s%n", if (ok) "OK" else "RATÉ", file, "« $expected »", log.joinToString(" · ")))
        }
        println(report)
        println("$good / $total cas réussis")
        assertTrue("trop d'échecs : $good / $total", good * 10 >= total * 8)
    }
}
