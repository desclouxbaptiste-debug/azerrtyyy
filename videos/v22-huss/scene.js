// « Huss huss » — an original meme video in a blocky video-game style: at night the whole town is "at the party",
// a boy runs alone under the moon, panting "huss… huss…" between his lines… then he turns round: his mates, his big
// brother and the baker are all jogging behind him. "The party is a jog, bro." Characters, town and lines are ours
// (no game's logo, name, character or sound is used). Voices: ElevenLabs library voices.
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2;
const JAUNE = "#FFD23F";
const st = creerStudio({ antialias: true });
st.camera.far = 2500;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.scene.fog = new THREE.Fog("#141C30", 30, 120);
st.scene.background = new THREE.Color("#141C30");
const lam = o => new THREE.MeshLambertMaterial(o);
const FILTRE = "saturate(1.12) contrast(1.06)";
const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function toile2d(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
const repete = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };

// ---------------------------------------------------------------- the night sky: gradient, stars, a big moon
const ciel = toile2d(2048, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#070B1C"); g.addColorStop(0.38, "#18244A"); g.addColorStop(0.5, "#3A3E6A"); g.addColorStop(0.52, "#141C30"); g.addColorStop(1, "#141C30");
  x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(235,240,255,${0.3 + r() * 0.7})`; const s = r() < 0.08 ? 3 : 2; x.fillRect(r() * w, r() * 470, s, s); }
  const l = x.createRadialGradient(1260, 250, 0, 1260, 250, 190); l.addColorStop(0, "rgba(255,250,220,.55)"); l.addColorStop(1, "rgba(255,250,220,0)"); x.fillStyle = l; x.fillRect(1000, 0, 520, 500);
  x.fillStyle = "#FFF6D8"; x.beginPath(); x.arc(1260, 250, 70, 0, TAU); x.fill(); x.fillStyle = "rgba(200,190,160,.5)"; for (const [a, b, c] of [[1240, 235, 14], [1285, 270, 10], [1262, 285, 7]]) { x.beginPath(); x.arc(a, b, c, 0, TAU); x.fill(); }
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; dome.rotation.y = 2.2; st.scene.add(dome);
st.ciel.intensity = 1.0; st.ciel.color.set("#8C9CD8"); st.ciel.groundColor.set("#2A2E3E");
st.key.intensity = 0.7; st.key.color.set("#C8D4FF"); st.key.position.set(-30, 50, -60); st.key.target.position.set(0, 0, -40);
st.contre.intensity = 0.35;

// ---------------------------------------------------------------- the blocky town: road, pavements, houses, lamps, cube trees
const ville = new THREE.Group(); st.plateau.add(ville);
const Z0 = 40, Z1 = -260;   // the street runs along -z
{
  const L = Z0 - Z1, zc = (Z0 + Z1) / 2;
  const herbe = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#2E6A3A"; x.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 140; i++) { x.fillStyle = r() > 0.5 ? "#367A44" : "#285E34"; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 16) * 4, 4, 4); } }), 60, 60);
  plan(ville, lam({ map: herbe }), 400, 400, 0, -0.01, zc, 0, -Math.PI / 2);
  const route = repete(toile2d(64, 128, (x, w, h) => { x.fillStyle = "#2C2E34"; x.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 120; i++) { x.fillStyle = r() > 0.5 ? "#34363C" : "#26282E"; x.fillRect(Math.floor(r() * 16) * 4, Math.floor(r() * 32) * 4, 4, 4); } x.fillStyle = "#E8E4D0"; x.fillRect(w / 2 - 3, 10, 6, 50); }), 1, L / 8);
  plan(ville, lam({ map: route }), 7, L, 0, 0.0, zc, 0, -Math.PI / 2);
  const trottoir = repete(toile2d(64, 64, (x, w, h) => { x.fillStyle = "#9A9CA4"; x.fillRect(0, 0, w, h); x.fillStyle = "#7E8088"; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); }), 1, L / 2.5);
  for (const s of [-1, 1]) { boite(ville, lam({ map: trottoir }), 2.6, 0.18, L, s * 4.8, 0.09, zc); boite(ville, lam({ color: "#B8BAC0" }), 0.2, 0.22, L, s * 3.6, 0.11, zc); }
}
// a window texture: warm light or dark, with crossbars
const fenetre = (allumee, teinte = "#FFD98A") => toile2d(32, 32, (x, w, h) => { x.fillStyle = allumee ? teinte : "#1C2234"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(w / 2 - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.strokeStyle = "#E8E0D0"; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); });
const F_ON = fenetre(true), F_OFF = fenetre(false);
const COULEURS = ["#E05A4A", "#4A8CE0", "#F2C14E", "#5CC46A", "#B06AE0", "#F28A3A", "#4AC8C0", "#E06A9A"];
const TOITS = ["#5A2E2A", "#2E3A5A", "#4A3A2A", "#2E4A34"];
const panneaux = {};
function enseigne(txt, fond, encre, w = 512, h = 128, taille = 76) { return toile2d(w, h, (x, W2, H2) => { x.fillStyle = fond; x.fillRect(0, 0, W2, H2); x.strokeStyle = encre; x.lineWidth = 8; x.strokeRect(6, 6, W2 - 12, H2 - 12); x.fillStyle = encre; x.font = `bold ${taille}px MontX, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, W2 / 2, H2 / 2 + 4); }); }
/** A house on side s (+1 right, -1 left), its front facing the street. */
function maison(s, z, i, o = {}) {
  const g = new THREE.Group(); g.position.set(s * (10 + (o.recul || 0)), 0, z); g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; ville.add(g);
  const w = o.w || 9, h = o.h || 6 + (i % 3), d = 8, coul = o.couleur || COULEURS[i % COULEURS.length];
  boite(g, lam({ color: coul }), w, h, d, 0, h / 2, -d / 2);
  boite(g, lam({ color: "#E8E4DA" }), w + 0.3, 0.35, d + 0.3, 0, h + 0.17, -d / 2);
  if (!o.plat) { const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, 3)]); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + 0.6, bevelEnabled: false }), lam({ color: TOITS[i % TOITS.length] })); m.position.set(0, h + 0.3, -d - 0.3); g.add(m); }
  const fen = [];
  for (let e = 0; e < Math.floor(h / 3); e++) for (const fx of [-w / 3, w / 3]) { const allumee = o.toutes ?? ((i * 7 + e * 3 + (fx > 0 ? 1 : 0)) % 3 !== 0); const m = new THREE.MeshBasicMaterial({ map: allumee ? F_ON : F_OFF, fog: true }); fen.push(m); plan(g, m, 1.6, 1.6, fx, 1.9 + e * 3, 0.02); }
  boite(g, lam({ color: "#5A3A2A" }), 1.4, 2.4, 0.2, 0, 1.2, 0.05); boite(g, lam({ color: "#E8C24A" }), 0.12, 0.12, 0.12, 0.45, 1.2, 0.2);
  boite(g, lam({ color: "#C8C4BA" }), 2.2, 0.25, 1.2, 0, 0.12, 0.6);
  return { g, fen, h, w };
}
// cube trees and street lamps
function arbre(x, z, s = 1) { boite(ville, lam({ color: "#5A3E2A" }), 0.6 * s, 2.4 * s, 0.6 * s, x, 1.2 * s, z); boite(ville, lam({ color: "#3E8A4A" }), 2.6 * s, 2.2 * s, 2.6 * s, x, 3.3 * s, z); boite(ville, lam({ color: "#4EA05A" }), 1.6 * s, 1.2 * s, 1.6 * s, x, 4.9 * s, z); }
const LAMPES = [];
function lampadaire(x, z) {
  boite(ville, lam({ color: "#2A2E3A" }), 0.25, 5.2, 0.25, x, 2.6, z); boite(ville, lam({ color: "#2A2E3A" }), Math.abs(x) > 0 ? 1.4 : 0.2, 0.2, 0.25, x - Math.sign(x) * 0.6, 5.2, z);
  const b = boite(ville, new THREE.MeshBasicMaterial({ color: "#FFE6A8" }), 0.6, 0.3, 0.6, x - Math.sign(x) * 1.2, 5.0, z);
  const l = new THREE.PointLight("#FFD89A", 9, 18, 1.6); l.position.set(x - Math.sign(x) * 1.2, 4.6, z); ville.add(l); LAMPES.push(l);
  const halo = plan(ville, new THREE.MeshBasicMaterial({ color: "#FFE2A0", transparent: true, opacity: 0.12, depthWrite: false }), 3.6, 0.05, x - Math.sign(x) * 1.0, 0.03, z, 0, -Math.PI / 2); halo.scale.y = 70;
}
const MAISONS = [];
{
  let i = 0;
  for (let z = 30; z > Z1 + 20; z -= 13) for (const s of [-1, 1]) {
    const special = (s > 0 && Math.abs(z - -35) < 6) || (s < 0 && Math.abs(z - -74) < 6) || (s > 0 && Math.abs(z - -113) < 6);
    if (!special) MAISONS.push(maison(s, z, i)); i++;
    if ((i % 3) === 0) arbre(s * 7.2, z - 6.5, 0.9 + (i % 2) * 0.2);
  }
  for (let z = 26; z > Z1 + 20; z -= 18) for (const s of [-1, 1]) lampadaire(s * 6.4, z + (s > 0 ? 9 : 0));
}
// the party house (right, z -35): purple, a banner, balloons, windows glowing pink and blue (slow, no flashing)
const FETE = maison(1, -35, 4, { w: 12, h: 9, couleur: "#7A4AC8", toutes: true, plat: true, recul: 1 });
{
  const b = plan(FETE.g, new THREE.MeshBasicMaterial({ map: enseigne("SOIRÉE", "#FF4FA0", "#FFFFFF", 512, 128, 84) }), 6, 1.5, 0, 7.8, 0.05);
  const r = rng(21); for (let k = 0; k < 9; k++) { const c = ["#FF4F6A", "#4FC8FF", "#FFD23F", "#7AFF6A"][k % 4]; const ba = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), lam({ color: c, emissive: c, emissiveIntensity: 0.25 })); ba.scale.y = 1.2; ba.position.set(-5.5 + k * 1.4, 9.6 + r() * 0.8, 0.3); FETE.g.add(ba); }
}
// the big brother's house (left, z -74): his room lit at the top, a "PARTI" note on the door
const FRERE = maison(-1, -74, 2, { w: 9, h: 9, couleur: "#3A6AD0", toutes: false });
plan(FRERE.g, new THREE.MeshBasicMaterial({ map: F_ON }), 2.2, 2.2, 0, 7.6, 0.03);
plan(FRERE.g, new THREE.MeshBasicMaterial({ map: enseigne("PARTI", "#F4F0E2", "#2A2E3A", 256, 128, 60) }), 0.9, 0.45, 0, 1.6, 0.17);
// the bakery (right, z -113): its sign and a "FERMÉ" board hanging on the door
const BOUL = maison(1, -113, 6, { w: 10, h: 6, couleur: "#F2E2C0", toutes: false, plat: true });
plan(BOUL.g, new THREE.MeshBasicMaterial({ map: enseigne("BOULANGERIE", "#3A2A1E", "#F4D9A0", 768, 128, 70) }), 7, 1.2, 0, 5.0, 0.05);
plan(BOUL.g, new THREE.MeshBasicMaterial({ map: enseigne("FERMÉ", "#C83A3A", "#FFFFFF", 256, 128, 64) }), 1.0, 0.5, 0, 1.7, 0.17);
plan(BOUL.g, lam({ color: "#C89A5A", emissive: "#3A2A10" }), 3.2, 1.6, -3, 1.8, 0.03); plan(BOUL.g, lam({ color: "#C89A5A", emissive: "#3A2A10" }), 3.2, 1.6, 3, 1.8, 0.03);

