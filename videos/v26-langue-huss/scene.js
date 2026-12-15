// « La langue huss » — the silliest one yet: one morning the whole town speaks only "huss" (subtitled); the baker, a
// pigeon, the fridge, both socks, the mayor and his megaphone, a whale in the fountain, pizzas, the sofa and a house
// all speak it; the hero understands nothing, tries "huss huss huss?" and orders forty pizzas. The hero is the only
// French voice (ElevenLabs, Zak); every "huss" voice is the trending clip, pitched per character.
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2;
const JAUNE = "#FFD23F";
const st = creerStudio({ antialias: true });
st.camera.far = 2500;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.scene.fog = new THREE.Fog("#C4DFF0", 45, 170);
st.scene.background = new THREE.Color("#C4DFF0");
const lam = o => new THREE.MeshLambertMaterial(o);
const FILTRE = "saturate(1.12) contrast(1.06)";
const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function toile2d(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }
const repete = (t, rx, ry) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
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
const fenetre = (allumee, teinte = "#FFD98A") => toile2d(32, 32, (x, w, h) => { x.fillStyle = allumee ? teinte : "#7FA6C8"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(w / 2 - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.strokeStyle = "#E8E0D0"; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); });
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
  b.material.color.set("#E8E4D8");
}
const MAISONS = [];
{
  let i = 0;
  for (let z = 30; z > Z1 + 20; z -= 13) for (const s of [-1, 1]) {
    const special = false;
    if (!special) MAISONS.push(maison(s, z, i)); i++;
    if ((i % 3) === 0) arbre(s * 7.2, z - 6.5, 0.9 + (i % 2) * 0.2);
  }
  for (let z = 26; z > Z1 + 20; z -= 18) for (const s of [-1, 1]) lampadaire(s * 6.4, z + (s > 0 ? 9 : 0));
}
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

// ---------------------------------------------------------------- the morning sky: blue, blocky white clouds (the moon comes later, on its own)
const ciel = toile2d(2048, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2E6FD0"); g.addColorStop(0.4, "#6FA8E8"); g.addColorStop(0.5, "#C4DFF0"); g.addColorStop(0.52, "#C4DFF0"); g.addColorStop(1, "#C4DFF0");
  x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 26; i++) { const cx = r() * w, cy = 120 + r() * 330, s = 18 + r() * 16; x.fillStyle = "rgba(255,255,255,.92)"; for (let k = 0; k < 5; k++) x.fillRect(cx + (k - 2) * s * 1.1, cy - (k % 2) * s * 0.7, s * 1.6, s * (1 + (k % 2) * 0.6)); }
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; st.scene.add(dome);
st.ciel.intensity = 1.35; st.ciel.color.set("#F2F6FF"); st.ciel.groundColor.set("#5A6A4A");
st.key.intensity = 1.1; st.key.color.set("#FFF2DC"); st.key.position.set(40, 60, 30); st.key.target.position.set(0, 0, -40);
st.contre.intensity = 0.4;

// ---------------------------------------------------------------- the cast
const M = c => lam({ color: c });
const HEROS = bloc({ peau: "#E8B48A", haut: "#9AD0F5", bas: "#9AD0F5", chaussures: "#F2D24A" });   // pyjama and yellow slippers
{ const c = M("#5A3A24"); boite(HEROS.tete, c, 0.84, 0.2, 0.84, 0, 0.88, 0); for (const [x, z] of [[-0.25, 0.1], [0.1, -0.2], [0.3, 0.25]]) { const p = boite(HEROS.tete, c, 0.22, 0.28, 0.22, x, 1.05, z); p.rotation.z = x * 1.2; }
  for (let i = 0; i < 4; i++) boite(HEROS.corps, M("#FFFFFF"), 1.06, 0.06, 0.56, 0, 1.15 + i * 0.22, 0); }
const MAIRE = bloc({ peau: "#E2B08C", haut: "#2A3350", bas: "#2A3350", chaussures: "#1A1A1E", sourcils: "#C8C8C8" });
{ for (const [c, d] of [["#2A4AB0", -0.12], ["#F4F4F4", 0], ["#D0303A", 0.12]]) { const b = boite(MAIRE.corps, M(c), 0.14, 1.3, 0.58, d, 1.5, 0); b.rotation.z = 0.75; }
  boite(MAIRE.tete, M("#D8D8D8"), 0.5, 0.1, 0.06, 0, 0.3, 0.4); boite(MAIRE.tete, M("#D8D8D8"), 0.84, 0.16, 0.84, 0, 0.86, 0); }
