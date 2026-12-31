// Hand-drawn anime look on a 2D canvas: tapered ink lines, two-tone cel shading, parametric heads that turn (yaw),
// painted storm clouds and smoke from noise, energy and impact effects. Load after core.js. Every drawing function takes
// its canvas context first. Point lists are [x, y] (smooth) or [x, y, 1] (corner).
const TAU = Math.PI * 2;
const ENCRE = "#120E18";

// ---------------------------------------------------------------- curves
function chemin(pts, ferme = true) {
  const p = new Path2D(), n = pts.length, at = i => (ferme ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (ferme ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6;
    const x1 = b[2] ? b[0] + (c[0] - b[0]) * 0.33 : b[0] + (c[0] - a[0]) * k, y1 = b[2] ? b[1] + (c[1] - b[1]) * 0.33 : b[1] + (c[1] - a[1]) * k;
    const x2 = c[2] ? c[0] - (c[0] - b[0]) * 0.33 : c[0] - (d[0] - b[0]) * k, y2 = c[2] ? c[1] - (c[1] - b[1]) * 0.33 : c[1] - (d[1] - b[1]) * k;
    p.bezierCurveTo(x1, y1, x2, y2, c[0], c[1]);
  }
  if (ferme) p.closePath();
  return p;
}
function lisse(pts, n = 10) {   // Catmull-Rom samples of an open list
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  o.push(pts[pts.length - 1].slice(0, 2)); return o;
}
/** An ink line whose width swells from w0 to w1 (at 45 %) and thins to w2. */
function trait(c, pts, w0, w1, w2, couleur = ENCRE) {
  const s = lisse(pts), n = s.length, g = [], d = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (n - 1);
    const w = (u < 0.45 ? lerp(w0, w1, Math.sin(u / 0.45 * Math.PI / 2)) : lerp(w1, w2, (u - 0.45) / 0.55)) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w;
    g.push([s[i][0] + nx, s[i][1] + ny]); d.push([s[i][0] - nx, s[i][1] - ny]);
  }
  c.fillStyle = couleur; c.beginPath(); [...g, ...d.reverse()].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
}
/** A cel shape: flat colour, then shadow / light shapes clipped inside it, then its outline. */
function forme(c, pts, couleur, o = {}) {
  const p = pts instanceof Path2D ? pts : chemin(pts);
  c.fillStyle = couleur; c.fill(p);
  if (o.dedans) { c.save(); c.clip(p); o.dedans(c); c.restore(); }
  if (o.trait !== 0) { c.strokeStyle = o.encre || ENCRE; c.lineWidth = o.trait || 5; c.lineJoin = o.joint || "round"; c.stroke(p); }
  return p;
}
const tache = (c, pts, couleur, a = 1) => { c.save(); c.globalAlpha *= a; c.fillStyle = couleur; c.fill(chemin(pts)); c.restore(); };

/** One lock of hair from a root to a tip, bent sideways, with its shadow half and a glint. */
function meche(c, x0, y0, x1, y1, w, bend, K, o = {}) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const q = (t, off) => { const b = 4 * t * (1 - t) * bend; return [x0 + dx * t + nx * (b + off), y0 + dy * t + ny * (b + off)]; };
  const W0 = w / 2, larg = t => W0 * (1 - Math.pow(t, 1.7)) * (0.86 + 0.5 * Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.6);
  const A = [], B = [], M = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; A.push(q(t, larg(t))); B.push(q(t, -larg(t))); M.push(q(t, larg(t) * (o.ombre ?? 0.05))); }
  const p = new Path2D(); [...A, ...B.slice().reverse()].forEach((v, i) => (i ? p.lineTo(...v) : p.moveTo(...v)));
  c.fillStyle = K.base; c.fill(p);
  const s = new Path2D(); const cote = o.cote === -1 ? B : A; [...cote, ...M.slice().reverse()].forEach((v, i) => (i ? s.lineTo(...v) : s.moveTo(...v))); s.closePath();
  c.fillStyle = K.ombre; c.fill(s);
  if (o.reflet !== 0 && K.reflet) { const u = o.cote === -1 ? 1 : -1; trait(c, [0.2, 0.32, 0.46, 0.58].map(t => q(t, u * larg(t) * 0.5)), 0, w * 0.13, 0, K.reflet); }
  if (o.trait !== 0) { trait(c, A, o.trait || 3, (o.trait || 3) * 1.5, 1.5); trait(c, B, o.trait || 3, (o.trait || 3) * 1.5, 1.5); }
}

