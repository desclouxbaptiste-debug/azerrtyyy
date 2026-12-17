// Jarvis : la commande vocale de l'atelier. Écoute (voice.js), comprend
// (voice-commands.js), agit sur la scène avec des transitions douces, répond
// à l'écran et à voix haute.
import * as THREE from "three";
import { VoiceEngine } from "./voice.js";
import { parse } from "./voice-commands.js";
import { SHAPES } from "./shapes.js";

const SPIN_SPEED = 0.9; // rad/s
const MOVE_STEP = 1.6;
const AWAKE_MS = 9000;
const Y = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k) => 1 - (1 - k) ** 3;
const clampScale = (s) => Math.min(12, Math.max(0.15, s));

const word = (type) => {
  const s = SHAPES[type] ?? { label: "Objet", g: "m" };
  const low = s.label.toLowerCase();
  const f = s.g === "f";
  return { Label: s.label, low, plural: `${low}s`, e: f ? "e" : "", le: f ? "la" : "le", un: f ? "une" : "un", aucun: f ? "aucune" : "aucun" };
};
const numOf = (o) => Number(o.name.match(/(\d+)\s*$/)?.[1] ?? NaN);
const pct = (s) => `${Math.round(s * 100)} %`;
const deg = (a) => `${Math.round(Math.abs(a) / (Math.PI / 180))}°`;

