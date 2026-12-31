// « Essai combat anime » — ten seconds of a hand-drawn-style anime fight between two invented fighters, Ren and Vorn.
// Everything is vector ink and cel shading on a 2D canvas (lib/anime2d.js); figures move on twos, the camera on ones.
// Nobody is hit: the blows meet fist to fist and turn into energy. The impact frame is dark ink, never a white flash.
const HEROS = {
  peau: "#EDBE9E", ombre: "#B07A78", ligne: "#8A5058", cheveux: { base: "#33406A", ombre: "#1A2140", reflet: "#86A8E8", sourcil: "#161B34" },
  oeil: { c0: "#0B2C50", c1: "#2F9AE0", c2: "#B6F6FF" },
  marques(c, P) { trait(c, [P(96, 44, 120), P(112, 66, 112), P(124, 96, 100)], 1, 5, 1, "#A05A5A"); },
  derriere(c, { X, t }) { const K = this.cheveux, s = (i, a = 9) => Math.sin(t * 5 + i * 1.7) * a;
    for (const [x, y, x1, y1, w, b] of [[-120, -150, -300, -210, 130, 26], [-140, -60, -310, -40, 120, 20], [-130, 10, -262, 120, 110, -16], [130, -150, 280, -250, 130, -24], [140, -70, 310, -90, 120, -20], [130, 0, 270, 90, 110, 18], [-60, -200, -170, -370, 140, 24], [70, -210, 130, -390, 140, -20], [0, -210, -20, -410, 150, 14]])
      meche(c, X(x, -40), y, X(x1, -80) + s(x), y1 + s(y, 6), w, b, { ...K, base: K.ombre, ombre: "#0F1430" }, { reflet: 0 }); },
  devant(c, { X, t }) { const K = this.cheveux, s = (i, a = 6) => Math.sin(t * 5 + i * 1.3) * a;
    forme(c, [[X(-172, -10), -40, 1], [X(-186, -20), -150], [X(-120, 0), -262], [X(0, 10), -300], [X(120, 0), -262], [X(186, -20), -150], [X(172, -10), -40, 1], [X(140, 60), -120], [X(60, 110), -170], [X(-60, 110), -170], [X(-140, 60), -120]], K.base, { trait: 4, dedans: d => { tache(d, [[X(40, 20), -320], [X(220, 0), -300], [X(220, 0), -20], [X(120, 40), -110], [X(110, 40), -210]], K.ombre); } });
    for (const [x, y, x1, y1, w, b, cote] of [[-130, -190, -196, 40, 84, 18, 1], [138, -190, 200, 30, 84, -18, 1], [-30, -262, -150, -330, 90, 20, -1], [50, -262, 170, -340, 90, -20, 1], [-90, -220, -140, -24, 86, 16, 1], [96, -220, 136, -34, 86, -14, 1], [-50, -232, -76, 2, 92, 14, 1], [52, -232, 70, -20, 88, -12, 1], [0, -240, 8, 26, 100, 16, 1]])
      meche(c, X(x, 100), y, X(x1, 150) + s(x + y1), y1 + s(x, 3), w, b, K, { cote }); },
};
const MECHANT = {
  peau: "#A9A3BE", ombre: "#5F5884", ligne: "#4A3E68", menton: 16, sourcilE: 1.35, sourcilY: -46, oeilL: 1.04, crocs: true, sansOreilles: false, frontClair: true, cou: 92,
  cheveux: { base: "#E6E2EE", ombre: "#8E86B0", reflet: "#FFFFFF", sourcil: "#2A2238" },
  oeil: { sclere: "#1A0E1E", c0: "#5A0420", c1: "#FF2E6A", c2: "#FFD0DC", fente: true, iris: 21, lueur: "rgba(255,40,110,.65)", pli: "#3A2C50" },
  marques(c, P) { for (const s of [-1, 1]) { tache(c, [[...P(s * 70, 44, 140), 1], P(s * 92, 60, 125), [...P(s * 78, 176, 120), 1], P(s * 62, 70, 140)], "#7A1040", 0.95); tache(c, [[...P(s * 112, 34, 110), 1], P(s * 128, 50, 100), [...P(s * 122, 122, 90), 1], P(s * 106, 58, 110)], "#7A1040", 0.95); }
    tache(c, [[...P(0, -168, 160), 1], P(16, -130, 165), [...P(0, -84, 168), 1], P(-16, -130, 165)], "#C81E5A"); },
  derriere(c, { X, t }) { const K = this.cheveux, s = (i, a = 14) => Math.sin(t * 4.4 + i * 1.7) * a;
    for (const [x, y, x1, y1, w, b] of [[-130, -120, -380, 260, 170, 60], [130, -120, 380, 240, 170, -60], [-110, -160, -300, 430, 180, 50], [110, -160, 310, 420, 180, -50], [-120, -180, -330, 40, 150, 40], [120, -180, 340, 30, 150, -40]])
      meche(c, X(x, -60), y, X(x1, -120) + s(x), y1 + s(y, 8), w, b, { ...K, base: "#8E86B0", ombre: "#5A5284" }, { reflet: 0 }); },
  devant(c, { X, t }) { const K = this.cheveux, s = (i, a = 7) => Math.sin(t * 4.4 + i * 1.3) * a;
    // horns
    for (const e of [-1, 1]) { const h = [[X(e * 78, 60), -236, 1], [X(e * 120, 50), -330], [X(e * 190, 20), -400], [X(e * 262, 0), -520, 1], [X(e * 268, -10), -400], [X(e * 216, 0), -286], [X(e * 156, 40), -190, 1]];
      forme(c, h, "#2E2838", { trait: 5, dedans: d => { tache(d, [[X(e * 90, 60), -240], [X(e * 134, 50), -326], [X(e * 206, 20), -398], [X(e * 262, 0), -520], [X(e * 190, 20), -420], [X(e * 104, 50), -340]], "#6A6080"); for (let i = 0; i < 5; i++) trait(d, [[X(e * (100 + i * 28), 50), -290 - i * 34], [X(e * (150 + i * 24), 30), -250 - i * 40]], 1, 5, 1); } }); }
    forme(c, [[X(-170, -10), 0, 1], [X(-192, -20), -140], [X(-126, 0), -250], [X(0, 10), -284], [X(126, 0), -250], [X(192, -20), -140], [X(170, -10), 0, 1], [X(150, 60), -110], [X(70, 110), -196], [X(0, 130), -212], [X(-70, 110), -196], [X(-150, 60), -110]], K.base, { trait: 4, dedans: d => tache(d, [[X(30, 20), -300], [X(230, 0), -290], [X(230, 0), 20], [X(140, 40), -90], [X(96, 60), -200]], K.ombre) });
    for (const [x, y, x1, y1, w, b, cote] of [[-120, -200, -214, 190, 92, 34, 1], [124, -200, 220, 180, 92, -34, 1], [-60, -232, -176, 40, 84, 30, 1], [64, -232, 178, 30, 84, -30, 1], [10, -246, 60, -60, 66, -20, 1]])
      meche(c, X(x, 100), y, X(x1, 110) + s(x + y1), y1 + s(x, 4), w, b, K, { cote }); },
};

const DUREE = 10, C = { A: 0, B: 1.72, C: 3.1, D: 4.4, E: 5.55, F: 6.35, G: 7.28, H: 8.62, I: 9.2 };
const PEAU_H = { base: HEROS.peau, ombre: HEROS.ombre, clair: "#FFE6CC" }, PEAU_M = { base: MECHANT.peau, ombre: MECHANT.ombre, clair: "#D8D2EA" };
const MANTEAU = { base: "#24505E", ombre: "#14303E", or: "#C89A48" }, ECHARPE = { base: "#D2502C", ombre: "#8A2A28" }, BANDE = { base: "#E2DACB", ombre: "#9A8C94" }, PANT = { base: "#3A3A4C", ombre: "#22222F" }, BOTTE = { base: "#5A4238", ombre: "#33262A" };
const ARMURE = { base: "#34304A", ombre: "#1C1930", os: "#CFC6C0", osO: "#857C8E" }, CAPE = { base: "#6A1240", ombre: "#380A28" };
const secousse = (t, a, s = 1) => [(Math.sin(t * 91 * s) + Math.sin(t * 57 * s + 1)) * a * 0.5, (Math.sin(t * 83 * s + 2) + Math.sin(t * 61 * s)) * a * 0.5];

