// « Le dragon de Tchikibrland » — in a little blocky village, the year only changes if someone shouts "huss huss huss"
// at midnight. Every 31 December a pink dragon (whose resolution is to join the gym) stares the villagers down: a hole
// opens under their feet and they drop "straight to the 2nd of January". Tom, the last one left, hides (a snowman,
// a fridge, the Christmas tree), tricks the dragon and shouts the huss from the edge of a hole at midnight.
// The voices are synthetic (Supertonic, offline); every huss is cut from the trending clip (brut/huss_sonar.py).
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2;
const JAUNE = "#FFD23F", ROSE = "#FF8CC6", ROSE2 = "#E8559E", VERT = "#6CF0A0";
const st = creerStudio({ antialias: true });
st.camera.far = 2500;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.scene.fog = new THREE.Fog("#1A2450", 60, 260);
st.scene.background = new THREE.Color("#1A2450");
const lam = o => new THREE.MeshLambertMaterial(o);
const M = c => lam({ color: c });
const B = c => new THREE.MeshBasicMaterial({ color: c });
const FILTRE = "saturate(1.15) contrast(1.05)";
const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function toile2d(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
const repete = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const doux = u => u * u * (3 - 2 * u);
const entre = (t, a, b) => t >= a && t < b;

// ---------------------------------------------------------------- the village under the snow: a square (tree, clock tower) and the houses around it
const ville = new THREE.Group(); st.plateau.add(ville);
const neige = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#E8EEF8"; x.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 120; i++) { x.fillStyle = r() > 0.5 ? "#F6F8FC" : "#D4DCEA"; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 4, 4); } }), 90, 90);
plan(ville, lam({ map: neige }), 500, 500, 0, 0, 0, 0, -Math.PI / 2);
const paves = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#8A8CA0"; x.fillRect(0, 0, w, h); x.fillStyle = "#A8AABE"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 16 + (j % 2) * 8 + 1, j * 16 + 1, 14, 14); x.fillStyle = "rgba(240,244,252,.55)"; const r = rng(5); for (let i = 0; i < 30; i++) x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 8, 4); }), 10, 10);
plan(ville, lam({ map: paves }), 30, 30, 0, 0.01, 0, 0, -Math.PI / 2);
for (const [w, d, x, z] of [[8, 60, 0, 45], [8, 60, 0, -45], [60, 8, 45, 0], [60, 8, -45, 0]]) plan(ville, lam({ map: repete(toile2d(64, 64, (x2, W2, H2) => { x2.fillStyle = "#9A9CB0"; x2.fillRect(0, 0, W2, H2); const r = rng(w); for (let i = 0; i < 60; i++) { x2.fillStyle = r() > 0.5 ? "#E8EEF8" : "#8A8CA0"; x2.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 8, 4); } }), w / 4, d / 4) }), w, d, x, 0.008, z, 0, -Math.PI / 2);
const fenetre = (teinte = "#FFD98A") => toile2d(32, 32, (x, w, h) => { x.fillStyle = teinte; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(w / 2 - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.strokeStyle = "#E8E0D0"; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); });
const F_ON = fenetre(), F_OFF = fenetre("#2A3A60");
const COULEURS = ["#E05A4A", "#4A8CE0", "#F2C14E", "#5CC46A", "#B06AE0", "#F28A3A", "#4AC8C0", "#E06A9A"];
const TOITS = ["#5A2E2A", "#2E3A5A", "#4A3A2A", "#2E4A34"];
function enseigne(txt, fond, encre, w = 512, h = 128, taille = 76) { return toile2d(w, h, (x, W2, H2) => { x.fillStyle = fond; x.fillRect(0, 0, W2, H2); x.strokeStyle = encre; x.lineWidth = 8; x.strokeRect(6, 6, W2 - 12, H2 - 12); x.fillStyle = encre; x.font = `bold ${taille}px MontX, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, W2 / 2, H2 / 2 + 4); }); }
/** A house whose front (door side) is at (x, z), turned ry (front towards local +z); snow on the roof. */
function maisonEn(x, z, ry, i, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ville.add(g);
  const w = o.w || 9, h = o.h || 6 + (i % 3), d = 8, coul = o.couleur || COULEURS[i % COULEURS.length];
  boite(g, M(coul), w, h, d, 0, h / 2, -d / 2);
  boite(g, M("#F4F6FA"), w + 0.3, 0.35, d + 0.3, 0, h + 0.17, -d / 2);
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, 3)]);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + 0.6, bevelEnabled: false }), M(o.toit || TOITS[i % TOITS.length])); m.position.set(0, h + 0.3, -d - 0.3); g.add(m);
  for (const s of [-1, 1]) { const n = boite(g, M("#F4F6FA"), w / 2 + 0.7, 0.3, d + 0.7, s * (w / 4 + 0.05), h + 1.85, -d / 2); n.rotation.z = -s * Math.atan2(3, w / 2 + 0.4); }
  for (let e = 0; e < Math.floor(h / 3); e++) for (const fx of [-w / 3, w / 3]) { if (o.vitrine && e === 0) continue; const on = (i * 7 + e * 3 + (fx > 0 ? 1 : 0)) % 4 !== 0; plan(g, new THREE.MeshBasicMaterial({ map: on ? F_ON : F_OFF, fog: true }), 1.6, 1.6, fx, 1.9 + e * 3, 0.02); }
  if (!o.vitrine) { boite(g, M("#5A3A2A"), 1.4, 2.4, 0.2, 0, 1.2, 0.05); boite(g, M("#E8C24A"), 0.12, 0.12, 0.12, 0.45, 1.2, 0.2); }
  boite(g, M("#C8C4BA"), 2.2, 0.25, 1.2, 0, 0.12, 0.6);
  return { g, h, w };
}
const autour = [];
// the square's edges: houses facing the centre (gaps for the four streets)
for (const [x, z, ry, i] of [[-9, -17, 0, 1], [9, -17, 0, 2], [-17, -9, Math.PI / 2, 3], [-17, 9, Math.PI / 2, 4], [17, -9, -Math.PI / 2, 5], [9, 17, Math.PI, 6], [-9, 17, Math.PI, 7]]) autour.push(maisonEn(x, z, ry, i));
// the bakery (left of the square, facing +x): a big shop window, a sign
const BOULANGERIE = maisonEn(-17, 1.5, Math.PI / 2, 2, { couleur: "#F2D8A8", toit: "#8A4A2A", vitrine: true, h: 6 });
const VITRINE = new THREE.MeshBasicMaterial({ map: toile2d(256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#BFD8F0"); g.addColorStop(0.5, "#E8F2FC"); g.addColorStop(1, "#9AB8DA"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#D8A05A"; for (let i = 0; i < 6; i++) { x.fillRect(20 + i * 38, 88, 30, 12); } x.fillStyle = "#B07A3A"; for (let i = 0; i < 4; i++) x.fillRect(30 + i * 52, 60, 40, 14); x.strokeStyle = "#5A3A2A"; x.lineWidth = 8; x.strokeRect(2, 2, w - 4, h - 4); }) });
plan(BOULANGERIE.g, VITRINE, 6.6, 2.6, 0, 1.6, 0.03);
plan(BOULANGERIE.g, new THREE.MeshBasicMaterial({ map: enseigne("BOULANGERIE", "#5A3A2A", "#FFE6A8", 768, 128, 80) }), 7.0, 1.15, 0, 3.6, 0.05);
// Mamie Josette's pink house (right of the square, facing -x) and her bench
const MAISON_MAMIE = maisonEn(17, 7, -Math.PI / 2, 2, { couleur: "#F29AC0", toit: "#8A3A5A", h: 6 });
const BANC_P = [13.4, 6.2];
{ const bois = M("#8A5A3A"); boite(ville, bois, 0.9, 0.12, 2.4, BANC_P[0], 0.62, BANC_P[1]); boite(ville, bois, 0.12, 0.8, 2.4, BANC_P[0] + 0.45, 1.05, BANC_P[1]); for (const s of [-1, 1]) boite(ville, M("#3A3A44"), 0.8, 0.6, 0.12, BANC_P[0], 0.3, BANC_P[1] + s * 1.0);
  plan(ville, new THREE.MeshBasicMaterial({ map: enseigne("JOSETTE", "#FFF4E8", "#8A3A5A", 512, 128, 72) }), 2.4, 0.6, 16.85, 3.0, 7, -Math.PI / 2); }
// the clock tower (behind the tree): its face is redrawn when the time changes
const TOUR_P = [10, -14];
const cadran = document.createElement("canvas"); cadran.width = cadran.height = 256;
const CADRAN = new THREE.CanvasTexture(cadran); CADRAN.colorSpace = THREE.SRGBColorSpace;
let heureDessinee = null;
function dessineCadran(min) {
  if (heureDessinee === min) return; heureDessinee = min;
  const x = cadran.getContext("2d"); x.clearRect(0, 0, 256, 256);
  x.fillStyle = "#FFF4D0"; x.beginPath(); x.arc(128, 128, 120, 0, TAU); x.fill(); x.strokeStyle = "#3A2A1E"; x.lineWidth = 14; x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.fillStyle = "#3A2A1E"; x.fillRect(128 + Math.sin(a) * 96 - 6, 128 - Math.cos(a) * 96 - 6, 12, 12); }
  x.lineCap = "round"; const ah = ((min / 60) % 12) / 12 * TAU, am = (min % 60) / 60 * TAU;
  x.lineWidth = 16; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(ah) * 56, 128 - Math.cos(ah) * 56); x.stroke();
  x.lineWidth = 10; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(am) * 88, 128 - Math.cos(am) * 88); x.stroke();
  CADRAN.needsUpdate = true;
}
{ const g = new THREE.Group(); g.position.set(TOUR_P[0], 0, TOUR_P[1]); ville.add(g);
  boite(g, M("#C8B89A"), 4, 14, 4, 0, 7, 0); boite(g, M("#A8987A"), 4.4, 0.4, 4.4, 0, 14.2, 0);
  const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4, 4), M("#5A2E3A")); c.position.set(0, 16.4, 0); c.rotation.y = Math.PI / 4; g.add(c);
  const n = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 4), M("#F4F6FA")); n.position.set(0, 17.6, 0); n.rotation.y = Math.PI / 4; g.add(n);
  plan(g, new THREE.MeshBasicMaterial({ map: CADRAN, transparent: true, fog: false }), 3.0, 3.0, 0, 11.4, 2.02); }
// the big Christmas tree in the middle of the square: steady coloured bulbs, a star (no blinking)
const SAPIN_P = [0, -5];
{ const g = new THREE.Group(); g.position.set(SAPIN_P[0], 0, SAPIN_P[1]); ville.add(g);
  boite(g, M("#5A3E2A"), 1.0, 1.4, 1.0, 0, 0.7, 0); boite(g, M("#C83A4A"), 2.4, 0.8, 2.4, 0, 0.4, 0);
  const vert = [M("#2E7A44"), M("#3A8A50")];
  for (let i = 0; i < 6; i++) { const s = 5.6 - i * 0.85; boite(g, vert[i % 2], s, 1.3, s, 0, 1.6 + i * 1.25, 0).rotation.y = i * 0.4; }
  const cols = ["#FF5A5A", "#FFD23F", "#5AC8FF", "#FF8CC6", "#7CFF8A"]; const r = rng(11);
  for (let i = 0; i < 70; i++) { const k = r(), y = 1.3 + k * 7, R = (5.6 - k * 5.0) / 2 + 0.05, a = r() * TAU; boite(g, B(cols[i % 5]), 0.18, 0.18, 0.18, Math.cos(a) * R, y, Math.sin(a) * R); }
  const etoile = boite(g, B("#FFE27A"), 0.9, 0.9, 0.25, 0, 9.4, 0); etoile.rotation.z = Math.PI / 4; boite(g, B("#FFE27A"), 0.9, 0.9, 0.25, 0, 9.4, 0); }
// garlands across the streets, lamp posts
function lampadaire(x, z) { boite(ville, M("#2A2E3A"), 0.25, 5.2, 0.25, x, 2.6, z); boite(ville, B("#FFE8B0"), 0.6, 0.5, 0.6, x, 5.4, z); }
for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13], [5, 40], [-5, 60]]) lampadaire(x, z);
for (const [x0, z0, x1, z1] of [[-13, -13, 13, -13], [-13, -13, -13, 13]]) { for (let i = 0; i <= 24; i++) { const u = i / 24; boite(ville, B(["#FF5A5A", "#FFD23F", "#5AC8FF", "#7CFF8A"][i % 4]), 0.2, 0.2, 0.2, lerp(x0, x1, u), 5.0 - 1.2 * Math.sin(u * Math.PI), lerp(z0, z1, u)); } }
// the streets going out: a few more houses
{ let i = 3; for (let z = 30; z < 110; z += 13) for (const s of [-1, 1]) maisonEn(s * 10, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, i++);
  for (let z = -30; z > -90; z -= 13) for (const s of [-1, 1]) maisonEn(s * 10, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, i++); }
// the pigeon's bollard, the fridge's pavement
const BORNE_P = [5.5, 10.5];
cylindre(ville, M("#5A5E6A"), 0.22, 0.25, 1.0, BORNE_P[0], 0.5, BORNE_P[1], 10);
const FRIGO_P = [-8.8, -11.2];
// the mountain at the far end, with the dragon's ledge
const MONT = new THREE.Group(); ville.add(MONT); MONT.position.set(0, 0, -210);
{ const roche = [M("#4A4A6A"), M("#3E3E5A")];
  for (let i = 0; i < 8; i++) { const s = 120 - i * 14; boite(MONT, roche[i % 2], s, 9, s * 0.7, (i % 2 ? 4 : -4), 4.5 + i * 9, 0); }
  for (let i = 5; i < 8; i++) { const s = 120 - i * 14; boite(MONT, M("#E8EEF8"), s + 0.6, 2.2, s * 0.7 + 0.6, (i % 2 ? 4 : -4), 8.5 + i * 9, 0); } }
const CORNICHE = [2, 72.6, -205];   // where the dragon sits up there

// ---------------------------------------------------------------- the night sky: stars, the moon, falling snow
const ciel = toile2d(2048, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0A1030"); g.addColorStop(0.45, "#1A2450"); g.addColorStop(0.5, "#2A3460"); g.addColorStop(1, "#1A2450");
  x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; const s = r() > 0.9 ? 4 : 2; x.fillRect(r() * w, r() * h * 0.48, s, s); }
  x.fillStyle = "#FFF6D8"; x.fillRect(1180, 150, 90, 90); x.fillStyle = "#E8DEC0"; x.fillRect(1200, 170, 20, 20); x.fillRect(1236, 200, 16, 16);
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; st.scene.add(dome);
const FLOCONS = (() => { const n = 900, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = rng(21); for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * 70; p[i * 3 + 1] = r() * 22; p[i * 3 + 2] = (r() - 0.5) * 70; } g.setAttribute("position", new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: "#FFFFFF", size: 0.09, transparent: true, opacity: 0.85 })); st.scene.add(m); return { m, base: p.slice() }; })();
function neigeTombe(t, cx, cz) { const a = FLOCONS.m.geometry.attributes.position.array, b = FLOCONS.base; for (let i = 0; i < a.length; i += 3) { a[i] = cx + b[i] + 0.4 * Math.sin(t * 0.7 + i); a[i + 1] = ((b[i + 1] - t * 1.1) % 22 + 22) % 22; a[i + 2] = cz + b[i + 2]; } FLOCONS.m.geometry.attributes.position.needsUpdate = true; }
function nuit() {
  st.ciel.intensity = 0.95; st.ciel.color.set("#9AAAE0"); st.ciel.groundColor.set("#4A5070");
  st.key.intensity = 0.75; st.key.color.set("#C8D4FF"); st.key.position.set(-40, 60, 30); st.key.target.position.set(0, 0, 0);
  st.contre.intensity = 0.35;
}
nuit();
const CHAUD = new THREE.PointLight("#FFC27A", 40, 30, 1.6); CHAUD.position.set(0, 6, 2); st.scene.add(CHAUD);

// ---------------------------------------------------------------- the holes: a black disc on the snow that opens, then closes
const TROUS = Array.from({ length: 6 }, () => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CircleGeometry(1, 32), B("#05060C")); d.rotation.x = -Math.PI / 2; g.add(d);
  const bord = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 32), M("#6A5A4A")); bord.rotation.x = -Math.PI / 2; bord.position.y = 0.005; g.add(bord); g.visible = false; st.plateau.add(g); return g; });

// ---------------------------------------------------------------- blocky characters
const persos = new THREE.Group(); st.plateau.add(persos);
function visage(peau, o = {}) {
  const faire = (bouche, mode) => toile2d(64, 64, (x, w, h) => {
    x.fillStyle = peau; x.fillRect(0, 0, w, h);
    x.fillStyle = "#1A1A22"; const oy = mode === "surpris" ? -3 : 0;
    if (mode === "dort") { x.fillRect(15, 28, 11, 3); x.fillRect(38, 28, 11, 3); }
    else { x.fillRect(16, 22 + oy, 9, 12); x.fillRect(39, 22 + oy, 9, 12); x.fillStyle = "#FFFFFF"; x.fillRect(18, 24 + oy, 3, 3); x.fillRect(41, 24 + oy, 3, 3); }
    x.fillStyle = o.sourcils || "#3A2A1E"; x.fillRect(14, 16 + oy * 2, 13, 3); x.fillRect(37, 16 + oy * 2, 13, 3);
    if (mode === "joues") { x.fillStyle = "rgba(230,90,110,.75)"; x.fillRect(5, 34, 14, 12); x.fillRect(45, 34, 14, 12); x.fillStyle = "#3A1A1A"; x.fillRect(28, 42, 8, 4); return; }
    x.fillStyle = "rgba(230,110,110,.35)"; x.fillRect(9, 38, 8, 5); x.fillRect(47, 38, 8, 5);
    x.fillStyle = "#3A1A1A";
    if (bouche === 0) { x.fillRect(24, 44, 16, 3); x.fillRect(22, 41, 3, 4); x.fillRect(39, 41, 3, 4); }
    else if (bouche === 1) { x.fillRect(26, 40, 12, 10); x.fillStyle = "#C85A5A"; x.fillRect(28, 45, 8, 4); }
    else { x.fillRect(27, 39, 10, 13); x.fillStyle = "#C85A5A"; x.fillRect(29, 46, 6, 5); }
  });
  const jeu = mode => [faire(0, mode), faire(1, mode), faire(2, mode)];
  return { normal: jeu(), surpris: jeu("surpris"), dort: jeu("dort"), joues: jeu("joues") };
}
function bloc({ peau = "#E8B48A", haut, bas = "#2A2E3A", chaussures = "#F2F2F2", casquette = null, taille = 1, sourcils }) {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps); g.scale.setScalar(taille);
  const jambes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.26, 1.0, 0); corps.add(p); boite(p, M(bas), 0.48, 0.9, 0.5, 0, -0.45, 0); boite(p, M(chaussures), 0.52, 0.16, 0.62, 0, -0.92, 0.05); return p; });
  boite(corps, M(haut), 1.04, 1.0, 0.54, 0, 1.5, 0);
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.78, 1.92, 0); corps.add(p); boite(p, M(haut), 0.46, 0.7, 0.48, 0, -0.3, 0); boite(p, M(peau), 0.42, 0.32, 0.44, 0, -0.78, 0); return p; });
  const tete = new THREE.Group(); tete.position.y = 2.0; corps.add(tete);
  const faces = visage(peau, { sourcils });
  const fm = new THREE.MeshLambertMaterial({ map: faces.normal[0] }), cote = M(peau);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), [cote, cote, cote, cote, fm, cote]); t.position.y = 0.42; tete.add(t);
  if (casquette) { boite(tete, M(casquette), 0.84, 0.22, 0.84, 0, 0.88, 0); boite(tete, M(casquette), 0.7, 0.06, 0.4, 0, 0.8, 0.55); }
  return { g, corps, jambes, bras, tete, fm, faces };
}
/** Pose: walk (course 0..1), mouth (0 shut, 1 talking, 2 shouting), face set, arms up / out / pointing, sitting. */
function jouer(q, t, o = {}) {
  q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, 0);
  const c = o.course ?? 0, ph = t * (o.cadence || 9) + (o.phase || 0), s = Math.sin(ph);
  q.jambes[0].rotation.x = 0.85 * s * c; q.jambes[1].rotation.x = -0.85 * s * c;
  q.bras[0].rotation.set(-0.75 * s * c - 0.25 * c, 0, 0.08); q.bras[1].rotation.set(0.75 * s * c - 0.25 * c, 0, -0.08);
  if (o.brasLeves) { q.bras[0].rotation.set(-2.6, 0, 0.35); q.bras[1].rotation.set(-2.6, 0, -0.35); }
  if (o.mainBouche) { q.bras[0].rotation.set(-2.2, 0, -0.55); q.bras[1].rotation.set(-2.2, 0, 0.55); }
  if (o.branches) { q.bras[0].rotation.set(0, 0, -1.2); q.bras[1].rotation.set(0, 0, 1.2); }
  if (o.accroche) { q.bras[0].rotation.set(-2.9, 0, 0.2); q.bras[1].rotation.set(-2.9, 0, -0.2); }
  if (o.montre) q.bras[1].rotation.set(-1.9, 0.3, 0);
  if (o.salut) q.bras[1].rotation.set(-2.6 + 0.3 * Math.sin(t * 9), 0, -0.4);
  if (o.assis) { q.jambes.forEach(j => (j.rotation.x = -1.45)); q.corps.position.y = 0; q.corps.rotation.x = 0; }
  else { q.corps.position.y = 0.1 * Math.abs(Math.cos(ph)) * c + (o.saut || 0); q.corps.rotation.x = 0.14 * c; }
  q.tete.rotation.set(o.teteX || 0, o.teteY || 0, o.teteZ || 0);
  const b = o.bouche ?? 0, jeu = q.faces[o.face || "normal"];
  q.fm.map = jeu[b === 0 ? 0 : b === 2 ? 2 : (Math.sin(t * 22) > -0.2 ? 1 : 0)];
}

// ---- Tom: red beanie with a pompom, green parka, jeans, white trainers
const TOM = bloc({ peau: "#E8B48A", haut: "#3A9A5A", bas: "#2A4A8A", chaussures: "#F26A1E" });
const BONNET_TOM = new THREE.Group();
{ boite(BONNET_TOM, M("#E03A4A"), 0.86, 0.36, 0.86, 0, 0, 0); boite(BONNET_TOM, M("#F4F4F4"), 0.9, 0.12, 0.9, 0, -0.16, 0); boite(BONNET_TOM, M("#F4F4F4"), 0.26, 0.26, 0.26, 0, 0.3, 0); }
BONNET_TOM.position.y = 0.92; TOM.tete.add(BONNET_TOM);
for (let i = 0; i < 3; i++) boite(TOM.corps, M("#F2C14E"), 0.08, 0.08, 0.04, 0, 1.2 + i * 0.25, 0.28);
const GUIRLANDE = new THREE.Group(); TOM.corps.add(GUIRLANDE);
{ const cols = ["#FF5A5A", "#FFD23F", "#5AC8FF", "#7CFF8A"]; for (let i = 0; i < 26; i++) { const a = i * 0.9, y = 0.3 + i * 0.075; boite(GUIRLANDE, B(cols[i % 4]), 0.13, 0.13, 0.13, Math.cos(a) * 0.62, y, Math.sin(a) * 0.4); }
  const e = boite(GUIRLANDE, B("#FFE27A"), 0.5, 0.5, 0.14, 0, 3.15, 0); e.rotation.z = Math.PI / 4; }
// ---- the villagers: the baker (white, a toque, a baguette), Mamie Josette (knitting), a few neighbours for the memory
const BOULANGER = bloc({ peau: "#E8B48A", haut: "#F4F4F0", bas: "#D8D8D0", chaussures: "#5A3A2A" });
{ boite(BOULANGER.tete, M("#FFFFFF"), 0.8, 0.7, 0.8, 0, 1.1, 0); boite(BOULANGER.tete, M("#FFFFFF"), 1.0, 0.3, 1.0, 0, 1.5, 0); boite(BOULANGER.tete, M("#5A3A24"), 0.6, 0.08, 0.06, 0, 0.32, 0.41); }
const BAGUETTE = new THREE.Group(); persos.add(BAGUETTE);
{ boite(BAGUETTE, M("#D8A05A"), 0.18, 0.18, 1.5, 0, 0, 0); for (let i = 0; i < 4; i++) boite(BAGUETTE, M("#F2D8A0"), 0.2, 0.04, 0.14, 0, 0.09, -0.5 + i * 0.33).rotation.y = 0.5; }
const MAMIE = bloc({ peau: "#EEC6A6", haut: "#E88AB0", bas: "#6A5A7A", chaussures: "#7A4A3A", sourcils: "#C8C8C8" });
{ const gris = M("#D8D8DC"); boite(MAMIE.tete, gris, 0.86, 0.22, 0.86, 0, 0.88, 0); boite(MAMIE.tete, gris, 0.86, 0.5, 0.2, 0, 0.62, -0.36); cylindre(MAMIE.tete, gris, 0.2, 0.24, 0.26, 0, 1.08, -0.1, 10);
  const verre = new THREE.MeshBasicMaterial({ map: toile2d(32, 32, (x, w, h) => { x.strokeStyle = "#2A2A30"; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); }), transparent: true });
  for (const s of [-1, 1]) plan(MAMIE.tete, verre, 0.26, 0.22, s * 0.18, 0.5, 0.40); boite(MAMIE.tete, M("#2A2A30"), 0.1, 0.03, 0.03, 0, 0.53, 0.41);
  boite(MAMIE.corps, M("#B04A7A"), 1.1, 0.25, 0.6, 0, 2.0, 0); }
const TRICOT = new THREE.Group(); persos.add(TRICOT);
{ const sp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), M("#E05A8A")); sp.position.set(0.5, 0, 0.1); TRICOT.add(sp);
  for (const s of [-1, 1]) { const a = cylindre(TRICOT, M("#C8C8D0"), 0.025, 0.025, 0.9, s * 0.12, 0.25, 0, 6); a.rotation.z = s * 0.7; }
  boite(TRICOT, M("#E05A8A"), 0.36, 0.3, 0.06, 0, 0.1, 0.02); }
const VOISINS = [
  bloc({ peau: "#C8946A", haut: "#E05A4A", bas: "#2A2E3A", casquette: "#2A4AB0" }),
  bloc({ peau: "#E8B48A", haut: "#5CC46A", bas: "#3A3A4A", chaussures: "#1A1A1E" }),
  bloc({ peau: "#8A5A3A", haut: "#F2C14E", bas: "#2A4A7A", casquette: "#E05A4A" }),
  bloc({ peau: "#F0C8A8", haut: "#B06AE0", bas: "#2A2E3A", chaussures: "#E06A9A" }),
  bloc({ peau: "#D8A07A", haut: "#4AC8C0", bas: "#5A3A2A", chaussures: "#1A1A1E", casquette: "#F2F2F2" }),
  bloc({ peau: "#E8B48A", haut: "#F28A3A", bas: "#2A2E3A", taille: 0.75 }),
];
VOISINS.forEach((v, i) => { boite(v.tete, M(["#2A1E14", "#C89A4A", "#1A1A1A", "#8A4A2A", "#3A2A1E", "#E0C060"][i]), 0.84, 0.18, 0.84, 0, 0.86, 0); boite(v.corps, M(["#F4F4F4", "#E03A4A", "#4A8CE0", "#F2C14E", "#E05A8A", "#5CC46A"][i]), 1.12, 0.22, 0.62, 0, 1.96, 0); });
// ---- the pigeon
const PIGEON = (() => {
  const g = new THREE.Group(); persos.add(g); const gris = M("#8A8C96");
  boite(g, gris, 0.5, 0.42, 0.7, 0, 0.42, 0); boite(g, M("#6A7A8A"), 0.52, 0.18, 0.4, 0, 0.6, 0.18);
  const tete = new THREE.Group(); tete.position.set(0, 0.78, 0.3); g.add(tete); boite(tete, M("#7A7E8C"), 0.34, 0.34, 0.34, 0, 0, 0);
  for (const s of [-1, 1]) { boite(tete, M("#FFFFFF"), 0.02, 0.1, 0.1, s * 0.17, 0.05, 0.05); boite(tete, M("#E86A2A"), 0.03, 0.05, 0.05, s * 0.18, 0.05, 0.07); }
  boite(tete, M("#F2A23A"), 0.12, 0.06, 0.16, 0, -0.02, 0.24); const becB = boite(tete, M("#E8902A"), 0.1, 0.04, 0.14, 0, -0.07, 0.22);
  const ailes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.25, 0.55, 0); g.add(a); boite(a, M("#6E7280"), 0.5, 0.06, 0.5, s * 0.25, 0, 0); return a; });
  for (const s of [-1, 1]) boite(g, M("#E8902A"), 0.05, 0.22, 0.05, s * 0.12, 0.1, 0);
  boite(g, M("#5A5E6A"), 0.3, 0.06, 0.3, 0, 0.45, -0.45);
  return { g, tete, becB, ailes };
})();
const PIGEON_Q = { g: PIGEON.g, tete: PIGEON.tete };
// ---- the fridge (from the Wi-Fi episode), full of yoghurts with little faces
function faceObjet(fond, o = {}) {
  return toile2d(96, 96, (x, w, h) => {
    x.fillStyle = fond; x.fillRect(0, 0, w, h);
    const R = o.yeux === "grands" ? 15 : 12; x.fillStyle = "#FFFFFF"; x.fillRect(28 - R, 40 - R, 2 * R, 2 * R); x.fillRect(68 - R, 40 - R, 2 * R, 2 * R); x.fillStyle = "#1A1A22"; x.fillRect(24, 36, 10, 12); x.fillRect(64, 36, 10, 12); x.fillRect(14, 18, 26, 4); x.fillRect(56, 18, 26, 4);
    x.fillStyle = "#3A1A1A"; if (o.bouche) { x.fillRect(38, 60, 20, 18); x.fillStyle = "#C85A5A"; x.fillRect(42, 70, 12, 6); } else x.fillRect(36, 66, 24, 4);
  });
}
const FRIGO = (() => {
  const g = new THREE.Group(); persos.add(g); const blanc = M("#EEF2F4");
  const corps = new THREE.Group(); g.add(corps);
  boite(corps, blanc, 1.2, 2.2, 0.1, 0, 1.45, -0.45); boite(corps, B("#FFF3CC"), 1.08, 2.06, 0.02, 0, 1.45, -0.39);
  for (const q of [-1, 1]) { boite(corps, blanc, 0.08, 2.2, 1.0, q * 0.56, 1.45, 0); boite(corps, blanc, 1.2, 0.08, 1.0, 0, 1.45 + q * 1.06, 0); } boite(corps, new THREE.MeshBasicMaterial({ color: "#FFF8E0" }), 1.0, 0.04, 0.8, 0, 2.3, 0.05);
  const yf = toile2d(32, 32, (x, w, h) => { x.fillStyle = "#F8F8F4"; x.fillRect(0, 0, w, h); x.fillStyle = "#1A1A22"; x.fillRect(8, 10, 4, 6); x.fillRect(20, 10, 4, 6); x.fillRect(11, 21, 10, 3); });
  for (const y of [0.63, 1.17, 1.62, 2.07]) for (const xx of [-0.33, 0, 0.33]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.3, 0.27), [M("#F8F8F4"), M("#F8F8F4"), M("#F08AB0"), M("#F8F8F4"), new THREE.MeshBasicMaterial({ map: yf }), M("#F8F8F4")]); m.position.set(xx, y, 0.25); m.rotation.y = 0; corps.add(m); }
  for (const y of [1.0, 1.45, 1.9]) boite(corps, M("#C8D0D4"), 1.0, 0.04, 0.8, 0, y, 0.05);
  const faces = { voit: faceObjet("#EEF2F4"), cri: faceObjet("#EEF2F4", { yeux: "grands", bouche: true }) }, fm = new THREE.MeshLambertMaterial({ map: faces.voit });
  const porte = new THREE.Group(); porte.position.set(-0.6, 1.45, 0.52); corps.add(porte);
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.08), [blanc, blanc, blanc, blanc, fm, blanc]); p.position.set(0.6, 0, 0.0); porte.add(p);
  boite(porte, M("#9AA0A6"), 0.08, 0.6, 0.1, 1.08, 0.1, 0.08);
  for (const s of [-1, 1]) { const j = new THREE.Group(); j.position.set(s * 0.32, 0.36, 0); g.add(j); boite(j, M("#8A9096"), 0.22, 0.36, 0.22, 0, -0.18, 0); boite(j, M("#5A6066"), 0.3, 0.1, 0.36, 0, -0.34, 0.05); }
  boite(corps, M("#F4F6FA"), 1.3, 0.25, 1.1, 0, 2.66, 0);
  return { g, corps, porte, fm, faces };
})();
// ---- the snowman Tom hides in: three blocks, a carrot, a scarf... Tom's red beanie and his trainers poking out
const BONHOMME = (() => {
  const g = new THREE.Group(); persos.add(g); const b = M("#F6F8FC");
  boite(g, b, 1.9, 1.5, 1.9, 0, 0.75, 0); boite(g, b, 1.45, 1.2, 1.45, 0, 2.1, 0);
  const tete = new THREE.Group(); tete.position.set(0, 3.15, 0); g.add(tete);
  const yeux = [toile2d(64, 32, (x, w, h) => { x.fillStyle = "#F6F8FC"; x.fillRect(0, 0, w, h); x.fillStyle = "#1A1A22"; x.fillRect(12, 8, 12, 12); x.fillRect(40, 8, 12, 12); }), toile2d(64, 32, (x, w, h) => { x.fillStyle = "#F6F8FC"; x.fillRect(0, 0, w, h); x.fillStyle = "#1A1A22"; x.fillRect(12, 14, 12, 3); x.fillRect(40, 14, 12, 3); })];
  const fm = new THREE.MeshLambertMaterial({ map: yeux[0] });
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 1.05), [b, b, b, b, fm, b]); tete.add(t);
  const nez = boite(tete, M("#F28A2A"), 0.16, 0.16, 0.6, 0, -0.1, 0.8);
  boite(tete, M("#E03A4A"), 1.14, 0.4, 1.14, 0, 0.66, 0); boite(tete, M("#F4F4F4"), 1.18, 0.12, 1.18, 0, 0.46, 0); boite(tete, M("#F4F4F4"), 0.3, 0.3, 0.3, 0, 1.0, 0);
  boite(g, M("#4A8CE0"), 1.55, 0.3, 1.55, 0, 2.65, 0); boite(g, M("#4A8CE0"), 0.3, 0.9, 0.12, 0.45, 2.2, 0.76);
  for (let i = 0; i < 3; i++) boite(g, M("#1A1A22"), 0.14, 0.14, 0.06, 0, 1.75 + i * 0.3, 0.74);
  for (const s of [-1, 1]) { const a = boite(g, M("#5A3E2A"), 1.2, 0.1, 0.1, s * 1.2, 2.3, 0); a.rotation.z = s * 0.4; }
  for (const s of [-1, 1]) { boite(g, M("#FFFFFF"), 0.56, 0.1, 0.8, s * 0.36, 0.05, 1.15); boite(g, M("#F26A1E"), 0.52, 0.28, 0.74, s * 0.36, 0.24, 1.12); boite(g, M("#FFFFFF"), 0.3, 0.05, 0.3, s * 0.36, 0.4, 1.25); }   // the trainers
  return { g, tete, fm, yeux };
})();
FRIGO.g.position.set(FRIGO_P[0], 0, FRIGO_P[1]);
BONHOMME.g.position.set(-6.5, 0, 9.5); BONHOMME.g.rotation.y = 0.5;
const BONHOMME_Q = { g: BONHOMME.g, tete: BONHOMME.tete };
// ---- the gym (x = 400): a treadmill, dumbbells, a mirror, a sign
const GY = 400;
const GYM = new THREE.Group(); st.plateau.add(GYM); GYM.position.set(GY, 0, 0);
const TAPIS = new THREE.Group(); GYM.add(TAPIS);
{ const g = GYM;
  plan(g, lam({ map: repete(toile2d(32, 32, (x, w, h) => { x.fillStyle = "#3A3E4A"; x.fillRect(0, 0, w, h); x.fillStyle = "#32363F"; x.fillRect(0, 0, 16, 16); x.fillRect(16, 16, 16, 16); }), 8, 13) }), 16, 28, 0, 0.01, 5, 0, -Math.PI / 2);
  const mur = M("#E8E4F0"); plan(g, mur, 16, 26, 0, 13, -5, 0); plan(g, mur, 28, 26, -6, 13, 8, Math.PI / 2); plan(g, mur, 28, 26, 6, 13, 8, -Math.PI / 2);
  boite(g, M(ROSE2), 16, 0.5, 0.1, 0, 1.2, -4.94);
  plan(g, new THREE.MeshBasicMaterial({ map: enseigne("SALLE DE SPORT", "#2A2E4A", "#FFD23F", 1024, 160, 104) }), 8, 1.25, 0, 8.9, -4.92);
  plan(g, new THREE.MeshBasicMaterial({ map: enseigne("BONNE ANNÉE 2027 !", "#FFFFFF", ROSE2, 1024, 128, 84) }), 5, 0.62, -3.0, 2.6, -4.92);
  for (const [x, z] of [[-4.4, -3.6], [-3.4, -3.6], [4.2, -3.6]]) { boite(g, M("#5A5E6A"), 0.12, 0.12, 0.9, x, 0.5, z); for (const s of [-1, 1]) boite(g, M("#2A2E3A"), 0.4, 0.4, 0.16, x, 0.5, z + s * 0.42); }
  boite(g, M("#2A2E3A"), 1.4, 0.1, 0.5, -3.9, 0.9, -3.6);
  const lum = new THREE.PointLight("#FFF2E0", 30, 20, 1.5); lum.position.set(0, 6, 1); g.add(lum);
  // the treadmill: base, belt, rails, console
  boite(TAPIS, M("#2A2E3A"), 2.6, 0.4, 5.0, 0, 0.2, 0); boite(TAPIS, M("#1A1A20"), 2.2, 0.05, 4.6, 0, 0.42, 0);
  for (const s of [-1, 1]) { boite(TAPIS, M("#8A9096"), 0.12, 1.9, 0.12, s * 1.2, 1.15, 2.2); boite(TAPIS, M("#8A9096"), 0.12, 0.12, 1.6, s * 1.2, 2.0, 1.5); }
  boite(TAPIS, M("#2A2E3A"), 2.6, 0.9, 0.3, 0, 2.3, 2.3);
  plan(TAPIS, new THREE.MeshBasicMaterial({ map: enseigne("2,0 km/h", "#0A1A12", "#7CFF8A", 256, 96, 52) }), 1.2, 0.45, 0, 2.35, 2.12, Math.PI);
  TAPIS.position.set(0, 0, -0.5); }
const TAPIS_BANDES = Array.from({ length: 8 }, (_, i) => boite(TAPIS, M("#3A3A44"), 2.2, 0.02, 0.12, 0, 0.45, -2.2 + i * 0.6));

// ---------------------------------------------------------------- the pink dragon: big, blocky, short arms, a polite voice
function faceDragon(mode) {
  return toile2d(160, 150, (x, w, h) => {
    x.fillStyle = ROSE; x.fillRect(0, 0, w, h); x.translate(0, 12);
    const oeil = (cx, cy) => {
      if (mode === "ferme") { x.fillStyle = "#3A1A2A"; x.fillRect(cx - 18, cy, 36, 5); return; }
      if (mode === "content") { x.fillStyle = "#3A1A2A"; x.fillRect(cx - 16, cy - 6, 32, 7); x.fillRect(cx - 20, cy, 7, 10); x.fillRect(cx + 13, cy, 7, 10); return; }
      const R = mode === "fixe" ? 22 : 18; x.fillStyle = "#FFFFFF"; x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      if (mode === "fixe") { x.fillStyle = "#FF2E8A"; x.fillRect(cx - R, cy - R, 2 * R, 4); x.fillRect(cx - R, cy + R - 4, 2 * R, 4); x.fillRect(cx - R, cy - R, 4, 2 * R); x.fillRect(cx + R - 4, cy - R, 4, 2 * R); x.fillStyle = "#1A1A22"; x.fillRect(cx - 3, cy - 3, 6, 6); }
      else if (mode === "triste") { x.fillStyle = "#1A1A22"; x.fillRect(cx - 7, cy - 2, 14, 16); x.fillStyle = ROSE; x.fillRect(cx - R, cy - R, 2 * R, R - 2); x.fillStyle = "#8ACCFF"; x.fillRect(cx + 8, cy + R, 6, 10); }
      else { x.fillStyle = "#1A1A22"; x.fillRect(cx - 7, cy - 9, 14, 18); x.fillStyle = "#FFFFFF"; x.fillRect(cx - 4, cy - 6, 4, 4); }
    };
    oeil(42, 34); oeil(118, 34);
    x.fillStyle = "#B03A78"; if (mode === "fixe") { x.fillRect(16, 6, 52, 6); x.fillRect(92, 6, 52, 6); } else if (mode === "triste") { x.fillRect(20, 12, 40, 5); x.fillRect(100, 12, 40, 5); } else { x.fillRect(22, 6, 40, 5); x.fillRect(98, 6, 40, 5); }
  });
}
const DRAGON = (() => {
  const g = new THREE.Group(); persos.add(g); const R = c => lam({ color: c, emissive: c, emissiveIntensity: 0.32 }); const rose = R(ROSE), fonce = R(ROSE2), ventre = R("#FFD6EA"), corne = R("#FFF4E0");
  const corps = new THREE.Group(); g.add(corps);
  boite(corps, rose, 2.6, 2.4, 3.6, 0, 2.6, -0.3); boite(corps, ventre, 2.0, 2.0, 0.2, 0, 2.5, 1.5);
  for (let i = 0; i < 5; i++) boite(corps, ventre, 1.6, 0.08, 0.22, 0, 1.8 + i * 0.36, 1.62);
  const cou = new THREE.Group(); cou.position.set(0, 3.5, 1.0); corps.add(cou); const c = boite(cou, rose, 1.2, 2.0, 1.2, 0, 0.9, 0.3); c.rotation.x = 0.35; boite(cou, ventre, 0.9, 1.6, 0.1, 0, 0.8, 0.9).rotation.x = 0.35;
  const tete = new THREE.Group(); tete.position.set(0, 1.9, 0.75); cou.add(tete);
  const faces = { normal: faceDragon("normal"), fixe: faceDragon("fixe"), triste: faceDragon("triste"), content: faceDragon("content"), ferme: faceDragon("ferme") };
  const fm = new THREE.MeshLambertMaterial({ map: faces.normal, emissive: "#FFFFFF", emissiveMap: faces.normal, emissiveIntensity: 0.32 });
  const crane = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.7, 1.6), [rose, rose, rose, rose, fm, rose]); crane.position.set(0, 0.35, 0); tete.add(crane);
  boite(tete, rose, 1.3, 0.55, 1.2, 0, -0.2, 1.3);
  for (const s of [-1, 1]) { boite(tete, M("#7A2A52"), 0.14, 0.12, 0.05, s * 0.3, -0.05, 1.92); }
  for (let i = 0; i < 4; i++) boite(tete, M("#FFFFFF"), 0.14, 0.18, 0.12, -0.42 + i * 0.28, -0.52, 1.75);
  const machoire = new THREE.Group(); machoire.position.set(0, -0.5, 0.4); tete.add(machoire);
  boite(machoire, rose, 1.2, 0.28, 1.5, 0, -0.14, 0.7); boite(machoire, M("#B83A6A"), 0.9, 0.04, 1.2, 0, 0.01, 0.7);
  for (let i = 0; i < 3; i++) boite(machoire, M("#FFFFFF"), 0.14, 0.16, 0.12, -0.3 + i * 0.3, 0.08, 1.35);
  for (const s of [-1, 1]) { const h = boite(tete, corne, 0.22, 0.8, 0.22, s * 0.55, 1.5, -0.4); h.rotation.set(-0.5, 0, -s * 0.3); const e = boite(tete, fonce, 0.1, 0.5, 0.6, s * 0.95, 0.7, -0.2); e.rotation.z = -s * 0.5; }
  for (let i = 0; i < 3; i++) boite(tete, fonce, 0.14, 0.3, 0.3, 0, 1.3 - i * 0.05, -0.3 - i * 0.4);
  // the gym kit: a headband and a towel (hidden until 1 January)
  const bandeau = new THREE.Group(); tete.add(bandeau); boite(bandeau, M("#FFFFFF"), 1.88, 0.24, 1.68, 0, 1.08, 0); boite(bandeau, M("#4AC8E0"), 1.9, 0.07, 1.7, 0, 1.08, 0);
  const serviette = boite(cou, M("#FFFFFF"), 1.5, 0.3, 1.5, 0, 0.2, 0.2); serviette.rotation.x = 0.35;
  // spines along the back and tail
  for (let i = 0; i < 4; i++) boite(corps, fonce, 0.2, 0.5, 0.5, 0, 4.0, 1.0 - i * 0.9);
  const queue = []; let parent = corps, off = [0, 2.0, -2.1];
  for (let i = 0; i < 5; i++) { const q = new THREE.Group(); q.position.set(...off); parent.add(q); const s = 1.2 - i * 0.2; boite(q, rose, s, s, 1.2, 0, 0, -0.6); boite(q, fonce, 0.16, 0.35, 0.4, 0, s / 2 + 0.1, -0.6); queue.push(q); parent = q; off = [0, 0, -1.15]; }
  boite(queue[4], fonce, 0.9, 0.1, 0.7, 0, 0, -1.3).rotation.y = Math.PI / 4;
  // legs, short arms, wings
  const jambes = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * 0.95, 1.6, -0.6); corps.add(j); boite(j, rose, 0.9, 1.3, 1.1, 0, -0.65, 0); boite(j, fonce, 1.0, 0.3, 1.4, 0, -1.45, 0.25); return j; });
  const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * 1.25, 3.0, 1.2); corps.add(b); boite(b, rose, 0.35, 0.8, 0.35, 0, -0.35, 0.1); for (let k = 0; k < 3; k++) boite(b, corne, 0.08, 0.16, 0.08, -0.1 + k * 0.1, -0.82, 0.2); return b; });
  const aileMat = new THREE.MeshLambertMaterial({ color: "#FFB0D8", emissive: "#FFB0D8", emissiveIntensity: 0.3, side: THREE.DoubleSide });
  const ailes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 1.1, 3.7, -0.9); corps.add(a); const b = new THREE.Group(); b.rotation.set(0.5, 0, 0); a.add(b); boite(b, fonce, 1.5, 0.16, 0.16, s * 0.75, 0.2, 0); const m = plan(b, aileMat, 1.5, 1.1, s * 0.75, -0.35, 0); m.rotation.set(Math.PI / 2, 0, 0); return a; });
  return { g, corps, cou, tete, machoire, fm, faces, jambes, bras, ailes, queue, bandeau, serviette };
})();
/** The dragon: position, look (normal, fixe, triste, content, ferme), talking, walking, wings, neck bend, arms. */
function animerDragon(t, o = {}) {
  const q = DRAGON; q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, 0); q.g.scale.setScalar(o.echelle || 1);
  const c = o.marche || 0, ph = t * (o.cadence || 5);
  q.jambes.forEach((j, i) => (j.rotation.x = 0.6 * Math.sin(ph + i * Math.PI) * c));
  q.corps.position.y = 0.12 * Math.abs(Math.cos(ph)) * c; q.corps.rotation.z = 0.04 * Math.sin(ph) * c;
  q.cou.rotation.set(o.penche || 0, o.couY || 0, 0); q.tete.rotation.set(o.teteX || 0, o.teteY || 0, o.teteZ || 0);
  q.machoire.rotation.x = o.parle ? 0.32 * Math.abs(Math.sin(t * 13)) : o.gueule || 0;
  const vol = o.ailes || 0; q.ailes.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * (0.7 + vol * 0.5 * Math.sin(t * 9))));
  q.queue.forEach((s, i) => (s.rotation.y = 0.18 * Math.sin(t * 2 + i * 0.7)));
  q.bras.forEach((b, i) => b.rotation.set(-0.3 + 0.1 * Math.sin(t * 2 + i), 0, 0));
  if (o.salut) q.bras[1].rotation.set(-2.4, 0, -0.3 + 0.35 * Math.sin(t * 8));
  if (o.dents) q.bras[1].rotation.set(-2.0, 0, 0.5);
  if (o.attrape) q.bras.forEach(b => b.rotation.set(-1.4, 0, 0));
  q.fm.map = q.fm.emissiveMap = q.faces[o.mode || "normal"];
  q.bandeau.visible = q.serviette.visible = !!o.sport;
}

// ---------------------------------------------------------------- where the heads are (the cameras frame them after the pose is set)
const _v = new THREE.Vector3();
function tete(q) { if (q === DRAGON) { q.g.updateMatrixWorld(true); q.tete.getWorldPosition(_v); return [_v.x, _v.y + 0.1, _v.z]; } q.g.updateMatrixWorld(true); q.tete.getWorldPosition(_v); return [_v.x, _v.y + 0.42 * q.g.scale.y, _v.z]; }
const devant = ry => [Math.sin(ry), Math.cos(ry)];
/** In front of the dragon's face, d metres along where it looks, a little to its left and below. */
const _q = new THREE.Quaternion(), _f = new THREE.Vector3();
const camDragon = (d0, d1 = d0, o = {}) => (u, t) => { const h = tete(DRAGON); DRAGON.tete.getWorldQuaternion(_q); _f.set(o.lat ?? 0.25, o.haut ?? 0.12, 1).normalize().applyQuaternion(_q); const d = lerp(d0, d1, doux(u));
  return { pos: [h[0] + _f.x * d, Math.max(0.8, h[1] + 0.3 + _f.y * d), h[2] + _f.z * d], cible: [h[0], h[1] + (o.cy ?? 0), h[2]], fov: o.fov || 56 }; };
/** In front of a character's face (q.g's facing), d metres away. */
const camPerso = (q, d0, d1 = d0, o = {}) => (u, t) => { const h = tete(q), [fx, fz] = devant(q.g.rotation.y + (o.dry || 0)), d = lerp(d0, d1, doux(u)), l = o.lat ?? 0.4;
  return { pos: [h[0] + fx * d + fz * l, h[1] + (o.dy ?? 0.25), h[2] + fz * d - fx * l], cible: [h[0], h[1] + (o.cy ?? -0.05), h[2]], fov: o.fov || 40 }; };
/** Over the victim's shoulder: the victim small in front, the whole dragon behind (it suits a tall frame). */
const camEpaule = (q, r0, r1 = r0, o = {}) => (u, t) => { const g = q.g.position, D = DRAGON.g.position, dx = D.x - g.x, dz = D.z - g.z, n = Math.hypot(dx, dz) || 1, r = lerp(r0, r1, doux(u)), c = (o.cote ?? 1) * (o.ecart ?? 1.7);
  return { pos: [g.x - dx / n * r - dz / n * c, o.y ?? 3.0, g.z - dz / n * r + dx / n * c], cible: [g.x + dx * 0.55, o.cy ?? 3.0, g.z + dz * 0.55], fov: o.fov || 52 }; };

// ---------------------------------------------------------------- timing helpers
function motsDe(id) { const sg = EP.SEG[id]; return sg ? sg.sentences.flatMap(s => s.words) : []; }
const parle = (id, t) => { const sg = EP.SEG[id]; if (!sg || t < sg.start || t > sg.next) return 0; for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return 1; return 0; };
const parleUn = (t, ...ids) => ids.some(id => parle(id, t));
const dans = (t, ...ids) => ids.some(id => EP.SEG[id] && t >= S(id) && t < E(id));
const huss = id => motsDe(id).filter(w => /^huss/i.test(w.w)).map(w => w.s);
const crie = (id, t) => huss(id).some(s => t >= s - 0.05 && t < s + 0.42);
const fe = id => { const p = EP.SEG[id].sentences.at(-1).words; return p.at(-1).e; };   // the end of the last word spoken
const ap = id => EP.SEG[id] ? EP.SEG[id].next : 0;   // the end of a segment's slot (its silence included)

// the key moments
const T_ = {};
function moments() {
  if (T_.ok) return T_;
  T_.demo = mot("trou", "Direct", 3) - 0.15;                  // the demo villager drops
  T_.boul = fe("b1") + 1.05;                                   // the baker drops
  T_.mam = mot("mamie2", "cligné", 3) + 0.15;                 // Mamie blinks and drops
  T_.pig = fe("p1") + 0.35;                                    // the pigeon drops
  T_.tom = fe("d8") + 0.5;                                    // the hole under Tom: he catches the edge
  T_.minuit = huss("s9")[0];
  T_.sort = S("minuit") + 0.3;                                // Tom climbs out
  T_.recrache = [0, 1, 2, 3].map(i => mot("retour", "recraché", 4) + 0.1 + i * 0.32);
  T_.ok = true; return T_;
}
/** y offset of someone dropping into a hole at t0 (0 above, then down and out of sight). */
const chute = (t, t0) => (t < t0 ? 0 : -6 * Math.pow(Math.min(1, (t - t0) / 0.55), 2));
/** The village clock, in minutes after 23:00 (60 = midnight), and the seconds left in the last ten. */
function horloge(t) {
  const m = moments();
  if (t < S("heure")) return null;
  if (t < S("boulanger")) return 0; if (t < S("mamie")) return 5; if (t < S("mamie2")) return 10;
  if (t < S("pigeon")) return lerp(10, 30, clamp((t - S("mamie2") - 0.4) / 1.6)); if (t < S("tom")) return 31;
  if (t < S("cache1")) return 45; if (t < S("cache2")) return 47; if (t < S("cache3")) return 52; if (t < S("compte")) return 56;
  if (t < m.minuit) return 59 + (1 - secondes(t) / 60); return 60;
}
function secondes(t) {
  const m = moments(), w = n => mot("final", n, 1);
  if (t < S("d6")) return 10; if (t >= m.minuit) return 0;
  const tr = w("Trois"), de = w("Deux"), un = w("Un");
  if (t < tr) return Math.min(9, Math.ceil(lerp(10, 3, clamp((t - S("d6")) / (tr - S("d6"))))));
  if (t < de) return 3; if (t < un) return 2; return 1;
}

// ---------------------------------------------------------------- the 3D frame at time t
function trouA(i, t, x, z, t0, t1, r = 0.9) {
  const o = TROUS[i]; const a = clamp((t - (t0 - 0.45)) / 0.4), b = t1 != null ? 1 - clamp((t - t1) / 0.5) : 1, s = doux(a) * b;
  o.visible = s > 0.01; o.position.set(x, 0.03, z); o.scale.setScalar(Math.max(0.01, s * r));
}
function scene3d(t) {
  const m = moments();
  nuit(); CHAUD.intensity = 40; dessineCadran(Math.round(((horloge(t) ?? 58) + 23 * 60)));
  [TOM, BOULANGER, MAMIE, ...VOISINS].forEach(q => (q.g.visible = false)); PIGEON.g.visible = false; TRICOT.visible = false; BAGUETTE.visible = false; FRIGO.g.visible = true; BONHOMME.g.visible = true; DRAGON.g.visible = false;
  TROUS.forEach(o => (o.visible = false)); GUIRLANDE.visible = false; BONNET_TOM.visible = true;
  const gym = t >= S("fin");
  // ---- the memory of last year: everyone in the square shouting at the clock
  if (t < S("dragon")) {
    const pos = [[-3, 3], [3.5, 2.5], [-5.5, 6], [5, 6.5], [-1, 7.5], [1.6, 5]];
    const ch = entre(t, S("c0") - 0.2, ap("c0") + 0.4);
    VOISINS.forEach((v, i) => { const [x, z] = pos[i]; jouer(v, t, { x, z, ry: Math.atan2(TOUR_P[0] - x, TOUR_P[1] - z) * 0.5 + Math.PI + 0.3 * Math.sin(i), bouche: ch && Math.sin(t * 6 + i) > -0.3 ? 2 : 0, brasLeves: ch && i % 2 === 1, mainBouche: ch && i % 2 === 0, teteX: -0.25 }); });
    jouer(BOULANGER, t, { x: -2.2, z: 9.5, ry: Math.PI, bouche: ch ? 2 : 0, brasLeves: ch });
    jouer(MAMIE, t, { x: 2.6, z: 9.0, ry: Math.PI, bouche: ch ? 2 : 0, mainBouche: ch });
    jouer(TOM, t, { x: 0.4, z: 4.0, ry: Math.PI, bouche: ch ? 2 : 0, mainBouche: ch, saut: ch ? 0.2 * Math.abs(Math.sin(t * 7)) : 0 });
  }
  // ---- the dragon on its mountain (intro to "pourquoi", d1)
  if (entre(t, S("dragon"), S("attaque")) || entre(t, S("pourquoi"), S("heure"))) {
    animerDragon(t, { x: CORNICHE[0], y: CORNICHE[1], z: CORNICHE[2], ry: 0, parle: parleUn(t, "d0", "d1"), salut: dans(t, "d0"), mode: dans(t, "d1") ? "content" : "normal", teteY: dans(t, "pourquoi") ? 0.3 * Math.sin(t) : 0 });
  }
  // ---- the demonstration: the dragon stares at a villager, a hole, he drops
  if (entre(t, S("attaque"), S("pourquoi"))) {
    const fixe = t >= mot("attaque", "regarde", 4) - 0.2;
    animerDragon(t, { x: 0, z: 22, ry: 0, mode: fixe ? "fixe" : "normal", penche: fixe ? 0.25 : 0, teteX: fixe ? 0.2 : 0 });
    jouer(VOISINS[0], t, { x: 0, y: chute(t, m.demo), z: 30, ry: Math.PI, face: fixe ? "surpris" : "normal", bouche: t >= m.demo - 0.3 ? 2 : 0, brasLeves: t >= m.demo });
    trouA(0, t, 0, 30, m.demo, ap("trou"));
  }
  // ---- 23:00: the dragon comes down into the village (walks up the north street)
  if (entre(t, S("heure"), S("boulanger"))) { const u = clamp((t - S("heure")) / (ap("heure") - S("heure"))); animerDragon(t, { x: 0, z: lerp(60, 20, u), ry: Math.PI, marche: 1, ailes: 0.3 }); }
  // ---- the baker in front of his shop
  if (entre(t, S("boulanger"), S("mamie"))) {
    const fixe = t >= fe("b1") + 0.05, y = chute(t, m.boul);
    jouer(BOULANGER, t, { x: -12.3, y, z: 1.5, ry: Math.PI / 2, bouche: parle("b1", t), face: fixe ? "surpris" : "normal", montre: !fixe && t < m.boul, brasLeves: t >= m.boul });
    BAGUETTE.visible = true; if (t < m.boul) { BAGUETTE.position.set(-12.3 + 0.55, 1.35 + y, 1.5 - 0.7); BAGUETTE.rotation.set(0, Math.PI / 2, 0.3); } else { const k = clamp((t - m.boul) / 0.4); BAGUETTE.position.set(-12.3 + 0.9, lerp(1.35, 0.1, k), 1.5 - 0.4 + 0.3 * k); BAGUETTE.rotation.set(0, Math.PI / 2 + 2 * k, Math.PI / 2 * k); }
    animerDragon(t, { x: -4.3, z: 1.5, ry: -Math.PI / 2, parle: false, mode: fixe ? "fixe" : "normal", penche: 0.3, teteX: 0.2 });
    trouA(0, t, -12.3, 1.5, m.boul, null);
  }
  // ---- Mamie on her bench, knitting, staring back
  if (entre(t, S("mamie"), S("pigeon"))) {
    const y = chute(t, m.mam), part = t >= m.mam;
    jouer(MAMIE, t, { x: BANC_P[0], y: -0.32 + y, z: BANC_P[1], ry: -Math.PI / 2, assis: !part, bouche: parle("m1", t), face: t >= mot("mamie2", "cligné", 3) - 0.1 && t < m.mam ? "dort" : "normal", brasLeves: part });
    if (!part) { MAMIE.bras[0].rotation.set(-1.0 + 0.15 * Math.sin(t * 8), 0, 0.4); MAMIE.bras[1].rotation.set(-1.0 - 0.15 * Math.sin(t * 8), 0, -0.4); }
    TRICOT.visible = true; TRICOT.position.set(BANC_P[0] - 0.7, part ? 0.75 : 0.85, BANC_P[1]); TRICOT.rotation.y = -Math.PI / 2 + 0.3;
    animerDragon(t, { x: 5.4, z: 6.2, ry: Math.PI / 2, mode: "fixe", penche: 0.3, teteX: 0.15 });
    trouA(0, t, BANC_P[0] - 0.3, BANC_P[1], m.mam, null, 1.1);
  }
  // ---- the pigeon on its bollard
  if (entre(t, S("pigeon"), S("tom"))) {
    const p = PIGEON, y = chute(t, m.pig); p.g.visible = true; p.g.position.set(BORNE_P[0], 1.0 + (t >= m.pig ? lerp(0, -1.0, clamp((t - m.pig) / 0.15)) + y : 0), BORNE_P[1]); p.g.rotation.y = Math.PI;
    const b = parle("p1", t); p.becB.rotation.x = b ? 0.35 * Math.abs(Math.sin(t * 20)) : 0; p.tete.rotation.x = b ? -0.15 : 0.1 * Math.sin(t * 3);
    p.ailes.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * (b || t >= m.pig ? 0.5 * Math.abs(Math.sin(t * 14)) : 0)));
    animerDragon(t, { x: 5.5, z: 2.6, ry: 0, mode: "fixe", penche: 0.5, teteX: 0.3 });
    trouA(0, t, BORNE_P[0] + 0.2, BORNE_P[1] + 0.6, m.pig, null, 0.9);
  }
  // ---- Tom
  if (entre(t, S("tom"), S("cache1"))) jouer(TOM, t, { x: 9.2, z: 13.2, ry: -2.4, bouche: parle("t1", t), face: dans(t, "tom") ? "surpris" : "normal", teteY: dans(t, "tom") ? 0.4 * Math.sin(t * 2.5) : 0 });
  // snowman: Tom inside (the snowman blinks, the trainers), the dragon leans in
  BONHOMME.fm.map = BONHOMME.yeux[entre(t, S("cache1"), ap("d3")) && (Math.sin(t * 2.3) > 0.93 || dans(t, "t2")) ? 1 : 0];
  BONHOMME.tete.rotation.y = 0; BONHOMME.tete.children[1].visible = true;
  const bonnetSurBonhomme = t >= S("cache1") - 0.2;   // from then on, Tom's beanie stays on the snowman (he forgot it)
  BONHOMME.tete.children.slice(2, 5).forEach(c => (c.visible = bonnetSurBonhomme));
  if (entre(t, S("cache1"), S("cache2"))) {
    const part = false, k = 0;   // he stays put: the camera is tied to his face, a turn would swing it through a house
    animerDragon(t, { cache: t < S("d2") - 0.05, x: -2.9 + (part ? 4 * k : 0), z: 16.1 + (part ? 3 * k : 0), ry: part ? Math.PI + 0.5 - 2.6 * k : Math.PI + 0.5, parle: parleUn(t, "d2", "d3"), penche: part ? 0 : 0.55, teteX: part ? 0 : 0.35, marche: part ? 1 : 0, mode: dans(t, "t2") ? "normal" : "normal" });
    if (dans(t, "t2")) BONHOMME.tete.position.y = 3.15 + 0.03 * Math.sin(t * 30); else BONHOMME.tete.position.y = 3.15;
  }
  // fridge: Tom opens the door, full of yoghurts
  if (entre(t, S("cache2"), S("cache3"))) {
    const ouvre = t >= mot("cache2", "frigo", 3) + 0.2, k = clamp((t - mot("cache2", "frigo", 3) - 0.2) / 0.4), fermeK = clamp((t - E("t3") - 0.1) / 0.3);
    FRIGO.porte.rotation.y = -1.9 * doux(k) * (1 - fermeK);
    FRIGO.fm.map = parle("f1", t) && Math.sin(t * 20) > -0.2 ? FRIGO.faces.cri : FRIGO.faces.voit;
    jouer(TOM, t, { x: FRIGO_P[0] + 1.5, z: FRIGO_P[1] + 1.5, ry: -2.4, bouche: parle("t3", t) ? 2 : 0, face: dans(t, "f1", "t3") ? "surpris" : "normal", montre: !ouvre || k < 1, teteY: t >= S("t3") - 0.05 ? 0.8 : 0 });
    BONNET_TOM.visible = false;
  } else FRIGO.porte.rotation.y = 0;
  // the tree: Tom wrapped in a garland, a star on his head, holding his breath
  const tomSapin = [SAPIN_P[0] + 3.7, SAPIN_P[1] + 2.6];
  if (entre(t, S("cache3"), S("compte"))) {
    jouer(TOM, t, { x: tomSapin[0], z: tomSapin[1], ry: 0.35, branches: true, face: t >= mot("cache3", "respire", 6) - 0.2 && !dans(t, "t4") ? "joues" : "normal", bouche: parle("t4", t) });
    GUIRLANDE.visible = true; BONNET_TOM.visible = false;
    const renifle = dans(t, "d4", "d5");
    animerDragon(t, { cache: t < S("d4") - 0.05, x: tomSapin[0] + 2.7, z: tomSapin[1] + 7.5, ry: Math.PI + 0.35, parle: parleUn(t, "d4", "d5"), penche: 0.5, teteX: 0.3 + (renifle ? 0.08 * Math.sin(t * 14) : 0), mode: dans(t, "d5") ? "content" : "normal" });
  }
  // the end of the countdown: found, the teeth trick, the stare, the hole, the huss
  if (entre(t, S("compte"), S("minuit"))) {
    const dents = t >= S("d7") - 0.1 && t < S("d8") - 0.2, fixe = t >= S("d8") + 0.1, hang = t >= m.tom;
    const ty = hang ? Math.max(-1.95, chute(t, m.tom)) : 0, cri = crie("s9", t);
    jouer(TOM, t, { x: tomSapin[0], y: ty, z: tomSapin[1], ry: 0.35, face: hang ? "surpris" : dans(t, "d6") ? "surpris" : "normal", bouche: cri ? 2 : parle("t5", t), montre: dans(t, "t5"), accroche: hang, saut: dans(t, "d6") ? 0.15 : 0 });
    if (t < S("d6")) { GUIRLANDE.visible = true; jouer(TOM, t, { x: tomSapin[0], z: tomSapin[1], ry: 0.35, branches: true, face: "joues" }); }
    BONNET_TOM.visible = false;
    const vers = dents ? -1.45 : Math.PI - 0.15;
    animerDragon(t, { x: tomSapin[0] + 2.7, z: tomSapin[1] + 7.5, ry: dents ? -1.4 : Math.PI + 0.35, parle: parleUn(t, "d6", "d7", "d8"), penche: dents ? 0.2 : 0.45, teteX: dents ? 0.0 : 0.3, gueule: dents ? 0.45 : 0, dents, mode: fixe ? "fixe" : "normal", attrape: dans(t, "d6") });
    void vers;
    trouA(1, t, tomSapin[0], tomSapin[1], m.tom, null, 1.0);
  }
  // ---- midnight: Tom climbs out, the holes give everyone back, all shout the huss
  if (t >= S("minuit") && !gym) {
    const k = clamp((t - m.sort) / 0.6), cri = crie("c1", t);
    jouer(TOM, t, { x: tomSapin[0], y: lerp(-1.95, 0, doux(k)) + (k >= 1 && t > S("retour") ? 0.2 * Math.abs(Math.sin(t * 7)) : 0), z: tomSapin[1] + 0.6 * doux(k), ry: 0.35, accroche: k < 1, brasLeves: k >= 1, bouche: cri ? 2 : t > S("retour") ? 1 : 0, face: "normal" });
    trouA(1, t, tomSapin[0], tomSapin[1], m.tom, m.sort + 0.3, 1.0); BONNET_TOM.visible = false;
    const ressort = [[BOULANGER, -2.2, 2.4], [MAMIE, -1.0, 5.0], [VOISINS[0], 1.8, 5.8], [null, 0.4, 7.4]];
    ressort.forEach(([q, x, z], i) => { const t0 = m.recrache[i], u = clamp((t - t0) / 0.6); if (t < t0 - 0.5) return;
      trouA(2 + i, t, x, z, t0, t0 + 0.7, 0.95); if (t < t0) return; const y = 3.0 * Math.sin(u * Math.PI) - (u < 1 ? 0 : 0);
      if (q) jouer(q, t, { x, y: Math.max(0, y) + (u >= 1 && cri ? 0.15 * Math.abs(Math.sin(t * 7 + i)) : 0), z, ry: Math.atan2(0.5 - x, 14 - z), brasLeves: u < 1 || cri, bouche: cri ? 2 : 1, face: u < 1 ? "surpris" : "normal" });
      else { PIGEON.g.visible = true; PIGEON.g.position.set(x, Math.max(0, y) + 0.05, z); PIGEON.g.rotation.y = 0.5; PIGEON.ailes.forEach((a, j) => (a.rotation.z = (j ? -1 : 1) * 0.5 * Math.abs(Math.sin(t * 14)))); } });
    // the dragon, beaten, sitting by the tree
    animerDragon(t, { x: 8.0, z: 4.5, ry: -2.2, mode: t >= S("d9") - 0.3 ? "triste" : "fixe", parle: parle("d9", t), penche: t >= S("d9") ? 0.1 : 0.45, teteX: t >= S("d9") ? 0.45 : 0.3 });
  }
  // ---- the gym: the dragon on the treadmill, Tom at the door
  if (gym) {
    animerDragon(t, { x: GY, y: 0.45, z: -0.9, ry: 0, marche: 1, cadence: 4, sport: true, mode: dans(t, "w1") ? "triste" : "ferme", parle: parle("w1", t), ailes: 0, penche: 0.1, teteX: 0.2 });
    DRAGON.g.rotation.y = 0; TAPIS_BANDES.forEach((b, i) => (b.position.z = -2.2 + ((i * 0.6 + t * 1.2) % 4.8)));
    jouer(TOM, t, { cache: t < S("t6") - 0.05, x: GY + 3.4, z: 3.2, ry: -0.9, salut: dans(t, "t6") || t > E("t6"), bouche: parle("t6", t) });
  }
  // the snow follows the camera's area
  neigeTombe(t, gym ? 9999 : 0, gym ? 9999 : 0);
}

// ---------------------------------------------------------------- camera (shots joined by a short dissolve)
const tampon = Object.assign(document.createElement("canvas"), { width: W, height: H });
const glisse = (a, b = a) => u => { const k = doux(u); return { fov: lerp(a.fov ?? 60, b.fov ?? a.fov ?? 60, k), pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), cible: a.cible.map((v, i) => lerp(v, b.cible[i], k)) }; };
const P = (t0, cam) => ({ t0, cam });
const fixe = (pos, cible, fov = 48) => () => ({ pos, cible, fov });
function prise(t, p, fin) { scene3d(t); const c = p.cam(clamp((t - p.t0) / Math.max(0.01, fin - p.t0)), t); st.tourner(ctx, 0, 0, W, H, { fov: c.fov ?? 60, pos: c.pos, cible: c.cible, filtre: FILTRE }); }
function filmer(t, liste, fin) {
  let i = 0; while (i + 1 < liste.length && t >= liste[i + 1].t0) i++;
  const bout = j => (j + 1 < liste.length ? liste[j + 1].t0 : fin), d = t - liste[i].t0;
  if (i > 0 && d < 0.18) { prise(t, liste[i - 1], bout(i - 1) + 0.18); tampon.getContext("2d").drawImage(cv, 0, 0); fondNoir(); prise(t, liste[i], bout(i)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - d / 0.18; ctx.drawImage(tampon, 0, 0); ctx.restore(); }
  else prise(t, liste[i], bout(i));
  let g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, "rgba(10,14,30,.7)"); g.addColorStop(1, "rgba(10,14,30,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 700);
  g = ctx.createLinearGradient(0, 1150, 0, H); g.addColorStop(0, "rgba(10,14,30,0)"); g.addColorStop(1, "rgba(10,14,30,.75)"); ctx.fillStyle = g; ctx.fillRect(0, 1150, W, H - 1150);
}

// ---------------------------------------------------------------- 2D: the village clock, the countdown, notes, the huss, confetti
function pendule(t) {
  const h = horloge(t); if (h == null || t >= S("fin")) return;
  const m = moments(), x = CX, y = 205;
  let txt; if (h >= 60) txt = "00:00"; else if (t >= S("compte")) txt = "23:59:" + String(60 - secondes(t)).padStart(2, "0"); else { const mm = Math.floor(h); txt = "23:" + String(mm).padStart(2, "0"); }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(10,14,30,.66)"; ctx.beginPath(); ctx.roundRect(-190, -52, 380, 104, 30); ctx.fill();
  ctx.restore();
  ecrire(txt, x, y + 4, 76, { couleur: t >= m.minuit ? VERT : t >= S("compte") ? "#FF8A8A" : "#FFFFFF", contour: false });
}
function compteARebours(t) {
  const m = moments(); if (t < S("d6") || t >= m.minuit + 0.1) return;
  const s = secondes(t); if (s <= 0) return;
  const debut = (() => { let a = t; while (a > S("compte") && secondes(a - 0.02) === s) a -= 0.02; return a; })();
  const u = clamp((t - debut) / 0.35), k = 1.25 - 0.25 * doux(u);
  ctx.save(); ctx.translate(CX, 1290); ctx.scale(k, k); ecrire(String(s), 0, 0, s <= 3 ? 300 : 220, { couleur: s <= 3 ? "#FF8A8A" : "#FFFFFF", alpha: 0.92 }); ctx.restore();
}
function resolution(t) {
  const a = mot("pourquoi", "résolution", 5) - 0.1, b = S("d1") + 0.2, p = sort(t, a, 0.5), q = va(t, b, 0.35);
  if (p <= 0 || q >= 1) return;
  ctx.save(); ctx.globalAlpha = p * (1 - q); ctx.translate(CX, 1190 + (1 - p) * 60); ctx.rotate(-0.04);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-370 + 12, -230 + 16, 740, 460);
  ctx.fillStyle = "#FFFDF4"; ctx.fillRect(-370, -230, 740, 460);
  ctx.strokeStyle = "rgba(90,140,220,.35)"; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-340, -130 + i * 80); ctx.lineTo(340, -130 + i * 80); ctx.stroke(); }
  ctx.restore();
  const L = [["RÉSOLUTIONS 2027", "#C83A4A", 70], ["1. ALLER À LA", "#1E2A50", 70], ["SALLE DE SPORT", "#1E2A50", 70]];
  L.forEach(([s, c, z], i) => ecrire(s, CX + 10, 1060 + i * 110 + (1 - p) * 60, ajuste(s, z, 640), { couleur: c, contour: false, alpha: p * (1 - q) }));
}
const pop = (t, t0, d = 0.6) => { const u = (t - t0) / d; return u < 0 || u > 1 ? 0 : u; };
function hussPop(t, t0, txt, x, y, taille, couleur, o = {}) {
  const u = pop(t, t0, o.d || 0.7); if (!u) return;
  const s = 1 + 0.22 * Math.sin(Math.min(1, u * 3) * Math.PI), al = (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3) * (o.alpha ?? 1), tr = o.tremble ? 8 * Math.sin(t * 60) * (1 - u) : 0;
  const tl = ajuste(txt, taille, o.largeur || 620);
  ctx.save(); ctx.translate(x + tr, y - 70 * u); ctx.rotate(o.rot ?? 0.1 * Math.sin(t0 * 3.7)); ctx.scale(s, s);
  ecrire(txt, 0, 0, tl, { couleur, alpha: al }); ctx.restore();
}
const CONF = (() => { const r = rng(77); return Array.from({ length: 90 }, () => ({ x: r() * 1000 + 40, v: 160 + r() * 200, d: r() * 2, c: ["#FF5A5A", JAUNE, "#5AC8FF", ROSE, VERT][Math.floor(r() * 5)], w: 14 + r() * 12, ph: r() * TAU })); })();
function confettis(t, t0, t1) {
  if (t < t0 || t > t1) return; const a = Math.min(1, (t1 - t) / 0.6);
  for (const c of CONF) { const u = t - t0 - c.d; if (u < 0) continue; const y = 120 + u * c.v; if (y > 1680) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.min(ZONE.x1, c.x + 30 * Math.sin(u * 2 + c.ph)), y); ctx.rotate(u * 3 + c.ph); ctx.fillStyle = c.c; ctx.fillRect(-c.w / 2, -c.w / 4, c.w, c.w / 2); ctx.restore(); }
}
/** The stare: two pink beams of "lines" from the dragon's eyes, soft (no flash), while a hole opens. */
function regard(t, a, b) {
  const k = Math.min(clamp((t - a) / 0.3), clamp((b - t) / 0.3)); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = 0.45 * k; ctx.strokeStyle = ROSE; ctx.lineWidth = 8;
  for (let i = 0; i < 4; i++) { const r = 160 + ((t * 260 + i * 120) % 480); ctx.beginPath(); ctx.arc(CX, 960, r, 0, TAU); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- the scene
const REPLIQUES = [["p1", "pigeon"], ["f1", "frigo"], ["w1", "dragon"]];
const TRAD = { p1: "« J'AI RIEN FAIT, MOI. »", f1: "« COMPLET. LES YAOURTS SE CACHENT AUSSI. »", w1: "« J'AI MAL PARTOUT. »" };
const NOMS = { pigeon: "LE PIGEON :", frigo: "LE FRIGO :", dragon: "LE DRAGON :" };
scene("tout", {
  dessin(t) {
    const m = moments(), C = CORNICHE, tS = [SAPIN_P[0] + 3.7, SAPIN_P[1] + 2.6];
    const z = (f, ...r) => f(...r);
    filmer(t, [
      P(-1, glisse({ pos: [0, 46, 95], cible: [0, 2, 0], fov: 46 }, { pos: [0, 16, 34], cible: [0, 4, -4], fov: 50 })),
      P(S("regle") - 0.05, glisse({ pos: [-1.0, 4.2, 12.4], cible: [3, 5.5, -10], fov: 56 }, { pos: [-0.6, 4.0, 11.6], cible: [5, 7.5, -12], fov: 54 })),
      P(S("c0") - 0.1, glisse({ pos: [7, 1.4, -7], cible: [0, 2.6, 5], fov: 54 }, { pos: [6.4, 1.3, -6.2], cible: [0, 2.8, 5], fov: 54 })),
      P(S("regle2") - 0.05, glisse({ pos: [4, 4, 4], cible: [TOUR_P[0], 11.4, TOUR_P[1]], fov: 36 }, { pos: [4.5, 4.5, 2], cible: [TOUR_P[0], 11.4, TOUR_P[1]], fov: 30 })),
      P(S("dragon") - 0.05, glisse({ pos: [C[0] + 26, C[1] - 4, C[2] + 80], cible: [C[0], C[1] - 4, C[2]], fov: 40 }, { pos: [C[0] + 8, C[1] + 9, C[2] + 30], cible: [C[0], C[1] + 4, C[2]], fov: 34 })),
      P(S("d0") - 0.08, z(camDragon, 6.4, 5.8)),
      P(S("attaque") - 0.05, z(camEpaule, VOISINS[0], 4.6, 4.2)),
      P(mot("attaque", "regarde", 4) - 0.25, z(camDragon, 5.4, 4.4, { lat: 0.05 })),
      P(mot("attaque", "Longtemps", 6) - 0.1, z(camPerso, VOISINS[0], 4.2, 3.4)),
      P(S("trou") - 0.05, glisse({ pos: [4.4, 4.6, 35.6], cible: [0, 0.8, 30], fov: 48 }, { pos: [4.0, 5.2, 35.0], cible: [0, 0.4, 30], fov: 48 })),
      P(S("pourquoi") - 0.05, z(camDragon, 8.0, 7.2, { lat: -0.4, cy: -1.6 })),
      P(S("d1") - 0.08, z(camDragon, 6.2, 5.6)),
      P(S("heure") - 0.05, (u, t) => { const zz = lerp(60, 20, clamp((t - S("heure")) / (ap("heure") - S("heure")))); return { pos: [3.6, 1.4, zz - 12], cible: [0, 4.5, zz], fov: 54 }; }),
      P(S("boulanger") - 0.05, z(camEpaule, BOULANGER, 3.8, 3.4)),
      P(S("b1") - 0.05, z(camPerso, BOULANGER, 5.0, 4.4, { dry: 0.35, cy: -0.2 })),
      P(fe("b1") + 0.08, z(camDragon, 5.2, 4.4, { lat: 0.05 })),
      P(m.boul - 0.3, glisse({ pos: [-8.0, 4.6, 6.6], cible: [-12.3, 0.6, 1.5], fov: 44 }, { pos: [-8.4, 5.0, 6.0], cible: [-12.3, 0.3, 1.5], fov: 44 })),
      P(S("mamie") - 0.05, z(camEpaule, MAMIE, 3.0, 2.8, { cote: -1 })),
      P(S("m1") - 0.05, z(camPerso, MAMIE, 4.4, 3.8, { dry: 0.3, cy: -0.25 })),
      P(S("mamie2") - 0.05, z(camDragon, 5.2, 4.4, { lat: 0.05 })),
      P(mot("mamie2", "Puis", 3) - 0.1, z(camPerso, MAMIE, 3.4, 3.0, { dry: 0.15 })),
      P(m.mam - 0.25, glisse({ pos: [9.0, 4.6, 10.8], cible: [BANC_P[0], 0.5, BANC_P[1]], fov: 44 }, { pos: [9.3, 5.0, 10.4], cible: [BANC_P[0], 0.3, BANC_P[1]], fov: 44 })),
      P(S("pigeon") - 0.05, z(camEpaule, PIGEON_Q, 3.4, 3.0, { ecart: 1.2, y: 2.4 })),
      P(S("p1") - 0.05, glisse({ pos: [7.3, 2.0, 7.2], cible: [BORNE_P[0], 1.5, BORNE_P[1]], fov: 40 }, { pos: [7.1, 1.9, 7.6], cible: [BORNE_P[0], 1.5, BORNE_P[1]], fov: 38 })),
      P(m.pig - 0.35, glisse({ pos: [8.4, 3.4, 14.0], cible: [BORNE_P[0], 0.8, BORNE_P[1]], fov: 44 }, { pos: [8.6, 3.6, 14.4], cible: [BORNE_P[0], 0.6, BORNE_P[1]], fov: 44 })),
      P(S("tom") - 0.05, z(camPerso, TOM, 7.0, 6.0, { dry: 0.35, cy: -0.8 })),
      P(S("t1") - 0.05, z(camPerso, TOM, 4.4, 3.6, { cy: -0.2 })),
      P(S("cache1") - 0.05, glisse({ pos: [-1.0, 2.8, 16.5], cible: [-6.5, 2.0, 9.5], fov: 46 }, { pos: [-1.4, 2.6, 15.6], cible: [-6.5, 2.0, 9.5], fov: 44 })),
      P(S("d2") - 0.05, z(camEpaule, BONHOMME_Q, 4.6, 4.0, { y: 3.6, ecart: 2.2 })),
      P(mot("d2", "baskets", 6) - 0.4, glisse({ pos: [-4.2, 1.5, 13.7], cible: [-6.1, 0.75, 10.3], fov: 44 }, { pos: [-4.5, 1.3, 13.0], cible: [-6.1, 0.6, 10.3], fov: 42 })),
      P(S("t2") - 0.05, z(camPerso, BONHOMME_Q, 4.6, 4.2, { dry: -0.55, cy: -0.6 })),
      P(S("d3") - 0.05, z(camDragon, 6.0, 6.0)),
      P(S("cache2") - 0.05, glisse({ pos: [FRIGO_P[0] - 2.4, 2.4, FRIGO_P[1] + 6.4], cible: [FRIGO_P[0] + 0.5, 1.6, FRIGO_P[1] + 0.6], fov: 46 }, { pos: [FRIGO_P[0] - 2.2, 2.3, FRIGO_P[1] + 5.8], cible: [FRIGO_P[0] + 0.5, 1.6, FRIGO_P[1] + 0.6], fov: 44 })),
      P(S("f1") - 0.05, glisse({ pos: [FRIGO_P[0] + 0.2, 2.1, FRIGO_P[1] + 5.0], cible: [FRIGO_P[0], 1.95, FRIGO_P[1]], fov: 40 }, { pos: [FRIGO_P[0] + 0.2, 2.1, FRIGO_P[1] + 4.3], cible: [FRIGO_P[0], 1.9, FRIGO_P[1]], fov: 40 })),
      P(S("t3") - 0.05, z(camPerso, TOM, 4.0, 3.6, { dry: 1.2, cy: -0.1 })),
      P(S("cache3") - 0.05, glisse({ pos: [6.0, 4.0, 13], cible: [1.6, 4.0, -4], fov: 50 }, { pos: [5.6, 3.4, 9.4], cible: [2.6, 2.6, -3.0], fov: 48 })),
      P(mot("cache3", "respire", 5) - 0.2, z(camPerso, TOM, 5.4, 4.4, { dy: 0.4, cy: -0.6 })),
      P(S("d4") - 0.05, z(camDragon, 5.4, 4.9)),
      P(S("t4") - 0.05, z(camPerso, TOM, 4.0, 3.7, { dry: 0.15, cy: -0.2 })),
      P(S("d5") - 0.05, z(camDragon, 5.4, 6.0, { lat: -0.35 })),
      P(S("compte") - 0.05, glisse({ pos: [TOUR_P[0] - 6, 6, TOUR_P[1] + 16], cible: [TOUR_P[0], 11.4, TOUR_P[1]], fov: 34 }, { pos: [TOUR_P[0] - 5, 7, TOUR_P[1] + 13], cible: [TOUR_P[0], 11.4, TOUR_P[1]], fov: 30 })),
      P(S("d6") - 0.08, z(camDragon, 5.4, 4.8, { lat: 0.1 })),
      P(S("t5") - 0.05, z(camPerso, TOM, 4.4, 4.0, { cy: -0.3 })),
      P(S("d7") - 0.08, z(camDragon, 6.0, 5.4, { lat: 0.45 })),
      P(S("d8") - 0.08, z(camDragon, 5.2, 4.4, { lat: 0.05 })),
      P(m.tom - 0.3, glisse({ pos: [tS[0] + 0.4, 3.0, tS[1] + 5.0], cible: [tS[0], 0.1, tS[1]], fov: 50 }, { pos: [tS[0] + 0.3, 2.5, tS[1] + 4.4], cible: [tS[0], 0.0, tS[1]], fov: 50 })),
      P(S("s9") - 0.08, glisse({ pos: [tS[0] + 1.2, 1.3, tS[1] + 3.8], cible: [tS[0], 1.0, tS[1]], fov: 50 }, { pos: [tS[0] + 1.0, 1.1, tS[1] + 3.2], cible: [tS[0], 1.0, tS[1]], fov: 52 })),
      P(S("minuit") - 0.05, glisse({ pos: [TOUR_P[0] - 8, 3, TOUR_P[1] + 18], cible: [TOUR_P[0] - 2, 9, TOUR_P[1]], fov: 46 }, { pos: [TOUR_P[0] - 9, 2.6, TOUR_P[1] + 20], cible: [TOUR_P[0] - 3, 8, TOUR_P[1]], fov: 48 })),
      P(S("retour") - 0.05, glisse({ pos: [0.5, 5.6, 12.6], cible: [0.4, 1.0, 3.6], fov: 62 }, { pos: [0.5, 5.0, 12.4], cible: [0.4, 1.4, 3.6], fov: 62 })),
      P(S("c1") - 0.08, glisse({ pos: [0.5, 1.8, 12.6], cible: [0.4, 2.5, 2], fov: 60 }, { pos: [0.5, 1.6, 11.9], cible: [0.4, 2.6, 2], fov: 60 })),
      P(S("d9") - 0.08, z(camDragon, 6.2, 5.6)),
      P(S("fin") - 0.05, glisse({ pos: [GY + 3.6, 4.6, 14], cible: [GY, 5.2, -0.6], fov: 54 }, { pos: [GY + 3.0, 4.4, 12.6], cible: [GY, 5.0, -0.6], fov: 54 })),
      P(S("w1") - 0.08, z(camDragon, 6.0, 5.6)),
      P(S("t6") - 0.05, glisse({ pos: [GY - 1.4, 2.6, 8.4], cible: [GY + 3.0, 2.2, 3.0], fov: 46 }, { pos: [GY - 1.8, 3.4, 9.6], cible: [GY + 1.0, 3.2, 1.0], fov: 52 })),
    ], EP.DUREE);
    // the stares (soft rings), the huss on screen, confetti
    regard(t, mot("attaque", "regarde", 4) - 0.1, m.demo + 0.2); regard(t, fe("b1") + 0.05, m.boul + 0.1); regard(t, fe("d8") - 0.35, m.tom + 0.15);
    const hs = id => huss(id)[0];
    hussPop(t, hs("c0"), "HUSS HUSS HUSS !", CX, 1000, 120, "#FFFFFF");
    hussPop(t, hs("s9"), "HUSS HUSS HUSS !", CX, 640, 170, JAUNE, { tremble: true, d: 0.9, largeur: 660, rot: -0.04 }); hussPop(t, huss("s9")[3] ?? hs("s9") + 0.9, "HUSS HUSS HUSS !", CX, 560, 170, JAUNE, { tremble: true, d: 0.9, largeur: 660, rot: 0.04 });
    huss("c1").concat(huss("c1").map(x => x + 0.33)).forEach((t0, i) => hussPop(t, t0, "HUSS", CX + [-170, 160, -100, 180, 20, -180, 130, -50][i % 8], 900 + [0, 160, 300, -60, 220, 120, 360, 60][i % 8], 80 + (i % 3) * 16, ["#FFFFFF", JAUNE, ROSE, "#9AD8FF"][i % 4], { d: 0.8 }));
    confettis(t, m.minuit + 0.4, S("d9") + 0.6); confettis(t, S("c0") - 0.1, ap("c0") + 0.6);
    const fin = va(t, EP.T.duration - 2.6, 0.6); if (fin > 0) { ctx.fillStyle = `rgba(10,14,30,${0.85 * fin})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const fin = EP.T.duration - 2.5, E2 = id => E(id) - 0.3, m = moments();
    pendule(t); compteARebours(t); resolution(t);
    if (t < S("dragon") && t >= S("regle") + 0.3) texte("L'AN DERNIER", CX, 590, 56, t, S("regle") + 0.3, { fin: S("dragon") - 0.3, couleur: "#9AD8FF" });
    if (entre(t, S("attaque"), S("pourquoi"))) texte("DÉMONSTRATION", CX, 590, 56, t, S("attaque") + 0.3, { fin: S("pourquoi") - 0.3, couleur: ROSE });
    const nar = (id, l1, l2, m1, m2, o = {}) => { texte(l1, CX, 360, ajuste(l1, 92), t, mot(id, m1, 0.5) - 0.2, { fin: o.fin1 ?? E2(id) }); if (l2) texte(l2, CX, 470, ajuste(l2, 82), t, mot(id, m2, 1.5) - 0.2, { couleur: o.c2 || JAUNE, fin: E2(id) }); };
    nar("intro", "TCHIKIBRLAND", "IL NE S'Y PASSE JAMAIS RIEN", "Voici", "jamais");
    nar("regle", "LE 31 DÉCEMBRE À MINUIT", "ON NE DIT PAS BONNE ANNÉE…", "trente", "dit");
    nar("regle2", "PAS DE HUSS ?", "PAS DE NOUVELLE ANNÉE.", "Pas", "nouvelle");
    nar("dragon", "LE PROBLÈME…", "LE DRAGON DE LA MONTAGNE", "problème", "dragon", { c2: ROSE });
    nar("attaque", "IL TE REGARDE DANS LES YEUX.", "LONGTEMPS.", "regarde", "Longtemps");
    nar("trou", "UN TROU S'OUVRE…", "DIRECT AU 2 JANVIER.", "trou", "Direct");
    nar("heure", "31 DÉCEMBRE, 23 H", "LE DRAGON ARRIVE", "heures", "dragon", { c2: ROSE });
    nar("boulanger", "1. LE BOULANGER", null, "Premier");
    nar("mamie", "2. MAMIE JOSETTE", null, "Mamie");
    nar("mamie2", "ELLE A TENU 20 MINUTES.", "PUIS ELLE A CLIGNÉ.", "Elle", "Puis");
    nar("pigeon", "3. MÊME LE PIGEON", null, "Même");
    nar("tom", "23 H 45. IL NE RESTE QUE…", "TOM.", "reste", "Tom");
    nar("cache1", "CACHETTE N° 1 :", "LE BONHOMME DE NEIGE", "Cachette", "bonhomme");
    nar("cache2", "CACHETTE N° 2 :", "LE VIEUX FRIGO", "Cachette", "frigo");
    nar("cache3", "CACHETTE N° 3 :", "LE GRAND SAPIN", "Cachette", "sapin");
    nar("compte", "MINUIT MOINS", "10 SECONDES", "Minuit", "dix", { c2: "#FF8A8A" });
    nar("minuit", "MINUIT.", "BONNE ANNÉE 2027 !", "Minuit", "année", { c2: VERT });
    nar("retour", "TOUS LES TROUS", "RECRACHENT LES HABITANTS", "tous", "recraché");
    nar("fin", "1ER JANVIER :", "UN NOUVEAU CLIENT", "premier", "nouveau", { c2: ROSE });
    // the spoken lines
    const lui = (id, qui, l1, l2, c = "#FFFFFF") => { const a = S(id) + 0.05, b = E2(id); if (qui) texte(qui, CX, 300, ajuste(qui, 52), t, a, { fin: b, alpha: 0.8, couleur: c }); texte(l1, CX, 390, ajuste(l1, 80), t, a + 0.05, { fin: b }); if (l2) texte(l2, CX, 485, ajuste(l2, 80), t, a + 0.2, { fin: b }); };
    const D = "LE DRAGON :", Tm = "TOM :";
    lui("d0", D, "« BONSOIR. »", null, ROSE); lui("d1", D, "« PAS DE NOUVELLE ANNÉE,", "PAS DE SALLE DE SPORT. »", ROSE);
    lui("b1", "LE BOULANGER :", "« EUH… VOUS VOULEZ", "UNE BAGUETTE ? »"); lui("m1", "MAMIE JOSETTE :", "« JE NE CLIGNE JAMAIS", "DES YEUX, MON PETIT. »");
    lui("t1", Tm, "« JE ME CACHE 15 MINUTES", "ET JE CRIE À MINUIT. »", VERT);
    lui("d2", D, "« UN BONHOMME DE NEIGE…", "AVEC DES BASKETS ? »", ROSE); lui("t2", Tm, "« … C'EST LA MODE. »", null, VERT); lui("d3", D, "« AH BON ? D'ACCORD. »", null, ROSE);
    lui("t3", Tm, "« SÉRIEUX ?! »", null, VERT);
    lui("d4", D, "« ÇA SENT…", "LE PETIT GARÇON. »", ROSE); lui("t4", Tm, "« ÇA SENT LE SAPIN. »", null, VERT); lui("d5", D, "« AH OUI.", "ÇA SENT LE SAPIN. »", ROSE);
    lui("d6", D, "« JE T'AI TROUVÉ ! »", null, ROSE); lui("t5", Tm, "« ATTENDS ! T'AS UN TRUC", "ENTRE LES DENTS. »", VERT);
    lui("d7", D, "« OÙ ÇA ? »", null, ROSE); lui("d8", D, "« IL N'Y A RIEN", "DU TOUT ! »", ROSE);
    lui("d9", D, "« NON…", "LA SALLE DE SPORT… »", ROSE); lui("t6", Tm, "« BONNE ANNÉE,", "DRAGON ! »", VERT);
    // the huss lines, translated
    for (const [id, qui] of REPLIQUES) { if (!EP.SEG[id]) continue; const a = S(id) + 0.05, b = Math.min(E2(id) + 0.3, fin - 0.2);
      texte(NOMS[qui], CX, 300, ajuste(NOMS[qui], 52), t, a, { fin: b, alpha: 0.8 });
      for (const [i, l] of couper(TRAD[id]).entries()) texte(l, CX, 390 + i * 95, ajuste(l, 78), t, a + 0.05 + i * 0.15, { couleur: JAUNE, fin: b }); }
    texte("BONNE ANNÉE !", CX, 760, ajuste("BONNE ANNÉE !", 120), t, fin, { couleur: JAUNE });
    texte("HUSS HUSS", CX, 900, ajuste("HUSS HUSS", 90), t, fin + 0.4, { couleur: ROSE });
    texte("ANIMATION ORIGINALE", CX, 1110, 52, t, fin + 0.9, { alpha: 0.75 });
    texte("VOIX : SYNTHÈSE IA", CX, 1180, 52, t, fin + 1.0, { alpha: 0.75 });
    texte("SON : TENDANCE TIKTOK", CX, 1250, 52, t, fin + 1.1, { alpha: 0.75 });
    void m;
  },
});
/** A translation on as many lines as it needs (about 20 characters each), cut at spaces. */
function couper(s) { const mots = s.split(" "), out = []; let l = ""; for (const m of mots) { if (l && (l + " " + m).length > 21) { out.push(l); l = m; } else l = l ? l + " " + m : m; } if (l) out.push(l); return out; }

