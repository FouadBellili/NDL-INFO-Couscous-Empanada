// Moteur d'une salle : grille, personnage, collisions, objets.
import { ouvrirZoom, zoomOuvert } from '../ui/zoom.js';
import { annoncer } from '../ui/annonce.js';

const DIRS = {
  ArrowUp: [0, -1, 'haut'], ArrowDown: [0, 1, 'bas'], ArrowLeft: [-1, 0, 'gauche'], ArrowRight: [1, 0, 'droite'],
  z: [0, -1, 'haut'], w: [0, -1, 'haut'], s: [0, 1, 'bas'], q: [-1, 0, 'gauche'], a: [-1, 0, 'gauche'], d: [1, 0, 'droite'],
};
const SPRITE = { bas: 'bas', haut: 'haut', gauche: 'cote', droite: 'cote' };

const etat = { salle: null, x: 0, y: 0, dir: 'bas', objets: new Map(), boutons: new Map(), proche: null };
let grille, perso, bulle, ecoute = false;

const cle = (x, y) => `${x},${y}`;

export async function chargerSalle(id, conteneur) {
  const rep = await fetch(`rooms/${encodeURIComponent(id)}.json`);
  if (!rep.ok) throw new Error(`Salle introuvable : ${id}`);
  const salle = await rep.json();
  etat.salle = salle;
  etat.objets.clear();
  etat.boutons.clear();
  etat.proche = null;
  dessiner(salle, conteneur);
  if (!ecoute) { document.addEventListener('keydown', clavier); ecoute = true; }
  return salle;
}

function dessiner(salle, conteneur) {
  const rows = salle.carte.length;
  const cols = salle.carte[0].length;
  grille = document.createElement('div');
  grille.className = 'grille';
  grille.style.setProperty('--cols', cols);
  grille.style.setProperty('--rows', rows);
  grille.setAttribute('role', 'group');
  grille.setAttribute('aria-label', `Plan de la salle ${salle.titre}`);
  document.documentElement.style.setProperty('--couleur-salle', salle.couleur);

  salle.carte.forEach((ligne, y) => [...ligne].forEach((c, x) => {
    const d = document.createElement('div');
    d.className = 'case ' + (c === '#' ? 'mur' : c === 'P' ? 'porte' : 'sol');
    d.setAttribute('aria-hidden', 'true');
    d.dataset.x = x; d.dataset.y = y;
    if (c === 'S') { etat.x = x; etat.y = y; }
    grille.append(d);
  }));

  for (const o of salle.objets) {
    etat.objets.set(cle(o.x, o.y), o);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'objet pixel' + (o.statut === 'imagine' ? ' imagine' : '');
    b.style.setProperty('--x', o.x);
    b.style.setProperty('--y', o.y);
    b.setAttribute('aria-label', `${o.nom}, ${o.annee}${o.statut === 'imagine' ? ', souvenir du futur' : ''}`);
    b.title = o.nom;
    const img = document.createElement('img');
    img.src = o.image; img.alt = ''; img.width = 16; img.height = 16;
    b.append(img);
    b.addEventListener('click', () => { allerA(o.id, false); ouvrirZoom(o, { retourFocus: b }); });
    etat.boutons.set(o.id, b);
    grille.append(b);
  }

  // Souris ou tactile : toucher une case du sol y emmène le personnage.
  grille.addEventListener('click', (e) => {
    const c = e.target.closest('.case');
    if (!c) return;
    const x = Number(c.dataset.x), y = Number(c.dataset.y);
    if (c.classList.contains('porte')) { location.href = 'index.html'; return; }
    if (!libre(x, y)) return;
    if (x !== etat.x) etat.dir = x > etat.x ? 'droite' : 'gauche';
    else if (y !== etat.y) etat.dir = y > etat.y ? 'bas' : 'haut';
    etat.x = x; etat.y = y;
    maj();
  });

  perso = document.createElement('div');
  perso.className = 'perso pixel';
  perso.setAttribute('aria-hidden', 'true');
  perso.innerHTML = '<img src="assets/perso/bas.png" alt="" width="16" height="16">';
  bulle = document.createElement('div');
  bulle.className = 'bulle';
  bulle.hidden = true;
  bulle.setAttribute('aria-hidden', 'true');
  bulle.textContent = 'Entrée : regarder';
  grille.append(perso, bulle);
  conteneur.replaceChildren(grille);
  maj(false);
}

function libre(x, y) {
  const ligne = etat.salle.carte[y];
  if (!ligne || x < 0 || x >= ligne.length) return false;
  return ligne[x] !== '#' && !etat.objets.has(cle(x, y));
}

function voisin() {
  const [dx, dy] = Object.values(DIRS).find((d) => d[2] === etat.dir);
  const devant = etat.objets.get(cle(etat.x + dx, etat.y + dy));
  if (devant) return devant;
  for (const [ax, ay] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const o = etat.objets.get(cle(etat.x + ax, etat.y + ay));
    if (o) return o;
  }
  return null;
}

function maj(annonce = true) {
  perso.style.setProperty('--px', etat.x);
  perso.style.setProperty('--py', etat.y);
  bulle.style.setProperty('--px', etat.x);
  bulle.style.setProperty('--py', etat.y);
  perso.className = `perso pixel ${etat.dir}`;
  perso.firstChild.src = `assets/perso/${SPRITE[etat.dir]}.png`;
  const o = voisin();
  if (o !== etat.proche) {
    if (etat.proche) etat.boutons.get(etat.proche.id)?.classList.remove('proche');
    etat.proche = o;
    if (o) {
      etat.boutons.get(o.id)?.classList.add('proche');
      if (annonce) annoncer(`Vous êtes devant : ${o.nom}. Appuyez sur Entrée pour regarder.`);
    }
  }
  bulle.hidden = !o;
}

function bouger(dx, dy, dir) {
  etat.dir = dir;
  const nx = etat.x + dx, ny = etat.y + dy;
  const c = etat.salle.carte[ny]?.[nx];
  if (c === 'P') { location.href = 'index.html'; return; }
  if (libre(nx, ny)) { etat.x = nx; etat.y = ny; }
  maj();
}

function clavier(e) {
  if (zoomOuvert() || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  if (t.closest && t.closest('input, select, textarea, summary, details')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (DIRS[k]) {
    e.preventDefault();
    bouger(...DIRS[k]);
    return;
  }
  if ((k === 'Enter' || k === ' ') && etat.proche) {
    if (t.closest && t.closest('button, a')) return; // le bouton ou lien focalisé gère lui-même
    e.preventDefault();
    ouvrirZoom(etat.proche, { retourFocus: etat.boutons.get(etat.proche.id) });
  }
}

// Place le personnage devant un objet (utilisé par le clic et la visite guidée).
export function allerA(objetId, annonce = true) {
  const o = etat.salle.objets.find((x) => x.id === objetId);
  if (!o) return null;
  for (const [dx, dy, dir] of [[0, 1, 'haut'], [-1, 0, 'droite'], [1, 0, 'gauche'], [0, -1, 'bas']]) {
    if (libre(o.x + dx, o.y + dy)) {
      etat.x = o.x + dx; etat.y = o.y + dy; etat.dir = dir;
      break;
    }
  }
  maj(annonce);
  return o;
}