const TROT = new THREE.Group(); persos.add(TROT);
{ boite(TROT, M("#8A8C96"), 0.36, 0.08, 1.3, 0, 0.18, 0); for (const z of [-0.55, 0.55]) { const w = cylindre(TROT, M("#1A1A1E"), 0.15, 0.15, 0.1, 0, 0.15, z, 12); w.rotation.z = Math.PI / 2; }
  boite(TROT, M("#C8303A"), 0.08, 1.2, 0.08, 0, 0.8, 0.6); boite(TROT, M("#1A1A1E"), 0.7, 0.08, 0.08, 0, 1.4, 0.6); }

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
// the sofa: red, cushions, four little legs, a face on the front of its seat
const CANAPE = (() => {
  const g = new THREE.Group(); persos.add(g); const r = M("#C83A3A"), r2 = M("#E0524A");
  const corps = new THREE.Group(); g.add(corps);
  boite(corps, r, 2.6, 0.5, 1.1, 0, 0.75, 0); boite(corps, r, 2.6, 1.0, 0.3, 0, 1.3, -0.42); for (const s of [-1, 1]) boite(corps, r, 0.3, 0.8, 1.1, s * 1.3, 1.05, 0);
  for (const s of [-1, 1]) boite(corps, r2, 1.1, 0.22, 0.85, s * 0.58, 1.08, 0.08);
  const faces = jeuFaces("#C83A3A"), fm = new THREE.MeshBasicMaterial({ map: faces.voit });
  plan(corps, fm, 0.9, 0.42, 0, 0.75, 0.56);
  const jambes = [[-1.1, 0.4], [1.1, 0.4], [-1.1, -0.4], [1.1, -0.4]].map(([x, z]) => { const j = new THREE.Group(); j.position.set(x, 0.5, z); g.add(j); boite(j, M("#4A2E20"), 0.14, 0.5, 0.14, 0, -0.25, 0); return j; });
  return { g, corps, jambes, fm, faces };
})();
// the house that runs: yellow, windows for eyes, the door for a mouth, four legs
const MAISONCOURT = (() => {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps);
  boite(corps, M("#F2C14E"), 4.0, 3.2, 4.0, 0, 3.0, 0);
  const tri = new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 2.0)]); const toit = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 4.4, bevelEnabled: false }), M("#A8402E")); toit.position.set(0, 4.6, -2.2); corps.add(toit);
  const oeil = toile2d(32, 32, (x, w, h) => { x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, w, h); x.fillStyle = "#1A1A22"; x.fillRect(10, 10, 12, 14); x.strokeStyle = "#5A3A24"; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); });
  for (const s of [-1, 1]) plan(corps, new THREE.MeshBasicMaterial({ map: oeil }), 1.0, 1.0, s * 0.9, 3.8, 2.02);
  const bouche = boite(corps, M("#5A3A24"), 1.1, 1.3, 0.1, 0, 2.05, 2.02);
  const jambes = [[-1.4, 1.2], [1.4, 1.2], [-1.4, -1.2], [1.4, -1.2]].map(([x, z]) => { const j = new THREE.Group(); j.position.set(x, 1.4, z); g.add(j); boite(j, M("#4A4A52"), 0.4, 1.4, 0.4, 0, -0.7, 0); return j; });
  return { g, corps, jambes, bouche };
})();
// the pigeon: grey, orange beak and legs, it talks (beak) and it flies (wings)
const PIGEON = (() => {
  const g = new THREE.Group(); persos.add(g); const gris = M("#8A8C96");
  boite(g, gris, 0.5, 0.42, 0.7, 0, 0.42, 0); boite(g, M("#6A7A8A"), 0.52, 0.18, 0.4, 0, 0.6, 0.18);
  const tete = new THREE.Group(); tete.position.set(0, 0.78, 0.3); g.add(tete); boite(tete, M("#7A7E8C"), 0.34, 0.34, 0.34, 0, 0, 0);
  for (const s of [-1, 1]) { boite(tete, M("#FFFFFF"), 0.02, 0.1, 0.1, s * 0.17, 0.05, 0.05); boite(tete, M("#E86A2A"), 0.03, 0.05, 0.05, s * 0.18, 0.05, 0.07); }
  const becH = boite(tete, M("#F2A23A"), 0.12, 0.06, 0.16, 0, -0.02, 0.24), becB = boite(tete, M("#E8902A"), 0.1, 0.04, 0.14, 0, -0.07, 0.22);
  const ailes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.25, 0.55, 0); g.add(a); boite(a, M("#6E7280"), 0.5, 0.06, 0.5, s * 0.25, 0, 0); return a; });
  for (const s of [-1, 1]) boite(g, M("#E8902A"), 0.05, 0.22, 0.05, s * 0.12, 0.1, 0);
  boite(g, M("#5A5E6A"), 0.3, 0.06, 0.3, 0, 0.45, -0.45);
  return { g, tete, becB, ailes };
})();
const BORNE = cylindre(ville, M("#5A5E6A"), 0.22, 0.25, 1.0, 4.6, 0.5, 0, 10);
// the moon (with a face) and its box of popcorn
const LUNE = (() => {
  const g = new THREE.Group(); st.scene.add(g);
  const faces = [false, true].map(ouverte => toile2d(256, 128, (x, w, h) => { x.fillStyle = "#F4E6A8"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(180,160,100,.45)"; for (const [a, b, c] of [[40, 30, 14], [200, 90, 18], [180, 24, 9], [30, 100, 10]]) { x.beginPath(); x.arc(a, b, c, 0, TAU); x.fill(); }
    x.fillStyle = "#2A2A30"; x.fillRect(150, 44, 10, 14); x.fillRect(180, 44, 10, 14); x.fillStyle = "#6A3A2A"; if (ouverte) x.fillRect(160, 70, 20, 14); else x.fillRect(158, 74, 24, 5); }));
  const m = new THREE.MeshBasicMaterial({ map: faces[0], fog: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 16), m); s.rotation.y = -Math.PI / 2 - 0.25; g.add(s);
  const raye = toile2d(64, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#FFFFFF" : "#D0303A"; x.fillRect(i * 8, 0, 8, h); } });
  const boitePop = new THREE.Group(); boitePop.position.set(7.5, -3, 3); g.add(boitePop);
  const bm = new THREE.MeshBasicMaterial({ map: raye, fog: false }); const b = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 3), bm); boitePop.add(b);
  const r = rng(4); for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5 + r() * 0.3, 6, 5), new THREE.MeshBasicMaterial({ color: "#FFF4D0", fog: false })); p.position.set((r() - 0.5) * 2.6, 2.2 + r() * 0.8, (r() - 0.5) * 2.6); boitePop.add(p); }
  return { g, m, faces };
})();
// the finish line: two poles and a checkered banner
const ARRIVEE = new THREE.Group(); ville.add(ARRIVEE);
{ for (const s of [-1, 1]) boite(ARRIVEE, M("#E8E8EC"), 0.25, 6, 0.25, s * 4.8, 3, 0);
  plan(ARRIVEE, new THREE.MeshBasicMaterial({ map: enseigne("ARRIVÉE", "#1A1A22", "#FFFFFF", 768, 128, 84) }), 9.6, 1.6, 0, 5.4, 0, Math.PI); plan(ARRIVEE, new THREE.MeshBasicMaterial({ map: enseigne("ARRIVÉE", "#1A1A22", "#FFFFFF", 768, 128, 84) }), 9.6, 1.6, 0, 5.4, 0.01, 0); }
const CONFETTIS = Array.from({ length: 90 }, (_, i) => { const p = plan(ville, new THREE.MeshBasicMaterial({ color: ["#FF4F6A", "#4FC8FF", "#FFD23F", "#7AE06A", "#B06AE0"][i % 5], side: THREE.DoubleSide }), 0.22, 0.14, 0, -10, 0); const r = rng(100 + i); p.userData = { x: (r() - 0.5) * 9, z: (r() - 0.5) * 6, v: 0.8 + r() * 0.8, ph: r() * 6 }; return p; });

// ---------------------------------------------------------------- timing helpers
function motsDe(id) { const sg = EP.SEG[id]; return sg ? sg.sentences.flatMap(s => s.words) : []; }
function bouche(t) {
  for (const id of EP.ORDRE) { const sg = EP.SEG[id]; if (!sg || t < sg.start || t > sg.next) continue;
    for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return /^huss/i.test(w.w) ? 2 : 1; }
  return 0;
}
const HUSS = () => EP.ORDRE.flatMap(id => motsDe(id).filter(w => /^huss/i.test(w.w)).map(w => w.s));
const bosse = (t, t0, d) => { const u = (t - t0) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };

