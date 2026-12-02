// « Jean, épisode 1 — version guerre » — June 1940: the Germans arrive in Jean's Breton harbour; he leaves by night. June 1944:
// the tent, the relief model of the defended beach, the letter "in case I don't come back", the crossing, shells falling into
// the sea at dawn, the cold water, a comrade who falls. Nothing graphic: no fighting shown, no weapon in hand, nothing burning,
// no insignia or symbol of any army. All characters invented; the real commander is only named. Voices: ElevenLabs.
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


// ---------------------------------------------------------------- painted textures of the sets (detailed, sharp)
const toile = (x, w, h) => { x.fillStyle = "#8C866A"; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = "rgba(0,0,0,.13)"; x.fillRect(i * w / 8, 0, 2, h); x.fillStyle = "rgba(255,255,240,.05)"; x.fillRect(i * w / 8 + 3, 0, 1, h); } for (let j = 0; j < 4; j++) { x.fillStyle = "rgba(0,0,0,.06)"; x.fillRect(0, j * h / 4, w, 1); } grainDe(x, w, h, 0.07, 41, 900); };
const herbe = (x, w, h) => { x.fillStyle = "#5A6C44"; x.fillRect(0, 0, w, h); const r = rng(43); for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? "#6E8050" : "#4A5A38"; x.fillRect(r() * w, r() * h, 1, 2 + r() * 3); } };
const sable = (x, w, h) => { x.fillStyle = "#B4A88A"; x.fillRect(0, 0, w, h); for (let j = 0; j < 10; j++) { x.strokeStyle = "rgba(90,80,60,.18)"; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= w; i += 4) { const y = j * h / 10 + 3 * Math.sin(i * 0.2 + j); if (i) x.lineTo(i, y); else x.moveTo(i, y); } x.stroke(); } grainDe(x, w, h, 0.08, 53, 900); };
const sableMouille = (x, w, h) => { sable(x, w, h); x.fillStyle = "rgba(60,62,58,.45)"; x.fillRect(0, 0, w, h); };
const pont = (x, w, h) => { x.fillStyle = "#6A6458"; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(i * w / 8, 0, 2, h); x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(i * w / 8, ((i * 37) % 64) / 64 * h, w / 8, 2); } grainDe(x, w, h, 0.07, 57, 500); };
const coqueTex = (x, w, h) => { x.fillStyle = "#6A7076"; x.fillRect(0, 0, w, h); x.fillStyle = "#3A3E42"; x.fillRect(0, 0, w, h * 0.32); x.fillStyle = "#24282A"; x.fillRect(0, h * 0.3, w, h * 0.03); for (let i = 0; i < 10; i++) { x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(i * w / 10, h * 0.33, 2, h * 0.67); } const r = rng(59); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(110,70,40,${0.08 + r() * 0.12})`; x.fillRect(r() * w, h * (0.45 + r() * 0.4), 2, 6 + r() * 20); } grainDe(x, w, h, 0.06, 61, 500); };
const brique = (x, w, h) => { x.fillStyle = "#6E5A4E"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(30,24,20,.5)"; for (let j = 0; j < 16; j++) { x.fillRect(0, j * h / 16, w, 1); for (let i = 0; i < 8; i++) x.fillRect(i * w / 8 + (j % 2) * w / 16, j * h / 16, 1, h / 16); } grainDe(x, w, h, 0.08, 63, 600); };
const paves = (x, w, h) => { x.fillStyle = "#6A6A64"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(20,20,18,.45)"; for (let j = 0; j < 8; j++) { x.fillRect(0, j * h / 8, w, 2); for (let i = 0; i < 6; i++) x.fillRect(i * w / 6 + (j % 2) * w / 12, j * h / 8, 2, h / 8); } grainDe(x, w, h, 0.09, 65, 700); };
const facade = c => (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.06, 67, 500); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const fx = w * (0.14 + i * 0.3), fy = h * (0.2 + j * 0.42); x.fillStyle = "#24282C"; x.fillRect(fx, fy, w * 0.14, h * 0.24); x.fillStyle = "#EDE9DE"; x.fillRect(fx - 2, fy - 2, w * 0.14 + 4, 3); x.fillRect(fx + w * 0.07 - 1, fy, 2, h * 0.24); x.fillStyle = "#4A5A52"; x.fillRect(fx - 6, fy, 5, h * 0.24); x.fillRect(fx + w * 0.14 + 1, fy, 5, h * 0.24); } };
const bouee = (x, w, h) => { x.fillStyle = "#E8E4DA"; x.fillRect(0, 0, w, h); x.fillStyle = "#A8402E"; for (let i = 0; i < 4; i++) x.fillRect(i * w / 4, 0, w / 8, h); };

// ---------------------------------------------------------------- the sky: a dome with its gradient, clouds, stars and moon
function toileCiel({ haut, milieu, horizon, bas, nuages = 0, nuageCouleur = "255,255,255", etoiles = 0, lune = null, lueur = null, graine = 1 }) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const x = c.getContext("2d"), r = rng(graine);
  const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, haut); g.addColorStop(0.36, milieu); g.addColorStop(0.5, horizon); g.addColorStop(0.52, bas); g.addColorStop(1, bas);
  x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
  if (lueur) { const l = x.createRadialGradient(1024, 512, 0, 1024, 512, 700); l.addColorStop(0, lueur); l.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = l; x.fillRect(0, 200, 2048, 330); }
  for (let i = 0; i < etoiles; i++) { x.fillStyle = `rgba(230,235,255,${0.3 + r() * 0.6})`; x.fillRect(r() * 2048, r() * 430, 1 + r() * 1.6, 1 + r() * 1.6); }
  if (lune) { const [u, v] = lune; const l = x.createRadialGradient(u, v, 0, u, v, 120); l.addColorStop(0, "rgba(220,228,240,.5)"); l.addColorStop(1, "rgba(220,228,240,0)"); x.fillStyle = l; x.fillRect(u - 130, v - 130, 260, 260); x.fillStyle = "#E6EAF0"; x.beginPath(); x.arc(u, v, 22, 0, TAU); x.fill(); }
  for (let i = 0; i < nuages; i++) {   // soft banks of cloud, thicker near the horizon
    const cx = r() * 2048, cy = 180 + Math.pow(r(), 0.6) * 300, w = 160 + r() * 380, h = 26 + r() * 50, a = 0.08 + r() * 0.22;
    for (let k = 0; k < 6; k++) { const px = cx + (r() - 0.5) * w, py = cy + (r() - 0.5) * h, rr = h * (0.8 + r()); const l = x.createRadialGradient(px, py, 0, px, py, rr * 2.2); l.addColorStop(0, `rgba(${nuageCouleur},${a})`); l.addColorStop(1, `rgba(${nuageCouleur},0)`); x.fillStyle = l; x.fillRect(px - rr * 2.4, py - rr * 2.4, rr * 4.8, rr * 4.8); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const CIELS = {
  port: toileCiel({ haut: "#6E8094", milieu: "#A6B2BA", horizon: "#CDD2D0", bas: "#8A949A", nuages: 70, nuageCouleur: "235,236,232", graine: 3 }),
  camp: toileCiel({ haut: "#7C8C9C", milieu: "#B6BEC0", horizon: "#DADAD0", bas: "#9AA096", nuages: 50, nuageCouleur: "240,238,230", lueur: "rgba(255,236,200,.35)", graine: 5 }),
  nuit: toileCiel({ haut: "#04070E", milieu: "#0C1420", horizon: "#1C2836", bas: "#0A1018", nuages: 30, nuageCouleur: "60,72,90", etoiles: 900, lune: [1180, 300], graine: 7 }),
  aube: toileCiel({ haut: "#3E4A5C", milieu: "#8A8C96", horizon: "#D8B898", bas: "#6E7478", nuages: 60, nuageCouleur: "200,170,150", lueur: "rgba(255,200,150,.55)", graine: 9 }),
  plage: toileCiel({ haut: "#6A7A8C", milieu: "#A2ACB4", horizon: "#D6D4CA", bas: "#8E989E", nuages: 60, nuageCouleur: "236,236,230", lueur: "rgba(255,230,200,.3)", graine: 11 }),
};
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.MeshBasicMaterial({ map: CIELS.port, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.renderOrder = -10; st.scene.add(dome);

// ---------------------------------------------------------------- the camp in England: the field, the rows of tents, a truck, the trees
const camp = new THREE.Group(); st.plateau.add(camp);
{
  plan(camp, lam({ map: peint(64, 64, herbe, 60, 60) }), 400, 400, 0, 0, 0, 0, -Math.PI / 2);
  const tc = lam({ map: peint(64, 64, toile, 2, 2) }), tri = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(0, 3.0)]);
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 8, bevelEnabled: false });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(tg, tc); m.position.set(-24 + i * 8, 0, -12 - r * 12); camp.add(m); boite(camp, lam({ color: "#4A4636" }), 1.4, 2.0, 0.05, -24 + i * 8, 1.0, -12 - r * 12 + 8.02); }
  for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 12), tc); c.position.set(-30 + i * 7.5, 1.7, 12); camp.add(c); }
  const arbre = (x, z, s) => { cylindre(camp, lam({ color: "#3A3026" }), 0.25 * s, 0.35 * s, 4 * s, x, 2 * s, z, 7); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry((2.4 - k * 0.3) * s, 9, 7), lam({ color: ["#3E5032", "#46583A", "#38482E", "#4E6040"][k] })); b.position.set(x + (k - 1.5) * 0.9 * s, (4.2 + k * 0.9) * s, z + Math.sin(k) * s); camp.add(b); } };
  const r = rng(77); for (let i = 0; i < 26; i++) arbre(-70 + i * 5.6 + r() * 2, -70 - r() * 12, 1.2 + r() * 0.6);
  for (let i = 0; i < 8; i++) arbre(-50 + r() * 4, 30 - i * 12, 1.1 + r() * 0.5);
  // a canvas-covered truck parked along the track
  const camion = new THREE.Group(); camion.position.set(9, 0, 2); camion.rotation.y = -0.4; camp.add(camion);
  { const v = lam({ color: "#4E5038" }); boite(camion, v, 2.3, 0.4, 6.2, 0, 0.9, 0); boite(camion, v, 2.2, 1.5, 1.8, 0, 1.8, -2.1); boite(camion, lam({ color: "#1A1E20", emissive: "#6A7680", emissiveIntensity: 0.3 }), 1.9, 0.6, 0.02, 0, 2.2, -3.01); boite(camion, lam({ color: "#5E5C44" }), 2.3, 1.9, 4.2, 0, 2.05, 1.0); for (const s of [-1, 1]) for (const z of [-2.0, 1.0, 2.4]) { const w = cylindre(camion, lam({ color: "#18181A" }), 0.48, 0.48, 0.35, s * 1.05, 0.48, z, 14); w.rotation.z = Math.PI / 2; } }
  plan(camp, lam({ map: peint(64, 64, (x, w, h) => { x.fillStyle = "#6A604C"; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.1, 79, 700); }, 1, 30) }), 4, 200, 6, 0.02, -20, 0, -Math.PI / 2);   // the dirt track
  for (let i = 0; i < 10; i++) boite(camp, lam({ map: peint(64, 64, bois) }), 0.9, 0.7, 0.6, 3 + (i % 3) * 1.0, 0.35 + Math.floor(i / 3) * 0.7, -3 - (i % 2) * 0.1);   // stacked crates
}

// ---------------------------------------------------------------- inside the tent
const tente = new THREE.Group(); st.plateau.add(tente);
const LIT = { x: -1.55, y: 0.45, z: 0 };
const ampouleTente = lam({ color: "#2A2620", emissive: "#FFE2B0", emissiveIntensity: 1 });
{
  const tri = new THREE.Shape([new THREE.Vector2(-2.8, 0), new THREE.Vector2(2.8, 0), new THREE.Vector2(0, 3.2)]);
  const g = new THREE.ExtrudeGeometry(tri, { depth: 11, bevelEnabled: false });
  const m = new THREE.Mesh(g, lam({ map: peint(64, 64, toile, 4, 3), side: THREE.BackSide })); m.position.set(0, 0, -6); tente.add(m);
  plan(tente, lam({ map: peint(64, 64, herbe, 4, 8) }), 5.6, 11, 0, 0.01, -0.5, 0, -Math.PI / 2);
  const bois2 = lam({ map: peint(64, 64, bois) }), drap = lam({ color: "#6E6A54" }), sacMat = lam({ color: "#5E5236" });
  for (const s of [-1, 1]) for (let z = -4; z <= 3.2; z += 1.8) {
    boite(tente, bois2, 0.75, 0.06, 1.9, s * 1.55, 0.42, z); boite(tente, drap, 0.72, 0.08, 1.3, s * 1.55, 0.49, z + 0.25); boite(tente, lam({ color: "#D6D2C4" }), 0.45, 0.08, 0.3, s * 1.55, 0.52, z - 0.75);
    for (const dx of [-0.33, 0.33]) for (const dz of [-0.9, 0.9]) boite(tente, bois2, 0.04, 0.42, 0.04, s * 1.55 + dx, 0.21, z + dz);
    boite(tente, sacMat, 0.4, 0.32, 0.26, s * 2.2, 0.16, z + 0.5);                                  // kit bag by the bed
    for (const dx of [-0.08, 0.08]) boite(tente, lam({ color: "#241C14" }), 0.1, 0.12, 0.28, s * 1.1 + dx, 0.06, z - 0.6);   // boots
  }
  boite(tente, bois2, 0.08, 3.1, 0.08, 0, 1.55, -5.9); boite(tente, bois2, 0.08, 3.1, 0.08, 0, 1.55, 4.9); boite(tente, bois2, 0.06, 0.06, 11, 0, 3.05, -0.5);
  // a folding table with a map and mugs at the back; a line with shirts drying; a hanging bulb
  boite(tente, bois2, 1.2, 0.05, 0.7, 0, 0.74, -4.9); for (const dx of [-0.55, 0.55]) boite(tente, bois2, 0.04, 0.72, 0.6, dx, 0.36, -4.9);
  boite(tente, lam({ color: "#C8C0A4" }), 0.8, 0.005, 0.5, 0, 0.775, -4.9);
  for (const dx of [0.42, -0.4]) cylindre(tente, lam({ color: "#8A8E86" }), 0.04, 0.035, 0.09, dx, 0.82, -4.75, 10);
  cylindre(tente, lam({ color: "#2A2826" }), 0.006, 0.006, 1.2, 0, 2.45, -1.5, 4); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), ampouleTente); b.position.set(0, 1.82, -1.5); tente.add(b);
  const fil = cylindre(tente, lam({ color: "#2A2826" }), 0.006, 0.006, 4.4, 1.2, 2.0, -2.6, 4); fil.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) boite(tente, lam({ color: ["#6A604A", "#7A7458", "#5E5844"][i] }), 0.02, 0.55, 0.45, 1.2, 1.7, -3.8 + i * 0.9);
  plan(tente, lam({ color: "#0A0C0E", emissive: "#E2E4D8", emissiveIntensity: 0.95 }), 1.6, 2.2, 0, 1.1, 4.97, Math.PI);
}
// Jean's kit laid out on the next bed: the rucksack, folded clothes, a mess tin, a towel
const paquetage = new THREE.Group(); tente.add(paquetage);
{
  boite(paquetage, lam({ color: "#5E5236" }), 0.42, 0.34, 0.3, -1.55, 0.7, 1.75); boite(paquetage, lam({ color: "#4E442C" }), 0.44, 0.1, 0.32, -1.55, 0.9, 1.78);
  for (const dx of [-0.12, 0.12]) boite(paquetage, lam({ color: "#3A3222" }), 0.05, 0.36, 0.02, -1.55 + dx, 0.72, 1.92);
  for (let k = 0; k < 3; k++) boite(paquetage, lam({ color: ["#6A604A", "#7A7458", "#5E5844"][k] }), 0.34, 0.05, 0.26, -1.42, 0.56 + k * 0.05, 1.12);
  const g = cylindre(paquetage, lam({ color: "#9A9C94" }), 0.09, 0.09, 0.06, -1.78, 0.56, 1.2, 14); g.scale.z = 0.7;
  boite(paquetage, lam({ color: "#D6D2C4" }), 0.2, 0.03, 0.5, -1.82, 0.55, 1.6);
}
const jourTente = new THREE.PointLight("#E8E6D8", 4, 0, 1.4); jourTente.position.set(0, 1.6, 3.8); tente.add(jourTente);
const lampeTente = new THREE.PointLight("#FFD8A8", 2.5, 0, 1.5); lampeTente.position.set(0, 1.75, -1.5); tente.add(lampeTente);

// ---------------------------------------------------------------- the sea: waves in relief, foam on the crests, the light on them
const mer = new THREE.Group(); st.plateau.add(mer);
const VAGUES = (() => {
  const geo = new THREE.PlaneGeometry(900, 900, 150, 150); geo.rotateX(-Math.PI / 2);
  const n = geo.attributes.position.count, base = geo.attributes.position.array.slice(), col = new Float32Array(n * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 70, specular: new THREE.Color("#8A98A4") });
  const m = new THREE.Mesh(geo, mat); mer.add(m);
  const loin = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshPhongMaterial({ color: "#3A4850", shininess: 40, specular: new THREE.Color("#55606A") })); loin.rotation.x = -Math.PI / 2; loin.position.y = -0.25; mer.add(loin);
  const eau = new THREE.Color(), ecume = new THREE.Color("#D8DEE0"), c = new THREE.Color();
  let dernier = null;
  return {
    mat, loin,
    animer(t, amp, couleur) {
      const cle = `${t.toFixed(3)}|${amp}|${couleur}`; if (cle === dernier) return; dernier = cle;
      eau.set(couleur); loin.material.color.set(couleur);
      const p = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const x = base[i * 3], z = base[i * 3 + 2], d = Math.min(1, Math.hypot(x, z) / 420);
        const h = amp * (1 - d * 0.6) * (0.55 * Math.sin(0.09 * x + 0.05 * z + 1.1 * t) + 0.3 * Math.sin(0.13 * z - 0.04 * x + 1.6 * t + 1.3) + 0.18 * Math.sin(0.31 * (x + z) + 2.4 * t) + 0.1 * Math.sin(0.53 * x - 0.47 * z + 3.1 * t));
        p[i * 3 + 1] = h;
        const f = clamp((h / Math.max(0.01, amp) - 0.55) / 0.35);
        c.copy(eau).lerp(ecume, f * 0.75).multiplyScalar(0.92 + 0.16 * (h / Math.max(0.01, amp)));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    },
  };
})();
// the wake and the foam at the bow (white streaks moving along the hull)
const sillage = (() => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 512; const x = c.getContext("2d"), r = rng(81);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(235,240,240,${0.1 + r() * 0.35})`; const u = r(); x.fillRect(64 + (r() - 0.5) * 120 * Math.min(1, 0.25 + u), u * 512, 3 + r() * 10, 2 + r() * 4); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 70), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.55, 58); mer.add(m);
  return { m, t };
})();