// ---------------------------------------------------------------- painted sets (built once)
let CIEL, CIEL2, VILLE, SOL, GRAIN, FUMEE = [], FLOU = {}, TEXR;
function peindreDecors() {
  const orage = [[0, "#10131F"], [0.3, "#252C42"], [0.5, "#465070"], [0.68, "#8089A6"], [0.84, "#BFC3D2"], [1, "#EDEAEC"]];
  CIEL = nuages(760, 700, 7, orage, { echelle: 0.0062, haut: -0.12 });
  CIEL2 = nuages(760, 700, 23, [[0, "#1A2440"], [0.35, "#3C5078"], [0.6, "#8A9CC0"], [0.82, "#F0D8C4"], [1, "#FFF4E0"]], { echelle: 0.0058, haut: -0.06 });
  FUMEE = [3, 8, 14, 21].map(k => bouffee(300, k, [[0, "#2A2833"], [0.35, "#4C4854"], [0.6, "#7C7580"], [0.85, "#ABA2A6"], [1, "#CFC6C2"]]));
  const b = bruit(77); TEXR = toile2(540, 540, x => { const im = x.createImageData(540, 540); for (let j = 0; j < 540; j++) for (let i = 0; i < 540; i++) { const v = b(i * 0.02 + b(i * 0.01, j * 0.012, 2) * 3, j * 0.007, 5), w = b(i * 0.06, j * 0.05, 4), k = 90 + (Math.round((v * 0.65 + w * 0.35) * 8) / 8) * 200, n = (j * 540 + i) * 4; im.data[n] = im.data[n + 1] = k; im.data[n + 2] = Math.min(255, k * 1.04); im.data[n + 3] = 255; } x.putImageData(im, 0, 0); });
  VILLE = toile2(1600, 1100, (x, w, h) => {
    const r = rng(5), tex = (p, a) => { x.save(); x.clip(p); x.globalCompositeOperation = "multiply"; x.globalAlpha = a; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.drawImage(TEXR, i * 540, j * 540); x.restore(); };
    // cliffs: two planes of jagged rock with lit faces
    for (const [base, amp, cl, om, s0, a] of [[430, 300, "#5E6786", "#3C4462", 3, 0.6], [560, 250, "#4A5068", "#2A2F46", 9, 0.8]]) {
      const q = rng(s0), P = [[-20, h]], pics = []; let X = -20; while (X < w + 40) { const y = base - amp * (0.25 + 0.75 * Math.pow(Math.sin(X / w * 3.1 + s0) * 0.5 + 0.5, 1.4)) * (0.7 + q() * 0.5); P.push([X, y]); pics.push([X, y]); X += 40 + q() * 90; } P.push([w + 40, h]);
      const p = new Path2D(); P.forEach((v, i) => (i ? p.lineTo(...v) : p.moveTo(...v))); p.closePath(); x.fillStyle = om; x.fill(p); x.save(); x.clip(p);
      x.fillStyle = cl; for (const [u, v] of pics) { x.beginPath(); x.moveTo(u, v - 4); x.lineTo(u + 18 + q() * 20, v + 90 + q() * 60); x.lineTo(u + 4, v + 210 + q() * 90); x.lineTo(u + 20, v + 420); x.lineTo(u - 46 - q() * 30, v + 420); x.lineTo(u - 30, v + 170); x.closePath(); x.fill(); } x.restore(); tex(p, a);
      const g = x.createLinearGradient(0, base, 0, h); g.addColorStop(0, "rgba(120,130,160,0)"); g.addColorStop(1, "rgba(120,126,152,.55)"); x.save(); x.clip(p); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
    }
    // the village: round towers and houses with tiled roofs, broken
    const maison = (X, Y, L, H2, seed, tour) => { const q = rng(seed), mur = new Path2D(); const cass = q() > 0.45;
      mur.moveTo(X - L / 2, Y); mur.lineTo(X - L / 2, Y - H2); if (cass) { mur.lineTo(X - L * 0.1, Y - H2 * 0.94); mur.lineTo(X + L * 0.05, Y - H2 * 0.7); mur.lineTo(X + L * 0.2, Y - H2 * 0.78); mur.lineTo(X + L * 0.34, Y - H2 * 0.46); mur.lineTo(X + L / 2, Y - H2 * 0.4); } else mur.lineTo(X + L / 2, Y - H2); mur.lineTo(X + L / 2, Y); mur.closePath();
      x.fillStyle = "#6C6872"; x.fill(mur); x.save(); x.clip(mur); x.fillStyle = "#3A3846"; x.fillRect(X + L * 0.08, Y - H2, L, H2); x.fillStyle = "#1C1B26"; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if (q() > 0.25) { const u = X - L * 0.4 + i * L * 0.22, v = Y - H2 * 0.8 + j * H2 * 0.27; x.fillRect(u, v, L * 0.1, H2 * 0.13); x.fillStyle = "#8A8690"; x.fillRect(u, v - 4, L * 0.1, 4); x.fillStyle = "#1C1B26"; } x.restore(); tex(mur, 0.85); x.strokeStyle = "#14121C"; x.lineWidth = 3; x.stroke(mur);
      if (cass) { x.strokeStyle = "#1C1A24"; x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(X + L * (0.05 + i * 0.1), Y - H2 * 0.5); x.lineTo(X + L * (0.02 + i * 0.13), Y - H2 * (0.95 + q() * 0.25)); x.stroke(); } }
      const toit = (y, l, hh) => { const p = new Path2D(), l2 = cass ? l * 0.12 : l * 0.62; p.moveTo(X - l * 0.66, y + 10); p.quadraticCurveTo(X - l * 0.42, y - hh * 0.2, X - l * 0.24, y - hh); p.lineTo(X + (cass ? -l * 0.02 : l * 0.24), y - hh); if (!cass) p.quadraticCurveTo(X + l * 0.42, y - hh * 0.2, X + l * 0.66, y + 10); else { p.lineTo(X + l * 0.03, y - hh * 0.5); p.lineTo(X + l2, y - hh * 0.3); p.lineTo(X + l * 0.05, y + 10); } p.closePath();
        x.fillStyle = "#7A3038"; x.fill(p); x.save(); x.clip(p); x.fillStyle = "#43202E"; x.fillRect(X + l * 0.05, y - hh, l, hh * 1.3); x.strokeStyle = "rgba(20,10,20,.55)"; x.lineWidth = 3; for (let i = -9; i < 10; i++) { x.beginPath(); x.moveTo(X + i * l * 0.028, y - hh); x.lineTo(X + i * l * 0.076, y + 12); x.stroke(); } x.restore(); tex(p, 0.6); x.strokeStyle = "#14121C"; x.lineWidth = 3; x.stroke(p); };
      toit(Y - H2, L * 1.02, H2 * 0.42); if (tour) toit(Y - H2 * 0.52, L * 1.16, H2 * 0.16); };
    for (const m of [[150, 830, 250, 330, 3, 1], [420, 800, 200, 210, 11, 0], [690, 830, 300, 400, 6, 1], [960, 800, 210, 220, 17, 0], [1210, 830, 260, 340, 8, 1], [1450, 820, 240, 260, 13, 0]]) maison(...m);
    const g = x.createLinearGradient(0, 560, 0, 900); g.addColorStop(0, "rgba(120,126,150,0)"); g.addColorStop(1, "rgba(120,124,146,.6)"); x.save(); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
    for (let i = 0; i < 90; i++) { const s = 14 + r() * 44; caillou(x, r() * w, 850 + r() * 60, s, r() * 6, i + 3, "#8C8792", "#393643"); }
    x.fillStyle = "#4A4754"; x.fillRect(0, 880, w, 220);
  });
  SOL = toile2(1600, 900, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#6E6A78"); g.addColorStop(0.35, "#55515F"); g.addColorStop(1, "#25232E"); x.fillStyle = g; x.fillRect(0, 0, w, h); const q = rng(15), pl = (u, v) => [w / 2 + (u) * (90 + v * v * 900), v * v * h * 0.98];
    x.strokeStyle = "rgba(18,16,26,.75)"; for (let i = 0; i < 9; i++) { const v = i / 9 + 0.05; for (let k = -9; k < 9; k++) { const o = (i % 2) * 0.5, a = pl(k * 0.2 + o * 0.2, v), b2 = pl(k * 0.2 + 0.2 + o * 0.2, v), c2 = pl(k * 0.2 + 0.2 + o * 0.2, v + 0.11), d = pl(k * 0.2 + o * 0.2, v + 0.11), j = () => (q() - 0.5) * 14 * v; x.fillStyle = `rgba(${q() > 0.5 ? "150,146,160" : "30,28,40"},${0.08 + q() * 0.2})`; x.beginPath(); x.moveTo(a[0] + j(), a[1]); x.lineTo(b2[0] + j(), b2[1]); x.lineTo(c2[0] + j(), c2[1]); x.lineTo(d[0] + j(), d[1]); x.closePath(); x.fill(); x.lineWidth = 1 + 5 * v; x.stroke(); } }
    x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = 0.6; for (let i = 0; i < 3; i++) x.drawImage(TEXR, i * 540, 0, 540, h); x.restore();
    for (let i = 0; i < 60; i++) { const v = Math.pow(q(), 0.7), s = 5 + v * 42; caillou(x, q() * w, v * h, s, q() * 6, i + 40, "#8C8792", "#302D3A"); } });
  GRAIN = makeGrain(4, 3);
  FLOU.jour = toile2(540, 960, x => { x.filter = "blur(5px)"; x.drawImage(CIEL, -160, -60, 860, 760); x.drawImage(VILLE, -200, 330, 980, 640); });
}
/** The place: sky, village, ground. cx pans, h is the horizon height, z the zoom. */
function lieu(t, cx, h, z = 1, ciel = CIEL) {
  ctx.save(); ctx.translate(W / 2, h); ctx.scale(z, z); ctx.translate(-W / 2, -h);
  ctx.drawImage(ciel, -260 - cx * 0.2 - t * 9, h - 1420, 1640, 1500);
  ctx.drawImage(VILLE, -260 - cx * 0.5, h - 900, 1600, 1100); ctx.drawImage(SOL, -260 - cx, h - 40, 1600, Math.max(900, H - h + 60)); ctx.restore();
}
function fumee(t, n, y, o = {}) { const q = rng(o.seed || 2); for (let i = 0; i < n; i++) { const s = (o.taille || 420) * (0.6 + q() * 0.8), v = (o.vit || 60) * (0.5 + q()), X = ((q() * 1700 + t * v) % 1700) - 320, Y = y + (q() - 0.5) * (o.h || 160) - Math.sin(t + i) * 8; ctx.save(); ctx.globalAlpha = (o.a || 0.6) * (0.6 + q() * 0.4); ctx.translate(X, Y); ctx.rotate(q() * 6 + t * 0.12 * (i % 2 ? 1 : -1)); ctx.drawImage(FUMEE[i % 4], -s / 2, -s / 2, s, s); ctx.restore(); } }
function debris(t, n, o = {}) { const q = rng(o.seed || 9); for (let i = 0; i < n; i++) { const p = (q() + t * (0.25 + q() * 0.5) * (o.v || 1)) % 1, X = q() * 1200 - 60 + (o.dx || 0) * p, Y = lerp(o.y0 || 1800, o.y1 || 300, p), s = (6 + q() * q() * (o.gros || 46)); caillou(ctx, X, Y, s, t * (2 + q() * 5) * (i % 2 ? 1 : -1), i + 2, o.clair || "#8C8792", o.sombre || "#302D3A"); } }