// ---------------------------------------------------------------- camera (shots joined by a short dissolve)
const tampon = Object.assign(document.createElement("canvas"), { width: W, height: H });
const doux = u => u * u * (3 - 2 * u);
const glisse = (a, b = a) => u => { const k = doux(u); return { fov: lerp(a.fov ?? 60, b.fov ?? a.fov ?? 60, k), pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), cible: a.cible.map((v, i) => lerp(v, b.cible[i], k)) }; };
const P = (t0, cam) => ({ t0, cam });
function prise(t, p, fin) { const c = p.cam(clamp((t - p.t0) / Math.max(0.01, fin - p.t0)), t); scene3d(t); st.tourner(ctx, 0, 0, W, H, { fov: c.fov ?? 60, pos: c.pos, cible: c.cible, filtre: FILTRE }); }
function filmer(t, liste, fin) {
  let i = 0; while (i + 1 < liste.length && t >= liste[i + 1].t0) i++;
  const bout = j => (j + 1 < liste.length ? liste[j + 1].t0 : fin), d = t - liste[i].t0;
  if (i > 0 && d < 0.18) { prise(t, liste[i - 1], bout(i - 1) + 0.18); tampon.getContext("2d").drawImage(cv, 0, 0); fondNoir(); prise(t, liste[i], bout(i)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - d / 0.18; ctx.drawImage(tampon, 0, 0); ctx.restore(); }
  else prise(t, liste[i], bout(i));
  let g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, "rgba(10,14,30,.7)"); g.addColorStop(1, "rgba(10,14,30,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 700);
  g = ctx.createLinearGradient(0, 1150, 0, H); g.addColorStop(0, "rgba(10,14,30,0)"); g.addColorStop(1, "rgba(10,14,30,.75)"); ctx.fillStyle = g; ctx.fillRect(0, 1150, W, H - 1150);
}
const devant = (dist, haut, fov, dx = 0.5, regardY = 2.2) => (u, t) => { const z = zHeros(t); return { pos: [dx, haut, z - dist], cible: [0.4, regardY, z + 2], fov }; };
const suit = f => (u, t) => f(zHeros(t), u, t);


// ---------------------------------------------------------------- props from the fridge film that are not in this one
[CANAPE.g, MAISONCOURT.g, PIGEON.g, MAIRE.g, TROT, ARRIVEE, BORNE].forEach(o => (o.visible = false)); CONFETTIS.forEach(p => (p.visible = false));

// ---------------------------------------------------------------- new props
/** A sock: tube and foot, stripes, a face on the tube; o.lunettes, o.mechant (evil brows), o.valise. */
function chaussette(fond, raie, o = {}) {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps);
  const f = M(fond);
  boite(corps, f, 0.62, 1.3, 0.62, 0, 1.15, 0); boite(corps, f, 0.62, 0.5, 1.0, 0, 0.25, 0.2); boite(corps, M(raie), 0.66, 0.18, 0.66, 0, 1.72, 0);
  for (const y of [1.0, 1.35]) boite(corps, M(raie), 0.64, 0.1, 0.64, 0, y, 0);
  boite(corps, M(raie), 0.64, 0.3, 0.3, 0, 0.27, 0.58);
  const faces = [false, true].map(ouvert => toile2d(64, 64, (x, w, h) => { x.fillStyle = fond; x.fillRect(0, 0, w, h); x.fillStyle = "#FFFFFF"; x.fillRect(10, 14, 18, 18); x.fillRect(36, 14, 18, 18); x.fillStyle = "#1A1A22"; x.fillRect(16, 20, 8, 10); x.fillRect(42, 20, 8, 10);
    if (o.mechant) { x.fillStyle = "#1A1A22"; x.save(); x.translate(19, 10); x.rotate(0.35); x.fillRect(-10, -2, 20, 5); x.restore(); x.save(); x.translate(45, 10); x.rotate(-0.35); x.fillRect(-10, -2, 20, 5); x.restore(); }
    x.fillStyle = "#3A1A1A"; if (ouvert) x.fillRect(24, 40, 16, 12); else if (o.mechant) { x.fillRect(18, 44, 28, 4); x.fillRect(16, 40, 4, 5); x.fillRect(44, 40, 4, 5); } else x.fillRect(22, 44, 20, 4); }));
  const fm = new THREE.MeshBasicMaterial({ map: faces[0] }); plan(corps, fm, 0.6, 0.6, 0, 1.35, 0.32);
  let lunettes = null; if (o.lunettes !== undefined) { lunettes = new THREE.Group(); corps.add(lunettes); boite(lunettes, M("#111114"), 0.66, 0.16, 0.05, 0, 1.42, 0.34); lunettes.visible = false; }
  let valise = null; if (o.valise) { valise = new THREE.Group(); corps.add(valise); boite(valise, M("#8A5A34"), 0.5, 0.36, 0.18, 0.55, 0.9, 0); boite(valise, M("#3A2A1E"), 0.2, 0.05, 0.05, 0.55, 1.1, 0); }
  return { g, corps, fm, faces, lunettes, valise };
}
const SOCK = chaussette("#F4F2EC", "#D0303A", { valise: true, lunettes: true });
const SOCK2 = chaussette("#1E1E26", "#7A3AC8", { mechant: true });
/** Hop on the spot or along: the sock bounces and squashes. */
function sauter(c, t, o = {}) {
  c.g.visible = !o.cache; if (o.cache) return;
  c.g.position.set(o.x || 0, o.y || 0, o.z || 0); c.g.rotation.set(0, o.ry ?? Math.PI, 0); c.g.scale.setScalar(o.echelle || 1);
  const v = o.saut ?? 1, s = Math.abs(Math.sin(t * (o.cadence || 7)));
  c.corps.position.y = 0.55 * s * v; c.corps.scale.set(1 + 0.12 * (1 - s) * v, 1 - 0.14 * (1 - s) * v, 1 + 0.12 * (1 - s) * v);
  c.fm.map = c.faces[o.parle ? 1 : 0];
}
// the whale: blue, a light belly, a tail that flaps, a big smile, a water spout
const BALEINE = (() => {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps);
  boite(corps, M("#3A6FC8"), 1.6, 1.3, 2.8, 0, 0.65, 0); boite(corps, M("#B8D4F0"), 1.4, 0.3, 2.4, 0, 0.12, 0.1);
  const queue = new THREE.Group(); queue.position.set(0, 0.8, -1.4); corps.add(queue); boite(queue, M("#3A6FC8"), 0.5, 0.5, 0.9, 0, 0, -0.4); for (const s of [-1, 1]) { const n = boite(queue, M("#3A6FC8"), 0.8, 0.12, 0.5, s * 0.45, 0.2, -0.9); n.rotation.z = s * 0.4; }
  const oeil = toile2d(32, 32, (x, w, h) => { x.fillStyle = "#FFFFFF"; x.fillRect(4, 4, 24, 24); x.fillStyle = "#1A1A22"; x.fillRect(12, 10, 10, 12); });
  for (const s of [-1, 1]) plan(corps, new THREE.MeshBasicMaterial({ map: oeil }), 0.34, 0.34, s * 0.81, 0.9, 0.8, s * Math.PI / 2);
  boite(corps, M("#1A1A3A"), 1.62, 0.08, 1.0, 0, 0.45, 0.9);
  const jet = new THREE.Group(); jet.position.set(0, 1.3, 0.4); corps.add(jet);
  for (let i = 0; i < 6; i++) { const d = boite(jet, new THREE.MeshBasicMaterial({ color: "#D8F0FF", transparent: true, opacity: 0.85 }), 0.18, 0.18, 0.18, 0, 0, 0); d.userData.i = i; }
  return { g, corps, queue, jet };
})();
function animerBaleine(t, o = {}) {
  const b = BALEINE; b.g.visible = !o.cache; if (o.cache) return;
  b.g.position.set(o.x || 0, o.y || 0, o.z || 0); b.g.rotation.set(o.rx || 0, o.ry ?? Math.PI, o.rz || 0); b.g.scale.setScalar(o.echelle || 1);
  b.queue.rotation.x = 0.35 * Math.sin(t * 5);
  b.jet.visible = !!o.jet; b.jet.children.forEach(d => { const k = ((t * 1.6 + d.userData.i / 6) % 1); d.position.set(0.25 * Math.sin(d.userData.i * 2) * k, 1.6 * Math.sin(k * Math.PI), 0.25 * Math.cos(d.userData.i * 2) * k); });
}
// the bus: teal with a white band, windows, wheels, a door, a propeller on the roof, a steering wheel up there for the whale
const BUS = (() => {
  const g = new THREE.Group(); persos.add(g); const corps = new THREE.Group(); g.add(corps);
  boite(corps, M("#2E9A7A"), 2.6, 2.6, 9, 0, 1.75, 0); boite(corps, M("#F4F2EC"), 2.62, 0.35, 9.02, 0, 1.2, 0);
  const vitre = new THREE.MeshBasicMaterial({ color: "#2A3A5A" });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) plan(corps, vitre, 1.3, 0.9, s * 1.31, 2.4, -3.2 + i * 1.6, s * Math.PI / 2);
  plan(corps, vitre, 2.2, 1.0, 0, 2.4, 4.51);
  plan(corps, M("#1E2A3A"), 1.0, 1.9, 1.31, 1.35, 2.8, Math.PI / 2);
  plan(corps, new THREE.MeshBasicMaterial({ map: enseigne("LIGNE 7 : LA LUNE", "#1A1A22", "#FFD23F", 768, 128, 64) }), 2.2, 0.36, 0, 3.25, 4.52);
  for (const [x, z] of [[-1.3, 3], [1.3, 3], [-1.3, -3], [1.3, -3]]) { const w = cylindre(corps, M("#1A1A1E"), 0.5, 0.5, 0.3, x, 0.5, z, 14); w.rotation.z = Math.PI / 2; }
  const helice = new THREE.Group(); helice.position.set(0, 3.9, -1); corps.add(helice); cylindre(corps, M("#5A5E6A"), 0.08, 0.08, 0.9, 0, 3.5, -1, 6);
  for (const s of [0, 1]) { const p = boite(helice, M("#E04A3A"), 4.2, 0.06, 0.4, 0, 0, 0); p.rotation.y = s * Math.PI / 2; }
  const volant = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 16), M("#1A1A1E")); volant.position.set(0, 3.6, 3.3); volant.rotation.x = -0.6; corps.add(volant);
  return { g, corps, helice };
})();
// the queue of pizzas in the sky: each one a disc with toppings and a face
const PIZZAS = Array.from({ length: 8 }, (_, i) => {
  const g = new THREE.Group(); persos.add(g);
  const tx = toile2d(128, 128, (x, w, h) => { x.fillStyle = "#D8A050"; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill(); x.fillStyle = "#C8402A"; x.beginPath(); x.arc(64, 64, 50, 0, TAU); x.fill(); x.fillStyle = "#F4D870"; for (let k = 0; k < 9; k++) { const a = k * 0.7 + i; x.beginPath(); x.arc(64 + 30 * Math.cos(a), 64 + 30 * Math.sin(a), 10, 0, TAU); x.fill(); }
    x.fillStyle = "#8A1A1A"; for (const [a, r] of [[0.5, 36], [2.4, 30], [4.2, 34]]) { x.beginPath(); x.arc(64 + r * Math.cos(a), 64 + r * Math.sin(a), 7, 0, TAU); x.fill(); }
    x.fillStyle = "#FFFFFF"; x.fillRect(40, 44, 16, 16); x.fillRect(72, 44, 16, 16); x.fillStyle = "#1A1A22"; x.fillRect(46, 50, 7, 8); x.fillRect(78, 50, 7, 8); x.fillStyle = "#3A1A1A"; x.fillRect(52, 80, 24, 5); });
  const tristes = toile2d(16, 16, (x) => { x.fillStyle = "#3A1A1A"; x.fillRect(0, 0, 16, 16); });
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.22, 24), [M("#C08840"), new THREE.MeshBasicMaterial({ map: tx }), M("#C08840")]); disque.rotation.x = Math.PI / 2; g.add(disque);
  for (const s of [-1, 1]) boite(g, M("#C08840"), 0.12, 0.6, 0.12, s * 0.4, -1.4, 0);
  return { g, disque };
});
// the moon's door and its sign; the ticket number; the clouds of the sky scene
const CIEL = new THREE.Group(); st.plateau.add(CIEL); CIEL.position.set(0, 160, -300);
{ const r = rng(12); for (let i = 0; i < 26; i++) { const n = boite(CIEL, new THREE.MeshLambertMaterial({ color: "#FFFFFF", emissive: "#C8D8F0", emissiveIntensity: 0.3 }), 4 + r() * 6, 1.2 + r() * 1.2, 3 + r() * 3, -40 + r() * 80, -14 + r() * 28, -60 + r() * 70); } }
const PORTE_LUNE = new THREE.Group(); LUNE.g.add(PORTE_LUNE);
{ PORTE_LUNE.position.set(5.2, -2.4, 4.6); PORTE_LUNE.rotation.y = 0.8;
  boite(PORTE_LUNE, M("#6A4A2A"), 1.6, 2.8, 0.2, 0, 0, 0); boite(PORTE_LUNE, M("#E8C24A"), 0.16, 0.16, 0.16, 0.5, 0, 0.15); }
