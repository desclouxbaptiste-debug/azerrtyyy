// Atelier holographique : relie la caméra, le suivi des mains, le manipulateur,
// la scène 3D, l'affichage tête haute et l'interface.
import * as THREE from "three";
import { HoloScene } from "./scene.js";
import { SHAPES } from "./shapes.js";
import { HandTracker, HandSet, HAND_LINKS } from "./hands.js";
import { Manipulator } from "./manip.js";
import { createJarvis } from "./jarvis.js";

{
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* stockage indisponible : on continue sans */
      }
    },
  };

  const CYAN = "#38d9ff";
  const ORANGE = "#ff9a3c";
  const HAND_NAMES = { Left: "Main gauche", Right: "Main droite" };
  const DEFAULT_SETTINGS = {
    zoom: 1.35,
    stab: 0.6,
    pinchOn: 0.36,
    video: 0.4,
    depth: true,
    bloom: true,
    snap: false,
    help: true,
    markers: true, // repères au sol sous chaque objet
    micOn: null, // null : jamais choisi ; false : coupé exprès
    camOk: false, // caméra déjà obtenue une fois (pour repérer une autorisation oubliée)
    micOk: false, // micro déjà obtenu une fois
    okJarvis: true, // n'obéir qu'après « OK Jarvis »
    talk: true,
    wake: "Jarvis",
    voiceName: "",
  };
  const DEFAULT_SCENE = [
    { type: "reactor", p: [-3.7, 0.4, 0], q: [0, 0, 0, 1], s: 0.85 },
    { type: "geo", p: [0, 0.3, 0], q: [0, 0, 0, 1], s: 1.05 },
    { type: "tower", p: [3.7, -0.1, 0], q: [0, 0, 0, 1], s: 0.85 },
  ];

  const storedSettings = store.get("holo.settings.v1", {});
  const settings = { ...DEFAULT_SETTINGS, ...storedSettings };
  // Version 2 avait coupé la profondeur avec la main ; la version 3 la remet.
  if (storedSettings.v === 2) settings.depth = true;
  settings.v = 3;
  delete settings.voice; // anciens réglages de la voix
  delete settings.requireWake;
  Object.defineProperty(settings, "smooth", { get: () => 2.5 - 2.2 * settings.stab, enumerable: false });

  const gl = $("gl");
  const hud = $("hud");
  const ctx = hud.getContext("2d");
  const video = $("video");
  const sensorCv = $("sensor-cv");
  const sctx = sensorCv.getContext("2d");
  const holo = new HoloScene(gl);
  const handSet = new HandSet(settings);
  let tracker = null;
  let trackerReady = null;
  let stream = null;
  let camOn = false;
  let fakeHands = null;
  let fakeFrame = null; // une seule image de mains simulées (comme une caméra)
  let W = innerWidth;
  let H = innerHeight;
  let dpr = 1;
  const view = { vw: 1280, vh: 720, scale: 1 };
  const history = [];
  const pointers = new Map();
  let mouseId = null;
  let jarvis = null;

  // ---------- historique et sauvegarde ----------
  const snapshot = () => holo.serialize();
  function pushHistory() {
    history.push(snapshot());
    if (history.length > 80) history.shift();
  }
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  }
  function saveNow() {
    const o = holo.orbit;
    store.set("holo.scene.v1", { objects: holo.serialize(), orbit: { theta: o.theta, phi: o.phi, radius: o.radius } });
  }
  function undo() {
    if (!history.length) {
      toast("Rien à annuler");
      return false;
    }
    manip.cancelAll();
    holo.load(history.pop());
    onSelect(null);
    save();
    toast("Annulé");
    return true;
  }

  function resetScene() {
    manip.cancelAll();
    holo.load(DEFAULT_SCENE);
    holo.resetView();
    onSelect(null);
    save();
  }

  // ---------- manipulateur ----------
  const manip = new Manipulator(holo, settings, {
    uiAt(x, y) {
      const el = document.elementFromPoint(x, y);
      return el?.closest("[data-hand]") ?? null;
    },
    press(el) {
      el.classList.add("hand-press");
      setTimeout(() => el.classList.remove("hand-press"), 260);
      el.click();
    },
    spawn(type, x, y) {
      pushHistory();
      const o = holo.add(type);
      o.position.copy(holo.pointAt(x, y, holo.depthOf(holo.orbit.target)));
      return o;
    },
    trashAt(x, y) {
      const r = $("trash").getBoundingClientRect();
      return r.width > 0 && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10;
    },
    remove(o) {
      removeObject(o, false);
    },
    pushHistory,
    changed: save,
    onSelect,
  });

  function removeObject(o, withHistory = true) {
    if (withHistory) pushHistory();
    if (manip.selected === o) manip.select(null);
    holo.remove(o);
    toast(`${o.name} supprimé`);
    save();
  }

  function duplicate(o) {
    pushHistory();
    const c = holo.add(o.type, { ...o.serialize(), n: undefined });
    c.position.addScaledVector(holo.axes().right, o.worldRadius() * 1.3).addScaledVector(holo.axes().up, 0.3);
    manip.select(c);
    toast(`${o.name} dupliqué`);
    save();
  }

  function spawnCenter(type) {
    pushHistory();
    const o = holo.add(type);
    const { right, up } = holo.axes();
    o.position
      .copy(holo.orbit.target)
      .addScaledVector(right, (Math.random() - 0.5) * 4)
      .addScaledVector(up, 0.6 + Math.random() * 1.2);
    manip.select(o);
    save();
  }

  // ---------- vue caméra → écran ----------
  function updateView() {
    const vw = camOn && video.videoWidth ? video.videoWidth : 1280;
    const vh = camOn && video.videoHeight ? video.videoHeight : 720;
    view.vw = vw;
    view.vh = vh;
    view.scale = Math.max(W / vw, H / vh) * settings.zoom;
    holo.setVideoMapping(W / (vw * view.scale), H / (vh * view.scale));
  }
  const toScreen = (x, y) => [W / 2 - (x - view.vw / 2) * view.scale, H / 2 + (y - view.vh / 2) * view.scale];

  function handAgents() {
    return handSet.tracks.map((tr) => {
      const fist = tr.state === "fist";
      const [x, y] = toScreen(...(fist ? tr.palmV : tr.pinchV));
      const w = toScreen(tr.lm[0], tr.lm[1]);
      const m = toScreen(tr.lm[27], tr.lm[28]);
      return {
        id: tr.id,
        kind: "hand",
        x,
        y,
        mode: tr.state === "pinch" ? "grab" : fist ? "rotate" : "none",
        size: tr.size,
        roll: Math.atan2(m[1] - w[1], m[0] - w[0]),
        openSince: tr.openSince,
        palm: toScreen(...tr.palmV),
        lost: tr.lost,
      };
    });
  }

  // ---------- souris et tactile ----------
  gl.addEventListener("contextmenu", (e) => e.preventDefault());
  gl.addEventListener("pointerdown", (e) => {
    gl.setPointerCapture(e.pointerId);
    const id = `p${e.pointerId}`;
    if (e.pointerType === "mouse") mouseId = id;
    pointers.set(id, { id, kind: e.pointerType === "touch" ? "touch" : "mouse", x: e.clientX, y: e.clientY, mode: e.button === 2 || e.shiftKey ? "rotate" : "grab" });
  });
  gl.addEventListener("pointermove", (e) => {
    const id = `p${e.pointerId}`;
    let p = pointers.get(id);
    if (!p && e.pointerType === "mouse") {
      p = { id, kind: "mouse", mode: "none" };
      pointers.set(id, p);
      mouseId = id;
    }
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
  });
  const lift = (e) => {
    const id = `p${e.pointerId}`;
    const p = pointers.get(id);
    if (!p) return;
    if (p.kind === "mouse" && e.type !== "pointerleave") p.mode = "none";
    else pointers.delete(id);
  };
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => gl.addEventListener(t, lift));

  let wheelHist = 0;
  gl.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (mouseId && manip.pushDepth(mouseId, -dy * 0.0015)) return;
      const o = holo.pick(e.clientX, e.clientY);
      if (o) {
        if (performance.now() - wheelHist > 700) pushHistory();
        wheelHist = performance.now();
        o.s = Math.min(12, Math.max(0.15, o.s * Math.exp(-dy * 0.0012)));
        manip.select(o);
        save();
      } else {
        holo.orbit.radius *= Math.exp(dy * 0.001);
        holo.applyOrbit();
      }
    },
    { passive: false },
  );

  // ---------- caméra ----------
  const startEl = $("start");
  const startBtn = $("btn-start");
  const msgEl = $("start-msg");
  const bar = $("progress");
  function msg(text, error = false) {
    msgEl.textContent = text;
    msgEl.classList.toggle("error", error);
  }

  function explain(e) {
    const n = e?.name;
    if (n === "NotAllowedError" || n === "SecurityError")
      return "Accès à la caméra refusé. Clique sur l'icône de caméra dans la barre d'adresse, autorise-la, puis réessaie.";
    if (n === "NotFoundError" || n === "OverconstrainedError") return "Aucune caméra trouvée sur cet appareil.";
    if (n === "NotReadableError") return "La caméra est déjà utilisée par une autre application. Ferme-la puis réessaie.";
    return `Le suivi des mains n'a pas pu démarrer (${e?.message || e}). Vérifie ta connexion puis réessaie.`;
  }

  // withMic : la voix démarre au même clic. On demande alors caméra et micro
  // ensemble, pour une seule fenêtre d'autorisation au lieu de deux.
  async function startCamera(withMic = false) {
    const micNext = () => withMic && jarvis?.start();
    if (camOn) return micNext();
    startEl.hidden = false;
    if (!window.isSecureContext) {
      micNext();
      return msg("La caméra ne marche que sur une adresse sécurisée : https://… ou http://localhost.", true);
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      micNext();
      return msg("Ce navigateur ne donne pas accès à la caméra.", true);
    }
    startBtn.disabled = true;
    bar.hidden = false;
    msg(withMic ? "Autorise la caméra et le micro dans la fenêtre du navigateur…" : "Autorise la caméra dans la fenêtre du navigateur…");
    tracker ??= new HandTracker();
    trackerReady ??= tracker
      .init((text, frac) => {
        if (stream) msg(text);
        if (frac != null) bar.firstElementChild.style.width = `${Math.round(frac * 100)}%`;
      })
      .catch((e) => {
        trackerReady = null;
        tracker = null;
        throw e;
      });
    const cam = { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } };
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: cam, audio: withMic });
      } catch (e) {
        if (!withMic) throw e;
        // Pas de micro branché, ou micro refusé : la caméra seule.
        stream = await navigator.mediaDevices.getUserMedia({ video: cam, audio: false });
      }
      // Le son n'était demandé que pour l'autorisation : la reconnaissance
      // vocale ouvre le micro elle-même.
      for (const t of stream.getAudioTracks()) {
        t.stop();
        stream.removeTrack(t);
      }
      micNext();
      settings.camOk = true;
      video.srcObject = stream;
      await video.play();
      msg("Chargement du suivi des mains…");
      await trackerReady;
    } catch (e) {
      stopStream();
      startBtn.disabled = false;
      bar.hidden = true;
      if (!jarvis?.state().wanted) micNext();
      return msg(explain(e), true);
    }
    startBtn.disabled = false;
    bar.hidden = true;
    msg("");
    camOn = true;
    holo.setVideo(video);
    applySettings();
    startEl.hidden = true;
    $("sensor").hidden = false;
    $("btn-cam").setAttribute("aria-pressed", "true");
    toast("Caméra active : montre ta main");
  }

  function stopStream() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }

  function stopCamera() {
    stopStream();
    camOn = false;
    handSet.tracks = [];
    holo.setVideo(null);
    $("sensor").hidden = true;
    $("btn-cam").setAttribute("aria-pressed", "false");
    updateView();
    toast("Caméra coupée");
  }

  // Case « OK Jarvis » de l'écran d'accueil : le micro démarre au même clic.
  function startVoiceFromCard() {
    if ($("start-voice").checked) {
      jarvis?.start();
    } else {
      jarvis?.stop();
    }
  }
  startBtn.addEventListener("click", () => {
    const voice = $("start-voice").checked && jarvis?.supported;
    if (!voice) jarvis?.stop();
    startCamera(voice && !jarvis.state().wanted);
  });
  $("btn-mouse").addEventListener("click", () => {
    startVoiceFromCard();
    startEl.hidden = true;
    toast("Mode souris : glisse les objets");
  });

  // ---------- interface ----------
  const palette = $("palette");
  palette.innerHTML =
    Object.entries(SHAPES)
      .map(([k, s]) => `<button type="button" data-hand data-shape="${k}" title="${s.label}" aria-label="Créer : ${s.label}"><svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.label}</span></button>`)
      .join("") +
    `<div class="views" role="group" aria-label="Vue">
      <span>Vue</span>
      <button type="button" class="compass" data-hand data-view="reset" title="Recentrer la vue (face au nord)" aria-label="Boussole : recentrer la vue"><canvas id="compass" aria-hidden="true"></canvas></button>
      <button type="button" data-hand data-view="front" title="Vue de face">Face</button>
      <button type="button" data-hand data-view="top" title="Vue de dessus">Dessus</button>
      <button type="button" data-hand data-view="side" title="Vue de côté">Côté</button>
    </div>`;
  palette.addEventListener("click", (e) => {
    const b = e.target.closest("[data-shape]");
    if (b && e.isTrusted) spawnCenter(b.dataset.shape);
    const v = e.target.closest("[data-view]");
    if (v) holo.viewPreset(v.dataset.view);
  });
  holo.onViewChange = save;

  $("btn-cam").addEventListener("click", () => (camOn ? stopCamera() : startCamera()));
  $("btn-undo").addEventListener("click", undo);
  $("btn-view").addEventListener("click", () => holo.viewPreset("reset"));
  $("btn-reset").addEventListener("click", () => {
    pushHistory();
    resetScene();
    toast("Scène réinitialisée · Annuler pour revenir");
  });
  $("btn-snap").addEventListener("click", () => {
    settings.snap = !settings.snap;
    applySettings();
    toast(settings.snap ? "Aimant activé : grille de 0,25 et angles de 15°" : "Aimant désactivé");
  });
  $("btn-help").addEventListener("click", () => {
    settings.help = !settings.help;
    applySettings();
  });
  // Panneaux de droite (réglages, commandes vocales) : un seul ouvert à la fois,
  // l'inspecteur s'efface pendant ce temps.
  const settingsEl = $("settings");
  const voiceHelpEl = $("voice-help");
  function showPanel(el, open) {
    for (const p of [settingsEl, voiceHelpEl]) p.hidden = p === el ? !open : true;
    $("btn-settings").setAttribute("aria-expanded", String(!settingsEl.hidden));
    $("btn-voice-help").setAttribute("aria-expanded", String(!voiceHelpEl.hidden));
    $("inspector").style.visibility = settingsEl.hidden && voiceHelpEl.hidden ? "" : "hidden";
  }
  const toggleSettings = (open = settingsEl.hidden) => showPanel(settingsEl, open);
  const openVoiceHelp = (open = voiceHelpEl.hidden) => showPanel(voiceHelpEl, open);
  $("btn-settings").addEventListener("click", () => toggleSettings());
  $("btn-close-settings").addEventListener("click", () => toggleSettings(false));
  $("btn-voice-help").addEventListener("click", () => openVoiceHelp());
  $("btn-close-voice-help").addEventListener("click", () => openVoiceHelp(false));
  $("btn-dup").addEventListener("click", () => manip.selected && duplicate(manip.selected));
  $("btn-del").addEventListener("click", () => manip.selected && removeObject(manip.selected));

  const sliders = [
    ["set-zoom", "zoom", "out-zoom", (v) => `× ${v.toFixed(2).replace(".", ",")}`],
    ["set-stab", "stab", "out-stab", (v) => `${Math.round(v * 100)} %`],
    ["set-pinch", "pinchOn", "out-pinch", (v) => v.toFixed(2).replace(".", ",")],
    ["set-video", "video", "out-video", (v) => `${Math.round(v * 100)} %`],
  ];
  for (const [id, key, out, fmt] of sliders) {
    const el = $(id);
    el.value = settings[key];
    $(out).textContent = fmt(settings[key]);
    el.addEventListener("input", () => {
      settings[key] = Number(el.value);
      $(out).textContent = fmt(settings[key]);
      applySettings();
    });
  }
  for (const [id, key] of [
    ["set-depth", "depth"],
    ["set-bloom", "bloom"],
    ["set-markers", "markers"],
  ]) {
    const el = $(id);
    el.checked = settings[key];
    el.addEventListener("change", () => {
      settings[key] = el.checked;
      applySettings();
    });
  }

  function applySettings() {
    holo.setVideoLook(settings.video > 0, settings.video);
    holo.bloomOn = settings.bloom;
    holo.markersOn = settings.markers;
    $("btn-snap").setAttribute("aria-pressed", String(settings.snap));
    $("btn-help").setAttribute("aria-pressed", String(settings.help));
    $("guide").hidden = !settings.help;
    $("set-talk").checked = settings.talk;
    $("set-wake").checked = settings.okJarvis;
    updateView();
    store.set("holo.settings.v1", { ...settings });
  }

  function onSelect(o) {
    $("inspector").hidden = !o;
    if (o) $("insp-name").textContent = o.name;
  }

  let toastTimer = 0;
  function toast(text, ms = 2200) {
    const t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, select, textarea")) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z") {
      e.preventDefault();
      undo();
    } else if ((k === "delete" || k === "backspace") && manip.selected) {
      removeObject(manip.selected);
    } else if (k === "d" && !e.ctrlKey && !e.metaKey && manip.selected) {
      duplicate(manip.selected);
    } else if (k === "escape") {
      showPanel(null, false);
      manip.select(null);
    } else if (k === "v" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      jarvis?.toggle();
    } else if (k === "h") {
      settings.help = !settings.help;
      applySettings();
    }
  });

  function resize() {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    hud.width = Math.round(W * dpr);
    hud.height = Math.round(H * dpr);
    holo.resize(W, H);
    updateView();
    // Hauteur réelle de la barre du haut (elle passe sur deux lignes sur téléphone).
    document.documentElement.style.setProperty("--top-h", `${Math.round(document.querySelector(".top").getBoundingClientRect().bottom)}px`);
    placePalette();
  }
  addEventListener("resize", resize);
  addEventListener("pagehide", saveNow);
  document.addEventListener("visibilitychange", () => document.hidden && saveNow());

  // ---------- affichage tête haute ----------
  function ring(x, y, r, color, width = 1.5, dash = null) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(text, x, y, color = "#dff8ff", align = "left") {
    ctx.font = "500 13px 'Chakra Petch', system-ui, sans-serif";
    ctx.textAlign = align;
    ctx.fillStyle = "rgba(2,7,13,0.75)";
    const w = ctx.measureText(text).width;
    const bx = align === "left" ? x - 4 : align === "center" ? x - w / 2 - 4 : x - w - 4;
    ctx.fillRect(bx, y - 13, w + 8, 18);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function brackets(o) {
    const b = holo.screenBox(o);
    if (!b) return;
    const pad = 8;
    const x0 = b.x0 - pad;
    const y0 = b.y0 - pad;
    const x1 = b.x1 + pad;
    const y1 = b.y1 + pad;
    const L = Math.max(10, Math.min(x1 - x0, y1 - y0) * 0.18);
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [cx, cy, sx, sy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x1, y1, -1, -1],
      [x0, y1, 1, -1],
    ]) {
      ctx.moveTo(cx + sx * L, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * L);
    }
    ctx.stroke();
    // Étiquette du côté où il y a la place (la colonne de droite est occupée sur grand écran).
    const roomRight = W - (W > 760 ? 280 : 12) - x1;
    const left = roomRight < 150 && x0 - 12 > roomRight;
    const sx = left ? -1 : 1;
    const ax = left ? x0 : x1;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax, y0);
    ctx.lineTo(ax + sx * 14, y0 - 14);
    ctx.lineTo(ax + sx * 110, y0 - 14);
    ctx.stroke();
    const size = `Taille ${Math.round(o.s * 100)} %`;
    ctx.font = "500 13px 'Chakra Petch', system-ui, sans-serif";
    const tw = Math.max(ctx.measureText(o.name).width, ctx.measureText(size).width) + 12;
    // Le texte reste toujours dans l'écran, quitte à chevaucher le cadre.
    const tx = left ? Math.max(ax - 16, tw) : Math.min(ax + 16, W - tw);
    label(o.name, tx, y0 - 20, "#ffd9b3", left ? "right" : "left");
    label(size, tx, y0 + 2, "#dff8ff", left ? "right" : "left");
  }

  function drawHand(tr, now) {
    const pts = [];
    for (let i = 0; i < 21; i++) pts.push(toScreen(tr.lm[i * 3], tr.lm[i * 3 + 1]));
    ctx.globalAlpha = tr.lost ? 0.3 : 1;
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "rgba(56,217,255,0.6)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const [i, j] of HAND_LINKS) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[j][0], pts[j][1]);
    }
    ctx.stroke();
    ctx.fillStyle = "#c8f5ff";
    for (let i = 0; i < 21; i++) {
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], i % 4 === 0 && i ? 3.2 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    const st = manip.agents.get(tr.id);
    const fist = tr.state === "fist";
    const [x, y] = toScreen(...(fist ? tr.palmV : tr.pinchV));
    if (tr.state === "pinch") {
      const g = st?.grab;
      const hot = g && g.kind !== "void";
      const col = hot ? ORANGE : CYAN;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ring(x, y, 12, col, 2);
      if (g?.kind === "object" && !g.dual) label(g.target.name, x + 18, y - 12, "#ffd9b3");
    } else if (fist) {
      const tgt = st?.rot?.target;
      const col = tgt && tgt !== "camera" ? ORANGE : CYAN;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      const a0 = now / 400;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(x, y, 30, a0 + (k * Math.PI * 2) / 3, a0 + (k * Math.PI * 2) / 3 + 1.3);
        ctx.stroke();
      }
      ring(x, y, 4, col, 2);
      label(tgt && tgt !== "camera" ? `Rotation · ${tgt.name}` : "Rotation de la scène", x + 38, y + 4, tgt && tgt !== "camera" ? "#ffd9b3" : "#dff8ff");
    } else {
      const over = st?.hover || st?.hoverUi;
      const col = over ? "#e9fcff" : CYAN;
      const r = 22 - 12 * (tr.pinchStrength || 0);
      ring(x, y, r, col, 1.6);
      ctx.strokeStyle = col;
      ctx.beginPath();
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        ctx.moveTo(x + dx * (r + 3), y + dy * (r + 3));
        ctx.lineTo(x + dx * (r + 9), y + dy * (r + 9));
      }
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
      if (st?.hover) label(st.hover.name, x + r + 12, y - 8);
    }
    if (tr.hold && !tr.hold.fired) {
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 36, -Math.PI / 2, -Math.PI / 2 + tr.hold.progress * Math.PI * 2);
      ctx.stroke();
      label(tr.hold.name === "Victory" ? "Dupliquer…" : "Supprimer…", x, y + 56, "#ffd9b3", "center");
    }
    ctx.globalAlpha = 1;
  }

  function drawDual(g) {
    const [a, b] = g.agents.map((id) => manip.agents.get(id));
    if (!a || !b) return;
    const col = g.kind === "object" ? ORANGE : CYAN;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.beginPath();
    ctx.moveTo(mx, my - 8);
    ctx.lineTo(mx + 8, my);
    ctx.lineTo(mx, my + 8);
    ctx.lineTo(mx - 8, my);
    ctx.closePath();
    ctx.stroke();
    const d = g.dual;
    const deg = Math.round((d.angle * 180) / Math.PI);
    label(`× ${d.scale.toFixed(2).replace(".", ",")}   ${deg > 0 ? "+" : ""}${deg}°`, mx, my - 18, g.kind === "object" ? "#ffd9b3" : "#dff8ff", "center");
  }

  function drawHud(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const o of manip.hovered) {
      if (o.selected || o.dying) continue;
      const b = holo.screenBox(o);
      if (b) ring((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2 + 10, "rgba(196,246,255,0.55)", 1, [3, 7]);
    }
    if (manip.selected && !manip.selected.dying) brackets(manip.selected);
    for (const g of manip.activeDuals()) drawDual(g);
    for (const tr of handSet.tracks) drawHand(tr, now);
  }

  // Boussole : le nord (−z) tourne avec la caméra ; à droite, l'inclinaison
  // du regard (0° = de face, 90° = de dessus).
  const compassCv = $("compass");
  const cctx = compassCv.getContext("2d");
  let compassKey = "";
  function drawCompass() {
    const r = compassCv.getBoundingClientRect();
    if (!r.width) return;
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    const { theta, phi } = holo.orbit;
    const key = `${w}x${h}:${theta.toFixed(3)}:${phi.toFixed(3)}`;
    if (key === compassKey) return;
    compassKey = key;
    if (compassCv.width !== w || compassCv.height !== h) {
      compassCv.width = w;
      compassCv.height = h;
    }
    const c = cctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, r.width, r.height);
    const cy = r.height / 2;
    const cx = cy + 2;
    const rad = cy - 5;
    // Cadran vu de dessus : le haut du cadran = la direction du regard.
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = "rgba(56,217,255,0.35)";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, rad, 0, Math.PI * 2);
    c.stroke();
    const dirs = [
      ["N", 0, ORANGE],
      ["E", Math.PI / 2, CYAN],
      ["S", Math.PI, CYAN],
      ["O", -Math.PI / 2, CYAN],
    ];
    c.font = "600 11px system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [label, a, col] of dirs) {
      // a : angle du point cardinal autour de y ; la caméra regarde vers theta + π.
      const ang = a + theta;
      const x = Math.sin(ang) * (rad - 6);
      const y = -Math.cos(ang) * (rad - 6);
      c.fillStyle = col;
      c.globalAlpha = label === "N" ? 1 : 0.85;
      c.fillText(label, x, y);
    }
    c.globalAlpha = 1;
    // aiguille vers le nord
    const an = theta;
    c.strokeStyle = ORANGE;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.sin(an) * (rad - 14), -Math.cos(an) * (rad - 14));
    c.stroke();
    c.fillStyle = CYAN;
    c.beginPath();
    c.arc(0, 0, 2, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // Inclinaison : 0° = de face, 90° = de dessus.
    const elev = Math.round(90 - (phi * 180) / Math.PI);
    const ex = cx + cy + 12;
    c.strokeStyle = "rgba(56,217,255,0.35)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(ex, cy + rad - 4);
    c.lineTo(ex + 34, cy + rad - 4);
    c.moveTo(ex, cy + rad - 4);
    c.lineTo(ex, cy - rad + 4);
    c.stroke();
    const ea = (Math.max(-20, Math.min(90, elev)) * Math.PI) / 180;
    c.strokeStyle = CYAN;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(ex, cy + rad - 4);
    c.lineTo(ex + Math.cos(ea) * 30, cy + rad - 4 - Math.sin(ea) * 30);
    c.stroke();
    c.fillStyle = "#cfe9f5";
    c.font = "500 11px system-ui, sans-serif";
    c.textAlign = "left";
    c.fillText(`${elev}°`, ex + 14, cy - rad + 8);
  }

  // Palette : entre le titre (ou le panneau vocal, s'il est au-dessus) et
  // l'aperçu caméra ; centrée si possible, resserrée si la place manque.
  const brandEl = document.querySelector(".top .brand");
  let paletteKey = "";
  function placePalette() {
    const shown = (el) => {
      if (!el || el.hidden) return null;
      const r = el.getBoundingClientRect();
      return r.width && r.height ? r : null;
    };
    if (W <= 760) {
      if (paletteKey) {
        paletteKey = "";
        delete palette.dataset.fit;
        palette.style.top = palette.style.transform = "";
      }
      return;
    }
    let top = brandEl.getBoundingClientRect().bottom;
    const voice = shown($("voice"));
    if (voice && voice.left < palette.getBoundingClientRect().right) top = Math.max(top, voice.bottom);
    const bottom = shown($("sensor"))?.top ?? H;
    const key = `${W}x${H}:${Math.round(top)}:${Math.round(bottom)}`;
    if (key === paletteKey) return;
    paletteKey = key;
    let h = 0;
    for (const fit of ["full", "tight", "min"]) {
      palette.dataset.fit = fit;
      h = palette.offsetHeight;
      if (h <= bottom - top - 24) break;
    }
    const y = Math.max(top + 12, Math.min(H / 2 - h / 2, bottom - 12 - h));
    palette.style.top = `${Math.round(y)}px`;
    palette.style.transform = "none";
  }

  function drawSensor() {
    if (!camOn || !video.videoWidth) return;
    const cw = sensorCv.width;
    const ch = sensorCv.height;
    const { vw, vh } = view;
    const s = Math.max(cw / vw, ch / vh);
    sctx.setTransform(-1, 0, 0, 1, cw, 0);
    sctx.drawImage(video, (cw - vw * s) / 2, (ch - vh * s) / 2, vw * s, vh * s);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.fillStyle = "rgba(2,14,24,0.45)";
    sctx.fillRect(0, 0, cw, ch);
    const hw = (W / (2 * view.scale)) * s;
    const hh = (H / (2 * view.scale)) * s;
    sctx.strokeStyle = CYAN;
    sctx.setLineDash([5, 4]);
    sctx.lineWidth = 1.5;
    sctx.strokeRect(cw / 2 - hw, ch / 2 - hh, hw * 2, hh * 2);
    sctx.setLineDash([]);
    const sp = (x, y) => [cw / 2 - (x - vw / 2) * s, ch / 2 + (y - vh / 2) * s];
    for (const tr of handSet.tracks) {
      sctx.strokeStyle = tr.state === "idle" ? CYAN : ORANGE;
      sctx.lineWidth = 1.5;
      sctx.beginPath();
      for (const [i, j] of HAND_LINKS) {
        const a = sp(tr.lm[i * 3], tr.lm[i * 3 + 1]);
        const b = sp(tr.lm[j * 3], tr.lm[j * 3 + 1]);
        sctx.moveTo(a[0], a[1]);
        sctx.lineTo(b[0], b[1]);
      }
      sctx.stroke();
    }
  }

  // ---------- panneaux ----------
  let fpsCount = 0;
  let fps = 0;
  let fpsT = 0;
  let panelT = 0;
  const euler = new THREE.Euler();
  const f2 = (v) => v.toFixed(2).replace(".", ",").replace(/^-0,00$/, "0,00");

  function updatePanels(now) {
    if (now - panelT < 100) return;
    panelT = now;
    placePalette();
    $("status").innerHTML = camOn
      ? `Suivi des mains <b>${fps} i/s</b> · ${tracker?.delegate === "GPU" ? "carte graphique" : "processeur"}`
      : fakeHands
        ? "Mains simulées"
        : "Mode souris · caméra coupée";
    const hands = $("hands");
    if (!camOn && !fakeHands) {
      hands.innerHTML = "";
    } else if (!handSet.tracks.length) {
      hands.innerHTML = '<p class="empty">Montre ta main à la caméra, paume vers l\'écran.</p>';
    } else {
      hands.innerHTML = handSet.tracks
        .map((tr) => {
          const meter = Math.max(0, Math.min(1, 1 - tr.pinchRatio / (settings.pinchOn * 2.2)));
          const name = HAND_NAMES[tr.label] || "Main";
          return `<div class="hand-row${tr.state !== "idle" ? " active" : ""}"><header><span>${name}</span><b>${tr.lost ? "Perdue…" : tr.pose}</b></header><div class="meter" title="Pincement"><i style="width:${(meter * 100).toFixed(0)}%"></i><s></s></div></div>`;
        })
        .join("");
    }
    const o = manip.selected;
    if (o && !o.dying) {
      const p = o.position;
      euler.setFromQuaternion(o.quaternion, "YXZ");
      const d = (r) => Math.round((r * 180) / Math.PI);
      $("insp-name").textContent = o.name;
      $("insp-pos").textContent = `${f2(p.x)}  ${f2(p.y)}  ${f2(p.z)}`;
      $("insp-rot").textContent = `${d(euler.x)}°  ${d(euler.y)}°  ${d(euler.z)}°`;
      $("insp-scale").textContent = `${Math.round(o.s * 100)} %`;
    } else if (o?.dying) {
      manip.select(null);
    }
    const armed = [...manip.grabs].some((g) => g.kind === "object");
    const hot = armed && [...manip.agents.values()].some((st) => st.grab?.kind === "object" && manip.hooks.trashAt(st.x, st.y));
    $("trash").classList.toggle("armed", armed);
    $("trash").classList.toggle("hot", hot);
  }

  let lastUi = null;
  function markHandUi() {
    let el = null;
    for (const st of manip.agents.values()) if (st.kind === "hand" && st.hoverUi) el = st.hoverUi;
    if (el !== lastUi) {
      lastUi?.classList.remove("hand-over");
      el?.classList.add("hand-over");
      lastUi = el;
    }
  }

  // ---------- boucle ----------
  function frame(now) {
    requestAnimationFrame(frame);
    let raw = null;
    if (fakeHands) raw = fakeHands;
    else if (fakeFrame) {
      raw = fakeFrame;
      fakeFrame = null;
    } else if (camOn && tracker?.rec) raw = tracker.detect(video, now);
    if (raw) {
      if (camOn && (video.videoWidth !== view.vw || video.videoHeight !== view.vh)) updateView();
      handSet.update(raw, now, view.vw, view.vh);
      fpsCount++;
      for (const ev of handSet.events) {
        const [x, y] = toScreen(...ev.track.pinchV);
        const target = holo.pick(x, y) || manip.selected;
        if (!target) toast("Vise un objet avec la main");
        else if (ev.type === "duplicate") duplicate(target);
        else removeObject(target);
      }
    }
    if (now - fpsT > 1000) {
      fps = fpsCount;
      fpsCount = 0;
      fpsT = now;
    }
    handSet.tick(now);
    const agents = handAgents();
    for (const p of pointers.values()) if (p.x != null) agents.push({ ...p, size: null, roll: null });
    manip.update(agents);
    jarvis?.update(now);
    markHandUi();
    holo.render(now);
    drawHud(now);
    drawSensor();
    drawCompass();
    updatePanels(now);
  }

  // ---------- démarrage ----------
  const saved = store.get("holo.scene.v1", null);
  holo.load(saved?.objects?.length ? saved.objects : DEFAULT_SCENE);
  if (saved?.orbit) {
    Object.assign(holo.orbit, saved.orbit);
    holo.applyOrbit();
  }
  resize();
  applySettings();
  jarvis = createJarvis({
    holo,
    manip,
    settings,
    pushHistory,
    save,
    undo,
    resetScene,
    toast,
    persist: applySettings,
    openHelp: openVoiceHelp,
    camOn: () => camOn,
    startCamera,
    stopCamera,
  });
  $("start-voice").checked = settings.micOn !== false;
  $("start-voice-row").hidden = !jarvis.supported;
  requestAnimationFrame(frame);

  // Visites suivantes : ce que le navigateur a gardé comme autorisé se rallume
  // tout seul, sans clic. La voix allumée la dernière fois redémarre aussi
  // (le navigateur redemande l'accord s'il ne l'a pas gardé).
  const permission = (name) =>
    navigator.permissions
      ? navigator.permissions.query({ name }).then(
          (p) => p.state,
          () => "unknown",
        )
      : Promise.resolve("unknown");
  Promise.all([permission("camera"), permission("microphone")]).then(([cam, mic]) => {
    const voice = jarvis.supported && settings.micOn !== false && !jarvis.state().wanted;
    const camReady = cam === "granted" ? startCamera() : null;
    if (voice && (mic === "granted" || (mic === "prompt" && settings.micOn === true && cam === "granted"))) jarvis.start();
    // Autorisation donnée la dernière fois mais pas gardée (« cette fois » seulement) :
    // on explique quoi choisir, sur l'accueil ou, s'il s'efface, en message.
    const forgot = (cam === "prompt" && settings.camOk) || (mic === "prompt" && settings.micOk && settings.micOn !== false);
    if (forgot) {
      $("start-tip").hidden = false;
      camReady?.then(() => camOn && toast("Pour ne plus avoir à autoriser le micro : quand le navigateur le demande, autorise-le pour ce site (pas seulement cette fois).", 9000));
    }
  });

  // Outil de test : mains simulées (mêmes données que MediaPipe) et état de la scène.
  window.holoDebug = {
    setHands(list) {
      fakeHands = list;
      if (!list) handSet.tracks = [];
    },
    feedHands(list) {
      fakeFrame = list;
    },
    holo,
    handSet,
    say: (text) => jarvis.say(text),
    voice: () => jarvis.state(),
    state() {
      return {
        W,
        H,
        orbit: { ...holo.orbit, target: holo.orbit.target.toArray() },
        selected: manip.selected?.name ?? null,
        objects: holo.objects.map((o) => ({
          name: o.name,
          type: o.type,
          p: o.position.toArray(),
          q: o.quaternion.toArray(),
          s: o.s,
          color: o.hue,
          spin: o.spin,
          screen: holo.project(o.position),
          grabbed: o.grabbed,
          dying: Boolean(o.dying),
        })),
        tracks: handSet.tracks.map((t) => ({ id: t.id, state: t.state, pose: t.pose, pinchRatio: t.pinchRatio, curls: t.curls, lost: t.lost })),
        agents: [...manip.agents.values()].map((a) => ({
          id: a.id,
          mode: a.mode,
          lost: a.lost,
          x: Math.round(a.x),
          y: Math.round(a.y),
          grab: a.grab?.kind ?? null,
          rot: a.rot ? (a.rot.target === "camera" ? "camera" : a.rot.target.name) : null,
        })),
        history: history.length,
      };
    },
  };
}