// ---------------------------------------------------------------- blocky characters: cube head with a painted face, box body, swinging limbs
const persos = new THREE.Group(); st.plateau.add(persos);
function visage(peau, o = {}) {
  const faire = bouche => toile2d(64, 64, (x, w, h) => {
    x.fillStyle = peau; x.fillRect(0, 0, w, h);
    x.fillStyle = "#1A1A22"; const oy = o.surpris ? -3 : 0;
    x.fillRect(16, 22 + oy, 9, 12); x.fillRect(39, 22 + oy, 9, 12); x.fillStyle = "#FFFFFF"; x.fillRect(18, 24 + oy, 3, 3); x.fillRect(41, 24 + oy, 3, 3);
    x.fillStyle = o.sourcils || "#3A2A1E"; x.fillRect(14, 16 + oy * 2, 13, 3); x.fillRect(37, 16 + oy * 2, 13, 3);
    x.fillStyle = "rgba(230,110,110,.35)"; x.fillRect(9, 38, 8, 5); x.fillRect(47, 38, 8, 5);
    x.fillStyle = "#3A1A1A";
    if (bouche === 0) { x.fillRect(24, 44, 16, 3); x.fillRect(22, 41, 3, 4); x.fillRect(39, 41, 3, 4); }
    else if (bouche === 1) { x.fillRect(26, 40, 12, 10); x.fillStyle = "#C85A5A"; x.fillRect(28, 45, 8, 4); }
    else { x.fillRect(27, 39, 10, 13); x.fillStyle = "#C85A5A"; x.fillRect(29, 46, 6, 5); }
  });
  return [faire(0), faire(1), faire(2)];
}
function bloc({ peau = "#E8B48A", haut, bas = "#2A2E3A", chaussures = "#F2F2F2", casquette = null, toque = false, tablier = false, bandeau = null, taille = 1, sourcils }) {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps); g.scale.setScalar(taille);
  const M = c => lam({ color: c });
  const jambes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.26, 1.0, 0); corps.add(p); boite(p, M(bas), 0.48, 0.9, 0.5, 0, -0.45, 0); boite(p, M(chaussures), 0.52, 0.16, 0.62, 0, -0.92, 0.05); return p; });
  boite(corps, M(haut), 1.04, 1.0, 0.54, 0, 1.5, 0);
  if (tablier) boite(corps, M("#F4F2EC"), 0.8, 0.9, 0.04, 0, 1.4, 0.29);
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.78, 1.92, 0); corps.add(p); boite(p, M(haut), 0.46, 0.7, 0.48, 0, -0.3, 0); boite(p, M(peau), 0.42, 0.32, 0.44, 0, -0.78, 0); return p; });
  const tete = new THREE.Group(); tete.position.y = 2.0; corps.add(tete);
  const faces = visage(peau, { sourcils }), facesS = visage(peau, { sourcils, surpris: true });
  const fm = new THREE.MeshLambertMaterial({ map: faces[0] }), cote = M(peau);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), [cote, cote, cote, cote, fm, cote]); t.position.y = 0.42; tete.add(t);
  if (casquette) { boite(tete, M(casquette), 0.84, 0.22, 0.84, 0, 0.88, 0); boite(tete, M(casquette), 0.7, 0.06, 0.4, 0, 0.8, 0.55); }
  if (toque) { cylindre(tete, M("#F8F6F0"), 0.42, 0.36, 0.6, 0, 1.1, 0, 10); }
  if (bandeau) boite(tete, M(bandeau), 0.82, 0.12, 0.82, 0, 0.72, 0);
  return { g, corps, jambes, bras, tete, fm, faces, facesS };
}
/** Pose a blocky character: run cycle (course 0..1), mouth (0 closed, 1 talking, 2 panting), surprise. */
function jouer(q, t, o = {}) {
  q.g.visible = !o.cache; if (o.cache) return;
  q.g.position.set(o.x || 0, 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, 0);
  const c = o.course ?? 0, ph = t * (o.cadence || 9) + (o.phase || 0), s = Math.sin(ph);
  q.jambes[0].rotation.x = 0.85 * s * c; q.jambes[1].rotation.x = -0.85 * s * c;
  q.bras[0].rotation.x = -0.75 * s * c - 0.25 * c; q.bras[1].rotation.x = 0.75 * s * c - 0.25 * c;
  q.bras[0].rotation.z = 0.08; q.bras[1].rotation.z = -0.08;
  if (o.brasLeves) { q.bras[0].rotation.set(-2.6, 0, 0.35); q.bras[1].rotation.set(-2.6, 0, -0.35); }
  q.corps.position.y = 0.1 * Math.abs(Math.cos(ph)) * c; q.corps.rotation.x = 0.14 * c;
  q.tete.rotation.set(o.teteX || 0, o.teteY || 0, 0);
  const b = o.bouche ?? 0, jeu = o.surpris ? q.facesS : q.faces;
  q.fm.map = jeu[b === 0 ? 0 : b === 2 ? 2 : (Math.sin(t * 22) > -0.2 ? 1 : 0)];
}
const HEROS = bloc({ peau: "#E8B48A", haut: "#3A7BE0", casquette: "#E04A3A", chaussures: "#F4F4F4" });
const POTES = [bloc({ peau: "#C88A5E", haut: "#3EB45A", casquette: "#2E8A44", sourcils: "#1A1210" }), bloc({ peau: "#F0C8A4", haut: "#F28A3A", bandeau: "#FFFFFF" }), bloc({ peau: "#8A5A3C", haut: "#A85AE0", sourcils: "#140E0A" })];
const FRANGIN = bloc({ peau: "#E8B48A", haut: "#D23A3A", taille: 1.16, casquette: "#1E1E26" });
const BOULANGERE = bloc({ peau: "#F2CCAA", haut: "#F8F6F0", bas: "#3A3A44", toque: true, tablier: true, sourcils: "#8A6A40" });
const VOISIN = bloc({ peau: "#E2B08C", haut: "#8A8C96", bas: "#5A5C66", bandeau: "#E04A3A", sourcils: "#D8D8D8" });
const FOULE = [POTES[0], POTES[1], POTES[2], FRANGIN, BOULANGERE, VOISIN];
const TOUS = [HEROS, ...FOULE];