const PANNEAU_COMPLET = plan(PORTE_LUNE, new THREE.MeshBasicMaterial({ map: enseigne("COMPLET", "#C83A3A", "#FFFFFF", 512, 128, 84), transparent: true }), 3.6, 0.9, 0, 2.0, 0.15);
const TICKET = plan(CIEL, new THREE.MeshBasicMaterial({ map: enseigne("N° 47", "#F4F0E2", "#1A1A22", 256, 128, 76), side: THREE.DoubleSide }), 2.4, 1.2, 9, 6, -6);
// the bathroom: blue tiles, a white bath with water, a mat, a mirror
const SDB = new THREE.Group(); st.plateau.add(SDB); SDB.position.set(400, 0, 0);
const GOUTTES = [];
{ const carreau = repete(toile2d(32, 32, (x, w, h) => { x.fillStyle = "#BFE0F0"; x.fillRect(0, 0, w, h); x.fillStyle = "#E8F4FA"; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h); }), 6, 3);
  plan(SDB, lam({ map: carreau }), 8, 4, 0, 2, -3, 0); plan(SDB, lam({ map: carreau }), 8, 4, -4, 2, 1, Math.PI / 2); plan(SDB, lam({ map: carreau }), 8, 4, 4, 2, 1, -Math.PI / 2);
  plan(SDB, lam({ map: repete(toile2d(32, 32, (x, w, h) => { x.fillStyle = "#E8E4DA"; x.fillRect(0, 0, w, h); x.fillStyle = "#C8C4BA"; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h); }), 8, 8) }), 8, 8, 0, 0.01, 1, 0, -Math.PI / 2);
  boite(SDB, M("#F8F8F6"), 3.4, 0.9, 1.7, -0.6, 0.45, -1.9); plan(SDB, new THREE.MeshBasicMaterial({ color: "#7FC8F0" }), 3.0, 1.3, -0.6, 0.86, -1.9, 0, -Math.PI / 2);
  boite(SDB, M("#C8CCD0"), 0.12, 0.6, 0.12, 0.9, 1.2, -2.7); boite(SDB, M("#C8CCD0"), 0.4, 0.1, 0.1, 0.8, 1.5, -2.6);
  plan(SDB, M("#E04A6A"), 1.4, 0.8, 0.6, 0.02, 0.4, 0, -Math.PI / 2);
  plan(SDB, new THREE.MeshBasicMaterial({ color: "#DDEFF8" }), 1.4, 1.0, 2.6, 2.4, -2.98); boite(SDB, M("#F8F8F6"), 1.0, 0.8, 0.6, 2.6, 0.4, -2.7);
  for (let i = 0; i < 40; i++) { const d = boite(SDB, new THREE.MeshBasicMaterial({ color: "#8FD0F4" }), 0.12, 0.12, 0.12, 0, -5, 0); const r = rng(300 + i); d.userData = { vx: (r() - 0.5) * 5, vy: 3 + r() * 4, vz: (r() - 0.3) * 4 }; GOUTTES.push(d); } }
