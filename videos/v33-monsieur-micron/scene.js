// « Monsieur Micron veut être maire » — Micron is 12 cm tall and wants to be mayor of a blocky seaside village, against
// Bernadette, a hen, mayor for twelve years. He finds a megaphone that only knows one sentence. Nobody knows what
// "the project" is, everybody is for it... until Mamie Josette asks. He only wanted the mayor's chair: from up there
// you can see the sea. Invented characters, parody. Voices: ElevenLabs (synthetic); two sounds given by the user
// (sons/projet.mp3 the megaphone, sons/nua.mp3 the cries of pain). No music until the megaphone speaks.
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2;
const JAUNE = "#FFD23F", VERT = "#6CF0A0", VIOLET = "#C79BFF", ROUGE2 = "#FF6B5E", BLEU = "#7CC8FF";
const st = creerStudio({ antialias: true });
st.camera.far = 2600;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
const lam = o => new THREE.MeshLambertMaterial(o);
const M = c => lam({ color: c });
const B = c => new THREE.MeshBasicMaterial({ color: c });
const FILTRE = "saturate(1.12) contrast(1.04)";
const PANNEAU = {};   // the town hall sign, hidden behind the opening title
const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function toile2d(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 8; return t; }
const repete = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const doux = u => u * u * (3 - 2 * u);
const entre = (t, a, b) => t >= a && t < b;
await document.fonts.load("100px MontX");

