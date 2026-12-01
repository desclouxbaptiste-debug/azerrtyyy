// « La veille du Débarquement » — 5 and 6 June 1944, a French commando of the Kieffer unit (an invented man, Jean).
// First-person view as in v16/v17 (the camera is Jean's eyes: his hands, his rucksack, his letter; eyelids at waking):
// the tent in the camp in England, the harbour and the two landing ships, the night crossing of the Channel, dawn on
// the coast of Normandy, the gangways going down at 7:30. Voices by ElevenLabs (library voices, one per character).
// No fighting is shown: the film stops as the gangways go down. No weapon in hand, nothing burning, no cigarette,
// no symbol of any army. Every character is invented; the real commander is only named, he never speaks.
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";
import { creerQuidamPS2, qualitePS2, texturePS2, PEINTURES } from "../lib/ps2.js";
import { vue, fondCarte } from "../v15-nuage-tchernobyl/carte.js";

const TAU = Math.PI * 2;
const VERT = "#A6CC7E";   // the one accent: the commandos' green beret
qualitePS2(3);
const st = creerStudio({ antialias: true });
st.camera.far = 2500;   // the fleet and the coast are far away
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.scene.fog = new THREE.Fog("#050506", 9, 30);
const lam = o => new THREE.MeshLambertMaterial(o);
const FILTRE = "saturate(0.55) sepia(0.12) contrast(1.07)";


// ---------------------------------------------------------------- painted textures
function peint(w, h, f, rx = 1, ry = 1) { const t = texturePS2(w, h, f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; }
function grainDe(x, w, h, a, graine, n = 500) { const r = rng(graine); for (let i = 0; i < n; i++) { const v = r(); x.fillStyle = v > 0.5 ? `rgba(255,255,255,${a * v})` : `rgba(0,0,0,${a * 1.6 * (1 - v)})`; x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 2); } }
const beton = c => (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.09, 3, 900); x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(0, h - 3, w, 3); };
const murPeint = (x, w, h) => { x.fillStyle = "#9A9886"; x.fillRect(0, 0, w, h); x.fillStyle = "#5E6450"; x.fillRect(0, h * 0.62, w, h * 0.38); x.fillStyle = "#2C2E26"; x.fillRect(0, h * 0.62, w, 3); grainDe(x, w, h, 0.07, 5, 900); };
const neige = (x, w, h) => { x.fillStyle = "#D8DCDC"; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.06, 7, 700); };
const bois = (x, w, h) => { x.fillStyle = "#5E5040"; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(0,0,0,${0.05 + 0.08 * ((i * 5) % 3) / 3})`; x.fillRect(0, i * h / 8, w, 2); } grainDe(x, w, h, 0.07, 9, 400); };
const couverture = (x, w, h) => { x.fillStyle = "#6A6650"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(0, h * 0.15, w, 4); x.fillRect(0, h * 0.85, w, 4); grainDe(x, w, h, 0.08, 11, 600); };

const boite = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const plan = (g, m, w, h, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
const cylindre = (g, m, r1, r2, h, x, y, z, n = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); c.position.set(x, y, z); g.add(c); return c; };
function piece(g, x0, x1, z0, z1, h, mur, sol, plafond = "#2A2C28") {
  const lx = x1 - x0, lz = z1 - z0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  plan(g, lam({ map: peint(64, 64, sol, lx / 1.5, lz / 1.5) }), lx, lz, xc, 0, zc, 0, -Math.PI / 2);
  const m = (w, x, z, ry) => plan(g, lam({ map: peint(64, 128, mur, w / 1.6, 1) }), w, h, x, h / 2, z, ry);
  m(lx, xc, z0, 0); m(lx, xc, z1, Math.PI); m(lz, x0, zc, Math.PI / 2); m(lz, x1, zc, -Math.PI / 2);
  plan(g, lam({ map: peint(64, 64, beton(plafond), lx / 2, lz / 2) }), lx, lz, xc, h, zc, 0, Math.PI / 2);
}
const ampoules = [];
function ampoule(g, x, y, z, puissance = 3) {
  const m = lam({ color: "#2A2620", emissive: "#FFD9A0", emissiveIntensity: 1 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), m); b.position.set(x, y, z); g.add(b);
  cylindre(g, lam({ color: "#2E2E2A" }), 0.012, 0.012, 0.25, x, y + 0.15, z, 6);
  const l = new THREE.PointLight("#FFD6A0", puissance, 0, 1.6); l.position.set(x, y - 0.1, z); g.add(l);
  const a = { m, l, p: puissance }; ampoules.push(a); return a;
}


const toile = (x, w, h) => { x.fillStyle = "#8A8466"; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(i * w / 6, 0, 2, h); } grainDe(x, w, h, 0.07, 41, 700); };
const herbe = (x, w, h) => { x.fillStyle = "#5E6E48"; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.1, 43, 900); };
const merTex = (x, w, h) => { x.fillStyle = "#3E4C52"; x.fillRect(0, 0, w, h); const r = rng(47); for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${200 + r() * 40},${210 + r() * 30},${215 + r() * 30},${0.05 + r() * 0.12})`; x.fillRect(r() * w, r() * h, 6 + r() * 18, 2); } };
const sable = (x, w, h) => { x.fillStyle = "#A89C80"; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.08, 53, 900); };
const coque = (x, w, h) => { x.fillStyle = "#5A6066"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.2)"; for (let i = 0; i < 8; i++) x.fillRect(0, i * h / 8, w, 2); grainDe(x, w, h, 0.07, 59, 500); };

// ---------------------------------------------------------------- the tent in the camp, England
const tente = new THREE.Group(); st.plateau.add(tente);
const LIT = { x: -1.55, y: 0.45, z: 0 };
{
  const tri = new THREE.Shape([new THREE.Vector2(-2.8, 0), new THREE.Vector2(2.8, 0), new THREE.Vector2(0, 3.2)]);
  const g = new THREE.ExtrudeGeometry(tri, { depth: 11, bevelEnabled: false });
  const m = new THREE.Mesh(g, lam({ map: peint(64, 64, toile, 4, 3), side: THREE.BackSide })); m.position.set(0, 0, -6); tente.add(m);
  plan(tente, lam({ map: peint(64, 64, herbe, 4, 8) }), 5.6, 11, 0, 0.01, -0.5, 0, -Math.PI / 2);
  const bois = lam({ color: "#5A4C3A" }), drap = lam({ color: "#6E6A54" });
  for (const s of [-1, 1]) for (let z = -4; z <= 3.2; z += 1.8) { boite(tente, bois, 0.75, 0.06, 1.9, s * 1.55, 0.42, z); boite(tente, drap, 0.72, 0.08, 1.3, s * 1.55, 0.49, z + 0.25); for (const dx of [-0.33, 0.33]) for (const dz of [-0.9, 0.9]) boite(tente, bois, 0.04, 0.42, 0.04, s * 1.55 + dx, 0.21, z + dz); }
  boite(tente, bois, 0.08, 3.1, 0.08, 0, 1.55, -5.9); boite(tente, bois, 0.08, 3.1, 0.08, 0, 1.55, 4.9);
  plan(tente, lam({ color: "#0A0C0E", emissive: "#D8DCD0", emissiveIntensity: 0.95 }), 1.6, 2.2, 0, 1.1, 4.97, Math.PI);
}
const jourTente = new THREE.PointLight("#E8E6D8", 4, 0, 1.4); jourTente.position.set(0, 1.6, 3.8); tente.add(jourTente);