// the right sock's lair: a dark room, a lamp, a blackboard with the plan
const ANTRE = new THREE.Group(); st.plateau.add(ANTRE); ANTRE.position.set(-400, 0, 0);
{ const mur = M("#2A2238"); plan(ANTRE, mur, 8, 4, 0, 2, -3, 0); plan(ANTRE, mur, 8, 4, -4, 2, 1, Math.PI / 2); plan(ANTRE, mur, 8, 4, 4, 2, 1, -Math.PI / 2); plan(ANTRE, M("#1A1622"), 8, 8, 0, 0.01, 1, 0, -Math.PI / 2);
  const tableau = toile2d(512, 320, (x, w, h) => { x.fillStyle = "#1E3A2A"; x.fillRect(0, 0, w, h); x.strokeStyle = "#8A6A4A"; x.lineWidth = 14; x.strokeRect(0, 0, w, h); x.fillStyle = "#F4F2EC"; x.font = "bold 46px MontX, sans-serif"; x.textAlign = "center"; x.fillText("LE PLAN", w / 2, 60);
    x.font = "bold 28px MontX, sans-serif"; x.textAlign = "left"; x.fillText("1. VOLER TOUS", 30, 130); x.fillText("   LES YAOURTS", 30, 165); x.fillText("2. ???", 30, 220); x.fillText("3. HUSS HUSS", 30, 275);
    x.strokeStyle = "#F4F2EC"; x.lineWidth = 4; x.strokeRect(330, 100, 70, 130); x.beginPath(); x.moveTo(320, 90); x.lineTo(410, 240); x.moveTo(410, 90); x.lineTo(320, 240); x.stroke(); x.beginPath(); x.arc(450, 180, 26, 0, TAU); x.stroke(); x.fillText("<-", 410, 280); });
  plan(ANTRE, new THREE.MeshBasicMaterial({ map: tableau }), 4.0, 2.5, -0.6, 2.2, -2.95);
  boite(ANTRE, M("#3A2A1E"), 2.4, 0.1, 1.2, 1.8, 1.0, -1.6); boite(ANTRE, M("#3A2A1E"), 0.1, 1.0, 0.1, 0.8, 0.5, -1.2); boite(ANTRE, M("#3A2A1E"), 0.1, 1.0, 0.1, 2.8, 0.5, -1.2);
  cylindre(ANTRE, M("#C8A040"), 0.05, 0.05, 0.6, 2.6, 1.35, -1.8, 6); const ab = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 10, 1, true), new THREE.MeshBasicMaterial({ color: "#FFE2A0", side: THREE.DoubleSide })); ab.position.set(2.6, 1.7, -1.8); ab.rotation.z = 0.5; ANTRE.add(ab);
  const l = new THREE.PointLight("#FFD89A", 14, 9, 1.5); l.position.set(2.2, 1.6, -1.2); ANTRE.add(l);
  for (let i = 0; i < 5; i++) { const y = cylindre(ANTRE, M("#F8F8F4"), 0.13, 0.11, 0.24, 1.2 + i * 0.3, 1.17, -1.7, 10); cylindre(ANTRE, M("#F08AB0"), 0.14, 0.14, 0.03, 1.2 + i * 0.3, 1.3, -1.7, 10); } }
// headbands for the training morning
const BANDEAU_H = boite(HEROS.tete, M("#E04A3A"), 0.84, 0.12, 0.84, 0, 0.7, 0); const BANDEAU_F = boite(FRIGO.corps, M("#E04A3A"), 1.24, 0.14, 1.04, 0, 2.25, 0);


// ---------------------------------------------------------------- what this film does not use
[BUS.g, CIEL, SDB, ANTRE, LUNE.g, TICKET, TROT, ARRIVEE, BORNE].forEach(o => (o.visible = false)); BANDEAU_H.visible = false; BANDEAU_F.visible = false; GOUTTES.forEach(d => (d.visible = false));
const zHeros = () => 0;

// ---------------------------------------------------------------- the people of the town
const BOULANGERE = bloc({ peau: "#F2CCAA", haut: "#F8F6F0", bas: "#3A3A44", toque: true, tablier: true, sourcils: "#8A6A40" });
const VOISINS = [bloc({ peau: "#C88A5E", haut: "#3EB45A", casquette: "#2E8A44", sourcils: "#1A1210" }), bloc({ peau: "#F0C8A4", haut: "#F28A3A", bandeau: "#FFFFFF" }), bloc({ peau: "#8A5A3C", haut: "#A85AE0", sourcils: "#140E0A" }),
  bloc({ peau: "#E8B48A", haut: "#D23A3A", taille: 1.16, casquette: "#1E1E26" }), bloc({ peau: "#E2B08C", haut: "#8A8C96", bas: "#5A5C66", bandeau: "#E04A3A", sourcils: "#D8D8D8" }), bloc({ peau: "#F2D0B0", haut: "#4AC8C0", casquette: "#F2C14E" })];
const MEGA = (() => { const g = new THREE.Group(); MAIRE.bras[1].add(g); g.position.set(0, -0.8, 0.25); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.1, 0.7, 12, 1, true), new THREE.MeshLambertMaterial({ color: "#E8E8EC", side: THREE.DoubleSide })); c.rotation.x = Math.PI / 2; c.position.z = 0.3; g.add(c); return g; })();
// the bakery stall: counter, loaves, sign, the price board
const ETAL = new THREE.Group(); ville.add(ETAL); ETAL.position.set(5.2, 0, 0);
{ boite(ETAL, M("#8A5A34"), 1.2, 1.1, 3.2, 0, 0.55, 0); boite(ETAL, M("#F4F0E2"), 1.3, 0.06, 3.3, 0, 1.12, 0);
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.6, 4, 8), M("#C8944E")); p.rotation.x = Math.PI / 2; p.position.set(-0.3 + (i % 3) * 0.3, 1.22, -1.1 + Math.floor(i / 3) * 0.5); ETAL.add(p); }
  for (const z of [-1.5, 1.5]) boite(ETAL, M("#5A3A24"), 0.1, 3.2, 0.1, 1.9, 1.6, z);
  const auvent = plan(ETAL, new THREE.MeshBasicMaterial({ map: enseigne("BOULANGERIE", "#C8403A", "#FFFFFF", 768, 128, 70), side: THREE.DoubleSide }), 3.4, 0.6, 1.9, 3.3, 0, -Math.PI / 2);
  plan(ETAL, new THREE.MeshBasicMaterial({ map: enseigne("1 BAGUETTE = 3 HUSS", "#1A1A22", "#FFD23F", 768, 128, 54), side: THREE.DoubleSide }), 2.4, 0.42, -0.62, 0.7, 0, -Math.PI / 2); }