// ---------------------------------------------------------------- cloth
/** A strip of cloth (scarf tail, cape edge) flying from (x, y) in direction a. */
function ruban(c, x, y, a, l, w, t, K, o = {}) {
  const P = [], n = 7; for (let i = 0; i <= n; i++) { const u = i / n, k = Math.sin(t * (o.f || 9) - u * 5 + (o.ph || 0)) * (o.amp || 0.16) * l * u; P.push([x + Math.cos(a) * l * u - Math.sin(a) * k, y + Math.sin(a) * l * u + Math.cos(a) * k + (o.poids || 0) * u * u]); }
  membre(c, P, [w * 0.7, w * 1.1, w * 0.9, w * 1.15, w * (o.bout ?? 0.5)], K, { trait: o.trait || 4, cote: o.cote || 1 });
}
function drape(c, haut, bas, t, K, o = {}) {   // a cape between a top edge and a torn, waving hem
  const n = 9, q = rng(o.seed || 4), B = []; for (let i = 0; i <= n; i++) { const u = i / n, X = lerp(bas[0][0], bas[1][0], u), Y = lerp(bas[0][1], bas[1][1], u); const k = Math.sin(t * 7 + i * 1.1) * (o.amp || 26); B.push([X + k, Y + (i % 2 ? -1 : 1) * (18 + q() * (o.dech || 46)) + k * 0.4, 1]); }
  forme(c, [...haut.map(p => [...p, 1]), ...B.reverse()], K.base, { trait: o.trait || 5, dedans: d => { for (let i = 0; i < 4; i++) { const u = (i + 0.4) / 4, X = lerp(haut[0][0], haut[haut.length - 1][0], 1 - u), Y = haut[0][1], X2 = lerp(bas[0][0], bas[1][0], u) + Math.sin(t * 7 + u * 9) * 26, Y2 = lerp(bas[0][1], bas[1][1], u) + 80, l = Math.abs(bas[1][0] - bas[0][0]) * 0.075 + 12; tache(d, [[X - 3, Y, 1], [X2 - l, Y2, 1], [X2 + l, Y2, 1]], K.ombre); } } });
}

// ---------------------------------------------------------------- busts for the close-ups (head units: eyes at y = 0)
function busteHeros(c, o) {
  const t = o.t; ruban(c, 90, 330, -0.35, 620, 80, t, ECHARPE, { amp: 0.13, trait: 6 }); ruban(c, 70, 350, -0.1, 520, 70, t + 0.4, ECHARPE, { amp: 0.14, ph: 1, trait: 6 });
  forme(c, [[-120, 280], [-250, 330], [-430, 410], [-520, 640], [-560, 1100], [560, 1100], [520, 640], [430, 410], [250, 330], [120, 280]], MANTEAU.base, { trait: 7, dedans: d => {
    tache(d, [[60, 280], [280, 330], [330, 520], [250, 760], [330, 1120], [640, 1120], [640, 300]], MANTEAU.ombre); tache(d, [[-430, 420], [-360, 560], [-400, 800], [-350, 1120], [-600, 1120], [-600, 400]], MANTEAU.ombre);
    tache(d, [[-70, 360, 1], [70, 360, 1], [120, 1120, 1], [-120, 1120, 1]], "#1A1A26"); for (const s of [-1, 1]) trait(d, [[s * 96, 380], [s * 120, 700], [s * 150, 1120]], 14, 16, 14, MANTEAU.or);
    for (const s of [-1, 1]) { trait(d, [[s * 420, 420], [s * 350, 540], [s * 360, 700]], 1, 7, 1); trait(d, [[s * 200, 420], [s * 230, 620], [s * 210, 760]], 1, 5, 1); } } });
  for (const s of [-1, 1]) forme(c, [[s * 236, 330], [s * 420, 380], [s * 520, 520], [s * 500, 600], [s * 380, 540], [s * 260, 450]], s < 0 ? "#3A7284" : "#1E4452", { trait: 6, dedans: d => trait(d, [[s * 262, 440], [s * 390, 526], [s * 500, 582]], 8, 10, 8, MANTEAU.or) });
  tete(c, HEROS, o);
  forme(c, [[-170, 236], [-80, 286], [0, 300], [90, 284], [176, 232], [214, 320], [150, 400], [0, 432], [-150, 404], [-212, 322]], ECHARPE.base, { trait: 6, dedans: d => { tache(d, [[20, 280], [220, 210], [240, 420], [0, 440], [90, 370]], ECHARPE.ombre); tache(d, [[-200, 236], [0, 296], [190, 236], [176, 270], [0, 326], [-190, 272]], ECHARPE.ombre); trait(d, [[-190, 330], [-60, 378], [80, 364]], 1, 6, 1); trait(d, [[-150, 380], [0, 408], [120, 390]], 1, 5, 1); } });
}
function busteMechant(c, o) {
  const t = o.t; drape(c, [[-300, 340], [300, 340]], [[-900, 1160], [900, 1160]], t, CAPE, { amp: 34, trait: 7, dech: 60 });
  forme(c, [[-120, 280], [-240, 340], [-400, 420], [-470, 700], [-420, 1120], [420, 1120], [470, 700], [400, 420], [240, 340], [120, 280]], ARMURE.base, { trait: 7, dedans: d => { tache(d, [[40, 280], [500, 380], [500, 1120], [140, 1120], [220, 760], [90, 520]], ARMURE.ombre); for (const s of [-1, 1]) { trait(d, [[s * 20, 520], [s * 180, 600], [s * 300, 560]], 2, 9, 2); trait(d, [[s * 40, 760], [s * 180, 800], [s * 280, 760]], 2, 8, 2); trait(d, [[s * 60, 470], [s * 240, 520], [s * 380, 470]], 3, 7, 3, "#6A628A"); }
    forme(d, [[0, 520, 1], [46, 590], [0, 680, 1], [-46, 590]], "#FF2E6A", { trait: 6, dedans: e => tache(e, [[-30, 590], [0, 530], [6, 600]], "#FFC0D0") }); } });
  halo(c, 0, 600, 190, [[0, "rgba(255,60,120,.6)"], [1, "rgba(255,30,90,0)"]], 0.8 + 0.2 * Math.sin(t * 9));
  for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) { const u = i / 2; forme(c, [[s * (190 + u * 130), 350 + u * 70, 1], [s * (300 + u * 130), 300 + u * 60], [s * (430 + u * 150), 130 + u * 120, 1], [s * (420 + u * 130), 380 + u * 80], [s * (330 + u * 110), 480 + u * 90]], ARMURE.os, { trait: 6, dedans: d => tache(d, [[s * (240 + u * 130), 470 + u * 80], [s * (380 + u * 130), 330 + u * 80], [s * (430 + u * 150), 130 + u * 120], [s * (460 + u * 130), 500 + u * 80]], ARMURE.osO) }); }
  tete(c, MECHANT, o);
}