// ---------------------------------------------------------------- eyes, brows, mouths
function oeil(c, x, y, s, o) {   // s: horizontal scale (negative = mirrored, inner corner towards +x)
  c.save(); c.translate(x, y); c.scale(s, Math.abs(o.taille || 1)); const f = o.ouvert ?? 1, col = o.colere ?? 0.5;
  const haut = [[-46, 12 + col * 6], [-24, lerp(14, -16, f) + col * 9], [12, lerp(14, -27, f) + col * 3], [44, lerp(12, -14, f)], [58, 2]];
  const bas = [[46, 10], [14, 23], [-24, 22], [-46, 13 + col * 6]];
  const p = chemin([[...haut[0], 1], ...haut.slice(1, 4), [...bas[0], 1], ...bas.slice(1, 3)]);
  c.fillStyle = o.sclere || "#F2F1F6"; c.fill(p); c.save(); c.clip(p);
  const ix = (o.rx || 0), iy = -1 + (o.ry || 0), r = o.iris || 25;
  const g = c.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, o.c0 || "#0C2A4A"); g.addColorStop(0.55, o.c1 || "#2A8AD0"); g.addColorStop(1, o.c2 || "#9AF0FF");
  if (o.lueur) { c.save(); c.globalCompositeOperation = "lighter"; const h = c.createRadialGradient(ix, iy, r * 0.5, ix, iy, r * 3.4); h.addColorStop(0, o.lueur); h.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = h; c.fillRect(-90, -60, 180, 120); c.restore(); }
  c.fillStyle = g; c.beginPath(); c.ellipse(ix, iy, r * 0.9, r * 1.06, 0, 0, TAU); c.fill(); c.lineWidth = 3.5; c.strokeStyle = o.c0 || "#0A1A30"; c.stroke();
  c.strokeStyle = o.c2 || "#9AF0FF"; c.lineWidth = 1.6; c.globalAlpha = 0.7; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(ix + Math.cos(a) * r * 0.45, iy + Math.sin(a) * r * 0.5); c.lineTo(ix + Math.cos(a) * r * 0.75, iy + Math.sin(a) * r * 0.9); c.stroke(); } c.globalAlpha = 1;
  c.fillStyle = "#06060C"; c.beginPath(); c.ellipse(ix, iy, (o.fente ? 4 : r * 0.36), r * (o.fente ? 0.85 : 0.42), 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(20,18,50,.45)"; c.fill(chemin([[-60, -40], [60, -40], [58, -6], [12, lerp(14, -14, f) + col * 3], [-24, lerp(14, -4, f) + col * 9], [-56, 16]]));
  c.fillStyle = "#FFF"; c.beginPath(); c.ellipse(ix - 8, iy - 9, 6.5, 8, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(ix + 9, iy + 11, 3, 3.6, 0, 0, TAU); c.fill();
  c.restore();
  trait(c, haut, 3, 12, 2); trait(c, [[52, 0], [44, 12], [18, 23], [-6, 25]], 4, 4.5, 0.5);
  trait(c, [[-30, lerp(4, -30, f) + col * 9], [8, lerp(2, -41, f) + col * 2], [46, lerp(0, -27, f)]], 0.5, 2.8, 0.5, o.pli || "#5A3440");
  c.restore();
}
function sourcil(c, x, y, s, o) {
  c.save(); c.translate(x, y); c.scale(s, 1); const k = o.colere ?? 0.5, e = o.epais || 1;
  c.fillStyle = o.couleur || ENCRE; c.fill(chemin([[-54, 20 * k + 2, 1], [-20, 2 - 6 * e], [30, -20 * k - 8 * e], [66, -14 * k + 2, 1], [28, -18 * k + 7 * e], [-18, 10 * k + 8 * e], [-50, 20 * k + 12 * e]]));
  c.restore();
}

/** A head. H is the character sheet, o the acting: { yaw, colere, ouvert, bouche, rx, ry, t (hair wind), vent, lumiere }.
 *  Local units: the face is about 330 wide, eyes at y = 0, chin at 235. */
function tete(c, H, o = {}) {
  const yaw = o.yaw || 0, C = Math.cos(yaw), Sn = Math.sin(yaw), t = o.t || 0, col = o.colere ?? 0.6;
  const X = (x, z) => x * C + z * Sn, P = (x, y, z, k) => (k ? [X(x, z), y, 1] : [X(x, z), y]);
  const cri = o.bouche === "cri", rire = o.bouche === "rire", ch = (cri ? 34 : rire ? 22 : 0) + (H.menton || 0);
  if (H.derriere) H.derriere(c, { X, t, o });
  // neck
  const cou = H.cou || 74;
  forme(c, [[X(-cou, 0), 120], [X(-cou - 6, 0), 330], [X(cou + 6, 0), 330], [X(cou, 0), 120]], H.ombre, { trait: 4 });
  // ears
  if (!H.sansOreilles) for (const s of [-1, 1]) if (s * Sn < 0.35) { const ex = X(s * 168, -10); forme(c, [[ex, -14], [ex + s * 26, -26], [ex + s * 30, 12], [ex + s * 12, 62], [ex - s * 4, 58]], H.peau, { trait: 4, dedans: d => tache(d, [[ex + s * 6, 0], [ex + s * 20, -10], [ex + s * 16, 30], [ex + s * 4, 44]], H.ombre) }); }
  // face
  const f = [P(-150, -150, 40), P(-168, -40, 40), P(-160, 50, 60), P(-142, 128 + ch * 0.5, 70), P(-84, 204 + ch, 110), P(-30, 238 + ch, 150), P(30, 238 + ch, 150), P(84, 204 + ch, 110), P(142, 128 + ch * 0.5, 70), P(160, 50, 60), P(168, -40, 40), P(150, -150, 40), P(0, -230, 60)];
  const L = o.lumiere ?? -1;   // the lit side
  forme(c, f, H.peau, { trait: 5, dedans: d => {
    // side plane, cheek and jaw shadow on the dark side
    const s = -L; tache(d, [P(s * 230, -260, 0), P(s * 112, -120, 120), P(s * 128, -20, 120), P(s * 100, 62, 130), P(s * 118, 96, 110), P(s * 66, 176 + ch, 130), P(s * 40, 262 + ch, 150), P(s * 260, 260, 0)], H.ombre);
    // hair shadow on the forehead, eye sockets, nose, under the lip
    tache(d, [P(-200, -240, 0), P(200, -240, 0), P(180, -30, 40), P(118, -64, 120, 1), P(74, -34, 140), P(30, -72, 160, 1), P(-16, -40, 160), P(-60, -78, 150, 1), P(-104, -36, 130), P(-180, -30, 40)], H.ombre, H.frontClair ? 0.35 : 1);
    tache(d, [P(s * 6, 20, 170), P(s * 34, 76, 180), P(s * 26, 106, 190), P(-s * 8, 112, 200), P(s * 2, 92, 200)], H.ombre);
    tache(d, [P(-40, 186 + ch, 160), P(40, 186 + ch, 160), P(22, 198 + ch, 160), P(-22, 198 + ch, 160)], H.ombre, 0.7);
    if (o.rim) { c.save(); c.globalCompositeOperation = "lighter"; for (const e of [s]) trait(d, [P(e * 166, -90, 40), P(e * 164, 20, 50), P(e * 144, 126, 70), P(e * 86, 200 + ch, 110), P(e * 30, 236 + ch, 150)], 6, 22, 8, o.rim); c.restore(); }
    if (H.marques) H.marques(d, P, ch);
  } });
  // eyes
  for (const s of [-1, 1]) { const ech = s * (C + s * -Sn * 0.42) * (H.oeilL || 1); oeil(c, X(s * 82, 150), 6, ech, { ...H.oeil, colere: col, ouvert: o.ouvert ?? 1, rx: (o.rx || 0) * s, ry: o.ry || 0, ...(o.oeil || {}) }); }
  for (const s of [-1, 1]) sourcil(c, X(s * 84, 155), (H.sourcilY || -52) + (o.sourcilY || 0) + (1 - (o.ouvert ?? 1)) * 14, s * (C + s * -Sn * 0.42) * 1.02, { couleur: H.cheveux.sourcil || H.cheveux.ombre, colere: col, epais: H.sourcilE || 1 });
  // frown, nose, cheeks
  if (col > 0.5) for (const s of [-1, 1]) trait(c, [P(s * 12, -46, 165), P(s * 17, -28, 165), P(s * 13, -12, 170)], 0.5, 3.4, 0.5, H.ligne);
  const nz = L; trait(c, [P(-nz * 10, 74, 185), P(-nz * 16, 98, 195), P(nz * 2, 108, 205)], 0.8, 4, 1, H.ligne2 || ENCRE); trait(c, [P(nz * 16, 100, 185), P(nz * 22, 106, 180)], 1, 3, 1, H.ligne);
  // mouth
  const by = 156, B = (x, y) => P(x, by + y, 170);
  if (cri || rire) {
    const oh = cri ? 84 : 66, lw = cri ? 62 : 92, rem = rire ? 30 : 6;
    const m = [[...B(-lw, -rem), 1], B(-lw * 0.45, rire ? -6 : -20), B(0, rire ? -2 : -16), B(lw * 0.45, rire ? -6 : -20), [...B(lw, -rem), 1], B(lw * 0.82, oh * 0.45), B(lw * 0.36, oh), B(-lw * 0.36, oh), B(-lw * 0.82, oh * 0.45)];
    forme(c, m, "#4A0C1C", { trait: 6, dedans: d => {
      tache(d, [B(-lw * 0.6, oh * 1.1), B(-lw * 0.3, oh * 0.58), B(0, oh * 0.66), B(lw * 0.3, oh * 0.58), B(lw * 0.6, oh * 1.1)], "#C2485A");
      const dents = H.dents || "#F4F0EA"; c.fillStyle = dents;
      tache(d, [[...B(-lw, -rem - 10), 1], [...B(lw, -rem - 10), 1], B(lw * 0.86, rire ? 6 : 2), B(0, rire ? 24 : 6), B(-lw * 0.86, rire ? 6 : 2)], dents);
      if (rire) tache(d, [B(-lw * 0.72, oh * 0.62), B(0, oh * 0.82), B(lw * 0.72, oh * 0.62), B(lw * 0.5, oh * 1.2), B(-lw * 0.5, oh * 1.2)], dents);
      if (H.crocs) for (const s of [-1, 1]) { tache(d, [[...B(s * lw * 0.46, 4), 1], [...B(s * lw * 0.68, 0), 1], [...B(s * lw * 0.54, 40), 1]], dents); }
      if (rire) for (let i = -5; i <= 5; i++) trait(d, [B(i * lw / 6, -rem - 6), B(i * lw / 6.4, 20)], 0.6, 1.6, 0.4, "#8A6A78");
    } });
    for (const s of [-1, 1]) trait(c, [B(s * (lw + 14), -rem - 26), B(s * (lw + 26), 4), B(s * (lw + 12), 44)], 0.6, 3.6, 0.6, H.ligne);
  } else if (o.bouche === "sourire") { trait(c, [B(-54, -8), B(-10, 6), B(34, -2), B(66, -20)], 1.5, 6, 2); trait(c, [B(66, -30), B(74, -18), B(68, -8)], 1, 3, 1, H.ligne); trait(c, [B(-14, 22), B(20, 22)], 0.5, 3, 0.5, H.ligne); }
  else if (o.bouche === "parle") { forme(c, [[...B(-38, 0), 1], B(0, -8), [...B(38, 0), 1], B(16, 22), B(-16, 22)], "#4A0C1C", { trait: 4.5, dedans: d => tache(d, [B(-40, -12), B(40, -12), B(26, 4), B(-26, 4)], "#F4F0EA") }); }
  else { trait(c, [B(-42, 4), B(-6, -2), B(42, 3)], 1.2, 5, 1.2); trait(c, [B(-14, 20), B(18, 20)], 0.5, 3, 0.5, H.ligne); }
  if (H.devant) H.devant(c, { X, t, o });
}

// ---------------------------------------------------------------- noise paintings (built once)
function bruit(seed) {
  const r = rng(seed), g = new Float32Array(65536); for (let i = 0; i < 65536; i++) g[i] = r();
  const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), a = (i, j) => g[((yi + j) & 255) * 256 + ((xi + i) & 255)];
    return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - w) + (a(0, 1) * (1 - u) + a(1, 1) * u) * w; };
  return (x, y, o = 5) => { let s = 0, k = 0.5, n = 0; for (let i = 0; i < o; i++) { s += v(x, y) * k; n += k; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; k *= 0.52; } return s / n; };
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function rampe(cs) { const a = cs.map(([p, h]) => [p, hex(h)]); return v => { for (let i = 1; i < a.length; i++) if (v <= a[i][0]) { const k = clamp((v - a[i - 1][0]) / (a[i][0] - a[i - 1][0])); return a[i - 1][1].map((q, j) => q + (a[i][1][j] - q) * k); } return a[a.length - 1][1]; }; }
function toile2(w, h, f) { const e = document.createElement("canvas"); e.width = w; e.height = h; f(e.getContext("2d"), w, h); return e; }
/** Painted storm clouds: billows lit from one side, in few tones like a gouache background. */
function nuages(w, h, seed, couleurs, o = {}) {
  const b = bruit(seed), R = rampe(couleurs), e = o.echelle || 0.006, dx = o.dx ?? -0.16, dy = o.dy ?? -0.2;
  return toile2(w, h, x => { const im = x.createImageData(w, h);
    const D = (u, v) => { const q = b(u * 1.1 + 5, v * 1.6 + 3, 3), s = b(u * 1.2 + q * 1.7, v * 2.1 + q * 1.3, 6); return 1 - Math.abs(s * 2 - 1) * 1.25; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i * e, v = j * e * (o.aplati || 1), d = D(u, v), l = d - D(u + dx, v + dy);
      let k = clamp(0.36 + d * 0.22 + l * 1.5 + (o.haut ? (1 - j / h) * o.haut : 0)); k = lerp(k, Math.round(k * 9) / 9, 0.55);
      const c = R(k), n = (j * w + i) * 4; im.data[n] = c[0]; im.data[n + 1] = c[1]; im.data[n + 2] = c[2]; im.data[n + 3] = 255; }
    x.putImageData(im, 0, 0); });
}
/** A smoke puff sprite, shaded from above-left, soft irregular edge. */
function bouffee(n, seed, couleurs) {
  const b = bruit(seed), R = rampe(couleurs);
  return toile2(n, n, x => { const im = x.createImageData(n, n), D = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1, q = b(i / n * 3 + 4, j / n * 3, 3); return 1.05 - Math.hypot(u, v) * 1.15 + (b(i / n * 5 + q * 2, j / n * 5 + q * 2, 5) - 0.5) * 1.3; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = D(i, j), l = d - D(i - n * 0.05, j - n * 0.07); let k = clamp(0.5 + l * 1.5 - (j / n - 0.5) * 0.35); k = lerp(k, Math.round(k * 5) / 5, 0.6);
      const c = R(k), p = (j * n + i) * 4, rr = Math.hypot(i / n * 2 - 1, j / n * 2 - 1); im.data[p] = c[0]; im.data[p + 1] = c[1]; im.data[p + 2] = c[2]; im.data[p + 3] = 255 * clamp((d - 0.12) * 4.5) * clamp((1 - rr) * 6); }
    x.putImageData(im, 0, 0); });
}