// ---------------------------------------------------------------- the landing ship: shaped hull, planked deck, deckhouse and bridge, rails, gear
function navire(g, o = {}) {
  const n = new THREE.Group(); g.add(n);
  const profil = new THREE.Shape([[-3, -23], [3, -23], [3, 13], [2.2, 19], [0, 24.5], [-2.2, 19], [-3, 13]].map(([x, z]) => new THREE.Vector2(x, z)));
  const hg = new THREE.ExtrudeGeometry(profil, { depth: 3.4, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -1.0, 0);
  const tc = peint(128, 128, coqueTex, 0.08, 1 / 3.4), td = peint(64, 64, pont, 1.2, 9);
  const coque = new THREE.Mesh(hg, [lam({ map: td }), lam({ map: tc })]); n.add(coque);   // the top cap is the deck (y = 2.4), the sides the hull
  const gris = lam({ color: "#6E747A" }), fonce = lam({ color: "#3A4046" }), clair = lam({ color: "#8A9096" });
  // deckhouse, bridge with windows, mast
  boite(n, gris, 4.2, 2.6, 7, 0, 3.7, 7); boite(n, clair, 4.4, 0.12, 7.2, 0, 5.05, 7);
  boite(n, gris, 3.0, 1.6, 3.2, 0, 5.9, 8); boite(n, clair, 3.2, 0.1, 3.4, 0, 6.75, 8);
  for (let i = 0; i < 5; i++) boite(n, lam({ color: "#101418", emissive: "#5A6670", emissiveIntensity: 0.25 }), 0.42, 0.38, 0.02, -1.0 + i * 0.5, 6.1, 6.39);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), lam({ color: "#14181C", emissive: "#4A5660", emissiveIntensity: 0.3 })); h.position.set(s * 2.11, 3.9, 4.5 + i * 1.6); h.rotation.y = s * Math.PI / 2; n.add(h); }
  cylindre(n, fonce, 0.09, 0.11, 6, 0, 9.5, 8.6, 8); boite(n, fonce, 2.4, 0.08, 0.08, 0, 11.2, 8.6);
  // rails along both sides, bollards, rope coils, ventilators, life rings
  for (const s of [-1, 1]) {
    for (const y of [3.0, 3.5]) boite(n, fonce, 0.04, 0.04, 36, s * 2.92, y, 1.5);
    for (let z = -17; z <= 18; z += 2) boite(n, fonce, 0.05, 1.1, 0.05, s * 2.92, 2.95, z);
    for (const z of [-20, -6, 16]) for (const dz of [0, 0.5]) cylindre(n, fonce, 0.11, 0.13, 0.38, s * 2.5, 2.6, z + dz, 10);
    for (const z of [-3, 12]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 16), lam({ color: "#7A6A4E" })); c.rotation.x = Math.PI / 2; c.position.set(s * 2.1, 2.47, z); n.add(c); }
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 8, 20), lam({ map: peint(64, 16, bouee, 1, 1) })); b.position.set(s * 2.13, 3.9, 9.8); b.rotation.y = Math.PI / 2; n.add(b);
    const v = cylindre(n, clair, 0.16, 0.16, 1.0, s * 1.4, 2.9, 1.5, 10); const tv = cylindre(n, clair, 0.2, 0.16, 0.35, s * 1.4, 3.5, 1.65, 10); tv.rotation.x = 0.9;
  }
  boite(n, fonce, 1.6, 0.6, 1.0, 0, 2.7, 20.5);                                                      // the anchor winch at the stern
  const passerelles = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 2.4, 2.47, -21.5); n.add(p); boite(p, lam({ color: "#8A7E68" }), 0.8, 0.06, 9, 0, 0, -4.5); for (let k = 0; k < 9; k++) boite(p, lam({ color: "#5A4E40" }), 0.8, 0.03, 0.05, 0, 0.04, -0.5 - k); for (const dx of [-0.38, 0.38]) { boite(p, fonce, 0.03, 0.03, 9, dx, 0.6, -4.5); for (let k = 0; k < 4; k++) boite(p, fonce, 0.03, 0.6, 0.03, dx, 0.3, -1 - k * 2.3); } return p; });
  return { n, passerelles };
}
const LCI = navire(mer);
// the fleet: other landing ships (lower detail), bigger grey ships, barrage balloons on cables
const FLOTTE = new THREE.Group(); mer.add(FLOTTE);
{
  const r = rng(61), gris = [lam({ color: "#5E646A" }), lam({ color: "#52585E" }), lam({ color: "#686E72" })], ballonM = lam({ color: "#A4A8AA" });
  for (let i = 0; i < 80; i++) {
    const a = r() * TAU, d = 70 + Math.pow(r(), 0.7) * 700, x = Math.cos(a) * d, z = Math.sin(a) * d, gros = r() > 0.8, L = gros ? 90 + r() * 60 : 40 + r() * 10, m = gris[i % 3];
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = -0.2 + r() * 0.4; FLOTTE.add(b);
    boite(b, m, L * 0.13, 4, L, 0, 0.8, 0); const proue = new THREE.Mesh(new THREE.ConeGeometry(L * 0.065, L * 0.16, 4), m); proue.rotation.x = -Math.PI / 2; proue.rotation.y = Math.PI / 4; proue.scale.set(1, 1, 0.6); proue.position.set(0, 1.2, -L * 0.57); b.add(proue);
    boite(b, m, L * 0.09, gros ? 8 : 4, L * 0.16, 0, gros ? 6 : 4, L * 0.1);
    if (gros) { cylindre(b, m, 1.6, 1.8, 6, 0, 11, -L * 0.05, 10); cylindre(b, m, 0.3, 0.3, 16, 0, 16, L * 0.15, 6); cylindre(b, m, 0.3, 0.3, 12, 0, 14, -L * 0.25, 6); }
    else cylindre(b, m, 0.15, 0.15, 6, 0, 8, L * 0.12, 6);
    if (r() > 0.4) { const h = 32 + r() * 26; const bal = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), ballonM); bal.scale.set(1, 0.72, 2.1); bal.position.set(0, h, 4); b.add(bal); for (const s of [-1, 1]) { const ail = boite(b, ballonM, 0.1, 1.6, 1.6, s * 1.6, h, 8.5); } cylindre(b, lam({ color: "#26282A" }), 0.025, 0.025, h - 3, 0, (h - 3) / 2 + 3, 4, 4); }
  }
}
// the coast at dawn: three ridges, lighter as they go (aerial perspective), roofs and a steeple on the nearest
const cote = new THREE.Group(); mer.add(cote);
{
  const crete = (z, y, h, coul, graine) => { const r = rng(graine), pts = []; for (let x = -1600; x <= 1600; x += 40) pts.push(new THREE.Vector2(x, h * (0.55 + 0.45 * Math.sin(x * 0.004 + graine) * Math.sin(x * 0.0017 + graine * 2) + 0.15 * r()))); pts.push(new THREE.Vector2(1600, -10), new THREE.Vector2(-1600, -10)); const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), new THREE.MeshBasicMaterial({ color: coul, fog: false })); m.position.set(0, y, z); cote.add(m); };
  crete(-1300, 0, 70, "#8E8A8C", 3); crete(-1000, 0, 48, "#6E6E70", 5); crete(-720, 0, 26, "#4A4E50", 7);
  const r = rng(83); for (let i = 0; i < 34; i++) { const x = -360 + i * 22 + r() * 8; boite(cote, lam({ color: "#5A5C5C" }), 8 + r() * 6, 6 + r() * 5, 6, x, 5, -715); const t = new THREE.Mesh(new THREE.ConeGeometry(6, 4, 4), lam({ color: "#3E3A3A" })); t.rotation.y = Math.PI / 4; t.position.set(x, 12, -715); cote.add(t); }
  cylindre(cote, lam({ color: "#5A5C5C" }), 3, 3, 26, 40, 13, -716, 4); const fl = new THREE.Mesh(new THREE.ConeGeometry(3.4, 16, 4), lam({ color: "#3E3A3A" })); fl.position.set(40, 34, -716); fl.rotation.y = Math.PI / 4; cote.add(fl);
}
// the beach at 7:30: wet and dry sand, wooden stakes in the water, the sea wall, the dunes, the seaside villas
const plage = new THREE.Group(); mer.add(plage);
{
  plan(plage, lam({ map: peint(64, 64, sableMouille, 30, 3) }), 420, 22, 0, 0.12, -76, 0, -Math.PI / 2);
  plan(plage, lam({ map: peint(64, 64, sable, 30, 4) }), 420, 40, 0, 0.3, -107, 0, -Math.PI / 2);
  boite(plage, lam({ map: peint(64, 64, beton("#8E8E86"), 40, 1) }), 420, 3.2, 1.2, 0, 1.6, -127);
  const r = rng(71);
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + r() * 2; const p = cylindre(plage, lam({ color: "#3E3428" }), 0.12, 0.14, 2.4, x, 0.9, -68 - r() * 8, 6); p.rotation.x = -0.3; }
  for (let i = 0; i < 30; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(6 + r() * 6, 10, 6, 0, TAU, 0, Math.PI / 2), lam({ color: ["#8E8A6A", "#7E7C5E"][i % 2] })); d.scale.set(1.6, 0.35, 1); d.position.set(-150 + i * 10 + r() * 5, 3, -134 - r() * 4); plage.add(d); }
  const coul = ["#C8C0B0", "#B8B4A8", "#D0C8B8", "#BCB2A0"];
  for (let i = 0; i < 16; i++) {
    const x = -70 + i * 9.5 + r() * 2, w = 7 + r() * 2, h = 7 + r() * 3, c = coul[i % 4], v = new THREE.Group(); v.position.set(x, 3.2, -140); plage.add(v);
    const fm = lam({ map: peint(64, 64, facade(c), 1, 1) }), cote2 = lam({ color: c });
    const corps = new THREE.Mesh(new THREE.BoxGeometry(w, h, 7), [cote2, cote2, cote2, cote2, fm, cote2]); corps.position.y = h / 2; v.add(corps);
    const toit = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 3.4 + r(), 4), lam({ color: ["#4A403A", "#5A4A40", "#3E3A38"][i % 3] })); toit.rotation.y = Math.PI / 4; toit.scale.z = 0.8; toit.position.y = h + 1.7; v.add(toit);
    boite(v, lam({ color: "#6A5A50" }), 0.7, 2.2, 0.7, w * 0.25, h + 2.2, 1.2);
  }
}
// the quay of the harbour: cobbles, granite edge, bollards and ropes, sheds of brick, a crane, crates and barrels, lamps
const quai = new THREE.Group(); mer.add(quai);
{
  boite(quai, lam({ map: peint(64, 64, paves, 8, 60) }), 30, 3.0, 160, -18.5, 0.1, 0);
  boite(quai, lam({ map: peint(64, 64, beton("#7E7C74"), 1, 80) }), 1.0, 3.1, 160, -3.6, 0.1, 0);
  const fonce = lam({ color: "#26282A" }), r = rng(91);
  for (let z = -70; z < 70; z += 8) { cylindre(quai, fonce, 0.22, 0.28, 0.6, -4.3, 1.9, z, 10); const c = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 14), lam({ color: "#6A5A40" })); c.rotation.x = Math.PI / 2; c.position.set(-5.2, 1.66, z + 1.5); quai.add(c); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.position.set(-24, 1.6, -50 + i * 26); quai.add(h); const b = lam({ map: peint(64, 64, brique, 4, 2) }); boite(h, b, 12, 7, 20, 0, 3.5, 0); const t = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-6.4, 0), new THREE.Vector2(6.4, 0), new THREE.Vector2(0, 3.2)]), { depth: 20.4, bevelEnabled: false }), lam({ color: "#3E3E40" })); t.position.set(0, 7, -10.2); h.add(t); boite(h, lam({ color: "#1C1E20" }), 0.1, 4, 5, 6.05, 2.2, 0); }
  const grue = new THREE.Group(); grue.position.set(-8, 1.6, -26); quai.add(grue);
  { const m = lam({ color: "#4A4E50" }); for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) boite(grue, m, 0.3, 14, 0.3, x, 7, z); boite(grue, m, 3.6, 2.4, 3.6, 0, 15, 0); const fl = boite(grue, m, 0.5, 0.5, 22, 0, 16.5, 9); fl.rotation.x = -0.35; cylindre(grue, fonce, 0.03, 0.03, 12, 0, 13, 18, 4); }
  for (let i = 0; i < 22; i++) boite(quai, lam({ map: peint(64, 64, bois) }), 1.1, 0.9, 1.1, -10 - (i % 4) * 1.2, 2.05 + Math.floor(i / 8) * 0.9, 10 + Math.floor(i / 4) % 2 * 1.2 - (i % 8 >= 4 ? 0 : 0));
  for (let i = 0; i < 14; i++) cylindre(quai, lam({ color: ["#4A4E40", "#5A4E3A"][i % 2] }), 0.32, 0.32, 0.9, -9 - (i % 5) * 0.7, 2.05, -8 - Math.floor(i / 5) * 0.7, 12);
  for (let z = -60; z < 60; z += 15) { cylindre(quai, fonce, 0.06, 0.08, 4.5, -6.5, 3.85, z, 6); boite(quai, fonce, 0.5, 0.25, 0.25, -6.3, 6.1, z); }
  // the other landing ships moored behind ours
  for (let k = 1; k <= 2; k++) { const b = navire(quai); b.n.position.set(4 + k * 7.5, 0, -6 * k); b.n.scale.setScalar(1); }
}
const planche = boite(quai, lam({ color: "#5E5444" }), 4.2, 0.08, 0.9, -1.0, 2.0, -6); planche.rotation.z = 0.2;
// seagulls over the harbour (small V shapes flapping)
const MOUETTES = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(); const m = lam({ color: "#E6E6E0" }); for (const s of [-1, 1]) { const a = boite(g, m, 0.6, 0.03, 0.18, s * 0.3, 0, 0); a.name = s > 0 ? "d" : "g"; } quai.add(g); return g; });



