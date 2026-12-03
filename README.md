# Musée des souvenirs du futur

Projet de l'équipe **Couscous-Empanada** (Fouad, Ali, Ambroise) pour la **Nuit de l'Info 2026**.

Un musée en pixel art, vu du dessus, des réussites de l'Humanité entre 2006 et 2046. Sur une seule grande carte, on promène un personnage animé depuis le hall (tapis rouge, fontaine, colonnes), on ouvre les portes des quatre salles (Espace, Santé et vivant, Climat et planète, Numérique et société), chacune avec son ambiance et son éclairage, et on ouvre chaque œuvre en grand avec son cartel. Les réussites après 2026 sont des « souvenirs du futur », imaginés et signalés comme tels.

**En ligne :** https://fouadbellili.github.io/NDL-INFO-Couscous-Empanada/

## Utilisation
- Flèches ou Z Q S D : marcher. Entrée : ouvrir une porte, regarder l'œuvre devant soi. Échap : fermer.
- Souris ou doigt : toucher le sol pour marcher (le personnage trouve son chemin), toucher une porte ou une œuvre.
- Tab : aller directement d'œuvre en œuvre et de porte en porte (boutons accessibles posés sur la carte).
- Visite guidée depuis le hall, liste complète sur « Toutes les œuvres ».

## Aventure
En mode Aventure, chaque salle est verrouillée par un boss (L’Astéroïde Titan, Le Super-Virus, Le Smog Géant, Le Grand Bug) qui couvre le sol de cases rouges avec des zones sûres, puis s’étourdit : c’est le moment de frapper (Espace ou X, bouton ⚔ sur mobile). Chaque œuvre est ensuite protégée par un petit gardien lié à la salle. Modes : Aventure, Aventure facile, Visite libre sans combat. La progression reste dans le navigateur (`localStorage`).

## Lancer en local
Aucune installation ni compilation : HTML, CSS et JavaScript natifs.
```sh
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
```
Pour régénérer les sprites des œuvres : `python3 tools/sprites.py` (nécessite Pillow). Le plan du musée : `python3 tools/carte.py`. Les tuiles, le décor, les portes et le personnage sont dessinés en code dans `js/musee/art.js` (aucune image à télécharger).

## Ajouter une œuvre
Ajouter un objet dans `rooms/<salle>.json`, sa position dans `tools/carte.py` et son sprite dans `tools/sprites.py`.

## Défis
- **Accessibilité / expérience utilisateur** : tout au clavier, vrais boutons, annonces `aria-live`, lecture à voix haute, page liste sans jeu, `prefers-reduced-motion`. Voir `accessibilite.html`.
- **RGPD** : aucun cookie, aucune donnée, aucune ressource tierce. Voir `confidentialite.html` et `mentions-legales.html`.
- **Éco-conception** : zéro dépendance, zéro build, sprites de 16×16 pixels agrandis en CSS, une seule police (30 Ko).
- **Identité visuelle** : palette Sweetie 16, police Press Start 2P, logo pixel art, une couleur par salle.
- **HTML/CSS/JS et game design** : moteur maison en JS natif (canvas, caméra, recherche de chemin, éclairage, portes animées), sans bibliothèque.

## Licences
Code : MIT (`LICENSE`). Textes et sprites : CC BY-SA 4.0. Ressources externes : voir `CREDITS.md`.

## Documents
- Spec : `docs/superpowers/specs/2026-12-03-musee-des-reussites-design.md`
- Répartition des tâches : `TACHES.md`