// ---------------------------------------------------------------- energy, lines, impacts
function halo(c, x, y, r, stops, a = 1) { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha *= a; const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
function eclair(c, x0, y0, x1, y1, seed, w, couleur, amp = 0.16) {
  const r = rng(seed); let p = [[x0, y0], [x1, y1]];
  for (let k = 0; k < 6; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = (r() - 0.5) * l * amp * 2.4; q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * o], b); } p = q; }
  c.save(); c.globalCompositeOperation = "lighter"; c.lineJoin = "round"; const d = new Path2D(); p.forEach((v, i) => (i ? d.lineTo(...v) : d.moveTo(...v)));
  c.strokeStyle = couleur; c.globalAlpha *= 0.35; c.lineWidth = w * 4; c.stroke(d); c.globalAlpha /= 0.35; c.lineWidth = w * 1.8; c.stroke(d); c.strokeStyle = "#FFF"; c.lineWidth = w * 0.7; c.stroke(d); c.restore();
}
/** Radial wedges towards (x, y), leaving a clear centre: speed lines, or an ink burst when they are thick. */
function rayons(c, x, y, r0, r1, n, seed, couleur, epais = 0.012, irreg = 0.5) {
  const r = rng(seed); c.fillStyle = couleur; c.beginPath();
  for (let i = 0; i < n; i++) { const a = (i + r() * 0.9) / n * TAU, w = epais * (0.3 + r() * 1.4), q = r0 * (1 + (r() - 0.3) * irreg * 2); c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); c.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); c.closePath(); }
  c.fill();
}
/** Debris: tumbling lit rocks. */
function caillou(c, x, y, r, a, seed, cl = "#8A7F86", om = "#3C3642") {
  const q = rng(seed), n = 7, p = Array.from({ length: n }, (_, i) => { const b = a + i / n * TAU, l = r * (0.65 + q() * 0.5); return [x + Math.cos(b) * l, y + Math.sin(b) * l]; });
  const path = new Path2D(); p.forEach((v, i) => (i ? path.lineTo(...v) : path.moveTo(...v))); path.closePath(); c.fillStyle = om; c.fill(path); c.save(); c.clip(path); c.fillStyle = cl; c.beginPath(); c.moveTo(x - r * 2, y - r * 2); c.lineTo(x + r * 1.1, y - r * 1.2); c.lineTo(x + r * 0.1, y + r * 0.05); c.lineTo(x - r * 1.4, y + r * 0.5); c.fill(); c.restore(); c.strokeStyle = ENCRE; c.lineWidth = Math.max(1.5, r * 0.07); c.stroke(path);
}

