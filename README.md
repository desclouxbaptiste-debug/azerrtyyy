# Rendezo

Mini SaaS de prise de rendez-vous en ligne avec rappels automatiques par email.

- Page de réservation publique par professionnel (`/r/[slug]`)
- Tableau de bord : disponibilités, liste des rendez-vous, paramètres
- Rappel automatique envoyé par email avant chaque rendez-vous (Resend)
- Authentification par session (cookie signé, sans dépendance externe)

## Stack

- [Next.js 16](https://nextjs.org) (App Router)
- [Prisma](https://www.prisma.io) + PostgreSQL
- [Resend](https://resend.com) pour l'envoi d'emails
- Tailwind CSS v4

## Configuration

1. Copiez `.env.example` vers `.env` et renseignez les variables :

   ```bash
   cp .env.example .env
   ```

   - `DATABASE_URL` : chaîne de connexion PostgreSQL (Supabase, Neon, Railway, instance locale...)
   - `SESSION_SECRET` : secret aléatoire de 32+ caractères (`openssl rand -base64 32`)
   - `RESEND_API_KEY` : clé API [Resend](https://resend.com). Laissez vide en dev — les emails
     sont alors simplement journalisés dans la console au lieu d'être envoyés.
   - `REMINDER_FROM_EMAIL` : adresse d'expédition des emails
   - `CRON_SECRET` : secret partagé pour protéger l'endpoint de rappels planifiés
   - `NEXT_PUBLIC_APP_URL` : URL publique de l'application

2. Installez les dépendances puis appliquez les migrations :

   ```bash
   npm install
   npx prisma migrate deploy   # ou `prisma migrate dev` en local
   ```

3. Lancez le serveur de développement :

   ```bash
   npm run dev
   ```

   Ouvrez [http://localhost:3000](http://localhost:3000).

## Rappels automatiques

Les rappels sont envoyés par la route `GET /api/cron/reminders`, protégée par le header
`Authorization: Bearer $CRON_SECRET` (envoyé automatiquement par Vercel Cron si `CRON_SECRET`
est défini). La planification est déclarée dans `vercel.json` (toutes les 15 minutes).

Sur un hébergement sans cron intégré, appelez cette route périodiquement via un service externe
(cron-job.org, GitHub Actions, etc.) avec le même header d'autorisation.

Un bouton « Envoyer les rappels maintenant » est aussi disponible dans
**Tableau de bord → Paramètres** pour déclencher l'envoi manuellement (pratique en développement).

## Déploiement

Déployez sur [Vercel](https://vercel.com/new) ou tout hébergeur Node.js compatible Next.js.
Pensez à exécuter `prisma migrate deploy` contre votre base de données de production avant le
premier déploiement.

## L'atelier holographique (`/holo`)

Des structures 3D holographiques que l'on attrape, déplace, agrandit et fait
tourner avec les mains, devant la caméra de l'ordinateur. Le suivi des mains
(MediaPipe) tourne dans le navigateur : l'image de la caméra ne quitte pas
l'appareil.

- `npm run dev` puis <http://localhost:3000/holo>, ou n'importe quel serveur
  statique sur `public/holo/` (la caméra exige `https://` ou `localhost`).
- Code : `public/holo/` (HTML et modules JavaScript, sans étape de build ;
  three.js et MediaPipe viennent de jsDelivr, le modèle de la main de Google).

| Geste | Effet |
| --- | --- |
| Pincer (pouce contre index) sur un objet | l'attraper : il suit la main |
| En pinçant, avancer / reculer la main | l'éloigner / le rapprocher |
| Pincer avec les deux mains | écarter = agrandir, tourner comme un volant = rotation |
| Poing fermé sur un objet | le faire pivoter (déplacer la main, tourner le poignet) |
| Poing dans le vide | faire tourner toute la scène |
| Deux mains pincées dans le vide | zoomer et tourner la vue |
| V maintenu / pouce vers le bas maintenu | dupliquer / supprimer l'objet visé |
| Pincer une forme de la palette, ou un bouton | créer la forme déjà en main, appuyer |
| Lâcher un objet sur la corbeille | le supprimer |

Sans caméra : glisser = déplacer, clic droit ou Maj = tourner, molette =
taille (profondeur pendant la prise), Suppr, Ctrl+Z, deux doigts sur un écran
tactile. **Réglages** : zone de geste, stabilisation (filtre « One Euro »),
seuil de pincement avec jauge en direct, fond caméra, profondeur avec la main,
halo, repères au sol. **Aimant** : positions sur une grille de 0,25 et angles
par pas de 15°. La scène est gardée dans le navigateur.

Ce qui rend la prise précise :

- **Profondeur stable** : la distance à la caméra se lit en comparant la paume
  vue à l'image à la vraie main en 3D. Incliner ou tourner le poignet ne fait
  donc plus avancer ni reculer l'objet ; seule la main qui avance ou recule
  compte.
- **Mouvement fluide** : la caméra donne 15 à 30 images par seconde, l'écran
  60 ou plus. Entre deux images, la main et l'objet tenu glissent au lieu
  d'avancer par sauts, et l'affichage anticipe un peu le geste pour ne pas
  ajouter de retard, sans jamais aller plus loin que la main (pas de
  dépassement quand elle s'arrête net).
- **Lâcher sans saut** : ouvrir les doigts déplace le point de pincement ;
  au lâcher, ce petit décalage est annulé et l'objet reste où on l'a posé,
  alors qu'un geste franc juste avant de lâcher est gardé.
- Moins de retard quand la main bouge vite, même lissage main immobile, et un
  objet s'attrape un peu plus loin de la main.
- **Ce qui est surligné est ce qu'on attrape** : le survol et la prise
  utilisent la même zone d'attraction autour de la main. L'objet visé garde la
  priorité tant qu'on ne vise pas nettement un voisin (pas de clignotement
  entre deux objets qui se touchent). Fermer les doigts déplace un peu le point
  visé : c'est l'objet surligné juste avant qui est pris, tant que la paume n'a
  presque pas bougé ; si toute la main se déplace, la visée suit.

Pour comprendre ce qui se passe (inspiré des guides de conception des casques
à suivi des mains : Meta Quest, HoloLens, Ultraleap, Apple Vision Pro) :

- **Tutoriel pas à pas** au premier allumage de la caméra : une main fantôme
  montre chaque geste en boucle (montrer sa main, viser, pincer, déplacer et
  lâcher, éloigner, tourner au poing, agrandir à deux mains). On passe à la
  suite seulement quand le geste est réussi, avec un « Bien joué ». On peut
  passer une étape ou quitter ; le bouton **Tutoriel pas à pas** (sous les
  cartes des gestes), les réglages ou « OK Jarvis, montre-moi les gestes » le
  relancent.
- **Retours sans toucher** : le pouce et l'index s'éclairent et se relient à
  mesure qu'ils se rapprochent ; un déclic sonore et une onde lumineuse
  confirment la prise, un autre le lâcher (réglage « Sons des gestes ») ;
  pendant une prise, une petite jauge à côté de la main montre si l'objet
  s'éloigne ou se rapproche ; une flèche au bord de l'écran montre où est une
  main sortie du cadre.
- **Conseils près de la main** (« Pince pour l'attraper », « Ouvre les doigts
  pour le lâcher »…) : chacun s'efface de lui-même après quelques réussites.

Pour bien lire la scène : chaque forme pleine a un corps sombre et translucide
qui masque ce qui est derrière, ses arêtes arrière s'estompent et les objets
lointains pâlissent. Sous chaque objet, une ligne pointillée descend jusqu'à
son ombre sur le sol, ce qui donne sa hauteur et sa position. La grille porte
deux axes et les points cardinaux (N en orange). Sous la palette, la boussole
montre où regarde la caméra et son inclinaison ; les boutons **Face**,
**Dessus** et **Côté** y amènent la vue en douceur, et la boussole recentre.

### Commande vocale « OK Jarvis »

Le micro s'allume avec la case « OK Jarvis » de l'écran d'accueil : le
navigateur demande alors caméra et micro en une seule fois. Aux visites
suivantes, tout se rallume sans clic si le navigateur a gardé l'autorisation
(l'autoriser pour le site, pas seulement « cette fois » ; l'accueil le
rappelle sinon). Aucun site ne peut allumer le micro sans cet accord donné au
moins une fois. Le bip et les réponses parlées attendent un premier clic ou
une touche dans la page : c'est une règle des navigateurs. L'atelier reste en
**veille** : il n'obéit et n'affiche rien tant qu'on ne dit pas « OK Jarvis ».
Au réveil, un bip et l'anneau qui s'allume ; on donne la commande dans la
foulée, ou d'une traite (« OK Jarvis, crée un cube et mets-le en rouge »). Il
reste à l'écoute quelques secondes après chaque réponse, puis se rendort ;
« merci » ou « c'est tout » le rendorment tout de suite. Bouton **Voix** ou
touche V : couper ou rallumer le micro. Le bouton liste du panneau vocal ouvre
toutes les commandes.

| Exemple | Effet |
| --- | --- |
| « crée un cube », « ajoute trois sphères » | créer des formes |
| « à gauche », « monte-le », « un peu plus loin », « au centre » | déplacer |
| « tourne à droite », « un quart de tour », « retourne-le », « redresse-le » | tourner |
| « fais-le tourner », « stop » | rotation continue |
| « agrandis », « beaucoup plus petit », « taille 200 % » | taille |
| « en rouge », « mets les tours en vert », « couleur d'origine » | couleur |
| « sélectionne le cube », « suivant », « duplique », « supprime la sphère », « annule » | objets |
| « vue de dessus », « vue de côté », « vue de face », « zoome », « recentre » | vue |
| « active l'aimant », « réinitialise », « coupe la caméra » | atelier |
| « tais-toi », « parle », « arrête d'écouter » | voix |

Sans cible nommée, une commande vise l'objet que la main pointe, sinon l'objet
sélectionné, sinon le dernier créé ; « les » vise tout ce que la phrase vient de
créer. Une phrase entière s'annule d'un coup. **Réglages** : réponses à voix
haute, attendre « OK Jarvis » (sinon il obéit à tout ce qu'il entend), mot
d'appel, voix des réponses.

La reconnaissance vocale est celle du navigateur (Web Speech API) : Chrome,
Edge et Safari, pas Firefox. En veille le micro reste ouvert, et chez Chrome
le son part vers les serveurs de Google pour être transcrit ; le suivi des
mains, lui, reste sur l'appareil.
Code : `jarvis.js` (exécution), `voice-commands.js` (compréhension des
phrases), `voice.js` (micro et synthèse vocale).

## Le Bureau de Claude (`/bureau`)

Un bureau en pixel art pour regarder Claude et ses agents travailler :
Max, le chef, reçoit tes requêtes au centre ; les robots des zones
**Recherche**, **Code**, **Design**, **Action** et **Analyse** prennent les
tâches. Clique sur un robot ou une bulle pour voir sa mission, sa tâche en
cours et tout son historique (paramètres et résultats).

- `npm run dev` puis ouvre <http://localhost:3000/bureau>.
- Les hooks de `.claude/settings.json` lancent `.claude/hooks/office-log.mjs`,
  qui écrit chaque requête, appel d'outil et sous-agent dans
  `.claude/office/events.jsonl` (ignoré par git). La page lit ce journal via
  `/api/office` et affiche tout en **direct**. Sans activité, le bureau est
  vide et Max attend une requête.
- **Version publiée sur claude.ai** : `npm run build:bureau-artifact` produit
  `scripts/bureau-artifact/dist/bureau-de-claude.html`. Cette page lit les
  vraies sessions Claude Code de la personne qui la regarde grâce à son
  connecteur « Claude Code Remote » (outils `list_sessions` et `list_events`,
  relus toutes les 4 secondes) : choix de la session dans la liste, puis
  requêtes, outils et sous-agents en direct.
- La case **TA DEMANDE** de la version publiée envoie un message à la session
  regardée (outil `send_message` du même connecteur) : Claude le reçoit dans
  cette session et le bureau montre aussitôt les robots qui s'y mettent.
- Le bouton **✏️ Aménager** ouvre l'atelier : fais glisser les zones, les meubles
  et le bureau du chef (ou utilise les flèches du clavier), renomme les zones et
  les robots, change les couleurs, masque des meubles. La mise en page est gardée
  dans le navigateur ; « Copier le code » permet de la transmettre à Claude.

## Extension Claude Code « bureau-agents »

À chaque demande, sur n'importe quel projet, la fenêtre « Bureau de Claude »
montre le bureau en pixel art, en direct : Max au bureau du chef, les robots
dans leurs zones avec leurs bulles, les sous-agents (et les agents d'une équipe)
qui arrivent par la porte. Dessous : la demande en cours, les missions et les
dernières actions, et un lien « 🏢 Ouvrir le bureau virtuel ». La commande
`/bureau` rouvre la fenêtre.

La fenêtre n'a besoin d'aucun connecteur : l'extension suit la session de
l'intérieur. Le dessin est celui du bureau web (`buildOffice`, `drawBackground`,
`drawFrame`), rendu sans navigateur en SVG (application de bureau, appli mobile)
ou en cellules « ▀ » dans le terminal ; `npm run build:plugin-office` le
reconstruit dans `plugins/bureau-agents/hooks/office.gen.js` après un changement
de `src/` ou de `scripts/plugin-office/`.

Installation, à l'invite d'une session Claude Code dans un terminal :

```
/plugin install bureau-agents --marketplace desclouxbaptiste-debug/azerrtyyy
```

Depuis un terminal :

```
claude plugin install bureau-agents --marketplace desclouxbaptiste-debug/azerrtyyy
```

Dans l'application de bureau : + à côté de la zone de saisie, puis Plugins,
Ajouter une marketplace avec `desclouxbaptiste-debug/azerrtyyy`, puis Ajouter le
plugin. Les sessions ouvertes sur ce dépôt l'activent toutes seules
(`.claude/settings.json`). Code : `plugins/bureau-agents/`.


### Dans toutes les sessions Claude Code sur claude.ai (cloud)

Chaque session cloud démarre dans un conteneur neuf : pour que la fenêtre et le
lien vers le bureau soient là dans **toutes** les sessions, quel que soit le
dépôt, colle cette ligne dans le « Setup script » de l'environnement (menu de
l'environnement dans la barre de titre d'une session, puis Edit) :

```
rm -rf /tmp/bureau-src && git clone -q --depth 1 https://github.com/desclouxbaptiste-debug/azerrtyyy /tmp/bureau-src && bash /tmp/bureau-src/scripts/bureau-setup.sh || echo "bureau-agents non installé"
```

`scripts/bureau-setup.sh` copie l'extension dans `~/.claude/bureau-agents` et
l'ajoute à `CLAUDE_CODE_PLUGIN_DIRS` (bloc `env` de `~/.claude/settings.json`).
Chaque nouvelle session prend la dernière version de `main` ; le script ne fait
jamais échouer la préparation d'une session.

Le bureau publié liste toutes les sessions du compte (jusqu'aux 200 plus
récentes), celles au travail en tête.
