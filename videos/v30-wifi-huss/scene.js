// « Le Wi-Fi a déménagé » — one morning the Wi-Fi box has left, with a note. The only way to find a lost Wi-Fi:
// shout "huss huss" and listen — it answers, louder the closer it is (the bars go up). Down the street, past a pigeon
// who answers everything, to the last house: Mamie Josette's, where the Wi-Fi drinks tea on the sofa.
// The voices are synthetic (Supertonic, offline); every huss is cut from the trending clip (brut/huss_sonar.py).
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2;
const JAUNE = "#FFD23F", VERT = "#6CF0A0";
const st = creerStudio({ antialias: true });
st.camera.far = 2500;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.scene.fog = new THREE.Fog("#C4DFF0", 45, 170);
st.scene.background = new THREE.Color("#C4DFF0");
const lam = o => new THREE.MeshLambertMaterial(o);
const M = c => lam({ color: c });
const B = c => new THREE.MeshBasicMaterial({ color: c });
const FILTRE = "saturate(1.12) contrast(1.06)";
const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function toile2d(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
const repete = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const doux = u => u * u * (3 - 2 * u);

// ---------------------------------------------------------------- the blocky town: the main street along -z, a side street to the left at z = -40
const ville = new THREE.Group(); st.plateau.add(ville);
const Z0 = 40, Z1 = -260, ZC = -40;   // ZC: the crossroads
const asphalte = (rx, ry, travers) => repete(toile2d(64, 128, (x, w, h) => { x.fillStyle = "#2C2E34"; x.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 120; i++) { x.fillStyle = r() > 0.5 ? "#34363C" : "#26282E"; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 32) * 4, 4, 4); } x.fillStyle = "#E8E4D0"; if (!travers) x.fillRect(w / 2 - 3, 10, 6, 50); }), rx, ry);
const trottoir = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#9A9CA4"; x.fillRect(0, 0, w, h); x.fillStyle = "#7E8088"; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); }), 1, 8);
{
  const L = Z0 - Z1, zc = (Z0 + Z1) / 2;
  const herbe = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#2E6A3A"; x.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 140; i++) { x.fillStyle = r() > 0.5 ? "#367A44" : "#285E34"; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 4, 4); } }), 60, 60);
  plan(ville, lam({ map: herbe }), 400, 400, 0, -0.01, zc, 0, -Math.PI / 2);
  plan(ville, lam({ map: asphalte(1, L / 8) }), 7, L, 0, 0.0, zc, 0, -Math.PI / 2);
  // the side street, along -x (the texture turned a quarter)
  const sr = plan(ville, lam({ map: asphalte(1, 60 / 8, true) }), 7, 60, -33.5, 0.004, ZC, 0, -Math.PI / 2); sr.rotation.z = Math.PI / 2;
  for (let x = -8; x > -62; x -= 6) boite(ville, B("#E8E4D0"), 2.6, 0.02, 0.18, x, 0.012, ZC);
  const bord = (x0, x1, z0, z1) => { const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); boite(ville, lam({ map: trottoir }), w, 0.18, d, (x0 + x1) / 2, 0.09, (z0 + z1) / 2); };
  bord(3.5, 6.1, Z0, Z1); bord(-3.5, -6.1, Z0, ZC + 3.5); bord(-3.5, -6.1, ZC - 3.5, Z1);
  bord(-6.1, -64, ZC + 3.5, ZC + 6.1); bord(-6.1, -64, ZC - 3.5, ZC - 6.1);
}
const fenetre = (allumee, teinte = "#FFD98A") => toile2d(32, 32, (x, w, h) => { x.fillStyle = allumee ? teinte : "#7FA6C8"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(w / 2 - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.strokeStyle = "#E8E0D0"; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); });
const F_ON = fenetre(true), F_OFF = fenetre(false);
const COULEURS = ["#E05A4A", "#4A8CE0", "#F2C14E", "#5CC46A", "#B06AE0", "#F28A3A", "#4AC8C0", "#E06A9A"];
const TOITS = ["#5A2E2A", "#2E3A5A", "#4A3A2A", "#2E4A34"];
function enseigne(txt, fond, encre, w = 512, h = 128, taille = 76) { return toile2d(w, h, (x, W2, H2) => { x.fillStyle = fond; x.fillRect(0, 0, W2, H2); x.strokeStyle = encre; x.lineWidth = 8; x.strokeRect(6, 6, W2 - 12, H2 - 12); x.fillStyle = encre; x.font = `bold ${taille}px MontX, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, W2 / 2, H2 / 2 + 4); }); }
/** A house whose front (door side) is at (x, z), turned ry (front towards local +z). */
function maisonEn(x, z, ry, i, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; ville.add(g);
  const w = o.w || 9, h = o.h || 6 + (i % 3), d = 8, coul = o.couleur || COULEURS[i % COULEURS.length];
  boite(g, M(coul), w, h, d, 0, h / 2, -d / 2);
  boite(g, M("#E8E4DA"), w + 0.3, 0.35, d + 0.3, 0, h + 0.17, -d / 2);
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, 3)]); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + 0.6, bevelEnabled: false }), M(o.toit || TOITS[i % TOITS.length])); m.position.set(0, h + 0.3, -d - 0.3); g.add(m);
  const fen = [];
  for (let e = 0; e < Math.floor(h / 3); e++) for (const fx of [-w / 3, w / 3]) { const allumee = o.toutes ?? ((i * 7 + e * 3 + (fx > 0 ? 1 : 0)) % 3 !== 0); const mm = new THREE.MeshBasicMaterial({ map: allumee ? F_ON : F_OFF, fog: true }); fen.push(mm); plan(g, mm, 1.6, 1.6, fx, 1.9 + e * 3, 0.02); }
  boite(g, M("#5A3A2A"), 1.4, 2.4, 0.2, 0, 1.2, 0.05); boite(g, M("#E8C24A"), 0.12, 0.12, 0.12, 0.45, 1.2, 0.2);
  boite(g, M("#C8C4BA"), 2.2, 0.25, 1.2, 0, 0.12, 0.6);
  return { g, fen, h, w };
}
const maison = (s, z, i, o = {}) => maisonEn(s * (10 + (o.recul || 0)), z, s > 0 ? -Math.PI / 2 : Math.PI / 2, i, o);
function arbre(x, z, s = 1) { boite(ville, M("#5A3E2A"), 0.6 * s, 2.4 * s, 0.6 * s, x, 1.2 * s, z); boite(ville, M("#3E8A4A"), 2.6 * s, 2.2 * s, 2.6 * s, x, 3.3 * s, z); boite(ville, M("#4EA05A"), 1.6 * s, 1.2 * s, 1.6 * s, x, 4.9 * s, z); }
function lampadaire(x, z, sx = Math.sign(x)) {
  boite(ville, M("#2A2E3A"), 0.25, 5.2, 0.25, x, 2.6, z); boite(ville, M("#2A2E3A"), 1.4, 0.2, 0.25, x - sx * 0.6, 5.2, z);
  boite(ville, B("#E8E4D8"), 0.6, 0.3, 0.6, x - sx * 1.2, 5.0, z);
}
const MAISON_HEROS = maison(1, 30, 0, { couleur: "#4A8CE0" });
{
  let i = 1;
  for (let z = 17; z > Z1 + 20; z -= 13) for (const s of [-1, 1]) {
    if (!(s < 0 && z < ZC + 12 && z > ZC - 12)) maison(s, z, i);
    i++; if ((i % 3) === 0 && !(s < 0 && Math.abs(z - 6.5 - ZC) < 8)) arbre(s * 7.2, z - 6.5, 0.9 + (i % 2) * 0.2);
  }
  for (let z = 26; z > Z1 + 20; z -= 18) for (const s of [-1, 1]) if (!(s < 0 && Math.abs(z - ZC) < 8)) lampadaire(s * 6.4, z + (s > 0 ? 9 : 0));
  // the side street: three houses each side, a tree, a lamp
  for (const [k, x] of [-26, -39, -50].entries()) { maisonEn(x, ZC - 7, 0, 3 + k); maisonEn(x, ZC + 7, Math.PI, 6 + k); }
  arbre(-33, ZC + 7.5, 0.8); arbre(-45, ZC - 7.5, 0.9); lampadaire(-20, ZC - 6.4, 0);
}
// Mamie Josette's house: pink, at the end of the side street, facing the crossroads; a hedge and a mailbox
const MAMIE_X = -60;
const MAISON_MAMIE = maisonEn(MAMIE_X, ZC, Math.PI / 2, 2, { couleur: "#F29AC0", toit: "#8A3A5A", toutes: true, h: 6 });
{ for (const s of [-1, 1]) boite(ville, M("#3E8A4A"), 2.2, 1.0, 0.8, MAMIE_X + 3.2, 0.5, ZC + s * 2.6);
  boite(ville, M("#5A4A3A"), 0.12, 1.1, 0.12, MAMIE_X + 3.6, 0.55, ZC + 3.9); boite(ville, M("#E05A4A"), 0.5, 0.36, 0.3, MAMIE_X + 3.6, 1.2, ZC + 3.9);
  plan(ville, new THREE.MeshBasicMaterial({ map: enseigne("JOSETTE", "#FFF4E8", "#8A3A5A", 512, 128, 72) }), 1.4, 0.35, MAMIE_X + 3.77, 1.2, ZC + 3.9, Math.PI / 2); }

// ---------------------------------------------------------------- the sonar: rings that spread on the ground from whoever shouts (or answers)
const ONDES = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: JAUNE, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; st.plateau.add(m); return m; });

// ---------------------------------------------------------------- blocky characters
const persos = new THREE.Group(); st.plateau.add(persos);
function visage(peau, o = {}) {
  const faire = bouche => toile2d(64, 64, (x, w, h) => {
    x.fillStyle = peau; x.fillRect(0, 0, w, h);
    x.fillStyle = "#1A1A22"; const oy = o.surpris ? -3 : 0;
    if (o.dort) { x.fillRect(15, 28, 11, 3); x.fillRect(38, 28, 11, 3); }
    else { x.fillRect(16, 22 + oy, 9, 12); x.fillRect(39, 22 + oy, 9, 12); x.fillStyle = "#FFFFFF"; x.fillRect(18, 24 + oy, 3, 3); x.fillRect(41, 24 + oy, 3, 3); }
    x.fillStyle = o.sourcils || "#3A2A1E"; x.fillRect(14, 16 + oy * 2, 13, 3); x.fillRect(37, 16 + oy * 2, 13, 3);
    x.fillStyle = "rgba(230,110,110,.35)"; x.fillRect(9, 38, 8, 5); x.fillRect(47, 38, 8, 5);
    x.fillStyle = "#3A1A1A";
    if (bouche === 0) { x.fillRect(24, 44, 16, 3); x.fillRect(22, 41, 3, 4); x.fillRect(39, 41, 3, 4); }
    else if (bouche === 1) { x.fillRect(26, 40, 12, 10); x.fillStyle = "#C85A5A"; x.fillRect(28, 45, 8, 4); }
    else { x.fillRect(27, 39, 10, 13); x.fillStyle = "#C85A5A"; x.fillRect(29, 46, 6, 5); }
  });
  return [faire(0), faire(1), faire(2)];
}
function bloc({ peau = "#E8B48A", haut, bas = "#2A2E3A", chaussures = "#F2F2F2", casquette = null, taille = 1, sourcils }) {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps); g.scale.setScalar(taille);
  const jambes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.26, 1.0, 0); corps.add(p); boite(p, M(bas), 0.48, 0.9, 0.5, 0, -0.45, 0); boite(p, M(chaussures), 0.52, 0.16, 0.62, 0, -0.92, 0.05); return p; });
  boite(corps, M(haut), 1.04, 1.0, 0.54, 0, 1.5, 0);
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.78, 1.92, 0); corps.add(p); boite(p, M(haut), 0.46, 0.7, 0.48, 0, -0.3, 0); boite(p, M(peau), 0.42, 0.32, 0.44, 0, -0.78, 0); return p; });
  const tete = new THREE.Group(); tete.position.y = 2.0; corps.add(tete);
  const faces = visage(peau, { sourcils }), facesS = visage(peau, { sourcils, surpris: true }), facesD = visage(peau, { sourcils, dort: true });
  const fm = new THREE.MeshLambertMaterial({ map: faces[0] }), cote = M(peau);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), [cote, cote, cote, cote, fm, cote]); t.position.y = 0.42; tete.add(t);
  if (casquette) { boite(tete, M(casquette), 0.84, 0.22, 0.84, 0, 0.88, 0); boite(tete, M(casquette), 0.7, 0.06, 0.4, 0, 0.8, 0.55); }
  return { g, corps, jambes, bras, tete, fm, faces, facesS, facesD };
}
/** Pose: run cycle (course 0..1), mouth (0 shut, 1 talking, 2 shouting), surprise, arms up, sitting, lying asleep. */
function jouer(q, t, o = {}) {
  q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(o.rx || 0, o.ry || 0, 0);
  const c = o.course ?? 0, ph = t * (o.cadence || 9) + (o.phase || 0), s = Math.sin(ph);
  q.jambes[0].rotation.x = 0.85 * s * c; q.jambes[1].rotation.x = -0.85 * s * c;
  q.bras[0].rotation.set(-0.75 * s * c - 0.25 * c, 0, 0.08); q.bras[1].rotation.set(0.75 * s * c - 0.25 * c, 0, -0.08);
  if (o.brasLeves) { q.bras[0].rotation.set(-2.6, 0, 0.35); q.bras[1].rotation.set(-2.6, 0, -0.35); }
  if (o.mainBouche) { q.bras[0].rotation.set(-2.2, 0, -0.55); q.bras[1].rotation.set(-2.2, 0, 0.55); }   // hands round the mouth: shouting
  if (o.oreille) q.bras[1].rotation.set(-2.5, 0, -0.9);   // a hand to the ear: listening
  if (o.assis) { q.jambes.forEach(j => (j.rotation.x = -1.45)); q.corps.position.y = 0; q.corps.rotation.x = 0; }
  else { q.corps.position.y = 0.1 * Math.abs(Math.cos(ph)) * c + (o.saut || 0); q.corps.rotation.x = 0.14 * c; }
  q.tete.rotation.set(o.teteX || 0, o.teteY || 0, o.teteZ || 0);
  const b = o.bouche ?? 0, jeu = o.dort ? q.facesD : o.surpris ? q.facesS : q.faces;
  q.fm.map = jeu[b === 0 ? 0 : b === 2 ? 2 : (Math.sin(t * 22) > -0.2 ? 1 : 0)];
}

// ---------------------------------------------------------------- sky and light
const ciel = toile2d(2048, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2E6FD0"); g.addColorStop(0.4, "#6FA8E8"); g.addColorStop(0.5, "#C4DFF0"); g.addColorStop(1, "#C4DFF0");
  x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 26; i++) { const cx = r() * w, cy = 120 + r() * 330, s = 18 + r() * 16; x.fillStyle = "rgba(255,255,255,.92)"; for (let k = 0; k < 5; k++) x.fillRect(cx + (k - 2) * s * 1.1, cy - (k % 2) * s * 0.7, s * 1.6, s * (1 + (k % 2) * 0.6)); }
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; st.scene.add(dome);
function jour() {
  st.ciel.intensity = 1.35; st.ciel.color.set("#F2F6FF"); st.ciel.groundColor.set("#5A6A4A");
  st.key.intensity = 1.1; st.key.color.set("#FFF2DC"); st.key.position.set(40, 60, 30); st.key.target.position.set(0, 0, -40);
  st.contre.intensity = 0.4;
}
jour();

// ---------------------------------------------------------------- the cast
const HEROS = bloc({ peau: "#E8B48A", haut: "#9AD0F5", bas: "#9AD0F5", chaussures: "#F2D24A" });   // pyjama and yellow slippers
{ const c = M("#5A3A24"); boite(HEROS.tete, c, 0.84, 0.2, 0.84, 0, 0.88, 0); for (const [x, z] of [[-0.25, 0.1], [0.1, -0.2], [0.3, 0.25]]) { const p = boite(HEROS.tete, c, 0.22, 0.28, 0.22, x, 1.05, z); p.rotation.z = x * 1.2; }
  for (let i = 0; i < 4; i++) boite(HEROS.corps, M("#FFFFFF"), 1.06, 0.06, 0.56, 0, 1.15 + i * 0.22, 0); }
// Mamie Josette: grey bun, round glasses, pink cardigan, knitting
const MAMIE = bloc({ peau: "#EEC6A6", haut: "#E88AB0", bas: "#6A5A7A", chaussures: "#7A4A3A", sourcils: "#C8C8C8" });
{ const gris = M("#D8D8DC"); boite(MAMIE.tete, gris, 0.86, 0.22, 0.86, 0, 0.88, 0); boite(MAMIE.tete, gris, 0.86, 0.5, 0.2, 0, 0.62, -0.36); cylindre(MAMIE.tete, gris, 0.2, 0.24, 0.26, 0, 1.08, -0.1, 10);
  const verre = new THREE.MeshBasicMaterial({ map: toile2d(32, 32, (x, w, h) => { x.strokeStyle = "#2A2A30"; x.lineWidth = 4; x.strokeRect(3, 3, w - 6, h - 6); }), transparent: true });
  for (const s of [-1, 1]) plan(MAMIE.tete, verre, 0.26, 0.22, s * 0.18, 0.5, 0.40); boite(MAMIE.tete, M("#2A2A30"), 0.1, 0.03, 0.03, 0, 0.53, 0.41);
  for (let i = 0; i < 3; i++) boite(MAMIE.corps, M("#F8F0E0"), 0.08, 0.08, 0.04, 0, 1.25 + i * 0.25, 0.28); }
const TRICOT = new THREE.Group(); persos.add(TRICOT);
{ const sp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), M("#E05A8A")); sp.position.set(0.5, 0, 0.1); TRICOT.add(sp);
  for (const s of [-1, 1]) { const a = cylindre(TRICOT, M("#C8C8D0"), 0.025, 0.025, 0.9, s * 0.12, 0.25, 0, 6); a.rotation.z = s * 0.7; }
  boite(TRICOT, M("#E05A8A"), 0.36, 0.3, 0.06, 0, 0.1, 0.02); }
// the neighbours, out in the street looking for their own Wi-Fi
const VOISINS = [
  bloc({ peau: "#C8946A", haut: "#E05A4A", bas: "#2A2E3A", chaussures: "#F2F2F2", casquette: "#2A4AB0" }),
  bloc({ peau: "#E8B48A", haut: "#5CC46A", bas: "#3A3A4A", chaussures: "#1A1A1E" }),
  bloc({ peau: "#8A5A3A", haut: "#F2C14E", bas: "#2A4A7A", chaussures: "#F2F2F2", casquette: "#E05A4A" }),
  bloc({ peau: "#F0C8A8", haut: "#B06AE0", bas: "#2A2E3A", chaussures: "#E06A9A" }),
  bloc({ peau: "#D8A07A", haut: "#4AC8C0", bas: "#5A3A2A", chaussures: "#1A1A1E", casquette: "#F2F2F2" }),
  bloc({ peau: "#E8B48A", haut: "#F28A3A", bas: "#2A2E3A", chaussures: "#F2F2F2", taille: 0.75 }),
];
VOISINS.forEach((v, i) => boite(v.tete, M(["#2A1E14", "#C89A4A", "#1A1A1A", "#8A4A2A", "#3A2A1E", "#E0C060"][i]), 0.84, 0.18, 0.84, 0, 0.86, 0));
// the pigeon: grey, orange beak; it answers every huss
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
const BORNE_P = [-12.2, ZC + 3.0];
cylindre(ville, M("#5A5E6A"), 0.22, 0.25, 1.0, BORNE_P[0], 0.5, BORNE_P[1], 10);

/** A face painted on an object: eyes (closed, open, wide), a mouth (shut, open). */
function faceObjet(fond, o = {}) {
  return toile2d(96, 96, (x, w, h) => {
    x.fillStyle = fond; x.fillRect(0, 0, w, h);
    if (o.yeux === "fermes") { x.fillStyle = "#1A1A22"; x.fillRect(18, 38, 20, 5); x.fillRect(58, 38, 20, 5); }
    else { const R = o.yeux === "grands" ? 15 : 12; x.fillStyle = "#FFFFFF"; x.fillRect(28 - R, 40 - R, 2 * R, 2 * R); x.fillRect(68 - R, 40 - R, 2 * R, 2 * R); x.fillStyle = "#1A1A22"; x.fillRect(24, 36, 10, 12); x.fillRect(64, 36, 10, 12); x.fillStyle = "#1A1A22"; x.fillRect(14, 18, 26, 4); x.fillRect(56, 18, 26, 4); }
    x.fillStyle = "#3A1A1A"; if (o.bouche) { x.fillRect(38, 60, 20, 18); x.fillStyle = "#C85A5A"; x.fillRect(42, 70, 12, 6); } else x.fillRect(36, 66, 24, 4);
  });
}
function jeuFaces(fond) { return { dort: faceObjet(fond, { yeux: "fermes" }), voit: faceObjet(fond, {}), cri: faceObjet(fond, { yeux: "grands", bouche: true }) }; }
// the fridge: white, two little legs, little arms, a face on its door; the door opens on a yoghurt
const FRIGO = (() => {
  const g = new THREE.Group(); persos.add(g); const blanc = M("#EEF2F4");
  const corps = new THREE.Group(); g.add(corps);
  boite(corps, blanc, 1.2, 2.2, 1.0, 0, 1.45, 0); boite(corps, M("#D8DEE2"), 1.22, 0.05, 1.02, 0, 1.05, 0);
  boite(corps, M("#F6F2E0"), 1.08, 2.06, 0.05, 0, 1.45, 0.47); const lum = boite(corps, new THREE.MeshBasicMaterial({ color: "#FFF8E0" }), 1.0, 0.04, 0.8, 0, 2.3, 0.05);
  const yaourt = cylindre(corps, M("#F8F8F4"), 0.13, 0.11, 0.24, 0, 1.6, 0.25, 12); cylindre(corps, M("#F08AB0"), 0.14, 0.14, 0.03, 0, 1.73, 0.25, 12);
  boite(corps, M("#C8D0D4"), 1.0, 0.04, 0.8, 0, 1.47, 0.05);
  const faces = jeuFaces("#EEF2F4"), fm = new THREE.MeshLambertMaterial({ map: faces.dort });
  const porte = new THREE.Group(); porte.position.set(-0.6, 1.45, 0.52); corps.add(porte);
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.08), [blanc, blanc, blanc, blanc, fm, blanc]); p.position.set(0.6, 0, 0.0); porte.add(p);
  boite(porte, M("#9AA0A6"), 0.08, 0.6, 0.1, 1.08, 0.1, 0.08);
  const jambes = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * 0.32, 0.36, 0); g.add(j); boite(j, M("#8A9096"), 0.22, 0.36, 0.22, 0, -0.18, 0); boite(j, M("#5A6066"), 0.3, 0.1, 0.36, 0, -0.34, 0.05); return j; });
  const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * 0.66, 1.7, 0); corps.add(b); boite(b, M("#8A9096"), 0.12, 0.6, 0.12, 0, -0.28, 0); return b; });
  const yaourtMain = new THREE.Group(); yaourtMain.position.set(0, -0.62, 0.12); bras[1].add(yaourtMain);
  cylindre(yaourtMain, M("#F8F8F4"), 0.24, 0.2, 0.42, 0, 0, 0, 12); cylindre(yaourtMain, M("#F08AB0"), 0.26, 0.26, 0.06, 0, 0.23, 0, 12);
  yaourtMain.visible = false;
  return { g, corps, porte, jambes, bras, fm, faces, yaourt, yaourtMain };
})();
const FRIGO_P = [-13.4, ZC - 4.4];   // out on the pavement for the bulky-waste collection
const LIVRE = new THREE.Group(); persos.add(LIVRE);
LIVRE.scale.setScalar(0.5);
{ boite(LIVRE, M("#C83A4A"), 0.5, 0.06, 0.7, -0.27, 0, 0).rotation.z = 0.25; boite(LIVRE, M("#C83A4A"), 0.5, 0.06, 0.7, 0.27, 0, 0).rotation.z = -0.25; boite(LIVRE, M("#FFFDF4"), 0.46, 0.05, 0.64, -0.26, 0.04, 0).rotation.z = 0.25; boite(LIVRE, M("#FFFDF4"), 0.46, 0.05, 0.64, 0.26, 0.04, 0).rotation.z = -0.25; }

// ---------------------------------------------------------------- the Wi-Fi: a white box, two antennas, five green lights, a face, little legs
function visageWifi(mode) {
  return toile2d(128, 48, (x, w, h) => {
    x.fillStyle = "#F4F4F0"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#1A1A22";
    if (mode === "dort") { x.fillRect(30, 20, 18, 4); x.fillRect(80, 20, 18, 4); }
    else if (mode === "fatigue") { x.fillRect(30, 16, 18, 10); x.fillRect(80, 16, 18, 10); x.fillStyle = "#F4F4F0"; x.fillRect(28, 12, 22, 7); x.fillRect(78, 12, 22, 7); x.fillStyle = "rgba(120,100,160,.5)"; x.fillRect(30, 28, 18, 3); x.fillRect(80, 28, 18, 3); }
    else { x.fillRect(32, 9, 14, 17); x.fillRect(82, 9, 14, 17); x.fillStyle = "#FFFFFF"; x.fillRect(35, 11, 4, 4); x.fillRect(85, 11, 4, 4); }
    x.fillStyle = "#3A1A1A";
    if (mode === "cri") { x.fillRect(56, 28, 16, 14); x.fillStyle = "#C85A5A"; x.fillRect(59, 36, 10, 5); }
    else if (mode === "content") { x.fillRect(54, 34, 20, 4); x.fillRect(52, 30, 4, 5); x.fillRect(72, 30, 4, 5); }
    else x.fillRect(56, 34, 16, 4);
    x.fillStyle = "rgba(240,120,120,.35)"; x.fillRect(18, 30, 10, 5); x.fillRect(100, 30, 10, 5);
  });
}
const WIFI = (() => {
  const g = new THREE.Group(); persos.add(g); const blanc = M("#F4F4F0"), gris = M("#8A9096");
  const corps = new THREE.Group(); g.add(corps);
  const faces = { voit: visageWifi("voit"), cri: visageWifi("cri"), dort: visageWifi("dort"), fatigue: visageWifi("fatigue"), content: visageWifi("content") };
  const fm = new THREE.MeshLambertMaterial({ map: faces.voit });
  const caisse = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.56, 0.9), [blanc, blanc, blanc, blanc, fm, blanc]); caisse.position.y = 0.85; corps.add(caisse);
  boite(corps, M("#E2E2DC"), 1.32, 0.1, 0.92, 0, 0.58, 0);
  const leds = [0, 1, 2, 3, 4].map(i => boite(corps, B("#1E3A2A"), 0.09, 0.06, 0.04, -0.36 + i * 0.18, 0.6, 0.46));
  const antennes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.5, 1.12, -0.3); corps.add(a); boite(a, M("#2A2E3A"), 0.08, 0.72, 0.08, 0, 0.36, 0); boite(a, M("#2A2E3A"), 0.12, 0.08, 0.12, 0, 0.74, 0); a.rotation.z = -s * 0.15; return a; });
  const jambes = [-1, 1].map(s => { const j = new THREE.Group(); j.position.set(s * 0.32, 0.56, 0); g.add(j); boite(j, gris, 0.14, 0.46, 0.14, 0, -0.23, 0); boite(j, M("#5A6066"), 0.24, 0.08, 0.32, 0, -0.5, 0.05); return j; });
  const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * 0.7, 0.92, 0); corps.add(b); boite(b, gris, 0.1, 0.48, 0.1, 0, -0.22, 0); return b; });
  const tasse = new THREE.Group(); tasse.position.set(0, -0.5, 0.08); bras[0].add(tasse);
  cylindre(tasse, M("#F8F8F4"), 0.12, 0.09, 0.18, 0, 0, 0, 12); cylindre(tasse, M("#B0784A"), 0.105, 0.105, 0.01, 0, 0.085, 0, 12);
  const valise = new THREE.Group(); valise.position.set(0, -0.62, 0.0); bras[1].add(valise);
  boite(valise, M("#8A4A2A"), 0.2, 0.42, 0.6, 0, -0.2, 0); boite(valise, M("#E8C24A"), 0.22, 0.06, 0.62, 0, -0.12, 0); boite(valise, M("#3A2A1E"), 0.06, 0.08, 0.22, 0, 0.04, 0);
  return { g, corps, fm, faces, leds, antennes, jambes, bras, tasse, valise };
})();
const LED_ON = new THREE.Color("#5CFF8A"), LED_OFF = new THREE.Color("#1E3A2A");
/** The Wi-Fi: o.marche (walk cycle), o.assis, o.parle, o.mode (face), o.barres (lit lights 0..5), o.tasse, o.valise. */
function animerWifi(t, o = {}) {
  const q = WIFI; q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, 0); q.g.scale.setScalar(o.echelle || 1);
  const ph = t * 10, c = o.marche ? 1 : 0;
  q.jambes.forEach((j, i) => (j.rotation.x = o.assis ? -1.4 : 0.8 * Math.sin(ph + i * Math.PI) * c));
  q.bras.forEach((b, i) => b.rotation.set(0.8 * Math.sin(ph + i * Math.PI + Math.PI) * c, 0, (i ? -1 : 1) * 0.12));
  if (o.tasse) q.bras[0].rotation.set(-0.9 - (o.boit ? 0.5 : 0), 0, 0.25);
  if (o.valise) q.bras[1].rotation.set(0.05 * Math.sin(ph), 0, -0.05);
  if (o.brasLeves) { q.bras[0].rotation.set(0, 0, 2.4); q.bras[1].rotation.set(0, 0, -2.4); }
  q.tasse.visible = !!o.tasse; q.valise.visible = !!o.valise;
  q.corps.position.y = 0.06 * Math.abs(Math.cos(ph)) * c + (o.parle ? 0.03 * Math.abs(Math.sin(t * 16)) : 0) + (o.saut || 0);
  q.corps.rotation.z = o.parle ? 0.04 * Math.sin(t * 9) : 0;
  q.antennes.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * (0.15 + (o.parle ? 0.12 * Math.sin(t * 13 + i) : 0.03 * Math.sin(t * 2 + i)))));
  const mode = o.mode || "voit";
  q.fm.map = o.parle ? (Math.sin(t * 20) > -0.2 ? q.faces.cri : q.faces[mode === "cri" ? "voit" : mode]) : q.faces[mode];
  const n = o.barres ?? 5;
  q.leds.forEach((l, i) => l.material.color.copy(i < n && (!o.parle || Math.sin(t * 25 + i * 1.7) > -0.5) ? LED_ON : LED_OFF));
}

// ---------------------------------------------------------------- the hero's bedroom (x = 400): bed, desk, the shelf where the box was
const CH = 400;
const CHAMBRE = new THREE.Group(); st.plateau.add(CHAMBRE); CHAMBRE.position.set(CH, 0, 0);
const MUR_CH = M("#6A8CC8"), FEN_CH = new THREE.MeshBasicMaterial({ color: "#BFE4FF" });
const HORLOGE = [8, 3].map(hh => toile2d(128, 128, (x, w, h) => { x.fillStyle = "#F8F4EA"; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill(); x.strokeStyle = "#2A2A30"; x.lineWidth = 8; x.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.fillStyle = "#2A2A30"; x.fillRect(64 + Math.sin(a) * 46 - 3, 64 - Math.cos(a) * 46 - 3, 6, 6); }
  x.lineCap = "round"; x.lineWidth = 9; const ah = hh / 12 * TAU; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.sin(ah) * 28, 64 - Math.cos(ah) * 28); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 20); x.stroke(); }));
const HORLOGE_CH = new THREE.MeshBasicMaterial({ map: HORLOGE[0], transparent: true });
{
  const g = CHAMBRE;
  const parquet = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#B07A4A"; x.fillRect(0, 0, w, h); x.fillStyle = "#9A6A3E"; for (let i = 0; i < 4; i++) x.fillRect(0, i * 16, w, 2); x.fillRect(20, 0, 2, 16); x.fillRect(50, 16, 2, 16); x.fillRect(10, 32, 2, 16); x.fillRect(40, 48, 2, 16); }), 5, 5);
  plan(g, lam({ map: parquet }), 10, 10, 0, 0.01, 1, 0, -Math.PI / 2);
  plan(g, MUR_CH, 10, 5, 0, 2.5, -3, 0); plan(g, MUR_CH, 10, 5, -4.5, 2.5, 1, Math.PI / 2); plan(g, MUR_CH, 10, 5, 4.5, 2.5, 1, -Math.PI / 2);
  boite(g, M("#E8E4DA"), 10, 0.2, 0.1, 0, 0.1, -2.95);
  plan(g, FEN_CH, 1.6, 1.4, -4.48, 2.4, 0.2, Math.PI / 2); for (const [w, h, y, z] of [[0.1, 1.6, 2.4, 0.2], [0.1, 0.1, 2.4, 0.2]]) boite(g, M("#F4F2EC"), 0.06, h, w === 0.1 && h === 0.1 ? 1.6 : w, -4.45, y, z);
  // the bed (left), the desk with its screen (right), the shelf on the back wall
  boite(g, M("#7A4A2A"), 2.0, 0.5, 3.4, -3.2, 0.25, -1.2); boite(g, M("#F4F2EC"), 1.9, 0.25, 3.3, -3.2, 0.62, -1.2);
  boite(g, M("#F2C14E"), 1.95, 0.2, 2.3, -3.2, 0.82, -0.65); boite(g, M("#FFFFFF"), 1.2, 0.25, 0.6, -3.2, 0.86, -2.4); boite(g, M("#7A4A2A"), 2.0, 1.2, 0.15, -3.2, 0.9, -2.95);
  boite(g, M("#8A5A3A"), 1.8, 0.1, 1.0, 3.2, 1.0, -1.6); for (const [x, z] of [[2.4, -2.0], [4.0, -2.0], [2.4, -1.2], [4.0, -1.2]]) boite(g, M("#6A4A2A"), 0.08, 1.0, 0.08, x, 0.5, z);
  boite(g, M("#2A2E3A"), 1.1, 0.7, 0.08, 3.2, 1.5, -1.95); boite(g, M("#2A2E3A"), 0.1, 0.3, 0.1, 3.2, 1.15, -1.95);
  plan(g, new THREE.MeshBasicMaterial({ map: toile2d(256, 160, (x, w, h) => { x.fillStyle = "#1A2238"; x.fillRect(0, 0, w, h); x.strokeStyle = "#E05A4A"; x.lineWidth = 10; x.beginPath(); for (const r of [70, 48, 26]) { x.moveTo(128 - r * 0.7, 100 - r * 0.7); x.arc(128, 100, r, -Math.PI * 0.75, -Math.PI * 0.25); } x.stroke(); x.fillStyle = "#E05A4A"; x.fillRect(122, 94, 12, 12); x.lineWidth = 12; x.beginPath(); x.moveTo(170, 30); x.lineTo(220, 80); x.moveTo(220, 30); x.lineTo(170, 80); x.stroke(); }) }), 1.0, 0.62, 3.2, 1.5, -1.9);
  boite(g, M("#E05A4A"), 0.7, 0.7, 0.7, 3.0, 0.35, -0.6);
  boite(g, M("#8A5A3A"), 2.0, 0.08, 0.55, 0.9, 1.7, -2.72); for (const s of [-1, 1]) boite(g, M("#6A4A2A"), 0.06, 0.3, 0.3, 0.9 + s * 0.8, 1.52, -2.82);
  plan(g, B("#7A98D0"), 1.25, 0.06, 0.9, 1.745, -2.72, 0, -Math.PI / 2);   // the clean patch where the box used to be
  plan(g, HORLOGE_CH, 0.7, 0.7, -1.3, 3.2, -2.98);
  plan(g, new THREE.MeshBasicMaterial({ map: enseigne("HUSS", "#1A1A22", JAUNE, 256, 384, 96) }), 1.0, 1.4, 2.9, 3.0, -2.98);
  boite(g, M("#F4F2EC"), 0.08, 4.8, 9.9, -4.5, 2.4, 1.2).visible = false;
}
const MOT = plan(CHAMBRE, B("#FFFDF4"), 0.42, 0.3, 0.9, 1.9, -2.6, 0, -0.35);   // the note, propped on the shelf
const LAMPE_CH = new THREE.PointLight("#9AC8FF", 0, 5, 1.5); LAMPE_CH.position.set(CH + 2.3, 1.5, 0.9); st.scene.add(LAMPE_CH);
const TABLETTE = new THREE.Group(); persos.add(TABLETTE);
{ boite(TABLETTE, M("#2A2E3A"), 0.55, 0.4, 0.04, 0, 0, 0); plan(TABLETTE, B("#BFE6FF"), 0.48, 0.33, 0, 0, 0.025); }

// ---------------------------------------------------------------- Mamie Josette's living room (x = -400): flowered walls, the sofa under the window
const SA = -400;
const SALON = new THREE.Group(); st.plateau.add(SALON); SALON.position.set(SA, 0, 0);
{
  const g = SALON;
  const papier = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#EED2B0"; x.fillRect(0, 0, w, h); x.fillStyle = "#D89AA8"; for (const [a, b] of [[12, 12], [44, 40]]) { x.fillRect(a - 4, b, 10, 2); x.fillRect(a, b - 4, 2, 10); x.fillRect(a - 2, b - 2, 6, 6); } x.fillStyle = "#9AB88A"; x.fillRect(14, 20, 2, 6); x.fillRect(46, 48, 2, 6); }), 6, 3);
  const MUR = lam({ map: papier });
  plan(g, lam({ map: repete(toile2d(32, 32, (x, w, h) => { x.fillStyle = "#8A5A3A"; x.fillRect(0, 0, w, h); x.fillStyle = "#7A4E32"; x.fillRect(0, 0, w, 2); x.fillRect(0, 16, w, 2); x.fillRect(14, 0, 2, 16); x.fillRect(28, 16, 2, 16); }), 6, 6) }), 10, 10, 0, 0.01, 1, 0, -Math.PI / 2);
  // the back wall, with the window opening (x 0.4..2.0, y 1.4..2.8)
  const mur = (x0, x1, y0, y1) => boite(g, MUR, x1 - x0, y1 - y0, 0.2, (x0 + x1) / 2, (y0 + y1) / 2, -3);
  mur(-5, 0.4, 0, 5); mur(2.0, 5, 0, 5); mur(0.4, 2.0, 0, 1.4); mur(0.4, 2.0, 2.8, 5);
  plan(g, MUR, 10, 5, -4.6, 2.5, 1, Math.PI / 2); plan(g, MUR, 10, 5, 4.6, 2.5, 1, -Math.PI / 2);
  for (const [w, h, x, y] of [[1.72, 0.1, 1.2, 1.4], [1.72, 0.1, 1.2, 2.8], [0.1, 1.5, 0.4, 2.1], [0.1, 1.5, 2.0, 2.1]]) boite(g, M("#F8F4EA"), w, h, 0.26, x, y, -2.98);
  for (const s of [-1, 1]) boite(g, M("#C85A6A"), 0.4, 1.9, 0.06, 1.2 + s * 1.0, 2.2, -2.82);   // curtains
  // outside the window: a garden and the sky
  plan(g, B("#9ED4F0"), 14, 8, 1.2, 3, -9, 0); boite(g, M("#3E8A4A"), 14, 1.6, 1, 1.2, 0.8, -8); plan(g, M("#4A9A4A"), 14, 8, 1.2, 0.0, -6, 0, -Math.PI / 2);
  // the sofa under the window, the armchair, the little table with the teapot, the rug, a lamp, frames, the clock
  const vert = M("#4A8A7A"), vert2 = M("#5AA08A");
  boite(g, vert, 2.8, 0.45, 1.0, 1.2, 0.45, -2.3); boite(g, vert, 2.8, 0.9, 0.3, 1.2, 0.9, -2.75); for (const s of [-1, 1]) boite(g, vert, 0.3, 0.7, 1.0, 1.2 + s * 1.4, 0.65, -2.3);
  for (const s of [-1, 1]) boite(g, vert2, 1.2, 0.16, 0.8, 1.2 + s * 0.62, 0.74, -2.2);
  boite(g, M("#E8C24A"), 0.5, 0.4, 0.14, 0.1, 0.95, -2.5).rotation.z = 0.2;
  const rose = M("#C85A7A"); boite(g, rose, 1.2, 0.45, 1.1, -2.2, 0.4, -0.9); boite(g, rose, 1.2, 1.1, 0.25, -2.2, 0.95, -1.4); for (const s of [-1, 1]) boite(g, rose, 0.22, 0.75, 1.1, -2.2 + s * 0.6, 0.6, -0.9);
  boite(g, M("#7A4A2A"), 0.9, 0.06, 0.6, -0.4, 0.55, -1.0); for (const [x, z] of [[-0.8, -1.25], [0.0, -1.25], [-0.8, -0.75], [0.0, -0.75]]) boite(g, M("#6A3E22"), 0.06, 0.55, 0.06, x, 0.27, z);
  const theiere = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M("#F8F4EA")); theiere.position.set(-0.55, 0.72, -1.0); g.add(theiere); boite(g, M("#F8F4EA"), 0.18, 0.05, 0.05, -0.36, 0.74, -1.0);
  plan(g, M("#B04A5A"), 3.2, 2.2, 0, 0.02, -0.8, 0, -Math.PI / 2);
  boite(g, M("#6A4A2A"), 0.08, 1.6, 0.08, 3.6, 0.8, -2.2); const ab = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: "#FFE2A0", side: THREE.DoubleSide })); ab.position.set(3.6, 1.75, -2.2); g.add(ab);
  for (const [x, y, c] of [[-2.6, 2.6, "#E8C24A"], [-1.4, 2.9, "#6AA0D8"], [3.2, 2.7, "#D87A5A"]]) { boite(g, M("#7A4A2A"), 0.7, 0.55, 0.04, x, y, -2.88); plan(g, B(c), 0.56, 0.42, x, y, -2.85); }
  plan(g, new THREE.MeshBasicMaterial({ map: HORLOGE[0], transparent: true }), 0.6, 0.6, -0.4, 3.6, -2.88);
  const l = new THREE.PointLight("#FFD89A", 6, 8, 1.5); l.position.set(3.3, 1.8, -1.6); g.add(l);
}

// ---------------------------------------------------------------- timing helpers
function motsDe(id) { const sg = EP.SEG[id]; return sg ? sg.sentences.flatMap(s => s.words) : []; }
const parle = (id, t) => { const sg = EP.SEG[id]; if (!sg || t < sg.start || t > sg.next) return 0; for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return 1; return 0; };
const dans = (t, ...ids) => ids.some(id => EP.SEG[id] && t >= S(id) && t < E(id));
const huss = id => motsDe(id).filter(w => /^huss/i.test(w.w)).map(w => w.s);
const crie = (id, t) => huss(id).some(s => t >= s - 0.05 && t < s + 0.42);
/** The bars: none until the first answer, then one, two, all five; none again once the Wi-Fi has packed. */
function barres(t) {
  if (t >= mot("w4", "huss", 0.3) + 0.3) return 0;
  if (t >= S("r4")) return 5; if (t >= S("r2")) return 2; if (t >= S("r1")) return 1; return 0;
}
const changeBarres = () => [S("r1"), S("r2"), S("r4"), mot("w4", "huss", 0.3) + 0.3];

// ---------------------------------------------------------------- where the hero is in the street (piecewise: shots cut between the legs)
const V = 3.6;
function herosRue(t) {
  const sortie = mot("loin", "sors", 1.5) - 0.25;
  if (t < sortie + 1.4) { const u = clamp((t - sortie) / 1.4); return { x: lerp(9.4, 2.2, u), z: lerp(30, 28.5, u), ry: -Math.PI / 2 + 0.3 * u, course: 0.6 }; }
  if (t < S("c1")) { const u = t - sortie - 1.4; return { x: 1.2, z: 28.5 - V * u, ry: Math.PI, course: 0.6 }; }
  const zc = 28.5 - V * (S("c1") - sortie - 1.4);
  if (t < S("carrefour")) return { x: 1.2, z: zc, ry: Math.PI + 0.5 * Math.sin((t - S("c1")) * 1.5), course: 0 };
  if (t < S("s2")) { const u = clamp((t - S("carrefour")) / (S("s2") - S("carrefour"))); return { x: 0.6, z: lerp(-24, ZC + 0.5, doux(u)), ry: Math.PI, course: 1 }; }
  if (t < S("gauche") + 0.15) return { x: 0.6, z: ZC + 0.5, ry: t > S("r2") + 0.3 ? Math.PI - lerp(0, Math.PI / 2, clamp((t - S("r2") - 0.3) / 0.5)) : Math.PI, course: 0 };
  if (t < S("s3")) { const u = clamp((t - S("gauche") - 0.15) / (S("s3") - S("gauche") - 0.15)); return { x: lerp(0.6, -10, u), z: ZC - 0.3, ry: -Math.PI / 2, course: 1 }; }
  if (t < S("s4")) return { x: -10, z: ZC - 0.3, ry: t >= S("h1") - 0.2 && t < S("s3b") ? -Math.PI / 2 + 0.9 : t >= S("frigo") + 0.5 && t < S("s4") - 0.1 ? -2.48 : -Math.PI / 2, course: 0 };
  if (t < S("cinq") + 0.6) return { x: -16, z: ZC - 0.3, ry: -Math.PI / 2, course: 0 };
  const u = clamp((t - S("cinq") - 0.6) / (S("fenetre") - S("cinq") - 0.6)); return { x: lerp(-30, MAMIE_X + 4.4, u), z: ZC - 0.3, ry: -Math.PI / 2, course: u < 1 ? 1 : 0 };
}
const ONDE_SRC = []; // [t0, x, z, couleur, rayon max]

// ---------------------------------------------------------------- the 3D frame at time t
function scene3d(t) {
  const nuit = t >= S("fin"), chambre = t < mot("loin", "sors", 1.5) - 0.25 && !(t >= S("r1") - 0.1 && t < S("loin") + 0.0) || t >= mot("retour", "Toutes", 2.6) - 0.25;
  const salon = t >= S("fenetre") && t < S("retour"), retourRue = t >= S("retour") && !chambre;
  // light: day, or the room at night lit by the tablet
  jour(); st.scene.fog.near = 45; st.scene.fog.far = 170; LAMPE_CH.intensity = 0;
  if (t >= S("r1") - 0.1 && t < S("loin")) { st.scene.fog.near = 120; st.scene.fog.far = 420; }
  if (nuit) { st.ciel.intensity = 0.5; st.ciel.color.set("#8A9ACF"); st.key.intensity = 0.12; st.contre.intensity = 0.15; LAMPE_CH.intensity = 1.6; FEN_CH.color.set("#1A2450"); HORLOGE_CH.map = HORLOGE[1]; }
  else { FEN_CH.color.set("#BFE4FF"); HORLOGE_CH.map = HORLOGE[0]; }
  MOT.visible = t < S("retour");
  [HEROS, MAMIE, ...VOISINS].forEach(q => (q.g.visible = false)); WIFI.g.visible = false; PIGEON.g.visible = false; TRICOT.visible = false; TABLETTE.visible = false; LIVRE.visible = false; FRIGO.g.visible = false;
  const nb = barres(t);
  // ---- the hero
  if (salon) {
    const triste = dans(t, "h3", "h5"), parleH = ["h2", "h3", "h4", "h5"].some(id => parle(id, t));
    jouer(HEROS, t, { x: SA + 1.2, z: -4.1, ry: 0, bouche: parleH, surpris: dans(t, "fenetre", "w1", "w2", "h4"), teteZ: triste ? 0.2 : 0, teteX: triste ? 0.15 : 0, mainBouche: false });
  } else if (nuit) {
    jouer(HEROS, t, { x: CH - 3.2, y: 0.95, z: 0.3, rx: -Math.PI / 2, ry: 0, dort: true });
  } else if (chambre && t >= S("retour")) {
    jouer(HEROS, t, { x: CH - 0.4, z: -0.4, ry: 0.3, brasLeves: true, saut: 0.25 * Math.abs(Math.sin(t * 7)), bouche: 1 });
  } else if (chambre && dans(t, "sans")) {
    jouer(HEROS, t, { x: CH - 2.6, y: -0.25, z: -0.2, ry: 0.5, assis: true, teteX: 0.35, teteY: 0.25 * Math.sin(t * 2.2), surpris: t > mot("sans", "bouton", 4) - 0.2 });
    HEROS.bras[0].rotation.set(-1.2, 0, 0.35); HEROS.bras[1].rotation.set(-1.2 + (t > mot("sans", "cherché", 3) ? 0.25 * Math.sin(t * 9) : 0), 0, -0.35);
    LIVRE.visible = true; LIVRE.position.set(CH - 2.6 + 0.4, 1.3, -0.2 + 0.72); LIVRE.rotation.set(-0.9, 0.5, 0);
  } else if (chambre) {
    const cri = crie("s1", t);
    const avant = t < S("regle"); jouer(HEROS, t, { x: avant ? CH - 1.0 : CH + 0.2, z: avant ? -1.0 : -0.5, ry: avant ? Math.PI - 0.42 : 0.15, surpris: dans(t, "matin", "lettre") || t >= S("r1"), bouche: cri ? 2 : 0, mainBouche: cri, oreille: dans(t, "regle2"), teteY: t < S("regle") ? 0 : 0 });
  } else if (retourRue) {
    const z = -8 + 3.0 * (t - S("retour"));
    jouer(HEROS, t, { x: 1.6, z, ry: 0, course: 0.6, bouche: Math.sin(t * 3) > 0.7 ? 1 : 0 });
    animerWifi(t, { x: -0.2, z: z + 0.3, ry: 0, marche: true, mode: "content", barres: 5 });
  } else if (t >= S("loin")) {
    const h = herosRue(t), cri = crie("s2", t) || crie("s3", t) || crie("s3b", t) || crie("s4", t);
    jouer(HEROS, t, { x: h.x, z: h.z, ry: h.ry, course: h.course, cadence: h.course > 0.8 ? 11 : 8, bouche: cri ? 2 : parle("h1", t) || parle("h1b", t), mainBouche: cri, surpris: dans(t, "r4", "pigeon", "c1", "frigo"), oreille: dans(t, "r2", "gauche") && t < S("gauche") + 0.2, teteY: dans(t, "c1") ? 0.6 * Math.sin(t * 2) : 0 });
  }
  // ---- the neighbours (the street scene only)
  if (t >= S("ville") - 0.3 && t < S("carrefour")) {
    const pos = [[-2.6, 17.5], [3.2, 12.5], [-2.8, 11.5], [3.6, 20.5], [-3.4, 22.5], [0.2, 21]];
    VOISINS.forEach((v, i) => { const [x, z] = pos[i], ch = dans(t, "c1"), b = ch && Math.sin(t * 6 + i * 1.3) > -0.3;
      jouer(v, t, { x: x + (ch ? 0 : 0.6 * Math.sin(t * 0.8 + i)), z: z + (ch ? 0 : 0.6 * Math.cos(t * 0.7 + i * 2)), ry: ch ? Math.atan2(1.2 - x, 14 - z) + 0.6 * Math.sin(t + i) : t * 0.6 + i, course: ch ? 0 : 0.4, cadence: 7, bouche: b ? 2 : 0, mainBouche: ch && i % 2 === 0, brasLeves: ch && i % 2 === 1, teteX: ch ? -0.25 : 0 }); });
  }
  // ---- the pigeon on its bollard
  if (t >= S("gauche") && t < S("cinq")) {
    const p = PIGEON; p.g.visible = true; p.g.position.set(BORNE_P[0], 1.0, BORNE_P[1]); p.g.rotation.y = Math.PI - 0.6;
    const b = parle("p1", t) || crie("s3", t - 0.5); p.becB.rotation.x = b ? 0.35 * Math.abs(Math.sin(t * 20)) : 0; p.tete.rotation.x = b ? -0.15 : 0.1 * Math.sin(t * 3);
    p.ailes.forEach((a, i) => (a.rotation.z = (i ? -1 : 1) * (b ? 0.25 * Math.abs(Math.sin(t * 12)) : 0)));
  }
  if (t >= S("gauche") && t < S("cinq")) {
    const F2 = FRIGO; F2.g.visible = true; F2.g.position.set(FRIGO_P[0], 0.18, FRIGO_P[1]); F2.g.rotation.y = 0.55;
    const reveil = t >= huss("s3b")[0] + 0.3, b = parle("f1", t);
    F2.fm.map = !reveil ? F2.faces.dort : b && Math.sin(t * 20) > -0.2 ? F2.faces.cri : F2.faces.voit;
    F2.corps.position.y = b ? 0.04 * Math.abs(Math.sin(t * 14)) : 0; F2.jambes.forEach(j => (j.rotation.x = 0)); F2.bras.forEach(bb => bb.rotation.set(0, 0, 0));
    const offre = t >= mot("f1", "huss", 0.3) + 0.8 && t < S("s4"); F2.yaourtMain.visible = offre; if (offre) F2.bras[1].rotation.x = -1.45; F2.porte.rotation.y = 0;
  }
  // ---- the living room: the Wi-Fi on the sofa with its tea, Mamie knitting
  if (salon) {
    const debout = t >= mot("w3", "huss", 0.5) + 0.6, k = clamp((t - mot("w3", "huss", 0.5) - 0.6) / 0.5);
    animerWifi(t, { x: SA + 1.5 + 0.2 * k, y: debout ? (1 - k) * 0.3 + Math.sin(k * Math.PI) * 0.3 : 0.3, z: debout ? -2.0 + 0.9 * k : -2.15, ry: 0, assis: !debout, tasse: !debout, boit: dans(t, "fenetre") && Math.sin(t * 1.5) > 0.6, parle: ["w1", "w2", "d1", "d2", "d3", "w3"].some(id => parle(id, t)), mode: dans(t, "h5", "w3") ? "content" : dans(t, "h2", "h4") ? "fatigue" : "voit", barres: 5 });
    if (!debout && dans(t, "d1", "d2", "h4", "d3")) WIFI.bras[1].rotation.set(0, 0, -2.5 + 0.15 * Math.sin(t * 6));
    jouer(MAMIE, t, { x: SA - 2.2, y: -0.48, z: -0.85, ry: 0.3, assis: true, bouche: parle("m1", t) || parle("m2", t), teteY: dans(t, "m1", "m2") ? 0.3 : 0 });
    MAMIE.bras[0].rotation.set(-1.0 + 0.15 * Math.sin(t * 8), 0, 0.4); MAMIE.bras[1].rotation.set(-1.0 - 0.15 * Math.sin(t * 8), 0, -0.4);
    TRICOT.visible = true; TRICOT.position.set(SA - 2.2 + 0.25, 0.85, -0.85 + 0.7); TRICOT.rotation.y = 0.55;
  }
  // ---- the bedroom: the Wi-Fi back on its shelf; at night, Mamie at the desk with the tablet
  if (chambre && t >= S("retour")) {
    const ferme = mot("w4", "huss", 0.3) - 0.5, part = t >= S("w4") - 0.1, k = clamp((t - S("w4") - 0.2) / 2.2);
    if (!part) animerWifi(t, { x: CH + 0.9, y: 1.75, z: -2.5, ry: 0, mode: nuit ? "fatigue" : "content", barres: 5, brasLeves: !nuit, saut: nuit ? 0 : 0.08 * Math.abs(Math.sin(t * 7)) });
    else { const sur = t < S("w4") + 0.2; animerWifi(t, { x: CH + 0.9 + 1.6 * k, y: sur ? 1.75 : 0, z: sur ? -2.5 : lerp(-1.6, 3.4, k), ry: sur ? 0 : 0.35, marche: !sur, valise: true, parle: parle("w4", t), mode: "fatigue", barres: 0 }); }
    if (nuit) { jouer(MAMIE, t, { x: CH + 3.0, y: -0.3, z: -0.6, ry: -0.5, assis: true, bouche: Math.sin(t * 5) > 0.2 ? 1 : 0, teteX: 0.2 });
      MAMIE.bras.forEach(b => b.rotation.set(-1.3, 0, 0)); TABLETTE.visible = true; TABLETTE.position.set(CH + 2.72, 1.55, -0.08); TABLETTE.rotation.set(0.35, Math.PI - 0.5, 0); }
  } else if (chambre) animerWifi(t, { cache: true });
  // ---- the sonar rings
  const SRC = [];
  for (const id of ["s1"]) for (const s of huss(id)) SRC.push([s, CH + 0.2, -0.5, JAUNE, 5]);
  for (const id of ["s2", "s3", "s3b", "s4"]) for (const s of huss(id)) { const h = herosRue(s); SRC.push([s, h.x, h.z, JAUNE, id === "s4" ? 16 : 11]); }
  for (const [id, r] of [["r1", 40], ["r2", 26], ["r4", 20]]) for (const s of huss(id)) SRC.push([s, MAMIE_X + 1, ZC, VERT, r]);
  let n = 0;
  for (const [t0, x, z, col, rmax] of SRC) { const u = (t - t0) / 1.6; if (u < 0 || u > 1 || !rmax || n >= ONDES.length) continue;
    const o = ONDES[n++]; o.visible = true; o.position.set(x, 0.06, z); o.scale.setScalar(0.6 + rmax * doux(u)); o.material.color.set(col); o.material.opacity = 0.85 * (1 - u); }
  // during the aerial shot of the first answer: a slow ring at the far end of the town, where the Wi-Fi is
  if (t >= S("r1") - 0.1 && t < S("loin") && n < ONDES.length) { const u = ((t - S("r1")) / 1.2) % 1, o = ONDES[n++]; o.visible = true; o.position.set(MAMIE_X + 1, 0.08, ZC); o.scale.setScalar(2 + 22 * u); o.material.color.set(VERT); o.material.opacity = 0.9 * (1 - u) * clamp((t - S("r1") + 0.2) / 0.3); }
  for (let i = n; i < ONDES.length; i++) ONDES[i].visible = false;
  return nb;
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
const suitRue = (dx, dy, dz, cx, cy, cz, fov = 50) => (u, t) => { const h = herosRue(t); return { pos: [h.x + dx, dy, h.z + dz], cible: [h.x + cx, cy, h.z + cz], fov }; };

// ---------------------------------------------------------------- 2D: the bars, the note, the huss
/** The Wi-Fi gauge, top centre: a fan icon and five bars; it pulses when the level changes. */
function jauge(t) {
  const n = barres(t), x = CX, y = 205;
  if (t > EP.T.duration - 2.7) return;
  const ch = changeBarres().filter(c => t >= c && t < c + 0.6).map(c => (t - c) / 0.6)[0], k = ch != null ? 1 + 0.18 * Math.sin(ch * Math.PI) : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = "rgba(10,14,30,.62)"; ctx.beginPath(); ctx.roundRect(-160, -52, 320, 104, 30); ctx.fill();
  ctx.strokeStyle = n ? VERT : "rgba(255,255,255,.35)"; ctx.lineWidth = 9; ctx.lineCap = "round";
  for (const r of [16, 32, 48]) { ctx.beginPath(); ctx.arc(-88, 24, r, -Math.PI * 0.76, -Math.PI * 0.24); ctx.stroke(); }
  ctx.fillStyle = n ? VERT : "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(-88, 24, 6, 0, TAU); ctx.fill();
  if (!n) { ctx.strokeStyle = "#FF5A5A"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-112, -30); ctx.lineTo(-64, 14); ctx.moveTo(-64, -30); ctx.lineTo(-112, 14); ctx.stroke(); }
  for (let i = 0; i < 5; i++) { const h = 16 + i * 14; ctx.fillStyle = i < n ? VERT : "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.roundRect(-20 + i * 32, 34 - h, 20, h, 4); ctx.fill(); }
  ctx.restore();
}
/** The note left on the shelf: a sheet of paper over the picture. */
function lettre(t) {
  const a = mot("lettre", "mot", 1.9) - 0.1, b = E("lettre") - 0.15, p = sort(t, a, 0.5), q = va(t, b, 0.35);
  if (p <= 0 || q >= 1) return;
  ctx.save(); ctx.globalAlpha = p * (1 - q); ctx.translate(CX, 900 + (1 - p) * 60); ctx.rotate(-0.04);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-370 + 12, -300 + 16, 740, 600);
  ctx.fillStyle = "#FFFDF4"; ctx.fillRect(-370, -300, 740, 600);
  ctx.strokeStyle = "rgba(90,140,220,.35)"; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-340, -190 + i * 80); ctx.lineTo(340, -190 + i * 80); ctx.stroke(); }
  ctx.strokeStyle = "rgba(220,90,90,.5)"; ctx.beginPath(); ctx.moveTo(-290, -300); ctx.lineTo(-290, 300); ctx.stroke();
  ctx.restore();
  const L = [["TU ME REGARDES", "Tu"], ["JUSQU'À 3 H", "trois"], ["DU MATIN.", "matin"], ["JE PARS.", "pars"], ["— LE WI-FI", "le"]];
  L.forEach(([s, w], i) => { const t0 = mot("lettre", w, 6 + i) - 0.15; ecrire(s, CX + 20, 690 + i * 96 + (1 - p) * 60, ajuste(s, i === 4 ? 70 : 76, 640), { couleur: i === 4 ? "#C83A4A" : "#1E2A50", contour: false, alpha: p * (1 - q) * sort(t, t0, 0.3) }); });
}
const pop = (t, t0, d = 0.6) => { const u = (t - t0) / d; return u < 0 || u > 1 ? 0 : u; };
function hussPop(t, t0, txt, x, y, taille, couleur, o = {}) {
  const u = pop(t, t0, o.d || 0.7); if (!u) return;
  const s = 1 + 0.22 * Math.sin(Math.min(1, u * 3) * Math.PI), al = (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3) * (o.alpha ?? 1), tr = o.tremble ? 8 * Math.sin(t * 60) * (1 - u) : 0;
  const tl = ajuste(txt, taille, o.largeur || 620);
  ctx.save(); ctx.translate(x + tr, y - 70 * u); ctx.rotate(o.rot ?? 0.1 * Math.sin(t0 * 3.7)); ctx.scale(s, s);
  ecrire(txt, 0, 0, tl, { couleur, alpha: al }); ctx.restore();
}

// ---------------------------------------------------------------- the scene
const REPLIQUES = [["p1", "pigeon"], ["f1", "frigo"], ["w1", "wifi"], ["w2", "wifi"], ["d1", "wifi"], ["d2", "wifi"], ["d3", "wifi"], ["w3", "wifi"], ["w4", "wifi"]];
const TRAD = { p1: "« NON. MAIS J'ADORE RÉPONDRE. »", w1: "« ICI, PERSONNE NE ME REGARDE À TROIS HEURES DU MATIN. »", w2: "« ET ELLE ME DIT MERCI, ELLE. »", f1: "« NON. MAIS SI TU VEUX UN YAOURT… »", d1: "« UN : PAS DE TÉLÉPHONE AU LIT. »", d2: "« DEUX : DODO À DIX HEURES. »", d3: "« TROIS : LE THÉ CHEZ MAMIE, LE DIMANCHE. »", w3: "« … MARCHÉ CONCLU. »", w4: "« JE REPARS. »" };
const NOMS = { pigeon: "LE PIGEON :", wifi: "LE WI-FI :", frigo: "LE FRIGO :" };
scene("tout", {
  dessin(t) {
    const F = CH, A = SA, sortie = mot("loin", "sors", 1.5) - 0.25, toutes = mot("retour", "Toutes", 2.6) - 0.25;
    filmer(t, [
      P(-1, glisse({ pos: [F - 2.6, 3.0, 6.0], cible: [F + 0.1, 1.7, -2.4], fov: 54 }, { pos: [F - 2.2, 2.8, 5.0], cible: [F + 0.2, 1.7, -2.4], fov: 52 })),
      P(S("lettre") - 0.05, glisse({ pos: [F + 0.9, 2.1, 0.4], cible: [F + 0.9, 1.75, -2.7], fov: 42 }, { pos: [F + 0.9, 2.0, -0.4], cible: [F + 0.9, 1.75, -2.7], fov: 38 })),
      P(S("sans") - 0.05, glisse({ pos: [F + 0.4, 2.7, 4.4], cible: [F - 2.2, 1.3, -0.4], fov: 48 }, { pos: [F + 0.1, 2.6, 3.8], cible: [F - 2.2, 1.35, -0.4], fov: 46 })),
      P(mot("sans", "cherché", 3) - 0.2, glisse({ pos: [F - 0.9, 2.6, 2.9], cible: [F - 2.3, 1.45, 0.1], fov: 44 }, { pos: [F - 1.0, 2.55, 2.5], cible: [F - 2.3, 1.45, 0.1], fov: 42 })),
      P(S("regle") - 0.05, glisse({ pos: [F + 0.6, 2.3, 4.0], cible: [F + 0.2, 2.1, -0.5], fov: 46 }, { pos: [F + 0.5, 2.3, 3.0], cible: [F + 0.2, 2.2, -0.5], fov: 44 })),
      P(S("s1") - 0.08, glisse({ pos: [F + 0.4, 1.3, 2.6], cible: [F + 0.2, 2.6, -0.5], fov: 54 }, { pos: [F + 0.4, 1.2, 2.2], cible: [F + 0.2, 2.6, -0.5], fov: 54 })),
      P(S("regle2") - 0.05, glisse({ pos: [F - 1.6, 2.3, 1.8], cible: [F + 0.4, 2.3, -0.6], fov: 42 }, { pos: [F - 1.3, 2.3, 1.4], cible: [F + 0.4, 2.3, -0.6], fov: 38 })),
      P(S("r1") - 0.1, glisse({ pos: [16, 34, 52], cible: [-30, 0, -30], fov: 42 }, { pos: [12, 30, 44], cible: [-40, 0, -36], fov: 40 })),
      P(S("loin") - 0.05, glisse({ pos: [F - 1.2, 2.4, 2.8], cible: [F + 0.2, 2.3, -0.6], fov: 44 }, { pos: [F - 1.0, 2.4, 2.4], cible: [F + 0.2, 2.3, -0.6], fov: 40 })),
      P(sortie, glisse({ pos: [0.5, 2.2, 22.5], cible: [8.5, 1.6, 30], fov: 50 }, { pos: [0.0, 2.4, 21.5], cible: [3.0, 1.6, 27.5], fov: 50 })),
      P(S("ville") - 0.05, glisse({ pos: [-3.0, 4.6, 30], cible: [0.8, 1.4, 12], fov: 50 }, { pos: [-2.6, 4.0, 26], cible: [0.8, 1.6, 10], fov: 48 })),
      P(S("c1") - 0.05, glisse({ pos: [-1.0, 1.0, 4.5], cible: [0.6, 3.0, 16], fov: 62 }, { pos: [-1.0, 1.0, 5.5], cible: [0.6, 3.2, 16], fov: 58 })),
      P(S("carrefour") - 0.05, suitRue(1.6, 3.2, 6.5, -0.4, 1.4, -8, 50)),
      P(S("s2") - 0.08, glisse({ pos: [0.8, 1.6, ZC - 4.4], cible: [0.6, 2.4, ZC + 0.5], fov: 50 }, { pos: [0.8, 1.6, ZC - 3.8], cible: [0.6, 2.4, ZC + 0.5], fov: 50 })),
      P(S("r2") - 0.08, glisse({ pos: [3.4, 2.4, ZC + 2.2], cible: [-40, 1.8, ZC], fov: 40 }, { pos: [3.0, 2.4, ZC + 1.6], cible: [-45, 1.8, ZC], fov: 36 })),
      P(S("gauche") + 0.1, suitRue(4.5, 2.6, 2.2, -6, 1.4, -0.6, 50)),
      P(S("s3") - 0.08, fixe([-14.2, 1.7, ZC - 2.6], [-10, 2.3, ZC - 0.3], 48)),
      P(S("pigeon") - 0.05, glisse({ pos: [-10.6, 1.9, ZC - 0.8], cible: [BORNE_P[0], 1.5, BORNE_P[1]], fov: 40 }, { pos: [-10.8, 1.85, ZC - 0.4], cible: [BORNE_P[0], 1.5, BORNE_P[1]], fov: 38 })),
      P(S("h1") - 0.05, glisse({ pos: [-12.0, 1.8, ZC + 2.4], cible: [-10, 2.2, ZC - 0.3], fov: 46 }, { pos: [-11.8, 1.8, ZC + 2.2], cible: [-10, 2.25, ZC - 0.3], fov: 44 })),
      P(S("p1") - 0.05, glisse({ pos: [-10.9, 1.8, ZC - 0.2], cible: [BORNE_P[0], 1.55, BORNE_P[1]], fov: 36 }, { pos: [-11.1, 1.8, ZC + 0.2], cible: [BORNE_P[0], 1.55, BORNE_P[1]], fov: 34 })),
      P(S("s3b") - 0.08, fixe([-14.5, 1.8, ZC - 1.0], [-10, 2.2, ZC - 0.6], 52)),
      P(S("frigo") - 0.05, glisse({ pos: [-10.6, 2.4, ZC - 0.2], cible: [FRIGO_P[0], 1.5, FRIGO_P[1]], fov: 48 }, { pos: [-10.9, 2.3, ZC - 0.7], cible: [FRIGO_P[0], 1.5, FRIGO_P[1]], fov: 46 })),
      P(S("h1b") - 0.05, glisse({ pos: [-13.0, 2.2, ZC - 3.7], cible: [-10, 2.25, ZC - 0.3], fov: 44 }, { pos: [-12.8, 2.2, ZC - 3.4], cible: [-10, 2.3, ZC - 0.3], fov: 42 })),
      P(S("s4") - 0.08, glisse({ pos: [-21, 0.9, ZC - 3.2], cible: [-15.5, 3.2, ZC - 0.3], fov: 56 }, { pos: [-20.4, 0.9, ZC - 2.8], cible: [-15.5, 3.4, ZC - 0.3], fov: 56 })),
      P(S("r4") - 0.08, glisse({ pos: [-38, 2.4, ZC + 1.5], cible: [MAMIE_X, 3.0, ZC], fov: 46 }, { pos: [-42, 2.6, ZC + 1.0], cible: [MAMIE_X, 3.2, ZC], fov: 44 })),
      P(S("cinq") + 0.6, suitRue(7, 3.0, 2.4, -10, 1.8, -0.4, 50)),
      P(S("fenetre") - 0.05, glisse({ pos: [A + 0.2, 2.7, 6.8], cible: [A - 0.4, 1.4, -2.0], fov: 56 }, { pos: [A + 0.2, 2.6, 6.0], cible: [A - 0.3, 1.4, -2.0], fov: 56 })),
      P(mot("fenetre", "canapé", 3) - 0.3, glisse({ pos: [A + 1.5, 1.6, 2.8], cible: [A + 1.4, 1.35, -2.2], fov: 44 }, { pos: [A + 1.5, 1.55, 2.3], cible: [A + 1.4, 1.35, -2.2], fov: 44 })),
      P(S("h2") - 0.05, glisse({ pos: [A + 0.9, 1.7, 1.6], cible: [A + 1.2, 2.2, -4.1], fov: 38 }, { pos: [A + 0.95, 1.75, 1.0], cible: [A + 1.2, 2.25, -4.1], fov: 36 })),
      P(S("w1") - 0.05, glisse({ pos: [A + 1.5, 1.5, 2.0], cible: [A + 1.5, 1.25, -2.2], fov: 42 }, { pos: [A + 1.5, 1.45, 1.6], cible: [A + 1.5, 1.25, -2.2], fov: 42 })),
      P(S("m1") - 0.05, glisse({ pos: [A - 0.4, 2.0, 2.8], cible: [A - 2.1, 1.35, -0.9], fov: 44 }, { pos: [A - 0.6, 1.95, 2.3], cible: [A - 2.1, 1.4, -0.9], fov: 44 })),
      P(S("w2") - 0.05, fixe([A + 2.2, 1.5, 1.9], [A + 1.4, 1.25, -2.2], 42)),
      P(S("h3") - 0.05, glisse({ pos: [A + 1.0, 1.75, 1.2], cible: [A + 1.2, 2.2, -4.1], fov: 36 })),
      P(S("d1") - 0.05, glisse({ pos: [A + 1.5, 1.5, 2.0], cible: [A + 1.5, 1.25, -2.2], fov: 42 }, { pos: [A + 1.5, 1.5, 1.6], cible: [A + 1.5, 1.25, -2.2], fov: 42 })),
      P(S("h4") - 0.05, fixe([A + 1.05, 1.85, 0.4], [A + 1.2, 2.3, -4.1], 30)),
      P(S("d3") - 0.05, fixe([A + 2.2, 1.5, 1.9], [A + 1.4, 1.25, -2.2], 42)),
      P(S("m2") - 0.05, glisse({ pos: [A - 0.4, 2.0, 2.8], cible: [A - 2.1, 1.35, -0.9], fov: 44 }, { pos: [A - 0.6, 1.95, 2.3], cible: [A - 2.1, 1.4, -0.9], fov: 44 })),
      P(S("h5") - 0.05, glisse({ pos: [A + 1.0, 1.75, 1.2], cible: [A + 1.2, 2.2, -4.1], fov: 36 }, { pos: [A + 1.05, 1.8, 0.6], cible: [A + 1.2, 2.25, -4.1], fov: 34 })),
      P(S("w3") - 0.05, glisse({ pos: [A + 1.6, 1.6, 2.8], cible: [A + 1.6, 1.1, -2.0], fov: 46 }, { pos: [A + 1.6, 1.6, 2.4], cible: [A + 1.6, 1.1, -1.6], fov: 46 })),
      P(S("retour") - 0.05, (u, t) => { const z = -8 + 3.0 * (t - S("retour")); return { pos: [0.6, 1.9, z + 6.5], cible: [0.7, 1.4, z], fov: 46 }; }),
      P(toutes, glisse({ pos: [F + 0.2, 2.7, 6.8], cible: [F + 0.3, 2.0, -2.0], fov: 52 }, { pos: [F + 0.2, 2.6, 6.0], cible: [F + 0.3, 2.0, -2.0], fov: 52 })),
      P(S("fin") - 0.05, glisse({ pos: [F - 1.4, 3.0, 4.6], cible: [F - 2.4, 1.6, -1.6], fov: 54 }, { pos: [F - 1.5, 2.8, 4.0], cible: [F - 2.5, 1.6, -1.6], fov: 52 })),
      P(mot("fin", "Mais", 2.2) - 0.2, glisse({ pos: [F + 1.0, 2.2, 3.3], cible: [F + 2.9, 1.6, -0.6], fov: 46 }, { pos: [F + 1.2, 2.15, 2.8], cible: [F + 2.9, 1.65, -0.6], fov: 44 })),
      P(S("w4") - 0.05, glisse({ pos: [F - 0.6, 2.2, 4.0], cible: [F + 1.4, 1.4, -1.6], fov: 52 }, { pos: [F - 0.4, 2.0, 4.6], cible: [F + 2.0, 1.2, 0.4], fov: 52 })),
    ], EP.DUREE);
    // the huss on screen: the hero's calls (yellow), the answers (green, bigger as the Wi-Fi gets nearer), the street, the pigeon
    const hs = id => huss(id)[0];
    for (const id of ["s1", "s2", "s3"]) if (EP.SEG[id]) hussPop(t, hs(id), "HUSS HUSS HUSS !", CX, 1040, 130, JAUNE);
    hussPop(t, hs("s4"), "HUSS HUSS HUSS !", CX, 1040, 140, JAUNE, { tremble: true }); hussPop(t, huss("s4")[3], "HUSS HUSS HUSS !", CX, 1000, 140, JAUNE, { tremble: true });
    hussPop(t, hs("r1"), "huss huss huss…", CX + 120, 720, 56, VERT, { d: 1.6, alpha: 0.85 });
    hussPop(t, hs("r2"), "huss huss huss…", CX - 70, 880, 92, VERT, { d: 1.2, largeur: 540 });
    hussPop(t, hs("r4"), "HUSS HUSS HUSS !", CX, 960, 160, VERT, { d: 1.0, tremble: true });
    huss("c1").concat(huss("c1").map(x => x + 0.33)).forEach((t0, i) => hussPop(t, t0, "HUSS", CX + [-170, 160, -100, 180, 20, -180, 130, -50][i % 8], 900 + [0, 160, 300, -60, 220, 120, 360, 60][i % 8], 80 + (i % 3) * 16, ["#FFFFFF", JAUNE, "#FF9AC8", "#9AD8FF"][i % 4], { d: 0.8 }));
    hussPop(t, mot("pigeon", "répond", 1) - 0.05, "huss ?", CX + 160, 980, 90, "#D8DAE4", { d: 0.9 });
    hussPop(t, hs("s3b"), "HUSS HUSS HUSS !", CX, 1040, 130, JAUNE);
    hussPop(t, mot("frigo", "frigo", 1) - 0.1, "huss…", CX - 120, 1000, 90, "#BFE6FF", { d: 0.9 });
    const fin = va(t, EP.T.duration - 2.6, 0.6); if (fin > 0) { ctx.fillStyle = `rgba(10,14,30,${0.85 * fin})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const fin = EP.T.duration - 2.5, E2 = id => E(id) - 0.3;
    jauge(t); lettre(t);
    const nar = (id, l1, l2, m1, m2) => { texte(l1, CX, 360, ajuste(l1, 96), t, mot(id, m1, 0.5) - 0.2, { fin: E2(id) }); if (l2) texte(l2, CX, 470, ajuste(l2, 84), t, mot(id, m2, 1.5) - 0.2, { couleur: JAUNE, fin: E2(id) }); };
    nar("matin", "PLUS DE WI-FI.", "PAS EN PANNE. PARTI.", "matin", "Pas");
    texte("UN PETIT MOT…", CX, 360, ajuste("UN PETIT MOT…", 96), t, mot("lettre", "petit", 1) - 0.2, { fin: mot("lettre", "mot", 1.9) - 0.1 });
    nar("sans", "J'AI OUVERT UN LIVRE.", "OÙ EST « PASSER L'INTRO » ?", "ouvert", "bouton");
    nar("frigo", "UN FRIGO.", "SUR LE TROTTOIR.", "frigo.", "Posé");
    nar("regle", "POUR RETROUVER UN WI-FI :", "UNE SEULE MÉTHODE", "retrouver", "seule");
    nar("regle2", "S'IL EST ASSEZ PRÈS…", "IL RÉPOND", "Et", "répond");
    nar("loin", "TRÈS LOIN.", "UNE SEULE BARRE.", "Très", "Une");
    nar("ville", "TOUTE LA RUE", "A PERDU LE WI-FI", "toute", "perdu");
    nar("carrefour", "AU CARREFOUR…", null, "Au");
    nar("gauche", "DEUX BARRES.", "À GAUCHE !", "Deux", "gauche");
    nar("pigeon", "QUELQU'UN RÉPOND…", "JUSTE À CÔTÉ", "Quelqu'un", "juste");
    nar("cinq", "CINQ BARRES !", "CHEZ MAMIE JOSETTE", "Cinq", "Chez");
    nar("fenetre", "MON WI-FI.", "SUR LE CANAPÉ. AVEC UN THÉ.", "Mon", "Sur");
    nar("retour", "IL EST RENTRÉ.", "TOUTES LES BARRES.", "il", "Toutes");
    nar("fin", "MAINTENANT, C'EST MAMIE", "QUI VEILLE JUSQU'À 3 H", "Mais", "regarder");
    // the spoken lines (hero, Mamie)
    const lui = (id, qui, l1, l2) => { const a = S(id) + 0.05, b = E2(id); if (qui) texte(qui, CX, 300, ajuste(qui, 52), t, a, { fin: b, alpha: 0.8 }); texte(l1, CX, 390, ajuste(l1, 80), t, a + 0.05, { fin: b }); if (l2) texte(l2, CX, 485, ajuste(l2, 80), t, a + 0.2, { fin: b }); };
    lui("h1", null, "« TOI, T'ES PAS", "LE WI-FI. »"); lui("h2", null, "« REVIENS !", "J'AI BESOIN DE TOI ! »");
    lui("m1", "MAMIE JOSETTE :", "« IL RESTE ICI. IL", "M'AIDE À TRICOTER. »"); lui("h3", null, "« D'ACCORD…", "TU VEUX QUOI ? »");
    lui("h1b", null, "« NON MERCI. »"); lui("h4", null, "« MÊME LE", "SAMEDI ?! »"); lui("m2", "MAMIE JOSETTE :", "« AVEC DES PETITS", "GÂTEAUX. »"); lui("h5", null, "« … D'ACCORD.", "PROMIS. »");
    // the huss lines, translated
    for (const [id, qui] of REPLIQUES) { if (!EP.SEG[id]) continue; const a = S(id) + 0.05, b = Math.min(E2(id), fin - 0.2);
      texte(NOMS[qui], CX, 300, ajuste(NOMS[qui], 52), t, a, { fin: b, alpha: 0.8 });
      for (const [i, l] of couper(TRAD[id]).entries()) texte(l, CX, 390 + i * 95, ajuste(l, 78), t, a + 0.05 + i * 0.15, { couleur: JAUNE, fin: b }); }
    texte("À SUIVRE…", CX, 760, ajuste("À SUIVRE…", 120), t, fin, { couleur: JAUNE });
    texte("HUSS HUSS", CX, 900, ajuste("HUSS HUSS", 90), t, fin + 0.4, { couleur: VERT });
    texte("ANIMATION ORIGINALE", CX, 1110, 52, t, fin + 0.9, { alpha: 0.75 });
    texte("VOIX : SYNTHÈSE IA", CX, 1180, 52, t, fin + 1.0, { alpha: 0.75 });
    texte("SON : TENDANCE TIKTOK", CX, 1250, 52, t, fin + 1.1, { alpha: 0.75 });
  },
});
/** A translation on as many lines as it needs (about 20 characters each), cut at spaces. */
function couper(s) { const mots = s.split(" "), out = []; let l = ""; for (const m of mots) { if (l && (l + " " + m).length > 21) { out.push(l); l = m; } else l = l ? l + " " + m : m; } if (l) out.push(l); return out; }

