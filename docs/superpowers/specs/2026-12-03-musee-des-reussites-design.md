# Musée des réussites de l'Humanité 2006-2046 : spec

*Nuit de l'Info 2026, équipe Couscous-Empanada (3 personnes). Rédigée le 3 décembre 2026 à 18h45 (heure de Paris).*

## 1. Intention

Le sujet national demande d'imaginer un musée des réussites de l'Humanité entre 2006 et 2046, « ouvert à toutes et tous, accessible au plus grand nombre », pour transmettre et donner envie de construire l'avenir.

Notre réponse : **un musée en pixel art, vu du dessus, qu'on visite en promenant un petit personnage.** On s'approche d'un objet exposé, on interagit, et l'objet s'ouvre en grand avec son cartel. Le musée doit être aussi agréable qu'un petit jeu et aussi accessible qu'une bonne page web.

Pourquoi : c'est la direction choisie par l'équipe, elle répond au sujet (salles thématiques, collections, visite guidée) et elle sert directement les défis visés.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs (ordre de priorité)**
1. Un site en ligne à 8h, qui marche, sous licence libre.
2. Au moins 3 salles visitables avec un personnage, et 5 objets ou plus par salle, chacun avec un zoom et un cartel.
3. Tout le musée est utilisable au clavier seul et avec un lecteur d'écran.
4. Une visite guidée : un parcours qui enchaîne les objets clés dans l'ordre.
5. Une identité visuelle soignée et cohérente (pixel art, palette, logo).

**Non-objectifs**
- Pas de comptes utilisateurs, pas de base de données, pas de back-end.
- Pas de multijoueur, pas de 3D, pas de son obligatoire.
- Pas de version mobile « parfaite » : le site doit rester utilisable sur téléphone (clic direct, pas de personnage requis), sans plus.

**Anti-objectifs (échec même si ça « marche »)**
- Un musée joli mais inutilisable sans souris, ou invisible pour un lecteur d'écran.
- Un site lourd (gros JS, images non compressées, polices externes) qui contredit GreenSkill.
- Des images ou musiques dont on ne connaît pas la licence.
- Des réussites « futures » (2026-2046) présentées comme réelles : elles doivent être signalées comme imaginées.

## 3. Contraintes

- **Fin de la Nuit : 8h (Paris).** Les 5 défis sont à choisir avant **21h30**.
- Application **en ligne** à la fin, **licence libre**, **ressources libres de droit** uniquement.
- Défis visés, à garder compatibles : All in sur l'expérience utilisateur (accessibilité), Conforme by design (RGPD et mentions légales), GreenSkill (éco-conception), Des designs pro sans designer (identité visuelle), Le pingouin prend la page (HTML/CSS/JS et game design). Alternative envisagée : guide IA (Cyberg), voir §8.
- Équipe de 3, compétences homogènes.
- Dépôt public `fouadbellili/ndl-info-couscous-empanada`, vide au départ.

## 4. Approches envisagées

| Approche | Pour | Contre |
|---|---|---|
| **A. Grille HTML avec personnage + clic direct** (choisie) | Chaque objet est un vrai `<button>` : clavier et lecteur d'écran gratuits. Léger, sans dépendance. Sert le défi Pingouin. | Gérer les déplacements et les murs à la main (environ 2h). |
| B. Grille HTML sans personnage (on clique sur les objets) | Le plus simple, plus de temps pour le contenu. | Ressemble moins à un jeu, sert moins le Pingouin. |
| C. Jeu dessiné dans un `<canvas>` (ou moteur type Phaser) | Rendu et animations plus libres. | Inaccessible par défaut (il faudrait une 2e version), plus lourd, dépendance. |

**Choix de l'équipe : A.** Le personnage rend la visite vivante, et le clic direct sur un objet reste possible pour qui ne veut pas jouer (souris, tactile, Tab).

## 5. Ce qui est décidé