export function createJarvis(app) {
  const { holo, manip, settings } = app;
  const $ = (id) => document.getElementById(id);
  const panel = $("voice");
  const stateEl = $("voice-state");
  const heardEl = $("voice-heard");
  const replyEl = $("voice-reply");
  const ringCv = $("voice-ring");
  const rctx = ringCv.getContext("2d");
  const btn = $("btn-voice");

  let state = "off";
  let stateMsg = "";
  let level = 0;
  let speaking = false;
  let awakeUntil = 0;
  let hideTimer = 0;
  let lastFrame = performance.now();
  const tweens = new Map();
  let viewTween = null;
  const log = [];

  const engine = new VoiceEngine({
    onState(s, m = "") {
      state = s;
      stateMsg = m;
      if (s === "error" && !engine.wanted) {
        settings.voice = false;
        app.persist();
      }
      render();
    },
    onInterim(text) {
      heardEl.textContent = text;
      heardEl.classList.add("interim");
    },
    onFinal(alts) {
      handle(alts);
    },
    onActivity() {
      level = 1;
    },
    onSpeak(text, on) {
      speaking = on;
      render();
    },
  });

  // ---------- état affiché ----------
  function render() {
    const active = engine.wanted;
    btn.setAttribute("aria-pressed", String(active));
    document.body.classList.toggle("voice-on", state !== "off");
    clearTimeout(hideTimer);
    if (state === "off") {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    panel.dataset.state = speaking ? "speaking" : state;
    if (state === "error") {
      stateEl.textContent = stateMsg;
      if (!active) {
        hideTimer = setTimeout(() => {
          if (state !== "error" || engine.wanted) return;
          state = "off";
          render();
        }, 9000);
      }
    } else if (state === "starting") {
      stateEl.textContent = "Activation du micro… autorise-le si le navigateur le demande";
    } else if (speaking) {
      stateEl.textContent = "Jarvis répond…";
    } else if (settings.requireWake && performance.now() > awakeUntil) {
      stateEl.textContent = `Dis « ${settings.wake || "Jarvis"} » puis ta commande`;
    } else {
      stateEl.textContent = "Je t'écoute";
    }
  }

  function drawRing(now) {
    if (panel.hidden) return;
    const c = rctx;
    const S = ringCv.width;
    const m = S / 2;
    c.clearRect(0, 0, S, S);
    const st = panel.dataset.state;
    const col = st === "error" ? "255,110,110" : st === "speaking" ? "255,154,60" : "56,217,255";
    const live = st === "listening" || st === "speaking";
    const lv = st === "speaking" ? 0.45 + 0.35 * Math.sin(now / 95) * Math.sin(now / 37) : level;
    c.lineCap = "round";
    c.strokeStyle = `rgba(${col},0.35)`;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(m, m, S * 0.44, 0, Math.PI * 2);
    c.stroke();
    const a0 = live ? now / (st === "speaking" ? 260 : 900 - lv * 500) : 0;
    c.strokeStyle = `rgba(${col},0.95)`;
    c.lineWidth = 4;
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k * Math.PI * 2) / 3;
      c.beginPath();
      c.arc(m, m, S * 0.34, a, a + 0.9 + lv * 0.9);
      c.stroke();
    }
    const awake = !settings.requireWake || now < awakeUntil;
    const r = S * (0.1 + 0.12 * lv) * (live && awake ? 1 : 0.7);
    const g = c.createRadialGradient(m, m, 0, m, m, r * 1.8);
    g.addColorStop(0, `rgba(${col},0.95)`);
    g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(m, m, r * 1.8, 0, Math.PI * 2);
    c.fill();
  }

  // ---------- transitions ----------
  // Un plan par objet : position et taille visées, rotations à dérouler
  // (axe + angle, pour qu'un demi-tour ou un tour complet s'anime vraiment).
  function plan(o) {
    let t = tweens.get(o);
    if (!t) {
      t = { p0: o.position.clone(), p1: o.position.clone(), s0: o.s, s1: o.s, q0: o.quaternion.clone(), qGoal: null, rots: [], t0: performance.now(), dur: 380 };
      tweens.set(o, t);
    }
    return t;
  }
  const _q = new THREE.Quaternion();
  function quatAt(t, e, out) {
    if (t.qGoal) out.slerpQuaternions(t.q0, t.qGoal, e);
    else out.copy(t.q0);
    for (const r of t.rots) out.premultiply(_q.setFromAxisAngle(r.axis, r.angle * e));
    return out;
  }
  function finalScale(o) {
    return tweens.get(o)?.s1 ?? o.s;
  }
  function flush() {
    for (const [o, t] of tweens) {
      o.position.copy(t.p1);
      quatAt(t, 1, o.quaternion);
      o.s = t.s1;
    }
    tweens.clear();
  }
  function animateView(to, dur = 450) {
    const o = holo.orbit;
    viewTween = { from: { theta: o.theta, phi: o.phi, radius: o.radius, target: o.target.clone() }, to, t0: performance.now(), dur };
  }

  function update(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    level *= 0.93;
    for (const [o, t] of tweens) {
      if (o.grabbed || o.dying || !holo.objects.includes(o)) {
        tweens.delete(o);
        continue;
      }
      const k = Math.min(1, (now - t.t0) / t.dur);
      const e = ease(k);
      o.position.lerpVectors(t.p0, t.p1, e);
      quatAt(t, e, o.quaternion);
      o.s = t.s0 + (t.s1 - t.s0) * e;
      if (k >= 1) {
        tweens.delete(o);
        app.save();
      }
    }
    for (const o of holo.objects) {
      if (o.spin && !o.grabbed && !o.dying && !tweens.has(o)) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, o.spin * dt));
    }
    if (viewTween) {
      const v = viewTween;
      const k = Math.min(1, (now - v.t0) / v.dur);
      const e = ease(k);
      const o = holo.orbit;
      o.theta = v.from.theta + (v.to.theta - v.from.theta) * e;
      o.phi = v.from.phi + (v.to.phi - v.from.phi) * e;
      o.radius = v.from.radius + (v.to.radius - v.from.radius) * e;
      if (v.to.target) o.target.lerpVectors(v.from.target, v.to.target, e);
      holo.applyOrbit();
      if (k >= 1) {
        viewTween = null;
        app.save();
      }
    }
    if (state === "listening" && settings.requireWake && awakeUntil && now > awakeUntil) {
      awakeUntil = 0;
      render();
    }
    drawRing(now);
  }

  // ---------- cibles ----------
  function handPointed() {
    for (const st of manip.agents.values()) if (st.kind === "hand" && !st.lost && st.hover && !st.hover.dying) return st.hover;
    return null;
  }

  function resolve(target = {}, ctx) {
    const live = holo.objects.filter((o) => !o.dying);
    if (!live.length) return { list: [], why: "La scène est vide." };
    if (target.number != null) {
      const hit = live.find((o) => numOf(o) === target.number && (!target.shape || o.type === target.shape));
      if (hit) return { list: [hit] };
      return { list: [], why: `Je ne trouve pas ${target.shape ? `${word(target.shape).le} ${word(target.shape).low} ` : "l'objet "}numéro ${target.number}.` };
    }
    if (target.shape) {
      const cands = live.filter((o) => o.type === target.shape);
      const w = word(target.shape);
      if (!cands.length) return { list: [], why: `Je ne vois ${w.aucun} ${w.low}.` };
      if (target.all) return { list: cands };
      const pick = [...ctx.group, handPointed(), manip.selected].find((o) => o && cands.includes(o));
      return { list: [pick ?? cands[cands.length - 1]] };
    }
    if (target.all) return { list: live };
    const group = ctx.group.filter((o) => live.includes(o));
    if (group.length) return { list: group };
    const one = [handPointed(), manip.selected].find((o) => o && live.includes(o));
    return { list: [one ?? live[live.length - 1]] };
  }

  const nameOf = (list) => (list.length === 1 ? word(list[0].type).Label : `${list.length} objets`);
  const agree = (list) => (list.length > 1 ? "s" : word(list[0].type).e);

  function focus(list) {
    if (list.length === 1) manip.select(list[0]);
  }

  // ---------- placement ----------
  function freeSpot() {
    const { right } = holo.axes();
    const flat = new THREE.Vector3(right.z, 0, -right.x);
    const live = holo.objects.filter((o) => !o.dying);
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 24; i++) {
      const p = holo.orbit.target
        .clone()
        .addScaledVector(right, (Math.random() - 0.5) * 9)
        .addScaledVector(flat, (Math.random() - 0.5) * 2.5);
      p.y = 0.2 + Math.random() * 1.6;
      let score = Infinity;
      for (const o of live) score = Math.min(score, p.distanceTo(o.position) - o.worldRadius());
      score -= Math.abs(p.clone().sub(holo.orbit.target).dot(right)) * 0.08;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  }

  // ---------- exécution ----------
  function run(cmd, ctx) {
    const say = (t) => ctx.replies.push(t);
    const mutate = () => {
      if (ctx.mutated) return;
      ctx.mutated = true;
      flush();
      app.pushHistory();
    };
    // fn agit sur les cibles et peut rendre le nouveau groupe suivi (copies, rien après suppression).
    const withTargets = (fn) => {
      const { list, why } = resolve(cmd.target, ctx);
      if (!list.length) return say(why);
      mutate();
      ctx.group = fn(list) ?? list;
      focus(ctx.group);
      return undefined;
    };
    const { right, up, forward } = holo.axes();

    switch (cmd.type) {
      case "help":
        app.openHelp(true);
        return say("Voici ce que tu peux me demander.");
      case "hello":
        return say(new Date().getHours() >= 18 ? "Bonsoir. Que construisons-nous ?" : "Bonjour. Que construisons-nous ?");
      case "thanks":
        return say("Avec plaisir.");
      case "presence":
        return say("Oui ? Je t'écoute.");
      case "count": {
        const n = holo.objects.filter((o) => !o.dying).length;
        return say(n ? `Il y a ${n} objet${n > 1 ? "s" : ""} dans la scène.` : "La scène est vide.");
      }
      case "listen":
        ctx.stopAfter = true;
        return say("Micro coupé. À bientôt.");
      case "talk":
        settings.talk = cmd.on;
        app.persist();
        return say(cmd.on ? "D'accord, je te réponds à voix haute." : "Je me tais. Mes réponses restent affichées.");
      case "camera":
        if (cmd.on === app.camOn()) return say(cmd.on ? "La caméra est déjà active." : "La caméra est déjà coupée.");
        if (cmd.on) app.startCamera();
        else app.stopCamera();
        return say(cmd.on ? "J'active la caméra." : "Caméra coupée.");
      case "undo":
        flush();
        return say(app.undo() ? "Annulé." : "Il n'y a rien à annuler.");
      case "view": {
        const o = holo.orbit;
        const to = { theta: o.theta, phi: o.phi, radius: o.radius };
        const a = cmd.angle ?? Math.PI / 4;
        if (cmd.action === "zoomIn") to.radius = Math.max(5, o.radius / 1.35);
        else if (cmd.action === "zoomOut") to.radius = Math.min(40, o.radius * 1.35);
        else if (cmd.action === "orbitLeft") to.theta += a;
        else if (cmd.action === "orbitRight") to.theta -= a;
        else if (cmd.action === "orbitUp") to.phi = Math.max(0.3, o.phi - a);
        else if (cmd.action === "orbitDown") to.phi = Math.min(1.75, o.phi + a);
        else if (cmd.action === "reset") Object.assign(to, { theta: o.theta - wrap(o.theta), phi: 1.36, radius: 14, target: new THREE.Vector3(0, -0.2, 0) });
        animateView(to);
        return say({ zoomIn: "Je me rapproche.", zoomOut: "Vue d'ensemble.", reset: "Vue recentrée." }[cmd.action] ?? "Vue tournée.");
      }
      case "clear": {
        const live = holo.objects.filter((o) => !o.dying);
        if (!live.length) return say("La scène est déjà vide.");
        mutate();
        manip.select(null);
        live.forEach((o) => holo.remove(o));
        ctx.group = [];
        return say("Scène vidée. Dis « annule » pour revenir.");
      }
      case "reset":
        mutate();
        app.resetScene();
        ctx.group = [];
        return say("Scène réinitialisée.");
      case "snap":
        settings.snap = cmd.on;
        app.persist();
        return say(cmd.on ? "Aimant activé." : "Aimant désactivé.");
      case "spin": {
        if (!cmd.on && !cmd.target.shape && cmd.target.number == null && !ctx.group.length) {
          const spinning = holo.objects.filter((o) => o.spin && !o.dying);
          if (!spinning.length) return say("Rien ne tourne.");
          mutate();
          for (const o of spinning) o.spin = 0;
          return say("Rotation arrêtée.");
        }
        return withTargets((list) => {
          for (const o of list) o.spin = cmd.on ? SPIN_SPEED * (cmd.dir || 1) : 0;
          say(cmd.on ? `${nameOf(list)} en rotation.` : "Rotation arrêtée.");
          return list;
        });
      }
      case "rotate":
        return withTargets((list) => {
          for (const o of list) {
            const t = plan(o);
            if (cmd.reset) {
              t.qGoal = new THREE.Quaternion();
              t.rots = [];
              o.spin = 0;
            } else {
              const axis = cmd.axis === "yaw" ? Y : cmd.axis === "pitch" ? right : forward;
              t.rots.push({ axis: axis.clone(), angle: cmd.angle });
              t.dur = Math.max(t.dur, 380 + Math.abs(cmd.angle) * 160);
            }
          }
          if (cmd.reset) {
            say(`${nameOf(list)} redressé${agree(list)}.`);
            return list;
          }
          const where =
            cmd.axis === "yaw" ? (cmd.angle > 0 ? "vers la droite" : "vers la gauche") : cmd.axis === "pitch" ? (cmd.angle < 0 ? "vers le haut" : "vers le bas") : cmd.angle > 0 ? "dans le sens horaire" : "dans le sens inverse";
          say(Math.abs(cmd.angle) >= Math.PI - 1e-6 && cmd.axis === "pitch" ? `${nameOf(list)} retourné${agree(list)}.` : `Rotation de ${deg(cmd.angle)} ${where}.`);
          return list;
        });
      case "scale":
        return withTargets((list) => {
          for (const o of list) {
            const t = plan(o);
            t.s1 = clampScale(cmd.value != null ? cmd.value : t.s1 * cmd.factor);
          }
          if (list.length === 1) say(`Taille ${pct(finalScale(list[0]))}.`);
          else say(cmd.value != null ? `Taille ${pct(cmd.value)}.` : `${nameOf(list)} ${cmd.factor > 1 ? "agrandis" : "réduits"}.`);
          return list;
        });
      case "color":
        return withTargets((list) => {
          list.forEach((o) => o.setColor(cmd.color.hex));
          say(cmd.color.name === "cyan" ? `${nameOf(list)} : couleur d'origine.` : `${nameOf(list)} en ${cmd.color.name}.`);
          return list;
        });
      case "create": {
        mutate();
        const w = word(cmd.shape);
        const made = [];
        if (cmd.count === 1) {
          const o = holo.add(cmd.shape);
          o.position.copy(freeSpot());
          made.push(o);
        } else {
          const s = cmd.count > 4 ? 0.7 : cmd.count > 2 ? 0.85 : 1;
          const flatRight = new THREE.Vector3(right.x, 0, right.z).normalize();
          for (let i = 0; i < cmd.count; i++) {
            const o = holo.add(cmd.shape);
            o.s = s;
            o.position
              .copy(holo.orbit.target)
              .addScaledVector(flatRight, (i - (cmd.count - 1) / 2) * 2.6 * s)
              .setY(0.6);
            made.push(o);
          }
        }
        ctx.group = made;
        manip.select(made[made.length - 1]);
        return say(cmd.count === 1 ? `${w.Label} créé${w.e}.` : `${cmd.count} ${w.plural} créé${w.e}s.`);
      }
      case "duplicate":
        return withTargets((list) => {
          flush();
          const copies = list.map((o) => {
            const c = holo.add(o.type, { ...o.serialize(), n: undefined });
            c.position.addScaledVector(right, o.worldRadius() * 1.3).addScaledVector(up, 0.3);
            return c;
          });
          say(`${nameOf(list)} dupliqué${agree(list)}.`);
          return copies;
        });
      case "delete":
        return withTargets((list) => {
          for (const o of list) {
            if (manip.selected === o) manip.select(null);
            tweens.delete(o);
            holo.remove(o);
          }
          say(`${nameOf(list)} supprimé${agree(list)}.`);
          return [];
        });
      case "select": {
        if (cmd.none) {
          manip.select(null);
          ctx.group = [];
          return say("Sélection retirée.");
        }
        if (cmd.step) {
          const live = holo.objects.filter((o) => !o.dying);
          if (!live.length) return say("La scène est vide.");
          const i = live.indexOf(manip.selected);
          const o = live[(i + cmd.step + live.length) % live.length];
          manip.select(o);
          ctx.group = [o];
          return say(`${o.name}.`);
        }
        const { list, why } = resolve(cmd.target, ctx);
        if (!list.length) return say(why);
        ctx.group = list;
        focus(list);
        return say(list.length === 1 ? `${list[0].name} sélectionné${agree(list)}.` : `${list.length} objets.`);
      }
      case "move":
        return withTargets((list) => {
          const flatF = new THREE.Vector3(forward.x, 0, forward.z).normalize();
          const flatR = new THREE.Vector3(right.x, 0, right.z).normalize();
          const step = MOVE_STEP * (cmd.amount || 1);
          const dirs = { left: flatR.clone().negate(), right: flatR, up: Y, down: Y.clone().negate(), near: flatF.clone().negate(), far: flatF };
          for (const o of list) {
            const t = plan(o);
            if (cmd.dir === "center") t.p1.set(holo.orbit.target.x, Math.max(0.3, t.p1.y), holo.orbit.target.z);
            else t.p1.addScaledVector(dirs[cmd.dir], step);
          }
          say({ left: "À gauche.", right: "À droite.", up: "Plus haut.", down: "Plus bas.", near: "Plus près.", far: "Plus loin.", center: "Au centre." }[cmd.dir]);
          return list;
        });
      case "unknown":
        ctx.unknown = cmd.text;
        return undefined;
      default:
        return undefined;
    }
  }

  function handle(alts) {
    const now = performance.now();
    // Le navigateur propose plusieurs transcriptions : on garde la première
    // qui donne une commande comprise (adressée à Jarvis si c'est exigé).
    const options = alts.map((text) => {
      const r = parse(text, { wake: settings.wake || "Jarvis" });
      return { text, r, ok: r.commands.length > 0 && r.commands[0].type !== "unknown" };
    });
    if (!options.length) return null;
    const anyAddressed = options.some((o) => o.r.addressed);
    const pick = options.find((o) => o.ok && (o.r.addressed || !settings.requireWake || now < awakeUntil)) ?? options.find((o) => o.ok) ?? options[0];
    const { text } = pick;
    const r = { ...pick.r, addressed: pick.r.addressed || anyAddressed };
    const awake = r.addressed || now < awakeUntil;
    heardEl.classList.remove("interim");
    if (settings.requireWake && !awake) {
      heardEl.textContent = `« ${text} »`;
      heardEl.classList.add("ignored");
      replyEl.textContent = "";
      log.push({ text, ignored: true });
      return { text, ignored: true };
    }
    heardEl.classList.remove("ignored");
    heardEl.textContent = `« ${text} »`;
    if (r.addressed) awakeUntil = now + AWAKE_MS;
    const ctx = { group: [], replies: [], mutated: false, stopAfter: false, unknown: null };
    for (const cmd of r.commands) run(cmd, ctx);
    if (ctx.mutated) app.save();
    if (ctx.unknown && !ctx.replies.length) {
      if (awake) {
        ctx.replies.push("Je n'ai pas compris. Dis « aide » pour la liste des commandes.");
      } else {
        replyEl.textContent = "Pas compris.";
        replyEl.classList.add("dim");
        log.push({ text, commands: r.commands, reply: null });
        return { text, commands: r.commands, reply: null };
      }
    }
    if (ctx.replies.length && settings.requireWake) awakeUntil = performance.now() + AWAKE_MS;
    const reply = ctx.replies.join(" ");
    replyEl.classList.remove("dim");
    replyEl.textContent = reply;
    engine.speak(reply, { enabled: settings.talk && Boolean(reply), voice: settings.voiceName });
    if (ctx.stopAfter) {
      settings.voice = false;
      app.persist();
      engine.stop();
      app.toast("Micro coupé");
    }
    render();
    log.push({ text, commands: r.commands, reply });
    if (log.length > 40) log.shift();
    return { text, commands: r.commands, reply };
  }

  // ---------- interface ----------
  function start() {
    settings.voice = true;
    app.persist();
    heardEl.textContent = "";
    replyEl.textContent = "";
    if (!engine.start()) {
      settings.voice = false;
      app.persist();
    }
    render();
  }
  function stop() {
    settings.voice = false;
    app.persist();
    engine.stop();
  }
  const toggle = () => (engine.wanted ? stop() : start());
  btn.addEventListener("click", toggle);

  const voiceSel = $("set-voice");
  function fillVoices() {
    const list = engine.frenchVoices();
    const keep = settings.voiceName;
    voiceSel.replaceChildren(new Option("Automatique", ""), ...list.map((v) => new Option(v.name.replace(/^(Microsoft|Google) /, ""), v.name)));
    voiceSel.value = list.some((v) => v.name === keep) ? keep : "";
    voiceSel.disabled = !list.length;
  }
  if (typeof speechSynthesis !== "undefined") {
    fillVoices();
    speechSynthesis.addEventListener?.("voiceschanged", fillVoices);
  }
  voiceSel.addEventListener("change", () => {
    settings.voiceName = voiceSel.value;
    app.persist();
    engine.speak("Voix choisie.", { enabled: true, voice: settings.voiceName });
  });

  for (const [id, key] of [
    ["set-talk", "talk"],
    ["set-wake", "requireWake"],
  ]) {
    const el = $(id);
    el.checked = settings[key];
    el.addEventListener("change", () => {
      settings[key] = el.checked;
      if (key === "requireWake") awakeUntil = 0;
      app.persist();
      syncWake();
      render();
    });
  }
  const wakeIn = $("set-wakeword");
  wakeIn.value = settings.wake;
  wakeIn.addEventListener("input", () => {
    settings.wake = wakeIn.value.trim() || "Jarvis";
    app.persist();
    syncWake();
    render();
  });
  function syncWake() {
    for (const el of document.querySelectorAll(".wake-word")) el.textContent = settings.wake || "Jarvis";
  }
  syncWake();

  if (!VoiceEngine.supported) btn.title = "Commande vocale indisponible dans ce navigateur (essaie Chrome, Edge ou Safari)";

  // Voix déjà activée lors de la visite précédente et micro autorisé : on reprend l'écoute.
  if (settings.voice && VoiceEngine.supported) {
    navigator.permissions
      ?.query({ name: "microphone" })
      .then((p) => {
        if (p.state === "granted") return start();
        settings.voice = false;
        return app.persist();
      })
      .catch(() => {});
  }
  render();

  return {
    update,
    toggle,
    start,
    stop,
    say: (text) => handle([text]),
    state: () => ({ state, speaking, wanted: engine.wanted, awake: performance.now() < awakeUntil, log: log.slice(-10), tweens: tweens.size }),
  };
}
