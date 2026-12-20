package fr.jarvis.led

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private val BG = Color.rgb(7, 7, 11)
    private val PANEL = Color.rgb(20, 20, 29)
    private val LINE = Color.rgb(42, 42, 56)
    private val INK = Color.rgb(243, 241, 255)
    private val MUTE = Color.rgb(161, 159, 179)

    private lateinit var jarvisBtn: Button
    private lateinit var stateText: TextView
    private lateinit var heardText: TextView
    private lateinit var replyText: TextView
    private lateinit var lightText: TextView
    private lateinit var lightBtn: Button
    private lateinit var voiceText: TextView
    private lateinit var voiceBtn: Button
    private lateinit var bar: ProgressBar
    private lateinit var batteryBox: LinearLayout
    private lateinit var missText: TextView
    private lateinit var learnBtn: Button
    private lateinit var namesText: TextView
    private lateinit var forgetBtn: Button
    private lateinit var voiceInfo: TextView
    private lateinit var voiceRow: LinearLayout
    private lateinit var installBtn: Button
    private var voice: Voice? = null
    private val refresher: () -> Unit = { refresh() }
    private val main = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Led.init(this)
        @Suppress("DEPRECATION")
        window.statusBarColor = BG
        setContentView(build())
        voice = Voice(this) { main.post { refresh() } }
        Bus.listen(refresher)
        askPermissions()
        if (Led.allowed()) Led.connectSaved()
        refresh()
    }

    override fun onResume() { super.onResume(); refresh() }
    override fun onDestroy() { Bus.unlisten(refresher); voice?.shutdown(); super.onDestroy() }

    // ---------- Petits outils d'interface ----------
    private fun px(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun box(fill: Int, stroke: Int? = null, r: Int = 14) = GradientDrawable().apply {
        setColor(fill); cornerRadius = px(r).toFloat(); if (stroke != null) setStroke(px(1), stroke)
    }
    private fun label(size: Float, color: Int = INK, bold: Boolean = false) = TextView(this).apply {
        textSize = size; setTextColor(color); if (bold) typeface = Typeface.DEFAULT_BOLD
        setPadding(0, px(4), 0, px(4))
    }
    private fun button(text: String, onClick: () -> Unit) = Button(this).apply {
        this.text = text; isAllCaps = false; textSize = 16f; setTextColor(INK)
        background = box(PANEL, LINE); minHeight = px(48); stateListAnimator = null
        setPadding(px(16), px(8), px(16), px(8))
        setOnClickListener { onClick() }
    }
    private fun LinearLayout.gap(dp: Int) = addView(View(context), LinearLayout.LayoutParams(1, px(dp)))
    private fun LinearLayout.section(title: String) {
        gap(26)
        addView(View(context).apply { setBackgroundColor(Color.rgb(25, 25, 35)) }, LinearLayout.LayoutParams(-1, px(1)))
        gap(14)
        addView(label(19f, bold = true).apply { text = title })
        gap(4)
    }
    private fun accent(): Int {
        val s = Led.state
        return if (!s.on) Color.rgb(110, 108, 125)
        else Color.HSVToColor(floatArrayOf(s.hue.toFloat(), (s.sat / 100f).coerceAtMost(0.9f), 1f))
    }
    private fun toast(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()

    private fun build(): View {
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(px(20), px(28), px(20), px(40)) }
        col.addView(label(34f, bold = true).apply { text = "Jarvis LED" })
        col.addView(label(15f, MUTE).apply {
            text = "Dis «\u00A0OK Jarvis\u00A0», il te répond «\u00A0Oui, monsieur\u00A0?\u00A0», puis donne ta commande : " +
                "«\u00A0mets la LED en rouge\u00A0». Jarvis t'entend même écran éteint."
        })
        col.gap(18)

        jarvisBtn = button("Activer Jarvis") { toggleJarvis() }.apply { textSize = 21f; minHeight = px(76); typeface = Typeface.DEFAULT_BOLD }
        col.addView(jarvisBtn, LinearLayout.LayoutParams(-1, -2))
        stateText = label(17f).apply { gravity = Gravity.CENTER; setPadding(0, px(12), 0, 0) }
        heardText = label(16f, MUTE).apply { gravity = Gravity.CENTER; setTypeface(typeface, Typeface.ITALIC) }
        replyText = label(20f, bold = true).apply { gravity = Gravity.CENTER }
        col.addView(stateText); col.addView(heardText); col.addView(replyText)

        col.section("Lumière")
        lightText = label(16f, MUTE)
        col.addView(lightText)
        lightBtn = button("Choisir la lumière") { pickLight() }
        col.addView(lightBtn, LinearLayout.LayoutParams(-1, -2))
        col.addView(label(14f, MUTE).apply { text = "Ferme l'appli MR Star avant : la lumière n'accepte qu'une connexion à la fois." })

        col.section("Voix hors ligne")
        voiceText = label(16f, MUTE)
        col.addView(voiceText)
        bar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100 }
        col.addView(bar, LinearLayout.LayoutParams(-1, px(18)))
        voiceBtn = button("Télécharger la voix (≈ 80 Mo)") { Models.download(this) }
        col.addView(voiceBtn, LinearLayout.LayoutParams(-1, -2))

        col.section("Si Jarvis ne te répond pas")
        col.addView(label(14f, MUTE).apply {
            text = "Jarvis vérifie qu'on a bien dit son nom avant d'obéir. S'il ne réagit pas, dis juste «\u00A0OK Jarvis\u00A0», " +
                "puis regarde ici ce qu'il a entendu : tu pourras lui apprendre ta façon de le dire."
        })
        missText = label(16f)
        col.addView(missText)
        learnBtn = button("") {
            val g = Names.guess(Bus.miss) ?: return@button
            Names.learn(this, g)
            Bus.miss = ""
            toast("Jarvis répondra aussi quand il entend «\u00A0$g\u00A0».")
            refresh()
        }
        col.addView(learnBtn, LinearLayout.LayoutParams(-1, -2))
        namesText = label(14f, MUTE)
        col.addView(namesText)
        forgetBtn = button("Oublier les surnoms appris") { Names.forget(this); refresh() }
        col.addView(forgetBtn, LinearLayout.LayoutParams(-1, -2))

        col.section("Essayer sans parler")
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val input = EditText(this).apply {
            hint = "bleu ciel à 40 %"; setTextColor(INK); setHintTextColor(MUTE); textSize = 16f
            background = box(PANEL, LINE); setPadding(px(14), 0, px(14), 0); minHeight = px(50)
            inputType = InputType.TYPE_CLASS_TEXT; imeOptions = EditorInfo.IME_ACTION_SEND; isSingleLine = true
        }
        val go = { run(input.text.toString(), speak = true); input.setText("") }
        input.setOnEditorActionListener { _, _, _ -> go(); true }
        row.addView(input, LinearLayout.LayoutParams(0, -2, 1f))
        row.addView(View(this), LinearLayout.LayoutParams(px(8), 1))
        row.addView(button("Envoyer") { go() })
        col.addView(row, LinearLayout.LayoutParams(-1, -2))

        col.section("Couleurs rapides")
        val quick = listOf("Rouge" to "rouge", "Orange" to "orange", "Vert" to "vert", "Bleu" to "bleu", "Violet" to "violet",
            "Rose" to "rose", "Blanc" to "blanc chaud", "Arc-en-ciel" to "arc en ciel", "Éteindre" to "éteins")
        quick.chunked(3).forEach { three ->
            val r = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            three.forEachIndexed { i, (name, phrase) ->
                if (i > 0) r.addView(View(this), LinearLayout.LayoutParams(px(8), 1))
                r.addView(button(name) { run(phrase) }.apply { textSize = 15f }, LinearLayout.LayoutParams(0, -2, 1f))
            }
            col.addView(r, LinearLayout.LayoutParams(-1, -2))
            col.gap(8)
        }

        col.section("Voix de Jarvis")
        val prefs = getSharedPreferences("led", MODE_PRIVATE)
        col.addView(CheckBox(this).apply {
            text = "Jarvis répond à voix haute"; textSize = 16f; setTextColor(INK); minHeight = px(48)
            isChecked = prefs.getBoolean("talk", true)
            setOnCheckedChangeListener { _, on -> prefs.edit().putBoolean("talk", on).apply() }
        })
        voiceInfo = label(14f, MUTE)
        col.addView(voiceInfo)
        voiceRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        voiceRow.addView(button("Changer de voix") {
            val v = voice ?: return@button
            v.next()
            v.say(Talk.sample())
            refresh()
        }, LinearLayout.LayoutParams(0, -2, 1f))
        voiceRow.addView(View(this), LinearLayout.LayoutParams(px(8), 1))
        voiceRow.addView(button("Écouter") {
            voice?.say(Talk.done(Parser.parse("rouge", LedState()), true))
        }, LinearLayout.LayoutParams(0, -2, 1f))
        col.addView(voiceRow, LinearLayout.LayoutParams(-1, -2))
        installBtn = button("Installer une voix française") {
            try { startActivity(Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)) }
            catch (_: Exception) { try { startActivity(Intent("com.android.settings.TTS_SETTINGS")) } catch (_: Exception) {} }
        }
        col.addView(installBtn, LinearLayout.LayoutParams(-1, -2))

        col.section("Réglages")
        col.addView(CheckBox(this).apply {
            text = "Bips (quand Jarvis ne parle pas)"; textSize = 16f; setTextColor(INK); minHeight = px(48)
            isChecked = prefs.getBoolean("beeps", true)
            setOnCheckedChangeListener { _, on -> prefs.edit().putBoolean("beeps", on).apply() }
        })
        batteryBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        batteryBox.addView(label(14f, MUTE).apply {
            text = "Pour que le téléphone ne coupe pas Jarvis quand l'écran est éteint, autorise-le à fonctionner en arrière-plan."
        })
        batteryBox.addView(button("Laisser Jarvis tourner en arrière-plan") {
            @SuppressLint("BatteryLife")
            val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
            try { startActivity(i) } catch (_: Exception) { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) }
        }, LinearLayout.LayoutParams(-1, -2))
        col.addView(batteryBox)

        col.section("Ce que tu peux dire")
        col.addView(label(15f, Color.rgb(214, 212, 228)).apply {
            text = listOf(
                "«\u00A0OK Jarvis\u00A0» … «\u00A0Oui, monsieur\u00A0?\u00A0» … «\u00A0mets la LED en rouge\u00A0»",
                "Ou d'une traite : «\u00A0OK Jarvis, mets la LED en rouge\u00A0»",
                "Après «\u00A0Autre chose, monsieur\u00A0?\u00A0» : une autre commande, ou «\u00A0non merci\u00A0»",
                "«\u00A0OK Jarvis, bleu ciel à quarante pour cent\u00A0»",
                "«\u00A0OK Jarvis, arc-en-ciel\u00A0» · «\u00A0violet qui respire\u00A0»",
                "«\u00A0OK Jarvis, baisse la lumière\u00A0» · «\u00A0à fond\u00A0»",
                "«\u00A0OK Jarvis, ambiance chill\u00A0» · «\u00A0mode fête\u00A0» · «\u00A0veilleuse\u00A0»",
                "«\u00A0OK Jarvis, plus vite\u00A0» · «\u00A0change de couleur\u00A0»",
                "«\u00A0OK Jarvis, éteins la LED\u00A0» · «\u00A0allume\u00A0»",
            ).joinToString("\n")
            setLineSpacing(0f, 1.35f)
        })
        col.addView(label(14f, MUTE).apply {
            text = "La voix est reconnue sur le téléphone, sans Internet : rien n'est envoyé ailleurs. " +
                "Pour arrêter Jarvis, touche «\u00A0Arrêter\u00A0» ici ou dans la notification."
        })

        return ScrollView(this).apply { setBackgroundColor(BG); addView(col) }
    }

    /** Exécute une phrase écrite ou un bouton ; [speak] : Jarvis répond à voix haute. */
    private fun run(phrase: String, speak: Boolean = false) {
        if (phrase.isBlank()) return
        val p = Parser.parse(phrase, Led.state)
        Bus.heard = phrase
        val talk = speak && Voice.talkOn(this) && voice?.canSpeak() == true
        if (p.summary.isEmpty()) {
            Bus.reply = "Pas compris"; Bus.changed()
            if (talk) voice?.say(Talk.pardon())
            return
        }
        Led.apply(p.actions)
        Bus.reply = p.summary + if (Led.connected) "" else " (lumière pas connectée)"
        Bus.changed()
        if (talk) voice?.say(Talk.done(p, Led.connected, ask = false))
    }

    private fun refresh() {
        val on = JarvisService.running
        val a = accent()
        jarvisBtn.text = if (on) "Arrêter Jarvis" else "Activer Jarvis"
        jarvisBtn.background = box(if (on) Color.argb(70, Color.red(a), Color.green(a), Color.blue(a)) else PANEL, a, 18)
        stateText.text = when {
            on -> Bus.state.ifEmpty { "Jarvis écoute" }
            Bus.state.startsWith("Erreur") -> Bus.state
            else -> "Jarvis dort"
        }
        heardText.text = if (Bus.heard.isNotBlank()) "«\u00A0${Bus.heard}\u00A0»" else ""
        replyText.text = Bus.reply
        replyText.setTextColor(a)
        lightText.text = Led.status
        lightBtn.text = if (Led.connected) "Changer de lumière" else "Choisir la lumière"

        val ready = Models.ready(this)
        voiceText.text = when {
            ready -> "Prête. Elle fonctionne sans Internet."
            Models.downloading -> "Téléchargement… ${Models.progress} %"
            Models.error != null -> Models.error
            else -> "À télécharger une seule fois (≈ 80 Mo, en Wi-Fi de préférence)."
        }
        bar.visibility = if (Models.downloading) View.VISIBLE else View.GONE
        bar.progress = Models.progress
        voiceBtn.visibility = if (ready || Models.downloading) View.GONE else View.VISIBLE

        val guess = Names.guess(Bus.miss)
        missText.text = if (Bus.miss.isBlank()) "Rien à signaler pour l'instant."
            else "La dernière fois qu'il a cru entendre son nom, il a entendu : «\u00A0${Bus.miss}\u00A0»"
        learnBtn.visibility = if (guess != null) View.VISIBLE else View.GONE
        learnBtn.text = "C'était moi : retenir «\u00A0$guess\u00A0» comme nom de Jarvis"
        val learned = Names.learned(this)
        namesText.text = if (learned.isEmpty()) "" else "Surnoms appris : " + learned.joinToString(", ")
        namesText.visibility = if (learned.isEmpty()) View.GONE else View.VISIBLE
        forgetBtn.visibility = if (learned.isEmpty()) View.GONE else View.VISIBLE

        val v = voice
        val count = v?.options()?.size ?: 0
        voiceInfo.text = when {
            v == null -> ""
            v.usingHd() -> "Voix réaliste de Jarvis (enregistrée, ${v.index() + 1} sur $count). Elle passe par le volume des médias."
            !v.ready -> "Préparation de la voix…"
            !v.french -> "Aucune voix française sur ce téléphone : installe-la (gratuit, elle marche sans Internet)."
            count > 1 -> "Voix du téléphone, ${v.index() + 1} sur $count. Elle passe par le volume des médias."
            else -> "Voix du téléphone. Elle passe par le volume des médias."
        }
        voiceRow.visibility = if (v?.canSpeak() == true) View.VISIBLE else View.GONE
        installBtn.visibility = if (v != null && v.ready && !v.french && !v.hd) View.VISIBLE else View.GONE

        val pm = getSystemService(POWER_SERVICE) as PowerManager
        batteryBox.visibility = if (pm.isIgnoringBatteryOptimizations(packageName)) View.GONE else View.VISIBLE
    }

    // ---------- Autorisations ----------
    private fun missing(): Array<String> {
        val l = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (Build.VERSION.SDK_INT >= 31) { l += Manifest.permission.BLUETOOTH_SCAN; l += Manifest.permission.BLUETOOTH_CONNECT }
        else l += Manifest.permission.ACCESS_FINE_LOCATION
        if (Build.VERSION.SDK_INT >= 33) l += Manifest.permission.POST_NOTIFICATIONS
        return l.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }.toTypedArray()
    }

    private fun askPermissions() {
        val m = missing()
        if (m.isNotEmpty()) requestPermissions(m, 1)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (Led.allowed()) Led.connectSaved()
        refresh()
    }

    private fun toggleJarvis() {
        if (JarvisService.running) { JarvisService.stop(this); return }
        if (!Models.ready(this)) { toast("Télécharge d'abord la voix hors ligne, plus bas (une seule fois)."); return }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            askPermissions(); toast("Autorise le micro pour que Jarvis t'entende."); return
        }
        Bus.state = "Démarrage…"
        JarvisService.start(this)
        refresh()
    }

    // ---------- Recherche de la lumière ----------
    @SuppressLint("MissingPermission")
    private fun pickLight() {
        if (missing().any { it.startsWith("android.permission.BLUETOOTH") || it == Manifest.permission.ACCESS_FINE_LOCATION }) {
            askPermissions(); toast("Autorise «\u00A0Appareils à proximité\u00A0» pour trouver la lumière."); return
        }
        val ad = (getSystemService(BLUETOOTH_SERVICE) as BluetoothManager).adapter
        if (ad == null) { toast("Ce téléphone n'a pas de Bluetooth."); return }
        if (!ad.isEnabled) { startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)); return }
        val scanner = ad.bluetoothLeScanner ?: run { toast("Active le Bluetooth puis réessaie."); return }

        val names = ArrayAdapter<String>(this, android.R.layout.simple_list_item_1, ArrayList())
        val addrs = ArrayList<String>()
        val cb = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, r: ScanResult) {
                val addr = r.device.address
                if (addr in addrs) return
                val name = r.scanRecord?.deviceName
                val mrStar = r.scanRecord?.serviceUuids?.contains(Led.ADVERTISED) == true || name?.startsWith("GATT") == true
                if (name == null && !mrStar) return
                val shown = (name ?: "Lumière sans nom") + if (mrStar) "  · MR Star" else ""
                if (mrStar) { addrs.add(0, addr); names.insert(shown, 0) } else { addrs.add(addr); names.add(shown) }
            }
        }
        var scanning = true
        val stopScan = { if (scanning) { scanning = false; try { scanner.stopScan(cb) } catch (_: Exception) {} } }
        val dialog = AlertDialog.Builder(this)
            .setTitle("Recherche de ta lumière…")
            .setAdapter(names) { _, i ->
                stopScan()
                Led.connect(addrs[i], names.getItem(i)?.substringBefore("  ·"))
            }
            .setNegativeButton("Annuler", null)
            .setOnDismissListener { stopScan() }
            .create()
        dialog.show()
        scanner.startScan(null, ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), cb)
        main.postDelayed({ stopScan(); if (dialog.isShowing && addrs.isEmpty()) dialog.setTitle("Aucune lumière trouvée : ferme MR Star et réessaie") }, 15000)
    }
}