// ================================================================ EPISODE 2: new skies, the Norman village, the bocage, the barn, Brittany
CIELS.soir = toileCiel({ haut: "#4A5A78", milieu: "#C49A84", horizon: "#F0C49A", bas: "#7A7068", nuages: 55, nuageCouleur: "240,190,160", lueur: "rgba(255,190,130,.6)", graine: 13 });
CIELS.village = toileCiel({ haut: "#5E7898", milieu: "#A8BAC8", horizon: "#E2E4DC", bas: "#A0A898", nuages: 45, nuageCouleur: "248,248,244", graine: 15 });
CIELS.pluie = toileCiel({ haut: "#5A6066", milieu: "#7E8488", horizon: "#A4A8A8", bas: "#7A7E7A", nuages: 90, nuageCouleur: "120,124,128", graine: 17 });
CIELS.bretagne = toileCiel({ haut: "#4E6E94", milieu: "#9CB4C8", horizon: "#EAD8C0", bas: "#8E9A9E", nuages: 40, nuageCouleur: "250,244,236", lueur: "rgba(255,214,170,.45)", graine: 19 });
const colombage = (fond, bois, graine) => (x, w, h) => {   // Norman half-timbering: cream plaster, dark oak posts and braces, two windows
  x.fillStyle = fond; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.06, graine, 500);
  x.fillStyle = bois; const e = w * 0.035;
  for (let i = 0; i <= 6; i++) x.fillRect(i * (w - e) / 6, 0, e, h);
  for (const y of [0, h * 0.48, h - e]) x.fillRect(0, y, w, e);
  x.strokeStyle = bois; x.lineWidth = e * 0.9; for (let i = 0; i < 6; i += 2) { x.beginPath(); x.moveTo(i * (w - e) / 6 + e, h * 0.48); x.lineTo((i + 1) * (w - e) / 6, h - e); x.stroke(); }
  for (const [fx, fy] of [[0.2, 0.14], [0.62, 0.14], [0.62, 0.58]]) { x.fillStyle = "#1E2226"; x.fillRect(w * fx, h * fy, w * 0.18, h * 0.24); x.fillStyle = "#E8E4D8"; x.fillRect(w * fx + w * 0.088, h * fy, w * 0.008, h * 0.24); x.fillRect(w * fx, h * fy + h * 0.115, w * 0.18, h * 0.01); x.fillStyle = "#5A6A58"; x.fillRect(w * fx - w * 0.05, h * fy, w * 0.045, h * 0.24); x.fillRect(w * fx + w * 0.185, h * fy, w * 0.045, h * 0.24); }
  x.fillStyle = "#3E3026"; x.fillRect(w * 0.2, h * 0.6, w * 0.16, h * 0.4 - e); x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(w * 0.21, h * 0.62, w * 0.14, h * 0.01);
};
const ardoise = (x, w, h) => { x.fillStyle = "#3E4248"; x.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) { x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, j * h / 12, w, 1); for (let i = 0; i < 10; i++) x.fillRect(i * w / 10 + (j % 2) * w / 20, j * h / 12, 1, h / 12); } grainDe(x, w, h, 0.07, 23, 500); };
const chaume = (x, w, h) => { x.fillStyle = "#7A6A4A"; x.fillRect(0, 0, w, h); const r = rng(29); for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? "#8E7C56" : "#5E5038"; x.fillRect(r() * w, r() * h, 1, 4 + r() * 6); } };
const granit = (x, w, h) => { x.fillStyle = "#8A8884"; x.fillRect(0, 0, w, h); const r = rng(31); for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const bx = i * w / 6 + (j % 2) * w / 12, by = j * h / 9; x.fillStyle = `rgb(${120 + r() * 40},${118 + r() * 38},${112 + r() * 36})`; x.fillRect(bx + 1, by + 1, w / 6 - 2, h / 9 - 2); } x.fillStyle = "rgba(0,0,0,.25)"; for (let j = 0; j < 9; j++) x.fillRect(0, j * h / 9, w, 1); grainDe(x, w, h, 0.08, 37, 800); };
const maisonGranit = (x, w, h) => { granit(x, w, h); for (const [fx, fy] of [[0.15, 0.15], [0.65, 0.15], [0.65, 0.58]]) { x.fillStyle = "#1E2226"; x.fillRect(w * fx, h * fy, w * 0.2, h * 0.26); x.fillStyle = "#E8E6DE"; x.fillRect(w * fx + w * 0.097, h * fy, w * 0.008, h * 0.26); x.fillStyle = "#4E6E8E"; x.fillRect(w * fx - w * 0.06, h * fy, w * 0.055, h * 0.26); x.fillRect(w * fx + w * 0.205, h * fy, w * 0.055, h * 0.26); } x.fillStyle = "#3E5A7A"; x.fillRect(w * 0.18, h * 0.6, w * 0.16, h * 0.4); };
const paille = (x, w, h) => { x.fillStyle = "#B8A064"; x.fillRect(0, 0, w, h); const r = rng(41); for (let i = 0; i < 1200; i++) { x.fillStyle = r() > 0.5 ? "#CDB678" : "#8E7A44"; x.fillRect(r() * w, r() * h, 6 + r() * 10, 1); } x.strokeStyle = "rgba(60,40,20,.5)"; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2); };
const planchesGrange = (x, w, h) => { x.fillStyle = "#5A4836"; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(0,0,0,${0.15 + 0.15 * ((i * 3) % 4) / 4})`; x.fillRect(i * w / 8, 0, 2, h); } grainDe(x, w, h, 0.09, 43, 700); };
const vache = (x, w, h) => { x.fillStyle = "#E6E2D8"; x.fillRect(0, 0, w, h); const r = rng(47); x.fillStyle = "#4A3A2E"; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(r() * w, r() * h, 8 + r() * 14, 6 + r() * 10, r() * 3, 0, TAU); x.fill(); } };
function prisme(g, m, larg, haut, long, x, y, z, ry = 0) { const s = new THREE.Shape([new THREE.Vector2(-larg / 2, 0), new THREE.Vector2(larg / 2, 0), new THREE.Vector2(0, haut)]); const p = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: long, bevelEnabled: false }), m); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; }
function pommier(g, x, z, s = 1, pommes = true) {
  const t = cylindre(g, lam({ color: "#4A3C2E" }), 0.14 * s, 0.2 * s, 1.8 * s, x, 0.9 * s, z, 7); t.rotation.z = 0.08;
  const r = rng(Math.round(x * 13 + z * 7));
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry((0.9 + r() * 0.5) * s, 9, 7), lam({ color: ["#4E6A3A", "#5A7642", "#46603A"][k % 3] })); b.position.set(x + (r() - 0.5) * 1.6 * s, (2.2 + r() * 0.9) * s, z + (r() - 0.5) * 1.6 * s); g.add(b); }
  if (pommes) for (let k = 0; k < 10; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 6, 5), lam({ color: "#9A3A2A" })); p.position.set(x + (r() - 0.5) * 2.2 * s, (1.8 + r() * 1.2) * s, z + (r() - 0.5) * 2.2 * s); g.add(p); }
}

// ---------------------------------------------------------------- the Norman village: half-timbered houses, a church, the bakery, cobbles
const village = new THREE.Group(); st.plateau.add(village);
const FENETRES_BOUL = lam({ color: "#2A2218", emissive: "#E8C890", emissiveIntensity: 0.7 });
{
  plan(village, lam({ map: peint(64, 64, paves, 3, 40) }), 7, 140, 0, 0.02, -40, 0, -Math.PI / 2);
  plan(village, lam({ map: peint(64, 64, herbe, 40, 40) }), 300, 300, 0, 0, -40, 0, -Math.PI / 2);
  for (const s of [-1, 1]) plan(village, lam({ map: peint(64, 64, beton("#8A8678"), 1, 40) }), 1.4, 140, s * 4.2, 0.04, -40, 0, -Math.PI / 2);
  const fonds = ["#E2D8C2", "#D8CCB0", "#E8DCC8", "#D2C6AC"], boisC = ["#3A2C20", "#4A3626", "#2E241C"];
  let k = 0;
  for (const s of [-1, 1]) for (let z = 14; z > -64; z -= 9.5) {
    if (s < 0 && Math.abs(z - (-9)) < 1) { k++; continue; }   // the bakery stands here (built below)
    const h = 5.2 + (k % 3) * 0.5, m = lam({ map: peint(256, 256, colombage(fonds[k % 4], boisC[k % 3], 50 + k)) }), plain = lam({ color: fonds[k % 4] });
    const maison = new THREE.Mesh(new THREE.BoxGeometry(6, h, 8.4), s < 0 ? [m, plain, plain, plain, plain, plain] : [plain, m, plain, plain, plain, plain]);
    maison.position.set(s * 7.5, h / 2, z); village.add(maison);
    const toit = prisme(village, lam({ map: peint(64, 64, k % 2 ? chaume : ardoise, 3, 3) }), 7.0, 4.2, 9.0, s * 7.5, h, z - 4.5); toit.rotation.y = 0; toit.rotation.z = 0;
    boite(village, lam({ map: peint(64, 64, brique) }), 0.8, 2.4, 0.8, s * 8.6, h + 3.2, z + 2.6);
    boite(village, lam({ color: "#4A3A2C" }), 0.25, 0.35, 2.0, s * 4.45, 2.0, z - 0.6); for (let f = 0; f < 6; f++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), lam({ color: ["#B84A3A", "#D8C060", "#C86A8A"][f % 3] })); fl.position.set(s * 4.4, 2.25, z - 1.4 + f * 0.3); village.add(fl); }
    k++;
  }
  // the bakery: a stone shop front, a big lit window with loaves, a painted sign
  const boul = new THREE.Group(); boul.position.set(-7.5, 0, -9); village.add(boul);
  { const pierre = lam({ map: peint(64, 64, granit, 2, 2) }); boite(boul, pierre, 6, 6, 8.4, 0, 3, 0); prisme(boul, lam({ map: peint(64, 64, ardoise, 3, 3) }), 7, 4, 9, 0, 6, -4.5);
    plan(boul, FENETRES_BOUL, 3.2, 1.6, 3.02, 1.5, -1.2, Math.PI / 2); boite(boul, lam({ color: "#3A4A3A" }), 0.12, 1.8, 3.4, 3.04, 1.5, -1.2);
    for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), lam({ color: "#C8944E" })); p.rotation.z = Math.PI / 2; p.rotation.y = 0.2 * i; p.position.set(2.9, 0.95 + (i % 2) * 0.12, -2.4 + i * 0.4); boul.add(p); }
    const enseigne = texturePS2(256, 48, (x, w, h) => { x.fillStyle = "#2E3E36"; x.fillRect(0, 0, w, h); x.fillStyle = "#E8DCC0"; x.font = "bold 30px serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("BOULANGERIE", w / 2, h / 2 + 2); });
    plan(boul, lam({ map: enseigne }), 3.6, 0.7, 3.03, 2.75, -1.2, Math.PI / 2); plan(boul, lam({ color: "#3E3026" }), 1.0, 2.1, 3.02, 1.05, 1.6, Math.PI / 2); }
  // the church at the end of the street
  const eglise = new THREE.Group(); eglise.position.set(0, 0, -78); village.add(eglise);
  { const pierre = lam({ map: peint(64, 64, granit, 4, 3) }); boite(eglise, pierre, 10, 9, 18, 0, 4.5, -6); prisme(eglise, lam({ map: peint(64, 64, ardoise, 4, 4) }), 11, 5, 19, 0, 9, -15.5); boite(eglise, pierre, 4.4, 16, 4.4, 0, 8, 3); const fl = new THREE.Mesh(new THREE.ConeGeometry(3.3, 9, 8), lam({ map: peint(64, 64, ardoise, 2, 2) })); fl.position.set(0, 20.5, 3); eglise.add(fl); plan(eglise, lam({ color: "#2A2420" }), 1.8, 3.2, 0, 1.6, 5.22); }
  // a well, low walls, apple trees between the houses
  cylindre(village, lam({ map: peint(64, 64, granit, 2, 1) }), 0.8, 0.8, 0.9, 2.2, 0.45, -30, 14); for (const s of [-1, 1]) boite(village, lam({ color: "#3A3026" }), 0.1, 1.6, 0.1, 2.2 + s * 0.7, 1.2, -30); boite(village, lam({ color: "#3A3026" }), 1.6, 0.1, 0.1, 2.2, 2.0, -30);
  for (let i = 0; i < 8; i++) pommier(village, (i % 2 ? 1 : -1) * (13 + (i % 3)), 10 - i * 10, 1.1, false);
  for (const s of [-1, 1]) boite(village, lam({ map: peint(64, 64, granit, 20, 1) }), 0.5, 0.9, 80, s * 11.5, 0.45, -30);
}

// ---------------------------------------------------------------- the bocage: a field closed by hedges on banks, an orchard, foxholes, cows
const bocage = new THREE.Group(); st.plateau.add(bocage);
const VACHES = [];
{
  plan(bocage, lam({ map: peint(64, 64, herbe, 50, 50) }), 300, 300, 0, 0, -20, 0, -Math.PI / 2);
  const haie = (x0, z0, x1, z1, graine) => {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), r = rng(graine);
    const talus = boite(bocage, lam({ map: peint(64, 64, (x, w, h) => { x.fillStyle = "#5A4A36"; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.12, graine, 600); }, L / 3, 1) }), 2.2, 1.2, L, (x0 + x1) / 2, 0.6, (z0 + z1) / 2); talus.rotation.y = a;
    for (let d = 0; d < L; d += 1.4) { const px = x0 + Math.sin(a) * d, pz = z0 + Math.cos(a) * d; const b = new THREE.Mesh(new THREE.SphereGeometry(1.0 + r() * 0.7, 8, 6), lam({ color: ["#3E5230", "#4A6038", "#36482A", "#526A3E"][Math.floor(r() * 4)] })); b.position.set(px + (r() - 0.5), 1.8 + r() * 0.8, pz + (r() - 0.5)); bocage.add(b); if (r() > 0.86) { cylindre(bocage, lam({ color: "#3A3026" }), 0.25, 0.35, 6, px, 4, pz, 7); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1.8 + r(), 9, 7), lam({ color: "#3E5432" })); c.position.set(px + (r() - 0.5) * 2, 7 + r() * 1.5, pz + (r() - 0.5) * 2); bocage.add(c); } } }
  };
  haie(-14, 12, -14, -40, 3); haie(14, 12, 14, -40, 5); haie(-14, -40, 14, -40, 7); haie(-40, 12, -14, 12, 9); haie(14, 12, 40, 12, 11);
  for (let i = 0; i < 12; i++) pommier(bocage, -9 + (i % 4) * 6, -8 - Math.floor(i / 4) * 9, 1.0, true);
  // foxholes dug along the hedge: dark pits ringed with sandbags, a tarp over one
  const sacMat = lam({ color: "#7A6E52" });
  for (const [x, z] of [[-11.2, 4], [-11.2, -4], [-11.2, -14], [11.2, 0]]) {
    const trou = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), lam({ color: "#241C14" })); trou.rotation.x = -Math.PI / 2; trou.position.set(x, 0.03, z); bocage.add(trou);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; const s = boite(bocage, sacMat, 0.5, 0.22, 0.32, x + Math.cos(a) * 1.05, 0.12, z + Math.sin(a) * 1.05); s.rotation.y = -a; }
  }
  
  // a fence and cows grazing in the next field
  for (let i = 0; i < 14; i++) cylindre(bocage, lam({ color: "#4A3C2E" }), 0.06, 0.07, 1.2, 16 + i * 1.6, 0.6, -6, 6);
  for (const y of [0.7, 1.05]) { const f = boite(bocage, lam({ color: "#4A3C2E" }), 21, 0.05, 0.05, 26.4, y, -6); }
  for (let i = 0; i < 3; i++) {
    const v = new THREE.Group(); v.position.set(20 + i * 5, 0, -12 - i * 3); v.rotation.y = 0.6 + i; bocage.add(v); VACHES.push(v);
    const m = lam({ map: peint(64, 64, vache) }); boite(v, m, 0.9, 0.9, 2.0, 0, 1.15, 0);
    const tete = new THREE.Group(); tete.position.set(0, 1.25, -1.05); v.add(tete); boite(tete, m, 0.5, 0.5, 0.7, 0, -0.1, -0.3); boite(tete, lam({ color: "#D8B8A8" }), 0.4, 0.3, 0.2, 0, -0.25, -0.7); for (const s of [-1, 1]) boite(tete, lam({ color: "#E8E4DA" }), 0.06, 0.06, 0.25, s * 0.25, 0.15, -0.15);
    for (const [dx, dz] of [[-0.3, -0.75], [0.3, -0.75], [-0.3, 0.75], [0.3, 0.75]]) cylindre(v, lam({ color: "#E2DED4" }), 0.08, 0.07, 0.8, dx, 0.4, dz, 6);
    v.userData.tete = tete;
  }
}

// ---------------------------------------------------------------- the barn at night: planks, trusses, hay, the radio, moonlight at the door
const grange = new THREE.Group(); st.plateau.add(grange);
const CADRAN = lam({ color: "#1A1408", emissive: "#FFC870", emissiveIntensity: 1.2 });
{
  piece(grange, -5, 5, -8, 8, 5.5, planchesGrange, (x, w, h) => { x.fillStyle = "#4A3E30"; x.fillRect(0, 0, w, h); const r = rng(51); for (let i = 0; i < 500; i++) { x.fillStyle = r() > 0.5 ? "#8E7A48" : "#3A3024"; x.fillRect(r() * w, r() * h, 4 + r() * 8, 1); } }, "#2A2218");
  const poutre = lam({ color: "#3A2C20" });
  for (let z = -6; z <= 6; z += 3) { boite(grange, poutre, 10, 0.3, 0.3, 0, 4.6, z); const a = boite(grange, poutre, 0.25, 3.2, 0.25, -2.5, 4.3, z); a.rotation.z = -1.0; const b = boite(grange, poutre, 0.25, 3.2, 0.25, 2.5, 4.3, z); b.rotation.z = 1.0; }
  const foin = lam({ map: peint(64, 64, paille) });
  for (let i = 0; i < 16; i++) boite(grange, foin, 1.3, 0.6, 0.8, -3.9 + (i % 2) * 1.32, 0.3 + Math.floor(i / 6) * 0.6, -6 + (i % 6) * 0.82);
  for (let i = 0; i < 8; i++) boite(grange, foin, 1.3, 0.6, 0.8, 3.6, 0.3 + (i % 2) * 0.6, -5 + Math.floor(i / 2) * 0.82);
  for (let i = 0; i < 4; i++) boite(grange, foin, 1.3, 0.5, 0.8, -0.8 + (i % 2) * 1.5, 0.25, -1.0 + Math.floor(i / 2) * 2.2);
  const roue = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 20), poutre); roue.position.set(4.9, 0.75, 3); roue.rotation.y = Math.PI / 2; grange.add(roue);
  // the radio on a crate: wooden cabinet, cloth grille, glowing dial, two knobs
  const radio = new THREE.Group(); radio.position.set(0.5, 0.6, -2.2); grange.add(radio);
  boite(radio, lam({ map: peint(64, 64, bois) }), 0.8, 0.6, 0.5, 0, -0.3, 0);
  boite(radio, lam({ color: "#5A4030" }), 0.6, 0.42, 0.32, 0, 0.21, 0); boite(radio, lam({ color: "#8A7860" }), 0.36, 0.26, 0.01, -0.08, 0.24, 0.165);
  boite(radio, CADRAN, 0.14, 0.05, 0.01, 0.18, 0.3, 0.166); for (const dx of [0.12, 0.22]) cylindre(radio, lam({ color: "#2A2420" }), 0.025, 0.025, 0.03, dx, 0.14, 0.17, 10).rotation.x = Math.PI / 2;
  { const nuitTex = texturePS2(128, 160, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0A1220"); g.addColorStop(0.62, "#1E2C40"); g.addColorStop(0.64, "#1A2216"); g.addColorStop(1, "#10140E"); x.fillStyle = g; x.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(230,236,255,${0.3 + r() * 0.6})`; x.fillRect(r() * w, r() * h * 0.55, 1, 1); } x.fillStyle = "#0C100A"; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(10 + i * 28, h * 0.62, 12 + (i % 2) * 6, Math.PI, 0); x.fill(); } });
  plan(grange, lam({ color: "#000", emissive: "#FFFFFF", emissiveMap: nuitTex, emissiveIntensity: 0.55 }), 3.0, 3.8, 0, 1.9, 7.99, Math.PI);
  for (const dx of [-1.6, 1.6]) boite(grange, lam({ color: "#3A2C20" }), 0.25, 4.2, 0.3, dx, 2.1, 7.9); boite(grange, lam({ color: "#3A2C20" }), 3.5, 0.3, 0.3, 0, 4.1, 7.9);
  const battant = boite(grange, lam({ map: peint(64, 64, planchesGrange, 1, 1) }), 1.6, 3.8, 0.08, 2.4, 1.9, 7.3); battant.rotation.y = 0.9; }
}
const lueurRadio = new THREE.PointLight("#FFC070", 3, 0, 1.6); lueurRadio.position.set(0.7, 1.2, -1.8); grange.add(lueurRadio);
const lune = new THREE.PointLight("#7A90B8", 4, 0, 1.4); lune.position.set(0, 2.5, 7); grange.add(lune);

