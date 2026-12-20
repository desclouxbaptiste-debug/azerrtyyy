package fr.jarvis.led

/**
 * Trames du protocole Bluetooth MR Star : BC <op> <len> <args…> 55.
 * Les valeurs sur deux octets sont en big-endian.
 * Service GATT 0xFFF0, écriture sur 0xFFF3 (voir le projet cheap-leds, PROTOCOL.md).
 */
object P {
    private fun frame(op: Int, vararg args: Int): ByteArray {
        val out = ByteArray(args.size + 4)
        out[0] = 0xBC.toByte()
        out[1] = op.toByte()
        out[2] = args.size.toByte()
        args.forEachIndexed { i, v -> out[3 + i] = v.toByte() }
        out[out.size - 1] = 0x55
        return out
    }

    private fun hi(v: Int) = (v shr 8) and 0xFF
    private fun lo(v: Int) = v and 0xFF

    fun power(on: Boolean) = frame(0x01, if (on) 1 else 0)

    /** Teinte 0–360, saturation 0–100 (l'appareil attend la saturation × 10). */
    fun color(hue: Int, sat: Int): ByteArray {
        val h = hue.coerceIn(0, 360)
        val s = sat.coerceIn(0, 100) * 10
        return frame(0x04, hi(h), lo(h), hi(s), lo(s), 0, 0)
    }

    /** Luminosité 1–100 %, envoyée sur l'échelle 10–1000 de l'appli. */
    fun brightness(percent: Int): ByteArray {
        val v = percent.coerceIn(1, 100) * 10
        return frame(0x05, hi(v), lo(v), 0, 0, 0, 0)
    }

    fun effect(id: Int) = frame(0x06, hi(id), lo(id))

    fun speed(percent: Int) = frame(0x08, percent.coerceIn(1, 100))
}

/** Ce que Jarvis sait de la lumière : elle ne renvoie jamais son état, on retient ce qu'on a envoyé. */
class LedState {
    var on = true
    var hue = 0
    var sat = 100
    var bri = 80
    var speed = 50
    var effect: Int? = null
}
