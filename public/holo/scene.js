// La scène 3D : caméra en orbite, table holographique, objets, fond caméra
// teinté et halo lumineux (bloom). Fournit aussi les outils de géométrie
// écran ↔ monde dont le manipulateur a besoin.
//
// Pour se repérer : sous chaque objet, une ligne de hauteur et une empreinte
// au sol ; une grille et une boussole (N, E, S, O) sur la table ; les objets
// sont dessinés du plus loin au plus proche, chacun voilant ce qu'il cache.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SHAPES, buildShape, withCue, BODY_OPACITY } from "./shapes.js";

export const COLORS = {
  base: new THREE.Color("#38d9ff"),
  hover: new THREE.Color("#c4f6ff"),
  selected: new THREE.Color("#ff9a3c"),
  grabbed: new THREE.Color("#ffb257"),
};

const BG = new THREE.Color("#02070d");
const WHITE = new THREE.Color("#ffffff");
const TABLE_Y = -2.7;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

let nextId = 1;

function ringXZ(r, n = 64) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

// Repère au sol d'un objet : ligne pointillée jusqu'à la table, anneau et halo
// à l'aplomb (on lit sa hauteur et sa place sur la table).
function makeMarker() {
  const group = new THREE.Group();
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  lineGeo.setAttribute("lineDistance", new THREE.BufferAttribute(new Float32Array(2), 1));
  const lineMat = new THREE.LineDashedMaterial({ color: COLORS.base, dashSize: 0.14, gapSize: 0.11, opacity: 0.5, ...additive });
  const line = new THREE.Line(lineGeo, lineMat);
  line.frustumCulled = false;
  const ringMat = new THREE.LineBasicMaterial({ color: COLORS.base, opacity: 0.6, ...additive });
  const foot = new THREE.Group();
  foot.add(new THREE.LineLoop(ringXZ(1), ringMat));
  const cross = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.22, 0, 0),
    new THREE.Vector3(0.22, 0, 0),
    new THREE.Vector3(0, 0, -0.22),
    new THREE.Vector3(0, 0, 0.22),
  ]);
  foot.add(new THREE.LineSegments(cross, ringMat));
  const discMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: COLORS.base.clone() }, uAlpha: { value: 0.2 } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 uColor; uniform float uAlpha; varying vec2 vP; void main(){ float r = length(vP); gl_FragColor = vec4(uColor, uAlpha * pow(max(0.0, 1.0 - r), 1.6)); }",
    side: THREE.DoubleSide,
    ...additive,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), discMat);
  disc.rotation.x = -Math.PI / 2;
  foot.add(disc);
  group.add(line, foot);
  group.traverse((o) => (o.renderOrder = 5));
  return { group, line, foot, lineMat, ringMat, discMat };
}

export class HoloObject {
  constructor(type, holo) {
    this.id = nextId++;
    this.type = type;
    this.name = `${SHAPES[type]?.label ?? "Objet"} ${String(this.id).padStart(2, "0")}`;
    // Profondeur de l'objet vue de la caméra (avant / arrière) + brume commune.
    this.cue = { uNear: { value: 0 }, uFar: { value: 1e6 }, uFogNear: holo.fog.uFogNear, uFogFar: holo.fog.uFogFar };
    const made = buildShape(type, COLORS.base, this.cue);
    this.group = made.group;
    this.mats = made.mats;
    this.bodies = [];
    this.glows = [];
    this.group.traverse((o) => {
      if (o.userData.body) this.bodies.push(o);
      else if (o.isMesh || o.isLine || o.isPoints) this.glows.push(o);
    });
    this.rank = -1;
    this.viewDepth = 0;
    this.marker = makeMarker();
    holo.markers.add(this.marker.group);
    this.tick = made.tick;
    this.root = new THREE.Group();
    this.root.add(this.group);
    this.s = 1;
    this.anim = 0;
    this.born = performance.now();
    this.dying = 0;
    this.hover = false;
    this.selected = false;
    this.grabbed = false;
    this.color = COLORS.base.clone();
    this.base = COLORS.base.clone();
    this.hue = null;
    this.spin = 0;
    this._target = new THREE.Color();
    const box = new THREE.Box3().setFromObject(this.group);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    this.group.position.sub(sphere.center);
    this.radius = sphere.radius;
    holo.scene.add(this.root);
  }

