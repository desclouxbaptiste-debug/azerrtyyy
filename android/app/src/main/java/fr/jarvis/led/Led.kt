package fr.jarvis.led

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import java.util.UUID

/** Connexion Bluetooth à la lumière MR Star, avec file d'envoi et reconnexion automatique. */
@SuppressLint("MissingPermission")
object Led {
    private val SERVICE: UUID = UUID.fromString("0000fff0-0000-1000-8000-00805f9b34fb")
    private val WRITE: UUID = UUID.fromString("0000fff3-0000-1000-8000-00805f9b34fb")
    /** Service annoncé par les contrôleurs MR Star (sert à les repérer pendant la recherche). */
    val ADVERTISED: ParcelUuid = ParcelUuid.fromString("00002022-0000-1000-8000-00805f9b34fb")

    private lateinit var app: Context
    private val main = Handler(Looper.getMainLooper())
    private var gatt: BluetoothGatt? = null
    private var ch: BluetoothGattCharacteristic? = null
    private val queue = ArrayDeque<ByteArray>()
    private var busy = false
    private var token = 0
    private var wanted: String? = null

    val state = LedState()
    var status = "Lumière non connectée"
        private set
    val connected get() = ch != null

    fun init(c: Context) {
        if (::app.isInitialized) return
        app = c.applicationContext
        prefs.run {
            state.bri = getInt("bri", 80); state.speed = getInt("speed", 50)
            state.hue = getInt("hue", 0); state.sat = getInt("sat", 100)
        }
    }

    private val prefs get() = app.getSharedPreferences("led", Context.MODE_PRIVATE)
    fun savedName(): String? = prefs.getString("name", null)
    private fun adapter(): BluetoothAdapter? = (app.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter

    fun allowed() = Build.VERSION.SDK_INT < 31 ||
        app.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

    /** Se reconnecte à la dernière lumière choisie, si on n'est pas déjà dessus. */
    fun connectSaved() {
        val a = prefs.getString("addr", null) ?: return
        main.post { if (gatt == null) connect(a, savedName()) }
    }

    fun connect(address: String, name: String?) {
        main.post {
            prefs.edit().putString("addr", address).putString("name", name ?: "la lumière").apply()
            wanted = address
            close()
            val ad = adapter()
            if (ad == null || !ad.isEnabled || !allowed()) { setStatus("Active le Bluetooth pour connecter la lumière"); return@post }
            setStatus("Connexion à ${savedName()}…")
            gatt = ad.getRemoteDevice(address).connectGatt(app, false, callback, BluetoothDevice.TRANSPORT_LE)
        }
    }

    private fun close() {
        try { gatt?.close() } catch (_: Exception) {}
        gatt = null
        ch = null
        busy = false
    }

    private val callback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
            main.post {
                if (g != gatt) return@post
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    g.discoverServices()
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    close()
                    val a = wanted ?: return@post
                    setStatus("${savedName()} hors de portée, nouvel essai…")
                    main.postDelayed({ if (wanted == a && gatt == null) connect(a, savedName()) }, 5000)
                }
            }
        }

        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            main.post {
                if (g != gatt) return@post
                ch = g.getService(SERVICE)?.getCharacteristic(WRITE)
                if (ch == null) setStatus("Cet appareil n'est pas une lumière MR Star")
                else { setStatus("Connectée à ${savedName()}"); pump() }
            }
        }

        override fun onCharacteristicWrite(g: BluetoothGatt, c: BluetoothGattCharacteristic, status: Int) {
            main.post { busy = false; main.postDelayed({ pump() }, 20) }
        }
    }

    private fun pump() {
        val g = gatt ?: return
        val c = ch ?: return
        if (busy || queue.isEmpty()) return
        val data = queue.removeFirst()
        busy = true
        val mine = ++token
        val type = if (c.properties and BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE != 0)
            BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE else BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                g.writeCharacteristic(c, data, type)
            } else {
                @Suppress("DEPRECATION")
                c.writeType = type
                @Suppress("DEPRECATION")
                c.value = data
                @Suppress("DEPRECATION")
                g.writeCharacteristic(c)
            }
        } catch (_: Exception) {
            busy = false
        }
        // Si l'accusé d'écriture ne vient pas, on passe quand même à la suite
        main.postDelayed({ if (busy && mine == token) { busy = false; pump() } }, 250)
    }

    private fun send(data: ByteArray) {
        main.post {
            queue.addLast(data)
            while (queue.size > 16) queue.removeFirst()
            pump()
        }
    }

    fun apply(actions: List<Action>) {
        for (a in actions) when (a) {
            is Action.Power -> { state.on = a.on; send(P.power(a.on)) }
            is Action.Color -> { state.hue = a.hue; state.sat = a.sat; state.effect = null; send(P.color(a.hue, a.sat)) }
            is Action.Brightness -> { state.bri = a.percent; send(P.brightness(a.percent)) }
            is Action.Effect -> { state.effect = a.id; send(P.effect(a.id)) }
            is Action.Speed -> { state.speed = a.percent; send(P.speed(a.percent)) }
        }
        prefs.edit().putInt("bri", state.bri).putInt("speed", state.speed)
            .putInt("hue", state.hue).putInt("sat", state.sat).apply()
        Bus.changed()
    }

    private fun setStatus(s: String) { status = s; Bus.changed() }
}