### 5.1 Technique
- HTML, CSS et JavaScript **sans framework ni build**. Modules ES natifs (`<script type="module">`).
- Hébergement **GitHub Pages** depuis la branche `main` (le dépôt est public, c'est gratuit et immédiat).
- Contenu dans des fichiers **JSON** (un par salle) : ajouter un objet ne demande pas de toucher au code.
- Aucun cookie, aucun traceur, aucune ressource externe (polices et images hébergées dans le dépôt).

### 5.2 Le musée
- **Hall d'accueil** : plan du musée, portes vers chaque salle, bouton « Visite guidée », lien « Liste de toutes les œuvres ».
- **Salles thématiques** (3 minimum, 4 si le temps le permet). Proposition : *Santé et vivant*, *Climat et planète*, *Espace*, *Numérique et société*.
- **Chaque objet** a : un nom, une année, qui l'a fait, un résumé court (« facile à lire »), un texte « pourquoi c'est une réussite », une source (lien), une image pixel art avec texte alternatif, et un statut `reel` (2006-2026, vérifiable) ou `imagine` (2026-2046, souvenir du futur, affiché avec un badge).
- **Zoom** : une fenêtre `<dialog>` qui montre l'image agrandie (pixels nets, `image-rendering: pixelated`) et le cartel. Fermeture par Échap, bouton fermer, ou clic à côté. Le focus revient sur l'objet.
- **Visite guidée** : une liste ordonnée d'objets ; « Suivant » déplace le personnage (ou téléporte) jusqu'à l'objet suivant et ouvre son zoom.

### 5.3 Interaction
- Le personnage se déplace case par case avec les flèches ou ZQSD. Les murs et les vitrines bloquent.
- Face à un objet (case adjacente), **Entrée ou Espace** ouvre le zoom. Une bulle « Appuie sur Entrée » s'affiche.
- **Clic** (ou tap) sur un objet : ouvre le zoom directement.
- **Tab** parcourt les objets de la salle comme des boutons normaux.

```
┌──────── Salle « Climat » ────────┐
│  ▣      ▣        ▣         ▣     │
│                                  │
│  ▣           🧍            ▣     │
└────────────── porte ─────────────┘
 ▣ = objet (bouton)   🧍 = personnage
```

### 5.4 Accessibilité (défi expérience utilisateur)
- Navigation complète au clavier, focus toujours visible.
- Chaque objet est un `<button>` avec un nom accessible ; chaque salle a un titre `<h1>`/`<h2>` ; zone `aria-live` qui annonce « Vous êtes devant : [objet] ».
- Page **« Toutes les œuvres »** : la même collection en liste HTML simple, triable par salle et par année. C'est l'alternative au plan pour qui ne veut ou ne peut pas l'utiliser.
- Contrastes AA au minimum, texte redimensionnable, `prefers-reduced-motion` respecté (pas d'animation de marche).
- Option « lire à voix haute » sur le cartel via l'API `speechSynthesis` du navigateur (aucun serveur).
- Langue `lang="fr"` déclarée.

### 5.5 RGPD et légal (défi Conforme by design)
- Aucune donnée personnelle collectée, pas de cookies, donc **pas de bandeau** : on l'explique sur une page « Confidentialité ».
- Pages **Mentions légales** (éditeur, hébergeur GitHub, contact) et **Crédits** (licence de chaque ressource).
- Préférences éventuelles (taille du texte, mouvement réduit) en `localStorage`, documentées dans la page Confidentialité.

### 5.6 Éco-conception (défi GreenSkill)
- Budget : **page d'accueil < 300 Ko** transférés, aucune dépendance JS.
- Sprites en PNG compressés, petite taille native (16×16 ou 32×32) agrandis en CSS. Un sprite sheet par salle si possible.
- Chargement d'une salle seulement quand on y entre.
- Mesure finale avec EcoIndex ou Lighthouse, résultat noté dans le README.

### 5.7 Identité visuelle (défi designs pro)
- Nom du musée, logo pixel art, palette de 6 à 8 couleurs, une police pixel libre (par exemple *Press Start 2P* ou *Silkscreen*, licence OFL, hébergée localement) pour les titres et une police lisible pour les textes longs.
- Une couleur dominante par salle.

### 5.8 Licences
- Code : **MIT**. Contenus (textes, sprites faits par l'équipe) : **CC BY-SA 4.0**.
- Ressources externes uniquement **CC0 ou CC BY** (par exemple Kenney.nl, OpenGameArt filtré CC0), listées dans `CREDITS.md`.

## 6. Organisation pour nous 3

Les compétences étant homogènes, chacun prend **une salle de bout en bout** plus **un chantier transversal**. Les trois premières heures posent une base commune ; ensuite on travaille en parallèle sans se marcher dessus (un fichier JSON et un dossier d'images par salle).

| | Fouad | Ali | Ambroise |
|---|---|---|---|
| **Chantier transversal** | Moteur : grille, personnage, collisions, chargement d'une salle | Zoom et cartel, accessibilité, page « Toutes les œuvres », visite guidée | Identité visuelle, sprites, hall d'accueil, pages légales, déploiement |
| **Salle** | Espace | Santé et vivant | Climat et planète |
| **Défi suivi** | Pingouin | Expérience utilisateur | Designs pro, Conforme, GreenSkill |

La 4e salle (*Numérique et société*) est prise par le premier qui finit.

### Planning (heure de Paris)

| Heure | Tout le monde | Jalons |
|---|---|---|
| 18h45-19h30 | Lire la spec, créer l'arborescence, choisir les 5 défis | Squelette publié sur GitHub Pages (une page « Bientôt ») |
| 19h30-21h30 | Fouad : déplacement sur une salle vide. Ali : `<dialog>` de zoom sur des données factices. Ambroise : palette, logo, premiers sprites, format JSON des objets | **21h30 : défis validés.** Une salle de test fonctionne de bout en bout |
| 21h30-1h00 | Chacun remplit sa salle (contenu + sprites), chantiers transversaux | 1h00 : 3 salles jouables en ligne |
| 1h00-4h00 | Visite guidée, page « Toutes les œuvres », pages légales, lecture à voix haute | 4h00 : fonctionnalités gelées |
| 4h00-6h30 | Tests clavier et lecteur d'écran, mesure EcoIndex, corrections, livrables des défis | |
| 6h30-8h00 | Dernière mise en ligne, README, vérification depuis un autre appareil | **Site final en ligne avant 7h30** |

**Règle de survie :** à chaque jalon, ce qui est sur `main` doit fonctionner en ligne. Si une fonctionnalité est en retard au jalon, on la coupe plutôt que de risquer le reste.

## 7. Laissé au builder
- Arborescence exacte des fichiers, nommage, découpage des modules JS.
- Format précis du JSON (en partant des champs listés en 5.2).
- Taille des grilles de salle (suggestion : 16×10 cases).
- Choix exact des réussites exposées, à condition de respecter : sources vérifiables pour les objets `reel`, badge pour les objets `imagine`.
- Exemples de départ pour les objets réels : vaccins à ARN messager, CRISPR, détection des ondes gravitationnelles, télescope James Webb, AlphaFold, boson de Higgs, mission Rosetta, essor du solaire photovoltaïque bon marché.

## 8. Questions ouvertes
- **Cyberg (guide IA)** : si l'équipe le choisit à la place d'un autre défi, ce sera un module séparé et facultatif (le musée fonctionne sans), avec son propre petit service. Il faudra alors revoir la page Confidentialité et le budget GreenSkill. Décision à prendre avant 21h30.
- Nom définitif du musée : à choisir par l'équipe (Ambroise propose 3 noms à 19h30).
