// Voix : écoute continue en français (reconnaissance vocale du navigateur) et
// réponses parlées (synthèse vocale). Le micro se relance tout seul quand le
// navigateur coupe l'écoute, et ce que dit l'atelier n'est pas pris pour une
// commande.
const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const PREFERRED = ["Thomas", "Henri", "Paul", "Daniel", "Mathieu", "Nicolas", "Google français"];

const MESSAGES = {
  "not-allowed": "Accès au micro refusé. Autorise le micro dans la barre d'adresse, puis réactive la voix.",
  "service-not-allowed": "Le navigateur refuse la reconnaissance vocale sur cette page. Essaie avec Chrome ou Edge.",
  "audio-capture": "Aucun micro trouvé sur cet appareil.",
  network: "La reconnaissance vocale du navigateur a besoin d'Internet.",
  "language-not-supported": "Le français n'est pas disponible pour la reconnaissance vocale de ce navigateur.",
};
const FATAL = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"]);

export class VoiceEngine {
  // h : { onState(state, message), onInterim(text), onFinal(alternatives), onActivity(), onSpeak(text, speaking) }
  constructor(h) {
    this.h = h;
    this.wanted = false;
    this.rec = null;
    this.restarts = [];
    this.muteUntil = 0;
    this.speaking = false;
    this.speakId = 0;
  }

  static get supported() {
    return Boolean(SR);
  }

  start() {
    if (!SR) {
      this.h.onState("error", "La commande vocale n'existe pas dans ce navigateur. Utilise Chrome, Edge ou Safari.");
      return false;
    }
    if (this.wanted) return true;
    this.wanted = true;
    this.failed = false;
    this.restarts = [];
    this.h.onState("starting");
    this.launch();
    return true;
  }

  stop() {
    this.wanted = false;
    try {
      this.rec?.abort();
    } catch {
      /* déjà arrêtée */
    }
    this.rec = null;
    this.h.onState("off");
  }

  launch() {
    const r = new SR();
    r.lang = "fr-FR";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 3;
    // Un ancien micro arrêté peut encore prévenir qu'il s'est coupé : seul
    // celui en cours compte.
    const mine = () => this.rec === r;
    r.onstart = () => mine() && this.wanted && this.h.onState("listening");
    r.onsoundstart = r.onspeechstart = () => mine() && this.h.onActivity?.();
    r.onresult = (e) => {
      if (!mine() || performance.now() < this.muteUntil) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          const alts = Array.from(res, (a) => a.transcript.trim()).filter(Boolean);
          if (alts.length) this.h.onFinal(alts);
        } else {
          interim += res[0].transcript;
        }
      }
      this.h.onActivity?.();
      if (interim.trim()) this.h.onInterim(interim.trim());
    };
    r.onerror = (e) => {
      if (!mine() || e.error === "no-speech" || e.error === "aborted") return;
      if (FATAL.has(e.error)) {
        this.wanted = false;
        this.failed = true;
      }
      this.h.onState("error", MESSAGES[e.error] || `Erreur de reconnaissance vocale (${e.error}).`);
    };
    r.onend = () => {
      if (!mine()) return;
      this.rec = null;
      if (!this.wanted) {
        // Après une erreur bloquante, le message reste affiché.
        if (!this.failed) this.h.onState("off");
        return;
      }
      const now = performance.now();
      this.restarts = this.restarts.filter((t) => now - t < 10000);
      this.restarts.push(now);
      if (this.restarts.length > 6) {
        this.wanted = false;
        this.h.onState("error", "L'écoute s'arrête sans cesse. Réessaie dans un moment.");
        return;
      }
      setTimeout(() => this.wanted && !this.rec && this.launch(), 250);
    };
    this.rec = r;
    try {
      r.start();
    } catch (err) {
      this.rec = null;
      this.wanted = false;
      this.h.onState("error", `Le micro n'a pas pu démarrer (${err.message}).`);
    }
  }

  frenchVoices() {
    if (typeof speechSynthesis === "undefined") return [];
    return speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang));
  }

  pickVoice(name) {
    const vs = this.frenchVoices();
    return vs.find((v) => v.name === name) || PREFERRED.map((p) => vs.find((v) => v.name.includes(p))).find(Boolean) || vs.find((v) => v.lang === "fr-FR") || vs[0] || null;
  }

  speak(text, { enabled = true, voice = "" } = {}) {
    if (!enabled || typeof speechSynthesis === "undefined") {
      this.h.onSpeak?.(text, false);
      return;
    }
    const id = ++this.speakId;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    const v = this.pickVoice(voice);
    if (v) u.voice = v;
    u.rate = 1.04;
    u.pitch = 0.92;
    this.speaking = true;
    this.muteUntil = Infinity;
    this.h.onSpeak?.(text, true);
    // Seule la fin de la dernière réponse rouvre le micro (cancel() termine
    // aussi la précédente).
    const done = () => {
      if (id !== this.speakId || !this.speaking) return;
      this.speaking = false;
      this.muteUntil = performance.now() + 450;
      clearTimeout(this.speakTimer);
      this.h.onSpeak?.(text, false);
    };
    u.onend = done;
    u.onerror = done;
    this.speakTimer = setTimeout(done, 1500 + text.length * 90);
    speechSynthesis.speak(u);
  }
}