// ---------------------------------------------------------------- whole figures (feet at 0, about 1000 tall, facing +x)
function corps(c, qui, p, t, o = {}) {
  const H1 = qui === "heros", M = H1 ? MANTEAU : ARMURE, peau = H1 ? PEAU_H : PEAU_M, avb = H1 ? BANDE : ARMURE, jb = H1 ? PANT : ARMURE, bt = H1 ? BOTTE : { base: ARMURE.os, ombre: ARMURE.osO };
  const [hx, hy] = p.hip, [nx, ny] = p.cou, tw = H1 ? 1 : 1.12;
  if (!H1) drape(c, [[nx - 90, ny + 20], [nx + 40, ny + 20]], p.cape || [[nx - 620, hy + 420], [nx - 120, hy + 440]], t, CAPE, { amp: 22, dech: 40, trait: 4 });
  const bras = (s, e, m, loin) => { const f = loin ? { base: M.ombre, ombre: M.ombre } : M; membre(c, [s, e], [88 * tw, 78 * tw, 62 * tw], f, { trait: 4 }); membre(c, [e, m], [64 * tw, 62 * tw, 46], loin ? { base: avb.ombre, ombre: avb.ombre } : avb, { trait: 4 });
    const a = Math.atan2(m[1] - e[1], m[0] - e[0]); if (H1 && !loin) for (let i = 1; i < 5; i++) { const u = i / 5, X = lerp(e[0], m[0], u), Y = lerp(e[1], m[1], u); trait(c, [[X - Math.sin(a) * 28 + 8, Y + Math.cos(a) * 28], [X + Math.sin(a) * 28 - 8, Y - Math.cos(a) * 28]], 1, 3, 1); }
    c.save(); c.translate(m[0] + Math.cos(a) * 26, m[1] + Math.sin(a) * 26); c.rotate(a); c.scale(0.33, 0.33 * (o.flipPoing || 1)); poingCote(c, loin ? { base: peau.ombre, ombre: peau.ombre } : peau); c.restore(); };
  const jambe = (g, f, loin) => { const j = loin ? { base: jb.ombre, ombre: jb.ombre } : jb, b = loin ? { base: bt.ombre, ombre: bt.ombre } : bt, h = [hx + (loin ? 26 : -22), hy + 6]; membre(c, [h, g], [H1 ? 134 : 126, H1 ? 122 : 104, 84], j, { trait: 4 }); const mi = [lerp(g[0], f[0], 0.3), lerp(g[1], f[1] - 26, 0.3)];
    membre(c, [g, [f[0], f[1] - 30]], [88, 82, 56], j, { trait: 4 }); membre(c, [mi, [f[0], f[1] - 24]], [88, 80, 60], b, { trait: 4 }); const s = p.pieds ?? 1; forme(c, [[f[0] - s * 36, f[1] - 52], [f[0] + s * 24, f[1] - 56], [f[0] + s * 96, f[1] - 18], [f[0] + s * 100, f[1], 1], [f[0] - s * 40, f[1], 1]], b.base, { trait: 4, dedans: d => tache(d, [[f[0] - 60, f[1] - 20], [f[0] + 110, f[1] - 14], [f[0] + 110, f[1] + 6], [f[0] - 60, f[1] + 6]], b.ombre) }); };
  bras(...p.brL, true); jambe(...p.jaL, true);
  if (H1) drape(c, [[hx - 78, hy - 60], [hx + 70, hy - 60]], p.pan || [[hx - 330, hy + 250], [hx + 10, hy + 330]], t, { base: MANTEAU.ombre, ombre: "#0C202C" }, { amp: 20, dech: 30, trait: 4, seed: 8 });
  jambe(...p.jaP, false);
  // torso
  const ax = Math.atan2(hy - ny, hx - nx), px = -Math.sin(ax), py = Math.cos(ax), Q = (u, v) => [lerp(nx, hx, u) + px * v, lerp(ny, hy, u) + py * v];
  forme(c, [Q(-0.02, -50), Q(0.12, -118 * tw), Q(0.42, -104 * tw), Q(0.8, -72 * tw), Q(1.08, -80), Q(1.08, 82), Q(0.8, 70 * tw), Q(0.42, 100 * tw), Q(0.12, 112 * tw), Q(-0.02, 50)], M.base, { trait: 5, dedans: d => { tache(d, [Q(-0.1, 10), Q(0.3, 20), Q(0.6, 40), Q(1.1, 10), Q(1.2, 140), Q(-0.1, 160)], M.ombre);
    if (H1) { tache(d, [Q(0, -34), Q(0.7, -20), Q(0.7, -56), Q(0, -76)], "#1A1A26"); trait(d, [Q(0, -30), Q(0.5, -20), Q(1.1, -26)], 6, 7, 6, M.or); } else { for (const u of [0.36, 0.56, 0.76]) trait(d, [Q(u, -100), Q(u + 0.06, -30), Q(u, 90)], 1, 6, 1); forme(d, [Q(0.2, -52), Q(0.3, -34), Q(0.42, -50), Q(0.3, -68)], "#FF2E6A", { trait: 3 }); } } });
  membre(c, [Q(0.86, -84), Q(0.9, 0), Q(0.86, 84)], [40, 40, 40], H1 ? { base: "#8A5A34", ombre: "#553428" } : { base: ARMURE.os, ombre: ARMURE.osO }, { trait: 4 });
  if (H1) { const a = p.vent ?? Math.PI; ruban(c, nx - 20, ny + 20, a - 0.12, 430, 44, t, ECHARPE, { amp: 0.13 }); ruban(c, nx - 20, ny + 30, a + 0.12, 350, 40, t + 0.5, ECHARPE, { amp: 0.14, ph: 1 }); }
  c.save(); c.translate(...p.tete); c.rotate(p.rot || 0); c.scale(0.36, 0.36); tete(c, H1 ? HEROS : MECHANT, { yaw: 0.72, colere: 0.9, lumiere: -1, t, ...(o.jeu || {}) }); c.restore();
  if (H1) forme(c, [[nx - 74, ny - 30], [nx, ny - 8], [nx + 84, ny - 34], [nx + 92, ny + 20], [nx, ny + 52], [nx - 84, ny + 24]], ECHARPE.base, { trait: 4, dedans: d => tache(d, [[nx, ny - 20], [nx + 110, ny - 40], [nx + 110, ny + 60], [nx - 20, ny + 60], [nx + 30, ny + 20]], ECHARPE.ombre) });
  bras(...p.brP, false);
  if (!H1) for (let i = 1; i >= 0; i--) { const [sx, sy] = p.brP[0]; forme(c, [[sx - 66 - i * 10, sy + 20 + i * 34, 1], [sx - 70 - i * 10, sy - 30 + i * 30], [sx - 110 - i * 20, sy - 120 + i * 50, 1], [sx - 6, sy - 60 + i * 28], [sx + 60, sy + 16 + i * 40]], ARMURE.os, { trait: 4, dedans: d => tache(d, [[sx - 70, sy + 30 + i * 30], [sx - 10, sy - 20 + i * 30], [sx + 70, sy - 10 + i * 30], [sx + 60, sy + 60 + i * 30]], ARMURE.osO) }); }
  else { const [sx, sy] = p.brP[0]; forme(c, [[sx - 58, sy + 26], [sx - 54, sy - 30], [sx, sy - 58], [sx + 54, sy - 26], [sx + 58, sy + 34]], "#3A7284", { trait: 4, dedans: d => trait(d, [[sx - 60, sy + 14], [sx, sy + 26], [sx + 60, sy + 20]], 6, 7, 6, M.or) }); }
}
const POSES = {
  droit: { hip: [0, -500], cou: [14, -800], tete: [40, -912], brP: [[-36, -758], [-84, -620], [-46, -496]], brL: [[84, -756], [128, -626], [142, -500]], jaP: [[-52, -262], [-84, 0]], jaL: [[66, -266], [92, 0]] },
  rode: { hip: [-50, -430], cou: [76, -706], tete: [142, -796], rot: 0.16, brP: [[14, -668], [-46, -520], [44, -404]], brL: [[136, -660], [214, -540], [282, -430]], jaP: [[52, -262], [-60, 0]], jaL: [[132, -250], [170, 0]] },
  pousse: { hip: [-30, -410], cou: [84, -682], tete: [146, -776], rot: 0.12, brP: [[34, -644], [190, -622], [330, -640]], brL: [[128, -660], [230, -668], [336, -672]], jaP: [[-190, -230], [-300, 0]], jaL: [[150, -270], [176, 0]], pan: [[-480, -330], [-240, 0]] },
};

