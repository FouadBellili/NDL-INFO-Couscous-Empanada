# Tâches : Fouad, Ali, Ambroise

> **Statut (3 déc., 19h30) :** toutes les tâches ci-dessous ont été réalisées d’un coup sur la branche `claude/project-thread-4bz5da` (PR #1). Il reste à relire, tester et améliorer. Gardez la répartition des fichiers pour vos retouches.

Spec complète : [docs/superpowers/specs/2026-12-03-musee-des-reussites-design.md](docs/superpowers/specs/2026-12-03-musee-des-reussites-design.md)

**Règle d'or : chacun ne modifie que les fichiers qui lui appartiennent (tableau ci-dessous).** Si tu as besoin d'un changement dans un fichier d'un autre, demande-lui. Les seuls points de contact sont les **contrats** ci-dessous, fixés dès maintenant pour que personne n'attende personne.

## Qui possède quoi

| Fouad (moteur + Espace) | Ali (zoom, accessibilité, visite + Santé) | Ambroise (identité, hall, légal, déploiement + Climat) |
|---|---|---|
| `salle.html` | `oeuvres.html` | `index.html` (hall d'accueil) |
| `js/engine/` (tout le dossier) | `js/ui/` (tout le dossier) | `css/base.css` (palette, polices, variables) |
| `css/salle.css` | `css/zoom.css`, `css/oeuvres.css` | `css/hall.css`, `css/pages.css` |
| `rooms/index.json` (liste des salles) | `js/ui/visite.js` (parcours guidé, calculé) | `mentions-legales.html`, `confidentialite.html`, `credits.html` |
| `rooms/espace.json` + `assets/espace/` | `rooms/sante.json` + `assets/sante/` | `rooms/climat.json` + `assets/climat/` |
| `assets/perso/` (sprites du personnage) | | `assets/brand/`, `assets/fonts/`, `assets/tiles/` (sols, murs) |
| | | `README.md`, `LICENSE`, `CREDITS.md`, réglages GitHub Pages |

4e salle *Numérique et société* (`rooms/numerique.json` + `assets/numerique/`) : au premier qui a fini, annoncé dans le groupe avant de commencer.

## Contrats partagés (ne pas changer sans prévenir les deux autres)

### Format d'une salle : `rooms/<id>.json`
```json
{
  "id": "espace",
  "titre": "Espace",
  "couleur": "#3b4cca",
  "carte": [
    "################",
    "#..............#",
    "#..............#",
    "#......S.......#",
    "#..............#",
    "#######PP#######"
  ],
  "objets": [
    {
      "id": "jwst",
      "x": 3, "y": 1,
      "nom": "Télescope spatial James Webb",
      "annee": 2021,
      "auteurs": "NASA, ESA, ASC",
      "resume": "Un télescope qui voit les premières galaxies.",
      "pourquoi": "Texte de 2 à 4 phrases.",
      "source": "https://...",
      "image": "assets/espace/jwst.png",
      "alt": "Le télescope James Webb et son miroir doré",
      "statut": "reel"
    }
  ]
}
```
- `carte` : `#` mur, `.` sol, `S` départ du personnage, `P` porte vers le hall. Taille conseillée 16×10.
- `x`, `y` : case de l'objet (0,0 en haut à gauche). Un objet bloque le passage comme un mur.
- `statut` : `"reel"` (2006-2026, source vérifiable obligatoire) ou `"imagine"` (2026-2046, badge « souvenir du futur »).
- Images : PNG 32×32, licence notée dans `CREDITS.md`.

### `rooms/index.json`
```json
[ { "id": "espace", "titre": "Espace" }, { "id": "sante", "titre": "Santé et vivant" }, { "id": "climat", "titre": "Climat et planète" } ]
```

### Parcours de la visite
Calculé par `construireParcours(salles, depart)` dans `js/ui/visite.js` : toutes les œuvres publiques, aile par aile, période par période.

### Interfaces JS (modules ES)
- **Ali fournit** `js/ui/zoom.js` : `export function ouvrirZoom(objet)` ouvre le `<dialog>` avec image et cartel ; rend le focus à l'élément actif à la fermeture.
- **Ali fournit** `js/ui/annonce.js` : `export function annoncer(texte)` écrit dans la zone `aria-live`.
- **Fouad fournit** `js/engine/salle.js` : `export async function chargerSalle(id)` et `export function allerA(objetId)` (place le personnage devant l'objet).
- **Ambroise fournit** dans `css/base.css` les variables `--couleur-fond`, `--couleur-texte`, `--couleur-accent`, `--police-titre`, `--police-texte`.
- URL d'une salle : `salle.html?id=espace`. Visite guidée : `salle.html?id=climat&visite=0`.

En attendant le vrai module d'un autre, chacun peut écrire un faux minuscule **dans son propre dossier** (par exemple Fouad appelle `console.log` au lieu de `ouvrirZoom` jusqu'à ce qu'Ali pousse).

## Tâches

### Fouad
- [ ] `salle.html` : charge `css/base.css`, `css/salle.css`, `js/engine/main.js`.
- [ ] Lire `rooms/<id>.json` et dessiner la grille en HTML (sol, murs, portes) ; chaque objet = `<button>` avec `aria-label` = nom.
- [ ] Personnage : déplacement case par case (flèches + ZQSD), collisions murs et objets, sprite orienté.
- [ ] Devant un objet : bulle « Entrée pour regarder » + `annoncer("Vous êtes devant : …")`. Entrée/Espace → `ouvrirZoom(objet)`.
- [ ] Clic ou Tab + Entrée sur un objet → `ouvrirZoom(objet)` directement.
- [ ] Porte `P` → retour à `index.html`.
- [ ] `allerA(objetId)` pour la visite guidée.
- [ ] `prefers-reduced-motion` : pas d'animation de marche.
- [ ] Salle **Espace** : carte + 5 objets minimum (contenu + sprites).
- **Jalon 21h30** : on se déplace dans une salle de test et on ouvre un objet.

### Ali
- [ ] `js/ui/zoom.js` : `<dialog>` avec image agrandie (`image-rendering: pixelated`), nom, année, auteurs, résumé, « pourquoi », lien source, badge si `imagine`. Fermeture Échap, bouton, clic dehors. Focus rendu.
- [ ] `js/ui/annonce.js` : zone `aria-live="polite"`.
- [ ] Bouton « Lire à voix haute » dans le cartel (`speechSynthesis`, voix française).
- [ ] `oeuvres.html` : toutes les œuvres de toutes les salles (via `rooms/index.json`) en liste HTML, filtres par salle et tri par année ; chaque œuvre ouvre le même zoom.
- [ ] Visite guidée : parcours calculé sur toutes les œuvres (`js/ui/visite.js`) + bouton « Suivant » qui enchaîne salle → objet → zoom (utilise `allerA`).
- [ ] Passe accessibilité finale : clavier seul, lecteur d'écran (NVDA ou VoiceOver), contrastes, `lang="fr"`. Livrable du défi expérience utilisateur.
- [ ] Salle **Santé et vivant** : carte + 5 objets minimum.
- **Jalon 21h30** : le zoom s'ouvre et se ferme correctement avec des données factices.

### Ambroise
- [ ] Squelette publié sur **GitHub Pages** dès 19h30 (réglages du dépôt : Pages → branche `main`, dossier racine).
- [ ] `css/base.css` : palette 6-8 couleurs, polices pixel (titres) et lisible (textes) **hébergées en local**, variables partagées.
- [ ] Logo pixel art + nom du musée (3 propositions à 19h30, choix en équipe).
- [ ] Tuiles communes (sol, mur, porte) dans `assets/tiles/`.
- [ ] `index.html` : hall d'accueil avec plan, portes vers les salles (`rooms/index.json`), bouton « Visite guidée », lien « Toutes les œuvres », pied de page (légal, crédits, confidentialité).
- [ ] `mentions-legales.html`, `confidentialite.html` (aucun cookie, aucune donnée, `localStorage` éventuel expliqué), `credits.html` + `CREDITS.md`.
- [ ] `LICENSE` (MIT pour le code) + mention CC BY-SA 4.0 pour les contenus dans le README.
- [ ] Mesure EcoIndex/Lighthouse, budget < 300 Ko pour l'accueil, compression des PNG. Livrables des défis designs pro, Conforme et GreenSkill.
- [ ] Salle **Climat et planète** : carte + 5 objets minimum.
- **Jalon 21h30** : site en ligne avec la charte appliquée au hall.

## Jalons communs (heure de Paris)
- **21h30** : 5 défis validés, une salle de test fonctionne de bout en bout.
- **1h00** : 3 salles jouables en ligne.
- **4h00** : on gèle les fonctionnalités.
- **7h30** : version finale en ligne.