// ---------------------------------------------------------------- the village by the sea
const ville = new THREE.Group(); st.plateau.add(ville);
const grain2 = (fond, cols, n, s) => toile2d(64, 64, (x, w, h) => { x.fillStyle = fond; x.fillRect(0, 0, w, h); const r = rng(s); for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(r() * cols.length)]; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 4, 4); } });
plan(ville, lam({ map: repete(grain2("#7CB85A", ["#8AC868", "#6CA84C", "#74B052"], 130, 3), 80, 50) }), 700, 420, 0, -0.06, -150, 0, -Math.PI / 2);
plan(ville, lam({ map: repete(grain2("#F0DCA8", ["#E8D094", "#F8E8BC"], 90, 4), 80, 4) }), 700, 34, 0, -0.05, 72, 0, -Math.PI / 2);
const MER = plan(ville, lam({ map: repete(toile2d(128, 128, (x, w, h) => { x.fillStyle = "#2E8FC8"; x.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 46; i++) { x.fillStyle = r() > 0.5 ? "#4AA8DC" : "#2880B8"; x.fillRect(Math.floor(r() * 32) * 4, Math.floor(r() * 32) * 4, 16 + Math.floor(r() * 5) * 4, 4); } }), 70, 70) }), 2600, 1800, 0, -0.04, 988, 0, -Math.PI / 2);
const SILLAGE = plan(ville, new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, map: toile2d(128, 512, (x, w, h) => { const r = rng(5); for (let i = 0; i < 210; i++) { const y = r() * h, l = 14 + r() * 50 * (0.35 + y / h); x.fillStyle = `rgba(255,${190 + Math.floor(r() * 50)},130,${0.25 + r() * 0.5})`; x.fillRect(w / 2 - l / 2 + (r() - 0.5) * 36, y, l, 3); } }) }), 130, 900, 0, 0.1, 540, 0, -Math.PI / 2);
const pave = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#B8A48C"; x.fillRect(0, 0, w, h); const r = rng(7); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { x.fillStyle = ["#D0BEA4", "#C8B498", "#D8C8B0"][Math.floor(r() * 3)]; x.fillRect(((i * 16 + (j % 2) * 8 + 1) % 64), j * 16 + 1, 14, 14); } }), 11, 11);
plan(ville, lam({ map: pave }), 34, 34, 0, 0, 0, 0, -Math.PI / 2);
const fenetre = toile2d(32, 32, (x, w, h) => { x.fillStyle = "#9CCBEA"; x.fillRect(0, 0, w, h); x.fillStyle = "#CDE8F8"; x.fillRect(4, 4, 8, 8); x.fillRect(20, 20, 6, 6); x.fillStyle = "#F4EEDF"; x.fillRect(w / 2 - 1, 0, 3, h); x.fillRect(0, h / 2 - 1, w, 3); x.strokeStyle = "#F4EEDF"; x.lineWidth = 4; x.strokeRect(1, 1, w - 2, h - 2); });
const COULEURS = ["#F2C9A0", "#F6E3B4", "#F2A98C", "#BFDDE8", "#F8F0E0", "#F4B8B8", "#D8E4B8"], VOLETS = ["#3E7CB8", "#4A9A6A", "#B8524A", "#5A6AB8"];
function enseigne(txt, fond, encre, w = 512, h = 128, taille = 76) { return toile2d(w, h, (x, W2, H2) => { x.fillStyle = fond; x.fillRect(0, 0, W2, H2); x.strokeStyle = encre; x.lineWidth = 8; x.strokeRect(6, 6, W2 - 12, H2 - 12); x.fillStyle = encre; x.font = `${taille}px MontX`; x.textAlign = "center"; x.textBaseline = "middle"; txt.split("\n").forEach((l, i, a) => x.fillText(l, W2 / 2, H2 / 2 + 4 + (i - (a.length - 1) / 2) * taille * 1.12)); }); }
/** A house whose front (door side) is at (x, z), turned ry (front towards local +z); tiled roof. */
function maisonEn(x, z, ry, i, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ville.add(g);
  const w = o.w || 8, h = o.h || 5 + (i % 2), d = 8;
  boite(g, M(o.couleur || COULEURS[i % COULEURS.length]), w, h, d, 0, h / 2, -d / 2);
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, 2.4)]);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + 0.6, bevelEnabled: false }), M(i % 2 ? "#C8603E" : "#D87048")); m.position.set(0, h, -d - 0.3); g.add(m);
  const vol = M(VOLETS[i % VOLETS.length]);
  for (let e = 0; e < Math.floor(h / 2.4); e++) for (const fx of [-w / 3.2, w / 3.2]) { if (o.vitrine && e === 0) continue; plan(g, lam({ map: fenetre }), 1.3, 1.4, fx, 1.8 + e * 2.5, 0.02); for (const s of [-1, 1]) boite(g, vol, 0.5, 1.5, 0.08, fx + s * 0.95, 1.8 + e * 2.5, 0.05); }
  if (!o.vitrine) { boite(g, vol, 1.3, 2.4, 0.16, 0, 1.2, 0.05); boite(g, M("#E8C24A"), 0.12, 0.12, 0.12, 0.42, 1.2, 0.17); }
  boite(g, M("#D8CCB8"), 2.0, 0.2, 1.0, 0, 0.1, 0.5);
  return { g, h, w };
}
[[-17, -9, Math.PI / 2, 3], [-17, 11, Math.PI / 2, 5], [17, -9, -Math.PI / 2, 1], [17, 2, -Math.PI / 2, 4], [17, 12, -Math.PI / 2, 2]].forEach(a => maisonEn(...a));
[[-13, 19, Math.PI, 0], [-4.4, 19, Math.PI, 3], [4.4, 19, Math.PI, 6], [13, 19, Math.PI, 1]].forEach(a => maisonEn(...a, { h: 4.6 }));   // low: from the chair you see over them
{ let i = 0; for (const z of [36, 47]) for (let x = -62; x <= 62; x += 15) maisonEn(x + (z === 47 ? 6 : 0), z, Math.PI, i++, { h: 3.6 }); }
for (let i = 0; i < 8; i++) for (const s of [-1, 1]) maisonEn(s * (30 + (i % 3) * 9), -34 + i * 9, -s * Math.PI / 2, i + 2);
const BOUL = maisonEn(-17, 1.5, Math.PI / 2, 2, { couleur: "#F8E8C4", vitrine: true, h: 5.5 });
plan(BOUL.g, new THREE.MeshBasicMaterial({ map: toile2d(256, 112, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#FFE8B8"); g.addColorStop(1, "#F2CE8C"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#D08A3E"; for (let i = 0; i < 6; i++) x.fillRect(16 + i * 40, 80, 30, 14); x.fillStyle = "#B87430"; for (let i = 0; i < 8; i++) x.fillRect(18 + i * 29, 26, 9, 40); x.strokeStyle = "#7A4A2A"; x.lineWidth = 9; x.strokeRect(3, 3, w - 6, h - 6); }) }), 5.8, 2.4, 0, 1.6, 0.03);
plan(BOUL.g, new THREE.MeshBasicMaterial({ map: enseigne("BOULANGERIE", "#7A3E2A", "#FFE6A8", 768, 128, 88) }), 6.2, 1.03, 0, 3.7, 0.05);
for (let i = 0; i < 8; i++) { const a = boite(BOUL.g, M(i % 2 ? "#F8F4EA" : "#D8483E"), 0.8, 0.08, 1.3, -2.8 + i * 0.8, 3.0, 0.6); a.rotation.x = 0.35; }

// the town hall at the north of the square, its flat roof and the mayor's chair: from up there, the sea
const MAIRIE_H = 12, CH = [0, MAIRIE_H + 0.3, -14.9];
{ const g = new THREE.Group(); g.position.set(0, 0, -17); ville.add(g); const pierre = M("#F2E6CC"), blanc = M("#FFFDF4");
  boite(g, pierre, 13, MAIRIE_H, 9, 0, MAIRIE_H / 2, -1.5); boite(g, blanc, 13.6, 0.35, 9.6, 0, MAIRIE_H + 0.12, -1.5); boite(g, blanc, 13.3, 0.3, 9.3, 0, 6.2, -1.5);
  for (let i = 0; i < 4; i++) boite(g, M("#D8CCB4"), 5.4 - i * 0.6, 0.2, 2.6 - i * 0.55, 0, 0.1 + i * 0.2, 4.0 - i * 0.28);
  for (const x of [-2.1, 2.1]) cylindre(g, blanc, 0.3, 0.34, 4.6, x, 2.9, 3.4, 10); boite(g, blanc, 5.6, 0.5, 1.2, 0, 5.3, 3.4);
  boite(g, M("#3E6CB0"), 2.0, 3.4, 0.14, 0, 2.4, 3.04); boite(g, M("#E8C24A"), 0.14, 0.14, 0.14, 0.7, 2.3, 3.16);
  for (const y of [2.6, 8.9]) for (const x of [-4.7, 4.7]) plan(g, lam({ map: fenetre }), 1.8, 2.6, x, y + 0.2, 3.02);
  for (const x of [-1.5, 1.5]) plan(g, lam({ map: fenetre }), 1.8, 2.6, x, 9.1, 3.02);
  PANNEAU.m = plan(g, new THREE.MeshBasicMaterial({ map: enseigne("MAIRIE", "#FFFDF4", "#2E4A8A", 640, 128, 100) }), 5.4, 1.08, 0, 7.05, 3.04);
  for (const x of [-6.4, 6.4]) { boite(g, blanc, 0.4, 1.0, 0.4, x, MAIRIE_H + 0.7, 3.1); }
  const mat = cylindre(g, M("#E8E8E8"), 0.07, 0.07, 4.2, 5.2, MAIRIE_H + 2.3, -2.4, 8); void mat; ["#3E5CB0", "#FFFFFF", "#E0484A"].forEach((c, i) => boite(g, M(c), 0.6, 1.2, 0.04, 5.55 + i * 0.6, MAIRIE_H + 3.7, -2.4)); }
const CHAISE = new THREE.Group(); CHAISE.position.set(...CH); ville.add(CHAISE);   // an open back: seen from behind, it frames the sea
{ const or = lam({ color: "#F0C040", emissive: "#6A4A00" }), vel = M("#C8324A");
  for (const sx of [-1, 1]) { boite(CHAISE, or, 0.12, 0.9, 0.12, sx * 0.66, 0.45, 0.55); boite(CHAISE, or, 0.13, 2.75, 0.13, sx * 0.66, 1.37, -0.5); boite(CHAISE, or, 0.2, 0.2, 0.2, sx * 0.66, 2.85, -0.5); }
  boite(CHAISE, or, 1.46, 0.12, 1.2, 0, 0.86, 0.02); boite(CHAISE, vel, 1.3, 0.14, 1.1, 0, 0.97, 0.04);
  boite(CHAISE, or, 1.4, 0.18, 0.14, 0, 2.66, -0.5); for (const x of [-0.3, 0, 0.3]) { const d = boite(CHAISE, or, 0.2, 0.2, 0.12, x, 2.86 + (x ? 0 : 0.1), -0.5); d.rotation.z = Math.PI / 4; } }
const ASSISE = CH[1] + 1.04;

// trees, bunting, benches, flower pots, two campaign posters by the steps
function arbre(x, z, s = 1, i = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); ville.add(g); boite(g, M("#8A5E3A"), 0.6, 2.4, 0.6, 0, 1.2, 0); boite(g, M("#4E9A4A"), 2.8, 2.0, 2.8, 0, 3.2, 0).rotation.y = i; boite(g, M("#62B058"), 2.0, 1.3, 2.0, 0.2, 4.6, 0.1).rotation.y = i + 0.5; }
[[-11, -13], [11, -13], [-12.5, 14.5], [12.5, 14.5], [-24, 8], [25, -6]].forEach(([x, z], i) => arbre(x, z, 1, i));
for (let i = 0; i < 26; i++) { const r = rng(40 + i); arbre((r() - 0.5) * 220, -40 - r() * 80, 1.2 + r(), i); }
for (const [x0, z0, x1, z1] of [[-13, -13, -13, 14], [13, -13, 13, 14]]) { boite(ville, M("#6A5A4A"), 0.16, 5, 0.16, x0, 2.5, z0); boite(ville, M("#6A5A4A"), 0.16, 5, 0.16, x1, 2.5, z1);
  for (let i = 1; i < 26; i++) { const u = i / 26, f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 3), M(["#F2C14E", "#E8604E", "#4A9AD8", "#6AC07A"][i % 4])); f.rotation.set(Math.PI, 0, 0); f.position.set(lerp(x0, x1, u), 4.7 - 1.3 * Math.sin(u * Math.PI), lerp(z0, z1, u)); ville.add(f); } }
for (const [x, z] of [[-6.2, -12.8], [6.2, -12.8], [-14.6, 6.4], [-14.6, -3]]) { boite(ville, M("#B8603E"), 0.9, 0.7, 0.9, x, 0.35, z); boite(ville, M("#4E9A4A"), 0.8, 0.5, 0.8, x, 0.9, z); for (let i = 0; i < 5; i++) boite(ville, M(["#F2607A", "#F8D24A", "#FFFFFF"][i % 3]), 0.2, 0.2, 0.2, x - 0.28 + 0.14 * i, 1.2, z + (i % 2 ? 0.2 : -0.18)); }
function affiche(qui) { return toile2d(384, 512, (x, w, h) => {
  x.fillStyle = qui === "poule" ? "#3E6CB0" : "#8A5AC8"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(255,255,255,.16)"; for (let i = 0; i < 9; i++) { x.save(); x.translate(w / 2, 230); x.rotate(i * TAU / 9); x.fillRect(-18, 0, 36, 420); x.restore(); }
  if (qui === "poule") { x.fillStyle = "#FFFFFF"; x.fillRect(112, 120, 160, 190); x.fillStyle = "#E03A3A"; x.fillRect(140, 84, 32, 40); x.fillRect(178, 66, 32, 58); x.fillRect(216, 84, 32, 40); x.fillStyle = "#1A1A22"; x.fillRect(136, 170, 26, 30); x.fillRect(222, 170, 26, 30); x.fillStyle = "#F2A23A"; x.fillRect(168, 200, 48, 34); x.fillStyle = "#E03A3A"; x.fillRect(178, 236, 28, 30); }
  else { const f = (c, ...a) => { x.fillStyle = c; x.fillRect(...a); }; f("#22315E", 92, 292, 200, 50); f("#FFFFFF", 166, 292, 52, 50); f("#131B3A", 184, 296, 16, 46); f("#F2CBAE", 122, 120, 140, 180); f("#6A4C34", 114, 96, 156, 36); f("#7E5C40", 146, 76, 124, 34); f("#6A4C34", 114, 120, 12, 70); f("#6A4C34", 258, 120, 12, 70);
    for (const c of [158, 226]) { f("#5A4230", c - 20, 158, 40, 8); f("#FFFFFF", c - 18, 174, 36, 26); f("#4E9BE0", c - 10, 174, 20, 26); f("#1A1A22", c - 5, 180, 10, 14); } f("#DDAE90", 182, 190, 20, 44); f("#3A1A1A", 164, 258, 56, 8); f("#3A1A1A", 156, 250, 10, 8); f("#3A1A1A", 218, 250, 10, 8); }
  x.fillStyle = "#FFFDF4"; x.fillRect(0, 340, w, 172); x.fillStyle = "#1E2A50"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "54px MontX"; x.fillText(qui === "poule" ? "BERNADETTE" : "MICRON", w / 2, 384, w - 30); x.fillStyle = qui === "poule" ? "#3E6CB0" : "#8A5AC8"; x.font = "66px MontX"; x.fillText(qui === "poule" ? "« COT. »" : "LE PROJET", w / 2, 458, w - 30); }); }
const AFF = { poule: affiche("poule"), micron: affiche("micron") };
const AFFICHES = [["poule", 8.2, -12.2, -0.25], ["micron", -8.2, -12.2, 0.25], ["micron", -14.2, -6.0, Math.PI / 2], ["poule", 14.2, 7.0, -Math.PI / 2]].map(([q, x, z, ry]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ville.add(g); for (const s of [-1, 1]) boite(g, M("#8A6A4A"), 0.14, 3.4, 0.14, s * 1.05, 1.7, -0.08); plan(g, lam({ map: AFF[q] }), 1.95, 2.6, 0, 2.2, 0.02); boite(g, M("#F8F4EA"), 2.05, 2.7, 0.05, 0, 2.2, -0.03); return { g, q }; });

// ---------------------------------------------------------------- skies, light
const nuages = (x, w, h, col, s, n = 16) => { const r = rng(s); for (let i = 0; i < n; i++) { const cx = r() * w, cy = h * (0.22 + r() * 0.2), k = 0.6 + r(); x.fillStyle = col; for (let j = 0; j < 5; j++) x.fillRect(cx + (j - 2) * 26 * k, cy - (j % 2 ? 12 : 0) * k, 34 * k, 16 * k); } };
const cielDe = (f) => toile2d(2048, 1024, f);
const grad = (x, h, stops) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, 2048, h); };
const CIELS = {
  jour: cielDe((x, w, h) => { grad(x, h, [[0, "#3E8FDC"], [0.42, "#9AD0F4"], [0.5, "#D8EEF8"], [1, "#D8EEF8"]]); nuages(x, w, h, "rgba(255,255,255,.95)", 8); }),
  duel: cielDe((x, w, h) => { grad(x, h, [[0, "#D88A3E"], [0.42, "#F4C478"], [0.5, "#FCE4B0"], [1, "#FCE4B0"]]); nuages(x, w, h, "rgba(255,244,214,.8)", 12, 9); }),
  gris: cielDe((x, w, h) => { grad(x, h, [[0, "#76889C"], [0.42, "#A4B4C2"], [0.5, "#C2CCD4"], [1, "#C2CCD4"]]); nuages(x, w, h, "rgba(226,232,238,.8)", 15, 24); }),
  soir: cielDe((x, w, h) => { grad(x, h, [[0, "#3A3A82"], [0.25, "#8A5AA4"], [0.4, "#F08A7A"], [0.475, "#FFC06A"], [0.5, "#FFDE96"], [1, "#FFDE96"]]); nuages(x, w, h, "rgba(255,176,150,.75)", 21, 15);
    x.fillStyle = "rgba(255,240,190,.45)"; x.fillRect(w * 0.25 - 62, h * 0.5 - 92, 124, 124); x.fillStyle = "#FFF6D0"; x.fillRect(w * 0.25 - 42, h * 0.5 - 72, 84, 84); }),
};
const dome = new THREE.Mesh(new THREE.SphereGeometry(2200, 48, 24), new THREE.MeshBasicMaterial({ map: CIELS.jour, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; st.scene.add(dome);
st.scene.fog = new THREE.Fog("#D8EEF8", 90, 700); st.scene.background = new THREE.Color("#0A0E1E");
const LUM = {
  jour: { ciel: 1.9, hc: "#FFFFFF", hs: "#C8B8A0", cle: 2.0, kc: "#FFF4DC", kp: [20, 40, 30], contre: 0.5, brume: "#D8EEF8", mer: "#FFFFFF" },
  duel: { ciel: 1.5, hc: "#FFE8C0", hs: "#B88A5A", cle: 2.2, kc: "#FFD08A", kp: [-30, 22, 30], contre: 0.5, brume: "#FCE4B0", mer: "#FFE0B0" },
  gris: { ciel: 1.7, hc: "#D4DEEA", hs: "#8A94A0", cle: 0.7, kc: "#DCE6F2", kp: [0, 40, 20], contre: 0.4, brume: "#C2CCD4", mer: "#A8B8C4" },
  soir: { ciel: 1.4, hc: "#FFC8B8", hs: "#8A6A8A", cle: 2.0, kc: "#FFB870", kp: [0, 14, 60], contre: 0.7, brume: "#FFC890", mer: "#F0A088" },
  studio: { ciel: 1.0, hc: "#A8B8FF", hs: "#2A2A5A", cle: 1.7, kc: "#FFFFFF", kp: [404, 14, 14], contre: 1.2, brume: "#0A0E1E", mer: "#FFFFFF" },
};
function lumiere(n) {
  const l = LUM[n]; st.ciel.intensity = l.ciel; st.ciel.color.set(l.hc); st.ciel.groundColor.set(l.hs); st.key.intensity = l.cle; st.key.color.set(l.kc); st.key.position.set(...l.kp); st.key.target.position.set(n === "studio" ? TV : 0, 0, 0); st.contre.intensity = l.contre;
  st.scene.fog.color.set(l.brume); dome.visible = n !== "studio"; if (CIELS[n]) dome.material.map = CIELS[n]; MER.material.color.set(l.mer); SILLAGE.visible = n === "soir";
}

// ---------------------------------------------------------------- faces: one picture per expression and mouth
const MODES = ["normal", "surpris", "content", "triste", "fier", "douleur", "etoiles", "mefiant", "peur", "emu"];
function visage(peau, o = {}) {
  const faire = (bouche, mode) => toile2d(128, 128, (x, w, h) => {
    const r = (c, a, b, l, k) => { x.fillStyle = c; x.fillRect(a, b, l, k); }, N = "#1A1A22", S2 = o.sourcils || "#3A2A1E";
    const ligne = (c, e, ...p) => { x.strokeStyle = c; x.lineWidth = e; x.lineCap = "square"; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
    r(peau, 0, 0, w, h);
    if (o.rides) { for (const [a, k] of [[30, -1], [98, 1]]) { ligne(o.rides, 3, [a - k * 4, 76], [a, 86], [a, 98]); } r(o.rides, 46, 12, 36, 3); r(o.rides, 52, 20, 24, 3); r(o.rides, 58, 120, 12, 3); }
    const L = 42, R = 86, Y = 56;
    const blanc = (c, rx, ry, px = 0, py = 0, pr = 7) => { r("#FFFFFF", c - rx, Y - ry, 2 * rx, 2 * ry); if (o.yeux) { r(o.yeux, c - pr + px - 2, Y - pr + py - 2, 2 * pr + 4, 2 * pr + 6); pr = Math.max(3, pr - 2); } r(N, c - pr + px, Y - pr + py, 2 * pr, 2 * pr + 2); r("#FFFFFF", c - pr + px + 2, Y - pr + py + 2, 5, 5); };
    if (mode === "normal") { for (const c of [L, R]) blanc(c, 13, 14); r(S2, L - 15, 30, 28, 6); r(S2, R - 13, 30, 28, 6); }
    if (mode === "fier") { for (const c of [L, R]) { blanc(c, 13, 12, 0, 3); r(peau, c - 14, Y - 14, 28, 10); r(S2, c - 14, Y - 6, 28, 4); } ligne(S2, 6, [L - 13, 34], [L + 13, 38]); ligne(S2, 6, [R - 13, 32], [R + 13, 24]); }
    if (mode === "surpris") { for (const c of [L, R]) blanc(c, 17, 19, 0, 0, 5); r(S2, L - 15, 18, 28, 6); r(S2, R - 13, 18, 28, 6); }
    if (mode === "peur") { for (const c of [L, R]) blanc(c, 17, 19, 0, 0, 4); ligne(S2, 6, [L - 14, 32], [L + 12, 20]); ligne(S2, 6, [R - 12, 20], [R + 14, 32]); r("#8ACCFF", 108, 30, 8, 14); r("#8ACCFF", 12, 44, 8, 14); }
    if (mode === "content") { for (const c of [L, R]) ligne(N, 8, [c - 13, Y + 6], [c, Y - 8], [c + 13, Y + 6]); r(S2, L - 14, 28, 28, 6); r(S2, R - 14, 28, 28, 6); r("rgba(240,90,110,.5)", 16, 72, 18, 12); r("rgba(240,90,110,.5)", 94, 72, 18, 12); }
    if (mode === "emu") { for (const c of [L, R]) { blanc(c, 15, 17, 0, 0, 10); r("#FFFFFF", c + 2, Y + 4, 5, 5); } ligne(S2, 6, [L - 13, 34], [L + 12, 24]); ligne(S2, 6, [R - 12, 24], [R + 13, 34]); r("rgba(240,90,110,.5)", 14, 76, 18, 10); r("rgba(240,90,110,.5)", 96, 76, 18, 10); }
    if (mode === "triste") { for (const c of [L, R]) { blanc(c, 13, 13, 0, 4); r(peau, c - 14, Y - 15, 28, 8); } ligne(S2, 6, [L - 14, 42], [L + 12, 28]); ligne(S2, 6, [R - 12, 28], [R + 14, 42]); r("#7CC4FF", L - 8, 72, 9, 20); r("#7CC4FF", R + 2, 72, 9, 26); }
    if (mode === "douleur") { ligne(N, 8, [L - 13, Y - 12], [L + 11, Y], [L - 13, Y + 12]); ligne(N, 8, [R + 13, Y - 12], [R - 11, Y], [R + 13, Y + 12]); ligne(S2, 7, [L - 14, 26], [L + 14, 36]); ligne(S2, 7, [R - 14, 36], [R + 14, 26]); r("rgba(230,50,50,.35)", 0, 0, w, 24); r("rgba(230,70,70,.4)", 8, 76, 22, 16); r("rgba(230,70,70,.4)", 98, 76, 22, 16); r("#7CC4FF", 10, 52, 8, 14); r("#7CC4FF", 112, 48, 8, 14); }
    if (mode === "mefiant") { for (const c of [L, R]) { blanc(c, 13, 9, 3, 1, 6); r(peau, c - 14, Y - 12, 28, 7); } ligne(S2, 7, [L - 14, 40], [L + 13, 44]); ligne(S2, 7, [R - 13, 32], [R + 14, 22]); }
    if (mode === "etoiles") { for (const c of [L, R]) { x.fillStyle = "#FFD23F"; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 9 : 21; x.lineTo(c + Math.cos(a) * q, Y + Math.sin(a) * q); } x.fill(); x.strokeStyle = "#E89A1E"; x.lineWidth = 3; x.stroke(); } r(S2, L - 14, 22, 28, 6); r(S2, R - 14, 22, 28, 6); r("rgba(240,90,110,.5)", 12, 78, 18, 12); r("rgba(240,90,110,.5)", 98, 78, 18, 12); }
    const C = "#3A1A1A", T = "#D85A5A";
    if (mode === "douleur") { r(C, 34, 78, 60, 44); r("#FFFFFF", 38, 80, 52, 9); r(T, 44, 104, 40, 14); }
    else if (bouche === 2) { r(C, 44, 84, 40, 32); r("#FFFFFF", 48, 84, 32, 6); r(T, 50, 104, 28, 10); }
    else if (bouche === 1) { r(C, 48, 88, 32, 20); r(T, 52, 100, 24, 7); }
    else if (["content", "etoiles", "emu", "fier"].includes(mode)) { r(C, 46, 94, 36, 6); r(C, 40, 88, 8, 8); r(C, 80, mode === "fier" ? 84 : 88, 8, 8); }
    else if (mode === "triste") { r(C, 48, 94, 32, 6); r(C, 42, 98, 8, 8); r(C, 78, 98, 8, 8); }
    else if (mode === "surpris" || mode === "peur") r(C, 56, 90, 16, 18);
    else r(C, 48, 94, 32, 6);
    if (o.moustache) { const c = o.moustache, y = mode === "douleur" ? 66 : 76; r(c, 36, y, 56, 12); r(c, 26, y - 6, 14, 12); r(c, 88, y - 6, 14, 12); r(peau, 61, y + 7, 6, 5); }
  });
  return Object.fromEntries(MODES.map(m => [m, [0, 1, 2].map(b => faire(b, m))]));
}
const ombreMat = new THREE.MeshBasicMaterial({ color: "#1A1420", transparent: true, opacity: 0.26, depthWrite: false });
const persos = new THREE.Group(); st.plateau.add(persos);
function bloc({ peau = "#E8B48A", haut, bas = "#2A2E3A", chaussures = "#F2F2F2", taille = 1, sourcils, moustache, yeux, rides, grosseTete = 1 }) {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps); g.scale.setScalar(taille);
  const o = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), ombreMat); o.rotation.x = -Math.PI / 2; o.position.y = 0.02; g.add(o);
  const jambes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.26, 1.0, 0); corps.add(p); boite(p, M(bas), 0.48, 0.9, 0.5, 0, -0.45, 0); boite(p, M(chaussures), 0.52, 0.16, 0.66, 0, -0.92, 0.06); return p; });
  boite(corps, M(haut), 1.04, 1.0, 0.54, 0, 1.5, 0);
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.78, 1.92, 0); corps.add(p); boite(p, M(haut), 0.44, 0.7, 0.46, 0, -0.3, 0); boite(p, M(peau), 0.42, 0.32, 0.44, 0, -0.78, 0); return p; });
  const tete = new THREE.Group(); tete.position.y = 2.0; tete.scale.setScalar(grosseTete); corps.add(tete);
  const faces = visage(peau, { sourcils, moustache, yeux, rides }), fm = lam({ map: faces.normal[0] }), cote = M(peau);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.82), [cote, cote, cote, cote, fm, cote]); t.position.y = 0.45; tete.add(t);
  return { g, corps, jambes, bras, tete, fm, faces, taille, ht: 0.45 * grosseTete, ombre: o };
}
/** Pose: walk (course 0..1), mouth (0 shut, 1 talking, 2 shouting), face, arms, squash (ecrase 1 = normal). */
function jouer(q, t, o = {}) {
  q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  const k = o.ecrase ?? 1, e = q.taille * (o.ech || 1); q.g.scale.set(e * (1 + (1 - k) * 0.45), e * k, e * (o.plat ?? 1 + (1 - k) * 0.45));
  const c = o.course ?? 0, ph = t * (o.cadence || 9) + (o.phase || 0), s = Math.sin(ph), R = 0.03 * Math.sin(t * 2.2 + (o.phase || 0) + q.taille * 9);   // breathing
  q.jambes[0].rotation.set(0.85 * s * c, 0, 0); q.jambes[1].rotation.set(-0.85 * s * c, 0, 0);
  q.bras[0].rotation.set(-0.75 * s * c - 0.25 * c, 0, -0.08 - R); q.bras[1].rotation.set(0.75 * s * c - 0.25 * c, 0, 0.08 + R);
  if (o.hanches) { q.bras[0].rotation.set(0.15, 0, -0.75); q.bras[1].rotation.set(0.15, 0, 0.75); }
  if (o.croises) { q.bras[0].rotation.set(-1.15, 0, 0.75); q.bras[1].rotation.set(-1.25, 0, -0.75); }
  if (o.brasLeves) { const v = 0.18 * Math.sin(t * 11 + (o.phase || 0)); q.bras[0].rotation.set(-2.8, 0, -0.4 - v); q.bras[1].rotation.set(-2.8, 0, 0.4 + v); }
  if (o.ecarte) { q.bras[0].rotation.set(0, 0, -1.3); q.bras[1].rotation.set(0, 0, 1.3); }
  if (o.affole) { q.bras[0].rotation.set(-2.2 + 0.7 * Math.sin(t * 26), 0, -0.5); q.bras[1].rotation.set(-2.2 - 0.7 * Math.sin(t * 26), 0, 0.5); }
  if (o.tend) { q.bras[0].rotation.set(-1.5, 0, 0.1); q.bras[1].rotation.set(-1.5, 0, -0.1); }
  if (o.montre) q.bras[1].rotation.set(-1.8, 0, 0);
  if (o.tient) q.bras[1].rotation.set(-2.7, 0, 0.1);
  if (o.coeur) q.bras[1].rotation.set(-1.1, 0, -0.7);
  if (o.salut) q.bras[1].rotation.set(-2.8, 0, 0.45 + 0.4 * Math.sin(t * 11));
  q.corps.position.y = 0.1 * Math.abs(Math.cos(ph)) * c + (o.saut || 0); q.corps.rotation.set((o.penche || 0) + 0.12 * c, 0, 0);
  if (o.pied) { q.jambes[1].rotation.x = -1.5 * o.pied; q.corps.rotation.x = -0.1 * o.pied; }
  if (o.assis) q.jambes.forEach(j => (j.rotation.x = -1.5));
  q.tete.rotation.set((o.teteX || 0) + R * 0.5, o.teteY || 0, o.teteZ || 0);
  const b = o.bouche ?? 0; q.fm.map = q.faces[o.face || "normal"][b === 0 ? 0 : b === 2 ? 2 : (Math.sin(t * 22) > -0.2 ? 1 : 0)];
  q.ombre.visible = !o.sansOmbre;
}