// the town hall at the end of the square, its steps, and the fountain (where the whale lives now)
const MAIRIE = new THREE.Group(); ville.add(MAIRIE); MAIRIE.position.set(0, 0, -44);
{ boite(MAIRIE, M("#ECE6D8"), 16, 8, 6, 0, 4, -3); boite(MAIRIE, M("#5A6A8A"), 17, 0.6, 6.6, 0, 8.3, -3); for (let k = 0; k < 3; k++) boite(MAIRIE, M("#C8C2B4"), 7 - k, 0.3, 1.2, 0, 0.15 + k * 0.3, 0.6 - k * 0.35);
  plan(MAIRIE, new THREE.MeshBasicMaterial({ map: enseigne("MAIRIE", "#ECE6D8", "#2A2E4A", 512, 128, 92) }), 5, 1.2, 0, 6.6, 0.02);
  for (const x of [-5, -2, 2, 5]) plan(MAIRIE, new THREE.MeshBasicMaterial({ map: F_OFF }), 1.6, 2.0, x, 3.6, 0.02); boite(MAIRIE, M("#5A3A2A"), 1.8, 2.8, 0.2, 0, 1.4, 0.05); }
const FONTAINE = new THREE.Group(); ville.add(FONTAINE); FONTAINE.position.set(-6.5, 0, -30);
{ cylindre(FONTAINE, M("#B8B2A6"), 2.4, 2.5, 0.9, 0, 0.45, 0, 20); plan(FONTAINE, new THREE.MeshBasicMaterial({ color: "#7FC8F0" }), 4.2, 4.2, 0, 0.88, 0, 0, -Math.PI / 2); }
// forty pizzas falling from the sky (simple discs with toppings)
const PLUIE = Array.from({ length: 40 }, (_, i) => { const m = PIZZAS[i % PIZZAS.length].disque.material; const d = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 20), m); ville.add(d); const r = rng(700 + i); d.userData = { x: -9 + r() * 18, z: -38 + r() * 14, t0: r() * 3.5, v: 6 + r() * 4, rot: (r() - 0.5) * 4 }; d.visible = false; return d; });

// ---------------------------------------------------------------- who speaks when (mouth moving on its own segment)
const parle = (id, t) => { const sg = EP.SEG[id]; if (!sg || t < sg.start) return 0; for (const w of motsDe(id)) if (t >= w.s - 0.03 && t <= w.e + 0.02) return 1; return 0; };
const entre = (t, a, b) => t >= S(a) && t < (b ? S(b) : 1e9);

// ---------------------------------------------------------------- where everyone is, scene by scene
function scene3d(t) {
  const rue = t < S("maire"), place = t >= S("maire");
  const vote = t > S("vote") + 0.3 && t < S("rien");
  // the hero
  if (t < S("boul1")) jouer(HEROS, t, { x: 0.8, z: lerp(16, 3.5, clamp((t - 0.4) / 8)), ry: Math.PI, course: 0.6, cadence: 7, bouche: parle("intro", t) });
  else if (rue) jouer(HEROS, t, { x: 2.3, z: t < S("frigo") ? 0 : 0.6, ry: t < S("frigo") ? Math.PI / 2 : lerp(Math.PI / 2, Math.PI * 0.9, clamp((t - S("frigo")) / 0.6)), course: 0, bouche: parle("baguette", t) || parle("troisquoi", t) || parle("encore", t), surpris: entre(t, "troisquoi", "pigeon1") || entre(t, "encore", "sock") || entre(t, "sock2", "maire") });
  else jouer(HEROS, t, { x: 7.2, z: -28, ry: Math.PI + 0.6, course: 0, bouche: parle("rien", t) || parle("toutca", t) || parle("commande", t) || (parle("essai", t) ? 2 : 0), surpris: t > S("rien") - 0.2 && !(t > S("essai") && t < S("commande")), brasLeves: t > S("commande") });
  // the neighbours: chatting in the street, then in the crowd in front of the town hall (arms up for the vote)
  const placesRue = [[-4.6, 12, 1.2], [-4.4, 10.4, -1.9], [4.6, 18, -1.6], [4.4, 16.4, 1.4], [-4.8, 4, 1.0], [-4.6, 2.6, -2.2]];
  VOISINS.forEach((q, i) => {
    if (rue) { const [x, z, ry] = placesRue[i]; jouer(q, t, { x, z, ry, course: 0, phase: i, bouche: t >= S("foule0") && t < S("boul1") && Math.sin(t * 7 + i * 2) > 0 ? 1 : 0 }); }
    else { const x = -5 + (i % 3) * 2.6 + (i > 2 ? 1.3 : 0), z = -31 + Math.floor(i / 3) * 2.4; jouer(q, t, { x, z, ry: Math.PI, course: 0, phase: i, brasLeves: vote, bouche: entre(t, "vote", "baleine") && Math.sin(t * 8 + i) > 0 ? 1 : 0, surpris: t > S("essai") + 1 }); }
  });
  // the baker at her stall
  jouer(BOULANGERE, t, rue ? { x: 6.4, z: 0, ry: -Math.PI / 2, course: 0, bouche: parle("boul1", t) || parle("boul2", t) } : { x: 3.2, z: -33.6, ry: Math.PI, course: 0, brasLeves: vote, bouche: entre(t, "vote", "baleine") && Math.sin(t * 9) > 0 ? 1 : 0 });
  // the pigeon: on the stall, then on a post next to the hero in the square
  PIGEON.g.visible = t > S("boul2") - 0.5;
  if (rue) { PIGEON.g.position.set(4.9, 1.16, 1.2); PIGEON.g.rotation.y = -Math.PI / 2 - 0.5; } else { PIGEON.g.position.set(8.6, 1.0, -29.2); PIGEON.g.rotation.y = -2.2 - Math.PI / 2 + 1.0; }
  BORNE.visible = place; BORNE.position.set(8.6, 0.5, -29.2);
  PIGEON.becB.position.y = -0.07 - ((parle("pigeon1", t) || parle("pigeon2", t) || parle("pigeon3", t)) ? 0.05 * Math.abs(Math.sin(t * 18)) : 0); PIGEON.ailes.forEach(a => (a.rotation.z = 0)); PIGEON.tete.rotation.y = 0.3 * Math.sin(t * 1.4);
  // the fridge walks up to him; in the square it stands in the crowd
  FRIGO.g.visible = t > S("frigo") - 1.2;
  if (rue) { const u = clamp((t - (S("frigo") - 1.2)) / 1.2); FRIGO.g.position.set(-0.6, 0, lerp(-6, -1.4, u)); FRIGO.g.rotation.y = 0; const m = u > 0 && u < 1; FRIGO.jambes.forEach((j, i) => (j.rotation.x = m ? 0.7 * Math.sin(t * 9 + i * Math.PI) : 0)); FRIGO.fm.map = parle("frigo", t) ? FRIGO.faces.cri : FRIGO.faces.voit; const tend = t > S("frigo") && t < S("sock") - 1.2; FRIGO.yaourtMain.visible = tend; FRIGO.bras[1].rotation.x = tend ? -1.45 : 0; }
  else { FRIGO.g.position.set(-1.2, 0, -27.0); FRIGO.g.rotation.y = Math.PI; FRIGO.jambes.forEach(j => (j.rotation.x = 0)); FRIGO.yaourtMain.visible = false; FRIGO.bras.forEach(b => (b.rotation.x = vote ? -2.8 : 0)); FRIGO.fm.map = vote ? FRIGO.faces.cri : FRIGO.faces.voit; }
  // the two socks: hopping past with a rolled-up plan, then in the crowd
  const sockVu = t > S("sock") - 1.0;
  if (rue && sockVu) { const u = (t - (S("sock") - 1.0)); sauter(SOCK, t, { x: -3.0, z: 3.0 + 0.4 * Math.sin(u), ry: 2.4, cadence: 8, parle: parle("sock", t) }); sauter(SOCK2, t, { x: -4.2, z: 3.6, ry: 2.5, cadence: 8, saut: 0.6, parle: parle("sock2", t) }); }
  else if (place) { sauter(SOCK, t, { x: 1.5, z: -29.8, ry: Math.PI, saut: vote ? 1 : 0.2, cadence: 9 }); sauter(SOCK2, t, { x: 2.5, z: -29.6, ry: Math.PI, saut: vote ? 1 : 0.2, cadence: 9 }); }
  else { SOCK.g.visible = false; SOCK2.g.visible = false; }
  SOCK.valise.visible = false; SOCK.lunettes.visible = place;
  // the mayor and his megaphone on the steps
  MAIRE.g.visible = place; if (place) { jouer(MAIRE, t, { x: 0, z: -42.6, ry: 0, course: 0, bouche: parle("maire", t), surpris: parle("maire", t) }); MAIRE.g.position.y = 0.9; MAIRE.bras[1].rotation.x = -1.4; MAIRE.bras[0].rotation.x = vote ? -2.7 : 0; }
  // the whale in the fountain, the sofa and the house that came to the meeting too, the pizzas (they vote)
  if (place) animerBaleine(t, { x: -6.5, y: 0.6, z: -30, ry: 0.4, echelle: 1.0, jet: vote || parle("baleine", t) }); else BALEINE.g.visible = false;
  CANAPE.g.visible = place; CANAPE.g.position.set(-3.8, 0, -26.5); CANAPE.g.rotation.y = Math.PI; CANAPE.corps.position.y = vote ? 0.2 * Math.abs(Math.sin(t * 8)) : 0; CANAPE.jambes.forEach(j => (j.rotation.x = 0));
  MAISONCOURT.g.visible = place; MAISONCOURT.g.position.set(10.5, 0, -36); MAISONCOURT.g.rotation.y = Math.PI + 0.5; MAISONCOURT.corps.position.y = vote ? 0.4 * Math.abs(Math.sin(t * 5)) : 0; MAISONCOURT.jambes.forEach(j => (j.rotation.x = 0)); MAISONCOURT.bouche.scale.y = 1 + 0.3 * Math.max(0, Math.sin(t * 5));
  PIZZAS.forEach((p, i) => { p.g.visible = place; if (!place) return; p.g.position.set(-2 + i * 1.3, 1.7 + (vote || parle("pizzas", t) ? 0.4 * Math.abs(Math.sin(t * 7 + i)) : 0), -25.2 - (i % 2) * 0.8); p.g.rotation.set(0, Math.PI, 0.1 * Math.sin(t * 3 + i)); p.g.scale.setScalar(0.75); });
  // forty pizzas from the sky after his "huss huss huss ?"
  const tp = S("essai") + 2.6;
  PLUIE.forEach(d => { const u = d.userData, dt = t - tp - u.t0; d.visible = place && dt > 0; if (!d.visible) return; const y = Math.max(0.1 + 0.18 * (u.t0 % 1), 22 - u.v * dt - 2 * dt * dt); d.position.set(u.x, y, u.z); d.rotation.set(y > 0.4 ? dt * u.rot : 0, dt * u.rot * 0.5, 0); });
}