// ---------------------------------------------------------------- Brittany: the harbour, granite houses, fishing boats, the lighthouse, Jean's house
const bretagne = new THREE.Group(); mer.add(bretagne);
const MAISON_MERE = { x: -14, z: -30 };
{
  boite(bretagne, lam({ map: peint(64, 64, granit, 4, 40) }), 8, 2.4, 140, -6, 0.6, -20);
  plan(bretagne, lam({ map: peint(64, 64, paves, 10, 40) }), 40, 140, -30, 1.81, -20, 0, -Math.PI / 2);
  for (let i = 0; i < 9; i++) {
    const z = 20 - i * 9, h = 6 + (i % 3) * 0.8, m = lam({ map: peint(128, 128, maisonGranit) }), g = lam({ map: peint(64, 64, granit, 2, 2) });
    const maison = new THREE.Mesh(new THREE.BoxGeometry(6, h, 8.4), [m, g, g, g, g, g]); maison.position.set(-15, 1.8 + h / 2, z); bretagne.add(maison);
    prisme(bretagne, lam({ map: peint(64, 64, ardoise, 3, 3) }), 7, 4.6, 9, -15, 1.8 + h, z - 4.5);
    boite(bretagne, g, 0.9, 2.6, 0.9, -15, 1.8 + h + 3.6, z + 3.6);
    if (i === 6) for (let f = 0; f < 10; f++) { const hor = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lam({ color: ["#6A7AB8", "#8A78B0", "#5A6EA8"][f % 3] })); hor.position.set(-11.75, 2.05 + (f % 2) * 0.12, z + 1.4 + f * 0.32); bretagne.add(hor); }
  }
  // fishing boats moored along the quay: rounded hulls, a mast, a furled sail
  const couleurs = ["#7A4A3A", "#3E5A6A", "#4E6A4A", "#6A5A3A"];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group(); b.position.set(1.5 + (i % 2) * 4.5, 0, 10 - i * 8); b.rotation.y = (i % 3 - 1) * 0.1; bretagne.add(b);
    const coque = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), lam({ color: couleurs[i % 4] })); coque.scale.set(1, 0.7, 3.2); coque.position.y = 0.7; b.add(coque);
    boite(b, lam({ color: "#5A4A38" }), 2.0, 0.08, 6.6, 0, 0.72, 0); cylindre(b, lam({ color: "#4A3C2E" }), 0.06, 0.07, 6, 0, 3.7, -0.8, 6);
    boite(b, lam({ color: "#B89070" }), 0.25, 0.25, 3, 0, 2.2, 0.4).rotation.x = 0.15; boite(b, lam({ color: "#2A2A28" }), 0.03, 0.03, 4, 0, 6.6, 0.6).rotation.x = -0.7;
  }
  // the jetty and its lighthouse
  boite(bretagne, lam({ map: peint(64, 64, granit, 10, 1) }), 60, 2.4, 4, 24, 0.6, -64);
  cylindre(bretagne, lam({ color: "#ECEAE2" }), 1.5, 1.8, 12, 52, 7.8, -64, 14); cylindre(bretagne, lam({ color: "#2E3238" }), 1.6, 1.6, 2.4, 52, 15, -64, 14); cylindre(bretagne, lam({ color: "#C04030" }), 1.0, 1.3, 1.4, 52, 16.9, -64, 14);
}

// ---------------------------------------------------------------- the cast: commandos with rounded berets and real rucksacks, the villagers, Jean's mother
const acteurs = new THREE.Group(); st.plateau.add(acteurs);
function alea(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); }
function commando(g, o = {}) {
  const r = n => alea(g * 17 + n), kaki = ["#6A5E44", "#665A42", "#6E6248"][Math.floor(r(1) * 3)];
  const peau = o.peau || ["#E8C3A2", "#DDB38E", "#F0CFB2", "#C99A72", "#E3BC98", "#A87A54"][Math.floor(r(2) * 6)];
  return { peau, iris: ["#3A2416", "#4A6A8A", "#3E5A4A", "#5A4028"][Math.floor(r(3) * 4)], cheveux: o.cheveux || ["#17120F", "#2E2018", "#4A3222", "#6E5434"][Math.floor(r(4) * 4)], levres: "#A0705A", coiffure: o.coiffure || (r(5) > 0.5 ? "court" : "ras"),
    haut: PEINTURES.chemise({ couleur: kaki, poches: true, ceinture: "#4A4230" }), hautCouleur: kaki, manche: { couleur: kaki }, bas: PEINTURES.uni({ couleur: "#5E5440" }), basCouleur: "#5E5440", chaussure: { couleur: "#2A2018", semelle: "#140E0A", lacets: "#140E0A" } };
}
const tablier = (robe, tab) => (x, w, h) => { x.fillStyle = robe; x.fillRect(0, 0, w, h); grainDe(x, w, h, 0.06, 7, 300); x.fillStyle = tab; x.fillRect(w * 0.3, h * 0.35, w * 0.4, h * 0.65); x.fillRect(w * 0.38, h * 0.05, w * 0.24, h * 0.3); x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(w * 0.3, h * 0.35, w * 0.4, 2); };
function civile(g, o) {
  const peau = o.peau || "#EBC6A6";
  return { peau, iris: o.iris || "#4A5A6A", cheveux: o.cheveux, coiffure: o.coiffure || "carre", levres: "#A8605A", haut: o.haut, hautCouleur: o.hautCouleur || "#4A4A4E", manche: { couleur: o.manche || o.hautCouleur || "#4A4A4E" },
    bas: PEINTURES.uni({ couleur: o.jupe || "#3A3A3E" }), basCouleur: o.jupe || "#3A3A3E", jupe: true, mollet: PEINTURES.jambe({ peau, chaussette: o.bas || "#3A3632", haut: 0.5 }), chaussure: { couleur: "#2A2420", semelle: "#141010", lacets: "#141010" } };
}
function acteur(graine, design, taille = 1) { const q = creerQuidamPS2({ role: "foule", graine, design, taille }); acteurs.add(q.objet); return q; }
const MAT_BERET = lam({ color: "#3E5436" });
function beret(q) {   // a soft rounded beret, pulled down on one side, with its leather band
  const g = new THREE.Group(); q.articulations.tete.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 10), MAT_BERET); b.scale.set(1.08, 0.34, 1.14); b.position.set(0.035, 0.122, -0.005); b.rotation.z = -0.22; g.add(b);
  const bande = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 6, 24), lam({ color: "#2A2218" })); bande.rotation.x = Math.PI / 2; bande.scale.set(0.92, 1.05, 1); bande.position.set(0.01, 0.085, 0); bande.rotation.y = 0; g.add(bande);
  return g;
}
function sacDos(q) { const g = new THREE.Group(); q.articulations.buste.add(g); const t = lam({ color: "#5E5236" }); boite(g, t, 0.34, 0.4, 0.18, 0, 0.24, -0.19); boite(g, lam({ color: "#4E442C" }), 0.36, 0.1, 0.2, 0, 0.42, -0.19); for (const s of [-1, 1]) boite(g, lam({ color: "#3A3222" }), 0.04, 0.42, 0.02, s * 0.11, 0.24, -0.09); boite(g, lam({ color: "#5A503A" }), 0.3, 0.12, 0.12, 0, 0.08, -0.25); return g; }
const sergent = acteur(5, commando(5, { cheveux: "#3A2A1E", coiffure: "ras" }), 1.04);
const rene = acteur(6, commando(6, { cheveux: "#1E1610", coiffure: "court", peau: "#C99A72" }), 0.98);
const copains = Array.from({ length: 8 }, (_, i) => acteur(20 + i, commando(20 + i), 0.95 + 0.08 * alea(i)));
const COMMANDOS = [sergent, rene, ...copains];
COMMANDOS.forEach(beret);
const SACS = COMMANDOS.map(sacDos);
function sacs(v) { SACS.forEach(s => (s.visible = v)); }
const vieille = acteur(61, civile(61, { cheveux: "#C8C4BC", coiffure: "carre", haut: tablier("#2E2C30", "#3E3C42"), hautCouleur: "#2E2C30", jupe: "#2A282C", peau: "#E6C2A6" }), 0.9);
const boulangere = acteur(62, civile(62, { cheveux: "#5A3A24", coiffure: "queue", haut: tablier("#6A6E78", "#ECE8DE"), hautCouleur: "#6A6E78", jupe: "#4A4C54" }), 0.98);
const mere = acteur(63, civile(63, { cheveux: "#7A6A5A", coiffure: "carre", haut: tablier("#2A3244", "#E4E0D4"), hautCouleur: "#2A3244", jupe: "#262C3A", peau: "#E8C2A4" }), 0.95);
const villageois = [0, 1, 2, 3].map(i => acteur(70 + i, i < 2 ? civile(70 + i, { cheveux: ["#3A2618", "#8A6A40"][i], coiffure: ["queue", "meches"][i], haut: tablier(["#5A5048", "#4A5868"][i], ["#D8D2C4", "#C8C4B8"][i]), hautCouleur: "#5A5048", jupe: "#3A3632" }) : { ...commando(70 + i), haut: PEINTURES.chemise({ couleur: ["#5A6070", "#6E6458"][i - 2], poches: false }), hautCouleur: "#5A6070", manche: { couleur: ["#5A6070", "#6E6458"][i - 2] }, bas: PEINTURES.uni({ couleur: "#3A3A3E" }), coiffure: "raie" }, i < 2 ? 0.96 : 1.02));
const enfants = [0, 1].map(i => acteur(80 + i, civile(80 + i, { cheveux: ["#8A6A40", "#2E2018"][i], coiffure: ["queue", "court"][i], haut: tablier(["#6A5A4A", "#4A5A6A"][i], ["#C8C0B0", "#B8C0C8"][i]), hautCouleur: "#6A5A4A", jupe: "#4A4440" }), 0.62));
const TOUS = [...COMMANDOS, vieille, boulangere, mere, ...villageois, ...enfants];
/** Arms open, reaching forward (the mother's hug). */
function bras(q, k) { if (k <= 0) return; const a = q.articulations; for (const [e, c, s] of [[a.epauleG, a.coudeG, 1], [a.epauleD, a.coudeD, -1]]) { e.rotation.x = lerp(e.rotation.x, -1.25, k); e.rotation.z = lerp(e.rotation.z, s * 0.35, k); c.rotation.x = lerp(c.rotation.x, -0.5, k); } }
function tendPain(q, k) { if (k <= 0) return; const a = q.articulations; a.epauleD.rotation.x = lerp(a.epauleD.rotation.x, -1.1, k); a.coudeD.rotation.x = lerp(a.coudeD.rotation.x, -0.4, k); }
const PAIN = (() => { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), lam({ color: "#C8944E" })); p.rotation.z = Math.PI / 2; boulangere.articulations.mainD.add(p); p.position.set(0, -0.08, 0.05); return p; })();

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
  MAINS.gourde = new THREE.Group(); mains.add(MAINS.gourde);
  { const g = cylindre(MAINS.gourde, lam({ color: "#8A8064" }), 0.075, 0.075, 0.2, 0, 0, 0, 14); g.scale.z = 0.55; cylindre(MAINS.gourde, lam({ color: "#2A2A26" }), 0.022, 0.022, 0.04, 0, 0.12, 0, 8); boite(MAINS.gourde, lam({ color: "#3E3828" }), 0.16, 0.02, 0.13, 0, -0.02, 0); }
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
  const k = o.leve ?? 1, ob = { jumelles: MAINS.jumelles, gamelle: MAINS.gamelle, cartes: MAINS.cartes, sac: MAINS.sac, gourde: MAINS.gourde };
  for (const [n, g] of Object.entries(ob)) g.visible = n === quoi;
  if (quoi === "jumelles") {
    MAINS.jumelles.position.set(0, lerp(-0.35, -0.01, k), lerp(0.35, 0.16, k));
    MAINS[-1].position.set(0.06, lerp(-0.4, -0.05, k), lerp(0.3, 0.17, k)); MAINS[1].position.set(-0.06, lerp(-0.4, -0.05, k), lerp(0.3, 0.17, k));
    MAINS[-1].rotation.set(-0.5, 0.3, 0); MAINS[1].rotation.set(-0.5, -0.3, 0);
  } else if (quoi === "gourde") {   // the water bottle held out in the right hand
    const k2 = o.tend ?? 1;
    MAINS.gourde.position.set(-0.2, lerp(-0.38, -0.2, k2), lerp(0.4, 0.72, k2)); MAINS.gourde.rotation.set(0.1, 0, 0.15);
    MAINS[1].position.set(-0.2, lerp(-0.44, -0.3, k2), lerp(0.36, 0.66, k2)); MAINS[1].rotation.set(-0.45, -0.1, 0); MAINS[-1].position.set(0.25, -0.5, 0.3); MAINS[-1].rotation.set(-0.7, 0.3, 0);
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
  tendLettre(q, o.tend || 0); mange(q, o.mange || 0); bras(q, o.bras || 0); tendPain(q, o.pain || 0); mainsTete(q, o.mt || 0); boire(q, o.boit || 0);
  if (o.tete) q.articulations.cou.rotation.y += o.tete;
}
function bouche(id, t) {
  const sg = EP.SEG[id];
  if (!sg || t < sg.start || t > sg.next) return 0;
  for (const s of sg.sentences) for (const w of s.words) if (t >= w.s - 0.04 && t <= w.e + 0.02) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.s) * TAU * 3.2));
  return 0;
}
function seuls(liste) { for (const q of TOUS) if (!liste.includes(q)) q.objet.visible = false; }

