// Suivi des mains : MediaPipe (reconnaissance de gestes, qui donne aussi les
// 21 repères de chaque main), filtre « One Euro » contre les tremblements, et
// reconnaissance des gestes de contrôle avec hystérésis et délais pour qu'un
// geste ne s'allume ni ne s'éteigne par erreur.
import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

function wasmBase() {
  try {
    return new URL("./wasm", import.meta.resolve("@mediapipe/tasks-vision")).href;
  } catch {
    return "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
  }
}

async function fetchBytes(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Modèle introuvable (${res.status})`);
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress(got, total);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

export class HandTracker {
  async init(onStatus) {
    onStatus("Chargement du moteur de vision…");
    const fileset = await FilesetResolver.forVisionTasks(wasmBase());
    const mb = (n) => (n / 1048576).toFixed(1).replace(".", ",");
    const buf = await fetchBytes(MODEL_URL, (got, total) =>
      onStatus(total ? `Modèle de la main : ${mb(got)} / ${mb(total)} Mo` : `Modèle de la main : ${mb(got)} Mo`, total ? got / total : 0),
    );
    onStatus("Démarrage de la reconnaissance…");
    const options = (delegate) => ({
      baseOptions: { modelAssetBuffer: buf.slice(), delegate },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    try {
      this.rec = await GestureRecognizer.createFromOptions(fileset, options("GPU"));
      this.delegate = "GPU";
    } catch {
      this.rec = await GestureRecognizer.createFromOptions(fileset, options("CPU"));
      this.delegate = "CPU";
    }
    this.lastVideoTime = -1;
    this.lastTs = 0;
  }

  // Renvoie null s'il n'y a pas d'image nouvelle, sinon la liste des mains brutes.
  detect(video, now) {
    if (!this.rec || video.readyState < 2 || video.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = video.currentTime;
    const ts = Math.max(Math.round(now), this.lastTs + 1);
    this.lastTs = ts;
    const r = this.rec.recognizeForVideo(video, ts);
    const hd = r.handedness ?? r.handednesses ?? [];
    return (r.landmarks ?? []).map((lm, i) => ({
      lm: lm.map((p) => [p.x, p.y, p.z]),
      wl: (r.worldLandmarks?.[i] ?? []).map((p) => [p.x, p.y, p.z]),
      label: hd[i]?.[0]?.categoryName ?? "",
      gesture: r.gestures?.[i]?.[0] ? { name: r.gestures[i][0].categoryName, score: r.gestures[i][0].score } : null,
    }));
  }
}

// Filtre « One Euro » (Casiez et al.) : lisse fort quand la main est immobile,
// presque pas quand elle bouge vite, d'où peu de tremblement et peu de retard.
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

export class OneEuro {
  constructor(n, group, params) {
    this.n = n;
    this.g = group;
    this.p = params;
    this.x = null;
    this.dx = new Float64Array(n / group);
  }

  reset() {
    this.x = null;
  }

  filter(v, t) {
    if (!this.x) {
      this.x = Float64Array.from(v);
      this.dx.fill(0);
      this.t = t;
      return this.x;
    }
    const dt = Math.min(0.2, Math.max(1e-3, t - this.t));
    this.t = t;
    const { minCutoff, beta, dCutoff = 1 } = this.p();
    const ad = alpha(dCutoff, dt);
    for (let k = 0; k < this.n / this.g; k++) {
      let sp = 0;
      for (let j = 0; j < this.g; j++) {
        const i = k * this.g + j;
        sp += ((v[i] - this.x[i]) / dt) ** 2;
      }
      this.dx[k] = ad * Math.sqrt(sp) + (1 - ad) * this.dx[k];
      const a = alpha(minCutoff + beta * this.dx[k], dt);
      for (let j = 0; j < this.g; j++) {
        const i = k * this.g + j;
        this.x[i] = a * v[i] + (1 - a) * this.x[i];
      }
    }
    return this.x;
  }
}

export const HAND_LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const FINGERS = [
  [5, 8],
  [9, 12],
  [13, 16],
  [17, 20],
];

const d3 = (a, i, j) => Math.hypot(a[i * 3] - a[j * 3], a[i * 3 + 1] - a[j * 3 + 1], a[i * 3 + 2] - a[j * 3 + 2]);
const flat = (pts) => pts.flat();

const HOLDS = { Victory: "duplicate", Thumb_Down: "delete" };
const HOLD_MS = 900;
const GRACE_MS = 320;

export class HandSet {
  constructor(settings) {
    this.settings = settings;
    this.tracks = [];
    this.nextId = 1;
    this.events = [];
  }

  // raw : mains brutes (repères normalisés) ; vw, vh : taille de l'image vidéo.
  update(raw, now, vw, vh) {
    this.events = [];
    const t = now / 1000;
    const centers = raw.map((h) => palmCenter(h.lm));
    const pairs = [];
    raw.forEach((h, i) =>
      this.tracks.forEach((tr, j) => {
        const d = Math.hypot(centers[i][0] - tr.c[0], centers[i][1] - tr.c[1]) + (tr.label && h.label !== tr.label ? 0.08 : 0);
        if (d < 0.35) pairs.push([d, i, j]);
      }),
    );
    pairs.sort((a, b) => a[0] - b[0]);
    const usedRaw = new Set();
    const usedTr = new Set();
    const assign = new Map();
    for (const [, i, j] of pairs) {
      if (usedRaw.has(i) || usedTr.has(j)) continue;
      usedRaw.add(i);
      usedTr.add(j);
      assign.set(i, this.tracks[j]);
    }
    raw.forEach((h, i) => {
      let tr = assign.get(i);
      if (!tr) {
        tr = this.newTrack();
        this.tracks.push(tr);
      } else if (now - tr.seen > 120) {
        tr.fLm.reset();
        tr.fW.reset();
        tr.fSize.reset();
      }
      this.feed(tr, h, centers[i], now, t, vw, vh);
    });
    this.tracks.forEach((tr) => {
      if (tr.seen !== now) tr.lost = true;
    });
    this.tracks = this.tracks.filter((tr) => now - tr.seen <= GRACE_MS);
    return this.tracks;
  }

  newTrack() {
    const s = this.settings;
    return {
      id: `main-${this.nextId++}`,
      label: "",
      state: "idle",
      stateSince: 0,
      pending: null,
      hold: null,
      fLm: new OneEuro(63, 3, () => ({ minCutoff: s.smooth, beta: 0.006, dCutoff: 1 })),
      fW: new OneEuro(63, 3, () => ({ minCutoff: 3, beta: 2, dCutoff: 1 })),
      fSize: new OneEuro(1, 1, () => ({ minCutoff: s.smooth * 0.6, beta: 0.004, dCutoff: 1 })),
    };
  }

  feed(tr, h, c, now, t, vw, vh) {
    tr.seen = now;
    tr.lost = false;
    tr.c = c;
    tr.label = h.label || tr.label;
    tr.gesture = h.gesture;
    // Repères en pixels vidéo (z à la même échelle que x) pour le lissage.
    const px = new Float64Array(63);
    h.lm.forEach((p, i) => {
      px[i * 3] = p[0] * vw;
      px[i * 3 + 1] = p[1] * vh;
      px[i * 3 + 2] = p[2] * vw;
    });
    tr.lm = tr.fLm.filter(px, t);
    tr.w = h.wl.length === 21 ? tr.fW.filter(flat(h.wl), t) : tr.lm;
    const lm = tr.lm;
    const raw = (d3(lm, 0, 5) + d3(lm, 0, 17) + d3(lm, 5, 17)) / 3;
    tr.size = tr.fSize.filter([raw], t)[0];
    tr.pinchV = [(lm[12] + lm[24]) / 2, (lm[13] + lm[25]) / 2];
    tr.palmV = [0, 5, 9, 13, 17].reduce((a, i) => [a[0] + lm[i * 3] / 5, a[1] + lm[i * 3 + 1] / 5], [0, 0]);
    this.classify(tr, now);
  }

  classify(tr, now) {
    const s = this.settings;
    const w = tr.w;
    const palm = Math.max(1e-6, d3(w, 0, 9));
    tr.pinchRatio = d3(w, 4, 8) / palm;
    tr.curls = FINGERS.map(([m, tip]) => d3(w, 0, tip) / Math.max(1e-6, d3(w, 0, m)));
    const [ci, cm, cr, cp] = tr.curls;
    const g = tr.gesture;
    const modelFist = g?.name === "Closed_Fist" && g.score > 0.55;
    const fistNow = (ci < 1.0 && cm < 1.1 && cr < 1.1 && cp < 1.15) || (modelFist && ci < 1.15);
    const fistHold = (ci < 1.15 && cm < 1.25 && cr < 1.25 && cp < 1.3) || modelFist;
    const pinchNow = tr.pinchRatio < s.pinchOn && ci > 0.95;
    const release = tr.pinchRatio > s.pinchOn * 1.4;
    // Instant où le pouce et l'index commencent à s'écarter : au lâcher, l'objet
    // revient où il était à ce moment-là.
    if (tr.pinchRatio > s.pinchOn) tr.openSince ??= now;
    else tr.openSince = null;
    const span = s.pinchOn * 2.2 - s.pinchOn;
    tr.pinchStrength = Math.min(1, Math.max(0, (s.pinchOn * 2.2 - tr.pinchRatio) / span));

    let want = tr.state;
    let delay = 0;
    if (tr.state === "idle") {
      // Pouce contre index : c'est une prise, même si les autres doigts sont repliés.
      if (pinchNow) [want, delay] = ["pinch", 30];
      else if (fistNow) [want, delay] = ["fist", 110];
    } else if (tr.state === "pinch") {
      // Tant que le pouce et l'index se touchent, c'est une prise : replier les
      // autres doigts ne la change pas en poing (donc pas de rotation surprise).
      if (release) [want, delay] = ["idle", 60];
    } else if (tr.state === "fist" && !fistHold) {
      [want, delay] = [pinchNow ? "pinch" : "idle", 140];
    }
    if (want === tr.state) tr.pending = null;
    else if (!tr.pending || tr.pending.state !== want) tr.pending = { state: want, since: now };
    if (tr.pending && now - tr.pending.since >= delay) {
      tr.state = tr.pending.state;
      tr.stateSince = now;
      tr.pending = null;
    }

    // Gestes à maintenir : V = dupliquer, pouce vers le bas = supprimer.
    const holdName = tr.state === "idle" && g && g.score > 0.6 && HOLDS[g.name] ? g.name : null;
    if (holdName) {
      if (!tr.hold || tr.hold.name !== holdName) tr.hold = { name: holdName, since: now, last: now, fired: false };
      tr.hold.last = now;
      tr.hold.progress = Math.min(1, (now - tr.hold.since) / HOLD_MS);
      if (tr.hold.progress >= 1 && !tr.hold.fired) {
        tr.hold.fired = true;
        this.events.push({ type: HOLDS[holdName], track: tr });
      }
    } else if (tr.hold && now - tr.hold.last > 160) {
      tr.hold = null;
    }

    tr.pose = tr.state === "pinch" ? "Pincement" : tr.state === "fist" ? "Poing" : poseName(tr.curls, g);
  }
}

function palmCenter(lm) {
  let x = 0;
  let y = 0;
  for (const i of [0, 5, 9, 13, 17]) {
    x += lm[i][0] / 5;
    y += lm[i][1] / 5;
  }
  return [x, y];
}

function poseName(curls, g) {
  if (g?.name === "Victory" && g.score > 0.6) return "V";
  if (g?.name === "Thumb_Down" && g.score > 0.6) return "Pouce en bas";
  if (g?.name === "Thumb_Up" && g.score > 0.6) return "Pouce levé";
  const ext = curls.map((c) => c > 1.45);
  if (ext.every(Boolean)) return "Main ouverte";
  if (ext[0] && !ext[1] && !ext[2] && !ext[3]) return "Index pointé";
  return "Main";
}