// ---------------------------------------------------------------- limbs, fists
/** A limb along a polyline with a width at each point: flat colour, a shadow band on one side, ink edges. */
function membre(c, pts, ws, K, o = {}) {
  const s = lisse(pts, 8), n = s.length, A = [], B = [], M = [], cote = o.cote || 1;
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (n - 1) * (ws.length - 1), k = Math.min(ws.length - 2, Math.floor(u)), w = lerp(ws[k], ws[k + 1], easeS(u - k)) / 2;
    const nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; A.push([s[i][0] + nx, s[i][1] + ny]); B.push([s[i][0] - nx, s[i][1] - ny]); M.push([s[i][0] + nx * cote * 0.15, s[i][1] + ny * cote * 0.15]);
  }
  const poly = L => { const p = new Path2D(); L.forEach((v, i) => (i ? p.lineTo(...v) : p.moveTo(...v))); p.closePath(); return p; };
  c.fillStyle = K.base; c.fill(poly([...A, ...B.slice().reverse()]));
  c.fillStyle = K.ombre; c.fill(poly([...(cote > 0 ? A : B), ...M.slice().reverse()]));
  if (o.trait !== 0) { const w = o.trait || 5; trait(c, A, w * 0.7, w * 1.15, w * 0.7); trait(c, B, w * 0.7, w * 1.15, w * 0.7); }
  return { A, B };
}
const easeS = x => x * x * (3 - 2 * x);
/** A fist seen from the front (punch coming at the camera), about 300 wide, knuckles up. */
function poingFace(c, K) {
  forme(c, [[-150, -70], [-120, -118], [0, -134], [120, -118], [152, -66], [156, 40], [120, 118], [20, 140], [-100, 126], [-154, 50]], K.base, { trait: 9, dedans: d => { tache(d, [[-170, 34], [-60, 58], [60, 54], [170, 20], [170, 170], [-170, 170]], K.ombre); } });
  for (let i = 0; i < 4; i++) { const x = -108 + i * 72, h = [84, 98, 94, 78][i];
    forme(c, [[x - 36, -h + 6], [x - 20, -h - 18], [x + 20, -h - 18], [x + 36, -h + 6], [x + 35, 26], [x + 18, 44], [x - 18, 44], [x - 35, 26]], K.base, { trait: 6, dedans: d => { tache(d, [[x + 8, -h - 20], [x + 44, -h - 20], [x + 44, 60], [x - 40, 60], [x - 40, 20], [x + 10, 12]], K.ombre); tache(d, [[x - 24, -h + 2], [x - 4, -h - 8], [x - 10, -h + 20]], K.clair || "#FFF", 0.6); } }); }
  forme(c, [[-146, 20], [-110, 2], [-20, 34], [58, 38], [84, 66], [62, 96], [-20, 100], [-110, 88]], K.base, { trait: 7, dedans: d => tache(d, [[-150, 70], [-20, 74], [90, 72], [80, 120], [-150, 120]], K.ombre) });
  trait(c, [[42, 44], [60, 58], [58, 82]], 1, 5, 1);
}
/** A fist seen from the side, pointing to +x, wrist at (-130, 0). */
function poingCote(c, K) {
  forme(c, [[-140, -62], [-60, -84], [40, -96], [104, -82], [126, -30], [122, 40], [92, 88], [10, 98], [-60, 80], [-140, 60]], K.base, { trait: 8, dedans: d => tache(d, [[-150, 22], [-20, 40], [140, 26], [140, 120], [-150, 120]], K.ombre) });
  for (const y of [-40, 4, 46]) trait(c, [[30, y - 4], [84, y - 2], [122, y - 6]], 1, 6, 3);
  trait(c, [[34, -92], [24, -20], [30, 60]], 1, 5, 1);
  forme(c, [[-60, -44], [0, -56], [60, -38], [82, -6], [58, 20], [0, 6], [-56, 10]], K.base, { trait: 6, dedans: d => tache(d, [[-70, -4], [20, -8], [90, 0], [80, 40], [-70, 40]], K.ombre) });
}
