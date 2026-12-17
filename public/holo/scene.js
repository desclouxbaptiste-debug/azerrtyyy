// La scène 3D : caméra en orbite, table holographique, objets, fond caméra
// teinté et halo lumineux (bloom). Fournit aussi les outils de géométrie
// écran ↔ monde dont le manipulateur a besoin.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SHAPES, buildShape } from "./shapes.js";

export const COLORS = {
  base: new THREE.Color("#38d9ff"),
  hover: new THREE.Color("#c4f6ff"),
  selected: new THREE.Color("#ff9a3c"),
  grabbed: new THREE.Color("#ffb257"),
};

const BG = new THREE.Color("#02070d");
const WHITE = new THREE.Color("#ffffff");

let nextId = 1;

export class HoloObject {
  constructor(type, scene) {
    this.id = nextId++;
    this.type = type;
    this.name = `${SHAPES[type]?.label ?? "Objet"} ${String(this.id).padStart(2, "0")}`;
    const made = buildShape(type, COLORS.base);
    this.group = made.group;
    this.mats = made.mats;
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
    scene.add(this.root);
  }

  get position() {
    return this.root.position;
  }

  get quaternion() {
    return this.root.quaternion;
  }

  update(t, now) {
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
    this.objects = [];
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
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.5, 0.3);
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

    const grid = new THREE.GridHelper(36, 36, COLORS.base, COLORS.base);
    grid.material.transparent = true;
    grid.material.opacity = 0.045;
    grid.material.depthWrite = false;
    grid.position.y = -0.02;
    add(grid);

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
    o.phi = THREE.MathUtils.clamp(o.phi, 0.3, 1.75);
    o.radius = THREE.MathUtils.clamp(o.radius, 5, 40);
    const s = Math.sin(o.phi);
    const r = o.radius * (this.fitK || 1);
    this.camera.position.set(o.target.x + r * s * Math.sin(o.theta), o.target.y + r * Math.cos(o.phi), o.target.z + r * s * Math.cos(o.theta));
    this.camera.lookAt(o.target);
    this.camera.updateMatrixWorld();
  }

  resetView() {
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
    const o = new HoloObject(type, this.scene);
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
    for (const o of [...this.objects]) {
      o.update(t, now);
      if (o.dying && now - o.dying > 330) {
        o.dispose();
        this.objects = this.objects.filter((x) => x !== o);
      }
    }
    if (this.bloomOn) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