// ---------------------------------------------------------------- energy
const BLEU = ["#EFFFFF", "#7FE4FF", "rgba(40,150,255,.75)", "rgba(20,80,255,0)"], ROSE = ["#FFF0F6", "#FF8FBC", "rgba(255,40,110,.75)", "rgba(190,10,90,0)"];
const boule = (x, y, r, K, t, seed = 1) => { halo(ctx, x, y, r * 2.6, [[0, K[1]], [0.3, K[2]], [1, K[3]]], 0.75); ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, K[0]); g.addColorStop(0.55, K[1]); g.addColorStop(1, K[3]); ctx.fillStyle = g; ctx.beginPath(); const q = rng(seed + Math.floor(t * 15)); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, l = r * (0.9 + (i % 2) * (0.12 + q() * 0.4)); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } ctx.fill(); ctx.restore(); };
function rayon(x0, y0, x1, y1, w, K, t) {
  const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); ctx.save(); ctx.translate(x0, y0); ctx.rotate(a); ctx.globalCompositeOperation = "lighter";
  for (const [k, col, al] of [[2.6, K[2], 0.35], [1.5, K[2], 0.8], [0.95, K[1], 0.9], [0.5, K[0], 1]]) { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); const n = 26, P = s => Array.from({ length: n + 1 }, (_, i) => [l * i / n, s * w * k * 0.5 * (0.35 + 0.65 * Math.min(1, i / 5)) * (1 + 0.2 * Math.sin(i * 1.9 - t * 46 + s) + 0.1 * Math.sin(i * 4.1 - t * 71))]); [...P(-1), ...P(1).reverse()].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.fill(); }
  ctx.restore();
}
function onde(x, y, r, w, col, a, ap = 1) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a; ctx.strokeStyle = col; for (const [k, b] of [[3, 0.25], [1, 0.9]]) { ctx.lineWidth = w * k; ctx.globalAlpha = a * b; ctx.beginPath(); ctx.ellipse(x, y, r, r * ap, 0, 0, TAU); ctx.stroke(); } ctx.restore(); }
function teinte(col, a, op = "multiply") { ctx.save(); ctx.globalCompositeOperation = op; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(-300, -300, W + 600, H + 600); ctx.restore(); }

