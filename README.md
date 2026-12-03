# Musée des souvenirs du futur

Projet de l'équipe **Couscous-Empanada** (Fouad, Ali, Ambroise) pour la **Nuit de l'Info 2026**.

Un musée en pixel art, vu du dessus, des réussites de l'Humanité entre 2006 et 2046. On promène un personnage dans quatre salles (Espace, Santé et vivant, Climat et planète, Numérique et société), on s'approche d'une œuvre et on l'ouvre en grand avec son cartel. Les réussites après 2026 sont des « souvenirs du futur », imaginés et signalés comme tels.

**En ligne :** https://fouadbellili.github.io/NDL-INFO-Couscous-Empanada/

## Utilisation
- Flèches ou Z Q S D : marcher. Entrée : regarder l'œuvre devant soi. Échap : fermer.
- Clic ou Tab : ouvrir directement une œuvre.
- Visite guidée depuis le hall, liste complète sur « Toutes les œuvres ».

## Lancer en local
Aucune installation ni compilation : HTML, CSS et JavaScript natifs.
```sh
python3 -m http.server 8000   # puis ouvrir http://localhost:8000
```
Pour régénérer les sprites : `python3 tools/sprites.py` (nécessite Pillow).

## Ajouter une œuvre
Ajouter un objet dans `rooms/<salle>.json` (format décrit dans `TACHES.md`) et son sprite dans `tools/sprites.py`.

## Défis
- **Accessibilité / expérience utilisateur** : tout au clavier, vrais boutons, annonces `aria-live`, lecture à voix haute, page liste sans jeu, `prefers-reduced-motion`. Voir `accessibilite.html`.
- **RGPD** : aucun cookie, aucune donnée, aucune ressource tierce. Voir `confidentialite.html` et `mentions-legales.html`.
- **Éco-conception** : zéro dépendance, zéro build, sprites de 16×16 pixels agrandis en CSS, une seule police (30 Ko).
- **Identité visuelle** : palette Sweetie 16, police Press Start 2P, logo pixel art, une couleur par salle.
- **HTML/CSS/JS et game design** : moteur de déplacement en JS natif, grille en CSS Grid.

## Licences
Code : MIT (`LICENSE`). Textes et sprites : CC BY-SA 4.0. Ressources externes : voir `CREDITS.md`.

## Documents
- Spec : `docs/superpowers/specs/2026-12-03-musee-des-reussites-design.md`
- Répartition des tâches : `TACHES.md`
