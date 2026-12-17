// Le manipulateur : transforme des « agents » (une main, la souris, un doigt
// sur l'écran tactile) en actions sur les objets ou sur la vue.
//   mode "grab"   : pincement / clic gauche / toucher → déplacer
//   deux "grab"   : agrandir, tourner autour de l'axe de vue, déplacer
//   mode "rotate" : poing / clic droit → faire pivoter dans les trois axes
import * as THREE from "three";

const DEPTH_GAIN = 2.2;
const ROT_GAIN = 1.25 * Math.PI;
const SNAP_POS = 0.25;
const SNAP_ANGLE = Math.PI / 12;
// Au lâcher, les doigts qui s'ouvrent déplacent le point de pincement par
// rapport à la paume : on annule ce décalage-là (depuis l'instant où ils ont
// commencé à s'écarter, ou à défaut 150 ms plus tôt). Un vrai mouvement de la
// main, paume comprise, est gardé.
const REWIND_MS = 150;
const OPENING_MAX_MS = 500;
const REWIND_MAX_PX = 90;
const HAND_MAGNET = 72;
// Visée « collante » : l'objet visé garde un bonus (il faut viser nettement
// mieux un voisin pour changer). Et fermer les doigts déplace le point visé
// (effet Heisenberg) : la cible retenue est celle d'avant la fermeture, si
// elle est récente et que la paume n'a presque pas bougé depuis. Si la
// paume bouge, c'est un vrai déplacement de la main : on suit la visée.
const STICKY_BONUS = 0.3;
const OPEN_MAX = 0.25; // force de pincement en dessous de laquelle les doigts sont « ouverts »
const FREEZE_MS = 600;
const FREEZE_PX = 70; // dérive maximale du point de pincement
const FREEZE_PALM_PX = 30; // déplacement maximal de la paume
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Manipulator {
  constructor(holo, settings, hooks) {
    this.holo = holo;
    this.settings = settings;
    this.hooks = hooks;
    this.agents = new Map();
    this.grabs = new Set();
    this.selected = null;
    this.hovered = new Set();
  }

  update(list) {
    const seen = new Set();
    for (const a of list) {
      seen.add(a.id);
      let st = this.agents.get(a.id);
      if (!st) {
        st = { id: a.id, kind: a.kind, mode: "none", x: a.x, y: a.y, size: a.size, roll: a.roll };
        this.agents.set(a.id, st);
      }
      st.lost = Boolean(a.lost);
      st.openSince = a.openSince ?? null;
      st.pinch = a.pinch ?? 0;
      if (a.palm) st.palm = a.palm;
      if (a.lost) continue;
      if (st.mode !== a.mode) {
        this.end(st);
        st.mode = a.mode;
        this.start(st, a);
      } else if (st.mode === "rotate") {
        this.applyRotate(st, a);
      }
      st.x = a.x;
      st.y = a.y;
      st.size = a.size;
      st.roll = a.roll;
    }
    for (const [id, st] of this.agents) {
      if (!seen.has(id)) {
        this.end(st);
        this.agents.delete(id);
      }
    }
    for (const g of this.grabs) this.applyGrab(g);
    this.updateHover();
  }

  start(st, a) {
    if (st.mode === "grab") this.startGrab(st, a);
    else if (st.mode === "rotate") this.startRotate(st, a);
  }

  end(st) {
    if (st.grab) this.endGrab(st);
    if (st.rot) this.endRotate(st);
  }

  // ---------- prise ----------
  startGrab(st, a) {
    const px = a.x;
    const py = a.y;
    st.x = px;
    st.y = py;
    st.size = a.size;
    if (st.kind === "hand") {
      // Bouton ou objet visé juste avant que les doigts ne se ferment.
      const f = this.frozenAim(st, px, py);
      const ui = f ? (f.ui?.isConnected ? f.ui : null) : this.hooks.uiAt(px, py);
      if (ui) {
        if (ui.dataset.shape) {
          const o = this.hooks.spawn(ui.dataset.shape, px, py);
          this.grabObject(o, st, true);
        } else {
          this.hooks.press(ui);
          st.grab = { kind: "ui", agents: [st.id] };
        }
        return;
      }
    }
    const f = st.kind === "hand" ? this.frozenAim(st, px, py) : undefined;
    const hit = st.kind !== "hand" ? this.holo.pick(px, py, 36) : f ? (f.target && !f.target.dying ? f.target : null) : this.handTarget(st, px, py);
    const singles = [...this.grabs].filter((g) => g.agents.length === 1 && g.agents[0] !== st.id);
    if (hit) {
      const pair = singles.find((g) => g.kind === "object" && g.target === hit);
      if (pair) return this.makeDual(pair, st);
      return this.grabObject(hit, st);
    }
    const objPair = singles.find((g) => g.kind === "object");
    if (objPair) return this.makeDual(objPair, st);
    const voidPair = singles.find((g) => g.kind === "void");
    if (voidPair) return this.makeDual(voidPair, st);
    const g = { kind: "void", agents: [st.id], lx: px, ly: py };
    this.grabs.add(g);
    st.grab = g;
    if (st.kind !== "hand") this.select(null);
  }

  grabObject(o, st, fresh = false) {
    if (!fresh) this.hooks.pushHistory();
    const g = { kind: "object", target: o, agents: [st.id] };
    this.initSingle(g, st);
    this.grabs.add(g);
    st.grab = g;
    o.grabbed = true;
    this.select(o);
    this.hooks.feedback?.("grab", { object: o, agent: st });
  }

  initSingle(g, st) {
    if (g.kind === "void") {
      g.lx = st.x;
      g.ly = st.y;
      return;
    }
    const p = g.target.position;
    g.depth0 = this.holo.depthOf(p);
    g.offset = p.clone().sub(this.holo.pointAt(st.x, st.y, g.depth0));
    g.size0 = st.size;
    g.push = 0;
    g.dual = null;
    g.trail = [];
    g.start = null;
    g.depthK = 0;
  }

  makeDual(g, st) {
    g.agents.push(st.id);
    st.grab = g;
    this.initDual(g);
    this.hooks.feedback?.("dual", { object: g.kind === "object" ? g.target : null, agent: st });
  }

  initDual(g) {
    const [a, b] = g.agents.map((id) => this.agents.get(id));
    const d = {
      d0: Math.max(24, Math.hypot(b.x - a.x, b.y - a.y)),
      a0: Math.atan2(b.y - a.y, b.x - a.x),
      m0: [(a.x + b.x) / 2, (a.y + b.y) / 2],
      sizes0: [a.size, b.size],
      scale: 1,
      angle: 0,
    };
    if (g.kind === "object") {
      const o = g.target;
      d.s0 = o.s;
      d.q0 = o.quaternion.clone();
      d.depth0 = this.holo.depthOf(o.position);
      d.offset = o.position.clone().sub(this.holo.pointAt(d.m0[0], d.m0[1], d.depth0));
    } else {
      d.orbit0 = { ...this.holo.orbit };
    }
    g.dual = d;
  }

  endGrab(st) {
    const g = st.grab;
    st.grab = null;
    if (!g || g.kind === "ui") return;
    g.agents = g.agents.filter((id) => id !== st.id);
    if (g.agents.length === 1) {
      g.dual = null;
      if (g.kind === "object" && this.settings.snap) this.snapRotation(g.target);
      this.initSingle(g, this.agents.get(g.agents[0]));
      return;
    }
    this.grabs.delete(g);
    if (g.kind === "object") {
      const o = g.target;
      if (st.kind === "hand") this.rewind(g, st);
      o.grabbed = this.isHeld(o);
      if (this.hooks.trashAt(st.x, st.y)) {
        this.hooks.remove(o);
      } else {
        if (this.settings.snap) this.snapRotation(o);
        this.hooks.feedback?.("release", { object: o, agent: st, moved: g.moved || 0, depthUsed: g.depthUsed || 0 });
      }
      this.hooks.changed();
    }
  }

  rewind(g, st) {
    const trail = g.trail;
    if (!trail?.length) return;
    const now = performance.now();
    const opening = st.openSince != null && now - st.openSince < OPENING_MAX_MS;
    const cut = opening ? st.openSince - 30 : now - REWIND_MS;
    const last = trail[trail.length - 1];
    let back = trail[0];
    for (const s of trail) if (s.t <= cut) back = s;
    if (last.px == null || back.px == null) return;
    const dx = last.x - last.px - (back.x - back.px);
    const dy = last.y - last.py - (back.y - back.py);
    const drift = Math.hypot(dx, dy);
    if (drift < 0.5 || drift > REWIND_MAX_PX) return;
    const p = g.target.position;
    const depth = this.holo.depthOf(p);
    p.add(this.holo.pointAt(last.x - dx, last.y - dy, depth).sub(this.holo.pointAt(last.x, last.y, depth)));
    if (this.settings.snap) p.set(snap(p.x, SNAP_POS), snap(p.y, SNAP_POS), snap(p.z, SNAP_POS));
  }

  isHeld(o) {
    for (const g of this.grabs) if (g.target === o) return true;
    for (const st of this.agents.values()) if (st.rot?.target === o) return true;
    return false;
  }

  applyGrab(g) {
    if (g.kind === "ui") return;
    const sts = g.agents.map((id) => this.agents.get(id)).filter(Boolean);
    if (!sts.length) return;
    if (g.dual && sts.length === 2) return this.applyDual(g, sts);
    const st = sts[0];
    if (g.kind === "void") {
      if (st.kind !== "hand") {
        this.orbitBy(st.x - g.lx, st.y - g.ly);
      }
      g.lx = st.x;
      g.ly = st.y;
      return;
    }
    if (g.target.dying) return;
    let depth = g.depth0 * Math.exp(g.push);
    g.depthK = this.settings.depth && st.size && g.size0 ? this.depthTerm(st.size / g.size0) : 0;
    depth *= Math.exp(g.depthK);
    depth = clamp(depth, 3, 48);
    g.depthUsed = Math.max(g.depthUsed || 0, Math.abs(Math.log(depth / g.depth0)));
    g.start ??= [st.x, st.y];
    g.moved = Math.max(g.moved || 0, Math.hypot(st.x - g.start[0], st.y - g.start[1]));
    const p = this.holo.pointAt(st.x, st.y, depth).addScaledVector(g.offset, depth / g.depth0);
    if (this.settings.snap) p.set(snap(p.x, SNAP_POS), snap(p.y, SNAP_POS), snap(p.z, SNAP_POS));
    g.target.position.copy(p);
    if (st.kind === "hand") {
      const now = performance.now();
      g.trail.push({ t: now, x: st.x, y: st.y, px: st.palm?.[0], py: st.palm?.[1] });
      while (g.trail.length > 2 && g.trail[1].t < now - OPENING_MAX_MS - 100) g.trail.shift();
    }
  }

  // Changement de taille apparente de la main → profondeur, avec zone morte.
  depthTerm(ratio) {
    const r = Math.log(ratio);
    const dead = 0.03;
    if (Math.abs(r) < dead) return 0;
    return (r - Math.sign(r) * dead) * DEPTH_GAIN;
  }

  applyDual(g, [a, b]) {
    const d = g.dual;
    const dist = Math.max(10, Math.hypot(b.x - a.x, b.y - a.y));
    let scale = dist / d.d0;
    let angle = wrap(Math.atan2(b.y - a.y, b.x - a.x) - d.a0);
    const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    if (this.settings.snap) angle = snap(angle, SNAP_ANGLE);
    d.scale = scale;
    d.angle = angle;
    if (g.kind === "void") {
      const o = this.holo.orbit;
      o.radius = d.orbit0.radius / scale;
      o.theta = d.orbit0.theta + angle;
      this.holo.orbitTween = null;
      this.holo.applyOrbit();
      return;
    }
    const o = g.target;
    if (o.dying) return;
    let s = clamp(d.s0 * scale, 0.15, 12);
    if (this.settings.snap) s = Math.max(0.15, snap(s, 0.05));
    o.s = s;
    d.scale = s / d.s0;
    const axis = this.holo.axes().forward;
    o.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(axis, angle).multiply(d.q0));
    let depth = d.depth0;
    if (this.settings.depth && a.size && b.size && d.sizes0[0] && d.sizes0[1]) {
      depth *= Math.exp(this.depthTerm(Math.sqrt((a.size / d.sizes0[0]) * (b.size / d.sizes0[1]))));
    }
    depth = clamp(depth, 3, 48);
    const p = this.holo.pointAt(mid[0], mid[1], depth).addScaledVector(d.offset, depth / d.depth0);
    if (this.settings.snap) p.set(snap(p.x, SNAP_POS), snap(p.y, SNAP_POS), snap(p.z, SNAP_POS));
    o.position.copy(p);
  }

  // Molette pendant une prise à la souris : profondeur.
  pushDepth(agentId, amount) {
    const st = this.agents.get(agentId);
    const g = st?.grab;
    if (!g || g.kind !== "object" || g.dual) return false;
    g.push = clamp(g.push + amount, -1.5, 1.5);
    return true;
  }

  // ---------- rotation ----------
  startRotate(st, a) {
    // Main : l'objet surligné juste avant de fermer le poing.
    const lock = st.kind === "hand" && st.lock && !st.lock.dying && this.holo.objects.includes(st.lock) ? st.lock : null;
    const hit = lock || this.holo.pick(st.x, st.y) || this.holo.pick(a.x, a.y);
    st.rot = { target: hit || "camera", lx: a.x, ly: a.y, lroll: a.roll, turned: 0 };
    if (hit) {
      this.hooks.pushHistory();
      hit.grabbed = true;
      this.select(hit);
    }
    this.hooks.feedback?.("rotate", { object: hit || null, agent: st });
  }

  applyRotate(st, a) {
    const r = st.rot;
    if (!r) return;
    const dx = a.x - r.lx;
    const dy = a.y - r.ly;
    let dr = a.roll != null && r.lroll != null ? wrap(a.roll - r.lroll) : 0;
    if (Math.abs(dr) < 0.006) dr = 0;
    r.lx = a.x;
    r.ly = a.y;
    r.lroll = a.roll;
    const k = ROT_GAIN / Math.min(this.holo.W, this.holo.H);
    if (r.target === "camera") {
      this.orbitBy(dx, dy);
      return;
    }
    const o = r.target;
    if (o.dying) return;
    const { right, up, forward } = this.holo.axes();
    const q = new THREE.Quaternion()
      .setFromAxisAngle(up, dx * k)
      .multiply(new THREE.Quaternion().setFromAxisAngle(right, dy * k))
      .multiply(new THREE.Quaternion().setFromAxisAngle(forward, dr));
    o.quaternion.premultiply(q).normalize();
    r.turned += 2 * Math.acos(Math.min(1, Math.abs(q.w)));
  }

  endRotate(st) {
    const r = st.rot;
    st.rot = null;
    if (r && r.target !== "camera") {
      r.target.grabbed = this.isHeld(r.target);
      if (this.settings.snap) this.snapRotation(r.target);
      this.hooks.changed();
    }
    if (r) this.hooks.feedback?.("unrotate", { object: r.target === "camera" ? null : r.target, agent: st, turned: r.turned });
  }

  orbitBy(dx, dy) {
    const k = ROT_GAIN / Math.min(this.holo.W, this.holo.H);
    const o = this.holo.orbit;
    o.theta -= dx * k;
    o.phi -= dy * k;
    this.holo.orbitTween = null;
    this.holo.applyOrbit();
  }

  snapRotation(o) {
    const e = new THREE.Euler().setFromQuaternion(o.quaternion, "YXZ");
    e.set(snap(e.x, SNAP_ANGLE), snap(e.y, SNAP_ANGLE), snap(e.z, SNAP_ANGLE));
    o.quaternion.setFromEuler(e);
  }

  // ---------- survol et sélection ----------
  updateHover() {
    const now = new Set();
    for (const st of this.agents.values()) {
      if (st.lost || st.mode !== "none") {
        st.hover = null;
        continue;
      }
      if (st.kind === "hand") {
        const ui = this.hooks.uiAt(st.x, st.y);
        const cur = ui ? null : this.handTarget(st, st.x, st.y);
        // Doigts ouverts : on retient la visée. Doigts qui se ferment : on
        // montre (et on attrapera) ce qui était visé à ce moment-là.
        if (st.pinch < OPEN_MAX) st.openRef = { t: performance.now(), x: st.x, y: st.y, palm: st.palm ? [...st.palm] : null, target: cur, ui };
        const f = st.pinch >= OPEN_MAX ? this.frozenAim(st, st.x, st.y) : undefined;
        st.hoverUi = f ? (f.ui?.isConnected ? f.ui : null) : ui;
        st.hover = f ? (st.hoverUi || !f.target || f.target.dying ? null : f.target) : cur;
        st.lock = st.hover;
      } else {
        st.hoverUi = null;
        st.hover = this.holo.pick(st.x, st.y);
      }
      if (st.hover) now.add(st.hover);
    }
    for (const o of this.holo.objects) o.hover = now.has(o);
    this.hovered = now;
  }

  // Objet visé par une main : le même pour le survol, la prise et la
  // rotation. L'objet déjà visé garde la priorité : il faut viser nettement
  // mieux un voisin pour changer (voir aussi frozenAim pour les doigts qui se
  // ferment).
  handTarget(st, px, py) {
    const lock = st.lock && !st.lock.dying ? st.lock : null;
    let best = null;
    let bestCost = 2;
    for (const o of this.holo.objects) {
      // Bonus de l'objet déjà visé, plafonné : un objet visé en plein centre
      // (un petit objet devant un gros) l'emporte quand même.
      let c = this.holo.targetCost(o, px, py, HAND_MAGNET);
      if (o === lock) c = Math.max(c - STICKY_BONUS, c * 0.7);
      if (c < bestCost) {
        bestCost = c;
        best = o;
      }
    }
    return best;
  }

  // Visée retenue quand les doigts étaient encore ouverts, si elle vaut
  // toujours : fermeture récente et main presque immobile depuis.
  frozenAim(st, px, py) {
    const r = st.openRef;
    if (!r || performance.now() - r.t > FREEZE_MS || Math.hypot(px - r.x, py - r.y) > FREEZE_PX) return undefined;
    if (r.palm && st.palm && Math.hypot(st.palm[0] - r.palm[0], st.palm[1] - r.palm[1]) > FREEZE_PALM_PX) return undefined;
    return r;
  }

  // Cible d'une main (pour les gestes maintenus : V, pouce en bas).
  targetOf(id) {
    const st = this.agents.get(id);
    return st?.hover ?? st?.lock ?? null;
  }

  select(o) {
    if (this.selected === o) return;
    if (this.selected) this.selected.selected = false;
    this.selected = o;
    if (o) o.selected = true;
    this.hooks.onSelect(o);
  }

  // Annule toute prise en cours (annulation, réinitialisation).
  cancelAll() {
    for (const st of this.agents.values()) {
      st.grab = null;
      st.rot = null;
    }
    this.grabs.clear();
    this.selected = null;
  }

  activeDuals() {
    return [...this.grabs].filter((g) => g.dual && g.agents.length === 2);
  }
}

function snap(v, step) {
  return Math.round(v / step) * step;
}
