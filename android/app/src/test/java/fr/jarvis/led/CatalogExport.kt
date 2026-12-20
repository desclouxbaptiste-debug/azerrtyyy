package fr.jarvis.led

import org.junit.Test
import java.io.File

/** Écrit la liste des phrases à enregistrer (nom de fichier, texte) si -Pcatalog=<fichier> est donné. */
class CatalogExport {
    @Test fun exporter() {
        val path = System.getProperty("catalog") ?: return
        File(path).writeText(Talk.catalog().joinToString("\n") { Talk.clipName(it) + "\t" + it } + "\n")
    }
}
