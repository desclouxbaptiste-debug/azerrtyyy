// Guide pas à pas pour apprendre les gestes, une action à la fois.
// Chaque étape montre une main fantôme qui fait le geste en boucle, et ne
// passe à la suite que quand on l'a vraiment réussi (avec un petit son et un
// « Bien joué »). On peut passer une étape ou quitter ; le bouton « Tutoriel »
// ou « OK Jarvis, montre-moi les gestes » le relance.

import { HAND_LINKS } from "./hands.js";

// Main en « unités de main » : poignet en (0, 0), doigts vers le haut.
const OPEN = [[0, 0], [-0.35, -0.15], [-0.6, -0.4], [-0.8, -0.6], [-0.95, -0.8], [-0.35, -0.95], [-0.4, -1.35], [-0.42, -1.6], [-0.44, -1.82], [0, -1], [0, -1.45], [0, -1.72], [0, -1.95], [0.3, -0.95], [0.33, -1.35], [0.35, -1.6], [0.37, -1.8], [0.55, -0.85], [0.62, -1.15], [0.66, -1.35], [0.7, -1.52]];
const PINCH = OPEN.map((p) => p.slice());
Object.assign(PINCH, { 3: [-0.72, -0.85], 4: [-0.66, -1.18], 6: [-0.45, -1.3], 7: [-0.58, -1.42], 8: [-0.68, -1.24] });
const FIST = OPEN.map((p) => p.slice());
Object.assign(FIST, { 3: [-0.55, -0.7], 4: [-0.3, -0.9], 6: [-0.42, -1.2], 7: [-0.38, -0.95], 8: [-0.33, -0.75], 10: [0, -1.25], 11: [0.02, -0.98], 12: [0.02, -0.78], 14: [0.3, -1.15], 15: [0.3, -0.92], 16: [0.28, -0.74], 18: [0.55, -1.05], 19: [0.52, -0.88], 20: [0.48, -0.72] });

const CYAN = "#38d9ff";
const ORANGE = "#ff9a3c";

export const STEPS = [
  {
    id: "hand",
    title: "Montre ta main",
    text: "Paume vers l'écran, à hauteur de poitrine, coude plié : c'est la position la moins fatigante.",
    demo: "hand",
    done: (s) => s.handFor > 700,
  },
  {
    id: "aim",
    title: "Vise un objet",
    text: "Amène le cercle sur un objet : il s'éclaire. C'est celui-là que tu attraperas.",
    demo: "aim",
    done: (s) => s.hoverFor > 450,
  },
  {
    id: "grab",
    title: "Pince pour l'attraper",
    text: "Rapproche le pouce et l'index sur l'objet, les autres doigts détendus. Un déclic confirme la prise.",
    demo: "pinch",
    event: (e) => e.type === "grab",
  },
  {
    id: "move",
    title: "Déplace-le, puis lâche",
    text: "Garde les doigts serrés et bouge la main : l'objet suit. Ouvre les doigts pour le poser.",
    demo: "drag",
    event: (e) => e.type === "release" && e.moved > 60,
  },
  {
    id: "depth",
    title: "Éloigne-le, rapproche-le",
    text: "En le tenant, avance la main vers l'écran : il s'éloigne. Recule-la : il revient. La jauge à côté de la main le montre.",
    demo: "push",
    when: (s) => s.depthOn,
    done: (s) => s.depthUsed > 0.12,
  },
  {
    id: "rotate",
    title: "Fais-le tourner",
    text: "Ferme le poing sur un objet, puis tourne le poignet ou déplace la main. Ouvre la main pour arrêter.",
    demo: "fist",
    done: (s) => s.turned > 0.6,
  },
  {
    id: "two",
    title: "Agrandis à deux mains",
    text: "Pince l'objet avec les deux mains, puis écarte-les pour l'agrandir ou rapproche-les pour le réduire.",
    demo: "two",
    done: (s) => s.dualScale > 1.2 || (s.dualScale > 0 && s.dualScale < 0.83),
  },
];