// ---- Monsieur Micron: 12 cm, a block caricature of a president: navy suit, thin dark tie, side-swept brown hair, blue eyes, strong nose
const MICRON = bloc({ peau: "#F2CBAE", haut: "#22315E", bas: "#1E2A50", chaussures: "#15151B", sourcils: "#5A4230", yeux: "#4E9BE0", rides: "#DDAE90", taille: 0.088, grosseTete: 1.5 });
MICRON.tete.scale.set(1.4, 1.58, 1.42); MICRON.ht = 0.45 * 1.58;
const CHEVEUX = new THREE.Group(); MICRON.tete.add(CHEVEUX);
{ const a = M("#6A4C34"), b = M("#7E5C40"), gris = M("#8C7460");
  boite(CHEVEUX, a, 0.92, 0.5, 0.2, 0, 0.66, -0.36);                                    // back of the head
  boite(CHEVEUX, a, 0.9, 0.13, 0.74, 0, 0.93, -0.08);                                   // top
  boite(CHEVEUX, a, 0.06, 0.34, 0.5, -0.45, 0.72, -0.12); boite(CHEVEUX, a, 0.06, 0.34, 0.5, 0.45, 0.72, -0.12);
  boite(CHEVEUX, gris, 0.05, 0.3, 0.14, -0.445, 0.52, 0.14); boite(CHEVEUX, gris, 0.05, 0.3, 0.14, 0.445, 0.52, 0.14);   // sideburns
  const m1 = boite(CHEVEUX, b, 0.62, 0.17, 0.3, 0.06, 0.95, 0.28); m1.rotation.z = 0.1; // the front lock, swept to the side, high temples
  const m2 = boite(CHEVEUX, a, 0.4, 0.12, 0.34, 0.16, 1.05, 0.2); m2.rotation.z = 0.14;
  const p = M("#F2CBAE"), q = M("#E6B898");
  boite(MICRON.tete, p, 0.1, 0.2, 0.12, 0, 0.46, 0.45); boite(MICRON.tete, q, 0.14, 0.08, 0.15, 0, 0.36, 0.46);          // nose
  boite(MICRON.tete, p, 0.05, 0.18, 0.12, -0.455, 0.42, 0.0); boite(MICRON.tete, p, 0.05, 0.18, 0.12, 0.455, 0.42, 0.0); // ears
  const c = MICRON.corps; boite(c, M("#FFFFFF"), 0.36, 0.72, 0.02, 0, 1.63, 0.28); boite(c, M("#131B3A"), 0.12, 0.66, 0.03, 0, 1.6, 0.285); boite(c, M("#131B3A"), 0.15, 0.1, 0.05, 0, 1.92, 0.285);
  for (const k of [-1, 1]) { const rv = boite(c, M("#2E4078"), 0.13, 0.66, 0.03, k * 0.2, 1.66, 0.285); rv.rotation.z = -k * 0.2; }
  ["#3E5CB0", "#FFFFFF", "#E0484A"].forEach((k, n) => boite(c, M(k), 0.04, 0.08, 0.02, 0.32 + n * 0.04, 1.72, 0.285)); }   // flag pin
const ECHARPE = new THREE.Group(); MICRON.corps.add(ECHARPE);
["#3E5CB0", "#FFFFFF", "#E0484A"].forEach((c, i) => { const b = boite(ECHARPE, M(c), 0.13, 1.35, 0.62 + i * 0.014, -0.12 + i * 0.13, 1.5, 0); b.rotation.z = -0.6; });
const teteMicron = () => teteDe(MICRON);

// ---- Bernadette, the hen: mayor's sash, heavy eyelids, a sense of drama
function visagePoule(mode) { return toile2d(96, 96, (x, w, h) => {
  const r = (c, a, b, l, k) => { x.fillStyle = c; x.fillRect(a, b, l, k); }, N = "#1A1A22"; r("#FFFFFF", 0, 0, w, h);
  for (const [c, s] of [[24, 1], [72, -1]]) {
    if (mode === "ferme") { r(N, c - 12, 42, 24, 5); r(N, c - 14, 38, 5, 5); r(N, c + 9, 38, 5, 5); continue; }
    if (mode === "content") { r(N, c - 10, 34, 20, 6); r(N, c - 14, 40, 6, 8); r(N, c + 8, 40, 6, 8); continue; }
    r("#F2C14E", c - 15, 26, 30, 30); r(N, c - 8, 32, 16, 20); r("#FFFFFF", c - 5, 35, 6, 6);
    if (mode === "normal") { r("#D8D0C8", c - 16, 22, 32, 15); r(N, c - 16, 36, 32, 4); }
    if (mode === "drame") { x.save(); x.translate(c, 24); x.rotate(s * 0.35); r("#D8D0C8", -19, -8, 38, 12); r(N, -19, 3, 38, 5); x.restore(); }
    if (mode === "emu") { r("#8ACCFF", c - 4, 58, 8, 14); r("#FFFFFF", c + 1, 44, 5, 5); } } }); }
const POULE = (() => {
  const g = new THREE.Group(); persos.add(g); const bl = M("#FFFFFF"), cr = M("#EFE8DC"), or = M("#F2A23A"), rg = M("#E03A3A");
  const o = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), ombreMat); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; g.add(o);
  const corps = new THREE.Group(); g.add(corps);
  boite(corps, bl, 0.56, 0.46, 0.72, 0, 0.46, 0); boite(corps, cr, 0.44, 0.1, 0.56, 0, 0.2, 0); boite(corps, bl, 0.4, 0.4, 0.16, 0, 0.68, -0.38).rotation.x = -0.5; boite(corps, cr, 0.3, 0.3, 0.14, 0, 0.8, -0.46).rotation.x = -0.5;
  const pattes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.14, 0.2, 0.02); g.add(p); boite(p, or, 0.05, 0.2, 0.05, 0, -0.1, 0); boite(p, or, 0.16, 0.03, 0.18, 0, -0.185, 0.05); return p; });
  ["#3E5CB0", "#FFFFFF", "#E0484A"].forEach((c, i) => { const b = boite(corps, M(c), 0.09, 0.66, 0.75 + i * 0.012, -0.09 + i * 0.09, 0.47, 0.01); b.rotation.z = -0.7; });
  const tete = new THREE.Group(); tete.position.set(0, 0.74, 0.24); corps.add(tete); boite(tete, bl, 0.3, 0.3, 0.28, 0, 0.0, 0);
  const faces = Object.fromEntries(["normal", "drame", "ferme", "content", "emu"].map(m => [m, visagePoule(m)])), fm = lam({ map: faces.normal });
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.38), [bl, bl, bl, bl, fm, bl]); t.position.y = 0.24; tete.add(t);
  for (let i = 0; i < 3; i++) boite(tete, rg, 0.08, i === 1 ? 0.2 : 0.14, 0.12, 0, 0.5 + (i === 1 ? 0.03 : 0), 0.12 - i * 0.12);
  const becH = boite(tete, or, 0.15, 0.07, 0.17, 0, 0.18, 0.26), becB = new THREE.Group(); becB.position.set(0, 0.14, 0.18); tete.add(becB); boite(becB, M("#E08A2A"), 0.13, 0.05, 0.14, 0, -0.02, 0.07); boite(becB, rg, 0.1, 0.14, 0.06, 0, -0.1, 0.05); void becH;
  const ailes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.29, 0.62, 0.02); corps.add(a); boite(a, cr, 0.07, 0.34, 0.5, s * 0.03, -0.15, -0.04); return a; });
  return { g, corps, tete, fm, faces, ailes, pattes, becB, taille: 1, ht: 0.24 };
})();
function animerPoule(t, o = {}) {
  const q = POULE; q.g.visible = true; const e = o.ech || 1; q.g.scale.setScalar(e); q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, 0);
  const c = o.marche || 0, ph = t * 10; q.pattes.forEach((p, i) => { p.visible = !o.assise; p.rotation.x = 0.6 * Math.sin(ph + i * Math.PI) * c; });
  q.corps.position.y = (o.assise ? -0.17 : 0) + 0.008 * Math.sin(t * 2.4); q.corps.rotation.x = o.penche || 0;
  q.tete.position.z = 0.24 + 0.06 * Math.sin(ph) * c; q.tete.rotation.set(o.teteX || 0, o.teteY || 0, o.teteZ || 0);
  q.becB.rotation.x = o.parle ? 0.75 * Math.abs(Math.sin(t * 9)) : 0;
  q.ailes.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (o.ailes ? 0.9 + 0.6 * Math.sin(t * 24) : 0.05)));
  q.fm.map = q.faces[o.mode || "normal"];
}

// ---- the villagers
const BOULANGER = bloc({ peau: "#E8B48A", haut: "#F8F6F0", bas: "#5A6A8A", chaussures: "#7A4A2A", moustache: "#5A3A24" });
const TOQUE = new THREE.Group(); BOULANGER.tete.add(TOQUE); boite(TOQUE, M("#FFFFFF"), 0.86, 0.6, 0.84, 0, 0.3, 0); boite(TOQUE, M("#FFFFFF"), 1.1, 0.36, 1.08, 0, 0.72, 0);
boite(BOULANGER.corps, M("#E8E0D0"), 0.9, 1.1, 0.04, 0, 1.3, 0.29);
const TOM = bloc({ peau: "#E8B48A", haut: "#3A9A5A", bas: "#2A4A8A", chaussures: "#F26A1E", taille: 0.88 });
const BONNET = new THREE.Group(); TOM.tete.add(BONNET); boite(BONNET, M("#E03A4A"), 0.94, 0.36, 0.9, 0, 0.16, 0); boite(BONNET, M("#F4F4F4"), 0.97, 0.13, 0.93, 0, 0, 0); boite(BONNET, M("#F4F4F4"), 0.26, 0.26, 0.26, 0, 0.46, 0);
boite(TOM.tete, M("#6A3A1E"), 0.9, 0.2, 0.86, 0, 0.84, 0);
const ecranTel = b => toile2d(96, 176, (x, w, h) => { x.fillStyle = "#12182C"; x.fillRect(0, 0, w, h); x.fillStyle = b ? "#1E5A3A" : "#5A1E28"; x.fillRect(6, 6, w - 12, h - 12); for (let i = 0; i < 4; i++) { x.fillStyle = i < b ? "#7CFFA0" : "rgba(255,255,255,.2)"; const k = 20 + i * 18; x.fillRect(14 + i * 18, 104 - k, 13, k); } x.fillStyle = "#FFFFFF"; x.font = "30px MontX"; x.textAlign = "center"; x.fillText("WIFI", w / 2, 146); });
const TEL = new THREE.Group(); persos.add(TEL); const TEL_MAPS = [ecranTel(0), ecranTel(1), ecranTel(2)], TEL_M = new THREE.MeshBasicMaterial({ map: TEL_MAPS[0] }); boite(TEL, M("#1A1A22"), 0.42, 0.74, 0.06, 0, 0, 0); plan(TEL, TEL_M, 0.37, 0.68, 0, 0, 0.035);
const MAMIE = bloc({ peau: "#EEC6A6", haut: "#E88AB0", bas: "#6A5A7A", chaussures: "#7A4A3A", sourcils: "#C8C8C8", taille: 0.92 });
{ const gris = M("#DADAE0"); boite(MAMIE.tete, gris, 0.95, 0.22, 0.9, 0, 0.94, 0); boite(MAMIE.tete, gris, 0.94, 0.6, 0.2, 0, 0.66, -0.38); cylindre(MAMIE.tete, gris, 0.22, 0.26, 0.28, 0, 1.16, -0.1, 10);
  const verre = new THREE.MeshBasicMaterial({ map: toile2d(32, 32, (x, w, h) => { x.strokeStyle = "#8A3A5A"; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); }), transparent: true });
  for (const s of [-1, 1]) plan(MAMIE.tete, verre, 0.33, 0.3, s * 0.15, 0.5, 0.43); boite(MAMIE.corps, M("#B04A7A"), 1.1, 0.25, 0.6, 0, 1.95, 0); }