function decor(g, { ciel, cle, contre, fond = "#050506", fog = [9, 30], dome: d = null }) {
  for (const x of [tente, mer, camp, village, bocage, grange]) x.visible = x === g;
  st.ciel.intensity = ciel; st.key.intensity = cle; st.contre.intensity = contre;
  st.scene.background = new THREE.Color(fond); st.scene.fog.color.set(fond); st.scene.fog.near = fog[0]; st.scene.fog.far = fog[1];
  dome.visible = !!d; if (d) dome.material.map = CIELS[d];
}
function roles(t, liste) { const actifs = []; for (const [q, def] of liste || []) if (def) { jouer(q, t, def); actifs.push(q); } seuls(actifs); }
function miseTente(t, o = {}) {
  decor(tente, { ciel: 0.8, cle: 0.3, contre: 0.3, fog: [8, 20] });
  st.ciel.color.set("#E2DCC8"); st.ciel.groundColor.set("#3A3428"); st.key.position.set(0, 4, 6); st.key.target.position.set(0, 0, 0);
  jourTente.intensity = 4 * (o.lum ?? 1); lampeTente.intensity = 2.5 * (o.lum ?? 1); ampouleTente.emissiveIntensity = o.lum ?? 1;
  sacs(false);
  roles(t, o.roles);
}
function miseCamp(t, o = {}) {
  decor(camp, { ciel: 1.1, cle: 0.9, contre: 0.4, fond: "#C8CAC2", fog: [20, 160], dome: "camp" });
  st.ciel.color.set("#E6E4DA"); st.ciel.groundColor.set("#4A5038"); st.key.position.set(30, 25, -40); st.key.target.position.set(0, 0, 0); st.key.color.set("#FFF0D8");
  sacs(false);
  roles(t, o.roles);
}
/** Outside on the water: o.moment "port" (afternoon), "nuit", "aube", "plage" (7:30, the beach ahead). */
function miseMer(t, o = {}) {
  const m = o.moment || "port", nuit = m === "nuit", BZH = m === "bretagne" || m === "occupation" || m === "fuite";
  const R = { port: { fond: "#C6CCCA", ciel: 1.15, cle: 0.8, fog: [60, 900], eau: "#4A5A60", amp: 0.12 }, nuit: { fond: "#1A2430", ciel: 0.55, cle: 0.35, fog: [30, 700], eau: "#1E2A34", amp: 0.55 },
    aube: { fond: "#B8A898", ciel: 0.95, cle: 0.55, fog: [80, 1600], eau: "#5A6268", amp: 0.32 }, plage: { fond: "#C8CAC4", ciel: 1.05, cle: 0.75, fog: [60, 900], eau: "#56666A", amp: 0.22 },
    soir: { fond: "#C8A890", ciel: 0.95, cle: 0.75, fog: [60, 900], eau: "#4E5A64", amp: 0.14 },
    occupation: { fond: "#A8AAA6", ciel: 1.0, cle: 0.55, fog: [60, 600], eau: "#4A5A5E", amp: 0.08 }, fuite: { fond: "#6A6068", ciel: 0.7, cle: 0.45, fog: [50, 500], eau: "#2E3A44", amp: 0.12 }, bretagne: { fond: "#D2CCC0", ciel: 1.15, cle: 0.85, fog: [80, 900], eau: "#3E5E66", amp: 0.07 } }[m];
  decor(mer, { ciel: R.ciel, cle: R.cle, contre: 0.4, fond: R.fond, fog: R.fog, dome: m });
  st.ciel.color.set(nuit ? "#8090A8" : m === "aube" || m === "soir" || m === "fuite" ? "#F0D8C0" : "#DDE0E0"); st.ciel.groundColor.set("#2E3438");
  st.key.position.set(nuit ? 60 : m === "aube" ? 0 : -40, nuit ? 50 : m === "aube" ? 18 : 45, nuit ? -200 : m === "aube" ? -300 : 30); st.key.target.position.set(0, 0, 0);
  st.key.color.set(nuit ? "#B8C8E0" : m === "aube" || m === "soir" ? "#FFD8B0" : "#F2F0E8");
  if (m === "soir" || m === "fuite") st.key.position.set(-60, 14, 40);
  VAGUES.animer(t, R.amp, R.eau);
  sillage.m.visible = m === "nuit" || m === "aube"; sillage.t.offset.y = (-t * 0.12) % 1;
  quai.visible = m === "port"; cote.visible = m === "aube"; plage.visible = m === "plage" || m === "soir"; plage.position.z = 30; bretagne.visible = BZH; camion.visible = m === "occupation"; gerbes(t, o.gerbes, o.gerbesO || {});
  FLOTTE.visible = m !== "plage" && !BZH && m !== "soir"; LCI.n.visible = !BZH; sillage.m.visible = sillage.m.visible && !BZH;
  MOUETTES.forEach((g, i) => { const a = t * 0.25 + i * 0.7; g.position.set(-4 + 18 * Math.cos(a), 14 + 3 * Math.sin(i + t * 0.5), -20 + 14 * Math.sin(a)); g.rotation.y = -a; const b = 0.5 * Math.sin(t * 7 + i); g.children.forEach(c => (c.rotation.z = c.name === "d" ? b : -b)); });
  LCI.n.position.set(m === "port" ? 4 : 0, 0, m === "soir" ? -20 : 0);
  const roulis = m === "port" || m === "soir" ? 0 : (nuit ? 0.014 : 0.008);
  LCI.n.rotation.set(roulis * Math.sin(t * 0.9), 0, roulis * 1.4 * Math.sin(t * 0.6 + 1));
  LCI.passerelles.forEach(p => (p.rotation.x = lerp(Math.PI, -0.08, o.passerelles ?? (m === "soir" ? 1 : 0))));   // stowed back along the deck, then swung down over the bow
  sacs(true);
  roles(t, o.roles);
}

function miseVillage(t, o = {}) {
  decor(village, { ciel: 1.15, cle: 0.95, contre: 0.45, fond: "#D6D8D2", fog: [30, 220], dome: "village" });
  st.ciel.color.set("#E8EAE4"); st.ciel.groundColor.set("#4E4A3E"); st.key.position.set(-40, 50, 30); st.key.target.position.set(0, 0, -20); st.key.color.set("#FFF4E2");
  sacs(true); roles(t, o.roles);
}
function miseBocage(t, o = {}) {
  if (o.nuit) decor(bocage, { ciel: 0.85, cle: 0.42, contre: 0.35, fond: "#3A4654", fog: [30, 160], dome: "nuitBocage" });
  else decor(bocage, { ciel: 1.0, cle: 0.5, contre: 0.35, fond: "#A6AAA8", fog: [25, 180], dome: "pluie" });
  st.ciel.color.set("#D8DCD8"); st.ciel.groundColor.set("#3E4434"); st.key.position.set(-30, 40, 20); st.key.target.position.set(0, 0, -10); st.key.color.set(o.nuit ? "#9AA8C8" : "#E6EAE8"); if (o.nuit) st.ciel.color.set("#6A7890");
  VACHES.forEach((v, i) => { v.userData.tete.rotation.x = 0.5 + 0.15 * Math.sin(t * 0.7 + i * 2); });
  sacs(false); roles(t, o.roles);
}
function miseGrange(t, o = {}) {
  decor(grange, { ciel: 0.35, cle: 0.1, contre: 0.2, fog: [10, 26] });
  st.ciel.color.set("#8A98B0"); st.ciel.groundColor.set("#2A2018");
  CADRAN.emissiveIntensity = 1.0 + 0.15 * Math.sin(t * 3); lueurRadio.intensity = 3 + 0.4 * Math.sin(t * 3);
  sacs(false); roles(t, o.roles);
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



const houle = (c, t, k = 1) => ({ ...c, pos: [c.pos[0], c.pos[1] + 0.06 * k * Math.sin(t * 0.9), c.pos[2]], cible: [c.cible[0] + 0.25 * k * Math.sin(t * 0.6), c.cible[1] + 0.35 * k * Math.sin(t * 0.9 + 0.5), c.cible[2]] });
// ---------------------------------------------------------------- the war, shown without violence: German soldiers (plain field grey, no insignia, no weapon),
// prisoners, stretchers and bandages, ruins, beach obstacles and bunkers, water thrown up by shells (no fire, no flash)
CIELS.occupation = toileCiel({ haut: "#5E646A", milieu: "#8E9294", horizon: "#B8B8B2", bas: "#7E8080", nuages: 80, nuageCouleur: "150,152,154", graine: 23 });
CIELS.fuite = toileCiel({ haut: "#2E3A52", milieu: "#7A6E78", horizon: "#C8967A", bas: "#4A4A50", nuages: 50, nuageCouleur: "170,130,120", lueur: "rgba(240,150,100,.45)", graine: 25 });
CIELS.nuitBocage = toileCiel({ haut: "#26304A", milieu: "#46546A", horizon: "#8A8C92", bas: "#2E343C", nuages: 40, nuageCouleur: "70,76,84", etoiles: 60, graine: 27 });

function allemand(g, o = {}) {
  const r = n => alea(g * 13 + n), gris = ["#5E6458", "#62685A", "#5A6054"][Math.floor(r(1) * 3)];
  const peau = o.peau || ["#E8C3A2", "#F0CFB2", "#E3BC98", "#EBC6A6"][Math.floor(r(2) * 4)];
  return { peau, iris: ["#4A6A8A", "#3A2416", "#5A6A5A"][Math.floor(r(3) * 3)], cheveux: o.cheveux || ["#8A6A40", "#3A2A1E", "#B89860", "#5A4028"][Math.floor(r(4) * 4)], levres: "#A0705A", coiffure: o.coiffure || "ras",
    haut: PEINTURES.chemise({ couleur: gris, poches: true, ceinture: "#1E1A16" }), hautCouleur: gris, manche: { couleur: gris }, bas: PEINTURES.uni({ couleur: "#4E5248" }), basCouleur: "#4E5248",
    chaussure: { couleur: "#141210", semelle: "#0A0908", lacets: "#0A0908" } };
}
const MAT_CASQUE = lam({ color: "#4A5046" });
function casque(q) {   // the rounded helmet with its flared skirt, plain grey
  const g = new THREE.Group(); q.articulations.tete.add(g);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.152, 18, 10, 0, TAU, 0, Math.PI / 2), MAT_CASQUE); dome.scale.set(1.04, 1.0, 1.12); dome.position.set(0, 0.075, 0); g.add(dome);
  const jupe = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.19, 0.075, 18, 1, true), lam({ color: "#4A5046", side: THREE.DoubleSide })); jupe.scale.set(1.04, 1, 1.12); jupe.position.set(0, 0.04, -0.008); g.add(jupe);
  const bord = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.008, 5, 24), MAT_CASQUE); bord.rotation.x = Math.PI / 2; bord.scale.set(1.04, 1.12, 1); bord.position.set(0, 0.003, -0.008); g.add(bord);
  g.rotation.x = -0.1;
  return g;
}
// five soldiers and one very young one (no helmet: he lost it)
const allemands = Array.from({ length: 6 }, (_, i) => acteur(90 + i, allemand(90 + i, i === 5 ? { peau: "#F2D4BC", cheveux: "#C8A870", coiffure: "court" } : {}), i === 5 ? 0.9 : 0.98 + 0.06 * alea(i + 40)));
const CASQUES = allemands.map((q, i) => (i === 5 ? null : casque(q)));
TOUS.push(...allemands);
TOUS.forEach(q => (q.objet.rotation.order = "YXZ"));   // lay down first (rx), then turn (ry): a lying body can face any way, face up
const GOURDE_J = (() => { const g = cylindre(allemands[5].articulations.mainD, lam({ color: "#5E5640" }), 0.06, 0.06, 0.17, 0, -0.1, 0.04, 12); g.scale.z = 0.55; g.visible = false; return g; })();

/** Hands raised behind the head (a prisoner), k 0..1 over the current pose. */
function mainsTete(q, k) { if (k <= 0) return; const a = q.articulations; vers(a.epauleG, "x", -0.25, k); vers(a.epauleG, "y", 1.57, k); vers(a.epauleG, "z", 2.2, k); vers(a.coudeG, "x", -1.35, k); vers(a.epauleD, "x", -0.25, k); vers(a.epauleD, "y", -1.57, k); vers(a.epauleD, "z", -2.2, k); vers(a.coudeD, "x", -1.35, k); }
/** A bottle lifted to the mouth (drinking). */
function boire(q, k) { if (k <= 0) return; const a = q.articulations; vers(a.epauleD, "x", -1.0, k); vers(a.epauleD, "z", 0.25, k); vers(a.coudeD, "x", -1.9, k); vers(a.cou, "x", -0.3, k); }

// bandages: a white band round the head, one round the right thigh (shown on demand)
const MAT_BANDE = lam({ color: "#E8E4DA" });
function bandage(q, ou) {
  const g = new THREE.Group();
  if (ou === "tete") { const b = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 6, 20), MAT_BANDE); b.rotation.x = Math.PI / 2 + 0.15; b.scale.set(1, 1.12, 1); b.position.set(0, 0.07, 0); g.add(b); q.articulations.tete.add(g); }
  else { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 12), MAT_BANDE); b.position.set(0, -0.22, 0); g.add(b); q.articulations.hancheD.add(g); }
  g.visible = false; return g;
}
const BANDE_RENE = bandage(rene, "jambe"), BANDES = [bandage(copains[6], "tete"), bandage(copains[7], "jambe"), bandage(copains[5], "tete")];
function bandages(o = {}) { BANDE_RENE.visible = !!o.rene; BANDES.forEach((b, i) => (b.visible = !!(o.blesses && o.blesses[i]))); }

// a canvas stretcher on two poles (lies on the sand, or is carried)
function civiere() {
  const g = new THREE.Group(); st.plateau.add(g);
  for (const s of [-1, 1]) { const p = cylindre(g, lam({ color: "#5A4A36" }), 0.025, 0.025, 2.3, s * 0.28, 0, 0, 6); p.rotation.x = Math.PI / 2; }
  boite(g, lam({ color: "#8A8266" }), 0.56, 0.02, 1.8, 0, 0, 0);
  for (const z of [-0.85, 0.85]) boite(g, lam({ color: "#4A3C2C" }), 0.6, 0.03, 0.04, 0, -0.02, z);
  g.visible = false; return g;
}
const CIVIERES = [civiere(), civiere(), civiere()];
/** Lays q on its back along the stretcher c (placed at x, y, z, heading ry). */
function allonger(q, c, t, o = {}) {
  c.visible = true; c.position.set(o.x, o.y, o.z); c.rotation.set(0, o.ry || 0, o.roulis || 0);
  return [q, { x: o.x + Math.sin(o.ry || 0) * 0.85, y: o.y + 0.13, z: o.z + Math.cos(o.ry || 0) * 0.85, rx: -Math.PI / 2, ry: o.ry || 0, pose: o.pose || "debout", expr: o.expr || ["tristesse", 0.5], regard: o.regard || [0, 0], parle: o.parle || 0, phase: o.phase || 0 }];
}
function civieres(n = 0) { CIVIERES.forEach((c, i) => { if (i >= n) c.visible = false; }); }

// the beach defences: steel "hedgehogs" in the shallows, coils of wire, concrete bunkers with their dark slit
{
  const acier = lam({ color: "#3A3A38" });
  const r = rng(91);
  for (let i = 0; i < 22; i++) {
    const h = new THREE.Group(); h.position.set(-50 + i * 4.6 + r() * 2, 0.5, -62 - r() * 12); h.rotation.y = r() * 3; plage.add(h);
    for (const [rx, ry, rz] of [[0, 0, 0.62], [0.62, 1.2, 0], [-0.62, -0.6, 0.0]]) { const b = boite(h, acier, 0.16, 2.1, 0.16, 0, 0.25, 0); b.rotation.set(rx, ry, rz); }
  }
  const fil = lam({ color: "#2A2824" });
  for (const [x0, x1] of [[-60, -14], [16, 60]]) for (let x = x0; x < x1; x += 1.1) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 4, 14), fil); c.position.set(x, 0.75, -117 + Math.sin(x) * 0.3); c.rotation.y = Math.PI / 2 + 0.3 * Math.sin(x * 2); plage.add(c); if (Math.round(x * 10) % 4 === 0) cylindre(plage, lam({ color: "#4A3C2E" }), 0.04, 0.05, 1.4, x, 0.9, -117, 5); }
  const beton2 = lam({ map: peint(64, 64, beton("#7E7E76"), 2, 1) }), fente = lam({ color: "#0C0C0C" });
  for (const x of [-34, -20, 24, 40]) {
    const b = new THREE.Group(); b.position.set(x, 0.3, -122); plage.add(b);
    boite(b, beton2, 7, 3.2, 5, 0, 1.6, 0); boite(b, beton2, 7.8, 0.6, 5.6, 0, 3.3, 0.2); boite(b, fente, 3.2, 0.45, 0.1, 0, 2.1, 2.52);
    for (const s of [-1, 1]) { const a = boite(b, beton2, 0.8, 2.6, 2.4, s * 4.0, 1.3, 1.2); a.rotation.y = s * 0.4; }
  }
}
// ruins on both sides of the street at the entrance of the village: broken walls, rubble, fallen beams, a cart of belongings
{
  for (const o of [...village.children]) if (o.position.z > 8.8 && o.position.z < 19.5 && Math.abs(o.position.x) > 3.5 && Math.abs(o.position.x) < 9.5) o.visible = false;
  const r = rng(57), platre = ["#D8CCB0", "#C8BEA6", "#B8AE98"], noirci = lam({ color: "#3A342E" });
  for (const s of [-1, 1]) {
    const m = lam({ map: peint(128, 128, colombage("#D2C6AC", "#2E241C", 61 + s)) });
    // the street-side wall, broken into uneven columns
    for (let j = 0; j < 9; j++) { const h = 1.2 + r() * (j % 3 === 1 ? 4.2 : 2.4), z = 18 - j * 0.93; const w = boite(village, j % 2 ? m : lam({ color: platre[j % 3] }), 0.4, h, 0.93, s * 4.7, h / 2, z); w.rotation.z = (r() - 0.5) * 0.06; }
    for (const z of [18.4, 9.8]) { const h = 1.6 + r() * 2.6; boite(village, lam({ color: platre[Math.floor(r() * 3)] }), 5.4, h, 0.4, s * 7.6, h / 2, z); }
    boite(village, lam({ color: platre[1] }), 0.4, 3.4, 8.4, s * 10.4, 1.7, 14);
    boite(village, lam({ map: peint(64, 64, brique, 1, 4) }), 1.0, 8.2, 1.0, s * 9.6, 4.1, 15.6);   // the chimney stack left standing
    // rubble heaps spilling onto the pavement
    for (let i = 0; i < 70; i++) { const a = r(); const p = boite(village, lam({ color: i % 5 === 0 ? "#3A342E" : platre[i % 3] }), 0.25 + r() * 0.6, 0.15 + r() * 0.35, 0.25 + r() * 0.6, s * (5.2 + a * 4.6), 0.15 + (1 - a) * 0.5 * r(), 10.5 + r() * 7.5); p.rotation.set(r() * 1.2, r() * 3, r() * 1.2); }
    for (let i = 0; i < 5; i++) { const b = boite(village, noirci, 0.22, 0.22, 4 + r() * 3, s * (6 + r() * 3), 1.0 + r() * 1.6, 11 + r() * 6); b.rotation.set(0.3 + r() * 0.6, r() * 0.6, (r() - 0.5) * 0.8); }
    for (let i = 0; i < 3; i++) { const c = boite(village, noirci, 0.18, 0.18, 4.2, s * (6.2 + i * 1.3), 4.6 - i * 0.6, 14 + (i - 1) * 2.5); c.rotation.z = s * (0.7 + i * 0.2); }
  }
  // the cart: two big wheels, a box, bundles and a chair tied on top
  const ch = new THREE.Group(); ch.position.set(2.7, 0, 16.6); ch.rotation.y = 0.35; village.add(ch);
  const bois3 = lam({ color: "#5A4632" });
  boite(ch, bois3, 1.3, 0.5, 2.2, 0, 0.85, 0); for (const s of [-1, 1]) { const w = cylindre(ch, lam({ color: "#3A2C20" }), 0.55, 0.55, 0.08, s * 0.72, 0.55, 0, 12); w.rotation.z = Math.PI / 2; }
  for (const s of [-1, 1]) { const b = boite(ch, bois3, 0.08, 0.08, 1.6, s * 0.4, 0.7, 1.8); b.rotation.x = 0.3; }
  for (const [x, z, c] of [[-0.3, -0.5, "#8A6A4A"], [0.3, -0.4, "#6A6A78"], [0, 0.4, "#A89A80"], [0.2, 0.6, "#5A4A3E"]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), lam({ color: c })); s.scale.set(1, 0.7, 1.2); s.position.set(x, 1.35, z); ch.add(s); }
  boite(ch, bois3, 0.5, 0.05, 0.5, 0, 1.75, 0); for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) boite(ch, bois3, 0.04, 0.45, 0.04, dx, 1.5, dz);
}
// the 1940 truck on the quay (field grey, canvas cover, no markings)
const camion = new THREE.Group(); bretagne.add(camion);
{
  const gris = lam({ color: "#4A4E48" }), noir = lam({ color: "#161616" }), toile2 = lam({ color: "#6A6A5A" });
  camion.position.set(-5.2, 1.8, -50); camion.rotation.y = 0.04;
  boite(camion, gris, 2.2, 1.0, 1.8, 0, 1.0, 3.0); boite(camion, gris, 2.2, 1.5, 1.6, 0, 1.55, 1.5); boite(camion, lam({ color: "#1E2428", emissive: "#202830", emissiveIntensity: 0.3 }), 1.8, 0.6, 0.05, 0, 1.95, 2.31);
  boite(camion, gris, 2.3, 0.5, 4.2, 0, 1.0, -1.6); const bache = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.2, 14, 1, false, 0, Math.PI), toile2); bache.rotation.set(Math.PI / 2, 0, Math.PI / 2); bache.position.set(0, 1.3, -1.6); bache.scale.set(1, 1, 0.9); camion.add(bache);
  for (const [x, z] of [[-1.05, 2.8], [1.05, 2.8], [-1.05, -0.6], [1.05, -0.6], [-1.05, -2.6], [1.05, -2.6]]) { const w = cylindre(camion, noir, 0.48, 0.48, 0.32, x, 0.48, z, 14); w.rotation.z = Math.PI / 2; }
  for (const s of [-1, 1]) cylindre(camion, lam({ color: "#C8C4B0", emissive: "#5A5640" }), 0.13, 0.13, 0.1, s * 0.75, 1.15, 3.92, 10).rotation.x = Math.PI / 2;
}
// water thrown up by shells falling into the sea (white columns that rise and fall, slowly)
const GERBES = Array.from({ length: 7 }, (_, i) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 4.6, 1, 12, 1, true), new THREE.MeshLambertMaterial({ color: "#E6E8E4", transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  mer.add(m); m.visible = false; m.userData = { x: [-38, 30, -24, 52, -70, 18, -14][i], z: [-60, -90, -140, -34, -110, -170, -48][i], per: 5.5 + i * 0.9, ph: i * 1.7, h: 16 + (i % 3) * 7 };
  return m;
});
function gerbes(t, actif, o = {}) {
  for (const g of GERBES) {
    const u = g.userData, k = ((t + u.ph) % u.per) / u.per, v = clamp(k / 0.5);
    g.visible = !!actif && v > 0 && v < 1;
    if (!g.visible) continue;
    const h = u.h * Math.sin(v * Math.PI) * (o.echelle || 1);
    g.scale.set(1 + v * 0.8, Math.max(0.01, h), 1 + v * 0.8); g.position.set(u.x + (o.dx || 0), h / 2, u.z + (o.dz || 0)); g.material.opacity = 0.85 * (1 - v * 0.7);
  }
}
// a far hedge with the German positions behind it (seen from the gap in our hedge)
const ennemis = new THREE.Group(); bocage.add(ennemis);
{
  for (const o of [...bocage.children]) if (o.geometry && o.geometry.type === "SphereGeometry" && Math.abs(o.position.z + 40) < 2 && o.position.x > -3 && o.position.x < 5) o.visible = false;
  const terre = lam({ color: "#5A4A36" }); boite(ennemis, terre, 60, 1.2, 2.2, 0, 0.6, -60);
  const r = rng(77);
  for (let x = -30; x <= 30; x += 1.5) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.0 + r() * 0.8, 8, 6), lam({ color: ["#3E5230", "#36482A", "#4A6038"][Math.floor(r() * 3)] })); b.position.set(x + r(), 1.9 + r() * 0.9, -60 + (r() - 0.5)); if (Math.abs(x - 3) > 3.2) ennemis.add(b); }
  for (let i = 0; i < 6; i++) pommier(ennemis, -24 + i * 9, -76 - (i % 2) * 6, 1.1, false);
}