// ---------------------------------------------------------------- sound
lancer({
  accent: JAUNE, boite: "#2A2E4A", motsCles: ["huss", "dragon", "minuit", "tom", "trou", "sport", "mamie", "josette", "pigeon", "frigo", "sapin", "baskets", "yaourts", "baguette", "2027"],
  carteMots: 3, carteMax: 14,
  decors: Object.fromEntries(EP_IDS().map(id => [id, "tout"])),
  mention: [ZONE.x1 - 6, 176, "right"],
  mentions: Object.fromEntries(EP_IDS().map(id => [id, "VOIX IA"])),
  flou: 1, grain: 0.02,
  // a different music for each situation; every piece starts on its first beat at the cut
  musique() {
    const m = moments(), P = [
      [0, "noel"],                                                  // the cosy village
      [S("dragon") - 0.15, "dark", { root: 38, tick: false }],      // the mountain, the dragon
      [S("attaque") - 0.1, "suspense", { bpm: 104 }],               // the demonstration: stare and hole
      [S("pourquoi") - 0.1, "trap", { bpm: 128 }],                  // the gym resolution
      [S("heure") - 0.1, "combat", { bpm: 96, niveau: [[0, 0.5], [20, 0.5]], gain: 0.9 }],   // the dragon walks down
      [S("boulanger") - 0.1, "musette"],                            // the baker
      [fe("b1") + 0.05, "suspense", { bpm: 132 }],                   // the stare
      [S("mamie") - 0.1, "duel"],                                   // Mamie Josette does not blink
      [m.mam + 0.1, "triste", { gain: 0.9 }],                       // she blinked
      [S("pigeon") - 0.1, "pizzi", { bpm: 132, ton: 3 }],           // the pigeon
      [S("tom") - 0.1, "ukulele", { bpm: 118 }],                    // Tom
      [S("cache1") - 0.1, "pizzi", { bpm: 112 }],                   // hiding place 1
      [S("cache2") - 0.1, "bossa"],                                 // hiding place 2: fridge, lift music
      [S("cache3") - 0.1, "dark", { root: 41, heart: [[0.2, 30, 84, 132]] }],   // hiding place 3: heartbeat
      [S("compte") - 0.1, "combat", { bpm: 150, niveau: [[0, 0.55], [9, 1]] }], // the countdown
      [S("s9") + 0.05, null],                                       // midnight: the huss alone
      [S("minuit") - 0.1, "fete"],                                  // the party
      [S("d9") - 0.15, "triste"],                                   // the dragon and his resolution
      [S("fin") - 0.1, "synthwave", { bpm: 124 }],                  // 1 January at the gym
      [S("t6") - 0.1, "noel", { bpm: 148 }],
    ];
    return { style: "scenes", scenes: P.map(([t0, style, o], i) => ({ t0: +Math.max(0, t0).toFixed(3), t1: +(P[i + 1]?.[0] ?? EP.DUREE + 1).toFixed(3), style, ...o })).filter(x => x.style) };
  },
  sons() {
    const m = moments();
    for (let x = S("heure"); x < S("boulanger") - 0.2; x += 0.42) sfx(+x.toFixed(2), "step", { gain: 0.12 });
    for (const [a, b] of [[mot("attaque", "regarde", 4) - 0.1, m.demo], [fe("b1") + 0.05, m.boul], [mot("mamie2", "Puis", 2), m.mam], [S("pigeon") + 0.8, m.pig], [fe("d8") - 0.35, m.tom]]) { sfx(+a.toFixed(2), "montee", { gain: 0.08 }); sfx(+(b - 0.45).toFixed(2), "rumble", { gain: 0.1 }); sfx(+b.toFixed(2), "whoosh", { gain: 0.09 }); }
    for (const x of m.recrache) sfx(+x.toFixed(2), "pop", { gain: 0.12 });
    sfx(m.sort, "pop_hi", { gain: 0.1 });
    for (let s = 10; s >= 1; s--) { let a = S("compte"); while (a < m.minuit && secondes(a) !== s) a += 0.02; if (a < m.minuit && s <= 9) sfx(+a.toFixed(2), "tick", { gain: 0.1 }); }
    sfx(m.minuit + 0.9, "chime", { gain: 0.12 });
    sfx(mot("cache2", "frigo", 3) + 0.2, "door", { gain: 0.09 });
    for (let x = S("fin"); x < EP.T.duration - 3; x += 0.5) sfx(+x.toFixed(2), "step", { gain: 0.07 });
  },
  voix: { bed: 0.27, duck: 0.84 },
});
function EP_IDS() { return ["intro", "regle", "c0", "regle2", "dragon", "d0", "attaque", "trou", "pourquoi", "d1", "heure", "boulanger", "b1", "mamie", "m1", "mamie2", "pigeon", "p1", "tom", "t1", "cache1", "d2", "t2", "d3", "cache2", "f1", "t3", "cache3", "d4", "t4", "d5", "compte", "d6", "t5", "d7", "d8", "final", "s9", "minuit", "retour", "c1", "d9", "fin", "w1", "t6"]; }