// ---------------------------------------------------------------- the sea, the landing ship, the fleet, the coast
const mer = new THREE.Group(); st.plateau.add(mer);
const texMer = peint(64, 64, merTex, 120, 120);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), lam({ map: texMer })); p.rotation.x = -Math.PI / 2; mer.add(p); }
function navire(g, o = {}) {   // a landing ship: long hull, deckhouse, rails, gangways at the bow
  const n = new THREE.Group(); g.add(n);
  const h = lam({ map: peint(64, 64, coque, 6, 1) });
  boite(n, h, 6, 3.2, 46, 0, 0.8, 0);
  const proue = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 3.2, 3, 1, false, Math.PI / 6), h); proue.scale.set(1, 1, 1.4); proue.position.set(0, 0.8, -23.5); n.add(proue);
  boite(n, lam({ color: "#6A7076" }), 4, 2.6, 7, 0, 3.7, 6); boite(n, lam({ color: "#4A5056" }), 2.4, 1.6, 3, 0, 5.8, 6.5);
  for (let i = 0; i < 4; i++) boite(n, lam({ color: "#1A1E22", emissive: "#9AA4AC", emissiveIntensity: 0.3 }), 0.5, 0.4, 0.02, -1.2 + i * 0.8, 4.2, 2.48);
  for (const s of [-1, 1]) { boite(n, lam({ color: "#3A4046" }), 0.05, 0.05, 44, s * 2.95, 3.3, 0); for (let z = -21; z <= 21; z += 2.4) boite(n, lam({ color: "#3A4046" }), 0.04, 0.9, 0.04, s * 2.95, 2.85, z); }
  const passerelles = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 2.6, 2.47, -19); n.add(p); boite(p, lam({ color: "#8A7E68" }), 0.8, 0.06, 9, 0, 0, -4.5); for (const dx of [-0.38, 0.38]) boite(p, lam({ color: "#3A3430" }), 0.04, 0.6, 9, dx, 0.3, -4.5); return p; });
  return { n, passerelles };
}
const LCI = navire(mer);
const FLOTTE = new THREE.Group(); mer.add(FLOTTE);
{
  const r = rng(61), gris = [lam({ color: "#5A6066" }), lam({ color: "#4E545A" }), lam({ color: "#666C70" })];
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = 60 + r() * 420, x = Math.cos(a) * d, z = Math.sin(a) * d, L = 20 + r() * 60, m = gris[i % 3];
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = -0.3 + r() * 0.2; FLOTTE.add(b);
    boite(b, m, L * 0.16, 3 + r() * 3, L, 0, 1.2, 0); boite(b, m, L * 0.1, 3 + r() * 5, L * 0.15, 0, 4 + r() * 2, L * 0.1);
    if (r() > 0.45) { const ballon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), lam({ color: "#9AA0A4" })); ballon.scale.set(1, 0.75, 2); ballon.position.set(0, 35 + r() * 20, 0); b.add(ballon); const f = cylindre(b, lam({ color: "#2A2E30" }), 0.03, 0.03, 30, 0, 20, 0, 4); }
  }
}
const cote = new THREE.Group(); mer.add(cote);
{
  boite(cote, lam({ color: "#3E463E" }), 1400, 16, 40, 0, 6, -560);
  const r = rng(67); for (let i = 0; i < 40; i++) boite(cote, lam({ color: i % 2 ? "#5A5E5A" : "#4A4E4A" }), 6 + r() * 8, 5 + r() * 6, 6, -300 + r() * 600, 16, -545);
}
const plage = new THREE.Group(); mer.add(plage);
{
  plan(plage, lam({ map: peint(64, 64, sable, 30, 6) }), 400, 60, 0, 0.05, -95, 0, -Math.PI / 2);
  boite(plage, lam({ color: "#6E7462" }), 400, 4, 12, 0, 2, -128);
  const r = rng(71); for (let i = 0; i < 18; i++) { const x = -90 + i * 10 + r() * 4, w = 5 + r() * 3; boite(plage, lam({ color: ["#B8B0A0", "#A8A498", "#C0B8A8"][i % 3] }), w, 5 + r() * 2, 6, x, 6.5, -132); const t = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 2.6, 4), lam({ color: "#5A4E44" })); t.rotation.y = Math.PI / 4; t.position.set(x, 10.5, -132); plage.add(t); }
}
// the quay of the harbour
const quai = new THREE.Group(); mer.add(quai);
{ boite(quai, lam({ map: peint(64, 64, beton("#7A7A72"), 4, 30) }), 14, 2.6, 120, -10, 0.3, 0); for (let z = -50; z < 50; z += 6) cylindre(quai, lam({ color: "#2E2E2A" }), 0.2, 0.25, 0.6, -3.5, 1.9, z, 8); }
const planche = boite(quai, lam({ color: "#5E5444" }), 4.2, 0.08, 0.9, -1.0, 2.0, -6); planche.rotation.z = 0.2;


// ---------------------------------------------------------------- the cast (all invented): French commandos, June 1944
const acteurs = new THREE.Group(); st.plateau.add(acteurs);
function alea(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); }
function commando(g, o = {}) {
  const r = n => alea(g * 17 + n), kaki = ["#6A5E44", "#665A42", "#6E6248"][Math.floor(r(1) * 3)];
  const peau = o.peau || ["#E8C3A2", "#DDB38E", "#F0CFB2", "#C99A72", "#E3BC98", "#A87A54"][Math.floor(r(2) * 6)];
  return {
    peau, iris: ["#3A2416", "#4A6A8A", "#3E5A4A", "#5A4028"][Math.floor(r(3) * 4)], cheveux: o.cheveux || ["#17120F", "#2E2018", "#4A3222", "#6E5434"][Math.floor(r(4) * 4)],
    levres: "#A0705A", coiffure: o.coiffure || (r(5) > 0.5 ? "court" : "ras"),
    haut: PEINTURES.chemise({ couleur: kaki, poches: true, ceinture: "#4A4230" }), hautCouleur: kaki, manche: { couleur: kaki },
    bas: PEINTURES.uni({ couleur: "#5E5440" }), basCouleur: "#5E5440", chaussure: { couleur: "#2A2018", semelle: "#140E0A", lacets: "#140E0A" },
  };
}
function acteur(graine, design, taille = 1) { const q = creerQuidamPS2({ role: "foule", graine, design, taille }); acteurs.add(q.objet); return q; }
const MAT_BERET = lam({ color: "#3E5436" });
function beret(q) { const g = new THREE.Group(); q.articulations.tete.add(g); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.05, 16), MAT_BERET); b.position.set(0.03, 0.115, 0); b.rotation.z = -0.25; b.scale.set(1.05, 1, 1.12); g.add(b); return g; }
function sacDos(q) { const g = new THREE.Group(); q.articulations.buste.add(g); boite(g, lam({ color: "#5E5236" }), 0.36, 0.42, 0.2, 0, 0.25, -0.2); return g; }
const sergent = acteur(5, commando(5, { cheveux: "#3A2A1E", coiffure: "ras" }), 1.04);
const rene = acteur(6, commando(6, { cheveux: "#1E1610", coiffure: "court", peau: "#C99A72" }), 0.98);
const copains = Array.from({ length: 10 }, (_, i) => acteur(20 + i, commando(20 + i), 0.95 + 0.08 * alea(i)));
const TOUS = [sergent, rene, ...copains];
TOUS.forEach(beret);
const SACS = TOUS.map(sacDos);
function sacs(v) { SACS.forEach(s => (s.visible = v)); }