// the relief model of the beach on the tent table (sand, sea, tiny bunkers, wire and stakes)
{
  const mq = new THREE.Group(); mq.position.set(0, 0.78, -4.9); tente.add(mq);
  boite(mq, lam({ color: "#3E5A66" }), 1.1, 0.02, 0.26, 0, 0.0, 0.2); boite(mq, lam({ color: "#C8B88E" }), 1.1, 0.03, 0.22, 0, 0.01, -0.03); boite(mq, lam({ color: "#6A7A4A" }), 1.1, 0.06, 0.16, 0, 0.03, -0.22);
  for (let i = 0; i < 4; i++) boite(mq, lam({ color: "#5A5A56" }), 0.07, 0.04, 0.05, -0.4 + i * 0.27, 0.05, -0.12);
  for (let i = 0; i < 14; i++) boite(mq, lam({ color: "#2A2A28" }), 0.01, 0.03, 0.01, -0.5 + i * 0.075, 0.03, 0.1);
  for (let i = 0; i < 4; i++) boite(mq, lam({ color: "#E8E4D8" }), 0.05, 0.002, 0.03, -0.45 + i * 0.3, 0.06, -0.2).rotation.y = 0.2;
  const fleche = boite(mq, lam({ color: "#A6CC7E" }), 0.02, 0.004, 0.2, 0.1, 0.03, 0.22); fleche.rotation.y = 0.3;
}