  // Ordre de dessin : rang 0 = le plus loin. Le corps sombre d'un objet passe
  // avant ses traits lumineux et après tout ce qui est derrière lui.
  setRank(i) {
    if (i === this.rank) return;
    this.rank = i;
    for (const b of this.bodies) b.renderOrder = 10 + i * 2;
    for (const g of this.glows) g.renderOrder = 11 + i * 2;
  }

  updateMarker(opacity, show) {
    const m = this.marker;
    const p = this.position;
    const R = this.worldRadius();
    const h = p.y - TABLE_Y;
    m.group.visible = show && h > 0.2 && opacity > 0.01;
    if (!m.group.visible) return;
    const top = Math.max(TABLE_Y, p.y - R * 0.35);
    const pos = m.line.geometry.attributes.position;
    pos.setXYZ(0, p.x, top, p.z);
    pos.setXYZ(1, p.x, TABLE_Y, p.z);
    pos.needsUpdate = true;
    const dist = m.line.geometry.attributes.lineDistance;
    dist.setX(1, top - TABLE_Y);
    dist.needsUpdate = true;
    m.foot.position.set(p.x, TABLE_Y + 0.01, p.z);
    m.foot.scale.setScalar(Math.max(0.35, R * 0.6));
    const hot = this.grabbed || this.selected ? 1.5 : this.hover ? 1.25 : 1;
    const far = Math.min(1, Math.max(0.45, 1.15 - h / 12));
    m.lineMat.color.copy(this.color);
    m.ringMat.color.copy(this.color);
    m.discMat.uniforms.uColor.value.copy(this.color);
    m.lineMat.opacity = 0.55 * hot * opacity;
    m.ringMat.opacity = 0.5 * hot * far * opacity;
    m.discMat.uniforms.uAlpha.value = 0.2 * hot * far * opacity;
  }

  get position() {
    return this.root.position;
  }

  get quaternion() {
    return this.root.quaternion;
  }

  update(t, now, markersOn = true) {
    let k = Math.min(1, (now - this.born) / 380);
    k = 1 - (1 - k) ** 3;
    let opacity = k;
    let grow = 0.35 + 0.65 * k;
    if (this.dying) {
      const d = Math.min(1, (now - this.dying) / 320);
      opacity *= 1 - d;
      grow *= 1 + d * 0.6;
    }
    this.root.scale.setScalar(this.s * grow);
    // Couleur propre de l'objet ; un objet resté cyan passe à l'orange quand on
    // le tient ou le sélectionne, un objet coloré s'éclaircit seulement.
    const target = this._target.copy(this.base);
    if (this.grabbed) {
      if (this.hue) target.lerp(WHITE, 0.3);
      else target.copy(COLORS.grabbed);
    } else if (this.selected) {
      if (!this.hue) target.copy(COLORS.selected);
    } else if (this.hover) {
      target.lerp(WHITE, this.hue ? 0.35 : 0.6);
    }
    this.color.lerp(target, 0.25);
    const boost = this.grabbed ? 0.25 : this.hover ? 0.2 : this.selected ? 0.08 : 0;
    const { fill, line, point, dash } = this.mats;
    fill.uniforms.uColor.value.copy(this.color);
    fill.uniforms.uTime.value = t;
    fill.uniforms.uOpacity.value = opacity;
    fill.uniforms.uBoost.value += (boost - fill.uniforms.uBoost.value) * 0.25;
    line.color.copy(this.color);
    line.opacity = 0.9 * opacity;
    point.color.copy(this.color);
    point.opacity = opacity;
    dash.color.copy(this.color);
    dash.opacity = 0.65 * opacity;
    this.mats.body.opacity = BODY_OPACITY * opacity;
    const R = this.worldRadius();
    this.cue.uNear.value = this.viewDepth - R * 0.35;
    this.cue.uFar.value = this.viewDepth + R;
    this.updateMarker(opacity, markersOn);
    if (this.tick) this.tick(t);
  }

  setColor(hex) {
    const c = new THREE.Color(hex);
    this.hue = c.equals(COLORS.base) ? null : `#${c.getHexString()}`;
    this.base.copy(c);
  }