// ---------------------------------------------------------------- Lucien's hands (first person), and what they hold
const mains = new THREE.Group(); st.scene.add(mains);
const pivot = new THREE.Object3D();
const MAINS = {};
{
  const manche = lam({ color: "#6A5E44" }), peau = lam({ color: "#E2B994" });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); mains.add(g); MAINS[s] = g;
    boite(g, manche, 0.1, 0.1, 0.42, 0, 0, -0.2); boite(g, peau, 0.085, 0.045, 0.11, 0, 0.005, 0.05);
    boite(g, peau, 0.03, 0.03, 0.06, -s * 0.045, 0.01, 0.02);
  }
  MAINS.jumelles = new THREE.Group(); mains.add(MAINS.jumelles);
  for (const s of [-1, 1]) { const c = cylindre(MAINS.jumelles, lam({ color: "#2A2A26" }), 0.028, 0.032, 0.13, s * 0.034, 0, 0, 10); c.rotation.x = Math.PI / 2; }
  boite(MAINS.jumelles, lam({ color: "#2A2A26" }), 0.04, 0.02, 0.05, 0, 0.01, 0);
  MAINS.gamelle = new THREE.Group(); mains.add(MAINS.gamelle);
  { const g = cylindre(MAINS.gamelle, lam({ color: "#9A9C94" }), 0.11, 0.1, 0.07, 0, 0, 0, 16); g.scale.z = 0.75; const s = cylindre(MAINS.gamelle, lam({ color: "#8A7A58", emissive: "#2A2010" }), 0.1, 0.1, 0.005, 0, 0.032, 0, 16); s.scale.z = 0.75; }
  MAINS.sac = new THREE.Group(); mains.add(MAINS.sac);
  { boite(MAINS.sac, lam({ color: "#5E5236" }), 0.42, 0.3, 0.26, 0, 0, 0); boite(MAINS.sac, lam({ color: "#4E442C" }), 0.44, 0.08, 0.28, 0, 0.12, 0.02); boite(MAINS.sac, lam({ color: "#3A3222" }), 0.05, 0.02, 0.3, -0.12, 0.16, 0); boite(MAINS.sac, lam({ color: "#3A3222" }), 0.05, 0.02, 0.3, 0.12, 0.16, 0); }
  MAINS.cartes = new THREE.Group(); mains.add(MAINS.cartes);
  for (let i = 0; i < 5; i++) { const c = boite(MAINS.cartes, lam({ color: "#E8E4D8" }), 0.06, 0.09, 0.003, 0, 0.04, 0); c.position.x = (i - 2) * 0.018; c.rotation.z = (i - 2) * -0.18; c.position.y = 0.04 - Math.abs(i - 2) * 0.004; }
}
/** Places the hands in front of the eye at pos looking at cible: o.quoi ("jumelles" | "gamelle" | "cartes" | "vide"), o.leve 0..1. */
function poserMains(pos, cible, o = {}) {
  const quoi = o.quoi || null;
  mains.visible = !!quoi;
  if (!quoi) return;
  pivot.position.set(...pos); pivot.lookAt(...cible);
  mains.position.copy(pivot.position); mains.quaternion.copy(pivot.quaternion);
  const k = o.leve ?? 1, ob = { jumelles: MAINS.jumelles, gamelle: MAINS.gamelle, cartes: MAINS.cartes, sac: MAINS.sac };
  for (const [n, g] of Object.entries(ob)) g.visible = n === quoi;
  if (quoi === "jumelles") {
    MAINS.jumelles.position.set(0, lerp(-0.35, -0.01, k), lerp(0.35, 0.16, k));
    MAINS[-1].position.set(0.06, lerp(-0.4, -0.05, k), lerp(0.3, 0.17, k)); MAINS[1].position.set(-0.06, lerp(-0.4, -0.05, k), lerp(0.3, 0.17, k));
    MAINS[-1].rotation.set(-0.5, 0.3, 0); MAINS[1].rotation.set(-0.5, -0.3, 0);
  } else if (quoi === "sac") {   // packing the rucksack on the knees: both hands on the straps
    MAINS.sac.position.set(0, -0.17, 0.62); MAINS.sac.rotation.set(0.5, 0, 0); MAINS.sac.scale.setScalar(0.8);
    MAINS[-1].position.set(0.15, -0.1, 0.48); MAINS[1].position.set(-0.15, -0.1 + 0.03 * Math.sin((o.t || 0) * 3), 0.48);
    MAINS[-1].rotation.set(-0.8, 0.2, 0); MAINS[1].rotation.set(-0.8, -0.2, 0);
  } else if (quoi === "gamelle") {
    MAINS.gamelle.position.set(0, -0.21, 0.42); MAINS[-1].position.set(0.13, -0.21, 0.42); MAINS[1].position.set(-0.13, -0.21, 0.42);
    MAINS[-1].rotation.set(0, 0.5, 0); MAINS[1].rotation.set(0, -0.5, 0);
  } else if (quoi === "cartes") {
    MAINS.cartes.position.set(-0.05, -0.17, 0.34); MAINS.cartes.rotation.set(-0.35, 0, 0);
    MAINS[1].position.set(-0.06, -0.24, 0.33); MAINS[1].rotation.set(-0.9, 0, 0); MAINS[-1].position.set(0.16, -0.3, 0.4); MAINS[-1].rotation.set(0, 0.4, 0);
  } else {   // the hands low, holding a sheet of paper (drawn in 2D over them)
    MAINS[-1].position.set(0.2, -0.32, 0.38); MAINS[1].position.set(-0.2, -0.32, 0.38); MAINS[-1].rotation.set(-0.7, 0.3, 0); MAINS[1].rotation.set(-0.7, -0.3, 0);
  }
}


// ---------------------------------------------------------------- gestures and helpers (as in v14 / v15)
const vers = (o, cle, v, k) => { o.rotation[cle] = lerp(o.rotation[cle], v, k); };
function tendLettre(q, k) { if (k <= 0) return; const a = q.articulations; vers(a.epauleD, "x", -1.25, k); vers(a.epauleD, "z", -0.1, k); vers(a.coudeD, "x", -0.25, k); }
function mange(q, k) { if (k <= 0) return; const a = q.articulations; vers(a.epauleD, "x", -0.7, k); vers(a.coudeD, "x", -1.8, k); }
function jouer(q, t, o = {}) {
  q.objet.visible = !o.cache;
  if (o.cache) return;
  q.objet.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); q.objet.rotation.set(o.rx || 0, o.ry ?? 0, 0);
  if (Array.isArray(o.pose)) q.transitionPose(o.pose[0], o.pose[1], o.pose[2]); else q.pose(o.pose || "debout");
  if (o.expr) q.expression(o.expr[0], o.expr[1]); else q.expression("neutre", 0);
  q.regarder(...(o.regard || [0, 0])); q.parler(o.parle || 0);
  q.animer(t + (o.phase || 0));
  tendLettre(q, o.tend || 0); mange(q, o.mange || 0);
  if (o.tete) q.articulations.cou.rotation.y += o.tete;
}
function bouche(id, t) {
  const sg = EP.SEG[id];
  if (!sg || t < sg.start || t > sg.next) return 0;
  for (const s of sg.sentences) for (const w of s.words) if (t >= w.s - 0.04 && t <= w.e + 0.02) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.s) * TAU * 3.2));
  return 0;
}
function seuls(liste) { for (const q of TOUS) if (!liste.includes(q)) q.objet.visible = false; }

