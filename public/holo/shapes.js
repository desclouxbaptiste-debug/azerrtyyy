// Formes holographiques : chaque forme construit un groupe three.js à partir
// de matériaux partagés par l'objet (remplissage, arêtes, points, corps), pour
// que l'état (survol, sélection, prise) change la couleur de tout l'objet.
//
// Lisibilité : chaque forme a un « corps » sombre translucide (il voile ce qui
// est derrière elle) et un éclairage en profondeur : ses arêtes avant brillent,
// ses arêtes arrière s'estompent, et les objets lointains pâlissent un peu.
import * as THREE from "three";

// Atténuation en profondeur, partagée par tous les matériaux d'un objet :
// uNear → uFar pour l'avant / l'arrière de l'objet, uFogNear → uFogFar pour
// la distance à la caméra (brume).
const CUE_GLSL = /* glsl */ `
  uniform float uNear;
  uniform float uFar;
  uniform float uFogNear;
  uniform float uFogFar;
  varying float vCueDepth;
  float depthCue() {
    return mix(1.0, 0.26, smoothstep(uNear, uFar, vCueDepth)) * mix(1.0, 0.16, smoothstep(uFogNear, uFogFar, vCueDepth));
  }
`;

export const BODY_OPACITY = 0.62;

export function makeCue() {
  return { uNear: { value: 0 }, uFar: { value: 1e6 }, uFogNear: { value: 1e6 }, uFogFar: { value: 2e6 } };
}

// Ajoute l'atténuation en profondeur à un matériau three.js (traits, points).
export function withCue(mat, cue) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, cue);
    sh.vertexShader = sh.vertexShader
      .replace("void main() {", "varying float vCueDepth;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n\tvCueDepth = -mvPosition.z;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", `${CUE_GLSL}\nvoid main() {`)
      .replace("#include <opaque_fragment>", "diffuseColor.a *= depthCue();\n\t#include <opaque_fragment>");
  };
  return mat;
}

const holoVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vW;
  varying float vCueDepth;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    vec4 mv = viewMatrix * wp;
    vCueDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const holoFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uBoost;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vW;
  ${CUE_GLSL}
  void main() {
    float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
    f = pow(f, 2.2);
    float scan = 0.72 + 0.28 * sin(vW.y * 26.0 - uTime * 3.0);
    float sweep = smoothstep(0.0, 0.08, fract(vW.y * 0.25 - uTime * 0.35)) * 0.35 + 0.65;
    float a = (0.04 + f * 0.72) * scan * sweep * uOpacity * depthCue();
    // Les faces tournées vers l'arrière sont plus discrètes : on lit le volume.
    if (!gl_FrontFacing) a *= 0.55;
    gl_FragColor = vec4(uColor * (0.55 + uBoost), a);
  }