  worldRadius() {
    return this.radius * this.s;
  }

  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o) => o.geometry?.dispose());
    Object.values(this.mats).forEach((m) => m.dispose());
    const m = this.marker;
    m.group.removeFromParent();
    m.group.traverse((o) => o.geometry?.dispose());
    [m.lineMat, m.ringMat, m.discMat].forEach((x) => x.dispose());
  }

  serialize() {
    const p = this.position;
    const q = this.quaternion;
    const d = { type: this.type, n: this.name, p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], s: this.s };
    if (this.hue) d.c = this.hue;
    if (this.spin) d.w = this.spin;
    return d;
  }
}

// Lettre de la boussole, toujours tournée vers la caméra.
function makeLabel(text, color) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 96;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    const c = cv.getContext("2d");
    c.clearRect(0, 0, 96, 96);
    c.font = "600 60px 'Chakra Petch', system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.shadowColor = color;
    c.shadowBlur = 6;
    c.fillStyle = color;
    c.fillText(text, 48, 52);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.7, depthWrite: false }));
  sprite.scale.setScalar(0.6);
  sprite.renderOrder = 4;
  return sprite;
}

export class HoloScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setClearColor(BG, 1);
    this.scene = new THREE.Scene();
    this.scene.background = BG;
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    this.scene.add(this.camera);
    this.orbit = { theta: 0, phi: 1.36, radius: 14, target: new THREE.Vector3(0, -0.2, 0) };
    this.orbitTween = null;
    this.onViewChange = null;
    this.objects = [];
    // Brume : les objets loin derrière le centre de la table pâlissent.
    this.fog = { uFogNear: { value: 1e6 }, uFogFar: { value: 2e6 } };
    this.markers = new THREE.Group();
    this.markersOn = true;
    this.scene.add(this.markers);
    this.W = 1;
    this.H = 1;
    this.bloomOn = true;
    this.ray = new THREE.Raycaster();
    this._v = new THREE.Vector3();
    this._sphere = new THREE.Sphere();
    this._box = new THREE.Box3();
    this._c = new THREE.Vector3();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.4, 0.32);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.buildTable();
    this.buildBackdrop();
    this.applyOrbit();
  }

  buildTable() {
    const table = new THREE.Group();
    table.position.y = -2.7;
    const add = (o) => (table.add(o), o);
    const lineMat = (opacity) =>
      new THREE.LineBasicMaterial({ color: COLORS.base, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = (r, opacity, n = 160) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(opacity));
    };
    [
      [1.6, 0.35],
      [3.0, 0.55],
      [3.12, 0.25],
      [4.6, 0.7],
    ].forEach(([r, o]) => add(ring(r, o)));

    const dashPts = [];
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      dashPts.push(new THREE.Vector3(Math.cos(a) * 3.8, 0, Math.sin(a) * 3.8));
    }
    const dash = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(dashPts),
      new THREE.LineDashedMaterial({ color: COLORS.base, dashSize: 0.5, gapSize: 0.25, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    dash.computeLineDistances();
    add(dash);

    const ticks = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const len = i % 6 === 0 ? 0.45 : 0.2;
      ticks.push(new THREE.Vector3(Math.cos(a) * 4.7, 0, Math.sin(a) * 4.7));
      ticks.push(new THREE.Vector3(Math.cos(a) * (4.7 + len), 0, Math.sin(a) * (4.7 + len)));
    }
    const tickRing = add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), lineMat(0.5)));

    const disc = add(
      new THREE.Mesh(
        new THREE.CircleGeometry(4.6, 96),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: COLORS.base.clone() } },
          vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader:
            "uniform vec3 uColor; varying vec2 vP; void main(){ float r = length(vP)/4.6; float a = 0.06*smoothstep(1.0,0.2,r) + 0.08*smoothstep(0.03,0.0,abs(fract(r*9.0)-0.5)-0.45); gl_FragColor = vec4(uColor, a); }",
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      ),
    );
    disc.rotation.x = -Math.PI / 2;

    const cone = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(4.9, 3.4, 6.2, 64, 1, true),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: COLORS.base.clone() } },
          vertexShader: "varying float vY; void main(){ vY = position.y/6.2 + 0.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader: "uniform vec3 uColor; varying float vY; void main(){ gl_FragColor = vec4(uColor, 0.03*(1.0-vY)*(1.0-vY)); }",
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      ),
    );
    cone.position.y = 3.1;

    // Grille au sol : un trait par unité, un plus marqué toutes les 3, les
    // deux axes au centre ; elle s'efface dans la brume au loin.
    const tableCue = { uNear: { value: 1e6 }, uFar: { value: 2e6 }, ...this.fog };
    const gridLines = (step, skip, opacity) => {
      const pts = [];
      for (let v = -18; v <= 18; v += step) {
        if (skip(v)) continue;
        pts.push(new THREE.Vector3(v, 0, -18), new THREE.Vector3(v, 0, 18), new THREE.Vector3(-18, 0, v), new THREE.Vector3(18, 0, v));
      }
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), withCue(new THREE.LineBasicMaterial({ color: COLORS.base, opacity, ...additive }), tableCue));
      l.position.y = -0.02;
      return add(l);
    };
    gridLines(1, (v) => v % 3 === 0, 0.05);
    gridLines(3, (v) => v === 0, 0.12);
    const axes = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-18, 0, 0), new THREE.Vector3(18, 0, 0), new THREE.Vector3(0, 0, -18), new THREE.Vector3(0, 0, 18)]);
    const axisLines = add(new THREE.LineSegments(axes, withCue(new THREE.LineBasicMaterial({ color: COLORS.base, opacity: 0.26, ...additive }), tableCue)));
    axisLines.position.y = -0.015;

    // Boussole : N (orange) au fond de la vue de départ, puis E, S, O.
    for (const [txt, x, z, col] of [
      ["N", 0, -5.75, "#ff9a3c"],
      ["E", 5.75, 0, "#7fe6ff"],
      ["S", 0, 5.75, "#7fe6ff"],
      ["O", -5.75, 0, "#7fe6ff"],
    ]) {
      const label = add(makeLabel(txt, col));
      label.position.set(x, 0.32, z);
    }

    const n = 260;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 4.4;
      pos.set([Math.cos(a) * r, Math.random() * 7, Math.sin(a) * r], i * 3);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = add(
      new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ color: COLORS.base, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
      ),
    );

    this.scene.add(table);
    this.table = { group: table, dash, tickRing, dust };
  }

  // Fond : l'image de la caméra, en miroir, teintée cyan, accrochée à la caméra 3D.
  buildBackdrop() {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: null },
        k: { value: new THREE.Vector2(1, 1) },
        opacity: { value: 0.35 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `
        uniform sampler2D map; uniform vec2 k; uniform float opacity; varying vec2 vUv;
        void main(){
          vec2 uv = vec2(0.5 - (vUv.x - 0.5) * k.x, 0.5 + (vUv.y - 0.5) * k.y);
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.008, 0.027, 0.05, 1.0); return; }
          vec3 c = texture2D(map, uv).rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          vec3 holo = mix(vec3(0.004, 0.02, 0.04), vec3(0.12, 0.36, 0.5), l);
          float scan = 0.88 + 0.12 * sin(vUv.y * 900.0);
          gl_FragColor = vec4(mix(vec3(0.008, 0.027, 0.05), holo * scan, opacity), 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.backdrop.renderOrder = -10;
    this.backdrop.frustumCulled = false;
    this.backdrop.visible = false;
    this.backdrop.position.z = -300;
    this.camera.add(this.backdrop);
  }

  setVideo(video) {
    if (this.videoTex) this.videoTex.dispose();
    this.video = video;
    if (!video) {
      this.backdrop.visible = false;
      return;
    }
    this.videoTex = new THREE.VideoTexture(video);
    this.videoTex.colorSpace = THREE.SRGBColorSpace;
    this.backdrop.material.uniforms.map.value = this.videoTex;
    this.backdrop.visible = this.showVideo !== false;
  }

  setVideoLook(show, opacity) {
    this.showVideo = show;
    this.backdrop.material.uniforms.opacity.value = opacity;
    this.backdrop.visible = Boolean(show && this.video);
  }

  // mapping = { kx, ky } : même transformation que celle des repères de la main.
  setVideoMapping(kx, ky) {
    this.backdrop.material.uniforms.k.value.set(kx, ky);
  }

  resize(w, h) {
    this.W = w;
    this.H = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.composer.setSize(w, h);
    // Écran en hauteur (téléphone) : on recule pour que la table tienne en largeur.
    this.fitK = Math.min(2.2, Math.max(1, 1.25 / this.camera.aspect));
    this.applyOrbit();
    const dist = 300;
    const hh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.backdrop.scale.set(hh * this.camera.aspect, hh, 1);
  }

  applyOrbit() {
    const o = this.orbit;
    o.phi = THREE.MathUtils.clamp(o.phi, 0.12, 1.75);
    o.radius = THREE.MathUtils.clamp(o.radius, 5, 40);
    const s = Math.sin(o.phi);
    const r = o.radius * (this.fitK || 1);
    this.camera.position.set(o.target.x + r * s * Math.sin(o.theta), o.target.y + r * Math.cos(o.phi), o.target.z + r * s * Math.cos(o.theta));
    this.camera.lookAt(o.target);
    this.camera.updateMatrixWorld();
  }

  // Vues toutes faites, avec une transition douce.
  animateOrbit(to, dur = 520) {
    const o = this.orbit;
    this.orbitTween = { from: { theta: o.theta, phi: o.phi, radius: o.radius, target: o.target.clone() }, to, t0: performance.now(), dur };
  }

  viewPreset(name) {
    const o = this.orbit;
    const near = (a) => o.theta - wrap(o.theta - a);
    const presets = {
      front: { theta: near(0), phi: 1.36 },
      top: { theta: near(0), phi: 0.14, radius: Math.max(o.radius, 15) },
      side: { theta: near(Math.PI / 2), phi: 1.42 },
      reset: { theta: near(0), phi: 1.36, radius: 14, target: new THREE.Vector3(0, -0.2, 0) },
    };
    this.animateOrbit({ theta: o.theta, phi: o.phi, radius: o.radius, ...presets[name] });
  }

  resetView() {
    this.orbitTween = null;
    Object.assign(this.orbit, { theta: 0, phi: 1.36, radius: 14 });
    this.orbit.target.set(0, -0.2, 0);
    this.applyOrbit();
  }

  axes() {
    const q = this.camera.quaternion;
    return {
      right: new THREE.Vector3(1, 0, 0).applyQuaternion(q),
      up: new THREE.Vector3(0, 1, 0).applyQuaternion(q),
      forward: new THREE.Vector3(0, 0, -1).applyQuaternion(q),
    };
  }

  rayDir(px, py) {
    const v = new THREE.Vector3((px / this.W) * 2 - 1, -(py / this.H) * 2 + 1, 0.5).unproject(this.camera);
    return v.sub(this.camera.position).normalize();
  }

  // Point du monde sous (px, py), à la profondeur donnée le long de l'axe de vue.
  pointAt(px, py, depth) {
    const dir = this.rayDir(px, py);
    const f = this.axes().forward;
    const t = depth / Math.max(0.05, dir.dot(f));
    return this.camera.position.clone().addScaledVector(dir, t);
  }

  depthOf(p) {
    return this._v.copy(p).sub(this.camera.position).dot(this.axes().forward);
  }

  project(p) {
    const v = this._v.copy(p).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.W, y: ((1 - v.y) / 2) * this.H, behind: v.z > 1 };
  }

  // Rectangle écran qui entoure l'objet (coins de sa boîte englobante projetés).
  screenBox(obj) {
    const box = this._box.setFromObject(obj.root);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      this._c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const p = this.project(this._c);
      if (p.behind) return null;
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    return { x0, y0, x1, y1 };
  }

  pixelRadius(obj) {
    const d = Math.max(0.5, this.depthOf(obj.position));
    return (obj.worldRadius() / d) * (this.H / 2) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
  }

  // Objet sous le point écran : rayon contre les sphères englobantes, puis aimant
  // à l'écran pour attraper sans viser au pixel près.
  // Coût de visée d'un objet depuis le point (px, py) : moins de 1 quand le
  // point est sur l'objet (0 au centre), de 1 à 2 dans la marge « aimant »
  // autour, Infinity au-delà. Même classement que pick().
  targetCost(o, px, py, magnet) {
    if (o.dying) return Infinity;
    const p = this.project(o.position);
    if (p.behind) return Infinity;
    const r = Math.max(1, this.pixelRadius(o));
    const d = Math.hypot(p.x - px, p.y - py);
    if (d <= r) return d / r;
    const gap = d - r;
    return gap < magnet ? 1 + gap / magnet : Infinity;
  }

  pick(px, py, magnet = 36) {
    this.ray.ray.origin.copy(this.camera.position);
    this.ray.ray.direction.copy(this.rayDir(px, py));
    // Parmi les objets touchés, celui dont le centre est le plus proche du
    // curseur (relativement à sa taille) : un petit objet devant ou derrière un
    // grand reste attrapable.
    let best = null;
    let bestScore = Infinity;
    for (const o of this.objects) {
      if (o.dying) continue;
      this._sphere.set(o.position, o.worldRadius() * 0.92);
      if (!this.ray.ray.intersectsSphere(this._sphere)) continue;
      const p = this.project(o.position);
      const score = Math.hypot(p.x - px, p.y - py) / Math.max(1, this.pixelRadius(o));
      if (score < bestScore) {
        bestScore = score;
        best = o;
      }
    }
    if (best) return best;
    let bestPx = magnet;
    for (const o of this.objects) {
      if (o.dying) continue;
      const p = this.project(o.position);
      if (p.behind) continue;
      const gap = Math.hypot(p.x - px, p.y - py) - this.pixelRadius(o);
      if (gap < bestPx) {
        bestPx = gap;
        best = o;
      }
    }
    return best;
  }

  add(type, data) {
    const o = new HoloObject(type, this);
    if (data) {
      o.position.fromArray(data.p);
      o.quaternion.fromArray(data.q);
      o.s = data.s;
      if (data.n) o.name = data.n;
      if (data.c) o.setColor(data.c);
      if (data.w) o.spin = data.w;
      o.born = performance.now() - (data.instant ? 1000 : 0);
    }
    this.objects.push(o);
    return o;
  }

  remove(o, animate = true) {
    if (o.dying) return;
    if (!animate) {
      o.dispose();
      this.objects = this.objects.filter((x) => x !== o);
      return;
    }
    o.dying = performance.now();
  }

  clear() {
    this.objects.forEach((o) => o.dispose());
    this.objects = [];
  }

  serialize() {
    return this.objects.filter((o) => !o.dying).map((o) => o.serialize());
  }

  load(list) {
    this.clear();
    list.forEach((d) => {
      if (SHAPES[d.type]) this.add(d.type, { ...d, instant: true });
    });
  }

  render(now) {
    const t = now / 1000;
    this.table.dash.rotation.y = t * 0.12;
    this.table.tickRing.rotation.y = -t * 0.04;
    const pos = this.table.dust.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + 0.004;
      if (y > 7) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    if (this.orbitTween) {
      const v = this.orbitTween;
      const k = Math.min(1, (now - v.t0) / v.dur);
      const e = 1 - (1 - k) ** 3;
      const o = this.orbit;
      o.theta = v.from.theta + (v.to.theta - v.from.theta) * e;
      o.phi = v.from.phi + (v.to.phi - v.from.phi) * e;
      o.radius = v.from.radius + (v.to.radius - v.from.radius) * e;
      if (v.to.target) o.target.lerpVectors(v.from.target, v.to.target, e);
      this.applyOrbit();
      if (k >= 1) {
        this.orbitTween = null;
        this.onViewChange?.();
      }
    }
    // Brume : l'objet le plus proche reste en pleine lumière, ceux de derrière
    // pâlissent avec la distance (la grille aussi). Ordre de dessin du plus
    // loin au plus proche.
    const inv = this.camera.matrixWorldInverse;
    let nearest = Infinity;
    for (const o of this.objects) {
      o.viewDepth = -this._v.copy(o.position).applyMatrix4(inv).z;
      if (!o.dying) nearest = Math.min(nearest, o.viewDepth);
    }
    const focus = this.orbit.radius * (this.fitK || 1);
    const lead = Math.max(focus - 5, Math.min(nearest, focus + 6));
    this.fog.uFogNear.value = lead - 0.5;
    this.fog.uFogFar.value = lead + 7.5;
    [...this.objects].sort((a, b) => b.viewDepth - a.viewDepth).forEach((o, i) => o.setRank(i));
    this.markers.visible = this.markersOn;
    for (const o of [...this.objects]) {
      o.update(t, now, this.markersOn);
      if (o.dying && now - o.dying > 330) {
        o.dispose();
        this.objects = this.objects.filter((x) => x !== o);
      }
    }
    if (this.bloomOn) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