function decor(g, { ciel, cle, contre, fond = "#050506", fog = [9, 30] }) {
  for (const x of [tente, mer]) x.visible = x === g;
  st.ciel.intensity = ciel; st.key.intensity = cle; st.contre.intensity = contre;
  st.scene.background = new THREE.Color(fond); st.scene.fog.color.set(fond); st.scene.fog.near = fog[0]; st.scene.fog.far = fog[1];
}
function roles(t, liste) { const actifs = []; for (const [q, def] of liste || []) if (def) { jouer(q, t, def); actifs.push(q); } seuls(actifs); }
function miseTente(t, o = {}) {
  decor(tente, { ciel: 0.8, cle: 0.3, contre: 0.3, fog: [8, 20] });
  st.ciel.color.set("#E2DCC8"); st.ciel.groundColor.set("#3A3428"); st.key.position.set(0, 4, 6); st.key.target.position.set(0, 0, 0);
  jourTente.intensity = 4 * (o.lum ?? 1);
  sacs(false);
  roles(t, o.roles);
}
/** Outside: o.moment "port" (afternoon), "nuit", "aube", "plage" (7:30, the beach ahead). */
function miseMer(t, o = {}) {
  const m = o.moment || "port", nuit = m === "nuit";
  const ciel = { port: ["#A8B0B4", 1.2, 0.7, [30, 420]], nuit: ["#10161E", 0.6, 0.18, [20, 260]], aube: ["#8E969C", 0.95, 0.35, [60, 1500]], plage: ["#9AA2A6", 1.05, 0.5, [30, 420]] }[m];
  decor(mer, { ciel: ciel[1], cle: ciel[2], contre: 0.4, fond: ciel[0], fog: ciel[3] });
  st.ciel.color.set(nuit ? "#7A8AA0" : "#D8DCDC"); st.ciel.groundColor.set("#2E3438"); st.key.position.set(-30, 40, 20); st.key.target.position.set(0, 0, 0); st.key.color.set("#E2E6E8");
  texMer.offset.set((t * 0.004) % 1, (t * 0.012) % 1);
  quai.visible = m === "port"; cote.visible = m === "aube"; plage.visible = m === "plage"; plage.position.z = 30;
  FLOTTE.visible = m !== "plage";
  LCI.n.position.set(m === "port" ? 4 : 0, 0, 0);
  const roulis = m === "port" ? 0 : (nuit ? 0.014 : 0.008);
  LCI.n.rotation.set(roulis * Math.sin(t * 0.9), 0, roulis * 1.4 * Math.sin(t * 0.6 + 1));
  LCI.passerelles.forEach((p, i) => (p.rotation.x = lerp(Math.PI, -0.08, o.passerelles || 0)));   // stowed back along the deck, then swung down over the bow
  sacs(true);
  roles(t, o.roles);
}