const PRESENT = bloc({ peau: "#D8A07A", haut: "#20386A", bas: "#1A2A50", chaussures: "#1A1A1E", sourcils: "#1A1A1A" });
boite(PRESENT.tete, M("#1E1A1A"), 0.92, 0.26, 0.88, 0, 0.96, -0.02); boite(PRESENT.tete, M("#1E1A1A"), 0.5, 0.2, 0.3, 0.1, 1.08, 0.3); boite(PRESENT.corps, M("#FFFFFF"), 0.34, 0.8, 0.02, 0, 1.58, 0.275); boite(PRESENT.corps, M("#E0484A"), 0.14, 0.7, 0.03, 0, 1.56, 0.285);
const VOISINS = [
  { peau: "#C8946A", haut: "#E05A4A", bas: "#2A3A5A" }, { peau: "#E8B48A", haut: "#5CB46A", bas: "#5A4A3A" }, { peau: "#8A5A3A", haut: "#F2C14E", bas: "#2A4A7A" },
  { peau: "#F0C8A8", haut: "#4A9AD8", bas: "#3A3A4A" }, { peau: "#D8A07A", haut: "#F28A5A", bas: "#4A5A3A" }, { peau: "#E8B48A", haut: "#58C0B8", bas: "#6A4A5A", taille: 0.75 },
].map(o => bloc(o));
VOISINS.forEach((v, i) => { boite(v.tete, M(["#2A1E14", "#C89A4A", "#1A1A1A", "#8A4A2A", "#3A2A1E", "#E0C060"][i]), 0.92, 0.2, 0.88, 0, 0.94, 0); if (i % 2) boite(v.tete, M(["", "#C89A4A", "", "#8A4A2A", "", "#E0C060"][i]), 0.92, 0.7, 0.16, 0, 0.6, -0.42); });
const pancarte = (txt, fond, encre) => { const g = new THREE.Group(); boite(g, M("#A07A4A"), 0.08, 1.5, 0.08, 0, 0, 0); const mt = lam({ map: enseigne(txt, fond, encre, 512, 288, 84) }); plan(g, mt, 1.5, 0.84, 0, 1.0, 0.06); plan(g, mt, 1.5, 0.84, 0, 1.0, -0.06, Math.PI); g.visible = false; persos.add(g); return g; };
const PANC = [pancarte("LE\nPROJET !", "#FFFFFF", "#7A4AB8"), pancarte("POUR !", "#FFD23F", "#4A2E7A"), pancarte("QUEL\nPROJET ?", "#FFFFFF", "#E0484A"), pancarte("OUI !", "#6CF0A0", "#1E4A3A")];
const PANC_P = [pancarte("BERNADETTE", "#FFFFFF", "#3E6CB0"), pancarte("COT !", "#FFD23F", "#3E5CB0"), pancarte("12 ANS\nDE COT", "#FFFFFF", "#E0484A")];
PANC_P[0].children[1].material.map = enseigne("BERNA\nDETTE", "#FFFFFF", "#3E6CB0", 512, 288, 92);
const porter = (p, q) => { q.g.updateMatrixWorld(true); q.bras[1].getWorldPosition(_v); const f = q.g.rotation.y; p.visible = true; p.position.set(_v.x + Math.sin(f) * 0.1, _v.y + 1.35 * q.taille, _v.z + Math.cos(f) * 0.1); p.rotation.set(0, f, 0.05 * Math.sin(_v.x * 9 + p.id)); };

// ---- the megaphone, on a skateboard: twice as big as its owner
const MEGA = (() => {
  const g = new THREE.Group(); persos.add(g); const bl = M("#F8F8F8"), rg = M("#E0403A"), ds = lam({ color: "#E0403A", side: THREE.DoubleSide }), corps = new THREE.Group(); corps.position.y = 0.4; g.add(corps);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.1, 0.62, 20, 1, true), ds); cone.rotation.x = Math.PI / 2; cone.position.z = 0.32; corps.add(cone);
  const bord = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 24), bl); bord.position.z = 0.63; corps.add(bord); const coeur = cylindre(corps, M("#3A3A44"), 0.09, 0.09, 0.3, 0, 0, 0.3, 12); coeur.rotation.x = Math.PI / 2;
  const c = cylindre(corps, bl, 0.13, 0.13, 0.42, 0, 0, -0.18, 14); c.rotation.x = Math.PI / 2; boite(corps, M("#3A3A44"), 0.07, 0.24, 0.1, 0, -0.18, -0.16);
  const bouton = cylindre(corps, lam({ color: "#FFD23F", emissive: "#6A4A00" }), 0.085, 0.085, 0.07, 0, 0, -0.42, 14); bouton.rotation.x = Math.PI / 2;
  const et = new THREE.MeshBasicMaterial({ map: toile2d(384, 168, (x, w, h) => { x.fillStyle = "#FFD23F"; x.fillRect(0, 0, w, h); x.fillStyle = "#1E2A50"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "52px MontX"; x.fillText("1 PHRASE", w / 2, 54, w - 24); x.fillText("INCLUSE", w / 2, 116, w - 24); }) });
  boite(corps, M("#F2B830"), 0.02, 0.19, 0.42, 0.135, 0, -0.17); plan(corps, et, 0.4, 0.175, 0.147, 0, -0.17, Math.PI / 2); boite(corps, M("#F2B830"), 0.02, 0.19, 0.42, -0.135, 0, -0.17); plan(corps, et, 0.4, 0.175, -0.147, 0, -0.17, -Math.PI / 2);
  boite(g, M("#4AB0A0"), 0.3, 0.035, 1.5, 0, 0.1, -0.12); for (const z of [0.42, -0.66]) for (const s of [-1, 1]) { const r = cylindre(g, M("#FFFFFF"), 0.05, 0.05, 0.05, s * 0.13, 0.05, z, 10); r.rotation.z = Math.PI / 2; }
  const ondes = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 36), new THREE.MeshBasicMaterial({ color: "#FFF2A8", transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); corps.add(m); return m; });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), ombreMat); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.012, -0.1); g.add(o);
  return { g, corps, bouton, ondes };
})();
/** The megaphone at (x, y, z) facing ry; while `id` is heard it shakes and sends rings. Micron stands on its board. */
function mega(t, x, y, z, ry, id, mic = {}) {
  MEGA.g.visible = true; MEGA.g.position.set(x, y, z); MEGA.g.rotation.y = ry; const u = id && EP.SEG[id] ? t - S(id) : -1, son = u >= 0 && t < fe(id) + 0.1;
  MEGA.corps.position.set(son ? 0.012 * Math.sin(t * 90) : 0, 0.4 + (son ? 0.01 * Math.sin(t * 77) : 0), 0); MEGA.corps.rotation.x = son ? -0.05 - 0.02 * Math.sin(t * 40) : 0;
  MEGA.ondes.forEach((o, i) => { const k = ((u * 1.5 + i / 4) % 1); o.visible = son; o.position.z = 0.7 + k * 2.6; o.scale.setScalar(0.36 + k * 1.1); o.material.opacity = 0.75 * (1 - k) * Math.min(1, u * 5); });
  if (mic === null) return; const d = mic.recul ?? 0.66, f = [Math.sin(ry), Math.cos(ry)];
  jouer(MICRON, t, { x: x - f[0] * d, y: y + 0.118, z: z - f[1] * d, ry, tend: true, face: son ? "fier" : "normal", sansOmbre: true, ...mic });
}

