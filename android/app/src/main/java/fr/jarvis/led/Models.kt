package fr.jarvis.led

import android.content.Context
import org.vosk.Model
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream
import kotlin.concurrent.thread

/**
 * Modèles de reconnaissance vocale Vosk, téléchargés une fois puis utilisés hors ligne :
 * l'anglais pour repérer « Jarvis », le français pour comprendre la commande.
 */
object Models {
    const val WAKE = "vosk-model-small-en-us-0.15"
    const val CMD = "vosk-model-small-fr-0.22"
    private const val BASE = "https://alphacephei.com/vosk/models/"

    @Volatile var downloading = false
        private set
    @Volatile var progress = 0
        private set
    @Volatile var error: String? = null
        private set

    private var wakeModel: Model? = null
    private var cmdModel: Model? = null

    private fun dir(c: Context) = File(c.filesDir, "models")
    private fun done(c: Context, name: String) = File(dir(c), "$name/.ok").exists()
    fun ready(c: Context) = done(c, WAKE) && done(c, CMD)

    fun download(c: Context) {
        if (downloading) return
        downloading = true
        error = null
        progress = 0
        Bus.changed()
        val app = c.applicationContext
        thread(name = "telechargement") {
            try {
                val todo = listOf(WAKE, CMD).filter { !done(app, it) }
                todo.forEachIndexed { i, name ->
                    fetch(app, name) { p -> progress = (i * 100 + p) / todo.size; Bus.changed() }
                }
            } catch (e: Exception) {
                error = "Téléchargement impossible (${e.message}). Vérifie Internet et réessaie."
            }
            downloading = false
            Bus.changed()
        }
    }

    private fun fetch(c: Context, name: String, onProgress: (Int) -> Unit) {
        val zip = File(c.cacheDir, "$name.zip")
        val conn = URL("$BASE$name.zip").openConnection() as HttpURLConnection
        conn.connectTimeout = 20000
        conn.readTimeout = 30000
        if (conn.responseCode != 200) throw IOException("erreur ${conn.responseCode}")
        val total = conn.contentLengthLong
        conn.inputStream.use { input ->
            zip.outputStream().use { out ->
                val buf = ByteArray(64 * 1024)
                var got = 0L
                var last = -1
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                    got += n
                    if (total > 0) {
                        val p = (got * 100 / total).toInt()
                        if (p != last) { last = p; onProgress(p) }
                    }
                }
            }
        }
        val root = dir(c)
        root.mkdirs()
        File(root, name).deleteRecursively()
        val rootPath = root.canonicalPath + File.separator
        ZipInputStream(zip.inputStream().buffered()).use { zin ->
            while (true) {
                val e = zin.nextEntry ?: break
                val f = File(root, e.name)
                if (!f.canonicalPath.startsWith(rootPath)) throw IOException("archive invalide")
                if (e.isDirectory) f.mkdirs()
                else { f.parentFile?.mkdirs(); f.outputStream().use { zin.copyTo(it) } }
            }
        }
        zip.delete()
        if (!File(root, "$name/am").isDirectory) throw IOException("archive incomplète")
        File(root, "$name/.ok").writeText("ok")
    }

    @Synchronized fun wake(c: Context): Model =
        wakeModel ?: Model(File(dir(c), WAKE).absolutePath).also { wakeModel = it }

    @Synchronized fun cmd(c: Context): Model =
        cmdModel ?: Model(File(dir(c), CMD).absolutePath).also { cmdModel = it }
}
