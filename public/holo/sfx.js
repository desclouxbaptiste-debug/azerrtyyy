// Petits sons de retour des gestes, synthétisés (aucun fichier à charger).
// Sans retour tactile dans le vide, un déclic à la prise et au lâcher confirme
// le geste. Les navigateurs n'autorisent le son qu'après un premier clic ou une
// touche dans la page : avant cela, les sons sont simplement muets.

export function createSfx(settings) {
  let ctx = null;

  function unlock() {
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch {
      /* pas de son disponible */
    }
  }
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);

  function tone({ f0, f1 = f0, dur = 0.08, type = "sine", gain = 0.06, delay = 0 }) {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    // prise : petit déclic qui monte
    grab: () => tone({ f0: 540, f1: 820, dur: 0.07, type: "triangle", gain: 0.07 }),
    // lâcher : déclic qui descend, plus doux
    release: () => tone({ f0: 700, f1: 430, dur: 0.08, type: "triangle", gain: 0.045 }),
    // rotation (poing) : son rond et grave
    rotate: () => tone({ f0: 280, f1: 360, dur: 0.1, gain: 0.07 }),
    // deux mains : deux notes
    dual: () => {
      tone({ f0: 540, dur: 0.06, type: "triangle", gain: 0.05 });
      tone({ f0: 720, dur: 0.07, type: "triangle", gain: 0.05, delay: 0.06 });
    },
    // bouton pressé à la main
    press: () => tone({ f0: 1000, f1: 900, dur: 0.035, type: "square", gain: 0.02 }),
    // étape du guide réussie
    success: () => {
      tone({ f0: 660, dur: 0.09, gain: 0.06 });
      tone({ f0: 990, dur: 0.14, gain: 0.06, delay: 0.09 });
    },
    // objet jeté à la corbeille
    trash: () => tone({ f0: 320, f1: 110, dur: 0.2, type: "sawtooth", gain: 0.025 }),
  };

  return {
    unlock,
    play(name) {
      if (!settings.sound || !ctx || ctx.state !== "running") return;
      try {
        SOUNDS[name]?.();
      } catch {
        /* son indisponible : on continue sans */
      }
    },
    get ready() {
      return Boolean(ctx && ctx.state === "running");
    },
  };
}