// ---------------------------------------------------------------- the shots
const deux = t => Math.floor(t * 15 + 1e-4) / 15;   // drawings on twos
const parle = (t, a, b) => t > a && t < b;
const PLANS = [
  [C.A, t => { const k = t / C.B, t2 = deux(t), z = 1 + 0.07 * k; ctx.translate(W / 2, 1200); ctx.scale(z, z); ctx.translate(-W / 2, -1200);
    lieu(t, 60 * k, 1230, 1.05); fumee(t, 7, 1260, { a: 0.55, vit: 80 });
    ctx.save(); ctx.translate(300, 1555); ctx.scale(0.86, 0.86); ctx.translate(0, Math.sin(t2 * 16) * 5); corps(ctx, "mechant", POSES.rode, t2, { jeu: { bouche: Math.floor(t * 8) % 3 && t > 0.4 ? "rire" : "sourire", colere: 0.7 } }); ctx.restore();
    fumee(t, 5, 1560, { a: 0.4, seed: 6, vit: 120 });
    ctx.save(); ctx.translate(800, 1860); ctx.scale(-1.22, 1.22); corps(ctx, "heros", POSES.droit, t2, { jeu: { bouche: "ferme", colere: 0.8 } }); ctx.restore();
    fumee(t, 6, 1900, { a: 0.6, seed: 12, vit: 150, taille: 560 }); debris(t, 10, { v: 0.25, gros: 16, y0: 1700, y1: 900 }); }],
  [C.B, (t, k) => { const t2 = deux(t); fondGros(t, 1.1, -30 * k); fumee(t, 5, 1500, { a: 0.5, seed: 4, taille: 700 }); const r = t < 2.0;
    ctx.translate(520, 900 + Math.sin(t2 * 20) * (r ? 8 : 2)); const z = 1.28 + 0.16 * easeOutCubic(k); ctx.scale(z, z); ctx.rotate(-0.05);
    busteMechant(ctx, { yaw: 0.3, bouche: parle(t, 1.9, 2.95) ? (Math.floor(t * 9) % 2 ? "parle" : "rire") : "rire", colere: 0.85, lumiere: 1, rim: "rgba(255,60,120,.45)", t: t2, rx: 3 }); }],
  [C.C, (t, k) => { const t2 = deux(t); fondGros(t, 1.2, 30 * k); fumee(t, 5, 1550, { a: 0.5, seed: 7, taille: 700 }); const z = 1.34 + 0.5 * easeInOut(prog(t, 3.5, 4.3));
    if (k > 0.55) { ctx.save(); ctx.globalAlpha = 0.5 * prog(k, 0.55, 0.8); halo(ctx, 540, 900, 900, [[0, "rgba(60,170,255,.6)"], [1, "rgba(20,60,200,0)"]]); ctx.restore(); }
    ctx.translate(560, 930); ctx.scale(z, z); ctx.rotate(0.04); busteHeros(ctx, { yaw: -0.32, bouche: parle(t, 3.2, 4.2) ? (Math.floor(t * 9) % 3 === 0 ? "ferme" : t > 3.85 ? "cri" : "parle") : "ferme", colere: 0.95, ouvert: 1, lumiere: -1, rim: `rgba(90,200,255,${(0.6 * prog(k, 0.5, 0.9)).toFixed(3)})`, t: t2, oeil: k > 0.55 ? { lueur: "rgba(80,200,255,.7)" } : {} }); }],
  [C.D, (t, k) => { const t2 = deux(t), a = easeInExpo(prog(k, 0.35, 1)), [sx, sy] = secousse(t2, 8 + 16 * k); ctx.translate(sx, sy);
    ctx.save(); ctx.translate(W / 2, 760); ctx.scale(1.5 + k * 0.7, 1.5 + k * 0.7); ctx.translate(-W / 2, -760); ctx.globalAlpha = 1; ctx.drawImage(FLOU.jour, 0, -100, W, H); ctx.globalAlpha = 0.35; ctx.scale(1.08, 1.08); ctx.drawImage(FLOU.jour, -40, -150, W, H); ctx.restore(); teinte("#1C2C60", 0.6);
    rayons(ctx, 540, 760, 420, 1800, 90, 3 + Math.floor(t * 15), "rgba(170,220,255,.5)", 0.012, 0.4); rayons(ctx, 540, 760, 640, 1800, 60, 50 + Math.floor(t * 15), "rgba(10,14,40,.7)", 0.016, 0.4);
    ctx.save(); const z = 0.95 + 0.25 * k; ctx.translate(600, 640); ctx.rotate(0.12); ctx.scale(z, z);
    ruban(ctx, 60, 280, -0.6, 900, 110, t2, ECHARPE, { amp: 0.1, trait: 6 }); ruban(ctx, 30, 300, -0.25, 760, 90, t2 + 0.4, ECHARPE, { amp: 0.12, ph: 1, trait: 6 });
    drape(ctx, [[-160, 420], [260, 380]], [[500, 1150], [1000, 640]], t2, { base: MANTEAU.base, ombre: MANTEAU.ombre }, { amp: 40, trait: 7, dech: 50 });
    membre(ctx, [[330, 440], [560, 640], [470, 880]], [230, 190, 150], MANTEAU, { trait: 8 });
    busteHeros(ctx, { yaw: -0.22, bouche: t > 4.9 ? "cri" : "ferme", colere: 1, lumiere: -1, rim: "rgba(110,215,255,.75)", t: t2 * 1.6, oeil: { lueur: "rgba(80,200,255,.8)" } }); ctx.restore();
    // the punching arm, foreshortened, its fist growing at the camera
    const f = 1.05 + 0.5 * easeOutCubic(k) + a * 1.5, fx = 390 - a * 60, fy = 1230 - a * 160; const bx = 190, by = 1230;
    membre(ctx, [[bx + 40, 1010], [lerp(bx, fx, 0.5), lerp(by, fy + 60, 0.5)], [fx, fy + 40]], [260, 270 * Math.sqrt(f), 250 * f], BANDE, { trait: 9 });
    halo(ctx, fx, fy, 430 * f, [[0, "rgba(160,240,255,.95)"], [0.35, "rgba(50,150,255,.6)"], [1, "rgba(20,60,255,0)"]], 0.9);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(-0.12); ctx.scale(f, f); poingFace(ctx, { base: "#F2D2BC", ombre: "#7A86C0", clair: "#FFFFFF" }); ctx.restore();
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + Math.floor(t * 15) * 0.7; eclair(ctx, fx + Math.cos(q) * 140 * f, fy + Math.sin(q) * 130 * f, fx + Math.cos(q + 0.4) * 330 * f, fy + Math.sin(q + 0.4) * 320 * f, i + Math.floor(t * 15) * 7, 4, "#5CC8FF"); } }],
  [C.E, (t, k) => { const t2 = deux(t), dt = t - C.E, imp = dt < 0.2, X = 540, Y = 860;
    const bras2 = (mono) => { for (const s of [-1, 1]) { const rec = imp ? 0 : easeOutCubic(prog(dt, 0.2, 0.8)) * 18; ctx.save(); ctx.translate(X + s * (118 + rec), Y); ctx.scale(-s * 1.55, 1.55); ctx.rotate(0.1 * s); const hero = s < 0, K = hero ? BANDE : ARMURE; const m = mono ? { base: mono[0], ombre: mono[1] } : null;
        membre(ctx, [[-700, 260], [-420, 70], [-110, 0]], [300, 230, 130], m || K, { trait: 9 }); if (hero) for (let i = 0; i < 6; i++) trait(ctx, [[-170 - i * 62, -80 - i * 6 + i * i * 3], [-190 - i * 60, 0 + i * 14], [-160 - i * 62, 84 + i * 26]], 1, 6, 1, ENCRE); else for (let i = 0; i < 3; i++) forme(ctx, [[-240 - i * 120, -84 + i * 22, 1], [-300 - i * 120, -190 + i * 14, 1], [-330 - i * 120, -72 + i * 26, 1]], mono ? mono[0] : ARMURE.os, { trait: 6 });
        poingCote(ctx, m || (hero ? PEAU_H : PEAU_M)); ctx.restore(); } };
    if (imp) { // impact frame: dark ink, two greys, held; no white flash
      ctx.fillStyle = "#17151F"; ctx.fillRect(-100, -100, W + 200, H + 200); rayons(ctx, X, Y, 250, 1900, 46, 5 + Math.floor(dt * 15), "#6F6C7C", 0.035, 0.7); rayons(ctx, X, Y, 480, 1900, 40, 25 + Math.floor(dt * 15), "#0A0910", 0.03, 0.6); bras2(["#A9A6B4", "#3A3846"]);
      ctx.save(); ctx.translate(X, Y); ctx.fillStyle = "#C9C6D2"; ctx.beginPath(); const q = rng(8 + Math.floor(dt * 15)); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = i % 2 ? 60 : 190 + q() * 170; ctx.lineTo(Math.cos(a) * l * 0.55, Math.sin(a) * l * 1.3); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#0A0910"; ctx.lineWidth = 8; ctx.stroke(); ctx.restore(); return; }
    const [sx, sy] = secousse(t, 30 * (1 - prog(dt, 0.2, 0.8)) + 6); ctx.translate(sx, sy); const e = easeOutExpo(prog(dt, 0.2, 0.75));
    ctx.drawImage(FLOU.jour, -120, -100, W + 240, H + 200); teinte("#241C50", 0.72);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; let g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(30,110,255,.55)"); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(255,30,110,.5)"); ctx.fillStyle = g; ctx.fillRect(-100, -100, W + 200, H + 200); ctx.restore();
    rayons(ctx, X, Y, 330 + e * 260, 1900, 80, 70 + Math.floor(t * 15), "rgba(200,220,255,.4)", 0.01, 0.5); debris(t, 26, { v: 1.3, gros: 60, seed: 5 }); bras2(null);
    onde(X, Y, 120 + e * 760, 34 * (1 - e) + 5, "#BFE8FF", 0.8 * (1 - e * 0.7)); onde(X, Y, 60 + e * 480, 22 * (1 - e) + 4, "#FF9CC6", 0.8 * (1 - e * 0.7));
    halo(ctx, X, Y, 420 + 60 * Math.sin(t * 40), [[0, "rgba(255,250,255,.95)"], [0.18, "rgba(210,190,255,.7)"], [1, "rgba(80,60,220,0)"]], 0.85);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.floor(t * 15) * 0.9; eclair(ctx, X, Y, X + Math.cos(a) * (360 + 240 * e), Y + Math.sin(a) * (460 + 300 * e), i + Math.floor(t * 15) * 11, 4.5, a % TAU > 1.57 && a % TAU < 4.71 ? "#4CB8FF" : "#FF4C90"); } }],
  [C.F, (t, k) => { const t2 = deux(t), [sx, sy] = secousse(t, 13); ctx.translate(sx, sy); lieu(t, 120, 1180, 1.1); teinte("#201A48", 0.68); fumee(t, 7, 1230, { a: 0.5, vit: 260 });
    const mx = lerp(520, 700, easeInOut(k)), my = lerp(1010, 960, k), H0 = [120, 1690], M0 = [960, 1430], hz = 0.92, mz = 0.78, hp = [H0[0] + 372 * hz, H0[1] - 640 * hz], mp = [M0[0] - 372 * mz, M0[1] - 640 * mz];
    halo(ctx, hp[0], hp[1], 700, [[0, "rgba(40,130,255,.55)"], [1, "rgba(20,60,255,0)"]]); halo(ctx, mp[0], mp[1], 560, [[0, "rgba(255,40,120,.5)"], [1, "rgba(200,10,90,0)"]]);
    ctx.save(); ctx.translate(...M0); ctx.scale(-mz, mz); corps(ctx, "mechant", POSES.pousse, t2 * 1.6, { jeu: { bouche: k > 0.5 ? "cri" : "rire", rim: "rgba(255,90,150,.7)" } }); ctx.restore();
    ctx.save(); ctx.translate(...H0); ctx.scale(hz, hz); corps(ctx, "heros", POSES.pousse, t2 * 1.6, { jeu: { bouche: "cri", rim: "rgba(110,215,255,.8)", colere: 1 } }); ctx.restore();
    debris(t, 30, { v: 1.1, gros: 50, seed: 11 });
    rayon(mp[0] - 30, mp[1], mx, my, 110, ROSE, t); rayon(hp[0] + 20, hp[1], mx, my, 150, BLEU, t); boule(mx, my, 170 + 34 * Math.sin(t * 38) + 60 * k, ["#FFFFFF", "#CDD6FF", "rgba(120,90,255,.7)", "rgba(70,40,220,0)"], t);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.floor(t * 15) * 1.3; eclair(ctx, mx, my, mx + Math.cos(a) * 430, my + Math.sin(a) * 430, i + Math.floor(t * 15) * 5, 4, i % 2 ? "#4CB8FF" : "#FF4C90"); }
    onde(mx, my + 60, 200 + ((t * 2.4) % 1) * 800, 14, "#A8C8FF", 0.5 * (1 - (t * 2.4) % 1), 0.4); fumee(t, 6, 1880, { a: 0.55, seed: 12, vit: 320, taille: 560 }); }],
  [C.G, (t, k) => { const t2 = deux(t), e = easeIn(prog(k, 0.2, 1)), [sx, sy] = secousse(t2, 5 + 16 * k); ctx.translate(sx, sy); fondGros(t, 1.2, 0); teinte("#16305E", 0.55);
    rayons(ctx, 540, 900, 700, 1900, 60, 9 + Math.floor(t * 15), "rgba(140,210,255,.45)", 0.014, 0.4); const z = 1.36 + 0.24 * k; ctx.save(); ctx.translate(545, 930); ctx.scale(z, z); ctx.rotate(0.05 + 0.03 * k);
    busteMechant(ctx, { yaw: -0.28, bouche: parle(t, 7.36, 7.72) || parle(t, 7.95, 8.75) ? (Math.floor(t * 10) % 4 ? "cri" : "parle") : "parle", colere: 0.15, sourcilY: -16, ouvert: 1.12, lumiere: -1, rim: "rgba(120,215,255,.8)", t: t2 * 1.8, oeil: { iris: 15 } }); ctx.restore();
    halo(ctx, -60, 1150, 900 + 700 * e, [[0, "rgba(190,240,255,.9)"], [0.35, "rgba(60,150,255,.5)"], [1, "rgba(20,60,255,0)"]], 0.55 + 0.4 * e); debris(t, 16, { v: 1.4, gros: 50, seed: 21, dx: 500, clair: "#A8C4E8", sombre: "#24304E" }); }],
  [C.H, (t, k) => { const e = easeOutCubic(prog(t, C.H, C.I + 0.15)), [sx, sy] = secousse(t, 22 * (1 - 0.5 * k)); ctx.translate(sx, sy); lieu(t, 40, 1240, 1); teinte("#14264E", 0.6); const X = 600, Y = 1250, R = 120 + 480 * e;
    halo(ctx, X, Y - R * 0.4, R * 2.3, [[0, "rgba(120,200,255,.75)"], [0.4, "rgba(40,110,255,.4)"], [1, "rgba(10,40,200,0)"]]);
    ctx.save(); ctx.beginPath(); ctx.rect(-200, -200, 1600, Y + 215); ctx.clip(); const g = ctx.createRadialGradient(X, Y - R * 0.2, R * 0.1, X, Y, R); g.addColorStop(0, "#DDF6FF"); g.addColorStop(0.55, "#8CD6FF"); g.addColorStop(0.86, "#3C8CF0"); g.addColorStop(1, "#BFEAFF"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(230,250,255,.9)"; ctx.lineWidth = 9; ctx.stroke(); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.4; rayons(ctx, X, Y, R * 0.3, R, 30, Math.floor(t * 15), "#FFFFFF", 0.03, 0.5); ctx.restore(); ctx.restore();
    for (let i = 0; i < 6; i++) eclair(ctx, X + Math.cos(i * 1.1 + 3.3) * R, Y - Math.abs(Math.sin(i * 1.1 + 3.3)) * R, X + Math.cos(i * 1.1 + 3.3) * R * 1.6, Y - Math.abs(Math.sin(i * 1.1 + 3.3)) * R * 1.7, i + Math.floor(t * 15) * 3, 4, "#5CC8FF");
    onde(X, Y, R * 1.35, 26, "#CFEFFF", 0.7, 0.16); onde(X, Y + 20, R * 1.8, 16, "#9CCBFF", 0.5, 0.15); debris(t, 46, { v: 1.6, gros: 66, seed: 31, clair: "#7C94BC", sombre: "#171C30" }); fumee(t, 9, 1330, { a: 0.75, vit: 420, seed: 5, taille: 420 }); }],
  [C.I, (t, k) => { const t2 = deux(t); lieu(t, 0, 1260, 1.04 - 0.03 * k, CIEL2); teinte("#3A4A78", 0.28); fumee(t, 8, 1290, { a: 0.7, vit: 90, seed: 3 }); halo(ctx, 560, 1100, 800, [[0, "rgba(150,210,255,.38)"], [1, "rgba(60,110,220,0)"]]);
    ctx.save(); ctx.translate(520, 1800); ctx.scale(1.32, 1.32); dosHeros(ctx, t2); ctx.restore(); fumee(t, 6, 1880, { a: 0.65, seed: 12, vit: 110, taille: 560 });
    const q = rng(6); for (let i = 0; i < 40; i++) { const p = (q() + t * 0.14 * (0.5 + q())) % 1, X = q() * W + Math.sin(t * 2 + i) * 20, Y = 1800 - p * 1500; halo(ctx, X, Y, 10 + q() * 16, [[0, "rgba(210,245,255,.95)"], [0.3, "rgba(80,180,255,.6)"], [1, "rgba(40,90,255,0)"]], Math.sin(p * Math.PI)); } }],
];
function fondGros(t, z, dx) { ctx.drawImage(FLOU.jour, W / 2 - W * z / 2 + dx, H / 2 - H * z / 2, W * z, H * z); }
function dosHeros(c, t) {   // the winner from behind, coat and scarf in the wind
  for (const s of [-1, 1]) { membre(c, [[s * 34, -480], [s * 60, -250]], [128, 110, 84], PANT, { trait: 5, cote: s }); membre(c, [[s * 60, -260], [s * 78, -20]], [90, 84, 62], BOTTE, { trait: 5 }); forme(c, [[s * 50, -50], [s * 108, -50], [s * 124, -4, 1], [s * 40, -4, 1]], BOTTE.ombre, { trait: 5 }); }
  drape(c, [[-86, -560], [86, -560]], [[-60, -170], [330, -230]], t, MANTEAU, { amp: 24, dech: 40, trait: 5, seed: 12 });
  forme(c, [[-54, -812], [-134, -776], [-128, -680], [-88, -540], [88, -540], [128, -680], [134, -776], [54, -812]], MANTEAU.base, { trait: 6, dedans: d => { tache(d, [[-140, -800], [-30, -780], [-60, -660], [-20, -520], [-140, -520]], MANTEAU.ombre); trait(d, [[4, -800], [-4, -670], [2, -540]], 1, 6, 1); trait(d, [[60, -760], [84, -690], [70, -620]], 1, 5, 1); } });
  membre(c, [[-88, -556], [0, -548], [88, -556]], [40, 40, 40], { base: "#8A5A34", ombre: "#553428" }, { trait: 5 });
  for (const s of [-1, 1]) { membre(c, [[s * 118, -762], [s * 164, -640]], [92, 86, 70], MANTEAU, { trait: 5, cote: s }); membre(c, [[s * 164, -640], [s * 158, -510]], [68, 66, 48], BANDE, { trait: 5, cote: s }); c.save(); c.translate(s * 158, -482); c.rotate(Math.PI / 2); c.scale(0.33, 0.33 * s); poingCote(c, PEAU_H); c.restore(); forme(c, [[s * 74, -786], [s * 124, -812], [s * 176, -766], [s * 174, -716], [s * 110, -724]], s > 0 ? "#3A7284" : "#1E4452", { trait: 5, dedans: d => trait(d, [[s * 100, -732], [s * 140, -728], [s * 176, -726]], 7, 8, 7, MANTEAU.or) }); }
  c.save(); c.translate(0, -920); c.scale(0.38, 0.38); const K = HEROS.cheveux, w = (i, a = 14) => Math.sin(t * 5 + i * 1.7) * a;
  forme(c, [[-70, 120], [-80, 330], [80, 330], [70, 120]], HEROS.ombre, { trait: 6 }); for (const s of [-1, 1]) forme(c, [[s * 160, -10], [s * 198, -20], [s * 192, 40], [s * 160, 70]], HEROS.peau, { trait: 6 });
  forme(c, [[-176, 20], [-190, -140], [-120, -262], [0, -300], [120, -262], [190, -140], [176, 20], [110, 160], [0, 196], [-110, 160]], K.ombre, { trait: 6 });
  for (const [x, y, x1, y1, l, b, k] of [[-120, -170, -300, -240, 130, 24, 1], [120, -170, 320, -260, 130, -24, -1], [-60, -220, -150, -400, 140, 20, 1], [70, -220, 170, -410, 140, -20, -1], [0, -210, 20, -430, 150, 14, 1], [-140, -60, -310, -40, 120, 20, 1], [140, -60, 330, -70, 120, -20, -1], [-110, 40, -250, 160, 120, -16, 1], [110, 40, 270, 130, 120, 16, -1], [-50, 60, -90, 270, 130, 14, 1], [60, 60, 110, 262, 130, -14, -1], [0, 20, 14, 290, 130, 10, 1], [-60, -120, -170, 70, 120, 16, 1], [70, -120, 190, 60, 120, -16, -1], [0, -140, 10, 90, 130, 10, 1]]) meche(c, x, y, x1 + w(x), y1 + w(y, 8), l, b, K, { cote: k, trait: 4 });
  c.restore();
  ruban(c, 20, -800, -0.16, 520, 56, t, ECHARPE, { amp: 0.12, trait: 5 }); ruban(c, 10, -786, 0.08, 430, 50, t + 0.5, ECHARPE, { amp: 0.13, ph: 1, trait: 5 });
  forme(c, [[-86, -836], [0, -816], [86, -836], [98, -786], [0, -752], [-98, -786]], ECHARPE.base, { trait: 5, dedans: d => { tache(d, [[-100, -800], [0, -780], [100, -800], [100, -740], [-100, -740]], ECHARPE.ombre); trait(d, [[-80, -806], [0, -788], [80, -808]], 1, 5, 1); } });
}