// ---------------------------------------------------------------- timing helpers (mouths, the "huss" words)
function motsDe(id) { const sg = EP.SEG[id]; return sg ? sg.sentences.flatMap(s => s.words) : []; }
function bouche(ids, t) {
  for (const id of ids) { const sg = EP.SEG[id]; if (!sg || t < sg.start || t > sg.next) continue;
    for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return /^huss/i.test(w.w) ? 2 : 1; }
  return 0;
}
const HUSS = () => EP.ORDRE.flatMap(id => motsDe(id).filter(w => /^huss/i.test(w.w)).map(w => w.s));

// ---------------------------------------------------------------- where everyone is
const V = 3.2;   // running speed (m/s)
const zHeros = t => { const ts = S("attends") + 0.2; return t < ts ? 22 - V * t : 22 - V * ts - V * 0.4 * (1 - Math.exp(-(t - ts) * 2.5)); };
function scene3d(t) {
  const ts = S("attends") + 0.2, tf = S("footing"), tr = mot("footing", "huss", 6) - 0.3, arret = t > ts, zs = zHeros(ts + 5);
  const surpris = t > ts && t < tf + 1.5;
  const zh = t < tr ? zHeros(t) : zs - V * (t - tr);
  jouer(HEROS, t, { z: zh, x: 0.4, ry: arret && t < tr ? lerp(Math.PI, 0.25, clamp((t - ts) / 0.6)) : Math.PI, course: arret && t < tr ? 1 - clamp((t - ts) / 0.4) : 1, bouche: bouche(["ville", "potes", "frere", "boulangere", "moi", "demain", "attends"], t) || (t > 3 && !arret ? (Math.sin(t * 4) > 0.6 ? 2 : 0) : 0), surpris });
  FOULE.forEach((q, i) => {
    const visible = t > S("attends") - 0.4;
    const dx = [-1.6, 1.4, -0.4, 2.4, -2.6, 0.8][i], dz = [3.0, 3.4, 4.6, 5.4, 6.0, 7.2][i];
    const ta0 = S("attends") - 0.4, zArr = zs + dz - 0.6;
    let z = Math.max(zArr, zs + dz + 14 - V * 1.25 * (t - ta0));
    const stop = z <= zArr + 0.01 && t < tr;
    if (t > tr) z = zArr - V * (t - tr);
    jouer(q, t, { cache: !visible, z, x: dx, ry: Math.PI, course: stop ? 0.25 : 1, phase: i * 1.3, bouche: i === 0 ? bouche(["footing"], t) : (stop ? (Math.sin(t * 5 + i) > 0.4 ? 2 : 0) : 2), brasLeves: i === 4 && stop && t < tr && false });
  });
  const k = 0.5 + 0.5 * Math.sin(t * 2.2);   // the party windows: slow pink <-> blue
  FETE.fen.forEach((m, j) => m.color.setRGB(lerp(1, 0.55, j % 2 ? k : 1 - k), lerp(0.55, 0.8, j % 2 ? k : 1 - k), 1));
}