`;

export function makeMaterials(color, cue = makeCue()) {
  const c = new THREE.Color(color);
  const fill = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: c.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uBoost: { value: 0 },
      ...cue,
    },
    vertexShader: holoVertex,
    fragmentShader: holoFragment,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const line = withCue(
    new THREE.LineBasicMaterial({
      color: c.clone(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    cue,
  );
  const point = withCue(
    new THREE.PointsMaterial({
      color: c.clone(),
      size: 0.09,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    cue,
  );
  const dash = withCue(
    new THREE.LineDashedMaterial({
      color: c.clone(),
      dashSize: 0.18,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    cue,
  );
  // Corps sombre : dessiné avant les traits lumineux de l'objet, il voile les
  // objets placés derrière (on voit qui est devant) et détache la forme du fond.
  const body = new THREE.MeshBasicMaterial({
    color: 0x010509,
    transparent: true,
    opacity: BODY_OPACITY,
    depthWrite: false,
    side: THREE.BackSide,
  });
  return { fill, line, point, dash, body };
}

function solid(group, geo, m, { fill = true, edges = true, threshold = 15, points = false, wire = false } = {}) {
  const part = new THREE.Group();
  if (fill) {
    const body = new THREE.Mesh(geo, m.body);
    body.userData.body = true;
    part.add(body);
    part.add(new THREE.Mesh(geo, m.fill));
  }
  if (edges) part.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, threshold), m.line));
  if (wire) part.add(new THREE.LineSegments(new THREE.WireframeGeometry(geo), m.line));
  if (points) part.add(new THREE.Points(geo, m.point));
  group.add(part);
  return part;
}

function circle(r, n = 96, plane = "xy") {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    pts.push(plane === "xy" ? new THREE.Vector3(x, y, 0) : new THREE.Vector3(x, 0, y));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function dashed(geo, mat) {
  const l = new THREE.Line(geo, mat);
  l.computeLineDistances();
  return l;
}

const build = {
  cube(m) {
    const g = new THREE.Group();
    solid(g, new THREE.BoxGeometry(2, 2, 2), m);
    const inner = solid(g, new THREE.BoxGeometry(1.05, 1.05, 1.05), m, { fill: false });
    inner.rotation.set(0.62, 0.78, 0);
    const core = solid(g, new THREE.OctahedronGeometry(0.28), m, { edges: true });
    return { group: g, tick: (t) => { inner.rotation.y = 0.78 + t * 0.5; core.rotation.y = -t * 1.2; } };
  },

  geo(m) {
    const g = new THREE.Group();
    solid(g, new THREE.IcosahedronGeometry(1.5, 1), m, { threshold: 1, points: true });
    const core = solid(g, new THREE.IcosahedronGeometry(0.42, 0), m, { threshold: 1 });
    const orbit = dashed(circle(1.85, 128), m.dash);
    orbit.rotation.x = 1.2;
    g.add(orbit);
    return { group: g, tick: (t) => { core.rotation.set(t * 0.7, t * 0.9, 0); orbit.rotation.z = t * 0.4; } };
  },

  reactor(m) {
    const g = new THREE.Group();
    solid(g, new THREE.TorusGeometry(1.45, 0.13, 12, 80), m, { edges: false });
    g.add(new THREE.Line(circle(1.62), m.line));
    g.add(new THREE.Line(circle(1.28), m.line));
    const ring = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const seg = solid(ring, new THREE.BoxGeometry(0.34, 0.52, 0.22), m);
      seg.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
      seg.rotation.z = a + Math.PI / 2;
    }
    g.add(ring);
    const hub = solid(g, new THREE.CylinderGeometry(0.46, 0.46, 0.3, 32), m, { threshold: 30 });
    hub.rotation.x = Math.PI / 2;
    g.add(new THREE.Line(circle(0.66), m.line));
    const outer = dashed(circle(1.95, 160), m.dash);
    g.add(outer);
    return { group: g, tick: (t) => { ring.rotation.z = t * 0.35; outer.rotation.z = -t * 0.2; } };
  },

  tower(m) {
    const g = new THREE.Group();
    const levels = [
      [2.1, 0.32],
      [1.5, 1.3],
      [1.15, 1.05],
      [0.8, 0.8],
    ];
    let y = 0;
    for (const [w, h] of levels) {
      const part = solid(g, new THREE.BoxGeometry(w, h, w), m);
      part.position.y = y + h / 2;
      if (h > 0.5) {
        for (let fy = 0.22; fy < h - 0.05; fy += 0.22) {
          const sq = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-w / 2, 0, -w / 2),
            new THREE.Vector3(w / 2, 0, -w / 2),
            new THREE.Vector3(w / 2, 0, w / 2),
            new THREE.Vector3(-w / 2, 0, w / 2),
            new THREE.Vector3(-w / 2, 0, -w / 2),
          ]);
          const floor = new THREE.Line(sq, m.dash);
          floor.computeLineDistances();
          floor.position.y = y + fy;
          g.add(floor);
        }
      }
      y += h;
    }
    const mast = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, y, 0), new THREE.Vector3(0, y + 0.75, 0)]);
    g.add(new THREE.Line(mast, m.line));
    const tip = new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, y + 0.75, 0)]), m.point);
    g.add(tip);
    const total = y + 0.75;
    g.children.forEach((c) => (c.position.y -= total / 2));
    return { group: g };
  },

  helix(m) {
    const g = new THREE.Group();
    const turns = 2.4;
    const h = 3.4;
    const r = 0.72;
    const n = 180;
    const a = [];
    const b = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const ang = t * turns * Math.PI * 2;
      const y = t * h - h / 2;
      a.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      b.push(new THREE.Vector3(Math.cos(ang + Math.PI) * r, y, Math.sin(ang + Math.PI) * r));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(a), m.line));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(b), m.line));
    const rungs = [];
    const nodes = [];
    for (let i = 0; i <= n; i += 9) {
      rungs.push(a[i], b[i]);
      nodes.push(a[i], b[i]);
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rungs), m.dash));
    g.children[g.children.length - 1].computeLineDistances();
    g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(nodes), m.point));
    solid(g, new THREE.CylinderGeometry(r * 1.05, r * 1.05, h, 32, 1, true), m, { edges: false });
    return { group: g };
  },

  knot(m) {
    const g = new THREE.Group();
    solid(g, new THREE.TorusKnotGeometry(0.95, 0.27, 160, 16), m, { edges: false });
    solid(g, new THREE.TorusKnotGeometry(0.95, 0.27, 56, 5), m, { fill: false, edges: false, wire: true });
    return { group: g };
  },

  pyramid(m) {
    const g = new THREE.Group();
    const p = solid(g, new THREE.ConeGeometry(1.45, 2.3, 4, 1), m, { points: true });
    p.rotation.y = Math.PI / 4;
    const base = new THREE.Line(circle(1.75, 96, "xz"), m.dash);
    base.computeLineDistances();
    base.position.y = -1.15;
    g.add(base);
    const gem = solid(g, new THREE.OctahedronGeometry(0.3), m);
    gem.position.y = -0.2;
    return { group: g, tick: (t) => { gem.rotation.y = t * 1.4; gem.position.y = -0.2 + Math.sin(t * 2) * 0.08; } };
  },

  gear(m) {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    const teeth = 12;
    const ro = 1.5;
    const ri = 1.22;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const step = (Math.PI * 2) / teeth;
      const pts = [
        [ri, a0],
        [ro, a0 + step * 0.18],
        [ro, a0 + step * 0.48],
        [ri, a0 + step * 0.66],
      ];
      pts.forEach(([r, a], k) => {
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0 && k === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
    }
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.45, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false, curveSegments: 24 });
    geo.translate(0, 0, -0.2);
    const body = solid(g, geo, m, { threshold: 25 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0),
        new THREE.Vector3(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0),
      ]);
      body.add(new THREE.Line(spoke, m.line));
    }
    return { group: g, tick: (t) => { body.rotation.z = t * 0.3; } };
  },
};

// Icônes de la palette : dessins au trait, 24 × 24.
export const SHAPES = {
  cube: {
    g: "m",
    label: "Cube",
    icon: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 12 21 7M12 12 3 7M12 12v10"/>',
  },
  geo: {
    g: "f",
    label: "Sphère",
    icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3 5 9l2 9h10l2-9z"/><path d="M5 9h14M7 18l5-15 5 15"/>',
  },
  reactor: {
    g: "m",
    label: "Réacteur",
    icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 4.5v3M12 16.5v3M4.5 12h3M16.5 12h3M6.7 6.7l2.1 2.1M15.2 15.2l2.1 2.1M6.7 17.3l2.1-2.1M15.2 8.8l2.1-2.1"/>',
  },
  tower: {
    g: "f",
    label: "Tour",
    icon: '<path d="M4 21h16"/><path d="M6 21V11h12v10"/><path d="M8 11V6h8v5"/><path d="M10 6V3h4v3"/><path d="M6 15h12M6 18h12"/>',
  },
  helix: {
    g: "f",
    label: "Hélice",
    icon: '<path d="M7 2c0 5 10 5 10 10S7 17 7 22"/><path d="M17 2c0 5-10 5-10 10s10 5 10 10"/><path d="M8.5 5h7M8.5 19h7M9 12h6"/>',
  },
  knot: {
    g: "m",
    label: "Nœud",
    icon: '<path d="M12 4c4 0 7 3 5 7s-8 4-10 1 1-8 5-8z"/><path d="M8 13c-3 3-2 7 2 7s8-4 7-7"/>',
  },
  pyramid: {
    g: "f",
    label: "Pyramide",
    icon: '<path d="M12 2 3 19h18z"/><path d="M12 2l3 17"/><path d="M3 19l9-4 9 4"/>',
  },
  gear: {
    g: "m",
    label: "Engrenage",
    icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/><circle cx="12" cy="12" r="7"/>',
  },
};

export function buildShape(type, color, cue) {
  const mats = makeMaterials(color, cue);
  const made = (build[type] || build.cube)(mats);
  return { ...made, mats };
}