// ---------------------------------------------------------------- subtitles, grade
let AUD = null;
const SOUS = [[0.45, 1.72, "Hahahaha !"], [1.72, 3.05, "Ce village est à moi !"], [3.15, 4.38, "Pas tant que je suis debout !"], [4.9, 6.33, "FRAPPE D'AZUR !"], [7.34, 7.85, "Non !"], [7.85, 8.62, "Impossible !"]];
function ecrire(s, x, y, px, font, coul, a = 1) { ctx.save(); ctx.globalAlpha = a; ctx.font = `${px}px ${font}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = px * 0.17; ctx.strokeStyle = "rgba(8,8,16,.92)"; ctx.strokeText(s, x, y); ctx.fillStyle = coul; ctx.fillText(s, x, y); if (AUD) { const w = ctx.measureText(s).width / 2; AUD.push({ s, px, x0: x - w, x1: x + w, y0: y - px / 2, y1: y + px / 2 }); } ctx.restore(); }
const PETIT = toile2(270, 480, () => {});
window.render = t => {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#10121C"; ctx.fillRect(0, 0, W, H);
  let i = 0; while (i < PLANS.length - 1 && t >= PLANS[i + 1][0] - 1e-4) i++;
  const a = PLANS[i][0], b = PLANS[i + 1]?.[0] ?? DUREE; ctx.save(); PLANS[i][1](t, clamp((t - a) / (b - a))); ctx.restore();
  // diffusion glow, cold grade, grain
  const p = PETIT.getContext("2d"); p.filter = "blur(6px)"; p.drawImage(cv, 0, 0, 270, 480); ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.2; ctx.drawImage(PETIT, 0, 0, W, H); ctx.restore();
  teinte("#C8D0F0", 0.35); vignette(0.5, 0.28); grain(GRAIN, Math.floor(t * 15), 0.05);
  for (const [t0, t1, s] of SOUS) if (t >= t0 && t < t1) { const cri = s === s.toUpperCase(); ecrire(s, 500, 1590, cri ? 92 * (1 + 0.25 * (1 - easeOutCubic(prog(t, t0, t0 + 0.15)))) : 58, cri ? "AntonX" : "InterX", cri ? "#BFEFFF" : "#FFFFFF"); }
  if (t >= C.I) ecrire("VOIX : SYNTHÈSE IA", 500, 210, 48, "InterX", "#FFFFFF", 0.8 * prog(t, C.I, C.I + 0.15));
};
window.__audit = t => { AUD = []; window.render(t); const hors = AUD.filter(e => e.px < 47.9 || e.x0 < 70 || e.x1 > 931 || e.y0 < 130 || e.y1 > 1671), min = AUD.reduce((m, e) => Math.min(m, e.px), 999); AUD = null; return { hors, min }; };

// ---------------------------------------------------------------- sound
sfx(0, "vent", { dur: 5, gain: 0.3 }); sfx(0.02, "braam", { gain: 0.35 }); sfx(C.B - 0.08, "swish", { gain: 0.5 }); sfx(C.C - 0.08, "swish", { gain: 0.5 }); sfx(3.7, "aura", { dur: 1.0, gain: 0.5 });
sfx(C.D - 0.05, "whoosh", { dur: 0.6, gain: 0.8 }); sfx(4.45, "kicharge", { dur: 1.1, gain: 0.6 }); sfx(5.3, "swish", { gain: 0.7 });
sfx(C.E, "impact_deep", { gain: 0.9 }); sfx(C.E + 0.2, "boom", { gain: 0.6 }); for (const x of [5.8, 5.95, 6.15, 6.5, 6.7, 6.95, 7.1]) sfx(x, "spark", { gain: 0.35 });
sfx(C.F, "beam", { dur: 1.0, gain: 0.7 }); sfx(C.F, "rumble", { dur: 2.2, gain: 0.5 }); sfx(C.G, "whoosh", { dur: 0.5, gain: 0.5 }); sfx(7.5, "rise", { dur: 1.1, gain: 0.5 });
sfx(C.H, "impact_deep", { gain: 0.9 }); sfx(C.H + 0.03, "boom", { gain: 0.8 }); sfx(C.H, "rumble", { dur: 1.3, gain: 0.7 }); sfx(C.I, "vent", { dur: 0.8, gain: 0.5 }); sfx(C.I + 0.05, "chime", { gain: 0.25 });

window.ready = Promise.all(["InterX", "AntonX"].map(f => document.fonts.load(`50px ${f}`))).then(() => { peindreDecors();
  window.TIMELINE = { FPS: 30, DURATION: DUREE, LOUDNESS: -14, VOICE: "voice.wav", VOICE_BED: 0.4, VOICE_DUCK: 0.75,
    MUSIC: { style: "combat", bpm: 150, majeur: 9.2, gain: 0.8, niveau: [[0, 0.5], [3, 0.6], [4.4, 0.9], [7.2, 1], [8.6, 0.9], [9.2, 0.55], [10, 0.5]] },
    EXPORT: { crf: 16, jpeg: 1, rec709: true, audio: { rate: 48000, bitrate: "320k" } } }; return true; });