// ---------------------------------------------------------------- camera (shots joined by a short dissolve)
const tampon = Object.assign(document.createElement("canvas"), { width: W, height: H });
const doux = u => u * u * (3 - 2 * u);
const glisse = (a, b = a) => u => { const k = doux(u); return { fov: lerp(a.fov ?? 60, b.fov ?? a.fov ?? 60, k), pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), cible: a.cible.map((v, i) => lerp(v, b.cible[i], k)) }; };
const P = (t0, cam) => ({ t0, cam });
function prise(t, p, fin) {
  const c = p.cam(clamp((t - p.t0) / Math.max(0.01, fin - p.t0)), t);
  scene3d(t); st.tourner(ctx, 0, 0, W, H, { fov: c.fov ?? 60, pos: c.pos, cible: c.cible, filtre: FILTRE });
}
function filmer(t, liste, fin) {
  let i = 0;
  while (i + 1 < liste.length && t >= liste[i + 1].t0) i++;
  const bout = j => (j + 1 < liste.length ? liste[j + 1].t0 : fin), d = t - liste[i].t0;
  if (i > 0 && d < 0.18) {
    prise(t, liste[i - 1], bout(i - 1) + 0.18); tampon.getContext("2d").drawImage(cv, 0, 0);
    fondNoir(); prise(t, liste[i], bout(i));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - d / 0.18; ctx.drawImage(tampon, 0, 0); ctx.restore();
  } else prise(t, liste[i], bout(i));
  let g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, "rgba(6,8,16,.78)"); g.addColorStop(1, "rgba(6,8,16,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 700);
  g = ctx.createLinearGradient(0, 1150, 0, H); g.addColorStop(0, "rgba(6,8,16,0)"); g.addColorStop(1, "rgba(6,8,16,.8)"); ctx.fillStyle = g; ctx.fillRect(0, 1150, W, H - 1150);
}
// cameras that follow the runner
const devant = (dist, haut, fov, dx = 0.5, regardY = 2.2) => (u, t) => { const z = zHeros(t); return { pos: [dx, haut, z - dist], cible: [0.3, regardY, z], fov }; };
const cote = (u, t) => { const z = zHeros(t); return { pos: [5.0, 2.4, z - 3.0], cible: [0.4, 1.9, z], fov: 50 }; };

