// Analyse des commandes vocales : une phrase en français → une liste de
// commandes. Module pur (aucune dépendance), testable hors navigateur.
//
//   parse("Jarvis, crée un cube et mets-le en rouge", { wake: "jarvis" })
//   → { addressed: true, commands: [{ type: "create", shape: "cube", count: 1 },
//                                   { type: "color", target: {}, color: {...} }] }

export function norm(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[’'`-]/g, " ")
    .replace(/[^a-z0-9%° ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SHAPE_WORDS = [
  ["cube", /\b(cubes?|boites?|caisses?)\b/],
  ["geo", /\b(spheres?|boules?|globes?|geodesiques?|balles?)\b/],
  ["reactor", /\b(reacteurs?|anneaux?|turbines?)\b/],
  ["tower", /\b(tours?|immeubles?|batiments?|buildings?|gratte ciel)\b/],
  ["helix", /\b(helices?|adn|spirales?)\b/],
  ["knot", /\b(noeuds?|tores?)\b/],
  ["pyramid", /\b(pyramides?|triangles?|cones?)\b/],
  ["gear", /\b(engrenages?|rouages?|roues? dentees?)\b/],
];

export const COLOR_WORDS = [
  ["cyan", /\b(cyan|turquoise|bleu clair|couleur d origine|couleur normale|couleur de base)\b/, "#38d9ff"],
  ["rouge", /\brouges?\b/, "#ff4d5e"],
  ["vert", /\bverte?s?\b/, "#3dffa0"],
  ["bleu", /\bbleue?s?\b/, "#5b86ff"],
  ["jaune", /\bjaunes?\b/, "#ffe14d"],
  ["orange", /\boranges?\b/, "#ff9a3c"],
  ["violet", /\b(violets?|violettes?|mauves?)\b/, "#b46bff"],
  ["rose", /\broses?\b/, "#ff6bd5"],
  ["blanc", /\b(blanc|blanche|blancs|blanches)\b/, "#e8faff"],
  ["doré", /\b(dore|doree|dores|dorees|en or)\b/, "#ffc94d"],
];

const NUMBERS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
const NUM = "(\\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)";
const toNum = (w) => (/^\d+$/.test(w) ? Number(w) : NUMBERS[w]);

const DEG = Math.PI / 180;

// « un quart de tour » parle de rotation, pas d'une tour.
const TURNS = /\b(quart de tour|demi tour|tour complet|un tour)\b/g;
const HAS_TURN = /\b(quart de tour|demi tour|tour complet|un tour)\b/;

function findShape(t) {
  const u = t.replace(TURNS, " ");
  for (const [key, re] of SHAPE_WORDS) if (re.test(u)) return key;
  return null;
}

// Cible désignée : forme nommée et/ou numéro (« le cube 3 », « objet 2 »).
function findTarget(t) {
  const target = {};
  const shape = findShape(t);
  if (shape) target.shape = shape;
  const m = t.replace(TURNS, " ").match(/\b(?:numero|objet|cubes?|spheres?|reacteurs?|tours?|helices?|noeuds?|pyramides?|engrenages?) (\d+)\b/);
  if (m) target.number = Number(m[1]);
  // « tous les cubes », « toutes les sphères », « mets les tours en vert »
  if (/\b(tous|toutes)\b/.test(t) || (shape && /\bles\b/.test(t))) target.all = true;
  return target;
}

function findDirection(t) {
  if (/\b(au centre|au milieu|centre (le|la|l)|recentre (le|la|l))\b/.test(t)) return "center";
  if (/\b(vers moi|plus pres|rapproche|devant|en avant|avance)\b/.test(t)) return "near";
  if (/\b(plus loin|eloigne|au fond|derriere|en arriere|recule)\b/.test(t)) return "far";
  if (/\bgauche\b/.test(t)) return "left";
  if (/\bdroite\b/.test(t)) return "right";
  if (/\b(en haut|vers le haut|haut|monte|leve|souleve)\b/.test(t)) return "up";
  if (/\b(en bas|vers le bas|bas|descends?|descendre|baisse)\b/.test(t)) return "down";
  return null;
}

function amountOf(t, base) {
  if (/\b(beaucoup|tres|enormement|vraiment)\b/.test(t)) return base * 2;
  if (/\b(un peu|legerement|un petit peu|un tout petit peu|doucement)\b/.test(t)) return base * 0.4;
  return base;
}

function angleOf(t) {
  const m = t.match(/\b(\d+) ?(?:degres?|deg|°)/);
  if (m) return Number(m[1]) * DEG;
  if (/\bquart de tour\b/.test(t)) return 90 * DEG;
  if (/\bdemi tour\b/.test(t)) return 180 * DEG;
  if (/\btour complet\b/.test(t)) return 360 * DEG;
  if (/\b(un peu|legerement)\b/.test(t)) return 20 * DEG;
  if (/\bbeaucoup\b/.test(t)) return 90 * DEG;
  return 45 * DEG;
}

function levenshtein(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

// Trouve le mot d'appel (« OK Jarvis », « Jarvis ») et rend ce qui suit.
// En tête de phrase, une petite erreur de transcription passe (« Jervis ») ;
// juste après « ok » ou « hey », un peu plus (« ok Djarviss ») ; ailleurs dans
// la phrase, il faut le mot exact, pour que « mon jardin » ne réveille rien.
const WAKE_PREFIX = /^(ok|okay|hey)$/;
export function stripWake(t, wake) {
  const w = norm(wake || "");
  if (!w) return { addressed: false, rest: t };
  const words = t.split(" ");
  const nw = w.split(" ").length;
  for (let i = 0; i < words.length; i++) {
    const prefixed = i > 0 && WAKE_PREFIX.test(words[i - 1]);
    const tol = prefixed ? (w.length >= 6 ? 2 : 1) : i === 0 || (i === 1 && /^(euh|alors|dis)$/.test(words[0])) ? (w.length >= 5 ? 1 : 0) : 0;
    for (const span of [nw, nw + 1]) {
      const head = words.slice(i, i + span).join(" ");
      if (head && levenshtein(head, w) <= tol) {
        return { addressed: true, rest: words.slice(i + span).join(" ").trim() };
      }
    }
  }
  return { addressed: false, rest: t };
}

const POLITE = /\b(s il te plait|s il vous plait|stp|svp|merci beaucoup|tu peux|tu pourrais|peux tu|pourrais tu|est ce que tu peux|je veux|je voudrais|j aimerais|maintenant|vas y|aide moi a|aide moi)\b/g;
const GREETING = /^(bonjour|salut|hello|coucou|bonsoir)\b ?/;

export function parse(text, { wake = "jarvis" } = {}) {
  const raw = norm(text);
  const { addressed, rest } = stripWake(raw, wake);
  let body = rest.replace(POLITE, " ").replace(/\s+/g, " ").trim();
  // « Bonjour, crée un cube » : la salutation ne masque pas la commande.
  if (GREETING.test(body) && body.replace(GREETING, "").trim()) body = body.replace(GREETING, "").trim();
  // « OK Jarvis » tout seul : il se réveille et attend la commande.
  if (!body) return { addressed, commands: addressed ? [{ type: "wake" }] : [] };
  const parts = body.split(/\b(?:et puis|et ensuite|puis|ensuite|et apres|et)\b/).map((p) => p.trim()).filter(Boolean);
  const commands = parts.map(parsePart);
  if (commands.every((c) => c.type === "unknown")) return { addressed, commands: [{ type: "unknown", text: body }] };
  return { addressed, commands: commands.filter((c) => c.type !== "unknown") };
}

export function parsePart(t) {
  // Conversation
  if (/^(tutoriel|le tutoriel|lance le tutoriel|relance le tutoriel|guide des gestes|lance le guide|montre moi les gestes|montre les gestes|apprends moi les gestes|apprends moi a utiliser|comment ca marche|comment on fait|comment faire)\b/.test(t)) return { type: "tutorial" };
  if (/^(aide|les commandes|quelles commandes|liste des commandes|que sais tu faire|qu est ce que tu sais faire|qu est ce que je peux dire|que puis je dire|quoi dire)\b/.test(t)) return { type: "help" };
  if (/^(bonjour|salut|hello|coucou|bonsoir)\b/.test(t)) return { type: "hello" };
  if (/^merci\b/.test(t)) return { type: "thanks" };
  if (/^(c est tout|ce sera tout|c est bon|laisse tomber|rien|repos|en veille|mets toi en veille|dors)$/.test(t)) return { type: "sleep" };
  if (/\b(tu es la|tu m entends|tu m ecoutes|t es la)\b/.test(t)) return { type: "presence" };
  if (/\bcombien\b.*\b(objets?|formes?|structures?)\b/.test(t)) return { type: "count" };

  // Micro, voix, caméra
  if (/\b(arrete|arreter|stop|coupe|couper|desactive|eteins)\b.*\b(ecouter|ecoute|micro|reconnaissance vocale|commande vocale)\b/.test(t) || /\b(au revoir|bonne nuit|fin de session)\b/.test(t)) {
    return { type: "listen", on: false };
  }
  if (/\b(tais toi|silence|chut|ne parle plus|mode silencieux|arrete de parler|plus de voix)\b/.test(t)) return { type: "talk", on: false };
  if (/\b(parle|reponds a voix haute|reactive la voix|remets la voix)\b/.test(t)) return { type: "talk", on: true };
  if (/\bcamera\b/.test(t)) {
    if (/\b(coupe|couper|eteins|eteindre|ferme|fermer|arrete|arreter|desactive|desactiver|stop)\b/.test(t)) return { type: "camera", on: false };
    if (/\b(active|activer|allume|allumer|ouvre|ouvrir|demarre|demarrer|lance|lancer|mets|remets)\b/.test(t)) return { type: "camera", on: true };
  }

  // Historique
  if (/\b(annule|annuler|defais|defaire|reviens en arriere|retour en arriere|oups|zut)\b/.test(t)) return { type: "undo" };

  // Vue
  const aboutView = /\b(la vue|la scene|le monde|autour)\b/.test(t) && !findShape(t);
  if (/\b(dezoome|dezoomer|zoom arriere|vue d ensemble|recule la vue|eloigne la vue|eloigne toi|recule toi)\b/.test(t)) return { type: "view", action: "zoomOut" };
  if (/\b(zoome|zoomer|zoom avant|rapproche la vue|rapproche toi|approche toi)\b/.test(t) || (aboutView && /\b(agrandis|agrandir)\b/.test(t))) return { type: "view", action: "zoomIn" };
  if (aboutView && /\b(tourne|tourner|pivote|fais tourner)\b/.test(t)) {
    const dir = findDirection(t);
    return { type: "view", action: dir === "right" ? "orbitRight" : dir === "up" ? "orbitUp" : dir === "down" ? "orbitDown" : "orbitLeft", angle: angleOf(t) };
  }
  if (/\b(vue?|regarde|montre) (de |d |du |par )?(dessus|en haut|au dessus|haut)\b|\bvue (aerienne|plongeante)\b/.test(t)) return { type: "view", action: "top" };
  if (/\b(vue?|regarde|montre) (de |du |sur le )?(cote|profil)\b|\bde profil\b/.test(t)) return { type: "view", action: "side" };
  if (/\b(vue?|regarde) de face\b|^de face$/.test(t)) return { type: "view", action: "front" };
  if (/\b(vue par defaut|vue initiale|reinitialise la vue|remets la vue|recadre)\b/.test(t) || /^recentre( la vue| tout| la scene)?$/.test(t)) {
    return { type: "view", action: "reset" };
  }

  // Scène entière
  if (/\b(supprime|supprimer|efface|effacer|vide|vider|enleve|enlever|detruis|jette)\b.*\b(tout|toute la scene|tous les objets|la scene|tout le reste)\b/.test(t)) return { type: "clear" };
  if (/\b(reinitialise|reinitialiser|remets? a zero|recommence|recommencer|nouvelle scene|reset)\b/.test(t) && !/\b(taille|rotation|couleur|position|orientation)\b/.test(t)) {
    return { type: "reset" };
  }
  if (/\b(aimant|grille|magnetique|magnetisme)\b/.test(t)) {
    return { type: "snap", on: !/\b(desactive|desactiver|coupe|couper|enleve|enlever|sans|arrete|eteins|retire|plus d)\b/.test(t) };
  }

  const target = findTarget(t);

  // Rotation continue
  const stopWord = /\b(arrete|arreter|stop|stoppe|immobilise|immobiliser|fige|figer|bloque)\b/.test(t);
  if (stopWord && (/\b(tourner|tourne|rotation|toupie)\b/.test(t) || t.split(" ").length <= 3)) {
    return { type: "spin", target, on: false };
  }
  if (/\b(fais|fait|faire)\b.*\btourner\b/.test(t) || /\b(en continu|sans arret|en boucle|sur (lui|elle) meme|toupie|rotation continue)\b/.test(t)) {
    return { type: "spin", target, on: true, dir: /\bgauche\b/.test(t) ? -1 : 1 };
  }

  // Rotation ponctuelle
  if (/\b(redresse|redresser|remets? (le |la |l )?droit|remets? a l endroit|orientation (initiale|d origine)|remets? (le |la |l )?a plat)\b/.test(t)) {
    return { type: "rotate", target, reset: true };
  }
  if (/\b(retourne|retourner|a l envers)\b/.test(t)) return { type: "rotate", target, axis: "pitch", angle: Math.PI };
  if (/\b(tourne|tourner|pivote|pivoter|rotation|incline|incliner|penche|pencher)\b/.test(t) || HAS_TURN.test(t)) {
    const dir = findDirection(t);
    const angle = angleOf(t);
    if (/\b(sens horaire|sens des aiguilles)\b/.test(t)) return { type: "rotate", target, axis: "roll", angle };
    if (/\b(sens inverse|sens anti horaire|antihoraire)\b/.test(t)) return { type: "rotate", target, axis: "roll", angle: -angle };
    if (dir === "up") return { type: "rotate", target, axis: "pitch", angle: -angle };
    if (dir === "down") return { type: "rotate", target, axis: "pitch", angle };
    return { type: "rotate", target, axis: "yaw", angle: dir === "left" ? -angle : angle };
  }

  // Taille
  const pct = t.match(/\b(?:taille|echelle|a) (?:de )?(\d+) ?(?:%|pour ?cent)/);
  if (pct) return { type: "scale", target, value: Number(pct[1]) / 100 };
  if (/\b(taille (normale|initiale|d origine|de base)|remets? (la )?taille|taille par defaut)\b/.test(t)) return { type: "scale", target, value: 1 };
  if (/\b(double (la|sa) taille|deux fois plus (grand|grande|gros|grosse))\b/.test(t)) return { type: "scale", target, factor: 2 };
  if (/\b(moitie|deux fois plus (petit|petite)|divise (la|sa) taille)\b/.test(t)) return { type: "scale", target, factor: 0.5 };
  const nTimes = t.match(new RegExp(`\\b${NUM} fois plus (grand|grande|gros|grosse|petit|petite)\\b`));
  if (nTimes) {
    const n = toNum(nTimes[1]);
    return { type: "scale", target, factor: /petit/.test(nTimes[2]) ? 1 / n : n };
  }
  const byPct = t.match(/\bde (\d+) ?(?:%|pour ?cent)/);
  if (byPct && /\b(agrandis|agrandir|grossis|augmente)\b/.test(t)) return { type: "scale", target, factor: 1 + Number(byPct[1]) / 100 };
  if (byPct && /\b(reduis|reduire|retrecis|diminue)\b/.test(t)) return { type: "scale", target, factor: Math.max(0.1, 1 - Number(byPct[1]) / 100) };
  if (/\b(agrandis|agrandir|agrandi|grossis|grossir|plus grand|plus grande|plus gros|plus grosse|augmente|elargis|gonfle|enorme|geant)\b/.test(t)) {
    return { type: "scale", target, factor: 1 + amountOf(t, 0.3) };
  }
  if (/\b(reduis|reduire|reduit|retrecis|retrecir|plus petit|plus petite|diminue|diminuer|rapetisse|minuscule)\b/.test(t)) {
    return { type: "scale", target, factor: 1 / (1 + amountOf(t, 0.3)) };
  }

  // Couleur
  const colorAsked = /\b(en|couleur|colore|colorie|peins|peint|mets|passe|change|rends|teinte)\b/.test(t) || t.split(" ").length <= 2;
  if (colorAsked) {
    for (const [name, re, hex] of COLOR_WORDS) {
      if (re.test(t)) return { type: "color", target, color: { name, hex } };
    }
  }

  // Créer, dupliquer, supprimer, sélectionner
  const shape = findShape(t);
  const strongCreate = /\b(cree|creer|creee|ajoute|ajouter|fabrique|fabriquer|genere|generer|construis|construire|affiche|afficher|montre moi|donne moi|invoque|apparaitre|nouveau|nouvelle|nouvel|encore|un autre|une autre)\b/.test(t);
  const weakCreate = /\b(fais|fait|faire|place|pose|mets|met|dessine)\b/.test(t);
  const counted = t.match(new RegExp(`\\b${NUM} (?:\\w+ )?(?:${shapeAlternatives()})\\b`));
  if (shape && (strongCreate || (weakCreate && counted)) && !/\b(supprime|efface|enleve|retire|selectionne|choisis)\b/.test(t)) {
    const count = counted ? Math.min(8, Math.max(1, toNum(counted[1]) || 1)) : 1;
    return { type: "create", shape, count };
  }
  if (/\b(duplique|dupliquer|copie|copier|clone|cloner|double le|double la|un autre|une autre|encore un|encore une|deuxieme exemplaire)\b/.test(t)) {
    return { type: "duplicate", target };
  }
  if (/\b(supprime|supprimer|efface|effacer|enleve|enlever|retire|retirer|detruis|detruire|jette|jeter|elimine|eliminer|vire|virer|poubelle|corbeille)\b/.test(t)) {
    return { type: "delete", target };
  }
  if (/\b(deselectionne|deselectionner|aucune selection|lache|lacher|relache)\b/.test(t)) return { type: "select", none: true };
  if (/\b(suivant|suivante|prochain|prochaine|l autre)\b/.test(t)) return { type: "select", step: 1 };
  if (/\b(precedent|precedente)\b/.test(t)) return { type: "select", step: -1 };
  if (/\b(selectionne|selectionner|choisis|choisir|prends|prendre|attrape|attraper|vise|viser|focus|occupe toi)\b/.test(t)) {
    return { type: "select", target };
  }

  // Déplacer
  const dir = findDirection(t);
  if (dir && (/\b(deplace|deplacer|bouge|bouger|decale|decaler|pousse|pousser|mets|met|place|amene|ramene|va|vas|monte|monter|descends|descend|descendre|avance|avancer|recule|reculer|rapproche|eloigne|centre|recentre|leve|baisse)\b/.test(t) || t.split(" ").length <= 3)) {
    return { type: "move", target, dir, amount: amountOf(t, 1) };
  }

  if (shape) {
    if (/^(un|une|des|deux|trois|quatre|cinq)\b/.test(t)) {
      const m = t.match(new RegExp(`^${NUM}`));
      return { type: "create", shape, count: m ? Math.min(8, toNum(m[1]) || 1) : 1 };
    }
    return { type: "select", target };
  }
  return { type: "unknown", text: t };
}

function shapeAlternatives() {
  return "cubes?|boites?|caisses?|spheres?|boules?|globes?|balles?|reacteurs?|anneaux?|turbines?|tours?|immeubles?|batiments?|buildings?|helices?|adn|spirales?|noeuds?|tores?|pyramides?|triangles?|cones?|engrenages?|rouages?|roues?";
}