export function createCoach({ el, canvas, settings, sfx, save, onClose }) {
  const ctx = canvas.getContext("2d");
  // Dessin net sur les écrans haute densité : 220 × 150 points logiques.
  const LW = 220;
  const LH = 150;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = LW * dpr;
  canvas.height = LH * dpr;
  const $ = (id) => el.querySelector(`#${id}`);
  let steps = [];
  let index = 0;
  let active = false;
  let cheer = 0; // instant du « Bien joué » en cours
  let finished = false;
  let t0 = 0;
  const live = { handFor: 0, hoverFor: 0, handSince: null, hoverSince: null };

  function visibleSteps(s) {
    return STEPS.filter((st) => !st.when || st.when(s));
  }

  function render() {
    const total = steps.length;
    if (finished) {
      $("coach-step").textContent = "Guide terminé";
      $("coach-title").textContent = "Tu connais l'essentiel";
      $("coach-text").textContent = "Pincer : attraper et déplacer · avancer ou reculer la main : profondeur · poing : tourner · deux mains : taille. Le bouton « Tutoriel », ou « OK Jarvis, montre-moi les gestes », relance ce guide.";
      $("coach-skip").hidden = true;
      $("coach-quit").textContent = "Terminer";
    } else {
      const st = steps[index];
      $("coach-step").textContent = `Étape ${index + 1} sur ${total}`;
      $("coach-title").textContent = cheer ? "Bien joué !" : st.title;
      $("coach-text").textContent = st.text;
      $("coach-skip").hidden = false;
      $("coach-skip").textContent = index === total - 1 ? "Passer" : "Passer cette étape";
      $("coach-quit").textContent = "Quitter le guide";
    }
    $("coach-dots").innerHTML = steps.map((_, i) => `<li class="${i < index || finished ? "done" : i === index ? "now" : ""}"></li>`).join("");
    el.classList.toggle("cheer", Boolean(cheer));
  }

  function next() {
    cheer = 0;
    live.hoverSince = null;
    live.handSince = null;
    t0 = performance.now();
    if (index < steps.length - 1) index++;
    else {
      finished = true;
      settings.coachDone = true;
      save?.();
    }
    render();
  }

  function succeed() {
    if (cheer || finished) return;
    cheer = performance.now();
    sfx?.play("success");
    render();
  }

  $("coach-skip").addEventListener("click", () => {
    if (!finished) next();
  });
  $("coach-quit").addEventListener("click", () => api.stop(true));

  const api = {
    get active() {
      return active;
    },
    get step() {
      return finished ? "end" : steps[index]?.id;
    },
    start(state = {}) {
      steps = visibleSteps(state);
      index = 0;
      finished = false;
      cheer = 0;
      active = true;
      t0 = performance.now();
      el.hidden = false;
      render();
    },
    stop(done = false) {
      if (!active) return;
      active = false;
      el.hidden = true;
      if (done) settings.coachDone = true;
      onClose?.();
    },
    // Événements des gestes (prise, lâcher…).
    event(e) {
      if (!active || finished || cheer) return;
      const st = steps[index];
      if (st.event?.(e)) succeed();
    },
    // À chaque image : état courant des mains.
    update(now, s) {
      if (!active) return;
      live.handSince = s.hands ? (live.handSince ?? now) : null;
      live.hoverSince = s.hover ? (live.hoverSince ?? now) : null;
      const state = { ...s, handFor: live.handSince == null ? 0 : now - live.handSince, hoverFor: live.hoverSince == null ? 0 : now - live.hoverSince };
      if (cheer && now - cheer > 1000) next();
      else if (!finished && !cheer && steps[index].done?.(state)) succeed();
      draw(now);
    },
  };

  // ---------- main fantôme ----------
  function pose(a, b, k) {
    return a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);
  }

  function drawHand(P, { x, y, scale = 30, rot = 0, mirror = false, tips = 0, alpha = 1 }) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const pts = P.map(([px, py]) => {
      const u = (mirror ? -px : px) * scale;
      const v = py * scale;
      return [x + u * c - v * s, y + u * s + v * c];
    });
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(56,217,255,0.75)";
    ctx.lineWidth = 2;
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (const [i, j] of HAND_LINKS) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[j][0], pts[j][1]);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#c8f5ff";
    for (let i = 0; i < 21; i++) {
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tips > 0) {
      // pouce et index éclairés : ce sont eux qui travaillent
      ctx.fillStyle = ORANGE;
      ctx.shadowColor = ORANGE;
      ctx.shadowBlur = 10 * tips;
      for (const i of [4, 8]) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 2.5 + 2.5 * tips, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    return pts;
  }

  function cube(x, y, size, ang, color, glow = 0) {
    const h = size / 2;
    const d = size * 0.35;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const R = (px, py) => [x + px * c - py * s, y + px * s + py * c];
    const f = [R(-h, -h), R(h, -h), R(h, h), R(-h, h)];
    const b = f.map(([px, py]) => [px + d, py - d]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.fillStyle = "rgba(56,217,255,0.08)";
    ctx.beginPath();
    for (const q of [b, f]) {
      ctx.moveTo(q[0][0], q[0][1]);
      for (const p of q.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
    }
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(f[i][0], f[i][1]);
      ctx.lineTo(b[i][0], b[i][1]);
    }
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function ring(x, y, r, color, w = 1.5) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function text(t, x, y, color = "#86b9c9") {
    ctx.font = "500 11px 'Chakra Petch', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
  }

  const ease = (k) => k * k * (3 - 2 * k);
  const clamp01 = (k) => Math.min(1, Math.max(0, k));
  // phase 0 → 1 sur une période, avec des pauses aux deux bouts
  const phase = (t, period, a = 0.2, b = 0.8) => ease(clamp01(((t % period) / period - a) / (b - a)));

  function draw(now) {
    const W = LW;
    const H = LH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const t = (now - t0) / 1000;
    if (finished) {
      cube(W / 2, H / 2 + 6, 46, t * 0.6, ORANGE, 12);
      return;
    }
    if (cheer) {
      const k = clamp01((now - cheer) / 400);
      ring(W / 2, H / 2, 20 + 26 * k, `rgba(255,154,60,${1 - k * 0.6})`, 3);
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 14, H / 2);
      ctx.lineTo(W / 2 - 3, H / 2 + 11);
      ctx.lineTo(W / 2 + 16, H / 2 - 12);
      ctx.stroke();
      return;
    }
    const demo = steps[index].demo;
    const pinchPt = (pts) => [(pts[4][0] + pts[8][0]) / 2, (pts[4][1] + pts[8][1]) / 2];
    if (demo === "hand") {
      const k = Math.sin(t * 2.2);
      drawHand(OPEN, { x: W / 2 + 6 + k * 10, y: H - 14, scale: 40, rot: k * 0.08, alpha: 0.6 + 0.4 * clamp01(t * 2) });
      text("paume vers l'écran", W / 2, 14);
    } else if (demo === "aim") {
      const k = phase(t, 2.6, 0.1, 0.6);
      const cx = W - 48;
      const cy = 58;
      // la main glisse jusqu'à ce que le cercle touche le cube
      const x = 70 + k * (cx - 66);
      const pts = drawHand(OPEN, { x, y: H - 8, scale: 32 });
      const [px, py] = pinchPt(pts);
      const near = Math.hypot(px - cx, py - cy) < 40;
      cube(cx, cy, 34, 0.2, near ? "#e9fcff" : CYAN, near ? 14 : 0);
      ring(px, py, 13, near ? "#e9fcff" : CYAN, 1.6);
      if (near) text("il s'éclaire", cx, 18, "#dff8ff");
    } else if (demo === "pinch") {
      const k = phase(t, 2.2, 0.15, 0.55);
      const P = pose(OPEN, PINCH, k);
      const pts = drawHand(P, { x: W / 2 + 22, y: H - 8, scale: 38, tips: k });
      const [px, py] = pinchPt(pts);
      const held = k > 0.95;
      cube(px - 34, py - 2, 34, 0.2, held ? ORANGE : "#e9fcff", held ? 14 : 4);
      ring(px, py, 22 - 12 * k, held ? ORANGE : CYAN, 1.8);
      if (held) {
        const b = clamp01(((t % 2.2) / 2.2 - 0.55) / 0.2);
        ring(px - 34, py - 2, 24 + 18 * b, `rgba(255,154,60,${1 - b})`, 2);
      }
      text(held ? "déclic : attrapé" : "pouce contre index", W / 2, 14, held ? "#ffd9b3" : "#86b9c9");
    } else if (demo === "drag") {
      const p = (t % 3.2) / 3.2;
      const move = ease(clamp01((p - 0.1) / 0.55));
      const open = ease(clamp01((p - 0.72) / 0.12));
      const x = 78 + move * (W - 130);
      const P = pose(PINCH, OPEN, open);
      const pts = drawHand(P, { x, y: H - 8, scale: 34, tips: 1 - open });
      const py = pinchPt(pts)[1];
      cube(x - 52, py - 2, 30, 0.2, open > 0.5 ? CYAN : ORANGE, open > 0.5 ? 0 : 12);
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = "rgba(56,217,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(30, 40);
      ctx.lineTo(W - 30, 40);
      ctx.stroke();
      ctx.setLineDash([]);
      text(open > 0.5 ? "doigts ouverts : posé" : "doigts serrés : il suit", W / 2, 14, open > 0.5 ? "#dff8ff" : "#ffd9b3");
    } else if (demo === "push") {
      const k = (Math.sin(t * 1.6) + 1) / 2; // 0 : main reculée, 1 : main avancée
      const sc = 30 + 13 * k;
      drawHand(PINCH, { x: 74, y: H - 4, scale: sc, tips: 1 });
      cube(W - 52, 66, 44 - 22 * k, 0.2, ORANGE, 10);
      text(k > 0.5 ? "main vers l'écran : plus loin" : "main reculée : plus près", W / 2, 14, "#ffd9b3");
      // jauge de profondeur
      const gx = W - 14;
      ctx.strokeStyle = "rgba(56,217,255,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, 34);
      ctx.lineTo(gx, 104);
      ctx.stroke();
      ctx.fillStyle = ORANGE;
      ctx.beginPath();
      ctx.arc(gx, 104 - 70 * k, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (demo === "fist") {
      const rot = Math.sin(t * 1.8) * 0.45;
      const close = phase(t, 4, 0.02, 0.12) * (1 - phase(t, 4, 0.88, 0.98));
      const P = pose(OPEN, FIST, close);
      drawHand(P, { x: 66, y: H - 16, scale: 38, rot: rot * close });
      const turning = close > 0.9;
      cube(W - 56, 64, 38, 0.2 + (turning ? rot * 2 : 0), turning ? ORANGE : CYAN, turning ? 12 : 0);
      if (turning) {
        ctx.strokeStyle = ORANGE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(W - 56, 64, 34, -2.4, -0.6);
        ctx.stroke();
      }
      text(turning ? "poing fermé : il tourne" : "ferme le poing sur l'objet", W / 2, 14, turning ? "#ffd9b3" : "#86b9c9");
    } else if (demo === "two") {
      const k = (Math.sin(t * 1.5) + 1) / 2;
      const spread = 34 + 26 * k;
      drawHand(PINCH, { x: W / 2 - spread - 14, y: H - 4, scale: 27, tips: 1, rot: 0.3 });
      drawHand(PINCH, { x: W / 2 + spread + 14, y: H - 4, scale: 27, tips: 1, mirror: true, rot: -0.3 });
      cube(W / 2, 62, 22 + 30 * k, 0.2, ORANGE, 10);
      text("écarte : plus grand", W / 2, 14, "#ffd9b3");
    }
  }

  return api;
}