// ---------------------------------------------------------------- camera: Lucien's eyes (shots joined by a short dissolve)
const tampon = Object.assign(document.createElement("canvas"), { width: W, height: H });
const doux = u => u * u * (3 - 2 * u);
const glisse = (a, b = a) => u => { const k = doux(u); return { fov: lerp(a.fov ?? 62, b.fov ?? a.fov ?? 62, k), pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), cible: a.cible.map((v, i) => lerp(v, b.cible[i], k)) }; };
/** A walk: eased move from a to b with the sway of the steps. */
const marche = (a, b) => (u, t) => { const c = glisse(a, b)(u), w = Math.sin(u * Math.PI) ; return { ...c, pos: [c.pos[0] + 0.02 * Math.sin(t * TAU * 0.9) * w, c.pos[1] + 0.025 * Math.abs(Math.sin(t * TAU * 0.9)) * w, c.pos[2]] }; };
const P = (t0, cam, mise, o = {}) => ({ t0, cam, mise, ...o });
function prise(t, p, fin) {
  if (p.cam === "2d") { p.mise(t); return; }
  const c = typeof p.cam === "function" ? p.cam(clamp((t - p.t0) / Math.max(0.01, fin - p.t0)), t) : p.cam;
  p.mise(t);
  poserMains(c.pos, c.cible, p.mains ? p.mains(t) : {});
  st.tourner(ctx, 0, 0, W, H, { fov: c.fov ?? 62, pos: c.pos, cible: c.cible, filtre: FILTRE });
  if (p.apres) p.apres(t);
}
function filmer(t, liste, fin) {
  let i = 0;
  while (i + 1 < liste.length && t >= liste[i + 1].t0) i++;
  const bout = j => (j + 1 < liste.length ? liste[j + 1].t0 : fin), d = t - liste[i].t0;
  if (i > 0 && d < 0.3) {
    prise(t, liste[i - 1], bout(i - 1) + 0.3); tampon.getContext("2d").drawImage(cv, 0, 0);
    fondNoir(); prise(t, liste[i], bout(i));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - d / 0.3; ctx.drawImage(tampon, 0, 0); ctx.restore();
  } else prise(t, liste[i], bout(i));
  degradesTexte();
}
function degradesTexte() {
  let g = ctx.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, "rgba(4,4,3,.88)"); g.addColorStop(0.6, "rgba(4,4,3,.42)"); g.addColorStop(1, "rgba(4,4,3,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 760);
  g = ctx.createLinearGradient(0, 1100, 0, H); g.addColorStop(0, "rgba(4,4,3,0)"); g.addColorStop(0.45, "rgba(4,4,3,.4)"); g.addColorStop(1, "rgba(4,4,3,.85)"); ctx.fillStyle = g; ctx.fillRect(0, 1100, W, H - 1100);
}
/** Eyelids: k = 0 open, 1 shut (two soft dark curves closing from top and bottom). */
function paupieres(k) {
  if (k <= 0.001) return;
  ctx.save(); ctx.fillStyle = "#030303";
  const h = (H / 2 + 120) * k;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, h - 120); ctx.quadraticCurveTo(W / 2, h + 120, 0, h - 120); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H - h + 120); ctx.quadraticCurveTo(W / 2, H - h - 120, 0, H - h + 120); ctx.closePath(); ctx.fill();
  ctx.restore();
}
/** The binoculars: everything dark except two overlapping round fields. */
function masqueJumelles(k) {
  if (k <= 0) return;
  if (!masqueJumelles.c) {   // the mask drawn once: black, with the union of the two round fields cut out
    const c = masqueJumelles.c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    x.fillStyle = "#030303"; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "destination-out";
    for (const s of [-1, 1]) { x.beginPath(); x.arc(CX + s * 170, 900, 300, 0, TAU); x.fill(); }
  }
  ctx.save(); ctx.globalAlpha = k; ctx.drawImage(masqueJumelles.c, 0, 0); ctx.restore();
  ctx.save(); ctx.globalAlpha = k; const g = ctx.createRadialGradient(CX, 900, 250, CX, 900, 520); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
const FLOCONS = (() => { const r = rng(9); return Array.from({ length: 220 }, () => ({ x: r() * W, v: 60 + r() * 90, s: 2 + r() * 4, ph: r() * 10, d: r() })); })();
function chuteNeige(t, a = 1) {
  ctx.save(); ctx.fillStyle = "#F2F2EE";
  for (const f of FLOCONS) { const y = ((t * f.v + f.ph * 300) % (H + 40)) - 20, x = (f.x + 30 * Math.sin(t * 0.6 + f.ph)) % W; ctx.globalAlpha = a * (0.35 + 0.5 * f.d); ctx.beginPath(); ctx.arc(x, y, f.s, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function vapeur(t, x, y, a = 1) {   // steam over the soup (soft, slow)
  ctx.save(); ctx.fillStyle = "#F2EEE4";
  for (let i = 0; i < 14; i++) { const u = ((t * 0.35 + i / 14) % 1), r = 30 + 60 * u; ctx.globalAlpha = a * 0.12 * Math.sin(u * Math.PI); ctx.beginPath(); ctx.arc(x + 40 * Math.sin(i * 2.1 + t * 0.7) * u, y - 320 * u, r, 0, TAU); ctx.fill(); }
  ctx.restore();
}
/** A sheet of paper held in front of the eyes (the letter): drawn here, its writing in texte(). */
function feuillePapier(t, k, y0 = 330) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = k; ctx.translate(CX, y0 + 520 + (1 - k) * 200); ctx.rotate(-0.03);
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(-405, -505, 830, 1060);
  ctx.fillStyle = "#E6DDC8"; ctx.fillRect(-420, -520, 830, 1060);
  ctx.strokeStyle = "rgba(60,80,120,.18)"; ctx.lineWidth = 2; for (let y = -420; y < 520; y += 74) { ctx.beginPath(); ctx.moveTo(-380, y); ctx.lineTo(370, y); ctx.stroke(); }
  ctx.restore();
}
function ligneEcrite(str, y, t, t0, cps = 26, o = {}) {   // a line that writes itself on the letter
  const n = Math.floor(clamp((t - t0) * cps, 0, str.length));
  if (n > 0) ecrire(str.slice(0, n), 140, y, o.taille || 52, { align: "left", couleur: o.couleur || "#2A3550", contour: false, alpha: o.alpha ?? 1 });
}


// ---------------------------------------------------------------- the map: England, the Channel, Normandy
const CARTE_V = () => vue(30, 300, 1020, 1300, -0.9, 50.0, 330);
const ANGLETERRE = [-1.1, 50.78], COLLEVILLE = [-0.28, 49.29];
const BATEAUX = (() => { const r = rng(73); return Array.from({ length: 90 }, () => ({ a: [-1.6 + r() * 1.3, 50.6 + r() * 0.2], b: [-1.3 + r() * 1.25, 49.38 + r() * 0.08], l: r() })); })();
function carte(t, o = {}) {
  const V = CARTE_V();
  fondCarte(ctx, V, { trait: 2.4, france: "#3E4440", terre: "#2E3230", bordFrance: "#C8C8C0" });
  if (o.bateaux > 0) {
    ctx.save(); ctx.fillStyle = "#EDE7DA";
    for (const b of BATEAUX) { const k = clamp((o.bateaux - b.l * 0.5) / 0.5); if (k <= 0) continue; const [x, y] = V.p([lerp(b.a[0], b.b[0], easeInOut(k)), lerp(b.a[1], b.b[1], easeInOut(k))]); ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(x, y, 7, 4, 0.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (o.fleche > 0) {
    const a = V.p(ANGLETERRE), b = V.p(COLLEVILLE), pts = [];
    for (let u = 0; u <= 1.0001; u += 0.04) pts.push([lerp(a[0], b[0], u) + Math.sin(u * Math.PI) * 60, lerp(a[1], b[1], u)]);
    ctx.save(); ctx.strokeStyle = VERT; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.setLineDash([2, 20]);
    const n = Math.max(2, Math.floor(pts.length * Math.min(1, o.fleche))); ctx.beginPath(); pts.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.restore();
    if (o.fleche >= 1) { ctx.save(); ctx.fillStyle = VERT; ctx.beginPath(); ctx.arc(b[0], b[1], 14, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  if (o.vent > 0) {   // the storm of 4-5 June: wind streaks over the Channel (soft, slow)
    ctx.save(); ctx.strokeStyle = "rgba(220,226,230,.5)"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.globalAlpha = o.vent;
    for (let i = 0; i < 26; i++) { const y = 650 + (i * 37) % 420, x0 = ((t * 160 + i * 211) % 1300) - 150; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + 60, y - 18, x0 + 130, y); ctx.stroke(); }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- 5 June, 6:00: the tent
const OEIL_LIT = { pos: [LIT.x + 0.05, 0.85, LIT.z - 0.6], cible: [LIT.x + 0.3, 3.0, LIT.z + 0.6], fov: 62 };
const VERS_ENTREE = { pos: [LIT.x + 0.15, 0.9, LIT.z - 0.6], cible: [0, 1.3, 4.8], fov: 62 };
const RENE_LIT = { x: 1.2, z: 0.25, y: 0.07, ry: -Math.PI / 2, pose: "assis" };
const ASSIS = { pos: [-1.2, 1.1, 0.2], cible: [1.2, 1.1, 0.25], fov: 38 };
scene("hook", {
  dessin(t) {
    filmer(t, [P(-1, glisse(OEIL_LIT, VERS_ENTREE), t => miseTente(t, { lum: 0.6, roles: [[rene, { x: 1.55, y: 0.55, z: 0.95, rx: -Math.PI / 2, ry: Math.PI, expr: ["joie", 0.9] }], [copains[0], { x: -1.55, y: 0.55, z: -0.85 + 1.8 * -1 + 1.8, rx: -Math.PI / 2, ry: Math.PI, cache: true }]] }))], E("hook") + 0.4);
    paupieres(1 - va(t, 0.2, 1.4) + 0.5 * Math.max(0, Math.sin(clamp((t - 2.0) / 0.35) * Math.PI)));
  },
  texte(t) {
    const tr = EP.T.reveals[0];
    texte("JEAN", CX, 420, 140, t, mot("hook", "Jean", 1) - 0.1, { fin: tr - 0.3 });
    texte("22 ANS · COMMANDO", CX, 540, ajuste("22 ANS · COMMANDO", 64), t, mot("hook", "vingt-deux", 2) - 0.3, { fin: tr - 0.3, alpha: 0.85 });
    texte("DEMAIN", CX, 420, 120, t, tr + 0.05);
    texte("IL RENTRE EN FRANCE", CX, 1300, ajuste("IL RENTRE EN FRANCE", 72), t, tr + 0.3, { couleur: VERT });
    texte("PAR LA MER", CX, 1390, 64, t, mot("hook", "mer", 7) - 0.3, { alpha: 0.85 });
  },
});
scene("contexte", {
  dessin(t) { carte(t, { fleche: 0 }); },
  texte(t) {
    const t0 = S("contexte"), to = mot("contexte", "occupée", 4) - 0.4, ta = mot("contexte", "Angleterre", 6) - 0.4, tk = mot("contexte", "commandos", 9) - 0.4, tn = mot("contexte", "cent", 12) - 0.3, V = CARTE_V();
    texte("5 JUIN 1944", CX, 400, ajuste("5 JUIN 1944", 120), t, t0 + 0.05, { fin: tk - 0.3 });
    texte("LA FRANCE EST OCCUPÉE", CX, 1300, ajuste("LA FRANCE EST OCCUPÉE", 62), t, to, { fin: ta - 0.2 });
    texte("DEPUIS 4 ANS", CX, 1385, 60, t, to + 0.3, { fin: ta - 0.2, alpha: 0.85 });
    const [ex, ey] = V.p([-1.9, 51.25]), [fx, fy] = V.p([-0.3, 48.45]);
    texte("ANGLETERRE", ex, ey, ajuste("ANGLETERRE", 60, 420), t, ta);
    texte("FRANCE", fx, fy, 64, t, t0 + 0.4);
    texte("LES COMMANDOS", CX, 400, ajuste("LES COMMANDOS", 96), t, tk, { couleur: VERT });
    texte("DU COMMANDANT KIEFFER", CX, 500, ajuste("DU COMMANDANT KIEFFER", 56), t, tk + 0.4, { alpha: 0.85 });
    texte("177 FRANÇAIS", CX, 1300, ajuste("177 FRANÇAIS", 100), t, tn);
  },
});
scene("debarquement", {
  dessin(t) { const t0 = S("debarquement"); carte(t, { bateaux: va(t, t0 + 0.5, 6), fleche: va(t, mot("debarquement", "plages", 9) - 0.6, 1.6) }); },
  texte(t) {
    const t0 = S("debarquement"), tm = mot("debarquement", "Manche", 6) - 0.4, td = mot("debarquement", "Débarquement", 14) - 0.5, V = CARTE_V(), [mx, my] = V.p([-1.6, 50.15]), [nx, ny] = V.p([-0.6, 49.05]);
    texte("DES MILLIERS", CX, 400, ajuste("DES MILLIERS", 110), t, t0 + 0.05, { fin: td - 0.3 });
    texte("DE BATEAUX", CX, 510, 84, t, t0 + 0.3, { fin: td - 0.3, alpha: 0.85 });
    texte("LA MANCHE", mx, my, ajuste("LA MANCHE", 60, 400), t, tm);
    texte("NORMANDIE", nx, ny, ajuste("NORMANDIE", 64, 420), t, mot("debarquement", "Normandie", 11) - 0.4, { couleur: VERT });
    texte("LE DÉBARQUEMENT", CX, 400, ajuste("LE DÉBARQUEMENT", 100), t, td, { couleur: VERT });
  },
});
scene("report", {
  dessin(t) { const t0 = S("report"); carte(t, { fleche: 1, vent: va(t, t0 + 0.3, 1) * (1 - va(t, mot("maree", "soir", 9) - 0.5, 1.5)) }); },
  texte(t) {
    const t0 = S("report"), tr = mot("report", "repoussé", 9) - 0.4, tm = S("maree");
    texte("TEMPÊTE", CX, 400, ajuste("TEMPÊTE", 120), t, mot("report", "mauvaise", 6) - 0.4, { fin: tr - 0.2 });
    texte("REPORTÉ D'UN JOUR", CX, 400, ajuste("REPORTÉ D'UN JOUR", 90), t, tr, { fin: tm + 0.2 });
    texte("MER CALME", CX, 400, ajuste("MER CALME", 100), t, mot("maree", "calme", 4) - 0.3, { couleur: VERT });
    texte("+ BONNE MARÉE", CX, 1300, ajuste("+ BONNE MARÉE", 72), t, mot("maree", "marée", 6) - 0.3);
    texte("+ LUMIÈRE", CX, 1390, 72, t, mot("maree", "lumière", 9) - 0.3);
  },
});
scene("reveil", {
  dessin(t) {
    const t0 = S("reveil"), t1 = S("sergent1"), t2 = S("rene1"), t3 = S("jean1"), t4 = S("rene_baguette"), t5 = S("jean_rire");
    const mise = t => miseTente(t, { roles: [
      [sergent, t > t0 + 1 ? { x: 0, z: lerp(4.6, 3.2, va(t, t0 + 1, 1.5)), ry: Math.PI - 0.4, pose: t < t0 + 2.5 ? "marche" : "debout", phase: t * 2, parle: bouche("sergent1", t), expr: ["colere", 0.2] } : null],
      [rene, { ...RENE_LIT, parle: bouche("rene1", t) + bouche("rene_baguette", t), expr: t > t4 ? ["joie", 0.8] : ["doute", 0.3], regard: [0.1, 0] }],
      ...copains.slice(0, 4).map((q, i) => [q, { x: (i % 2 ? 1.2 : -1.2), z: -1.8 - Math.floor(i / 2) * 1.8, y: 0.07, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: "assis", phase: i * 1.7 }]),
    ] });
    filmer(t, [
      P(-1, glisse(VERS_ENTREE, { ...VERS_ENTREE, cible: [0, 1.5, 4.8] }), mise),
      P(t1 - 0.15, glisse({ pos: [LIT.x + 0.3, 1.1, 0.0], cible: [0, 1.65, 3.2], fov: 50 }, { pos: [LIT.x + 0.35, 1.1, 0.0], cible: [0, 1.65, 3.2], fov: 46 }), mise),
      P(t2 - 0.15, glisse(ASSIS, { ...ASSIS, fov: 34 }), mise),
    ], E("jean_rire"));
  },
  texte(t) {
    const t0 = S("reveil"), t1 = S("sergent1");
    texte("06:00", CX, 420, 150, t, t0 + 0.05, { fin: t1 - 0.2 });
    texte("CE SOIR, ON EMBARQUE", CX, 420, ajuste("CE SOIR, ON EMBARQUE", 72), t, mot("sergent1", "soir", 3) - 0.3, { fin: S("rene1") - 0.2 });
    texte("4 ANS SANS SA MÈRE", CX, 420, ajuste("4 ANS SANS SA MÈRE", 72), t, mot("jean1", "quatre", 7) - 0.4, { fin: S("rene_baguette") - 0.2 });
  },
});
scene("sac", {
  dessin(t) {
    const t0 = S("sac"), tl = S("lettre"), tw = mot("lettre", "écris", 4) - 0.4;
    const mise = t => miseTente(t, { roles: [[rene, { ...RENE_LIT, pose: "assis", regard: [0, 0.3], phase: 3 }], ...copains.slice(0, 2).map((q, i) => [q, { x: (i % 2 ? 1.2 : -1.2), z: -1.8, y: 0.07, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: "assis", phase: i }])] });
    filmer(t, [
      P(-1, glisse({ pos: [-1.25, 1.1, 0.1], cible: [-1.15, 0.75, 1.2], fov: 58 }, { pos: [-1.25, 1.1, 0.1], cible: [-1.1, 0.78, 1.2], fov: 56 }), mise, { mains: t => ({ quoi: "sac", t }) }),
      P(mot("sac", "béret", 18) - 0.6, glisse({ pos: [-1.25, 1.1, 0.1], cible: [1.2, 1.5, 0.25], fov: 40 }), mise),
      P(tl - 0.1, glisse({ pos: [-1.25, 1.1, 0.1], cible: [-1.0, 0.45, 0.8], fov: 56 }), mise, { mains: () => ({ quoi: "vide" }) }),
    ], E("lettre"));
    feuillePapier(t, va(t, tw, 0.6) * (1 - va(t, E("lettre") - 0.6, 0.4)));
  },
  texte(t) {
    const t0 = S("sac"), tl = S("lettre"), tw = mot("lettre", "écris", 4) - 0.4;
    texte("10:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("sac", "lourds", 6) - 0.4 });
    texte("DES SACS TRÈS LOURDS", CX, 420, ajuste("DES SACS TRÈS LOURDS", 76), t, mot("sac", "lourds", 6) - 0.4, { fin: mot("sac", "béret", 18) - 0.7 });
    texte("LE BÉRET VERT", CX, 400, ajuste("LE BÉRET VERT", 100), t, mot("sac", "béret", 18) - 0.5, { couleur: VERT, fin: tl - 0.2 });
    texte("= CELUI DES COMMANDOS", CX, 510, ajuste("= CELUI DES COMMANDOS", 58), t, mot("sac", "commandos", 21) - 0.5, { fin: tl - 0.2, alpha: 0.85 });
    if (t > tw) {
      const y0 = 470;
      ligneEcrite("Ma chère maman,", y0, t, tw + 0.2, 24, { taille: 58 });
      ligneEcrite("demain, je rentre en France.", y0 + 148, t, tw + 1.0, 24);
      ligneEcrite("Je pense à toi.", y0 + 222, t, tw + 2.4, 20);
      ligneEcrite("À très bientôt.", y0 + 296, t, tw + 3.4, 20);
      ligneEcrite("Ton Jean", y0 + 444, t, tw + 4.4, 16, { taille: 60 });
    }
  },
});

// ---------------------------------------------------------------- the afternoon: the harbour, the fleet
const QUAI_Y = 1.6;
scene("port", {
  dessin(t) {
    const t0 = S("port"), t2 = S("rene2"), ts = S("sergent_port");
    const file = t => copains.map((q, i) => { const d = Math.max(0, (t - t0) * 1.1 - i * 0.9); const z = 7 - d; return [q, z > -5.6 ? { x: -4.3, y: QUAI_Y, z, ry: Math.PI, pose: "marche", phase: t * 2 + i } : { x: -4.3 + Math.min(4.5, (-5.6 - z)) * 0.95, y: QUAI_Y + Math.min(0.8, (-5.6 - z) * 0.18), z: -6, ry: Math.PI / 2, pose: "marche", phase: t * 2 + i }]; });
    const mise = t => miseMer(t, { moment: "port", roles: [
      [rene, { x: -5.6, y: QUAI_Y, z: 4.2, ry: 0.5, pose: "debout", parle: bouche("rene2", t), expr: ["joie", 0.8 * va(t, t2, 0.4)], regard: [0.4, -0.2] }],
      [sergent, { x: -3.8, y: QUAI_Y, z: -3.6, ry: 0.4, pose: ["debout", "pointer", va(t, ts, 0.4) * (1 - va(t, E("sergent_port") - 0.5, 0.4))], parle: bouche("sergent_port", t) }],
      ...file(t),
    ] });
    filmer(t, [
      P(-1, glisse({ pos: [-7.5, 3.3, 9], cible: [12, 4, -40], fov: 56 }, { pos: [-7.2, 3.3, 8], cible: [30, 8, -60], fov: 56 }), mise),
      P(t2 - 0.15, glisse({ pos: [-6.6, 3.2, 6.0], cible: [-5.6, 2.95, 4.2], fov: 40 }, { pos: [-6.6, 3.2, 5.8], cible: [-5.6, 2.95, 4.2], fov: 38 }), mise),
      P(ts - 0.15, glisse({ pos: [-6.4, 3.2, 3.0], cible: [-3.8, 3.0, -3.6], fov: 46 }, { pos: [-6.2, 3.2, 2.4], cible: [-2, 3.2, -6], fov: 50 }), mise),
    ], E("sergent_port"));
  },
  texte(t) {
    const t0 = S("port");
    texte("16:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("port", "navires", 9) - 0.4 });
    texte("DES NAVIRES", CX, 400, ajuste("DES NAVIRES", 110), t, mot("port", "navires", 9) - 0.4, { fin: S("rene2") - 0.2 });
    texte("À PERTE DE VUE", CX, 510, ajuste("À PERTE DE VUE", 72), t, mot("port", "perte", 11) - 0.4, { fin: S("rene2") - 0.2, alpha: 0.85 });
  },
});

// ---------------------------------------------------------------- the night crossing
const PONT_Y = 2.4, ASSIS_PONT = { pos: [0.8, PONT_Y + 1.15, -14], cible: [0.4, PONT_Y + 1.1, -30], fov: 58 };
const houle = (c, t, k = 1) => ({ ...c, pos: [c.pos[0], c.pos[1] + 0.06 * k * Math.sin(t * 0.9), c.pos[2]], cible: [c.cible[0] + 0.25 * k * Math.sin(t * 0.6), c.cible[1] + 0.35 * k * Math.sin(t * 0.9 + 0.5), c.cible[2]] });
const PONT_ROLES = (t, nuit) => copains.map((q, i) => [q, { x: (i % 2 ? 2.2 : -2.2), y: PONT_Y, z: -2 - Math.floor(i / 2) * 2.2, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: i % 3 ? "assis" : "teteBaissee", phase: i * 1.3, expr: nuit ? ["tristesse", 0.3] : ["neutre", 0] }]);
scene("nuit", {
  dessin(t) {
    const t0 = S("nuit"), ts = S("sergent2"), tq = S("silence_nuit"), t3 = S("rene3"), t4 = S("jean2");
    const mise = t => miseMer(t, { moment: "nuit", roles: [
      [rene, { x: -0.5, y: PONT_Y, z: -14.4, ry: Math.PI / 2 - 0.3, pose: "assis", parle: bouche("rene3", t), expr: ["peur", 0.5], regard: [0.2, 0] }],
      [sergent, { x: 0.3, y: PONT_Y, z: -9.5, ry: Math.PI, pose: "debout", parle: bouche("sergent2", t) }],
      ...PONT_ROLES(t, true),
    ] });
    filmer(t, [
      P(-1, (u, t) => houle(glisse({ pos: [0.8, 4.0, -6], cible: [0.2, 3.4, -40], fov: 60 }, { pos: [0.8, 4.0, -12], cible: [0.2, 3.4, -40], fov: 60 })(u), t), mise),
      P(ts - 0.15, (u, t) => houle({ pos: [0.8, PONT_Y + 1.15, -14], cible: [0.3, PONT_Y + 1.6, -9.5], fov: 46 }, t, 0.6), mise),
      P(tq - 0.15, (u, t) => houle(glisse({ pos: [0.8, PONT_Y + 1.15, -14], cible: [6, 3.0, -2], fov: 56 }, { pos: [0.8, PONT_Y + 1.15, -14], cible: [-6, 3.0, -2], fov: 56 })(u), t), mise),
      P(t3 - 0.15, (u, t) => houle({ pos: [0.7, PONT_Y + 1.15, -14.1], cible: [-0.5, PONT_Y + 1.05, -14.4], fov: 40 }, t, 0.5), mise),
      P(t4 - 0.1, (u, t) => houle(glisse(ASSIS_PONT, { ...ASSIS_PONT, cible: [0.2, 3.0, -60] })(u), t), mise),
    ], E("jean2"));
  },
  texte(t) {
    const t0 = S("nuit");
    texte("23:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("nuit", "agitée", 6) - 0.4 });
    texte("LA MER EST AGITÉE", CX, 420, ajuste("LA MER EST AGITÉE", 80), t, mot("nuit", "agitée", 6) - 0.4, { fin: S("sergent2") - 0.2 });
    texte("LE MAL DE MER", CX, 1300, ajuste("LE MAL DE MER", 80), t, mot("nuit", "mal", 15) - 0.4, { fin: S("sergent2") - 0.2, couleur: VERT });
    texte("PERSONNE NE PARLE", CX, 420, ajuste("PERSONNE NE PARLE", 80), t, S("silence_nuit") + 0.05, { fin: S("rene3") - 0.2 });
  },
});
scene("aube", {
  dessin(t) {
    const t0 = S("aube"), tc = mot("aube", "côte", 14) - 0.8, t4 = S("rene4"), ts = S("sergent_aube");
    const mise = t => miseMer(t, { moment: "aube", roles: [
      [rene, { x: -0.5, y: PONT_Y, z: -18.6, ry: Math.PI - 0.4, pose: "debout", parle: bouche("rene4", t), expr: ["joie", 0.5 * va(t, t4, 0.5)], regard: [0, 0.1] }],
      [sergent, { x: 1.5, y: PONT_Y, z: -15, ry: Math.PI - 0.3, pose: "debout", parle: bouche("sergent_aube", t) }],
      ...PONT_ROLES(t, false).map(([q, o], i) => [q, { ...o, pose: "debout", ry: Math.PI + (i % 3 - 1) * 0.2 }]),
    ] });
    filmer(t, [
      P(-1, (u, t) => houle(glisse({ pos: [0.6, 4.0, -12], cible: [0, 6, -200], fov: 60 }, { pos: [0.6, 4.0, -17], cible: [0, 8, -500], fov: 50 })(u), t, 0.5), mise),
      P(tc, (u, t) => houle(glisse({ pos: [0.6, 4.0, -19], cible: [0, 9, -560], fov: 28 }, { pos: [0.6, 4.0, -19], cible: [0, 9, -560], fov: 22 })(u), t, 0.25), mise),
      P(t4 - 0.15, (u, t) => houle({ pos: [0.6, 4.0, -17], cible: [-0.5, 3.9, -18.6], fov: 40 }, t, 0.3), mise),
      P(ts - 0.15, (u, t) => houle({ pos: [0.6, 4.0, -17.5], cible: [1.5, 4.0, -15], fov: 44 }, t, 0.3), mise),
    ], E("sergent_aube"));
  },
  texte(t) {
    const t0 = S("aube"), tc = mot("aube", "côte", 14) - 0.6;
    texte("6 JUIN · 05:30", CX, 420, ajuste("6 JUIN · 05:30", 110), t, t0 + 0.05, { fin: tc - 0.3 });
    texte("LA NORMANDIE", CX, 420, ajuste("LA NORMANDIE", 110), t, tc, { couleur: VERT, fin: S("rene4") - 0.2 });
    texte("C'EST CHEZ NOUS", CX, 420, ajuste("C'EST CHEZ NOUS", 96), t, mot("rene4", "chez", 2) - 0.4, { fin: S("sergent_aube") - 0.2 });
  },
});

// ---------------------------------------------------------------- 7:30: the gangways go down. The film stops there.
scene("fin", {
  dessin(t) {
    const t0 = S("fin"), tp = mot("fin", "passerelles", 6) - 0.6, tq = phrase("fin", 3).start;
    const mise = t => miseMer(t, { moment: "plage", passerelles: va(t, tp, 3.5), roles: PONT_ROLES(t, false).map(([q, o], i) => [q, { ...o, pose: "debout", x: (i % 2 ? 0.9 : -0.9), z: -16 + Math.floor(i / 2) * 1.2, ry: Math.PI }]) });
    filmer(t, [P(-1, (u, t) => houle(glisse({ pos: [0.2, 4.0, -12], cible: [0, 2.2, -80], fov: 60 }, { pos: [0.2, 4.0, -19.5], cible: [0, 1.6, -60], fov: 60 })(u), t, 0.3), mise)], EP.DUREE);
    const fondu = va(t, tq - 1.8, 1.6);   // slowly to dark under the last lines (no flash)
    if (fondu > 0) { ctx.fillStyle = `rgba(4,5,6,${0.92 * fondu})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const t0 = S("fin"), tq = phrase("fin", 3).start, tt = phrase("fin", 4).start;
    texte("07:30", CX, 420, 150, t, t0 + 0.05, { fin: tq - 1.2 });
    texte("LA FRANCE", CX, 1300, ajuste("LA FRANCE", 100), t, mot("fin", "France", 16) - 0.4, { couleur: VERT, fin: tq - 1.2 });
    texte("6 JUIN 1944", CX, 700, ajuste("6 JUIN 1944", 120), t, tq, { fin: tt - 0.4 });
    texte("177 COMMANDOS FRANÇAIS", CX, 830, ajuste("177 COMMANDOS FRANÇAIS", 64), t, mot("fin", "commandos", 21) - 0.5, { couleur: VERT, fin: tt - 0.4 });
    texte("DÉBARQUENT EN NORMANDIE", CX, 915, ajuste("DÉBARQUENT EN NORMANDIE", 58), t, mot("fin", "débarqué", 23) - 0.4, { fin: tt - 0.4 });
    texte("ET TOI ?", CX, 720, 130, t, tt);
    texte("TU CONNAISSAIS", CX, 860, ajuste("TU CONNAISSAIS", 80), t, mot("fin", "connaissais", 29) - 0.4);
    texte("LEUR HISTOIRE ?", CX, 955, ajuste("LEUR HISTOIRE ?", 80), t, mot("fin", "histoire", 31) - 0.4, { couleur: VERT });
  },
});

// ---------------------------------------------------------------- interface: the time at the top (log book)
const HEURES = () => [[S("contexte"), "5 JUIN 1944"], [S("reveil"), "5 JUIN 1944 — 06:00"], [S("sac"), "5 JUIN 1944 — 10:00"], [S("port"), "5 JUIN 1944 — 16:00"], [S("nuit"), "5 JUIN 1944 — 23:00"], [S("aube"), "6 JUIN 1944 — 05:30"], [S("fin"), "6 JUIN 1944 — 07:30"], [phrase("fin", 3).start - 0.5, null]];
function heureDe(t) { let s = null; for (const [a, v] of HEURES()) if (t >= a) s = v; return s; }
function journal(t) {
  const s = heureDe(t);
  let avant = null, tc = -9;
  for (let k = 1; k <= 10; k++) { const u = t - k * 0.05, x = u < 0 ? null : heureDe(u); if (x !== s) { avant = x; tc = t - (k - 0.5) * 0.05; break; } }
  const p = sort(t, tc, 0.45);
  if (avant && p < 1) ecrire(avant, ZONE.x0, 176 - 22 * p, TAILLE_MIN, { align: "left", alpha: 0.85 * (1 - p) });
  if (s) ecrire(s, ZONE.x0, 176 + 22 * (1 - p), TAILLE_MIN, { align: "left", alpha: 0.85 * (avant ? p : 1) });
}

// ---------------------------------------------------------------- sound
const IDS = ["hook", "contexte", "debarquement", "report", "maree", "reveil", "sergent1", "rene1", "jean1", "rene_baguette", "jean_rire", "sac", "lettre", "port", "rene2", "sergent_port", "nuit", "sergent2", "silence_nuit", "rene3", "jean2", "aube", "rene4", "sergent_aube", "fin"];
lancer({
  accent: VERT, boite: "#4A4636", motsCles: ["débarqu", "normandie", "france", "manche", "commando", "kieffer", "béret", "mer", "juin", "baguette", "maman", "mère"],
  carteMots: 3, carteMax: 15,
  decors: { maree: "report", sergent1: "reveil", rene1: "reveil", jean1: "reveil", rene_baguette: "reveil", jean_rire: "reveil", lettre: "sac", rene2: "port", sergent_port: "port", sergent2: "nuit", silence_nuit: "nuit", rene3: "nuit", jean2: "nuit", rene4: "aube", sergent_aube: "aube" },
  flou: 2, grain: 0.035,
  mention: [ZONE.x0, 240, "left"],
  mentions: Object.fromEntries(IDS.map(id => [id, ["contexte", "debarquement", "report", "maree"].includes(id) ? "ILLUSTRATION" : "RECONSTITUTION"])),
  sources: { titre: "SOURCES", duree: 6, lignes: ["Ministère des Armées, « Les Français du 6 juin 1944 », Chemins de mémoire.", "1er bataillon de fusiliers marins commandos (commando Kieffer), Wikipédia.", "Jean, René et le sergent sont inventés. Voix : ElevenLabs.", "Images d'illustration."] },
  interface(t) { journal(t); },
  musique: () => ({ style: "dark", root: 38, room: true }),
  silences: () => [[phrase("fin", 2).end + 0.08, phrase("fin", 3).start - 0.08, 1.6]],
  sons() {
    EP.ORDRE.forEach((id, i) => { if (i && decorDe(id) !== decorDe(EP.ORDRE[i - 1])) sfx(S(id) - 0.25, "swish", { gain: 0.1 }); });
    sfx(S("reveil"), "oiseaux", { dur: +(E("lettre") - S("reveil")).toFixed(2), gain: 0.5 });
    sfx(S("port") - 0.2, "mer", { dur: +(E("sergent_port") - S("port") + 0.3).toFixed(2), gain: 0.4 });
    sfx(S("port") - 0.2, "oiseaux", { dur: +(E("sergent_port") - S("port") + 0.3).toFixed(2), gain: 0.35 });
    sfx(S("nuit") - 0.2, "mer", { dur: +(E("sergent_aube") - S("nuit") + 0.3).toFixed(2), gain: 0.55 });
    sfx(S("nuit") - 0.2, "moteur", { dur: +(E("sergent_aube") - S("nuit") + 0.3).toFixed(2), gain: 0.5 });
    sfx(S("fin") - 0.2, "mer", { dur: +(phrase("fin", 2).end - S("fin") + 0.5).toFixed(2), gain: 0.5 });
    for (let x = S("port") + 0.3; x < S("rene2") - 0.3; x += 0.55) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    sfx(mot("lettre", "écris", 4) - 0.4, "paper", { gain: 0.2 }); sfx(mot("lettre", "écris", 4) - 0.1, "scribble", { dur: 4.0, gain: 0.22 });
    sfx(mot("fin", "passerelles", 6) - 0.4, "rumble", { dur: 3.5, gain: 0.2 });
  },
  voix: { bed: 0.18, duck: 0.65 },
});