/** A memory (1940): colours drained to a warm grey. */
function souvenir(k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = "saturation"; ctx.globalAlpha = 0.8 * k; ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.3 * k; ctx.fillStyle = "#E0CCA8"; ctx.fillRect(0, 0, W, H); ctx.restore();
}
/** The camera shaken a little (the ground shaking after a far shell): small, slow, never a flash. */
const secousse = (c, t, k) => (k <= 0 ? c : { ...c, pos: [c.pos[0] + 0.03 * k * Math.sin(t * 23), c.pos[1] + 0.025 * k * Math.sin(t * 31 + 1), c.pos[2]], cible: [c.cible[0] + 0.18 * k * Math.sin(t * 19 + 2), c.cible[1] + 0.12 * k * Math.sin(t * 27), c.cible[2]] });
// earth thrown up by a shell landing in the field (brown, rises and falls once; no fire)
const TERRE = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, 1, 9, 1, true), new THREE.MeshLambertMaterial({ color: "#6A5C4A", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
bocage.add(TERRE); TERRE.visible = false;
const MOTTES = Array.from({ length: 14 }, (_, i) => { const m = boite(bocage, lam({ color: i % 3 ? "#4A3C2C" : "#5E4E3A" }), 0.25 + (i % 4) * 0.08, 0.2, 0.25, 0, 0, 0); m.visible = false; m.userData = { a: i / 14 * TAU, v: 4 + (i % 5), up: 7 + (i % 3) * 2 }; return m; });
function jetTerre(t, t0, x, z) {
  const d = t - t0, v = d / 2.4; TERRE.visible = v > 0 && v < 1;
  MOTTES.forEach(m => { const u = m.userData, y = u.up * d - 4.9 * d * d; m.visible = d > 0 && y > 0; if (m.visible) { m.position.set(x + Math.cos(u.a) * u.v * d * 0.5, y, z + Math.sin(u.a) * u.v * d * 0.5); m.rotation.set(d * 5, d * 3, 0); } });
  if (!TERRE.visible) return; const h = 7 * Math.sin(v * Math.PI); TERRE.scale.set(1 + v * 1.5, Math.max(0.01, h), 1 + v * 1.5); TERRE.position.set(x, h / 2, z); TERRE.material.opacity = 0.55 * (1 - v);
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

function brumeMatin(t) {   // low morning mist over the field (soft white bands, slow)
  ctx.save();
  for (let i = 0; i < 7; i++) { const y = 900 + i * 70, g = ctx.createLinearGradient(0, y - 90, 0, y + 90); g.addColorStop(0, "rgba(232,232,224,0)"); g.addColorStop(0.5, `rgba(232,232,224,${0.16 - i * 0.015})`); g.addColorStop(1, "rgba(232,232,224,0)"); ctx.fillStyle = g; ctx.fillRect(-40 + 30 * Math.sin(t * 0.2 + i), y - 90, W + 80, 180); }
  ctx.restore();
}

// ---------------------------------------------------------------- shared positions (as in v18)
const OEIL_LIT = { pos: [LIT.x + 0.05, 0.85, LIT.z - 0.6], cible: [LIT.x + 0.3, 3.0, LIT.z + 0.6], fov: 62 };
const VERS_ENTREE = { pos: [LIT.x + 0.15, 0.9, LIT.z - 0.6], cible: [0, 1.3, 4.8], fov: 62 };
const RENE_LIT = { x: 1.2, z: 0.25, y: 0.07, ry: -Math.PI / 2, pose: "assis" };
const ASSIS = { pos: [-1.2, 1.1, 0.2], cible: [1.2, 1.1, 0.25], fov: 38 };
const QUAI_Y = 1.6, PONT_Y = 2.4, ASSIS_PONT = { pos: [0.8, PONT_Y + 1.15, -14], cible: [0.4, PONT_Y + 1.1, -30], fov: 58 };
const PONT_ROLES = (t, nuit) => copains.map((q, i) => [q, { x: (i % 2 ? 2.2 : -2.2), y: PONT_Y, z: -2 - Math.floor(i / 2) * 2.2, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: i % 3 ? "assis" : "teteBaissee", phase: i * 1.3, expr: nuit ? ["tristesse", 0.3] : ["neutre", 0] }]);
function etat(o = {}) { GOURDE_J.visible = false; civieres(0); bandages(o); BARQUE.visible = !!o.barque; }

// the German bunkers along the far coast (seen at dawn through the long lens)
{
  const b2 = lam({ color: "#5A5A54" }), noir = lam({ color: "#0C0C0C" });
  const b3 = lam({ color: "#9A9A92" });
  for (const x of [-250, -140, -55, 35, 125, 225]) { boite(cote, b3, 26, 9, 10, x, 4.5, -704); boite(cote, noir, 13, 2.0, 0.4, x, 5.6, -698.8); boite(cote, b3, 29, 1.6, 12, x, 9.6, -704); }
}
// Jean's fishing boat in 1940 (seen from its stern), with its mast
const BARQUE = new THREE.Group(); mer.add(BARQUE); BARQUE.visible = false;
{
  const coque = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), lam({ color: "#3E4A52" })); coque.scale.set(1, 0.6, 3.0); coque.position.y = 0.7; BARQUE.add(coque);
  boite(BARQUE, lam({ color: "#5A4A38" }), 2.4, 0.08, 7.6, 0, 0.74, 0); for (const s of [-1, 1]) boite(BARQUE, lam({ color: "#4A3C2E" }), 0.12, 0.3, 7.2, s * 1.2, 0.9, 0);
  cylindre(BARQUE, lam({ color: "#4A3C2E" }), 0.07, 0.08, 6, 0, 3.7, 1.2, 6); boite(BARQUE, lam({ color: "#A89070" }), 0.2, 0.2, 3.2, 0, 2.4, 1.8).rotation.x = 0.15;
}

// ---------------------------------------------------------------- 5 June 1944, 6:00: Jean wakes in the tent (as in v18)
scene("hook", {
  dessin(t) {
    filmer(t, [P(-1, glisse(OEIL_LIT, VERS_ENTREE), t => { etat(); miseTente(t, { lum: 0.6, roles: [[rene, { x: 1.55, y: 0.55, z: 0.95, rx: -Math.PI / 2, ry: 0, expr: ["joie", 0.9] }]] }); })], E("hook") + 0.4);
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

// ---------------------------------------------------------------- June 1940 (a memory, colours drained): the Germans arrive in Jean's harbour
const MERE40 = { x: -11.95, y: 1.8, z: -34.6, ry: 0.2 };
function colonne40(t) {
  const t0 = S("juin1940"), d = Math.max(0, t - t0 - 2.0);
  return allemands.slice(0, 5).map((q, i) => { const r = Math.floor(i / 2), arret = -37 - r * 1.6, z = Math.min(-56 - r * 1.6 + d * 1.15, arret);
    return [q, { x: i % 2 ? -6.0 : -7.4, y: 1.8, z, ry: 0, pose: z < arret ? "marche" : "debout", phase: t * 2.2 + (i % 2) * 0.5, expr: ["neutre", 0] }]; });
}
scene("juin1940", {
  dessin(t) {
    const t0 = S("juin1940"), ti = mot("juin1940", "Ils", 31) - 0.4;
    const mise = t => { etat(); miseMer(t, { moment: "occupation", roles: [...colonne40(t),
      [mere, { ...MERE40, x: -11.7, z: -33.0, ry: 1.2, pose: "brasCroises", expr: ["peur", 0.5] }],
      [villageois[0], { x: -10.6, y: 1.8, z: -20, ry: Math.PI - 0.3, pose: "debout", phase: 1, expr: ["peur", 0.4] }],
      [villageois[2], { x: -11.0, y: 1.8, z: -44, ry: 0.8, pose: "brasCroises", phase: 2, expr: ["colere", 0.3] }],
      [enfants[0], { x: -10.8, y: 1.8, z: -21, ry: Math.PI - 0.5, pose: "debout", phase: 3 }]] }); };
    filmer(t, [
      P(-1, glisse({ pos: [6, 5.5, -6], cible: [-7, 2.6, -44], fov: 50 }, { pos: [4, 5.0, -12], cible: [-7, 2.6, -46], fov: 48 }), mise),
      P(mot("juin1940", "soldats", 25) - 0.5, glisse({ pos: [-9.0, 3.42, -24], cible: [-6.6, 3.0, -48], fov: 46 }, { pos: [-9.2, 3.42, -26], cible: [-6.6, 3.0, -46], fov: 44 }), mise),
      P(ti, glisse({ pos: [-11.3, 3.42, -32.2], cible: [-6.6, 3.1, -42], fov: 52 }, { pos: [-11.4, 3.42, -32.4], cible: [-6.8, 3.1, -40], fov: 50 }), mise),
    ], E("juin1940"));
    souvenir(1);
  },
  texte(t) {
    const t0 = S("juin1940");
    texte("JUIN 1940", CX, 420, ajuste("JUIN 1940", 130), t, t0 + 0.05, { fin: mot("juin1940", "Bretagne", 12) - 0.5 });
    texte("LA BRETAGNE", CX, 420, ajuste("LA BRETAGNE", 110), t, mot("juin1940", "Bretagne", 12) - 0.4, { fin: mot("juin1940", "soldats", 25) - 0.5 });
    texte("LES ALLEMANDS ARRIVENT", CX, 420, ajuste("LES ALLEMANDS ARRIVENT", 72), t, mot("juin1940", "soldats", 25) - 0.4, { fin: mot("juin1940", "Ils", 31) - 0.4 });
    texte("LA FRANCE EST OCCUPÉE", CX, 420, ajuste("LA FRANCE EST OCCUPÉE", 70), t, mot("juin1940", "Ils", 31) - 0.3, { couleur: VERT });
  },
});
scene("papiers", {
  dessin(t) {
    const t0 = S("papiers"), tm = S("maman1940");
    const mise = t => { etat(); miseMer(t, { moment: "occupation", roles: [
      [allemands[0], { x: -10.15, y: 1.8, z: -33.25, ry: -Math.PI / 2, pose: "debout", parle: bouche("papiers", t), tend: 0.7 * va(t, t0 + 0.3, 0.5), expr: ["neutre", 0], regard: [0, -0.05] }],
      [allemands[1], { x: -8.6, y: 1.8, z: -32.4, ry: -Math.PI / 2 - 0.3, pose: "debout", phase: 2 }],
      [mere, { ...MERE40, pose: "debout", parle: bouche("maman1940", t), expr: ["peur", 0.8], regard: [0, 0.05] }]] }); };
    filmer(t, [
      P(-1, glisse({ pos: [-11.75, 3.42, -33.4], cible: [-10.15, 3.3, -33.25], fov: 46 }, { pos: [-11.8, 3.42, -33.45], cible: [-10.15, 3.28, -33.25], fov: 42 }), mise),
      P(tm - 0.15, glisse({ pos: [-11.7, 3.4, -33.3], cible: [-11.95, 3.25, -34.6], fov: 46 }, { pos: [-11.72, 3.4, -33.25], cible: [-11.95, 3.25, -34.6], fov: 42 }), mise),
    ], E("maman1940"));
    souvenir(1);
  },
  texte(t) {
    texte("« VOS PAPIERS,", CX, 400, ajuste("« VOS PAPIERS,", 84), t, S("papiers") + 0.3, { fin: S("maman1940") - 0.1 });
    texte("S'IL VOUS PLAÎT »", CX, 500, ajuste("S'IL VOUS PLAÎT »", 66), t, S("papiers") + 0.7, { fin: S("maman1940") - 0.1, alpha: 0.85 });
  },
});
scene("fuite", {
  dessin(t) {
    const t0 = S("fuite"), tq = mot("fuite", "quai", 28) - 0.5;
    const cam = u => ({ x: lerp(1.0, 14, u), z: lerp(-37, -26, u) });
    const mise = t => {
      const u = clamp((t - t0) / (E("fuite") - t0 + 0.4)), c = cam(u);
      etat({ barque: true }); BARQUE.position.set(c.x + 1.6, 0.05 * Math.sin(t * 1.3), c.z - 1.6); BARQUE.rotation.set(0.02 * Math.sin(t * 0.9), -2.2, 0.03 * Math.sin(t * 1.1));
      miseMer(t, { moment: "fuite", roles: [
        [mere, { x: -3.0, y: 1.8, z: -37, ry: Math.PI / 2 + 0.3, pose: "debout", expr: ["tristesse", 0.9], bras: 0.35 + 0.1 * Math.sin(t * 2), regard: [0, 0.05] }],
        [villageois[2], { x: c.x + 2.3, y: 0.5, z: c.z - 2.4, ry: Math.PI / 2 + 0.9, pose: "assis", phase: 2, expr: ["tristesse", 0.4] }],
        [villageois[3], { x: c.x + 3.4, y: 0.75, z: c.z - 3.6, ry: -2.2 + Math.PI, pose: "debout", phase: 3 }]] });
    };
    filmer(t, [
      P(-1, (u, t) => houle({ pos: [cam(u).x, 2.0, cam(u).z], cible: [-4, 2.9, -37], fov: 54 }, t, 0.25), mise),
      P(tq, (u, t) => { const uu = clamp((t - t0) / (E("fuite") - t0 + 0.4)); return houle({ pos: [cam(uu).x, 2.0, cam(uu).z], cible: [-3.0, 3.1, -37], fov: 22 }, t, 0.12); }, mise),
    ], E("fuite"));
    souvenir(1);
    const f = va(t, E("fuite") - 1.0, 0.9); if (f > 0) { ctx.fillStyle = `rgba(4,5,6,${0.9 * f})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const t0 = S("fuite");
    texte("EN CACHETTE", CX, 420, ajuste("EN CACHETTE", 110), t, mot("fuite", "cachette", 6) - 0.4, { fin: mot("fuite", "Angleterre", 17) - 0.4 });
    texte("VERS L'ANGLETERRE", CX, 420, ajuste("VERS L'ANGLETERRE", 84), t, mot("fuite", "Angleterre", 17) - 0.4, { fin: mot("fuite", "quai", 28) - 0.5 });
    texte("SA MÈRE PLEURE", CX, 420, ajuste("SA MÈRE PLEURE", 92), t, mot("fuite", "quai", 28) - 0.4, { fin: mot("fuite", "Depuis", 34) - 0.4 });
    texte("4 ANS SANS LA REVOIR", CX, 420, ajuste("4 ANS SANS LA REVOIR", 76), t, mot("fuite", "Depuis", 34) - 0.4, { couleur: VERT });
  },
});

// ---------------------------------------------------------------- 1944: the map (as in v18)
scene("contexte", {
  dessin(t) { carte(t, { fleche: 0 }); },
  texte(t) {
    const t0 = S("contexte"), to = mot("contexte", "occupée", 4) - 0.4, ta = mot("contexte", "Angleterre", 6) - 0.4, tk = mot("contexte", "commandos", 9) - 0.4, tn = mot("contexte", "cent", 12) - 0.3, V = CARTE_V();
    texte("5 JUIN 1944", CX, 400, ajuste("5 JUIN 1944", 120), t, t0 + 0.05, { fin: tk - 0.3 });
    texte("LA FRANCE EST OCCUPÉE", CX, 1300, ajuste("LA FRANCE EST OCCUPÉE", 62), t, to, { fin: ta - 0.2 });
    texte("DEPUIS 4 ANS", CX, 1385, 60, t, to + 0.3, { fin: ta - 0.2, alpha: 0.85 });
    const [ex, ey] = V.p([-1.9, 51.25]), [fx, fy] = V.p([-0.3, 48.45]);
    texte("ANGLETERRE", ex, ey, ajuste("ANGLETERRE", 60, 420), t, ta, { fin: tk - 0.2 });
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

// ---------------------------------------------------------------- 5 June, the tent: waking up, the friends (as in v18)
scene("reveil", {
  dessin(t) {
    const t0 = S("reveil"), t1 = S("sergent1"), t2 = S("rene1"), t3 = S("jean1"), t4 = S("rene_baguette");
    const mise = t => { etat(); miseTente(t, { roles: [
      [sergent, t > t0 + 1 ? { x: 0, z: lerp(4.6, 3.2, va(t, t0 + 1, 1.5)), ry: Math.PI - 0.4, pose: t < t0 + 2.5 ? "marche" : "debout", phase: t * 2, parle: bouche("sergent1", t), expr: ["colere", 0.2] } : null],
      [rene, { ...RENE_LIT, parle: bouche("rene1", t) + bouche("rene_baguette", t), expr: t > t4 ? ["joie", 0.8] : ["doute", 0.3], regard: [0.1, 0] }],
      ...copains.slice(0, 4).map((q, i) => [q, { x: (i % 2 ? 1.2 : -1.2), z: -1.8 - Math.floor(i / 2) * 1.8, y: 0.07, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: "assis", phase: i * 1.7 }]),
    ] }); };
    const tt = mot("reveil", "tente", 3) - 0.35;
    filmer(t, [
      P(-1, glisse({ pos: [-14, 1.7, 14], cible: [0, 2.5, -30], fov: 56 }, { pos: [-12, 1.7, 11], cible: [2, 2.4, -30], fov: 54 }), t => { etat(); miseCamp(t, { roles: copains.slice(4, 8).map((q, i) => [q, { x: 4 + i * 0.9 - (t - S("reveil")) * 0.6, z: 3 - i * 1.4, ry: -Math.PI / 2, pose: "marche", phase: t * 2 + i }]) }); }, { apres: t => brumeMatin(t) }),
      P(tt, glisse(VERS_ENTREE, { ...VERS_ENTREE, cible: [0, 1.5, 4.8] }), mise),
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

// ---------------------------------------------------------------- the briefing: the relief model of the beach, then the sergeant's warning
scene("briefing", {
  dessin(t) {
    const t0 = S("briefing"), ts = S("sergent_dur"), tb = mot("briefing", "bunkers", 18) - 0.5;
    const mise = t => { etat(); miseTente(t, { lum: 0.9, roles: [
      [copains[6], { x: 0.05, z: -5.65, ry: 0, pose: ["debout", "pointer", va(t, t0 + 1.0, 0.5) * (1 - va(t, ts - 0.5, 0.5))], phase: 1, expr: ["neutre", 0], regard: [0, 0.35] }],
      [sergent, { x: 0.95, z: -4.3, ry: t < ts - 0.3 ? -2.3 : -0.74, pose: t < ts ? "brasCroises" : "debout", parle: bouche("sergent_dur", t), expr: ["colere", t < ts ? 0.1 : 0.35], phase: 2 }],
      [rene, { x: -0.85, z: -3.9, ry: 2.6, pose: "debout", phase: 3, expr: ["peur", 0.35 * va(t, tb, 1)] }],
      [copains[0], { x: -0.5, z: -3.0, ry: 2.9, pose: "brasCroises", phase: 4 }],
      [copains[1], { x: 0.6, z: -3.2, ry: -2.9, pose: "debout", phase: 5, expr: ["peur", 0.3 * va(t, tb, 1)] }],
    ] }); };
    filmer(t, [
      P(-1, glisse({ pos: [0.1, 1.62, -1.9], cible: [0, 0.95, -5.0], fov: 56 }, { pos: [0.05, 1.6, -2.3], cible: [0, 0.9, -5.0], fov: 54 }), mise),
      P(tb, glisse({ pos: [0.1, 1.3, -4.05], cible: [0, 0.79, -4.95], fov: 40 }, { pos: [0.0, 1.22, -4.15], cible: [0, 0.79, -4.95], fov: 34 }), mise),
      P(ts - 0.15, glisse({ pos: [-0.25, 1.62, -3.0], cible: [0.95, 1.68, -4.3], fov: 44 }, { pos: [-0.2, 1.62, -3.1], cible: [0.95, 1.68, -4.3], fov: 40 }), mise),
    ], E("sergent_dur"));
  },
  texte(t) {
    const t0 = S("briefing"), tb = mot("briefing", "bunkers", 18) - 0.5;
    texte("09:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("briefing", "maquette", 5) - 0.4 });
    texte("LA MAQUETTE DE LA PLAGE", CX, 420, ajuste("LA MAQUETTE DE LA PLAGE", 68), t, mot("briefing", "maquette", 5) - 0.4, { fin: mot("briefing", "Allemands", 9) - 0.3 });
    texte("LES ALLEMANDS ATTENDENT", CX, 420, ajuste("LES ALLEMANDS ATTENDENT", 68), t, mot("briefing", "Allemands", 9) - 0.3, { fin: tb });
    texte("BUNKERS", CX, 380, ajuste("BUNKERS", 96), t, tb + 0.1, { fin: S("sergent_dur") - 0.2 });
    texte("BARBELÉS", CX, 480, ajuste("BARBELÉS", 84), t, mot("briefing", "barbelés", 22) - 0.4, { fin: S("sergent_dur") - 0.2, alpha: 0.85 });
    texte("MINES", CX, 570, ajuste("MINES", 84), t, mot("briefing", "mines", 26) - 0.4, { fin: S("sergent_dur") - 0.2, alpha: 0.85 });
    texte("ON NE S'ARRÊTE JAMAIS", CX, 420, ajuste("ON NE S'ARRÊTE JAMAIS", 70), t, mot("sergent_dur", "jamais", 7) - 0.4, { couleur: VERT });
  },
});

// ---------------------------------------------------------------- the letter "in case I don't come back"
scene("lettre2", {
  dessin(t) {
    const tw = mot("lettre2", "écris", 3) - 0.4;
    const mise = t => { etat(); miseTente(t, { roles: [[rene, { ...RENE_LIT, pose: "assis", regard: [0, 0.3], phase: 3, expr: ["tristesse", 0.3] }], ...copains.slice(0, 2).map((q, i) => [q, { x: (i % 2 ? 1.2 : -1.2), z: -1.8, y: 0.07, ry: (i % 2 ? -1 : 1) * Math.PI / 2, pose: "assis", phase: i }])] }); };
    filmer(t, [P(-1, glisse({ pos: [-1.25, 1.1, 0.1], cible: [-1.0, 0.45, 0.8], fov: 56 }, { pos: [-1.25, 1.08, 0.12], cible: [-1.0, 0.42, 0.8], fov: 52 }), mise, { mains: () => ({ quoi: "vide" }) })], E("lettre2"));
    feuillePapier(t, va(t, tw, 0.6) * (1 - va(t, E("lettre2") - 0.7, 0.5)));
  },
  texte(t) {
    const tw = mot("lettre2", "écris", 3) - 0.4;
    if (t > tw && t < E("lettre2") - 0.3) {
      const y0 = 470;
      ligneEcrite("Ma chère maman,", y0, t, tw + 0.2, 24, { taille: 58 });
      ligneEcrite("demain, je rentre", y0 + 148, t, tw + 0.9, 24);
      ligneEcrite("en France.", y0 + 222, t, tw + 1.7, 22);
      ligneEcrite("Si je ne reviens pas,", y0 + 296, t, tw + 2.4, 24);
      ligneEcrite("sache que je t'aime.", y0 + 370, t, tw + 3.4, 24);
      ligneEcrite("Ton Jean", y0 + 444, t, tw + 4.4, 16, { taille: 60 });
    }
  },
});

// ---------------------------------------------------------------- the afternoon: the harbour, the fleet (as in v18)
scene("port", {
  dessin(t) {
    const t0 = S("port"), t2 = S("rene2");
    const file = t => copains.map((q, i) => { const d = Math.max(0, (t - t0) * 1.1 - i * 0.9); const z = 7 - d; return [q, z > -5.6 ? { x: -4.3, y: QUAI_Y, z, ry: Math.PI, pose: "marche", phase: t * 2 + i } : { x: -4.3 + Math.min(4.5, (-5.6 - z)) * 0.95, y: QUAI_Y + Math.min(0.8, (-5.6 - z) * 0.18), z: -6, ry: Math.PI / 2, pose: "marche", phase: t * 2 + i }]; });
    const mise = t => { etat(); miseMer(t, { moment: "port", roles: [
      [rene, { x: -5.6, y: QUAI_Y, z: 4.2, ry: -0.55, pose: "debout", parle: bouche("rene2", t), expr: ["joie", 0.6 * va(t, t2, 0.4)], regard: [0.4, -0.2] }],
      [sergent, { x: -3.8, y: QUAI_Y, z: -3.6, ry: 0.4, pose: "debout" }],
      ...file(t),
    ] }); };
    filmer(t, [
      P(-1, glisse({ pos: [-7.5, 3.3, 9], cible: [12, 4, -40], fov: 56 }, { pos: [-7.2, 3.3, 8], cible: [30, 8, -60], fov: 56 }), mise),
      P(t2 - 0.15, glisse({ pos: [-6.6, 3.2, 6.0], cible: [-5.6, 2.95, 4.2], fov: 40 }, { pos: [-6.6, 3.2, 5.8], cible: [-5.6, 2.95, 4.2], fov: 38 }), mise),
    ], E("rene2"));
  },
  texte(t) {
    const t0 = S("port");
    texte("16:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("port", "navires", 9) - 0.4 });
    texte("DES NAVIRES", CX, 400, ajuste("DES NAVIRES", 110), t, mot("port", "navires", 9) - 0.4, { fin: S("rene2") - 0.2 });
    texte("À PERTE DE VUE", CX, 510, ajuste("À PERTE DE VUE", 72), t, mot("port", "perte", 11) - 0.4, { fin: S("rene2") - 0.2, alpha: 0.85 });
  },
});

// ---------------------------------------------------------------- the night crossing (as in v18, without the sergeant's line)
scene("nuit", {
  dessin(t) {
    const tq = S("silence_nuit"), t3 = S("rene3"), t4 = S("jean2");
    const mise = t => { etat(); miseMer(t, { moment: "nuit", roles: [
      [rene, { x: -0.5, y: PONT_Y, z: -14.4, ry: Math.PI / 2 - 0.3, pose: "assis", parle: bouche("rene3", t), expr: ["peur", 0.5], regard: [0.2, 0] }],
      [sergent, { x: 0.3, y: PONT_Y, z: -9.5, ry: Math.PI, pose: "debout" }],
      ...PONT_ROLES(t, true),
    ] }); };
    filmer(t, [
      P(-1, (u, t) => houle(glisse({ pos: [0.8, 4.0, -6], cible: [0.2, 3.4, -40], fov: 60 }, { pos: [0.8, 4.0, -12], cible: [0.2, 3.4, -40], fov: 60 })(u), t), mise),
      P(tq - 0.15, (u, t) => houle(glisse({ pos: [0.8, PONT_Y + 1.15, -14], cible: [6, 3.0, -2], fov: 56 }, { pos: [0.8, PONT_Y + 1.15, -14], cible: [-6, 3.0, -2], fov: 56 })(u), t), mise),
      P(t3 - 0.15, (u, t) => houle({ pos: [0.7, PONT_Y + 1.15, -14.1], cible: [-0.5, PONT_Y + 1.05, -14.4], fov: 40 }, t, 0.5), mise),
      P(t4 - 0.1, (u, t) => houle(glisse(ASSIS_PONT, { ...ASSIS_PONT, cible: [0.2, 3.0, -60] })(u), t), mise),
    ], E("jean2"));
  },
  texte(t) {
    const t0 = S("nuit");
    texte("23:00", CX, 420, 150, t, t0 + 0.05, { fin: mot("nuit", "agitée", 6) - 0.4 });
    texte("LA MER EST AGITÉE", CX, 420, ajuste("LA MER EST AGITÉE", 80), t, mot("nuit", "agitée", 6) - 0.4, { fin: S("silence_nuit") - 0.2 });
    texte("LE MAL DE MER", CX, 1300, ajuste("LE MAL DE MER", 80), t, mot("nuit", "mal", 15) - 0.4, { fin: S("silence_nuit") - 0.2, couleur: VERT });
    texte("PERSONNE NE PARLE", CX, 420, ajuste("PERSONNE NE PARLE", 80), t, S("silence_nuit") + 0.05, { fin: S("rene3") - 0.2 });
  },
});

// ---------------------------------------------------------------- dawn: the coast, then the bunkers and the shells falling into the sea
scene("aube", {
  dessin(t) {
    const t0 = S("aube"), tc = mot("aube", "côte", 14) - 0.8, t4 = S("rene4"), tk = S("cote"), to = mot("cote", "obus", 10) - 0.5, tt = mot("cote", "tremble", 22) - 0.6, ts = S("sergent_aube");
    const peur = va(t, to, 1.5);
    const mise = t => { etat(); miseMer(t, { moment: "aube", gerbes: t > to, roles: [
      [rene, { x: -0.5, y: PONT_Y, z: -18.6, ry: Math.PI - 0.4, pose: "debout", parle: bouche("rene4", t), expr: t > to ? ["peur", 0.6] : ["joie", 0.5 * va(t, t4, 0.5)], regard: [0, 0.1] }],
      [sergent, { x: 1.5, y: PONT_Y, z: -15, ry: Math.PI - 0.3, pose: "debout", parle: bouche("sergent_aube", t), expr: ["colere", 0.2 * peur] }],
      ...PONT_ROLES(t, false).map(([q, o], i) => [q, { ...o, pose: t > to && i % 3 === 0 ? "teteBaissee" : "debout", ry: Math.PI + (i % 3 - 1) * 0.2, expr: ["peur", 0.5 * peur] }]),
    ] }); };
    filmer(t, [
      P(-1, (u, t) => houle(glisse({ pos: [0.6, 4.0, -12], cible: [0, 6, -200], fov: 60 }, { pos: [0.6, 4.0, -17], cible: [0, 8, -500], fov: 50 })(u), t, 0.5), mise),
      P(tc, (u, t) => houle(glisse({ pos: [0.6, 4.0, -19], cible: [0, 9, -560], fov: 28 }, { pos: [0.6, 4.0, -19], cible: [0, 9, -560], fov: 22 })(u), t, 0.25), mise),
      P(t4 - 0.15, (u, t) => houle({ pos: [0.6, 4.0, -17], cible: [-0.5, 3.9, -18.6], fov: 40 }, t, 0.3), mise),
      P(tk - 0.15, (u, t) => houle(glisse({ pos: [0.6, 4.0, -19], cible: [-60, 6, -700], fov: 14 }, { pos: [0.6, 4.0, -19], cible: [60, 6, -700], fov: 14 })(u), t, 0.15), mise),
      P(to, (u, t) => secousse(houle(glisse({ pos: [0.6, 4.0, -15], cible: [-10, 5, -120], fov: 62 }, { pos: [0.6, 4.0, -16], cible: [12, 5, -120], fov: 62 })(u), t, 0.4), t, 0.4), mise),
      P(tt, (u, t) => secousse(houle({ pos: [0.6, 3.9, -12.5], cible: [0, 3.2, -20], fov: 58 }, t, 0.5), t, 0.9 - 0.6 * u), mise),
      P(ts - 0.15, (u, t) => houle({ pos: [0.6, 4.0, -17.5], cible: [1.5, 4.0, -15], fov: 44 }, t, 0.3), mise),
    ], E("sergent_aube"));
  },
  texte(t) {
    const t0 = S("aube"), tc = mot("aube", "côte", 14) - 0.6;
    texte("6 JUIN · 05:30", CX, 420, ajuste("6 JUIN · 05:30", 110), t, t0 + 0.05, { fin: tc - 0.3 });
    texte("LA NORMANDIE", CX, 420, ajuste("LA NORMANDIE", 110), t, tc, { couleur: VERT, fin: S("rene4") - 0.2 });
    texte("C'EST CHEZ NOUS", CX, 420, ajuste("C'EST CHEZ NOUS", 96), t, mot("rene4", "chez", 2) - 0.4, { fin: S("cote") - 0.2 });
    texte("LES BUNKERS ALLEMANDS", CX, 420, ajuste("LES BUNKERS ALLEMANDS", 72), t, mot("cote", "bunkers", 6) - 0.4, { fin: mot("cote", "obus", 10) - 0.5 });
    texte("DES OBUS", CX, 400, ajuste("DES OBUS", 110), t, mot("cote", "obus", 10) - 0.4, { fin: mot("cote", "tremble", 22) - 0.6 });
    texte("TOMBENT DANS LA MER", CX, 510, ajuste("TOMBENT DANS LA MER", 66), t, mot("cote", "tombent", 11) - 0.3, { fin: mot("cote", "tremble", 22) - 0.6, alpha: 0.85 });
    texte("LA PEUR", CX, 420, ajuste("LA PEUR", 120), t, mot("cote", "cœur", 26) - 0.4, { couleur: VERT, fin: S("sergent_aube") - 0.2 });
  },
});

// ---------------------------------------------------------------- 7:30: down the gangway, into the cold water. A comrade falls (no blood, no weapon).
scene("assaut", {
  dessin(t) {
    const t0 = S("assaut"), tg = mot("assaut", "glacée", 9) - 0.6, tf = mot("assaut", "tombe", 22) - 0.4, ta = mot("assaut", "avancer", 30) - 1.0, zc = -27.0 - (tf - tg) * 0.7;
    const eau = t => copains.map((q, i) => {
      if (q === copains[2]) {
        const k = va(t, tf, 0.8), z = -27.0 - Math.max(0, Math.min(t, tf) - tg) * 0.7;
        return [q, { x: 2.0, y: lerp(-0.85, -0.25, k), z, ry: Math.PI + 0.1, rx: k * Math.PI / 2, pose: k > 0 ? "debout" : "marche", phase: t * 1.4, expr: ["peur", 0.6] }];
      }
      const z = -24.5 - i * 0.9 - Math.max(0, t - tg + 0.5) * (0.65 + 0.05 * (i % 3));
      return [q, z < -23 ? { x: (i % 2 ? 1 : -1) * (0.8 + (i % 4) * 0.9), y: -0.85, z, ry: Math.PI + (i % 3 - 1) * 0.12, pose: "marche", phase: t * 1.4 + i, expr: ["peur", 0.4] } : null];
    });
    const mise = t => { etat(); miseMer(t, { moment: "plage", passerelles: va(t, t0 + 0.4, 2.8), gerbes: true, gerbesO: { dz: 10, echelle: 0.7 }, roles: t < tg ? PONT_ROLES(t, false).map(([q, o], i) => [q, { ...o, pose: "debout", x: (i % 2 ? 0.9 : -0.9), z: -16 + Math.floor(i / 2) * 1.2, ry: Math.PI, expr: ["peur", 0.5] }]) : [...eau(t), [sergent, { x: -1.6, y: -0.85, z: -26.5 - Math.max(0, t - tg) * 0.7, ry: Math.PI, pose: "marche", phase: t * 1.4 + 3 }]] }); };
    filmer(t, [
      P(-1, (u, t) => secousse(houle(glisse({ pos: [0.2, 4.0, -12], cible: [0, 2.2, -80], fov: 60 }, { pos: [0.2, 4.0, -18.5], cible: [0, 1.6, -60], fov: 60 })(u), t, 0.3), t, 0.3), mise),
      P(tg, (u, t) => { const c = glisse({ pos: [0.6, 0.78, -24.0], cible: [0, 1.0, -70], fov: 62 }, { pos: [0.7, 0.82, zc + 2.6], cible: [0.4, 1.0, -70], fov: 60 })(u); return secousse({ ...c, pos: [c.pos[0] + 0.05 * Math.sin(t * 5), c.pos[1] + 0.06 * Math.sin(t * 2.6), c.pos[2]] }, t, 0.35); }, mise),
      P(tf - 0.2, (u, t) => secousse(glisse({ pos: [0.7, 0.85, zc + 2.4], cible: [2.0, 0.7, zc], fov: 54 }, { pos: [0.7, 0.82, zc + 2.3], cible: [2.0, 0.25, zc - 0.4], fov: 52 })(u), t, 0.25), mise),
      P(ta, (u, t) => { const c = glisse({ pos: [0.7, 0.82, zc + 2.2], cible: [1.6, 0.6, -60], fov: 60 }, { pos: [0.4, 0.95, zc - 3.5], cible: [0.5, 1.4, -90], fov: 60 })(u); return secousse({ ...c, pos: [c.pos[0] + 0.05 * Math.sin(t * 5), c.pos[1] + 0.06 * Math.sin(t * 2.6), c.pos[2]] }, t, 0.3); }, mise),
    ], E("assaut"));
    const f = va(t, E("assaut") - 1.2, 1.1); if (f > 0) { ctx.fillStyle = `rgba(4,5,6,${0.95 * f})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const t0 = S("assaut");
    texte("07:30", CX, 420, 150, t, t0 + 0.05, { fin: mot("assaut", "glacée", 9) - 0.6 });
    texte("L'EAU GLACÉE", CX, 420, ajuste("L'EAU GLACÉE", 110), t, mot("assaut", "glacée", 9) - 0.4, { fin: mot("assaut", "bruit", 15) - 0.4 });
    texte("LE BRUIT", CX, 420, ajuste("LE BRUIT", 120), t, mot("assaut", "bruit", 15) - 0.3, { fin: mot("assaut", "tombe", 22) - 0.6 });
    texte("UN CAMARADE TOMBE", CX, 420, ajuste("UN CAMARADE TOMBE", 76), t, mot("assaut", "tombe", 22) - 0.3, { fin: mot("assaut", "avancer", 30) - 1.0 });
    texte("IL FAUT AVANCER", CX, 420, ajuste("IL FAUT AVANCER", 90), t, mot("assaut", "avancer", 30) - 0.6, { couleur: VERT });
  },
});

// ---------------------------------------------------------------- the evening: the wounded on the sand. 1 in 4.
scene("fin", {
  dessin(t) {
    const tq = phrase("fin", 2).start, ts = phrase("fin", 3).start;
    const mise = t => { etat({ blesses: [1, 1, 1] }); miseMer(t, { moment: "soir", roles: [
      ...[rene, ...copains.slice(0, 5)].map((q, i) => [q, { x: -7 + i * 2.2 + (i % 2) * 0.3, y: 0.3, z: -94.8, ry: 0.15 * (i % 3 - 1), pose: i === 3 ? "teteBaissee" : "assis", phase: i * 1.7, expr: ["tristesse", 0.5] }]),
      allonger(copains[6], CIVIERES[0], t, { x: 4.4, y: 0.32, z: -87.2, ry: 1.2, expr: ["tristesse", 0.7] }), allonger(copains[7], CIVIERES[1], t, { x: 7.4, y: 0.32, z: -88.6, ry: 1.6, expr: ["peur", 0.4], phase: 2 }),
      [copains[5], { x: 5.9, y: 0.3, z: -86.4, ry: -2.6, pose: "teteBaissee", phase: 4, expr: ["tristesse", 0.6] }]] }); };
    filmer(t, [
      P(-1, glisse({ pos: [2.6, 1.62, -78], cible: [5.5, 0.6, -89], fov: 54 }, { pos: [2.2, 1.62, -80], cible: [3, 1.0, -94], fov: 54 }), mise),
      P(phrase("fin", 1).start - 0.2, glisse({ pos: [2.2, 1.62, -80], cible: [-2, 1.2, -95], fov: 54 }, { pos: [1.8, 1.7, -78], cible: [-4, 1.4, -95], fov: 56 }), mise),
    ], EP.DUREE);
    const f = va(t, tq - 1.0, 1.0); if (f > 0) { ctx.fillStyle = `rgba(4,5,6,${0.85 * f})`; ctx.fillRect(0, 0, W, H); }
  },
  texte(t) {
    const t0 = S("fin"), t1 = phrase("fin", 1).start, tq = phrase("fin", 2).start, ts = phrase("fin", 3).start;
    texte("6 JUIN 1944", CX, 400, ajuste("6 JUIN 1944", 120), t, t0 + 0.05, { fin: t1 - 0.2 });
    texte("177 COMMANDOS FRANÇAIS", CX, 520, ajuste("177 COMMANDOS FRANÇAIS", 64), t, mot("fin", "commandos", 5) - 0.4, { fin: t1 - 0.2, couleur: VERT });
    texte("LE SOIR :", CX, 380, ajuste("LE SOIR :", 84), t, t1, { fin: tq - 0.4, alpha: 0.85 });
    texte("1 SUR 4", CX, 500, ajuste("1 SUR 4", 140), t, mot("fin", "quatre", 11) - 0.5, { fin: tq - 0.4 });
    texte("TUÉ OU BLESSÉ", CX, 640, ajuste("TUÉ OU BLESSÉ", 90), t, mot("fin", "tué", 13) - 0.4, { fin: tq - 0.4 });
    texte("J'ÉTAIS VIVANT", CX, 720, ajuste("J'ÉTAIS VIVANT", 100), t, tq, { couleur: VERT, fin: ts - 0.3 });
    texte("À SUIVRE…", CX, 720, ajuste("À SUIVRE…", 110), t, ts, { couleur: VERT });
    texte("TU VEUX LA SUITE ?", CX, 860, ajuste("TU VEUX LA SUITE ?", 80), t, mot("fin", "ensuite", 28) - 0.6);
  },
});

// ---------------------------------------------------------------- interface: the date at the top (log book)
const HEURES = () => [[S("juin1940"), "JUIN 1940"], [S("contexte"), "5 JUIN 1944"], [S("reveil"), "5 JUIN 1944 — 06:00"], [S("briefing"), "5 JUIN 1944 — 09:00"], [S("port"), "5 JUIN 1944 — 16:00"], [S("nuit"), "5 JUIN 1944 — 23:00"], [S("aube"), "6 JUIN 1944 — 05:30"], [S("assaut"), "6 JUIN 1944 — 07:30"], [S("fin"), "6 JUIN 1944 — SOIR"], [phrase("fin", 3).start - 0.5, null]];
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
const IDS = ["hook", "juin1940", "papiers", "maman1940", "fuite", "contexte", "debarquement", "reveil", "sergent1", "rene1", "jean1", "rene_baguette", "jean_rire", "briefing", "sergent_dur", "lettre2", "port", "rene2", "nuit", "silence_nuit", "rene3", "jean2", "aube", "rene4", "cote", "sergent_aube", "assaut", "fin"];
lancer({
  accent: VERT, boite: "#4A4636", motsCles: ["débarqu", "normandie", "france", "manche", "commando", "kieffer", "allemands", "bunkers", "mines", "obus", "juin", "baguette", "maman", "mère", "bretagne", "vivant"],
  carteMots: 3, carteMax: 15,
  decors: { maman1940: "papiers", sergent1: "reveil", rene1: "reveil", jean1: "reveil", rene_baguette: "reveil", jean_rire: "reveil", sergent_dur: "briefing", rene2: "port", silence_nuit: "nuit", rene3: "nuit", jean2: "nuit", rene4: "aube", cote: "aube", sergent_aube: "aube" },
  flou: 2, grain: 0.035,
  mention: [ZONE.x0, 240, "left"],
  mentions: Object.fromEntries(IDS.map(id => [id, ["contexte", "debarquement"].includes(id) ? "ILLUSTRATION" : "RECONSTITUTION"])),
  sources: { titre: "SOURCES", duree: 6, lignes: ["Ministère des Armées, « Les Français du 6 juin 1944 », Chemins de mémoire.", "Préfecture du Calvados, « Le 1er bataillon de fusiliers marins commandos ».", "Jean, sa mère, René, le sergent et les soldats allemands sont inventés. Voix : ElevenLabs.", "Images d'illustration."] },
  interface(t) { journal(t); },
  musique: () => ({ style: "dark", root: 38, room: true }),
  silences: () => [[phrase("fin", 1).end + 0.08, phrase("fin", 2).start - 0.08, 1.6]],
  sons() {
    EP.ORDRE.forEach((id, i) => { if (i && decorDe(id) !== decorDe(EP.ORDRE[i - 1])) sfx(S(id) - 0.25, "swish", { gain: 0.1 }); });
    sfx(S("juin1940") - 0.2, "mer", { dur: +(E("maman1940") - S("juin1940") + 0.2).toFixed(2), gain: 0.3 });
    sfx(S("juin1940") + 0.5, "moteur", { dur: 5.0, gain: 0.22 });
    for (let x = S("juin1940") + 2.0; x < E("juin1940") - 0.3; x += 0.5) sfx(+x.toFixed(2), "step", { gain: 0.1 });
    sfx(S("fuite") - 0.2, "mer", { dur: +(E("fuite") - S("fuite") + 0.2).toFixed(2), gain: 0.45 });
    sfx(S("reveil"), "oiseaux", { dur: +(E("jean_rire") - S("reveil")).toFixed(2), gain: 0.5 });
    sfx(mot("lettre2", "écris", 3) - 0.4, "paper", { gain: 0.2 }); sfx(mot("lettre2", "écris", 3) - 0.1, "scribble", { dur: 4.0, gain: 0.22 });
    sfx(S("port") - 0.2, "mer", { dur: +(E("rene2") - S("port") + 0.3).toFixed(2), gain: 0.4 });
    sfx(S("port") - 0.2, "oiseaux", { dur: +(E("rene2") - S("port") + 0.3).toFixed(2), gain: 0.35 });
    for (let x = S("port") + 0.3; x < S("rene2") - 0.3; x += 0.55) sfx(+x.toFixed(2), "step", { gain: 0.08 });
    sfx(S("nuit") - 0.2, "mer", { dur: +(E("sergent_aube") - S("nuit") + 0.3).toFixed(2), gain: 0.55 });
    sfx(S("nuit") - 0.2, "moteur", { dur: +(E("sergent_aube") - S("nuit") + 0.3).toFixed(2), gain: 0.5 });
    const to = mot("cote", "obus", 10) - 0.5;
    sfx(to, "rumble", { dur: +(E("assaut") - to).toFixed(2), gain: 0.16 });
    for (let x = to + 0.3, k = 0; x < E("assaut") - 1.5; x += 2.3 + (k++ % 3) * 0.7) sfx(+x.toFixed(2), "impact_deep", { gain: 0.1 });
    sfx(S("assaut") - 0.2, "mer", { dur: +(E("assaut") - S("assaut") + 0.2).toFixed(2), gain: 0.55 });
    sfx(mot("assaut", "tombe", 22) - 0.4, "heartbeat", { dur: 4.0, gain: 0.3 });
    sfx(S("fin") - 0.2, "mer", { dur: +(phrase("fin", 1).end - S("fin") + 0.5).toFixed(2), gain: 0.3 });
  },
  voix: { bed: 0.18, duck: 0.65 },
});