// ---------------------------------------------------------------- the one scene: all the shots
const pop = (t, t0) => { const u = (t - t0) / 0.55; return u < 0 || u > 1 ? 0 : u; };
scene("ville", {
  dessin(t) {
    const h = id => mot(id, "huss", 2) - 0.25;
    const ts = S("attends") + 0.2, tf = S("footing"), tr = mot("footing", "huss", 6) - 0.3, zs = zHeros(ts + 5);
    filmer(t, [
      P(-1, (u, t) => { const z = zHeros(t); return { pos: [4 - 2.5 * doux(u), 11 - 7 * doux(u), z - 22 + 10 * doux(u)], cible: [0, 1.5, z + 4], fov: 50 }; }),
      P(h("ville"), devant(5.2, 2.5, 44)),
      P(S("potes") - 0.1, glisse({ pos: [1.5, 2.6, -24], cible: [11, 5.5, -36], fov: 56 }, { pos: [2.5, 2.4, -27], cible: [11, 5.5, -36], fov: 50 })),
      P(h("potes"), cote),
      P(S("frere") - 0.1, glisse({ pos: [-1.5, 3.0, -64], cible: [-11, 6.5, -75], fov: 52 }, { pos: [-2.5, 3.2, -67], cible: [-11, 7.2, -75], fov: 44 })),
      P(h("frere"), devant(5.0, 2.1, 46, -0.8)),
      P(S("boulangere") - 0.1, glisse({ pos: [0.5, 1.8, -124], cible: [11, 3.2, -113], fov: 52 }, { pos: [2.0, 1.8, -121], cible: [11, 3.0, -113], fov: 46 })),
      P(h("boulangere"), devant(4.4, 0.9, 56, 0.4, 2.6)),
      P(S("moi") - 0.1, (u, t) => { const z = zHeros(t); return { pos: [6.5, 2.8, z - 4], cible: [0.4, 2.2, z], fov: 52 }; }),
      P(mot("moi", "lune", 9) - 0.4, (u, t) => { const z = zHeros(t); return { pos: [1.5, 1.0, z - 5], cible: [-2, 6 + 3 * doux(u), z + 20], fov: 60 }; }),
      P(S("demain") - 0.1, devant(3.6, 0.7, 54, -1.0, 2.8)),
      P(ts - 0.15, (u, t) => { const z = zHeros(t); return { pos: [0.6, 2.5, z - 4.6], cible: [0.4, 2.3, z], fov: 44 }; }),
      P(ts + 0.7, glisse({ pos: [-0.6, 2.7, zs - 1.6], cible: [0.4, 2.0, zs + 8], fov: 56 }, { pos: [-0.8, 2.8, zs - 1.9], cible: [0.4, 2.2, zs + 6], fov: 50 })),
      P(tf - 0.1, glisse({ pos: [-4.2, 2.8, zs - 2.2], cible: [-0.8, 2.1, zs + 2.2], fov: 58 }, { pos: [-4.0, 2.8, zs - 1.8], cible: [-0.8, 2.1, zs + 2.2], fov: 54 })),
      P(tr, glisse({ pos: [3.4, 3.2, zs - 16], cible: [0, 2.0, zs - 3], fov: 54 }, { pos: [3.0, 3.4, zs - 20], cible: [0, 2.0, zs - 10], fov: 54 })),
    ], EP.DUREE);
    for (const th of HUSS()) {   // the big yellow HUSS, bouncing up (no flash)
      const u = pop(t, th); if (!u) continue;
      const s = 1 + 0.25 * Math.sin(Math.min(1, u * 3) * Math.PI), a = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
      ctx.save(); ctx.translate(CX + 90 * Math.sin(th * 7.1), 1080 - 90 * u); ctx.rotate(0.12 * Math.sin(th * 3.7)); ctx.scale(s, s);
      ecrire("HUSS", 0, 0, 150, { couleur: JAUNE, alpha: a }); ctx.restore();
    }
    const fin = va(t, EP.T.duration - 2.3, 0.6); if (fin > 0) { ctx.fillStyle = `rgba(6,8,16,${0.78 * fin})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const ts = S("attends") + 0.2, fin = EP.T.duration - 2.2;
    texte("QUAND TOUTE LA VILLE", CX, 360, ajuste("QUAND TOUTE LA VILLE", 74), t, 0.5, { fin: S("potes") - 0.2 });
    texte("EST EN SOIRÉE…", CX, 460, ajuste("EST EN SOIRÉE…", 80), t, mot("ville", "soirée", 1.5) - 0.3, { couleur: JAUNE, fin: S("potes") - 0.2 });
    texte("MES POTES", CX, 380, ajuste("MES POTES", 100), t, S("potes"), { fin: S("frere") - 0.2 });
    texte("→ EN SOIRÉE", CX, 490, ajuste("→ EN SOIRÉE", 80), t, mot("potes", "soirée", 1) - 0.2, { couleur: JAUNE, fin: S("frere") - 0.2 });
    texte("MON GRAND FRÈRE", CX, 380, ajuste("MON GRAND FRÈRE", 90), t, S("frere"), { fin: S("boulangere") - 0.2 });
    texte("→ EN SOIRÉE", CX, 490, ajuste("→ EN SOIRÉE", 80), t, mot("frere", "soirée", 1) - 0.2, { couleur: JAUNE, fin: S("boulangere") - 0.2 });
    texte("LA BOULANGÈRE", CX, 380, ajuste("LA BOULANGÈRE", 96), t, S("boulangere"), { fin: S("moi") - 0.2 });
    texte("→ EN SOIRÉE", CX, 490, ajuste("→ EN SOIRÉE", 80), t, mot("boulangere", "soirée", 1.5) - 0.2, { couleur: JAUNE, fin: S("moi") - 0.2 });
    texte("ET MOI ?", CX, 380, ajuste("ET MOI ?", 120), t, S("moi"), { couleur: JAUNE, fin: S("demain") - 0.2 });
    texte("JE COURS. TOUT SEUL.", CX, 500, ajuste("JE COURS. TOUT SEUL.", 70), t, mot("moi", "cours", 1) - 0.2, { fin: S("demain") - 0.2 });
    texte("DEMAIN, C'EST MOI", CX, 380, ajuste("DEMAIN, C'EST MOI", 84), t, S("demain"), { fin: ts - 0.2 });
    texte("LE PLUS RAPIDE", CX, 480, ajuste("LE PLUS RAPIDE", 90), t, mot("demain", "rapide", 1.5) - 0.2, { couleur: JAUNE, fin: ts - 0.2 });
    texte("ATTENDS…", CX, 400, ajuste("ATTENDS…", 130), t, S("attends"), { fin: S("footing") - 0.1 });
    texte("LA SOIRÉE…", CX, 380, ajuste("LA SOIRÉE…", 110), t, mot("footing", "soirée", 3) - 0.2, { fin: fin - 0.2 });
    texte("C'ÉTAIT UN FOOTING", CX, 500, ajuste("C'ÉTAIT UN FOOTING", 84), t, mot("footing", "footing", 4) - 0.2, { couleur: JAUNE, fin: fin - 0.2 });
    texte("ET TOI ?", CX, 760, ajuste("ET TOI ?", 140), t, fin, { couleur: JAUNE });
    texte("EN SOIRÉE", CX, 900, ajuste("EN SOIRÉE", 90), t, fin + 0.3);
    texte("OU EN FOOTING ?", CX, 1000, ajuste("OU EN FOOTING ?", 90), t, fin + 0.5);
    texte("ANIMATION ORIGINALE", CX, 1170, 52, t, fin + 0.8, { alpha: 0.75 });
    texte("VOIX : ELEVENLABS", CX, 1240, 52, t, fin + 0.9, { alpha: 0.75 });
  },
});

// ---------------------------------------------------------------- sound
const IDS = ["ville", "potes", "frere", "boulangere", "moi", "demain", "attends", "footing"];
lancer({
  accent: JAUNE, boite: "#2A2E4A", motsCles: ["huss", "soirée", "footing", "cours", "rapide", "attends"],
  carteMots: 3, carteMax: 14,
  decors: Object.fromEntries(IDS.map(id => [id, "ville"])),
  flou: 1, grain: 0.02,
  musique: () => ({ style: "trap", root: 45, room: false }),
  sons() {
    const ts = S("attends") + 0.2, tr = mot("footing", "huss", 6) - 0.3;
    for (let x = 0.3; x < ts; x += Math.PI / 9) sfx(+x.toFixed(2), "step", { gain: 0.09 });
    for (let x = S("attends") - 0.3; x < ts + 1.6; x += Math.PI / 18) sfx(+x.toFixed(2), "step", { gain: 0.07 });
    for (let x = tr; x < EP.T.duration - 2.2; x += Math.PI / 18) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    sfx(S("attends") - 0.1, "whoosh", { gain: 0.12 });
  },
  voix: { bed: 0.22, duck: 0.6 },
});