// ---- props: the giant shoe, the ruler, the ballot box, the score board, the rolling bush, Micron's private cloud
const GODASSE = new THREE.Group(); persos.add(GODASSE); boite(GODASSE, M("#5A3A24"), 0.56, 0.06, 0.94, 0, 0.03, 0.06); boite(GODASSE, M("#7A4A2A"), 0.52, 0.2, 0.86, 0, 0.16, 0.06); boite(GODASSE, M("#5A6A8A"), 0.48, 2.6, 0.5, 0, 1.5, -0.08); for (let i = 0; i < 3; i++) boite(GODASSE, M("#F4F0E0"), 0.3, 0.02, 0.04, 0, 0.27, 0.16 + i * 0.1);
const REGLE = new THREE.Group(); persos.add(REGLE); plan(REGLE, lam({ side: THREE.DoubleSide, map: toile2d(96, 640, (x, w, h) => { x.fillStyle = "#FFE27A"; x.fillRect(0, 0, w, h); x.fillStyle = "#3A2A1E"; x.font = "36px MontX"; x.textAlign = "right"; x.textBaseline = "middle"; for (let i = 1; i < 20; i++) { x.fillRect(0, h - i * 32 - 2, i % 2 ? 18 : 34, 4); if (i % 4 === 0) x.fillText(String(i), 88, h - i * 32); } x.strokeStyle = "#D8A020"; x.lineWidth = 6; x.strokeRect(2, 2, w - 4, h - 4); }) }), 0.11, 0.632, 0, 0.316, 0);
const TABLE = new THREE.Group(); ville.add(TABLE); const TB = [0, 1.06, -6.5]; TABLE.position.set(TB[0], 0, TB[2]);
boite(TABLE, M("#F8F4EA"), 3.8, 0.1, 1.5, 0, 1.0, 0); boite(TABLE, M("#3E6CB0"), 3.7, 0.9, 0.04, 0, 0.52, 0.7); for (const s of [-1, 1]) boite(TABLE, M("#3E6CB0"), 0.04, 0.9, 1.4, s * 1.84, 0.52, 0);
const URNE = new THREE.Group(); TABLE.add(URNE); URNE.position.set(0.15, 1.05, 0.05);
boite(URNE, new THREE.MeshLambertMaterial({ color: "#BFE4F8", transparent: true, opacity: 0.38 }), 0.8, 0.8, 0.6, 0, 0.42, 0); boite(URNE, M("#2E4A8A"), 0.86, 0.08, 0.66, 0, 0.85, 0); boite(URNE, M("#10182E"), 0.4, 0.02, 0.08, 0, 0.895, 0); { const r = rng(6); for (let i = 0; i < 16; i++) { const e = boite(URNE, M(i % 3 ? "#FFFFFF" : "#F2E6CC"), 0.26, 0.02, 0.18, (r() - 0.5) * 0.45, 0.05 + i * 0.022, (r() - 0.5) * 0.3); e.rotation.set(r() * 0.5, r() * 3, r() * 0.4); } }
const tableau = (a, b) => toile2d(768, 448, (x, w, h) => { x.fillStyle = "#22402E"; x.fillRect(0, 0, w, h); x.strokeStyle = "#A07A4A"; x.lineWidth = 22; x.strokeRect(8, 8, w - 16, h - 16); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#FFFFFF"; x.font = "50px MontX"; x.fillText("MICRON", 200, 92, 300); x.fillText("BERNADETTE", 560, 92, 330); x.font = "190px MontX"; x.fillStyle = a > b ? "#FFD23F" : "#FFFFFF"; x.fillText(String(a), 200, 270); x.fillStyle = "#FFFFFF"; x.fillText(String(b), 560, 270); x.fillRect(380, 60, 6, 320); });
const SCORES = [tableau(50, 50), tableau(51, 50)], SCORE_M = new THREE.MeshBasicMaterial({ map: SCORES[0] });
const SCORE = new THREE.Group(); ville.add(SCORE); SCORE.position.set(0, 0, -9.2); plan(SCORE, SCORE_M, 4.8, 2.8, 0, 3.9, 0.06); boite(SCORE, M("#8A6A4A"), 4.9, 2.9, 0.08, 0, 3.9, 0); for (const s of [-1, 1]) boite(SCORE, M("#8A6A4A"), 0.16, 5, 0.16, s * 2.1, 2.5, -0.1);
const ENVELOPPE = new THREE.Group(); persos.add(ENVELOPPE); boite(ENVELOPPE, M("#FFFFFF"), 0.46, 0.3, 0.03, 0, 0, 0); boite(ENVELOPPE, M("#E0484A"), 0.08, 0.08, 0.04, 0, 0, 0.005);
const BUISSON = new THREE.Group(); persos.add(BUISSON); { const r = rng(31); for (let i = 0; i < 26; i++) { const b = boite(BUISSON, M(i % 2 ? "#C89A5A" : "#A87A3E"), 0.9, 0.05, 0.05, 0, 0, 0); b.rotation.set(r() * 6, r() * 6, r() * 6); } }
const NUAGE = new THREE.Group(); persos.add(NUAGE); for (const [x, y, w] of [[0, 0, 0.3], [-0.13, -0.02, 0.18], [0.14, -0.01, 0.2], [0.02, 0.06, 0.18]]) boite(NUAGE, lam({ color: "#8A96A6", emissive: "#2A3038" }), w, 0.11, 0.17, x, y, 0);
const GOUTTES = Array.from({ length: 16 }, (_, i) => boite(NUAGE, B("#9AD4FF"), 0.007, 0.035, 0.007, -0.17 + (i * 7 % 16) * 0.0225, 0, -0.07 + (i * 5 % 7) * 0.023));
const ETOILES = Array.from({ length: 5 }, () => { const m = boite(persos, B("#FFD23F"), 0.05, 0.05, 0.02, 0, 0, 0); return m; });
const PODIUM = new THREE.Group(); ville.add(PODIUM); PODIUM.position.set(0, 0, -10.6); boite(PODIUM, M("#FFFDF4"), 1.5, 1.3, 1.3, 0, 0.65, 0); boite(PODIUM, M("#E0484A"), 1.7, 0.1, 1.5, 0, 1.34, 0);

// ---------------------------------------------------------------- the TV studio (x = 400)
const TV = 400, STUDIO = new THREE.Group(); st.plateau.add(STUDIO); STUDIO.position.set(TV, 0, 0);
{ const g = STUDIO; plan(g, lam({ map: repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#1E2A6A"; x.fillRect(0, 0, w, h); x.fillStyle = "#26347E"; x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32); }), 10, 10) }), 40, 40, 0, 0, 0, 0, -Math.PI / 2);
  plan(g, B("#141C4A"), 40, 24, 0, 12, -5.2); for (let i = 0; i < 9; i++) boite(g, B(i % 2 ? "#3A56D8" : "#7A4AD8"), 0.22, 14, 0.1, -8.8 + i * 2.2, 7, -5.0);
  boite(g, M("#0A0E24"), 7.0, 3.3, 0.2, 0, 6.2, -4.7); plan(g, new THREE.MeshBasicMaterial({ map: toile2d(896, 416, (x, w, h) => { const q = x.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#2A3EC8"); q.addColorStop(1, "#C83A7A"); x.fillStyle = q; x.fillRect(0, 0, w, h); x.fillStyle = "#FFFFFF"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "88px MontX"; x.fillText("LE GRAND", w / 2, 128); x.font = "170px MontX"; x.fillStyle = "#FFD23F"; x.fillText("DÉBAT", w / 2, 274); }) }), 6.7, 3.1, 0, 6.2, -4.58);
  for (const [s, c, n] of [[-1, "#3E6CB0", "BERNADETTE"], [1, "#8A5AC8", "MICRON"]]) { boite(g, M(c), 1.7, 1.5, 0.9, s * 1.95, 0.75, 0); boite(g, M("#FFFFFF"), 1.9, 0.1, 1.1, s * 1.95, 1.55, 0); plan(g, new THREE.MeshBasicMaterial({ map: enseigne(n, "#FFFFFF", c, 512, 128, 70) }), 1.5, 0.375, s * 1.95, 1.05, 0.46); }
  for (let i = 0; i < 3; i++) boite(g, M(["#E8604E", "#4AB07A", "#F2C14E"][i]), 1.3, 0.13, 0.9, 1.95 + (i - 1) * 0.04, 1.665 + i * 0.13, -0.22); }
const PILE = 1.6 + 0.39;
const MICRO = new THREE.Group(); persos.add(MICRO); { const a = cylindre(MICRO, M("#8A90A0"), 0.1, 0.13, 0.9, 0, -0.1, 0, 12); void a; boite(MICRO, M("#3A3E4A"), 0.44, 0.44, 0.44, 0, 0.45, 0); boite(MICRO, M("#5A606E"), 0.48, 0.1, 0.48, 0, 0.45, 0); boite(MICRO, M("#E0484A"), 0.3, 0.14, 0.3, 0, -0.1, 0); }

// ---------------------------------------------------------------- where the heads are (the cameras frame them after the pose is set)
const _v = new THREE.Vector3();
function teteDe(q) { q.g.updateMatrixWorld(true); q.tete.getWorldPosition(_v); return [_v.x, _v.y + q.ht * q.g.scale.y, _v.z]; }
/** In front of a face, d metres away (o.dry: turned around it; o.dy: higher; near set for macro shots). */
const camTete = (q, d0, d1 = d0, o = {}) => u => { const h = teteDe(q), a = q.g.rotation.y + (o.dry || 0), d = lerp(d0, d1, doux(u)); return { pos: [h[0] + Math.sin(a) * d, h[1] + (o.dy ?? 0), h[2] + Math.cos(a) * d], cible: [h[0], h[1] + (o.cy ?? 0), h[2]], fov: o.fov || 40, near: d < 1.5 ? 0.03 : 0.1 }; };
const macro = (pos, cible, fov = 45, pos2, cible2, fov2) => u => ({ ...glisse({ pos, cible, fov }, { pos: pos2 || pos, cible: cible2 || cible, fov: fov2 || fov })(u), near: 0.03 });

// ---------------------------------------------------------------- timing helpers
const motsDe = id => EP.SEG[id].sentences.flatMap(s => s.words);
const parle = (id, t) => { if (t < S(id) || t > EP.SEG[id].next) return 0; for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return 1; return 0; };
const dans = (t, ...ids) => ids.some(id => t >= S(id) && t < E(id));
const DUREES = { projet: 2.35, cri1: 2.9, cri2: 2.3, cri3: 1.7 };   // the real length of the sounds without clear words
const fe = id => (DUREES[id] || (id.startsWith("pj") && DUREES.projet) ? S(id) + (DUREES[id] || DUREES.projet) : motsDe(id).at(-1).e);
const sonne = (id, t) => t >= S(id) && t < fe(id);
const nieme = (id, w, n) => { const l = motsDe(id).filter(x => x.w.toLowerCase().startsWith(w)); return (l[n] || l.at(-1)).s; };
const T_ = {};
function moments() {
  if (T_.ok) return T_;
  T_.regle = mot("n1", "Il", 1.5) - 0.06; T_.mairie = mot("n1", "Et", 3.6) - 0.1;
  T_.votez = mot("mi1", "Votez", 0.7) - 0.08; T_.enbas = mot("mi1", "Non", 1.9) - 0.1; T_.suis = mot("mi1", "Je", 3.1) - 0.06;
  T_.pied = S("cri1") - 0.02;                         // the shoe lands
  T_.bern = mot("n2", "Bernadette", 1.8) - 0.1; T_.maire = mot("n2", "Maire", 2.8) - 0.08; T_.promis = mot("n2", "Elle", 4.5) - 0.08; T_.menti = mot("n2", "Donc", 6) - 0.08;
  T_.trouve = nieme("n3", "mégaphone", 0) - 0.3; T_.seule = nieme("n3", "mégaphone", 1) - 0.45;
  T_.retourne = S("pj1") + 1.25;                      // the whole village turns round
  T_.micro = S("cri2") - 0.02;                        // the microphone lands on the presenter's foot
  T_.reste = mot("n5", "Il", 2.4) - 0.1;
  T_.clic = fe("m1") + 0.75; T_.clic2 = T_.clic + 0.75;   // he presses: nothing. Again: nothing.
  T_.haut = mot("mi2", "De", 3.2) - 0.1;
  T_.vote = fe("m2") - 0.35;                          // the envelope falls in
  T_.decision = mot("n6", "Sa", 1.6) - 0.1;
  T_.assise = S("cri3") - 0.02;                       // the hen sits down
  T_.noir = S("cri3") + 1.35;
  T_.ok = true; return T_;
}
const ambiance = t => (t >= S("p1") - 0.02 && t < S("n5") - 0.02 ? "studio" : t < S("n5") ? "jour" : t < moments().clic - 0.2 ? "duel" : t < moments().vote ? "gris" : t < moments().decision ? "jour" : "soir");

// ---------------------------------------------------------------- the 3D frame at time t
const M0 = [0, 6], BL = [-12.3, 1.5], TP = [8.6, 7.2], GP = [-5.5, 8.4];
function foule(t, liste, f) { liste.forEach(([x, z, o], i) => jouer(VOISINS[i], t, { x, z, phase: i * 1.7, ...f(i, x, z), ...o })); }
const vers = (x, z, a, b) => Math.atan2(a - x, b - z);
function scene3d(t) {
  const m = moments(); lumiere(ambiance(t));
  [MICRON, BOULANGER, TOM, MAMIE, PRESENT, ...VOISINS].forEach(q => (q.g.visible = false));
  PANNEAU.m.visible = t >= m.regle;
  [POULE.g, MEGA.g, GODASSE, REGLE, TEL, ENVELOPPE, BUISSON, NUAGE, MICRO, PODIUM, TABLE, SCORE, ...PANC, ...PANC_P, ...ETOILES].forEach(o => (o.visible = false));
  ECHARPE.visible = false; TOQUE.position.set(0, 0.86, 0); TOQUE.rotation.set(0, 0, 0); BONNET.position.set(0, 0.84, 0); BONNET.rotation.set(0, 0, 0);
  AFFICHES.forEach(a => (a.g.visible = a.q === "poule" ? true : t >= S("b2") - 0.1));
  MER.material.map.offset.set(t * 0.004, t * 0.006);

  // ---- 1. nobody sees Micron
  if (t < S("n2")) {
    const mic = { x: M0[0], z: M0[1] };
    if (t < m.regle) jouer(MICRON, t, { ...mic, hanches: true, face: "fier" });
    else if (t < m.mairie) { jouer(MICRON, t, { ...mic, hanches: true, face: "normal", teteY: 0.5 * Math.sin(t * 2.4) }); REGLE.visible = true; REGLE.position.set(0.16, 0, 5.94); REGLE.rotation.y = 0.1; REGLE.scale.setScalar(0.82); }
    else if (t < S("mi1")) jouer(MICRON, t, { ...mic, ry: Math.PI, hanches: true, teteX: -0.35 });
    else if (t < m.pied) { const s = Math.abs(Math.sin((t - m.enbas) * 8)); jouer(MICRON, t, { ...mic, salut: t < m.enbas, brasLeves: t >= m.enbas, saut: t >= m.enbas ? 0.9 * s : 0, bouche: parle("mi1", t) ? (t >= m.enbas ? 2 : 1) : 0, face: t > fe("mi1") ? "peur" : t >= m.enbas ? "surpris" : "content", teteX: t > fe("mi1") ? -0.5 : 0 }); }
    else if (t < S("b1")) jouer(MICRON, t, { ...mic, z: M0[1] + 0.02, rx: Math.PI / 2 - 0.12, y: 0.03, ry: 0, affole: true, face: "douleur", bouche: 2, teteX: -1.35, sansOmbre: true });
    // the legs of the village going by
    if (t < S("cri1") && !entre(t, m.mairie, S("mi1") - 0.05)) {
      const v = t - m.regle; jouer(VOISINS[0], t, { x: -4.6 + v * 2.1, z: 4.4, ry: Math.PI / 2, course: 0.75, cadence: 7 }); jouer(VOISINS[3], t, { x: 5.2 - v * 1.7, z: 3.2, ry: -Math.PI / 2, course: 0.75, cadence: 6.5, phase: 1 });
      const ch = entre(t, m.votez, m.enbas), voir = entre(t, m.votez, S("cri1"));
      if (voir) { jouer(BOULANGER, t, { x: 0, z: 3.2, face: ch ? "mefiant" : "surpris", teteY: ch ? 0.75 * Math.sin((t - m.votez) * 5.5) : 0, teteX: t >= m.suis ? 0.5 : 0 }); jouer(VOISINS[2], t, { x: -1.5, z: 2.4, face: "mefiant", teteY: -0.7 * Math.sin((t - m.votez) * 5.0) }); jouer(VOISINS[4], t, { x: 1.55, z: 2.3, face: "surpris", teteY: 0.6 * Math.sin((t - m.votez) * 6) }); VOISINS[0].g.visible = VOISINS[3].g.visible = false; }
    }
    if (entre(t, fe("mi1") - 0.1, S("b1"))) { const k = clamp((t - fe("mi1")) / (m.pied - fe("mi1"))), a = t - m.pied; if (t < S("cri1")) BOULANGER.g.visible = VOISINS[2].g.visible = VOISINS[4].g.visible = false; GODASSE.visible = true; GODASSE.position.set(0, a < 0 ? lerp(2.2, 0.09, k * k) : 0.09 + 0.012 * Math.sin(a * 30) * Math.exp(-a * 3), 5.72); }
    if (entre(t, S("b1"), S("n2"))) {
      const k = doux(clamp((t - S("b1")) / 0.3));
      jouer(BOULANGER, t, { x: 0, z: 4.4, pied: k, face: t < mot("b1", "j'ai", 0.6) ? "surpris" : "mefiant", bouche: parle("b1", t), teteX: 0.35, ecarte: true });
      jouer(MICRON, t, { x: 0.26, y: lerp(0.2, 0.84, k), z: 4.4 + 1.02 * k + 0.09, face: "peur", ecarte: true, plat: 0.25, ech: 1.35, sansOmbre: true, teteZ: 0.12 * Math.sin(t * 5) });
    }
  }
  // ---- 2. Bernadette
  if (entre(t, S("n2"), S("n3"))) {
    PODIUM.visible = true; const ec = clamp((t - m.promis) / 3);
    animerPoule(t, { x: 0, y: 1.39, z: -10.5, ech: 1.35, mode: sonne("h1", t) ? "drame" : t < m.bern ? "normal" : t < m.maire ? "drame" : "normal", parle: parle("h1", t), teteY: t < m.bern ? 0.5 * Math.sin(t * 1.8) : t < m.promis ? 0.25 : 0, teteZ: t >= m.promis ? 0.12 * ec : 0, ailes: false });
    if (t < m.bern) foule(t, [[-2.2, -6.2], [1.9, -6.6], [-0.6, -5.0], [2.9, -4.6], [-3.4, -4.4], [0.9, -4.2]], (i, x, z) => ({ ry: Math.PI + vers(x, z, 0, -10.5) * 0 + 0.1 * Math.sin(i), tient: i < 3, brasLeves: i >= 3, saut: 0.14 * Math.abs(Math.sin(t * 7 + i)), face: "etoiles" }));
    if (t < m.bern) PANC_P.forEach((p, i) => porter(p, VOISINS[i]));
  }
  // ---- 3. the megaphone
  if (entre(t, S("n3"), S("b2"))) {
    const pj = t >= S("pj1") - 0.1;
    if (!pj) { const k = clamp((t - S("n3")) / 1.2), vu = t >= m.trouve - 0.1; mega(t, GP[0], 0, GP[1], 0.5, null, null);
      jouer(MICRON, t, { x: GP[0] + 1.25 - 0.45 * doux(k), z: GP[1] + 0.95 - 0.25 * doux(k), ry: -2.2, course: k < 1 ? 0.6 : 0, face: vu ? "etoiles" : "triste", teteX: vu ? -0.15 : 0.4, bouche: 0, ecarte: entre(t, m.trouve, m.trouve + 0.8) }); }
    else { const s = sonne("pj1", t); mega(t, GP[0], 0, GP[1], 2.2, "pj1", { face: t < S("pj1") + 0.9 ? "surpris" : "fier", bouche: t < S("pj1") + 0.9 ? 2 : 0, saut: t < S("pj1") + 0.15 ? 0.6 : 0, teteZ: s ? 0.04 * Math.sin(t * 60) : 0 }); }
    foule(t, [[-1.4, 3.0], [1.4, 2.0], [-0.4, 0.2], [3.0, 3.6], [0.9, 4.4], [2.6, 0.2]], (i, x, z) => { const k = doux(clamp((t - m.retourne - 0.02 - i * 0.05) / 0.2)), b = vers(x, z, GP[0], GP[1]); return { ry: lerp(b + Math.PI, b, k), face: k > 0.5 ? (t > m.retourne + 1.2 ? "etoiles" : "surpris") : "normal", saut: 0.5 * Math.sin(k * Math.PI) }; });
  }
  // ---- 4. the campaign: the price of bread, the wifi, the parade
  if (entre(t, S("b2"), S("t1"))) {
    const u = t - S("pj2"), souffle = clamp(u / 0.35) * (t < S("b3") ? 1 : 0), s = sonne("pj2", t), ok = t >= S("b3") - 0.1;
    jouer(BOULANGER, t, { x: BL[0], z: BL[1], ry: Math.PI / 2, croises: u < 0, ecarte: u >= 0 && !ok, brasLeves: ok, bouche: parle("b2", t) || (t >= mot("b3", "il", 0.7) ? parle("b3", t) : ok ? 2 : 0), face: ok ? "etoiles" : u > 0 ? "surpris" : "mefiant", penche: -0.16 * souffle + (s ? 0.02 * Math.sin(t * 50) : 0), teteX: u < 0 ? 0.45 : 0.1 });
    if (u > 0) { const k = Math.min(1, u / 1.1); TOQUE.position.set(0.25 * k, 0.86 + 2.6 * Math.sin(k * 2.2), -3.4 * k); TOQUE.rotation.set(-5 * k, 0, 2 * k); if (k >= 1) TOQUE.position.y = -9; }
    mega(t, BL[0] + 2.1, 0, BL[1], -Math.PI / 2, "pj2", { face: s ? "fier" : ok ? "content" : "normal" });
  }
  if (entre(t, S("t1"), S("n4"))) {
    const u = t - S("pj3"), s = sonne("pj3", t), ok = t >= S("t2") - 0.05, b = ok ? (t < mot("t2", "deux", 0.5) ? 1 : 2) : 0;
    jouer(TOM, t, { x: TP[0], z: TP[1], ry: Math.PI, bouche: parle("t1", t) || (ok ? 2 : 0), face: ok ? "etoiles" : u > 0 ? "surpris" : t < mot("t1", "Vous", 1) - 0.05 ? "normal" : "triste", tient: true, penche: u > 0 && !ok ? -0.18 : 0, saut: ok ? 0.35 * Math.abs(Math.sin((t - S("t2")) * 8)) : 0, teteX: u < 0 ? 0.25 : 0 });
    if (u > 0) { const k = Math.min(1, u / 1.0); BONNET.position.set(-0.3 * k, 0.84 + 2.4 * Math.sin(k * 2.3), -3.0 * k); BONNET.rotation.set(-4 * k, 0, 1.5 * k); if (k >= 1) BONNET.position.y = -9; }
    TEL.visible = true; TEL_M.map = TEL_MAPS[b]; TOM.g.updateMatrixWorld(true); TOM.bras[1].children[1].getWorldPosition(_v); TEL.position.set(_v.x, _v.y + 0.3, _v.z - 0.24); TEL.rotation.set(0, Math.PI, 0.08 * Math.sin(t * 3));
    mega(t, TP[0], 0, TP[1] - 2.2, 0, "pj3", { face: s ? "fier" : ok ? "content" : "normal" });
  }
  if (entre(t, S("n4"), S("p1"))) {
    const z = -3.0 + (t - S("n4")) * 1.5; mega(t, 0, 0, z, 0, null, { face: "content", salut: true, tend: false });
    foule(t, [[-1.5, -2.2], [1.5, -2.0], [-2.5, -4.0], [0.3, -3.6], [2.4, -4.2], [-0.9, -2.9]], (i) => ({ ry: 0, course: 0.7, cadence: 8, face: i % 2 ? "content" : "etoiles", tient: i < 4, brasLeves: i >= 4, bouche: 1 })); VOISINS.forEach(v => (v.g.position.z += z));
    jouer(BOULANGER, t, { x: -3.2, z: z - 2.4, course: 0.7, cadence: 8, phase: 2, brasLeves: true, face: "etoiles", bouche: 1 }); jouer(TOM, t, { x: 3.1, z: z - 2.6, course: 0.7, cadence: 8, phase: 4, brasLeves: true, face: "content", bouche: 1 });
    PANC.forEach((p, i) => porter(p, VOISINS[i]));
  }
  // ---- 5. the debate
  if (entre(t, S("p1"), S("n5"))) {
    const mal = t >= m.micro && t < S("p3"), a = t - m.micro;
    animerPoule(t, { x: TV - 1.95, y: 1.6, z: 0.05, ry: dans(t, "h2") ? 0.1 : 0.45, mode: dans(t, "h2") ? "drame" : sonne("cri2", t) ? "content" : "normal", parle: parle("h2", t), penche: dans(t, "h2") ? 0.08 : 0, teteX: dans(t, "h2") ? -0.12 : 0 });
    mega(t, TV + 1.72, PILE - 0.1, 0.02, -0.85, "pj4", { face: sonne("pj4", t) ? "fier" : t < S("p2") ? "peur" : mal ? "surpris" : "normal", teteY: t < S("p2") ? -0.5 : t < S("pj4") ? 0.5 : 0 });
    jouer(PRESENT, t, { x: TV, z: 1.5, bouche: mal ? 2 : parle("p1", t) || parle("p2", t) || parle("p3", t), face: mal ? "douleur" : t >= S("p3") ? "etoiles" : sonne("pj4", t) ? "surpris" : dans(t, "h2") ? "emu" : "normal", ry: mal ? 0.12 * Math.sin(a * 9) : dans(t, "p1", "h2") ? -0.45 : t < S("cri2") ? 0.5 : 0, pied: mal ? 0.5 * clamp(a / 0.12) : 0, saut: mal ? 0.3 * Math.abs(Math.sin(a * 9)) : 0, affole: mal, teteX: mal ? -0.25 : 0, ecarte: t >= S("p3"), tend: false });
    const tb = S("pj4") + 1.0; MICRO.visible = true; if (t < tb) MICRO.position.set(TV + 0.5, 12, 2.0); else if (t < m.micro) { const k = (t - tb) / (m.micro - tb); MICRO.position.set(TV + 0.5 - 0.24 * k, lerp(5.0, 0.55, k * k), 2.0); MICRO.rotation.z = 0.5 * k; } else { const k = Math.min(1, a / 0.6); MICRO.position.set(TV + 0.26 + 1.0 * k, 0.28 + 0.9 * Math.sin(k * Math.PI), 2.0 + 0.8 * k); MICRO.rotation.z = 0.5 + 1.1 * k; } if (t < tb) MICRO.rotation.z = 0.06 * Math.sin(t * 2);
  }
  // ---- 6, 7. the vote, the question, the truth
  if (entre(t, S("n5"), m.decision)) {
    TABLE.visible = SCORE.visible = true; const elu = t >= m.vote + 0.45; SCORE_M.map = SCORES[elu ? 1 : 0];
    const noue = t >= S("mi2") - 0.2 && t < m.vote, sec = entre(t, fe("m1"), S("mi2"));
    const my = TB[1], mz = TB[2] + 0.45;
    animerPoule(t, { x: 1.35, y: my, z: TB[2] + 0.1, ry: elu ? 0 : t < m.reste ? 0 : -0.5, mode: elu ? "content" : noue ? "emu" : "normal", ailes: elu, teteY: sec ? -0.4 : 0 });
    const clic = entre(t, m.clic, m.clic + 0.18) || entre(t, m.clic2, m.clic2 + 0.18);
    if (noue || elu || t < fe("m1") + 0.3) { MEGA.g.visible = true; mega(t, -1.35, my, TB[2] - 0.1, 0.35, null, null);
      const saute = elu ? 0.9 * Math.abs(Math.sin((t - m.vote) * 6)) : 0, porte = t >= S("n6") - 0.05;
      if (!porte) jouer(MICRON, t, { x: -0.72, y: my, z: mz, ry: 0.15, face: elu ? "etoiles" : t >= S("m2") ? "emu" : noue ? "triste" : t >= S("m1") ? "peur" : t >= m.reste ? "mefiant" : "normal", bouche: elu ? 2 : parle("mi2", t), teteX: noue ? (t >= m.haut && t < S("m2") ? -0.3 : 0.22) : t >= S("m1") ? -0.4 : 0, brasLeves: elu, coeur: noue, saut: saute });
      if (!elu && noue && t < S("m2") + 1.0) { const k = doux(clamp((t - S("mi2") + 0.2) / 0.4)) * (1 - doux(clamp((t - S("m2") - 0.4) / 0.5))); NUAGE.visible = k > 0.02; NUAGE.scale.setScalar(Math.max(0.02, k)); NUAGE.position.set(-0.72 + 0.01 * Math.sin(t * 2), my + 0.52, mz); GOUTTES.forEach((g, i) => (g.position.y = -0.08 - ((t * 0.9 + i * 0.137) % 0.38))); } }
    else mega(t, -1.35, my, TB[2] - 0.1, 0.35, null, { face: t < m.clic ? "surpris" : t < m.clic2 + 0.4 ? "surpris" : "peur", teteY: t >= m.clic2 + 0.3 ? 0.7 : 0, saut: clic ? 0.5 : 0, recul: clic ? 0.6 : 0.66 });
    if (clic) MEGA.bouton.position.z = -0.4; else MEGA.bouton.position.z = -0.42;
    const arr = clamp((t - m.reste) / 1.0), pen = t >= S("n6") - 0.05 ? 0 : dans(t, "m1") || sec ? 0.28 : t >= S("m2") ? 0.34 : 0;
    const fete = t >= S("n6") - 0.05;
    jouer(MAMIE, t, { cache: t < m.reste - 0.02, x: lerp(0.9, -0.15, doux(arr)), z: lerp(-0.6, TB[2] + 2.0, doux(arr)), ry: fete ? 0 : Math.PI + (t >= S("m1") ? 0.3 : 0), course: arr < 1 && t >= m.reste ? 0.5 : 0, cadence: 6, penche: pen, teteX: pen ? 0.15 : 0, face: elu ? "content" : t >= S("m2") ? "emu" : sec ? "mefiant" : t < S("m1") ? "mefiant" : "normal", bouche: parle("m1", t) || parle("m2", t), tient: fete, montre: t < m.vote + 0.3, brasLeves: elu && !fete });
    if (fete) { MAMIE.g.updateMatrixWorld(true); MAMIE.bras[1].children[1].getWorldPosition(_v); jouer(MICRON, t, { x: _v.x, y: _v.y + 0.16, z: _v.z, ech: 1.5, brasLeves: true, face: "etoiles", bouche: 2, saut: 1.2 * Math.abs(Math.sin(t * 7)), sansOmbre: true }); }
    ENVELOPPE.visible = t >= m.reste && t < m.vote + 0.35; if (t < m.vote - 0.25) { MAMIE.g.updateMatrixWorld(true); MAMIE.bras[1].children[1].getWorldPosition(_v); ENVELOPPE.position.set(_v.x, _v.y + 0.16, _v.z - 0.12); ENVELOPPE.rotation.set(0, 0.1, 0.1); } else { const k = clamp((t - m.vote + 0.25) / 0.6); ENVELOPPE.position.set(0.15, lerp(2.9, 1.75, k * k), TB[2] + 0.05); ENVELOPPE.rotation.set(0, 0.1 * (1 - k), 0); }
    foule(t, [[-3.2, -4.4], [3.0, -4.2], [-4.7, -5.5], [4.0, -6.8], [-4.4, -8.2], [3.2, -8.3]], (i, x, z) => ({ ry: vers(x, z, 0, TB[2] + 0.5), face: elu ? (i % 2 ? "etoiles" : "content") : noue ? "emu" : sec ? "normal" : t >= S("m1") ? "surpris" : "mefiant", brasLeves: elu, bouche: elu ? 2 : 0, saut: elu ? 0.5 * Math.abs(Math.sin(t * 7 + i)) : 0 }));
    jouer(BOULANGER, t, { x: -2.0, z: -3.2, ry: vers(-2.0, -3.2, 0, TB[2]), face: elu ? "etoiles" : noue ? "emu" : "mefiant", brasLeves: elu, saut: elu ? 0.4 * Math.abs(Math.sin(t * 7)) : 0, bouche: elu ? 2 : 0 });
    jouer(TOM, t, { x: 2.1, z: -3.0, ry: vers(2.1, -3, 0, TB[2]), face: elu ? "etoiles" : noue ? "emu" : "normal", brasLeves: elu, saut: elu ? 0.4 * Math.abs(Math.sin(t * 8)) : 0, bouche: elu ? 2 : 0 });
    if (t < m.vote) { const k = t < S("m1") ? (t - S("n5")) / (S("m1") - S("n5")) : (t - fe("m1") - 0.2) / 2.4; BUISSON.visible = k > 0 && k < 1; BUISSON.position.set(lerp(-6, 6.5, k), 0.45 + 0.35 * Math.abs(Math.sin(t * 5)), t < S("m1") ? -2.6 : -2.2); BUISSON.rotation.z = -t * 5; }
  }
  // ---- 8. the chair, the sea
  if (t >= m.decision) {
    ECHARPE.visible = true; const arr = clamp((t - m.decision) / 1.7), a = t - m.assise, pose = t < m.assise - 0.45 ? 0 : clamp((t - m.assise + 0.45) / 0.45);
    const hx = lerp(0.34, -0.3, doux(pose)), hy = ASSISE + 0.55 * Math.sin(pose * Math.PI) + (pose >= 1 ? 0.1 : 0);
    const finale = t >= m.assise;
    animerPoule(t, { x: CH[0] + lerp(2.6, hx, doux(arr)), y: arr < 1 ? lerp(CH[1], ASSISE, clamp((arr - 0.7) / 0.3)) + 0.3 * Math.sin(clamp((arr - 0.6) / 0.4) * Math.PI) : hy, z: CH[2] + 0.12, ry: arr < 1 ? -1.1 * (1 - arr) : 0, marche: arr < 1 ? 1 : 0, assise: arr >= 1 && (pose === 0 || pose >= 1), ailes: pose > 0 && pose < 1, mode: finale ? "ferme" : dans(t, "h3") ? "ferme" : dans(t, "mi3") ? "emu" : "normal", parle: parle("h3", t), teteY: t >= S("h3") - 0.3 && t < fe("h3") + 0.12 ? -0.5 : 0, teteX: t >= S("h3") - 0.3 && t < fe("h3") + 0.12 ? 0.12 : 0 });
    if (!finale) jouer(MICRON, t, { x: CH[0] - 0.3, y: ASSISE - 0.05, z: CH[2] + 0.34, assis: true, face: dans(t, "mi3") ? "emu" : "content", bouche: parle("mi3", t), teteY: dans(t, "h3") ? 0.35 : dans(t, "mi3") && t > mot("mi3", "hein", 0.6) ? 0.6 : 0, teteZ: dans(t, "h3") ? 0.1 : 0, sansOmbre: true });
    else jouer(MICRON, t, { x: CH[0] - 0.3, y: ASSISE + 0.06, z: CH[2] + 0.36, rx: Math.PI / 2 - 0.12, teteX: -1.35, affole: true, face: "douleur", bouche: 2, sansOmbre: true });
    void a;
  }
  // stars around whoever is hurt
  const mal = [["cri1", MICRON, 0.17], ["cri2", PRESENT, 0.85], ["cri3", MICRON, 0.2]].find(([id]) => sonne(id, t));
  if (mal && t < S(mal[0]) + (mal[0] === "cri3" ? 9 : 9)) { const h = teteDe(mal[1]); ETOILES.forEach((e, i) => { const q = t * 5 + i * TAU / 5, k = mal[2]; e.visible = true; e.position.set(h[0] + Math.cos(q) * k, h[1] + k * 0.95 + 0.03 * Math.sin(q * 2), h[2] + Math.sin(q) * k * 0.5); e.scale.setScalar(k / 0.17 * 0.75); e.rotation.z = Math.PI / 4 + t * 3; }); }
}

// ---------------------------------------------------------------- camera (shots joined by a very short dissolve)
const tampon = Object.assign(document.createElement("canvas"), { width: W, height: H });
const glisse = (a, b = a) => u => { const k = doux(u); return { fov: lerp(a.fov ?? 50, b.fov ?? a.fov ?? 50, k), pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), cible: a.cible.map((v, i) => lerp(v, b.cible[i], k)), near: a.near }; };
const P = (t0, cam) => ({ t0, cam });
function secousse(t) { const m = moments(); let k = 0; for (const [a, f] of [[m.pied, 1], [m.micro, 1], [m.assise, 0.8]]) if (t >= a && t < a + 0.45) k = Math.max(k, f * (1 - (t - a) / 0.45)); for (const id of ["pj1", "pj2", "pj3", "pj4"]) if (sonne(id, t)) k = Math.max(k, 0.28); return k; }
function prise(t, p, fin) {
  scene3d(t); const c = p.cam(clamp((t - p.t0) / Math.max(0.01, fin - p.t0)), t), k = secousse(t), d = Math.hypot(...c.pos.map((v, i) => v - c.cible[i])) * 0.012 * k;
  st.camera.near = c.near || 0.1; const pos = [c.pos[0] + d * Math.sin(t * 61), c.pos[1] + d * Math.sin(t * 47), c.pos[2]], cible = [c.cible[0] + d * Math.sin(t * 53), c.cible[1] + d * Math.cos(t * 67), c.cible[2]];
  st.tourner(ctx, 0, 0, W, H, { fov: c.fov ?? 50, pos, cible, filtre: FILTRE });
}
const FONDU = 0.1;
function filmer(t, liste, fin) {
  let i = 0; while (i + 1 < liste.length && t >= liste[i + 1].t0) i++;
  const bout = j => (j + 1 < liste.length ? liste[j + 1].t0 : fin);
  prise(t, liste[i], bout(i)); void FONDU;
  let g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, "rgba(10,14,30,.55)"); g.addColorStop(1, "rgba(10,14,30,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
  g = ctx.createLinearGradient(0, 1250, 0, H); g.addColorStop(0, "rgba(10,14,30,0)"); g.addColorStop(1, "rgba(10,14,30,.6)"); ctx.fillStyle = g; ctx.fillRect(0, 1250, W, H - 1250);
}
function plans() {
  const m = moments(), [gx, gz] = GP, H0 = ASSISE;
  return [
    // 1
    P(-1, camTete(MICRON, 0.95, 0.72, { dy: -0.1, cy: -0.02, fov: 38 })),
    P(m.regle, macro([0.75, 0.42, 7.7], [0.02, 0.42, 5.9], 46, [0.5, 0.3, 7.05], [0.05, 0.2, 5.9], 46)),
    P(m.mairie, macro([0.3, 0.16, 7.2], [0, 1.15, 2.0], 56, [0.24, 0.12, 7.1], [0, 1.6, 2.0], 60)),
    P(S("mi1") - 0.05, camTete(MICRON, 0.85, 0.8, { dy: 0.02, cy: -0.05, dry: 0.25, fov: 40 })),
    P(m.votez, glisse({ pos: [0.2, 2.3, 8.4], cible: [0, 2.15, 2.6], fov: 42 }, { pos: [0.1, 2.3, 8.0], cible: [0, 2.15, 2.6], fov: 42 })),
    P(m.enbas, glisse({ pos: [0.25, 3.4, 6.9], cible: [0, 0, 5.95], fov: 38 }, { pos: [0.18, 2.5, 6.7], cible: [0, 0, 5.97], fov: 34 })),
    P(m.suis, macro([0.18, 0.22, 7.0], [0, 0.2, 5.95], 44, [0.16, 0.2, 6.95], [0, 0.2, 5.95], 44)),
    P(fe("mi1") + 0.02, macro([0.3, 0.16, 7.15], [0, 0.42, 5.9], 50)),
    P(m.pied + 0.55, macro([0.12, 0.2, 7.0], [0.0, 0.16, 6.15], 44, [0.06, 0.2, 6.72], [0.0, 0.16, 6.2], 42)),
    P(S("b1") - 0.02, glisse({ pos: [0.9, 1.5, 10.2], cible: [0.12, 2.0, 4.6], fov: 42 }, { pos: [0.75, 1.3, 9.5], cible: [0.16, 2.0, 4.8], fov: 42 })),
    // 2
    P(S("n2") - 0.05, glisse({ pos: [0.9, 4.2, 1.4], cible: [0, 2.7, -10], fov: 46 }, { pos: [0.4, 3.9, -0.8], cible: [0, 2.7, -10], fov: 42 })),
    P(m.bern, camTete(POULE, 2.7, 2.3, { dy: -0.55, cy: 0.0, dry: 0.35, fov: 40 })),
    P(m.maire, glisse({ pos: [2.3, 2.0, -5.6], cible: [0, 2.55, -10.5], fov: 40 }, { pos: [-1.5, 2.0, -5.6], cible: [0, 2.55, -10.5], fov: 38 })),
    P(m.promis, camTete(POULE, 3.0, 1.7, { dy: 0.0, cy: 0.12, fov: 38 })),
    P(S("h1") - 0.03, camTete(POULE, 1.85, 1.7, { dy: 0.0, cy: 0.1, fov: 42 })),
    // 3
    P(S("n3") - 0.05, macro([gx + 1.9, 0.5, gz + 2.3], [gx + 0.7, 0.28, gz + 0.5], 44, [gx + 1.75, 0.42, gz + 1.95], [gx + 0.5, 0.3, gz + 0.35], 44)),
    P(m.seule, macro([gx + 1.05, 0.5, gz - 0.95], [gx + 0.02, 0.4, gz - 0.1], 42, [gx + 0.78, 0.47, gz - 0.7], [gx - 0.02, 0.4, gz - 0.14], 40)),
    P(S("pj1") - 0.06, macro([gx + 0.7, 0.56, gz + 1.85], [gx - 0.3, 0.4, gz + 0.22], 48, [gx + 0.5, 0.5, gz + 1.7], [gx - 0.36, 0.38, gz + 0.25], 46)),
    P(m.retourne - 0.12, glisse({ pos: [gx - 0.9, 1.7, gz + 1.5], cible: [0.6, 1.5, 2.4], fov: 52 }, { pos: [gx + 0.2, 1.5, gz + 0.2], cible: [0.8, 1.7, 2.4], fov: 50 })),
    // 4
    P(S("b2") - 0.05, macro([BL[0] + 4.3, 0.62, BL[1] + 0.75], [BL[0] + 0.3, 1.55, BL[1]], 50, [BL[0] + 4.0, 0.6, BL[1] + 0.6], [BL[0] + 0.3, 1.6, BL[1]], 50)),
    P(S("pj2") + 0.02, glisse({ pos: [BL[0] + 2.0, 1.2, BL[1] + 6.8], cible: [BL[0] + 1.2, 1.7, BL[1]], fov: 54 }, { pos: [BL[0] + 2.2, 1.15, BL[1] + 6.4], cible: [BL[0] + 1.2, 1.7, BL[1]], fov: 54 })),
    P(S("b3") - 0.05, camTete(BOULANGER, 3.3, 2.9, { dy: -0.3, dry: 0.15, fov: 42 })),
    P(S("t1") - 0.05, macro([TP[0] - 0.7, 0.6, TP[1] - 4.2], [TP[0], 1.5, TP[1] - 0.3], 50, [TP[0] - 0.55, 0.62, TP[1] - 3.9], [TP[0], 1.55, TP[1] - 0.3], 50)),
    P(S("pj3") + 0.02, glisse({ pos: [TP[0] - 6.8, 1.25, TP[1] - 1.9], cible: [TP[0], 1.7, TP[1] - 1.2], fov: 54 }, { pos: [TP[0] - 6.4, 1.2, TP[1] - 2.1], cible: [TP[0], 1.7, TP[1] - 1.2], fov: 54 })),
    P(S("t2") - 0.05, glisse({ pos: [TP[0] - 0.9, 2.2, TP[1] - 4.4], cible: [TP[0] - 0.3, 2.6, TP[1]], fov: 42 }, { pos: [TP[0] - 0.85, 2.2, TP[1] - 3.8], cible: [TP[0] - 0.33, 2.6, TP[1]], fov: 42 })),
    P(S("n4") - 0.05, (u, t) => { const z = -3.0 + (t - S("n4")) * 1.5; return { pos: [1.55, 0.85, z + 1.35], cible: [-0.05, 0.8, z - 0.95], fov: 62, near: 0.05 }; }),
    P(mot("n4", "Mais", 2) - 0.08, (u, t) => { const z = -3.0 + (t - S("n4")) * 1.5; return { pos: [lerp(3.2, 2.0, u), 3.6, z + 5.4], cible: [0, 1.3, z - 1.6], fov: 50 }; }),
    // 5
    P(S("p1") - 0.02, glisse({ pos: [TV + 0.6, 3.1, 15.6], cible: [TV, 3.6, 0], fov: 42 }, { pos: [TV + 0.2, 2.9, 14.2], cible: [TV, 3.4, 0], fov: 42 })),
    P(S("h2") - 0.05, camTete(POULE, 1.9, 1.4, { dy: -0.18, dry: 0.15, fov: 40 })),
    P(S("p2") - 0.05, glisse({ pos: [TV + 0.5, 2.5, 6.6], cible: [TV + 1.1, 2.45, 0.6], fov: 42 }, { pos: [TV + 0.8, 2.5, 5.9], cible: [TV + 1.2, 2.45, 0.5], fov: 41 })),
    P(S("pj4") + 0.02, macro([TV + 2.5, 2.55, 2.0], [TV + 2.05, 2.45, -0.25], 46, [TV + 2.7, 2.5, 1.75], [TV + 2.12, 2.43, -0.3], 44)),
    P(S("pj4") + 1.25, glisse({ pos: [TV - 1.0, 2.2, 8.6], cible: [TV + 0.3, 2.2, 1.5], fov: 44 }, { pos: [TV - 0.9, 2.0, 8.0], cible: [TV + 0.3, 1.9, 1.5], fov: 44 })),
    P(m.micro + 0.42, glisse({ pos: [TV + 0.5, 1.9, 6.0], cible: [TV, 2.0, 1.5], fov: 44 }, { pos: [TV + 0.2, 2.3, 4.9], cible: [TV, 2.35, 1.5], fov: 42 })),
    P(S("p3") - 0.03, camTete(PRESENT, 3.3, 3.0, { dy: -0.1, fov: 42 })),
    // 6, 7
    P(S("n5") - 0.02, glisse({ pos: [1.2, 1.5, 5.2], cible: [0, 3.3, -8], fov: 48 }, { pos: [0.7, 1.7, 3.4], cible: [0, 3.3, -8], fov: 46 })),
    P(mot("n5", "cinquante", 1) + 0.55, glisse({ pos: [0.3, 3.9, 2.4], cible: [0, 4.3, -9], fov: 48 }, { pos: [0.1, 3.9, 1.4], cible: [0, 4.3, -9], fov: 47 })),
    P(m.reste, camTete(MICRON, 0.66, 0.52, { dy: 0.0, cy: 0.02, fov: 32 })),
    P(m.reste + 0.75, camTete(POULE, 1.7, 1.4, { dy: 0.0, cy: 0.05, fov: 32 })),
    P(m.reste + 1.45, camTete(MAMIE, 3.1, 2.6, { dy: 0.0, cy: 0.1, fov: 36 })),
    P(S("m1") - 0.05, macro([-0.42, 1.72, -7.7], [-0.45, 1.95, -4.9], 50, [-0.42, 1.68, -7.55], [-0.45, 1.95, -4.9], 48)),
    P(fe("m1") + 0.3, macro([-3.5, 1.78, -7.2], [-1.4, 1.5, -6.95], 54, [-3.2, 1.72, -7.25], [-1.4, 1.48, -7.0], 52)),
    P(m.clic2 + 0.45, glisse({ pos: [-0.75, 2.3, -8.8], cible: [-0.55, 2.2, -3], fov: 56 }, { pos: [-0.7, 2.25, -8.6], cible: [-0.5, 2.2, -3], fov: 55 })),
    P(S("mi2") - 0.15, macro([-0.35, 1.3, -4.7], [-0.72, 1.33, -6.05], 36, [-0.5, 1.28, -5.0], [-0.72, 1.33, -6.05], 34)),
    P(m.haut, glisse({ pos: [4.8, 6.4, -3.2], cible: [0.4, 11.6, -14.9], fov: 48 }, { pos: [3.2, 11.0, -6.2], cible: [0, 14.0, -15], fov: 42 })),
    P(mot("mi2", "on", 4.4) - 0.05, macro([-0.62, 1.34, -5.2], [-0.72, 1.3, -6.05], 36, [-0.66, 1.33, -5.35], [-0.72, 1.3, -6.05], 34)),
    P(S("m2") - 0.05, glisse({ pos: [-0.75, 1.75, -7.7], cible: [-0.35, 2.4, -4.6], fov: 46 }, { pos: [-0.75, 1.75, -7.3], cible: [-0.35, 2.4, -4.6], fov: 46 })),
    P(m.vote - 0.1, glisse({ pos: [0.5, 2.8, -8.95], cible: [0.05, 2.15, -5.6], fov: 52 }, { pos: [0.4, 2.7, -8.8], cible: [0.05, 2.2, -5.6], fov: 52 })),
    P(S("n6") - 0.05, glisse({ pos: [0.6, 2.2, 0.4], cible: [0.25, 2.75, -5], fov: 50 }, { pos: [0.5, 2.4, -0.7], cible: [0.35, 2.85, -5], fov: 48 })),
    // 8
    P(m.decision, glisse({ pos: [3.4, 15.2, -7.0], cible: [0.4, 13.9, -15], fov: 42 }, { pos: [1.5, 14.6, -8.4], cible: [0.1, 13.8, -15], fov: 40 })),
    P(S("mi3") - 0.1, glisse({ pos: [0.1, H0 + 0.95, CH[2] - 4.0], cible: [0, H0 + 0.62, CH[2]], fov: 44, near: 0.05 }, { pos: [0.05, H0 + 0.9, CH[2] - 3.5], cible: [0, H0 + 0.62, CH[2]], fov: 44 })),
    P(S("h3") - 0.35, macro([0.1, H0 + 0.6, CH[2] + 3.5], [0.04, H0 + 0.62, CH[2] + 0.1], 40, [0.05, H0 + 0.55, CH[2] + 3.1], [0.02, H0 + 0.6, CH[2] + 0.1], 40)),
    P(m.assise + 0.4, macro([-0.25, H0 + 0.3, CH[2] + 1.7], [-0.3, H0 + 0.22, CH[2] + 0.4], 42, [-0.28, H0 + 0.26, CH[2] + 1.25], [-0.3, H0 + 0.2, CH[2] + 0.4], 40)),
  ].sort((a, b) => a.t0 - b.t0);
}
let PLANS = null;

// ---------------------------------------------------------------- 2D: the megaphone's sentence, the empty battery, confetti
const popU = (t, t0, d) => { const u = (t - t0) / d; return u < 0 || u > 1 ? 0 : u; };
function projet(t) {
  for (const [i, id] of ["pj1", "pj2", "pj3", "pj4"].entries()) {
    const a = S(id) + 1.05, u = t - a, fin = id === "pj1" ? S("b2") - 0.1 : E(id) - 0.05; if (u < 0 || t > fin) continue;
    const k = 1 + 0.55 * Math.exp(-u * 11), al = Math.min(1, u * 8, (fin - t) * 6), tr = sonne(id, t) ? 5 * Math.sin(t * 55) : 0, y = 410;
    ctx.save(); ctx.translate(CX + tr, y); ctx.rotate([-0.05, 0.04, -0.03, 0.05][i]); ctx.scale(k, k); ecrire("NOTRE", 0, -62, 96, { couleur: "#FFFFFF", alpha: al }); ecrire("PROJET !", 0, 66, 146, { couleur: JAUNE, alpha: al }); ctx.restore();
  }
}
function batterie(t) {
  const m = moments(), a = m.clic + 0.1, b = S("mi2") - 0.2; if (t < a || t > b) return; const p = sort(t, a, 0.3) * (1 - va(t, b - 0.25, 0.25)), x = CX, y = 400;
  ctx.save(); ctx.globalAlpha = p; ctx.translate(x, y); ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 14; ctx.beginPath(); ctx.roundRect(-150, -66, 290, 132, 22); ctx.stroke(); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(152, -28, 20, 56); ctx.fillStyle = "#FF5A4E"; ctx.globalAlpha = p * (0.55 + 0.45 * Math.sin(t * 5)); ctx.fillRect(-132, -48, 36, 96); ctx.restore();
  ecrire("0 %", x, y + 4, 76, { couleur: "#FF8A7E", alpha: p }); texte("PLUS DE BATTERIE", x, y + 130, 62, t, a + 0.15, { fin: b - 0.3 });
}
const CONF = (() => { const r = rng(77); return Array.from({ length: 110 }, () => ({ x: r() * 1060 + 10, v: 190 + r() * 240, d: r() * 1.3, c: ["#FF6B5E", JAUNE, "#5AC8FF", VIOLET, VERT][Math.floor(r() * 5)], w: 16 + r() * 14, ph: r() * TAU })); })();
function confettis(t, t0, t1) {
  if (t < t0 || t > t1) return; const a = Math.min(1, (t1 - t) / 0.3);
  for (const c of CONF) { const u = t - t0 - c.d * 0.6; if (u < 0) continue; const y = -40 + u * c.v * 1.6; if (y > H) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x + 30 * Math.sin(u * 2 + c.ph), y); ctx.rotate(u * 3 + c.ph); ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.w / 4, c.w, c.w / 2); ctx.restore(); }
}

// ---------------------------------------------------------------- the scene
scene("tout", {
  dessin(t) {
    const m = moments(); PLANS ||= plans(); filmer(t, PLANS, EP.DUREE);
    confettis(t, m.vote + 0.4, m.decision);
    // a soft warm halo behind the megaphone when he finds it
    const h = Math.min(clamp((t - m.trouve) / 0.3), clamp((m.seule - t) / 0.2)); if (h > 0) { const q = st.projeter([GP[0], 0.45, GP[1]]), g = ctx.createRadialGradient(q.x, q.y, 20, q.x, q.y, 520); g.addColorStop(0, `rgba(255,232,150,${0.42 * h})`); g.addColorStop(1, "rgba(255,232,150,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (t >= m.noir) { ctx.fillStyle = "#07090F"; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const m = moments(), E2 = id => E(id) - 0.15;
    const nar = (l1, l2, a, b, fin, o = {}) => { texte(l1, CX, 360, ajuste(l1, o.t1 || 92), t, a, { fin, couleur: o.c1 }); if (l2) texte(l2, CX, 470, ajuste(l2, 86), t, b, { couleur: o.c2 || JAUNE, fin }); };
    const lui = (id, qui, l1, l2, c = "#FFFFFF", fin) => { const a = S(id) + 0.03, b = fin ?? E2(id); texte(qui, CX, 300, ajuste(qui, 52), t, a, { fin: b, couleur: c }); texte(l1, CX, 390, ajuste(l1, 80), t, a + 0.05, { fin: b }); if (l2) texte(l2, CX, 485, ajuste(l2, 80), t, a + 0.15, { fin: b }); };
    nar("MONSIEUR MICRON", null, 0.05, 0, m.regle - 0.25, { c1: VIOLET });
    nar("TAILLE :", "12 CENTIMÈTRES", m.regle + 0.05, mot("n1", "douze", 2) - 0.15, m.mairie - 0.25);
    nar("IL VEUT DEVENIR", "MAIRE.", m.mairie + 0.15, mot("n1", "maire", 4.5) - 0.1, E2("n1"));
    texte("MICRON :", CX, 300, 52, t, S("mi1"), { fin: E2("mi1") - 0.2, couleur: VIOLET });
    texte("« VOTEZ POUR MOI ! »", CX, 390, 70, t, m.votez, { fin: m.enbas - 0.25 }); texte("« NON, EN BAS ! »", CX, 390, 80, t, m.enbas + 0.05, { fin: E2("mi1") - 0.2 });
    lui("b1", "LE BOULANGER :", "« J'AI MARCHÉ", "SUR UN TRUC. »");
    nar("SA RIVALE", "TRÈS POPULAIRE", S("n2"), mot("n2", "très", 0.7) - 0.1, m.bern - 0.2);
    nar("BERNADETTE", "MAIRE DEPUIS 12 ANS", m.bern + 0.05, m.maire + 0.1, m.promis - 0.25, { c1: BLEU });
    nar("JAMAIS RIEN PROMIS…", "… JAMAIS MENTI.", m.promis + 0.1, m.menti + 0.15, E2("n2"));
    lui("h1", "BERNADETTE :", "« MAIS QU'EST-CE QUE", "TU ME BARAGOUINES ? »", BLEU, S("n3") - 0.3);
    nar("IL TROUVE", "UN MÉGAPHONE", m.trouve - 0.5, m.trouve, m.seule - 0.25);
    nar("IL NE SAIT DIRE", "QU'UNE SEULE PHRASE", m.seule + 0.3, mot("n3", "seule", 4) - 0.15, E2("n3"));
    projet(t); batterie(t);
    lui("b2", "LE BOULANGER :", "« ET LE PRIX", "DU PAIN, ALORS ? »"); lui("b3", "LE BOULANGER :", "« IL A RAISON ! »", null);
    lui("t1", "TOM :", "« VOUS ALLEZ RÉPARER", "LE WIFI ? »", VERT); lui("t2", "TOM :", "« J'AI DEUX BARRES ! »", null, VERT);
    nar("C'EST QUOI, LE PROJET ?", "PERSONNE NE SAIT.", S("n4") + 0.1, S("n4") + 0.35, mot("n4", "Mais", 2) - 0.3); nar("TOUT LE MONDE", "EST POUR.", mot("n4", "Mais", 2) + 0.05, mot("n4", "pour", 2.8) - 0.1, E2("n4"));
    lui("p1", "LE PRÉSENTATEUR :", "« VOTRE BILAN ? »", null); lui("h2", "BERNADETTE :", "« MAIS QU'EST-CE QUE", "TU ME BARAGOUINES ? »", BLEU, mot("h2", "T'es", 1.35) - 0.25); { const a = mot("h2", "T'es", 1.35) - 0.02; texte("BERNADETTE :", CX, 300, 52, t, a, { fin: E2("h2"), couleur: BLEU }); texte("« T'ES SAH DANS CE", CX, 390, ajuste("« T'ES SAH DANS CE", 80), t, a, { fin: E2("h2") }); texte("QUE TU DIS, TOI ? »", CX, 485, ajuste("QUE TU DIS, TOI ? »", 80), t, a + 0.1, { fin: E2("h2") }); } lui("p2", "LE PRÉSENTATEUR :", "« VOTRE RÉPONSE ? »", null);
    lui("p3", "LE PRÉSENTATEUR :", "« UN DÉBAT D'UN", "TRÈS HAUT NIVEAU ! »");
    nar("50 VOIX PARTOUT", null, mot("n5", "cinquante", 1) - 0.1, 0, m.reste - 0.25); nar("IL RESTE", "1 BULLETIN", m.reste + 0.05, mot("n5", "seul", 3) - 0.1, E2("n5"));
    lui("m1", "MAMIE JOSETTE :", "« C'EST QUOI,", "LE PROJET ? »", "#FFB0D0", fe("m1") + 0.45);
    texte("MICRON :", CX, 300, 52, t, S("mi2"), { fin: E2("mi2"), couleur: VIOLET }); texte("« JE VOULAIS JUSTE", CX, 390, 76, t, S("mi2") + 0.1, { fin: m.haut - 0.3 }); texte("LA CHAISE DU MAIRE. »", CX, 485, 66, t, S("mi2") + 0.5, { fin: m.haut - 0.3 });
    texte("« DE LÀ-HAUT…", CX, 390, 80, t, m.haut + 0.1, { fin: E2("mi2") }); texte("ON VOIT LA MER. »", CX, 485, 80, t, mot("mi2", "on", 4.4) - 0.1, { fin: E2("mi2"), couleur: BLEU });
    lui("m2", "MAMIE JOSETTE :", "« FALLAIT LE DIRE", "PLUS TÔT, MON PETIT. »", "#FFB0D0");
    nar("MICRON EST ÉLU !", null, S("n6") + 0.05, 0, m.decision - 0.05, { c1: JAUNE, t1: 104 }); nar("SA 1RE DÉCISION :", "PARTAGER LA CHAISE", m.decision + 0.1, mot("n6", "partager", 2.8) - 0.1, E2("n6"));
    lui("mi3", "MICRON :", "« C'EST BEAU, HEIN ? »", null, VIOLET); lui("h3", "BERNADETTE :", "« MAIS QU'EST-CE QUE", "TU ME BARAGOUINES ? »", BLEU, m.assise - 0.35);
    // end card: a question to answer in the comments
    const f = m.noir + 0.1, bas = EP.DUREE - 0.45;
    texte("TU VOTES", CX, 560, 92, t, f, { fin: bas }); texte("POUR QUI ?", CX, 670, 112, t, f + 0.1, { couleur: JAUNE, fin: bas });
    texte("MICRON", CX, 850, 88, t, f + 0.3, { couleur: VIOLET, fin: bas }); texte("OU", CX, 935, 52, t, f + 0.4, { fin: bas }); texte("BERNADETTE", CX, 1020, 88, t, f + 0.5, { couleur: BLEU, fin: bas });
    texte("PARODIE", CX, 1190, 52, t, f + 0.5, { alpha: 0.85, fin: bas }); texte("HISTOIRE INVENTÉE", CX, 1260, 52, t, f + 0.5, { alpha: 0.85, fin: bas }); texte("VOIX : SYNTHÈSE IA", CX, 1330, 52, t, f + 0.6, { alpha: 0.85, fin: bas });
  },
});
// ---------------------------------------------------------------- sound
const IDS = ["n1", "mi1", "cri1", "b1", "n2", "h1", "n3", "pj1", "b2", "pj2", "b3", "t1", "pj3", "t2", "n4", "p1", "h2", "p2", "pj4", "cri2", "p3", "n5", "m1", "mi2", "m2", "n6", "mi3", "h3", "cri3"];
lancer({
  accent: JAUNE, boite: "#4A2E7A", motsCles: ["projet", "micron", "bernadette", "mégaphone", "maire", "cot", "wifi", "pain", "mer", "chaise", "douze", "aaaa"],
  carteMots: 3, carteMax: 14,
  decors: Object.fromEntries(IDS.map(id => [id, "tout"])),
  mention: [ZONE.x1 - 6, 176, "right"],
  mentions: Object.fromEntries(IDS.map(id => [id, "PARODIE · VOIX IA"])),
  flou: 1, grain: 0.015, vignette: 0.35,
  // nothing but wind and birds until the megaphone speaks; then one music per situation
  musique() {
    const m = moments(), P = [
      [0, null],                                                        // 1, 2, 3: no music at all
      [S("pj1") + 0.95, "combat", { bpm: 140, niveau: [[0, 1], [20, 1]] }],  // the megaphone: epic
      [S("b2") - 0.05, "ukulele", { bpm: 122 }],                        // the campaign: cheerful
      [S("t1") - 0.05, "pizzi", { bpm: 132, ton: 2 }],                  // Tom and the wifi: playful
      [S("n4") - 0.05, "fete", { bpm: 132 }],                           // the parade
      [S("p1") - 0.02, "suspense", { bpm: 120 }],                       // the TV debate
      [m.micro - 0.02, null],                                           // ouch: everything stops
      [S("p3") - 0.02, "musette"],                                      // the delighted presenter
      [S("n5") - 0.02, "duel"],                                         // the vote: a western
      [fe("m1") + 0.1, null],                                           // the question: dead silence, a cricket
      [S("mi2") - 0.1, "triste"],                                       // the truth
      [m.vote + 0.4, "fete", { bpm: 138 }],                             // elected
      [m.decision, "bossa", { bpm: 104, gain: 0.85 }],                  // sunset on the roof
      [m.assise - 0.05, null],
    ];
    return { style: "scenes", scenes: P.map(([t0, style, o], i) => ({ t0: +Math.max(0, t0).toFixed(3), t1: +(P[i + 1]?.[0] ?? EP.DUREE + 1).toFixed(3), style, fondu: P[i + 1] && !P[i + 1][1] ? 0.08 : 0.3, ...o })).filter(x => x.style) };
  },
  sons() {
    const m = moments(), s = (t, k, gain, o = {}) => sfx(+t.toFixed(2), k, { gain, ...o });
    s(0, "vent", 0.3, { dur: +(S("n2") + 1).toFixed(2) }); s(0.2, "oiseaux", 0.16, { dur: +(S("pj1")).toFixed(2) }); s(S("n2"), "vent", 0.22, { dur: +(S("pj1") - S("n2")).toFixed(2) });
    for (let x = m.regle; x < S("mi1") - 0.2; x += 0.45) s(x, "step", 0.1);
    for (let x = m.enbas; x < S("cri1") - 0.4; x += 0.39) s(x, "pop_hi", 0.07);
    s(m.pied - 0.35, "whoosh", 0.16); s(m.pied, "impact_small", 0.34); s(S("b1") + 0.1, "pop", 0.18);
    s(S("n2") + 0.1, "foule", 0.1, { dur: 1.9 }); s(S("h1") + 0.85, "marteau", 0.1);
    s(m.trouve, "chime", 0.16); s(S("pj1") - 0.14, "switch", 0.3); s(m.retourne, "swish", 0.3); s(m.retourne + 1.0, "foule", 0.12, { dur: 2.2 });
    for (const id of ["pj2", "pj3", "pj4"]) s(S(id) - 0.1, "switch", 0.26);
    s(S("pj2") + 0.1, "whoosh", 0.16); s(S("pj3") + 0.1, "whoosh", 0.16); s(S("b3") + 0.05, "chime", 0.12); s(mot("t2", "deux", 0.5), "pop", 0.2); s(mot("t2", "barres", 0.8), "pop_hi", 0.2);
    s(S("n4"), "roue", 0.14, { dur: 3.2 }); s(mot("n4", "Mais", 2), "foule", 0.14, { dur: 1.8 });
    s(S("p1") - 0.02, "stab", 0.12); s(m.micro - 0.35, "whoosh", 0.18); s(m.micro, "impact_small", 0.36); s(m.micro + 0.6, "knock", 0.14);
    s(S("n5"), "vent", 0.3, { dur: 4.6 }); for (let x = m.reste; x < m.reste + 1.0; x += 0.5) s(x, "step", 0.16); for (const x of [m.reste, m.reste + 0.75, m.reste + 1.45]) s(x, "swish", 0.16);
    s(fe("m1") + 0.08, "scratch", 0.2); s(fe("m1") + 0.1, "vent", 0.12, { dur: 3.2 }); s(m.clic, "switch", 0.3); s(m.clic + 0.08, "buzz", 0.05); s(m.clic2, "switch", 0.3); s(m.clic2 + 0.5, "grillon", 0.22);
    s(S("mi2") - 0.1, "pluie", 0.12, { dur: +(S("m2") + 0.9 - S("mi2")).toFixed(2) });
    s(m.vote + 0.3, "paper", 0.2); s(m.vote + 0.45, "ding", 0.16); s(m.vote + 0.45, "foule", 0.3, { dur: 2.6 }); s(m.decision, "mer", 0.3, { dur: +(EP.DUREE - m.decision).toFixed(2) });
    s(m.assise - 0.42, "swish", 0.24); s(m.assise, "impact_small", 0.3); s(m.noir + 0.35, "pop", 0.14);
  },
  voix: { bed: 0.27, duck: 0.8 },
});