// ---------------------------------------------------------------- the one scene: shots
const PLACE = { cam: [9.5, 4.2, -17], cible: [0, 2.0, -34] };
scene("tout", {
  dessin(t) {
    filmer(t, [
      P(-1, (u, t) => ({ pos: [4.2, 3.4, lerp(28, 22, u)], cible: [0.4, 1.8, lerp(10, 4, u)], fov: 56 })),
      P(S("foule0") - 0.1, glisse({ pos: [0.3, 2.4, 7.8], cible: [-4.5, 2.3, 11], fov: 50 }, { pos: [1.4, 2.4, 11.0], cible: [4.5, 2.3, 17], fov: 50 })),
      P(S("boul1") - 0.1, glisse({ pos: [1.0, 2.6, 2.8], cible: [6.2, 2.2, -0.2], fov: 48 })),
      P(S("baguette") - 0.1, glisse({ pos: [5.6, 2.6, 1.8], cible: [2.3, 2.3, 0], fov: 46 })),
      P(S("boul2") - 0.1, glisse({ pos: [1.4, 2.5, 1.6], cible: [6.4, 2.3, 0], fov: 42 }, { pos: [1.6, 2.4, 1.2], cible: [6.4, 2.3, 0], fov: 38 })),
      P(S("troisquoi") - 0.1, glisse({ pos: [4.8, 2.5, 1.0], cible: [2.3, 2.4, 0], fov: 40 })),
      P(S("pigeon1") - 0.1, glisse({ pos: [2.6, 2.0, 3.6], cible: [4.9, 1.5, 1.2], fov: 46 })),
      P(S("frigo") - 1.3, glisse({ pos: [2.6, 2.6, 6.5], cible: [0.4, 1.6, -1.2], fov: 52 })),
      P(S("encore") - 0.1, glisse({ pos: [0.4, 2.4, -3.6], cible: [2.2, 2.3, 0.6], fov: 46 })),
      P(S("sock") - 1.0, glisse({ pos: [1.6, 2.1, -0.6], cible: [-3.4, 1.4, 3.2], fov: 50 }, { pos: [1.2, 2.0, -0.2], cible: [-3.4, 1.5, 3.2], fov: 46 })),
      P(S("sock2") - 0.1, glisse({ pos: [-1.8, 1.7, 1.0], cible: [-4.2, 1.6, 3.6], fov: 42 })),
      P(S("maire") - 0.1, glisse({ pos: [0.5, 3.0, -35], cible: [0, 3.4, -43], fov: 48 }, { pos: [0.4, 3.1, -36.5], cible: [0, 3.5, -43], fov: 42 })),
      P(S("vote") - 0.1, glisse({ pos: PLACE.cam, cible: PLACE.cible, fov: 58 }, { pos: [8.5, 5.0, -15], cible: [-1, 1.8, -32], fov: 60 })),
      P(S("baleine") - 0.1, glisse({ pos: [-3.2, 2.6, -25.5], cible: [-6.5, 1.4, -30], fov: 46 })),
      P(S("pizzas") - 0.1, glisse({ pos: [4.2, 2.4, -29.8], cible: [2.5, 1.9, -25.5], fov: 54 })),
      P(S("rien") - 0.1, glisse({ pos: [4.8, 2.7, -31.8], cible: [7.2, 2.4, -28], fov: 44 })),
      P(S("pigeon2") - 0.1, glisse({ pos: [7.2, 1.9, -32.6], cible: [8.6, 1.5, -29.2], fov: 46 })),
      P(S("toutca") - 0.1, glisse({ pos: [4.8, 2.7, -31.8], cible: [7.2, 2.4, -28], fov: 42 })),
      P(S("pigeon3") - 0.1, glisse({ pos: [7.6, 1.8, -31.8], cible: [8.6, 1.5, -29.2], fov: 38 })),
      P(S("essai") - 0.1, glisse({ pos: [5.6, 2.5, -31.2], cible: [7.2, 2.4, -28], fov: 40 }, { pos: [5.0, 2.7, -32.2], cible: [7.2, 2.4, -28], fov: 46 })),
      P(S("essai") + 2.4, glisse({ pos: [12, 7, -12], cible: [-1, 6, -32], fov: 62 }, { pos: [11, 5, -14], cible: [-1, 2, -32], fov: 60 })),
      P(S("commande") - 0.1, glisse({ pos: [4.8, 2.7, -31.8], cible: [7.2, 2.4, -28], fov: 48 }, { pos: [3.0, 5.2, -38], cible: [4, 1.2, -27], fov: 62 })),
    ], EP.DUREE);
    const fin = va(t, EP.T.duration - 2.6, 0.6); if (fin > 0) { ctx.fillStyle = `rgba(10,14,30,${0.82 * fin})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const fin = EP.T.duration - 2.5, E2 = id => E(id) - 0.15;
    // the French of the hero (white) and the translation of the huss (yellow, with who says it)
    const dit = (id, qui, l1, l2) => { const a = S(id) + 0.05, b = E2(id); if (qui) texte(qui, CX, 300, ajuste(qui, 52), t, a, { fin: b, alpha: 0.8 }); texte(l1, CX, 390, ajuste(l1, 78), t, a + 0.05, { couleur: JAUNE, fin: b }); if (l2) texte(l2, CX, 485, ajuste(l2, 78), t, a + 0.2, { couleur: JAUNE, fin: b }); };
    const lui = (id, l1, l2) => { const a = S(id) + 0.05, b = Math.min(E2(id), fin - 0.2); texte(l1, CX, 390, ajuste(l1, 84), t, a, { fin: b }); if (l2) texte(l2, CX, 485, ajuste(l2, 84), t, a + 0.2, { fin: b }); };
    lui("intro", "TOUTE LA VILLE PARLE", "UNE NOUVELLE LANGUE");
    dit("foule0", "LES VOISINS :", "« BELLE JOURNÉE,", "HUSS ? »");
    dit("boul1", "LA BOULANGÈRE :", "« BONJOUR ! CE SERA", "UNE BAGUETTE ? »");
    lui("baguette", "« UNE BAGUETTE,", "S'IL VOUS PLAÎT ? »");
    dit("boul2", "LA BOULANGÈRE :", "« ÇA FERA", "TROIS HUSS. »");
    lui("troisquoi", "« TROIS QUOI ?! »");
    dit("pigeon1", "LE PIGEON :", "« LE HUSS, C'EST", "LA MONNAIE, FRÈRE. »");
    dit("frigo", "LE FRIGO :", "« J'AI TOUJOURS", "TON YAOURT. »");
    lui("encore", "« PAS ENCORE TOI ! »");
    dit("sock", "LA CHAUSSETTE :", "« LE PLAN EST", "EN MARCHE. »");
    dit("sock2", "L'AUTRE CHAUSSETTE :", "« MOUAHAHA. »");
    dit("maire", "LE MAIRE :", "« RÉUNION DE CRISE", "À LA MAIRIE ! »");
    dit("vote", "TOUT LE MONDE :", "« QUI VEUT PARLER", "HUSS POUR TOUJOURS ? »");
    dit("baleine", "LA BALEINE :", "« MOI. »");
    dit("pizzas", "LES PIZZAS :", "« NOUS AUSSI ! »");
    lui("rien", "« MOI, JE COMPRENDS", "RIEN ! »");
    dit("pigeon2", "LE PIGEON :", "« FACILE : HUSS", "VEUT DIRE TOUT. »");
    lui("toutca", "« TOUT ? MÊME ÇA ? »");
    dit("pigeon3", "LE PIGEON :", "« TOUT. »");
    dit("essai", "TRADUCTION :", "IL VIENT DE COMMANDER", "40 PIZZAS");
    lui("commande", "« J'AI COMMANDÉ", "QUOI, LÀ ? »");
    texte("PETIT DICO HUSS", CX, 640, ajuste("PETIT DICO HUSS", 100), t, fin, { couleur: JAUNE });
    texte("HUSS = BONJOUR", CX, 770, ajuste("HUSS = BONJOUR", 76), t, fin + 0.3);
    texte("HUSS = MERCI", CX, 860, ajuste("HUSS = MERCI", 76), t, fin + 0.5);
    texte("HUSS = 40 PIZZAS", CX, 950, ajuste("HUSS = 40 PIZZAS", 76), t, fin + 0.7);
    texte("ANIMATION ORIGINALE", CX, 1110, 52, t, fin + 1.0, { alpha: 0.75 });
    texte("VOIX : ELEVENLABS", CX, 1180, 52, t, fin + 1.1, { alpha: 0.75 });
    texte("SON : TENDANCE TIKTOK", CX, 1250, 52, t, fin + 1.2, { alpha: 0.75 });
  },
});

// ---------------------------------------------------------------- sound
const IDS = ["intro", "foule0", "boul1", "baguette", "boul2", "troisquoi", "pigeon1", "frigo", "encore", "sock", "sock2", "maire", "vote", "baleine", "pizzas", "rien", "pigeon2", "toutca", "pigeon3", "essai", "commande"];
lancer({
  accent: JAUNE, boite: "#2A2E4A", motsCles: ["huss", "baguette", "trois", "toi", "rien", "tout", "commandé"],
  carteMots: 3, carteMax: 14,
  decors: Object.fromEntries(IDS.map(id => [id, "tout"])),
  flou: 1, grain: 0.02,
  musique: () => ({ style: "trap", root: 46, room: false }),
  sons() {
    for (let x = 0.5; x < S("boul1") - 0.5; x += 0.5) sfx(+x.toFixed(2), "step", { gain: 0.07 });
    sfx(S("maire") - 0.3, "whoosh", { gain: 0.1 });
    sfx(S("vote") + 0.4, "pop_hi", { gain: 0.08 });
    for (let k = 0; k < 10; k++) sfx(+(S("essai") + 2.8 + k * 0.33).toFixed(2), "pop_hi", { gain: 0.06 });
    sfx(S("commande") + 2.6, "chime", { gain: 0.1 });
  },
  voix: { bed: 0.22, duck: 0.6 },
});
