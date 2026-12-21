// « Goku contre Saitama » — a 45-second fan fight in anime style, vertical. Cel-shaded 3D figures with ink outlines
// (toon shading + screen-space hull), painted golden-hour sky, and every anime effect drawn in 2D over the projected
// 3D positions: auras behind the figures, speed lines, shockwaves, dust, the Kamehameha. Goku goes through his forms
// (Kaioken, SSJ, SSJ2, SSJ3, God, Blue, Ultra Instinct) and wins; nobody is hurt (hits become shockwaves and dust).
import * as THREE from "three";
import { creerStudio } from "../lib/studio3d.js";

const TAU = Math.PI * 2, PI = Math.PI;
const DUREE = 45;
const ZONE = { x0: 70, x1: 930, y0: 130, y1: 1670 };
const st = creerStudio({ antialias: true });
st.camera.far = 4000; st.camera.near = 0.05;
st.sol.visible = false; st.gl.shadowMap.enabled = false; st.key.castShadow = false;
st.gl.setClearColor(0x000000, 0);
st.scene.fog = new THREE.Fog("#F0B27A", 60, 260);

// ---------------------------------------------------------------- toon materials and ink outlines
const RAMPE = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
RAMPE.minFilter = RAMPE.magFilter = THREE.NearestFilter; RAMPE.needsUpdate = true;
const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: RAMPE, ...o });
const TRAIT = { px: { value: 3.2 }, res: { value: new THREE.Vector2(1080, 1920) } };
function encre(couleur = "#1A1220") {
  const m = new THREE.MeshBasicMaterial({ color: couleur, side: THREE.BackSide, fog: false });
  m.onBeforeCompile = s => {
    s.uniforms.uPx = TRAIT.px; s.uniforms.uRes = TRAIT.res;
    s.vertexShader = "uniform float uPx;\nuniform vec2 uRes;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec3 nV = normalize(normalMatrix * normal);
      vec4 nC = projectionMatrix * vec4(nV, 0.0);
      float l = length(nC.xy);
      vec2 d = l > 1e-5 ? nC.xy / l : vec2(0.0);
      gl_Position.xy += d * uPx * gl_Position.w * 2.0 / uRes;`);
  };
  return m;
}
const ENCRE = encre();
/** A toon mesh with its ink outline (the outline is a child sharing the geometry). */
function piece(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], ech = [1, 1, 1], trait = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...ech); parent.add(m);
  if (trait) m.add(new THREE.Mesh(geo, ENCRE));
  return m;
}
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
const sphere = r => new THREE.SphereGeometry(r, 28, 20);
function toile(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------------------------------------------------------------- lights: warm golden-hour key, orange rim
st.ciel.intensity = 1.25; st.ciel.color.set("#FFF0DC"); st.ciel.groundColor.set("#9A6A4A");
st.key.intensity = 2.1; st.key.color.set("#FFE2B8"); st.key.position.set(-14, 22, 26); st.key.target.position.set(0, 1, 0);
st.contre.intensity = 1.5; st.contre.color.set("#FFB070"); st.contre.position.set(18, 9, -24);

// ---------------------------------------------------------------- the wasteland: painted sky, mesas, rocks, the boulder
const decor = new THREE.Group(); st.scene.add(decor);
const ciel = toile(4096, 2048, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h * 0.5);
  g.addColorStop(0, "#2E3C7E"); g.addColorStop(0.45, "#6A5E9E"); g.addColorStop(0.72, "#E0907A"); g.addColorStop(0.9, "#FFC48A"); g.addColorStop(1, "#FFE0AA");
  x.fillStyle = g; x.fillRect(0, 0, w, h * 0.5); x.fillStyle = "#FFE0AA"; x.fillRect(0, h * 0.5, w, h * 0.5);
  const sx = w * 0.62, sy = h * 0.485, sg = x.createRadialGradient(sx, sy, 6, sx, sy, 300);
  sg.addColorStop(0, "rgba(255,252,232,1)"); sg.addColorStop(0.08, "rgba(255,244,200,.95)"); sg.addColorStop(0.35, "rgba(255,206,140,.35)"); sg.addColorStop(1, "rgba(255,190,120,0)");
  x.fillStyle = sg; x.fillRect(sx - 320, sy - 320, 640, 640);
  // anime sunset clouds: soft painted streaks high above the horizon, warm lit top, violet underside
  const r = rng(12);
  x.filter = "blur(5px)";
  for (let i = 0; i < 46; i++) {
    const cy = h * (0.24 + r() * 0.2), cx = r() * w, L = 140 + r() * 420, th = 10 + r() * 26;
    x.fillStyle = "rgba(160,110,160,.42)"; x.beginPath(); x.ellipse(cx, cy + th * 0.45, L, th * 0.9, 0, 0, TAU); x.fill();
    x.fillStyle = "rgba(255,200,170,.55)"; x.beginPath(); x.ellipse(cx - L * 0.08, cy, L * 0.85, th * 0.75, 0, 0, TAU); x.fill();
    x.fillStyle = "rgba(255,240,215,.5)"; x.beginPath(); x.ellipse(cx - L * 0.2, cy - th * 0.3, L * 0.45, th * 0.35, 0, 0, TAU); x.fill();
  }
  x.filter = "none";
});
const dome = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, fog: false, depthWrite: false }));
dome.rotation.y = 0.9; dome.renderOrder = -10; decor.add(dome);
const sable = toile(512, 512, (x, w, h) => {
  x.fillStyle = "#D8955E"; x.fillRect(0, 0, w, h); const r = rng(4);
  for (let i = 0; i < 260; i++) { x.fillStyle = r() > 0.5 ? "rgba(190,118,70,.55)" : "rgba(236,176,118,.55)"; x.beginPath(); x.ellipse(r() * w, r() * h, 6 + r() * 30, 3 + r() * 12, r() * PI, 0, TAU); x.fill(); }
  x.strokeStyle = "rgba(140,80,50,.45)"; x.lineWidth = 2;
  for (let i = 0; i < 14; i++) { x.beginPath(); let a = r() * w, b = r() * h; x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 60; b += (r() - 0.5) * 60; x.lineTo(a, b); } x.stroke(); }
});
sable.wrapS = sable.wrapT = THREE.RepeatWrapping; sable.repeat.set(70, 70);
const sol = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), toon("#FFFFFF", { map: sable })); sol.rotation.x = -PI / 2; decor.add(sol);
{ const r = rng(31);
  for (let i = 0; i < 22; i++) {
    const a = r() * TAU, d = 45 + r() * 150, hgt = 10 + r() * 28, rad = 6 + r() * 16;
    const m = piece(decor, new THREE.CylinderGeometry(rad * 0.8, rad, hgt, 7), [toon("#B8603A"), toon("#E8A066"), toon("#B8603A")], [Math.cos(a) * d, hgt / 2, Math.sin(a) * d], [0, r() * TAU, 0]);
    m.children[0].material = ENCRE;
  }
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = 3.5 + r() * 30, s = 0.08 + r() * 0.45;
    if (Math.sin(a) * d > 1.5 && Math.abs(Math.cos(a) * d) < 9) continue;
    piece(decor, new THREE.DodecahedronGeometry(s, 0), toon(r() > 0.5 ? "#9A6A50" : "#B07A5A"), [Math.cos(a) * d, s * 0.4, Math.sin(a) * d], [r(), r(), r()], [1, 0.7, 1]);
  }
}
const ROCHER = { x: 0, z: -2.6, h: 0.78 };
piece(decor, new THREE.DodecahedronGeometry(0.9, 1), toon("#A07A62"), [ROCHER.x, 0.32, ROCHER.z], [0.2, 0.5, 0], [1.45, 0.52, 1.15]);
// pebbles that float up around Goku in SSJ3
const cailloux = Array.from({ length: 12 }, (_, i) => piece(decor, new THREE.DodecahedronGeometry(0.05 + (i % 4) * 0.025, 0), toon("#9A6A50"), [0, 0, 0], [i, i * 2, 0]));

// ---------------------------------------------------------------- faces (painted on the front of the head sphere)
const VIS = {};
// u = 0.25 of a SphereGeometry is its +z front; the canvas is 512 x 256, the face centred at x = 128, y = 128
function visage(cle, peau, f) {
  if (!VIS[cle]) VIS[cle] = toile(1024, 512, (x, w, h) => { x.fillStyle = peau; x.fillRect(0, 0, w, h); x.lineCap = "round"; x.lineJoin = "round"; x.save(); x.scale(2, 2); x.translate(128, 128); x.scale(1.3, 1.3); x.translate(-128, -123); f(x); x.restore(); });
  return VIS[cle];
}
const NOIR = "#16121C";
function oeilAnime(x, cx, cy, s, iris, o = {}) {   // s: +1 left eye (screen right), -1 right eye
  x.save(); x.translate(cx, cy); x.scale(s, 1);
  if (o.ferme) { x.strokeStyle = NOIR; x.lineWidth = 4; x.beginPath(); x.moveTo(-11, 0); x.quadraticCurveTo(0, o.rire ? -8 : 4, 11, 0); x.stroke(); x.restore(); return; }
  x.fillStyle = "#FFFFFF"; x.beginPath(); x.moveTo(-12, -6); x.lineTo(11, -9); x.quadraticCurveTo(14, 2, 8, 9); x.lineTo(-10, 8); x.quadraticCurveTo(-14, 2, -12, -6); x.fill();
  x.fillStyle = iris; x.beginPath(); x.ellipse(o.regard ?? -2, 0, 6.5, 8.5, 0, 0, TAU); x.fill();
  x.fillStyle = "rgba(0,0,0,.55)"; x.beginPath(); x.ellipse((o.regard ?? -2), 1, 3, 4.5, 0, 0, TAU); x.fill();
  x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc((o.regard ?? -2) + 2, -3, 2.2, 0, TAU); x.fill();
  x.strokeStyle = NOIR; x.lineWidth = 4; x.beginPath(); x.moveTo(-14, -5); x.lineTo(12, -10); x.lineTo(15, -4); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.moveTo(-10, 9); x.lineTo(8, 10); x.stroke();
  x.restore();
}
function sourcil(x, cx, cy, s, colere, couleur = NOIR) {
  x.save(); x.translate(cx, cy); x.scale(s, 1); x.fillStyle = couleur;
  x.beginPath(); x.moveTo(-15, colere ? 6 : 1); x.lineTo(14, colere ? -5 : -4); x.lineTo(14, colere ? -1 : 0); x.lineTo(-14, colere ? 9 : 4); x.fill(); x.restore();
}
const PEAU_G = "#F5C59C", PEAU_S = "#F7D2B2";
function visageGoku(bouche, iris, o = {}) {
  return visage(`g-${bouche}-${iris}-${o.brows ?? 1}-${o.ferme ? 1 : 0}`, PEAU_G, x => {
    const y = 126;
    oeilAnime(x, 128 + 22, y, 1, iris, o); oeilAnime(x, 128 - 22, y, -1, iris, o);
    if (o.brows ?? 1) { sourcil(x, 128 + 22, y - 18, 1, bouche !== "sourire" && bouche !== "rire"); sourcil(x, 128 - 22, y - 18, -1, bouche !== "sourire" && bouche !== "rire"); }
    else { x.strokeStyle = "rgba(120,70,50,.6)"; x.lineWidth = 2; x.beginPath(); x.moveTo(110, y - 20); x.lineTo(118, y - 14); x.moveTo(146, y - 20); x.lineTo(138, y - 14); x.stroke(); }
    x.strokeStyle = "rgba(150,90,60,.8)"; x.lineWidth = 2; x.beginPath(); x.moveTo(128, y + 10); x.lineTo(125, y + 22); x.lineTo(129, y + 23); x.stroke();
    x.fillStyle = NOIR; x.strokeStyle = NOIR; x.lineWidth = 3.5;
    if (bouche === "sourire") { x.fillStyle = "#FFFFFF"; x.beginPath(); x.moveTo(112, y + 34); x.quadraticCurveTo(128, y + 50, 145, y + 32); x.closePath(); x.fill(); x.stroke(); }
    else if (bouche === "rire") { x.fillStyle = "#7A2030"; x.beginPath(); x.moveTo(110, y + 32); x.quadraticCurveTo(128, y + 62, 146, y + 32); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#E86A6A"; x.beginPath(); x.ellipse(128, y + 45, 8, 4, 0, 0, TAU); x.fill(); }
    else if (bouche === "cri") { x.fillStyle = "#5A1424"; x.beginPath(); x.moveTo(114, y + 30); x.lineTo(142, y + 30); x.quadraticCurveTo(140, y + 58, 128, y + 60); x.quadraticCurveTo(116, y + 58, 114, y + 30); x.fill(); x.stroke(); x.fillStyle = "#FFFFFF"; x.fillRect(116, y + 31, 24, 5); }
    else if (bouche === "calme") { x.beginPath(); x.moveTo(119, y + 38); x.lineTo(137, y + 38); x.stroke(); }
    else { x.beginPath(); x.moveTo(116, y + 40); x.quadraticCurveTo(128, y + 35, 140, y + 40); x.stroke(); }
  });
}
function visageSaitama(type) {
  return visage(`s-${type}`, PEAU_S, x => {
    const y = 126; x.fillStyle = NOIR; x.strokeStyle = NOIR; x.lineWidth = 3;
    if (type === "serieux") {
      oeilAnime(x, 150, y, 1, "#3A2A22", { regard: -3 }); oeilAnime(x, 106, y, -1, "#3A2A22", { regard: -3 });
      sourcil(x, 150, y - 17, 1, true, "#2A1E18"); sourcil(x, 106, y - 17, -1, true, "#2A1E18");
      x.strokeStyle = "rgba(120,80,60,.7)"; x.lineWidth = 2; for (const s of [1, -1]) { x.beginPath(); x.moveTo(128 + s * 10, y + 14); x.lineTo(128 + s * 34, y + 12); x.stroke(); }
      x.strokeStyle = NOIR; x.lineWidth = 3.5; x.beginPath(); x.moveTo(116, y + 40); x.lineTo(140, y + 39); x.stroke();
      x.strokeStyle = "rgba(150,100,70,.8)"; x.lineWidth = 2; x.beginPath(); x.moveTo(128, y + 8); x.lineTo(124, y + 24); x.lineTo(129, y + 25); x.stroke();
      return;
    }
    // the famous plain face: two small oval eyes, a short line
    if (type === "baille") { x.lineWidth = 3.5; for (const s of [1, -1]) { x.beginPath(); x.moveTo(128 + s * 12, y); x.lineTo(128 + s * 26, y - 2); x.stroke(); } x.fillStyle = "#6A1E2A"; x.beginPath(); x.ellipse(128, y + 38, 10, 15, 0, 0, TAU); x.fill(); x.stroke(); return; }
    for (const s of [1, -1]) { x.beginPath(); x.ellipse(128 + s * 18, y + 2, 3.6, 5, 0, 0, TAU); x.fill(); }
    x.lineWidth = 2.5;
    if (type === "interesse") { x.beginPath(); x.moveTo(140, y - 22); x.quadraticCurveTo(148, y - 28, 156, y - 22); x.stroke(); x.beginPath(); x.moveTo(100, y - 13); x.lineTo(116, y - 13); x.stroke(); }
    else { x.beginPath(); x.moveTo(140, y - 13); x.lineTo(156, y - 13); x.moveTo(100, y - 13); x.lineTo(116, y - 13); x.stroke(); }
    x.lineWidth = 3;
    if (type === "sourire") { x.beginPath(); x.moveTo(118, y + 36); x.quadraticCurveTo(128, y + 44, 138, y + 36); x.stroke(); }
    else { x.beginPath(); x.moveTo(122, y + 38); x.lineTo(134, y + 38); x.stroke(); }
  });
}

// ---------------------------------------------------------------- figures: hips > chest > head / arms / legs, all joints Groups
const persos = new THREE.Group(); st.scene.add(persos);
const JOINTS = ["bassin", "buste", "tete", "epG", "coG", "maG", "epD", "coD", "maD", "haG", "geG", "haD", "geD"];
function perso(c) {
  const g = new THREE.Group(); persos.add(g);
  const j = {};
  const M = col => toon(col);
  const mats = [];
  const T = col => { const m = M(col); mats.push(m); return m; };
  j.bassin = new THREE.Group(); j.bassin.position.y = 0.98; g.add(j.bassin);
  piece(j.bassin, capsule(0.16, 0.06), T(c.bas), [0, -0.02, 0], [0, 0, PI / 2], [1, 1.1, 0.85]);
  j.buste = new THREE.Group(); j.buste.position.y = 0.04; j.bassin.add(j.buste);
  piece(j.buste, capsule(0.17, 0.2), T(c.torse), [0, 0.27, 0], [0, 0, 0], [1.25, 1, 0.78]);
  piece(j.buste, capsule(0.055, 0.06), T(c.peau), [0, 0.53, 0.0]);
  if (c.col) { const v = new THREE.Shape([new THREE.Vector2(-0.075, 0.12), new THREE.Vector2(0.075, 0.12), new THREE.Vector2(0, -0.02)]); const m = new THREE.Mesh(new THREE.ShapeGeometry(v), T(c.col)); m.position.set(0, 0.42, 0.128); m.rotation.x = -0.28; j.buste.add(m); }
  piece(j.buste, new THREE.CylinderGeometry(0.178, 0.178, 0.075, 24), T(c.ceinture), [0, 0.06, 0], [0, 0, 0], [1.27, 1, 0.82]);
  if (c.boucle) piece(j.buste, new THREE.CylinderGeometry(0.045, 0.045, 0.03, 18), T(c.boucle), [0, 0.06, 0.145], [PI / 2, 0, 0]);
  j.tete = new THREE.Group(); j.tete.position.y = 0.6; j.buste.add(j.tete);
  const faceMat = toon("#FFFFFF", { map: c.visage }); mats.push(faceMat);
  const crane = piece(j.tete, sphere(0.15), faceMat, [0, 0.09, 0.0], [0, 0, 0], [0.94, 1.12, 1.0]);
  for (const s of [1, -1]) piece(j.tete, sphere(0.035), T(c.peau), [s * 0.14, 0.08, -0.01], [0, 0, 0], [0.6, 1, 0.8]);
  const bras = s => {
    const k = s > 0 ? "G" : "D";
    const ep = new THREE.Group(); ep.position.set(s * 0.25, 0.44, 0); j.buste.add(ep); j["ep" + k] = ep;
    piece(ep, sphere(0.085), T(c.epaule || c.torse), [0, -0.02, 0]);
    piece(ep, capsule(0.058, 0.2), T(c.brasHaut || c.peau), [0, -0.16, 0]);
    const co = new THREE.Group(); co.position.y = -0.3; ep.add(co); j["co" + k] = co;
    piece(co, capsule(0.055, 0.18), T(c.avantBras || c.peau), [0, -0.13, 0]);
    if (c.poignet) piece(co, new THREE.CylinderGeometry(0.064, 0.064, 0.07, 16), T(c.poignet), [0, -0.21, 0]);
    const ma = new THREE.Group(); ma.position.y = -0.27; co.add(ma); j["ma" + k] = ma;
    const poing = piece(ma, sphere(0.068), T(c.main || c.peau), [0, -0.04, 0], [0, 0, 0], [0.9, 1.05, 1]);
    const doigt = piece(ma, capsule(0.018, 0.06), T(c.main || c.peau), [0, -0.12, 0.03]);
    const pouce = piece(ma, capsule(0.022, 0.05), T(c.main || c.peau), [s * -0.03, -0.1, 0.05], [0.6, 0, 0]);
    ma.userData = { poing, doigt, pouce };
  };
  bras(1); bras(-1);
  for (const s of [1, -1]) {
    const k = s > 0 ? "G" : "D";
    const ha = new THREE.Group(); ha.position.set(s * 0.1, -0.03, 0); j.bassin.add(ha); j["ha" + k] = ha;
    piece(ha, capsule(c.cuisseR || 0.085, 0.26), T(c.bas), [0, -0.2, 0]);
    const ge = new THREE.Group(); ge.position.y = -0.43; ha.add(ge); j["ge" + k] = ge;
    piece(ge, capsule(c.tibiaR || 0.072, 0.16), T(c.bas), [0, -0.12, 0]);
    piece(ge, capsule(0.07, 0.14), T(c.botte), [0, -0.3, 0]);
    piece(ge, capsule(0.068, 0.12), T(c.botte), [0, -0.43, 0.05], [PI / 2, 0, 0], [1, 1, 0.75]);
  }
  return { g, j, crane, faceMat, mats, etat: {} };
}

// Goku: orange gi, blue undershirt, belt, wristbands and boots
const GOKU = perso({ peau: PEAU_G, torse: "#F07A1E", col: "#2A4FB0", ceinture: "#2A4FB0", bas: "#F07A1E", botte: "#2A4FB0", poignet: "#2A4FB0", epaule: "#F07A1E", brasHaut: PEAU_G, cuisseR: 0.098, tibiaR: 0.085, visage: visageGoku("sourire", NOIR) });
// Saitama: yellow suit, red gloves and boots, black belt with a round gold buckle, white cape
const SAITAMA = perso({ peau: PEAU_S, torse: "#F6D23A", ceinture: "#1E1A22", boucle: "#E8B830", bas: "#F6D23A", botte: "#D8283A", epaule: "#F6D23A", brasHaut: "#F6D23A", avantBras: "#D8283A", main: "#D8283A", visage: visageSaitama("ok") });
// the cape: a cloth hanging from the shoulders, its vertices moved by the wind every frame
const capeGeo = new THREE.PlaneGeometry(0.56, 1.0, 6, 12); capeGeo.translate(0, -0.5, 0);
const CAPE0 = capeGeo.attributes.position.array.slice();
const cape = new THREE.Mesh(capeGeo, toon("#F4F2EE", { side: THREE.DoubleSide })); cape.position.set(0, 0.5, -0.15); SAITAMA.j.buste.add(cape);
piece(SAITAMA.j.buste, new THREE.TorusGeometry(0.1, 0.016, 8, 20), toon("#F4F2EE"), [0, 0.5, -0.03], [PI / 2, 0, 0], [1.45, 1.1, 1]);
function vent(t, force, recul = 0) {
  const p = capeGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x0 = CAPE0[i * 3], y0 = CAPE0[i * 3 + 1], d = -y0;
    const fl = Math.sin(t * 7 + d * 5 + x0 * 4) * 0.035 * d * (0.4 + force);
    p.setXYZ(i, x0 * (1 + d * 0.25), y0 * (1 - 0.35 * force * Math.min(1, d)), -0.02 - d * d * (0.12 + 0.55 * force + recul) + fl);
  }
  p.needsUpdate = true; capeGeo.computeVertexNormals();
}

// Goku's hair: three spike sets (base, Super Saiyan, Super Saiyan 3), one material recoloured per form
const cheveuxMat = toon("#1A1A24");
function meche(parent, dir, L, r, depart = 0.85) {
  const d = new THREE.Vector3(...dir).normalize();
  const g = new THREE.ConeGeometry(r, L, 7);
  const m = piece(parent, g, cheveuxMat);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const surf = new THREE.Vector3(d.x * 0.15 * 0.94, d.y * 0.15 * 1.12, d.z * 0.15).multiplyScalar(depart);
  m.position.copy(surf.add(d.clone().multiplyScalar(L / 2))).add(new THREE.Vector3(0, 0.09, 0));
  return m;
}
function frange(parent, x, dir, L, r) {   // bangs: start on the forehead, hang down over it
  const d = new THREE.Vector3(...dir).normalize(), m = piece(parent, new THREE.ConeGeometry(r, L, 6), cheveuxMat);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  m.position.set(x, 0.09 + 0.135, 0.085).add(d.clone().multiplyScalar(L / 2)); return m;
}
const CHEVEUX = {};
function calotte(parent, bas = 0.5) {
  const g = new THREE.SphereGeometry(0.157, 24, 12, 0, TAU, 0, PI * bas);
  const m = piece(parent, g, cheveuxMat, [0, 0.095, -0.012], [-0.3, 0, 0], [1.02, 1.17, 1.09]); return m;
}
{
  const base = new THREE.Group(); GOKU.j.tete.add(base); CHEVEUX.base = base; calotte(base, 0.52);
  for (const [d, L, r] of [[[0, 1, 0.05], 0.15, 0.065], [[0.4, 0.9, -0.1], 0.17, 0.065], [[-0.4, 0.9, -0.1], 0.17, 0.065], [[0.75, 0.55, -0.2], 0.16, 0.06], [[-0.75, 0.55, -0.2], 0.16, 0.06],
    [[0, 0.6, -0.8], 0.19, 0.07], [[0.5, 0.3, -0.8], 0.17, 0.065], [[-0.5, 0.3, -0.8], 0.17, 0.065], [[0, 0.05, -1], 0.15, 0.06], [[0.9, 0.15, -0.35], 0.13, 0.055], [[-0.9, 0.15, -0.35], 0.13, 0.055], [[0.2, 0.95, 0.35], 0.12, 0.055], [[-0.25, 0.9, 0.4], 0.11, 0.055]])
    meche(base, d, L, r);
  frange(base, 0.06, [0.35, -0.85, 0.35], 0.11, 0.035); frange(base, -0.05, [-0.4, -0.8, 0.4], 0.1, 0.033); frange(base, 0.0, [0.05, -0.9, 0.45], 0.12, 0.03);
  const ssj = new THREE.Group(); GOKU.j.tete.add(ssj); CHEVEUX.ssj = ssj; calotte(ssj, 0.5);
  for (const [d, L, r] of [[[0, 1, -0.05], 0.3, 0.07], [[0.32, 0.95, -0.1], 0.27, 0.068], [[-0.32, 0.95, -0.1], 0.27, 0.068], [[0.6, 0.78, -0.2], 0.23, 0.065], [[-0.6, 0.78, -0.2], 0.23, 0.065],
    [[0, 0.8, -0.6], 0.26, 0.07], [[0.42, 0.7, -0.6], 0.22, 0.065], [[-0.42, 0.7, -0.6], 0.22, 0.065], [[0, 0.4, -0.9], 0.17, 0.06], [[0.85, 0.45, -0.3], 0.15, 0.055], [[-0.85, 0.45, -0.3], 0.15, 0.055], [[0.15, 1, 0.3], 0.2, 0.06]])
    meche(ssj, d, L, r);
  frange(ssj, 0.04, [0.25, -0.9, 0.38], 0.15, 0.035);
  const s3 = new THREE.Group(); GOKU.j.tete.add(s3); CHEVEUX.ssj3 = s3; calotte(s3, 0.55);
  for (const [d, L, r] of [[[0, 1, -0.15], 0.2, 0.075], [[0.4, 0.9, -0.2], 0.18, 0.07], [[-0.4, 0.9, -0.2], 0.18, 0.07], [[0.75, 0.5, -0.3], 0.14, 0.06], [[-0.75, 0.5, -0.3], 0.14, 0.06]]) meche(s3, d, L, r);
  for (const [d, L, r] of [[[0, -0.9, -0.42], 0.82, 0.085], [[0.28, -0.92, -0.38], 0.74, 0.075], [[-0.28, -0.92, -0.38], 0.74, 0.075], [[0.5, -0.85, -0.28], 0.58, 0.065], [[-0.5, -0.85, -0.28], 0.58, 0.065], [[0.15, -0.8, -0.55], 0.66, 0.07], [[-0.15, -0.8, -0.55], 0.66, 0.07]]) {
    const m = meche(s3, d, L, r, 0.2); m.position.add(new THREE.Vector3(0, 0.05, -0.12));
  }
  frange(s3, 0.03, [0.2, -0.95, 0.3], 0.2, 0.038); frange(s3, -0.04, [-0.25, -0.92, 0.3], 0.17, 0.034);
}

// ---------------------------------------------------------------- forms
const FORMES = {
  base: { cheveux: "base", couleur: "#1A1A24", iris: NOIR, aura: null },
  kaio: { cheveux: "base", couleur: "#1A1A24", iris: NOIR, aura: ["#FF2A2A", "#FF7A5A"], teinte: "#B01010" },
  ssj: { cheveux: "ssj", couleur: "#FFD84A", iris: "#1FA88A", aura: ["#FFC81E", "#FFF0A0"], lueur: "#7A5A00" },
  ssj2: { cheveux: "ssj", couleur: "#FFD84A", iris: "#1FA88A", aura: ["#FFC81E", "#FFF0A0"], lueur: "#7A5A00", eclairs: true },
  ssj3: { cheveux: "ssj3", couleur: "#FFD84A", iris: "#1FA88A", aura: ["#FFC81E", "#FFF4B0"], lueur: "#7A5A00", eclairs: true, sansSourcils: true, grande: true },
  god: { cheveux: "base", couleur: "#D8284E", iris: "#C8284A", aura: ["#FF4A3A", "#FFB070"], lueur: "#5A0A18" },
  blue: { cheveux: "ssj", couleur: "#3CCBF4", iris: "#2A8AE0", aura: ["#2AB8FF", "#C8F4FF"], lueur: "#0A4A6A" },
  ui: { cheveux: "base", couleur: "#E4E8F2", iris: "#9AA8C0", aura: ["#A8C8FF", "#FFFFFF"], lueur: "#3A4A6A", calme: true },
};
const CHANGEMENTS = [[0, "base"], [5.55, "kaio"], [10.75, "ssj"], [12.15, "ssj2"], [15.9, "ssj3"], [20.55, "god"], [21.85, "blue"], [30.75, "ui"], [40, "base"]];
function forme(t) { let f = CHANGEMENTS[0]; for (const c of CHANGEMENTS) if (t >= c[0]) f = c; return { nom: f[1], depuis: t - f[0], ...FORMES[f[1]] }; }
const tmpC = new THREE.Color();
function appliquerForme(t) {
  const f = forme(t);
  for (const k in CHEVEUX) CHEVEUX[k].visible = k === f.cheveux;
  cheveuxMat.color.set(f.couleur); cheveuxMat.emissive.set(f.lueur || "#000000");
  const pop = f.depuis < 0.3 && f.nom !== "base" ? 0.75 + 0.25 * easeOutBack(f.depuis / 0.3) : 1;
  CHEVEUX[f.cheveux].scale.setScalar(pop);
  for (const m of GOKU.mats) m.emissive.set(f.teinte || "#000000"), m.emissiveIntensity = f.teinte ? 0.35 : 1;
  return f;
}

// ---------------------------------------------------------------- poses (a right-handed figure facing +z; Saitama is mirrored)
const P = {
  debout: { epG: [0.05, 0, 0.1], epD: [0.05, 0, -0.1], coG: [-0.15, 0, 0], coD: [-0.15, 0, 0] },
  garde: { y: -0.05, buste: [0.08, 0.35, 0], tete: [0, -0.3, 0], haG: [-0.45, 0, 0.08], geG: [0.55, 0, 0], haD: [0.3, 0, -0.06], geD: [0.42, 0, 0], epG: [-1.0, 0, 0.35], coG: [-1.7, 0, 0], epD: [-0.5, 0, -0.3], coD: [-2.2, 0, 0] },
  coup: { y: -0.06, buste: [0.12, -0.35, 0], tete: [0, 0.3, 0], haG: [-0.55, 0, 0.08], geG: [0.6, 0, 0], haD: [0.45, 0, -0.06], geD: [0.35, 0, 0], epG: [-0.6, 0, 0.3], coG: [-2.0, 0, 0], epD: [-1.55, 0, 0.05], coD: [-0.05, 0, 0] },
  coupHaut: { y: 0.02, buste: [-0.1, -0.35, 0], tete: [-0.2, 0.3, 0], haG: [-0.7, 0, 0.08], geG: [1.0, 0, 0], haD: [0.3, 0, -0.06], geD: [0.6, 0, 0], epG: [-0.5, 0, 0.4], coG: [-2.0, 0, 0], epD: [-2.1, 0, 0.05], coD: [-0.05, 0, 0] },
  dash: { buste: [0.6, 0, 0], tete: [-0.5, 0, 0], haG: [-0.9, 0, 0], geG: [1.3, 0, 0], haD: [0.5, 0, 0], geD: [0.7, 0, 0], epG: [0.9, 0, 0.25], coG: [-0.4, 0, 0], epD: [0.9, 0, -0.25], coD: [-0.4, 0, 0] },
  doigt: { epD: [-1.45, 0, 0.0], coD: [-0.05, 0, 0], epG: [0.05, 0, 0.1], coG: [-0.15, 0, 0], tete: [0.05, 0, 0], doigtD: 1 },
  baille: { epD: [0.05, 0, -0.1], coD: [-0.15, 0, 0], epG: [-0.55, 0.3, 0.25], coG: [-2.35, 0, 0], tete: [-0.3, 0, 0.05], buste: [-0.08, 0, 0] },
  esquiveA: { buste: [0.05, 0, 0.42], tete: [0, 0, -0.2], epG: [0.05, 0, 0.3], epD: [0.05, 0, -0.1], coG: [-0.15, 0, 0], coD: [-0.15, 0, 0], haG: [0, 0, 0.12], haD: [0, 0, -0.04] },
  esquiveB: { buste: [0.05, 0, -0.42], tete: [0, 0, 0.2], epG: [0.05, 0, 0.1], epD: [0.05, 0, -0.3], coG: [-0.15, 0, 0], coD: [-0.15, 0, 0], haG: [0, 0, 0.04], haD: [0, 0, -0.12] },
  esquiveBas: { y: -0.22, buste: [0.35, 0, 0], tete: [-0.3, 0, 0], haG: [-0.7, 0, 0.1], geG: [1.2, 0, 0], haD: [-0.3, 0, -0.1], geD: [1.1, 0, 0], epG: [0.1, 0, 0.2], epD: [0.1, 0, -0.2], coG: [-0.3, 0, 0], coD: [-0.3, 0, 0] },
  paume: { epD: [-1.5, 0, 0.0], coD: [-0.3, 0, 0], epG: [0.05, 0, 0.1], coG: [-0.15, 0, 0], paumeD: 1 },
  coupPied: { y: 0.05, buste: [-0.35, 0, 0.1], tete: [0.25, 0, 0], haD: [-1.55, 0, -0.1], geD: [0.05, 0, 0], haG: [0.08, 0, 0.05], geG: [0.2, 0, 0], epG: [-0.6, 0, 0.6], coG: [-1.3, 0, 0], epD: [0.3, 0, -0.5], coD: [-0.8, 0, 0] },
  attrape: { epD: [-0.9, 0, 0.05], coD: [-0.45, 0, 0], epG: [0.05, 0, 0.1], coG: [-0.15, 0, 0] },
  transfo: { y: -0.1, buste: [-0.14, 0, 0], tete: [-0.4, 0, 0], haG: [-0.15, 0, 0.28], geG: [0.32, 0, 0], haD: [-0.15, 0, -0.28], geD: [0.32, 0, 0], epG: [-0.25, 0, 0.8], coG: [-1.5, 0, 0], epD: [-0.25, 0, -0.8], coD: [-1.5, 0, 0] },
  charge: { y: -0.15, buste: [0.05, 0.75, 0], tete: [0, -0.75, 0], haG: [-0.5, 0, 0.22], geG: [0.6, 0, 0], haD: [0.35, 0, -0.22], geD: [0.5, 0, 0], epG: [0.2, 0.5, -0.55], coG: [-1.5, 0, 0], epD: [0.55, 0, -0.1], coD: [-1.05, 0, 0] },
  tir: { y: -0.13, buste: [0.1, -0.1, 0], tete: [0, 0.1, 0], haG: [-0.55, 0, 0.22], geG: [0.62, 0, 0], haD: [0.45, 0, -0.22], geD: [0.4, 0, 0], epG: [-1.52, 0, -0.32], coG: [0, 0, 0], epD: [-1.52, 0, 0.32], coD: [0, 0, 0], paumeG: 1, paumeD: 1 },
  arme: { y: -0.12, buste: [0.05, 0.6, 0], tete: [0, -0.55, 0], haG: [-0.45, 0, 0.15], geG: [0.5, 0, 0], haD: [0.4, 0, -0.15], geD: [0.4, 0, 0], epG: [-1.2, 0, 0.3], coG: [-0.6, 0, 0], epD: [0.6, 0, -0.4], coD: [-1.9, 0, 0] },
  serieux: { y: -0.16, buste: [0.2, -0.5, 0], tete: [0, 0.4, 0], haG: [-0.75, 0, 0.1], geG: [0.85, 0, 0], haD: [0.6, 0, -0.1], geD: [0.2, 0, 0], epG: [0.3, 0, 0.4], coG: [-1.4, 0, 0], epD: [-1.57, 0, 0.0], coD: [0, 0, 0] },
  bloque: { y: -0.1, buste: [0.1, 0, 0], tete: [0.1, 0, 0], haG: [-0.4, 0, 0.2], geG: [0.5, 0, 0], haD: [0.4, 0, -0.2], geD: [0.45, 0, 0], epG: [-1.4, 0, -0.25], coG: [-0.5, 0, 0], epD: [-1.4, 0, 0.25], coD: [-0.5, 0, 0], paumeG: 1, paumeD: 1 },
  assis: { y: -0.69, buste: [-0.15, 0, 0], tete: [0.05, 0, 0], haG: [-1.4, 0, 0.3], geG: [1.2, 0, 0], haD: [-1.4, 0, -0.3], geD: [1.2, 0, 0], epG: [-2.5, 0, 0.25], coG: [-0.7, 0, 0], epD: [0.5, 0, -0.35], coD: [-0.1, 0, 0], pouceG: 1 },
  tendMain: { buste: [0.3, 0.1, 0], tete: [0.15, 0, 0], epD: [-0.95, 0, 0.05], coD: [-0.2, 0, 0], paumeD: 1, epG: [-2.7, 0, 0.55], coG: [-2.1, 0, 0], haG: [0, 0, 0.05], haD: [0, 0, -0.05] },
  marche: { epG: [0.25, 0, 0.1], epD: [-0.25, 0, -0.1], haG: [-0.35, 0, 0], geG: [0.2, 0, 0], haD: [0.3, 0, 0], geD: [0.35, 0, 0] },
};
const FLAGS = ["doigtD", "doigtG", "paumeD", "paumeG", "pouceD", "pouceG"];
function miroir(p) {
  const o = {};
  for (const k in p) {
    if (k === "y") { o.y = p.y; continue; }
    const k2 = k.endsWith("G") ? k.slice(0, -1) + "D" : k.endsWith("D") ? k.slice(0, -1) + "G" : k;
    o[k2] = FLAGS.includes(k) ? p[k] : [p[k][0], -p[k][1], -p[k][2]];
  }
  return o;
}
function melange(a, b, k) {
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === "y" || FLAGS.includes(key)) o[key] = lerp(a[key] || 0, b[key] || 0, k);
    else { const va = a[key] || [0, 0, 0], vb = b[key] || [0, 0, 0]; o[key] = [0, 1, 2].map(i => lerp(va[i], vb[i], k)); }
  }
  return o;
}
/** Pose at t from keys [[t0, pose], [t1, pose], ...]: each key eases in over d seconds from the previous pose. */
function suite(t, cles, d = 0.22) {
  let i = 0; while (i + 1 < cles.length && t >= cles[i + 1][0]) i++;
  const pr = c => (typeof c[1] === "string" ? P[c[1]] : c[1]);
  if (i === 0 || t >= cles[i][0] + (cles[i][2] ?? d)) return pr(cles[i]);
  return melange(pr(cles[i - 1]), pr(cles[i]), easeInOut(prog(t, cles[i][0], cles[i][0] + (cles[i][2] ?? d))));
}
function poser(q, pose, o = {}) {
  const p = o.miroir ? miroir(pose) : pose;
  for (const k of JOINTS) { const v = p[k] || [0, 0, 0]; if (k !== "bassin") q.j[k].rotation.set(v[0], v[1], v[2]); }
  const b = p.bassin || [0, 0, 0]; q.j.bassin.rotation.set(b[0], b[1], b[2]);
  q.j.bassin.position.y = 0.98 + (p.y || 0) + (o.souffle ? Math.sin(o.t * 3) * 0.006 : 0);
  for (const s of ["G", "D"]) {
    const u = q.j["ma" + s].userData, paume = (p["paume" + s] || 0) > 0.5;
    u.doigt.visible = (p["doigt" + s] || 0) > 0.5; u.pouce.visible = (p["pouce" + s] || 0) > 0.5 || paume;
    u.poing.scale.set(paume ? 1.05 : 0.9, paume ? 1.25 : 1.05, paume ? 0.55 : 1);
  }
  q.g.position.set(o.x || 0, o.y || 0, o.z || 0); q.g.rotation.set(0, o.ry || 0, o.rz || 0);
}
const VERS_X = PI / 2;   // facing +x
const v3 = new THREE.Vector3();
const monde = obj => obj.getWorldPosition(new THREE.Vector3());

// ---------------------------------------------------------------- projection helpers (valid after the decor pass)
const camInv = new THREE.Vector3();
function proj(p) {
  const v = p.isVector3 ? p.clone() : new THREE.Vector3(...p);
  camInv.copy(v).applyMatrix4(st.camera.matrixWorldInverse);
  if (camInv.z > -0.1) return null;
  return st.projeter(v);
}
function taillePx(p, r) { const a = proj(p), b = proj((p.isVector3 ? p.clone() : new THREE.Vector3(...p)).add(new THREE.Vector3(0, r, 0))); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a)})`; };
const tete = q => monde(q.crane).add(new THREE.Vector3(0, 0.05, 0));
const mains = q => monde(q.j.maG).add(monde(q.j.maD)).multiplyScalar(0.5);

// ---------------------------------------------------------------- 2D effects
function ombre(q) {
  const p = q.g.position, a = proj([p.x, 0.01, p.z]); if (!a) return;
  const w = taillePx([p.x, 0.01, p.z], 0.42), lift = clamp(1 - p.y * 0.8, 0.25, 1);
  ctx.save(); ctx.fillStyle = `rgba(70,30,20,${0.32 * lift})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, w * 1.1, w * 0.3, 0, 0, TAU); ctx.fill(); ctx.restore();
}
function aura(q, f, force, t) {
  if (!f.aura || force <= 0.01) return;
  const pied = q.g.position, hd = tete(q), c = proj(monde(q.j.bassin).add(new THREE.Vector3(0, 0.25, 0))), h = proj(hd.clone().add(new THREE.Vector3(0, 0.35, 0))), b = proj([pied.x, pied.y, pied.z]);
  if (!c || !h || !b) return;
  const Hh = Math.hypot(h.x - b.x, h.y - b.y) * (f.grande ? 1.12 : 1), Wd = Hh * 0.52;
  const [c1, c2] = f.aura, k0 = f.calme ? 0.55 : 1;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 3; k++) {
    const rx = Wd * (0.62 - k * 0.12), ry = Hh * (0.6 - k * 0.1), cy = c.y - Hh * 0.04;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = i / 64 * TAU, up = Math.max(0, -Math.sin(a));
      const r = 1 + 0.42 * Math.pow(up, 1.5) * (0.55 + 0.45 * Math.sin(a * 9 + t * 6.5 + k * 2.1)) + 0.05 * Math.sin(a * 13 - t * 4.5 + k);
      const x = c.x + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r - up * Hh * 0.14;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    const g = ctx.createRadialGradient(c.x, cy, ry * 0.15, c.x, cy, ry * 1.5);
    g.addColorStop(0, rgba(c2, 0.04 * force * k0)); g.addColorStop(0.5, rgba(c1, 0.16 * force * k0)); g.addColorStop(0.8, rgba(c1, 0.34 * force * k0)); g.addColorStop(1, rgba(c2, 0.1 * force * k0));
    ctx.fillStyle = g; ctx.fill();
    if (k === 0) { ctx.lineWidth = 5; ctx.strokeStyle = rgba(c2, 0.45 * force * k0); ctx.stroke(); }
  }
  if (f.calme) {   // Ultra Instinct: thin silver wisps rising
    ctx.lineWidth = 3; ctx.strokeStyle = rgba("#E8F0FF", 0.5 * force);
    for (let i = 0; i < 9; i++) { const ph = (t * 0.7 + i / 9) % 1, x0 = c.x + (i - 4) * Wd * 0.12; ctx.beginPath(); for (let s = 0; s <= 10; s++) { const y = b.y - (ph + s * 0.03) * Hh * 1.2; ctx.lineTo(x0 + Math.sin(s * 0.8 + t * 3 + i) * 10, y); } ctx.stroke(); }
  }
  ctx.restore();
}
function eclairs(q, t, force = 1) {
  const c = proj(monde(q.j.buste).add(new THREE.Vector3(0, 0.3, 0))), sz = taillePx(monde(q.j.buste), 1.0); if (!c) return;
  const r = rng(Math.floor(t * 10) + 5);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
  for (let n = 0; n < 3; n++) {
    let a = r() * TAU, x = c.x + Math.cos(a) * sz * 0.35, y = c.y + Math.sin(a) * sz * 0.7;
    const pts = [[x, y]]; for (let s = 0; s < 5; s++) { x += (r() - 0.5) * sz * 0.22; y += (r() - 0.5) * sz * 0.22; pts.push([x, y]); }
    for (const [w, col] of [[7, "rgba(90,180,255,.35)"], [2.5, `rgba(235,250,255,${0.9 * force})`]]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); }
  }
  ctx.restore();
}
function lignesVitesse(cx, cy, force, graine, r0 = 360) {
  if (force <= 0.01) return;
  const r = rng(graine); ctx.save(); ctx.fillStyle = `rgba(255,255,255,${0.42 * force})`;
  for (let i = 0; i < 80; i++) {
    const a = r() * TAU, d0 = r0 + r() * 240, d1 = d0 + 500 + r() * 900, w = 2 + r() * 7;
    const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    ctx.beginPath(); ctx.moveTo(cx + ca * d0, cy + sa * d0); ctx.lineTo(cx + ca * d1 + nx * w, cy + sa * d1 + ny * w); ctx.lineTo(cx + ca * d1 - nx * w, cy + sa * d1 - ny * w); ctx.fill();
  }
  ctx.restore();
}
function trainee(q, dirx, force) {   // horizontal speed streaks behind a dashing figure
  if (force <= 0.01) return;
  const c = proj(monde(q.j.buste)), sz = taillePx(monde(q.j.buste), 1); if (!c) return;
  const r = rng(Math.floor(c.x) + 3); ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) { const y = c.y + (r() - 0.5) * sz * 1.4, l = sz * (0.6 + r() * 1.2), x0 = c.x - dirx * sz * 0.25; ctx.strokeStyle = `rgba(255,255,255,${0.55 * force * r()})`; ctx.lineWidth = 3 + r() * 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - dirx * l, y); ctx.stroke(); }
  ctx.restore();
}
function onde(cx, cz, R, alpha, couleur, ep = 12, y = 0.03) {
  if (alpha <= 0.01) return;
  const pts = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU; pts.push(proj([cx + Math.cos(a) * R, y, cz + Math.sin(a) * R])); }
  ctx.save(); ctx.lineJoin = "round";
  for (const [w, col] of [[ep * 2.2, rgba(couleur, alpha * 0.35)], [ep, rgba(couleur, alpha * 0.8)], [ep * 0.35, rgba("#FFFFFF", alpha)]]) {
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); let on = false;
    for (const p of pts) { if (!p) { on = false; continue; } on ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); on = true; }
    ctx.stroke();
  }
  ctx.restore();
}
function poussiere(cx, cz, t, t0, n, etendue, graine, o = {}) {
  const u = t - t0, dur = o.duree || 1.6; if (u < 0 || u > dur) return;
  const r = rng(graine); ctx.save();
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, v = (0.4 + r() * 0.6) * etendue, s = 0.18 + r() * 0.3, k = easeOutCubic(clamp(u / dur));
    const p = [cx + Math.cos(a) * v * k + (o.vx || 0) * u, 0.08 + s * 0.6 + k * (0.15 + r() * 0.4), cz + Math.sin(a) * v * k * 0.6];
    const q = proj(p); if (!q) continue;
    const rad = taillePx(p, s * (0.7 + k * 1.3)), al = (1 - k) * (o.alpha ?? 0.55) * clamp(u / 0.08);
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad); g.addColorStop(0, `rgba(236,190,140,${al})`); g.addColorStop(1, "rgba(236,190,140,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function impact(p, t, t0, taille = 1, couleur = "#FFE9A0") {
  const u = (t - t0) / 0.4; if (u < 0 || u > 1 || !p) return;
  const r = rng(Math.floor(t0 * 100)), s = 160 * taille * (0.6 + 0.6 * easeOutCubic(u)), al = 1 - u;
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(p.x, p.y);
  ctx.fillStyle = rgba(couleur, 0.85 * al);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + r() * 0.2, l = s * (0.7 + r() * 0.6); ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.07) * s * 0.25, Math.sin(a - 0.07) * s * 0.25); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + 0.07) * s * 0.25, Math.sin(a + 0.07) * s * 0.25); ctx.fill(); }
  ctx.lineWidth = 8 * al; ctx.strokeStyle = rgba("#FFFFFF", al); ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, TAU); ctx.stroke();
  ctx.restore();
}
function anneauCiel(t, t0, centre, couleur) {
  const u = (t - t0) / 1.3; if (u < 0 || u > 1 || !centre) return;
  const R = 80 + 1500 * easeOutCubic(u), al = 1 - u;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const [w, a] of [[60, 0.25], [22, 0.6], [6, 1]]) { ctx.lineWidth = w; ctx.strokeStyle = rgba(w === 6 ? "#FFFFFF" : couleur, a * al); ctx.beginPath(); ctx.ellipse(centre.x, centre.y, R, R * 0.3, 0, 0, TAU); ctx.stroke(); }
  ctx.restore();
}
function tourbillon(c, t, t0, force) {   // the wind tunnel carved by the serious punch
  if (!c || force <= 0.01) return;
  const u = t - t0;
  ctx.save(); ctx.translate(c.x, c.y);
  for (let i = 0; i < 8; i++) {
    const R = (60 + i * 90) * (0.6 + 0.4 * easeOutCubic(clamp(u / 0.6))), rot = u * (1.6 - i * 0.12) + i;
    ctx.lineWidth = 10 - i * 0.8; ctx.strokeStyle = `rgba(255,255,255,${(0.5 - i * 0.05) * force})`;
    ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.42, -0.25, rot, rot + PI * 1.3); ctx.stroke();
    ctx.strokeStyle = `rgba(200,225,255,${(0.35 - i * 0.03) * force})`; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.05, R * 0.44, -0.25, rot + PI, rot + PI * 1.9); ctx.stroke();
  }
  ctx.restore();
}
function aspiration(c, t, force) {   // dust and air pulled toward the winding fist
  if (!c || force <= 0.01) return;
  const r = rng(77); ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    const a = r() * TAU, ph = (t * (0.9 + r() * 0.6) + r()) % 1, d = (1 - ph) * (500 + r() * 300) + 40, l = 50 + r() * 90;
    ctx.strokeStyle = i % 3 ? `rgba(255,255,255,${0.45 * force * ph})` : `rgba(230,180,130,${0.6 * force * ph})`; ctx.lineWidth = 2 + r() * 4;
    ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); ctx.lineTo(c.x + Math.cos(a) * (d + l), c.y + Math.sin(a) * (d + l)); ctx.stroke();
  }
  ctx.restore();
}
function boule(p, rPx, t) {
  if (!p || rPx < 1) return;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const [k, col] of [[2.6, "rgba(60,170,255,.22)"], [1.5, "rgba(80,200,255,.55)"], [1, "rgba(170,235,255,.9)"], [0.55, "rgba(255,255,255,1)"]]) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rPx * k); g.addColorStop(0, col); g.addColorStop(1, "rgba(40,140,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rPx * k, 0, TAU); ctx.fill();
  }
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(220,245,255,.7)";
  for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.6; ctx.beginPath(); ctx.ellipse(p.x, p.y, rPx * 1.25, rPx * 0.45, a, 0, PI * 1.2); ctx.stroke(); }
  ctx.restore();
}
function rayon(a, b, w0, w1, k, t) {
  if (!a || !b || k <= 0.01) return;
  w0 = Math.min(w0, w1 * 1.8);
  const dx = b.x - a.x, dy = b.y - a.y, N = 24;
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  for (const [m, col] of [[2.0, `rgba(40,140,255,${0.22 * k})`], [1.25, `rgba(60,180,255,${0.55 * k})`], [0.8, `rgba(150,225,255,${0.75 * k})`], [0.35, `rgba(255,255,255,${0.8 * k})`]]) {
    ctx.strokeStyle = col;
    for (let i = 0; i < N; i++) {
      const f0 = i / N, f1 = (i + 1) / N;
      ctx.lineWidth = lerp(w0, w1, (f0 + f1) / 2) * m * k;
      ctx.beginPath(); ctx.moveTo(a.x + dx * f0, a.y + dy * f0); ctx.lineTo(a.x + dx * f1, a.y + dy * f1); ctx.stroke();
    }
  }
  const L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  ctx.strokeStyle = `rgba(230,250,255,${0.5 * k})`; ctx.lineWidth = 3;
  for (let s = 0; s < 2; s++) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const f = i / 40, w = lerp(w0, w1, f) * 1.1 * k, ph = Math.sin(f * 16 - t * 18 + s * PI) * w; const x = a.x + dx * f + nx * ph, y = a.y + dy * f + ny * ph; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
  ctx.restore();
  boule(b, w1 * 1.6 * k, t); boule(a, w0 * 1.1 * k, t);
}
function sillons(x0, x1, z, k = 1) {
  if (x1 - x0 < 0.05) return;
  ctx.save(); ctx.lineCap = "round";
  for (const dz of [-0.12, 0.12]) {
    const a = proj([x0, 0.01, z + dz]), b = proj([x1, 0.01, z + dz]); if (!a || !b) continue;
    const w = taillePx([x1, 0.01, z + dz], 0.05);
    ctx.strokeStyle = `rgba(110,55,32,${0.6 * k})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(255,214,160,${0.35 * k})`; ctx.lineWidth = w * 0.3; ctx.beginPath(); ctx.moveTo(a.x, a.y - w * 0.45); ctx.lineTo(b.x, b.y - w * 0.45); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- text: every word drawn here is checked by the audit
let AUD = null;
const ENCRE_T = "#16121C";
function ecrire(str, x, y, taille, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.004) return;
  ctx.save();
  ctx.font = `${taille}px ${o.police || "MontX"}`; ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle";
  if (o.espace) ctx.letterSpacing = o.espace + "px";
  ctx.globalAlpha *= a;
  if (o.contour2) { ctx.lineJoin = "round"; ctx.lineWidth = taille * 0.3; ctx.strokeStyle = o.contour2; if (o.lueur) { ctx.shadowColor = o.lueur; ctx.shadowBlur = o.flou || 30; } ctx.strokeText(str, x, y); ctx.shadowColor = "transparent"; }
  if (o.contour !== false) { ctx.lineJoin = "round"; ctx.lineWidth = taille * (o.ep || 0.14); ctx.strokeStyle = o.contour || ENCRE_T; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.couleur || "#FFFFFF"; ctx.fillText(str, x, y);
  if (AUD && ctx.globalAlpha > 0.12) {
    const m = ctx.measureText(str), tr = ctx.getTransform(), k = Math.sqrt(Math.abs(tr.a * tr.d - tr.b * tr.c));
    const cs = [[x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent], [x + m.actualBoundingBoxRight, y - m.actualBoundingBoxAscent], [x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent], [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]].map(([px, py]) => [tr.a * px + tr.c * py + tr.e, tr.b * px + tr.d * py + tr.f]);
    AUD.push({ s: str, x0: Math.min(...cs.map(c => c[0])), x1: Math.max(...cs.map(c => c[0])), y0: Math.min(...cs.map(c => c[1])), y1: Math.max(...cs.map(c => c[1])), px: taille * k });
  }
  ctx.restore();
}
const CX = (ZONE.x0 + ZONE.x1) / 2;
function titre(str, t, t0, t1, c1, c2, y = 330) {
  if (t < t0 || t > t1) return;
  const p = easeOutCubic(prog(t, t0, t0 + 0.25)), q = easeInOut(prog(t, t1 - 0.25, t1));
  const taille = Math.floor(Math.min(150, fitSize(str, "AntonX", 760, 150, 4)));
  const k = (0.72 + 0.28 * p) * (1 - 0.12 * q);
  ctx.save(); ctx.translate(CX, y); ctx.scale(k, k); ctx.transform(1, 0, -0.16, 1, 0, 0);
  ecrire(str, 0, 0, taille, { police: "AntonX", couleur: "#FFFFFF", contour: ENCRE_T, ep: 0.1, contour2: c1, lueur: c2, flou: 36, espace: 4, alpha: p * (1 - q) });
  ctx.restore();
}
/** Comic speech bubble near the speaker's head (o.dx / o.dy move it, the tail points at the head). */
function bulle(str, t, t0, t1, q, o = {}) {
  if (t < t0 || t > t1) return;
  const h = proj(tete(q)); if (!h) return;
  const a = 0.86 + 0.14 * easeOutBack(prog(t, t0, t0 + 0.2), 2.6), f = 1 - easeInOut(prog(t, t1 - 0.15, t1));
  const taille = o.taille || 56, lignes = wrap(str, taille, "MontX", o.largeur || 600);
  ctx.save(); ctx.font = `${taille}px MontX`; const lw = Math.max(...lignes.map(l => ctx.measureText(l).width)); ctx.restore();
  const bw = lw + 64, bh = lignes.length * taille * 1.16 + 44;
  const bx = clamp(h.x + (o.dx ?? 0) - bw / 2, ZONE.x0 + 4, ZONE.x1 - 4 - bw), by = clamp(h.y - (o.dy ?? 200) - bh, ZONE.y0 + 4, ZONE.y1 - 4 - bh);
  const cx = bx + bw / 2, cy = by + bh / 2;
  const qx = clamp(h.x, bx + 50, bx + bw - 50), bas = h.y > cy, qy = bas ? by + bh : by;
  const px = lerp(qx, h.x, 0.55), py = lerp(qy, h.y, 0.55);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(a, a); ctx.translate(-cx, -cy); ctx.globalAlpha = f;
  ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = ENCRE_T; ctx.lineWidth = 6; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 36); ctx.moveTo(qx - 26, qy); ctx.lineTo(px, py); ctx.lineTo(qx + 26, qy);
  ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, bw - 6, bh - 6, 33); ctx.fill();
  lignes.forEach((l, i) => ecrire(l, cx, by + 22 + taille * 0.58 + i * taille * 1.16, taille, { couleur: o.couleur || ENCRE_T, contour: false }));
  ctx.restore();
}

// ---------------------------------------------------------------- camera
const secousse = (t, t0, d, amp) => { const u = t - t0; if (u < 0 || u > d) return [0, 0, 0]; const k = amp * (1 - u / d); return [Math.sin(u * 61) * k, Math.sin(u * 47 + 1) * k, Math.sin(u * 53 + 2) * k * 0.5]; };
const addv = (...vs) => vs.reduce((a, b) => a.map((x, i) => x + b[i]));
const lerpv = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));

// ---------------------------------------------------------------- the nine shots
P.assisBas = { ...P.assis, epG: [0.5, 0, 0.35], coG: [-0.1, 0, 0], pouceG: 0 };
function marche(ph) {
  const s = Math.sin(ph);
  return { y: -0.02 * Math.abs(s), haG: [-0.42 * s, 0, 0.03], haD: [0.42 * s, 0, -0.03], geG: [0.12 + 0.45 * Math.max(0, s), 0, 0], geD: [0.12 + 0.45 * Math.max(0, -s), 0, 0],
    epG: [0.35 * s, 0, 0.1], epD: [-0.35 * s, 0, -0.1], coG: [-0.3, 0, 0], coD: [-0.3, 0, 0] };
}
function auraForce(t) {
  let i = 0; while (i + 1 < CHANGEMENTS.length && t >= CHANGEMENTS[i + 1][0]) i++;
  const f = FORMES[CHANGEMENTS[i][1]]; if (!f.aura) return 0;
  const d = t - CHANGEMENTS[i][0], avant = i > 0 && FORMES[CHANGEMENTS[i - 1][1]].aura ? 0.62 : 0;
  return lerp(avant, 1, easeOutCubic(clamp(d / 0.5))) * (d < 1.2 ? 1 : lerp(1, 0.62, clamp((d - 1.2) / 0.8)));
}
const SX = 1.35, X_STOP = -0.22, X3 = 0.02, XK = 0.18, XC = 0.62, XL = -0.85;
const orbite = (c, d, az, y) => [c[0] + Math.sin(az) * d, y, c[2] + Math.cos(az) * d];
const RY_G = VERS_X - 0.35, RY_S = -VERS_X + 0.35;
const pose = c => (typeof c === "string" ? P[c] : c);

function scene3d(t) {
  const f = appliquerForme(t);
  const E = { cam: null, trait: 3.2, derriere: [], devant: [], cape: 0.25, recul: 0 };
  const G = { pose: P.garde, x: -SX, y: 0, z: 0, ry: RY_G, bouche: "sourire" };
  const Sa = { pose: P.debout, x: SX, y: 0, z: 0, ry: RY_S, vis: "ok" };
  for (const c of cailloux) c.visible = false;
  const doigtS = () => proj(monde(SAITAMA.j.maG.userData.doigt));

  if (t < 5) {                       // 1 — a fingertip
    E.cam = { pos: addv(orbite([0, 1.1, 0], lerp(8.4, 7.2, easeInOut(prog(t, 0, 5))), -0.38, 0.62), secousse(t, 2.2, 0.35, 0.05)), cible: [0, 1.15, 0], fov: 36 };
    const dash = easeIn(prog(t, 1.45, 2.2)), skid = easeOutCubic(prog(t, 3.0, 3.75));
    G.x = t < 3 ? lerp(-SX, X_STOP, dash) : lerp(X_STOP, -1.0, skid);
    G.pose = suite(t, [[0, "garde"], [1.45, "dash", 0.15], [2.02, "coup", 0.15], [3.0, "garde", 0.3]]);
    G.bouche = t < 1.45 ? "sourire" : t < 3.0 ? "cri" : "sourire";
    Sa.pose = suite(t, [[0, "debout"], [1.9, "doigt", 0.15], [3.05, "debout", 0.3], [3.4, "baille", 0.35], [4.55, "debout", 0.35]]);
    Sa.vis = t >= 3.45 && t < 4.5 ? "baille" : "ok";
    E.derriere.push(() => poussiere(G.x, 0, t, 3.0, 10, 0.8, 11, { duree: 1.2 }));
    E.devant.push(() => {
      const c = doigtS();
      if (t >= 1.45 && t < 2.2) { trainee(GOKU, 1, 1); lignesVitesse(c ? c.x : 540, c ? c.y : 900, prog(t, 1.45, 1.8), Math.floor(t * 15)); }
      if (t >= 2.2 && t < 3.0) lignesVitesse(c ? c.x : 540, c ? c.y : 900, 1 - prog(t, 2.6, 3.0), Math.floor(t * 15), 200);
      impact(c, t, 2.2, 0.8);
      bulle("Allez Saitama, montre-moi ta force !", t, 0.25, 1.4, GOKU, { dy: 170 });
      bulle("*bâille*… Ok.", t, 3.5, 4.95, SAITAMA, { dy: 170 });
    });
  } else if (t < 10) {               // 2 — Kaioken, then a blitz he barely notices
    G.x = -1.0;
    if (t < 6.45) { E.cam = { pos: lerpv([-0.35, 1.25, 3.6], [-0.45, 1.22, 3.15], easeInOut(prog(t, 5, 6.45))), cible: [-1.0, 1.18, 0], fov: 36 }; E.trait = 3.8; }
    else E.cam = { pos: orbite([0.55, 1.2, 0], lerp(6.6, 6.0, easeInOut(prog(t, 6.45, 10))), 0.32, 1.3), cible: [0.55, 1.15, 0], fov: 36 };
    G.pose = suite(t, [[5, "garde"], [5.25, "transfo", 0.25]]);
    G.bouche = t < 5.25 ? "determine" : "cri";
    const A = [[6.6, [0.05, 0, 0.25], "coup", "esquiveA"], [7.08, [0.12, 0.35, -0.1], "coupHaut", "esquiveB"], [7.56, [0.02, 0, -0.35], "coup", "esquiveBas"], [8.04, [-0.05, 0.12, 0.2], "coupPied", "esquiveA"], [8.52, [0.02, 0, 0], "coup", "esquiveB"]];
    let bouge = 0;
    if (t >= 6.45) {
      let i = -1; for (let n = 0; n < A.length; n++) if (t >= A[n][0] - 0.15) i = n;
      if (i >= 0) {
        const prev = i > 0 ? A[i - 1][1] : [-1.0, 0, 0], k = vifK(prog(t, A[i][0] - 0.15, A[i][0]));
        const p = prev.map((v, n) => lerp(v, A[i][1][n], k));
        G.x = p[0]; G.y = p[1] + Math.sin(k * PI) * 0.12; G.z = p[2];
        G.pose = t < A[i][0] ? P.dash : t < 9.2 ? melange(P.dash, P[A[i][2]], easeOutCubic(prog(t, A[i][0], A[i][0] + 0.08))) : melange(P[A[i][2]], P.garde, easeInOut(prog(t, 9.2, 9.5)));
        if (t > 9.2) G.y = lerp(G.y, 0, prog(t, 9.2, 9.5));
        bouge = t < A[i][0] ? 1 : 0;
      }
      Sa.pose = suite(t, [[6.45, "debout"], ...A.map(a => [a[0] - 0.1, a[3], 0.12]), [8.9, "debout", 0.3]]);
    }
    E.devant.push(() => {
      if (bouge) trainee(GOKU, 1, 1);
      if (t >= 6.45 && t < 8.9) lignesVitesse(540, 900, 0.45, Math.floor(t * 15));
      titre("KAIOKEN !", t, 5.6, 7.0, "#E0141E", "#FF5A3A");
      bulle("T'as fini ?", t, 8.85, 9.95, SAITAMA, { dy: 170 });
    });
  } else if (t < 15) {               // 3 — Super Saiyan, Super Saiyan 2, a palm
    if (t < 13.25) {
      E.cam = { pos: lerpv([-0.6, 2.0, -0.3], [-0.45, 2.05, -0.75], easeInOut(prog(t, 10, 13.25))), cible: [0, 2.15, -2.6], fov: 36 }; E.trait = 4.2;
      Object.assign(G, { x: ROCHER.x, y: ROCHER.h, z: ROCHER.z, ry: 0.3 });
      G.pose = suite(t, [[10, "garde"], [10.15, "transfo", 0.3]]);
      G.bouche = (t > 10.3 && t < 11.4) || (t > 11.95 && t < 12.7) ? "cri" : "determine";
    } else {
      E.cam = { pos: addv(orbite([0.55, 1.2, -0.4], 7.0, 0.3, 1.3), secousse(t, 13.85, 0.45, 0.07)), cible: [0.55, 1.1, -0.4], fov: 36 };
      const k = vifK(prog(t, 13.25, 13.8)), back = easeInOut(prog(t, 14.35, 14.85));
      if (t < 14.35) { G.x = lerp(ROCHER.x, X3, k); G.z = lerp(ROCHER.z, 0, k); G.y = lerp(ROCHER.h, 0, k) + Math.sin(k * PI) * 0.4; G.ry = lerp(0.3, RY_G, k); }
      else { G.x = lerp(X3, -1.2, back); G.y = Math.sin(back * PI) * 0.35; }
      G.pose = suite(t, [[13.25, "dash", 0.1], [13.72, "coup", 0.1], [14.35, "garde", 0.3]]);
      G.bouche = "cri";
    }
    Sa.pose = suite(t, [[10, "debout"], [13.55, "paume", 0.15], [14.6, "debout", 0.3]]);
    E.derriere.push(() => { if (t >= 13.85) { const u = prog(t, 13.85, 14.75); onde(Sa.x - 0.55, 0.2, 0.3 + 5 * easeOutCubic(u), 1 - u, "#FFE08A"); } poussiere(Sa.x - 0.3, 0, t, 13.85, 18, 2.4, 21); });
    E.devant.push(() => {
      if (t >= 13.25 && t < 13.85) { trainee(GOKU, 1, 1); lignesVitesse(540, 900, 0.8, Math.floor(t * 15)); }
      impact(proj(monde(SAITAMA.j.maG)), t, 13.85, 1.3);
      titre("SUPER SAIYAN !", t, 10.85, 12.05, "#E8A800", "#FFE45A");
      titre("SUPER SAIYAN 2 !", t, 12.25, 13.25, "#E8A800", "#7ACBFF");
    });
  } else if (t < 20) {               // 4 — Super Saiyan 3, a caught kick
    E.cam = { pos: addv(orbite([0.15, 1.2, 0], lerp(8.0, 7.2, easeInOut(prog(t, 15, 20))), -0.32, 0.45), secousse(t, 15.35, 1.7, 0.025), secousse(t, 17.62, 0.3, 0.05)), cible: [0.15, 1.3, 0], fov: 38 };
    G.x = -1.2;
    const k = prog(t, 17.25, 17.62), pose4 = [[15, "garde"], [15.15, "transfo", 0.3], [17.25, "dash", 0.12], [17.48, "coupPied", 0.12], [18.4, "debout", 0.4], [18.95, "garde", 0.3]];
    if (t >= 17.25 && t < 18.95) { G.x = lerp(-1.2, XK, easeOutCubic(k)); G.y = t < 18.35 ? Math.sin(k * PI) * 0.35 * (1 - k) + 0.15 * k : lerp(0.15, 0, easeInOut(prog(t, 18.35, 18.85))); }
    if (t >= 18.95) { const b = easeInOut(prog(t, 18.95, 19.4)); G.x = lerp(XK, -0.9, b); G.y = Math.sin(b * PI) * 0.3; }
    G.pose = suite(t, pose4);
    G.bouche = t > 15.35 && t < 16.9 ? "cri" : "determine";
    Sa.pose = suite(t, [[15, "debout"], [17.5, "attrape", 0.12], [18.85, "debout", 0.3]]);
    Sa.vis = t >= 18.6 ? "interesse" : "ok";
    const lift = easeOutCubic(prog(t, 15.4, 16.6)) * (1 - easeIn(prog(t, 17.3, 17.6)));
    cailloux.forEach((c, i) => { const a = i / 12 * TAU + t * 0.4; c.visible = true; c.position.set(-1.2 + Math.cos(a) * (0.7 + (i % 3) * 0.3), 0.05 + lift * (0.25 + (i % 5) * 0.3) + Math.sin(t * 2 + i) * 0.04 * lift, Math.sin(a) * (0.7 + (i % 3) * 0.3)); c.rotation.set(t + i, t * 0.7, 0); });
    E.derriere.push(() => { poussiere(-1.2, 0, t, 15.4, 14, 1.6, 31, { duree: 1.8, alpha: 0.4 }); });
    E.devant.push(() => {
      impact(proj(monde(GOKU.j.geD)), t, 17.62, 0.9);
      titre("SUPER SAIYAN 3 !", t, 15.95, 17.2, "#E8A800", "#FFE45A");
      bulle("Oh. Pas mal.", t, 18.7, 19.95, SAITAMA, { dy: 170 });
    });
  } else if (t < 25) {               // 5 — God, Blue, fist against fist
    if (t < 22.95) {
      E.cam = { pos: lerpv([-0.2, 1.35, 4.0], [-0.3, 1.3, 3.45], easeInOut(prog(t, 20, 22.95))), cible: [-0.9, 1.25, 0], fov: 36 }; E.trait = 3.8;
      G.x = -0.9; G.pose = suite(t, [[20, "garde"], [20.2, "transfo", 0.3]]);
      G.bouche = (t > 20.3 && t < 21.0) || (t > 21.6 && t < 22.3) ? "cri" : "determine";
    } else {
      E.cam = { pos: addv(orbite([0, 1.3, 0], 8.6, 0.28, 1.35), secousse(t, 23.25, 0.6, 0.08)), cible: [0, 1.4, 0], fov: 38 };
      const k = vifK(prog(t, 22.95, 23.25)), b = easeOutCubic(prog(t, 23.45, 24.4));
      G.x = t < 23.45 ? lerp(-0.9, -XC, k) : lerp(-XC, -1.6, b); Sa.x = t < 23.45 ? lerp(SX, XC, k) : lerp(XC, 1.6, b);
      G.pose = suite(t, [[22.95, "dash", 0.08], [23.1, "coup", 0.12], [23.6, "garde", 0.5]]);
      Sa.pose = suite(t, [[22.95, "debout"], [23.0, "coup", 0.15], [23.6, "debout", 0.5]]);
      G.bouche = "cri"; Sa.vis = "interesse";
      E.cape = 0.8; E.recul = t > 23.25 ? 0.3 * (1 - b) : 0;
    }
    E.derriere.push(() => {
      if (t >= 23.25) { const u = prog(t, 23.25, 24.5); onde(0, 0.25, 0.4 + 9 * easeOutCubic(u), 1 - u, "#4AC8FF", 16); }
      poussiere(-1.3, 0, t, 23.45, 10, 1.0, 51, { vx: -0.8 }); poussiere(1.3, 0, t, 23.45, 10, 1.0, 52, { vx: 0.8 });
    });
    E.devant.push(() => {
      const c = proj(monde(GOKU.j.maD).add(monde(SAITAMA.j.maG)).multiplyScalar(0.5));
      anneauCiel(t, 23.25, proj([0, 10, -14]), "#7AD8FF");
      impact(c, t, 23.25, 1.6, "#BFEFFF");
      if (t >= 22.95 && t < 23.6) lignesVitesse(c ? c.x : 540, c ? c.y : 900, 0.8, Math.floor(t * 15));
      titre("SUPER SAIYAN GOD !", t, 20.6, 21.75, "#C8143A", "#FF8A5A");
      titre("SUPER SAIYAN BLUE !", t, 21.9, 22.9, "#1A7AE0", "#8AE8FF");
    });
  } else if (t < 30) {               // 6 — Saitama gets serious
    Sa.x = 1.6; G.x = -1.6;
    Sa.vis = t < 25.7 ? "ok" : "serieux";
    if (t < 27.9) {
      const snap = easeOutCubic(prog(t, 25.7, 26.0));
      E.cam = { pos: addv(lerpv([0.15, 1.7, 1.2], [0.32, 1.7, 0.98], easeInOut(prog(t, 25, 27.9))), [0.06 * snap, 0, -0.12 * snap]), cible: [1.6, 1.68, 0.05], fov: 34 }; E.trait = 4.6;
      Sa.pose = P.debout;
    } else {
      E.cam = { pos: [0.85, 1.25, 4.4], cible: [1.25, 1.1, 0], fov: 36 };
      Sa.pose = suite(t, [[27.9, "debout"], [28.0, "arme", 0.45]]);
      E.cape = 0.95;
    }
    E.devant.push(() => {
      if (t >= 27.9) aspiration(proj(monde(SAITAMA.j.maG)), t, prog(t, 28.1, 28.6));
      bulle("Ok. Là, je suis sérieux.", t, 26.05, 27.85, SAITAMA, { dy: 160 });
      titre("COUP SÉRIEUX", t, 28.45, 29.95, "#C8142A", "#FF6A5A", 300);
    });
  } else if (t < 35) {               // 7 — Ultra Instinct: the punch misses by an inch
    G.x = -1.6; Sa.x = 1.6;
    G.bouche = t < 30.75 ? "determine" : "calme";
    Sa.vis = "serieux";
    if (t < 32.2) {
      E.cam = { pos: lerpv([-0.15, 1.7, 1.2], [-0.32, 1.7, 0.98], easeInOut(prog(t, 30, 32.2))), cible: [-1.6, 1.68, 0.05], fov: 34 }; E.trait = 4.6;
      G.ry = VERS_X - 0.5; G.pose = suite(t, [[30, "garde"], [30.6, "debout", 0.6]]);
      Sa.pose = P.arme;
    } else {
      E.cam = { pos: addv(orbite([-0.5, 1.25, 0.2], 8.0, 0.25, 1.4), secousse(t, 32.55, 0.5, 0.06)), cible: [-0.5, 1.25, 0.2], fov: 38 };
      const k = vifK(prog(t, 32.25, 32.55)), s = easeOutCubic(prog(t, 32.3, 32.52));
      Sa.x = lerp(1.6, XL, k);
      Sa.pose = suite(t, [[32.2, "arme"], [32.38, "serieux", 0.12], [33.5, "garde", 0.6]]);
      G.z = lerp(0, 0.75, s); G.ry = VERS_X - 0.5;
      G.pose = suite(t, [[32.2, "debout"], [32.3, "esquiveB", 0.18], [33.6, "garde", 0.6]]);
      E.cape = 0.9;
    }
    E.derriere.push(() => { if (t >= 32.55) { poussiere(-2.6, 0, t, 32.55, 16, 3.0, 61, { vx: -3, duree: 1.8 }); tourbillon({ x: 260, y: 560 }, t, 32.55, prog(t, 32.55, 32.8) * (1 - prog(t, 34.3, 34.95))); } });
    E.devant.push(() => {
      if (t >= 32.25 && t < 33.0) { const c = proj(monde(SAITAMA.j.maG)); lignesVitesse(c ? c.x : 540, c ? c.y : 900, 1 - prog(t, 32.7, 33.0), Math.floor(t * 15)); }
      titre("ULTRA INSTINCT", t, 30.85, 32.2, "#5A6A8A", "#E8F0FF");
    });
  } else if (t < 40) {               // 8 — KAMEHAMEHA
    Object.assign(G, { x: -2.2, z: 0.25, ry: VERS_X - 0.1, bouche: t < 35.2 ? "determine" : "cri" });
    G.pose = suite(t, [[35, "garde"], [35.1, "charge", 0.35], [37.45, "tir", 0.1]]);
    Sa.x = lerp(0.9, 3.8, easeOutCubic(prog(t, 37.6, 39.6))); Sa.ry = -VERS_X + 0.1;
    Sa.pose = suite(t, [[35, "garde"], [37.3, "bloque", 0.15], [39.5, "debout", 0.4]]);
    Sa.vis = t < 39.45 ? "serieux" : "ok";
    E.cape = t > 37.45 ? 1 : 0.4; E.recul = t > 37.5 && t < 39.6 ? 0.25 : 0;
    E.cam = { pos: addv(lerpv([-5.5, 1.3, 5.4], [-5.8, 1.25, 5.7], easeInOut(prog(t, 35, 40))), secousse(t, 37.5, 2.0, 0.03)), cible: [-0.75, 1.05, -0.3], fov: 40 }; E.trait = 3.2;
    E.derriere.push(() => sillons(0.9, Sa.x - 0.05, 0, 1));
    E.devant.push(() => {
      const fwd = new THREE.Vector3(Math.sin(G.ry), 0, Math.cos(G.ry));
      const bp = mains(GOKU).add(fwd.clone().multiplyScalar(t < 37.45 ? 0.02 : 0.14));
      const r = t < 37.45 ? lerp(0.04, 0.2, easeOutCubic(prog(t, 35.15, 37.4))) : 0.2, k = prog(t, 37.45, 37.7) * (1 - prog(t, 39.45, 39.8));
      if (t < 37.5 || k < 0.05) boule(proj(bp), taillePx(bp, r) * (t < 37.45 ? 1 : 1 - prog(t, 39.45, 39.8)), t);
      if (k > 0) { const e = mains(SAITAMA).add(new THREE.Vector3(-0.15, 0, 0)); const a = proj(bp); rayon(a, proj(e), taillePx(bp, 0.2), taillePx(e, 0.3), k, t); if (a) lignesVitesse(a.x, a.y, 0.35 * k, Math.floor(t * 15), 260); }
      const syl = [["KA", 35.3], ["MÉ", 35.8], ["HA", 36.3], ["MÉ", 36.85]].filter(s => t >= s[1]).map(s => s[0]);
      if (syl.length && t < 37.45) ecrire(syl.join("-") + "…", CX, 420, 120, { police: "AntonX", couleur: "#FFFFFF", contour: ENCRE_T, ep: 0.1, contour2: "#1A7AE0", lueur: "#8AE8FF", flou: 30, espace: 6 });
      if (t >= 37.45 && t < 39.0) { const p = easeOutBack(prog(t, 37.45, 37.65), 2); ctx.save(); ctx.translate(CX, 420); ctx.scale(p, p); ecrire("HAAA !", 0, 0, 170, { police: "AntonX", couleur: "#FFFFFF", contour: ENCRE_T, ep: 0.1, contour2: "#1A7AE0", lueur: "#8AE8FF", flou: 40, espace: 6, alpha: 1 - prog(t, 38.7, 39.0) }); ctx.restore(); }
    });
  } else {                           // 9 — the dust settles
    Object.assign(Sa, { x: 3.8, ry: -VERS_X + 0.45 });
    Sa.pose = suite(t, [[40, "assisBas"], [41.2, "assis", 0.35]]); Sa.vis = t < 41 ? "ok" : "sourire";
    const k = prog(t, 40.4, 42.0);
    G.x = lerp(1.0, 2.75, k); G.ry = VERS_X - 0.3;
    G.pose = t < 40.4 ? P.debout : t < 42.0 ? melange(P.debout, marche(k * 9.5 * PI), clamp(Math.min(k * 8, (1 - k) * 8))) : suite(t, [[42.0, "debout"], [42.3, "tendMain", 0.35]]);
    G.bouche = t < 42.25 ? "sourire" : "rire";
    E.cam = { pos: lerpv([2.55, 1.2, 6.7], [2.7, 1.15, 5.9], easeInOut(prog(t, 40, 45))), cible: [3.2, 1.05, 0], fov: 38 };
    E.cape = 0.3;
    E.derriere.push(() => { sillons(0.9, 3.75, 0, 1); poussiere(3.8, 0, t, 39.6, 16, 2.4, 41, { duree: 3.2, alpha: 0.5 }); });
    E.devant.push(() => {
      bulle("Enfin… un vrai combat.", t, 40.9, 42.55, SAITAMA, { dy: 150 });
      bulle("Hé hé ! On remet ça demain ?", t, 42.65, 44.9, GOKU, { dy: 170 });
      titre("VICTOIRE DE GOKU !", t, 43.2, 45.2, "#E8A800", "#FFE45A", 1560);
    });
  }

  poser(GOKU, pose(G.pose), { x: G.x, y: G.y, z: G.z, ry: G.ry, souffle: true, t });
  poser(SAITAMA, pose(Sa.pose), { miroir: true, x: Sa.x, y: Sa.y, z: Sa.z, ry: Sa.ry, souffle: true, t: t + 1 });
  GOKU.faceMat.map = visageGoku(G.bouche, f.iris, { brows: f.sansSourcils ? 0 : 1, ferme: G.bouche === "rire", rire: G.bouche === "rire" });
  SAITAMA.faceMat.map = visageSaitama(Sa.vis);
  vent(t, E.cape + (auraForce(t) > 0 ? 0.15 : 0), E.recul);
  const af = auraForce(t);
  E.derriere.unshift(() => { ombre(GOKU); ombre(SAITAMA); aura(GOKU, f, af, t); });
  if (f.eclairs) E.devant.unshift(() => eclairs(GOKU, t, af));
  return E;
}
function vifK(x) { return easeInOutExpo(x); }

// ---------------------------------------------------------------- frame: decor, effects behind, figures, effects in front, text
function rendre(t) {
  const E = scene3d(t);
  TRAIT.px.value = E.trait;
  st.scene.updateMatrixWorld(true);
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const vue = { fov: E.cam.fov, pos: E.cam.pos, cible: E.cam.cible };
  persos.visible = false; decor.visible = true;
  st.tourner(ctx, 0, 0, W, H, vue);
  for (const fn of E.derriere) fn();
  persos.visible = true; decor.visible = false;
  st.tourner(ctx, 0, 0, W, H, vue);
  decor.visible = true;
  for (const fn of E.devant) fn();
}
window.render = rendre;
window.__audit = t => {
  AUD = []; rendre(t);
  const hors = AUD.filter(e => e.px < 47.99 || e.x0 < ZONE.x0 - 22 || e.x1 > ZONE.x1 + 1 || e.y0 < ZONE.y0 || e.y1 > ZONE.y1 + 1)
    .map(e => ({ s: e.s, px: +e.px.toFixed(1), x0: Math.round(e.x0), x1: Math.round(e.x1), y0: Math.round(e.y0), y1: Math.round(e.y1) }));
  const min = AUD.reduce((a, e) => Math.min(a, e.px), 999); AUD = null;
  return { hors, min };
};

// ---------------------------------------------------------------- sound: generated score, wind bed, every hit and power-up
for (const a of [0, 9, 18, 27, 36]) sfx(a, "vent", { dur: 10, gain: 0.35 });
sfx(1.45, "whoosh", { dur: 0.6, gain: 0.8 }); sfx(2.2, "impact_small", { gain: 0.8 }); sfx(3.0, "swish", { gain: 0.6 }); sfx(3.05, "rumble", { dur: 0.9, gain: 0.4 });
sfx(5.3, "aura", { dur: 1.6, gain: 0.85 }); sfx(5.55, "boom", { gain: 0.35 });
for (const a of [6.6, 7.08, 7.56, 8.04, 8.52]) { sfx(a - 0.16, "whoosh", { dur: 0.25, gain: 0.55, pan: 0.2 }); sfx(a, "swish", { gain: 0.7, pan: -0.2 }); }
sfx(10.5, "aura", { dur: 1.8, gain: 0.9 }); sfx(10.75, "boom", { gain: 0.45 });
sfx(12.0, "aura", { dur: 1.3, gain: 0.8 }); for (const a of [12.2, 12.5, 12.85, 13.1]) sfx(a, "spark", { gain: 0.5 });
sfx(13.25, "whoosh", { dur: 0.6, gain: 0.9 }); sfx(13.85, "impact", { gain: 0.9 }); sfx(13.85, "boom", { gain: 0.5 });
sfx(15.3, "rumble", { dur: 2.0, gain: 0.8 }); sfx(15.7, "aura", { dur: 1.8, gain: 0.9 }); for (const a of [16.0, 16.4, 16.9]) sfx(a, "spark", { gain: 0.45 });
sfx(17.25, "whoosh", { dur: 0.4, gain: 0.8 }); sfx(17.62, "hit", { gain: 0.8 }); sfx(18.4, "swish", { gain: 0.4 });
sfx(20.25, "aura", { dur: 1.5, gain: 0.85 }); sfx(21.55, "aura", { dur: 1.4, gain: 0.85 });
sfx(22.95, "whoosh", { dur: 0.3, gain: 0.9 }); sfx(23.25, "impact_deep", { gain: 1.0 }); sfx(23.25, "boom", { gain: 0.6 }); sfx(23.3, "braam", { gain: 0.35 });
sfx(25.7, "braam", { gain: 0.45 }); sfx(27.95, "vent", { dur: 2.4, gain: 0.8 }); sfx(28.0, "rise", { dur: 2.0, gain: 0.7 });
sfx(30.65, "montee", { dur: 2.2, gain: 0.8 }); sfx(30.75, "chime", { gain: 0.5 });
sfx(32.25, "whoosh", { dur: 0.45, gain: 1.0 }); sfx(32.55, "boom", { gain: 0.7 }); sfx(32.6, "vent", { dur: 2.4, gain: 0.9 });
sfx(35.05, "kicharge", { dur: 2.4, gain: 0.9 }); sfx(37.45, "beam", { dur: 2.3, gain: 0.95 }); sfx(37.6, "impact_deep", { gain: 0.6 }); sfx(37.6, "rumble", { dur: 2.0, gain: 0.6 });
sfx(39.8, "vent", { dur: 5.2, gain: 0.5 });

window.ready = Promise.all(["MontX", "AntonX"].map(f => document.fonts.load(`100px ${f}`))).then(() => {
  window.TIMELINE = {
    FPS: 30, DURATION: DUREE, LOUDNESS: -14,
    MUSIC: { style: "combat", bpm: 140, majeur: 40.0, gain: 0.85,
      niveau: [[0, 0.55], [2.2, 0.62], [5.3, 0.78], [10.4, 0.86], [15, 0.9], [20.2, 0.95], [24.8, 0.95], [25.2, 0.3], [28, 0.4], [30.5, 0.5], [32.2, 0.75], [35, 0.85], [37.4, 1.0], [40, 0.6], [45, 0.5]] },
    EXPORT: { crf: 16, jpeg: 1, rec709: true, audio: { rate: 48000, bitrate: "320k" } },
  };
  return true;
});