// ---------------------------------------------------------------- sound
lancer({
  accent: JAUNE, boite: "#2A2E4A", motsCles: ["huss", "wi-fi", "barre", "mamie", "josette", "pigeon", "pyjama", "trois", "thé", "frigo", "livre", "intro", "samedi", "gâteaux"],
  carteMots: 3, carteMax: 14,
  decors: Object.fromEntries(EP_IDS().map(id => [id, "tout"])),
  mention: [ZONE.x1 - 6, 176, "right"],
  mentions: Object.fromEntries(EP_IDS().map(id => [id, "VOIX IA"])),
  flou: 1, grain: 0.02,
  musique: () => ({ style: "lofi", root: 50, room: false }),
  sons() {
    const sortie = mot("loin", "sors", 1.5) - 0.25;
    for (let x = sortie; x < S("c1"); x += 0.34) sfx(+x.toFixed(2), "step", { gain: 0.07 });
    for (let x = S("carrefour"); x < S("s2") - 0.1; x += 0.24) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    for (let x = S("gauche") + 0.15; x < S("s3") - 0.1; x += 0.24) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    for (let x = S("cinq") + 0.6; x < S("fenetre") - 0.2; x += 0.24) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    for (let x = S("retour"); x < mot("retour", "Toutes", 2.6) - 0.3; x += 0.34) sfx(+x.toFixed(2), "step", { gain: 0.06 });
    sfx(mot("lettre", "mot", 1.9) - 0.15, "paper", { gain: 0.12 });
    for (const c of changeBarres().slice(0, 3)) sfx(c + 0.15, "pop_hi", { gain: 0.1 });
    sfx(mot("retour", "Toutes", 2.6) - 0.1, "chime", { gain: 0.1 });
    sfx(mot("w4", "huss", 0.3) + 0.25, "door", { gain: 0.09 });
  },
  voix: { bed: 0.2, duck: 0.6 },
});
function EP_IDS() { return ["matin", "lettre", "sans", "regle", "s1", "regle2", "r1", "loin", "ville", "c1", "carrefour", "s2", "r2", "gauche", "s3", "pigeon", "h1", "p1", "s3b", "frigo", "f1", "h1b", "s4", "r4", "cinq", "fenetre", "h2", "w1", "m1", "w2", "h3", "d1", "d2", "h4", "d3", "m2", "h5", "w3", "retour", "fin", "w4"]; }
