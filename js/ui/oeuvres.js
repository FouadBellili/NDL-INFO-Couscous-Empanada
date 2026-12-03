// Page « Toutes les œuvres » : la collection complète en liste accessible.
import { ouvrirZoom } from './zoom.js';
import { annoncer } from './annonce.js';

const toutes = [];
const ul = document.getElementById('oeuvres');
const fSalle = document.getElementById('f-salle');
const fStatut = document.getElementById('f-statut');
const fTri = document.getElementById('f-tri');
const compte = document.getElementById('compte');

async function demarrer() {
  const index = await (await fetch('rooms/index.json')).json();
  const salles = await Promise.all(index.map((s) => fetch(`rooms/${s.id}.json`).then((r) => r.json())));
  for (const s of salles) {
    const opt = document.createElement('option');
    opt.value = s.id; opt.textContent = s.titre;
    fSalle.append(opt);
    for (const o of s.objets) toutes.push({ ...o, salle: s });
  }
  for (const f of [fSalle, fStatut, fTri]) f.addEventListener('change', () => afficher(true));
  afficher(false);
}

function afficher(annonce) {
  const liste = toutes
    .filter((o) => !fSalle.value || o.salle.id === fSalle.value)
    .filter((o) => !fStatut.value || o.statut === fStatut.value)
    .sort((a, b) => (fTri.value === 'desc' ? b.annee - a.annee : a.annee - b.annee));
  ul.replaceChildren(...liste.map((o) => {
    const li = document.createElement('li');
    li.className = 'oeuvre';
    li.style.setProperty('--c', o.salle.couleur);
    const img = document.createElement('img');
    img.src = o.image; img.alt = ''; img.className = 'pixel'; img.width = 16; img.height = 16;
    const div = document.createElement('div');
    const h = document.createElement('h2');
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = o.nom;
    b.addEventListener('click', () => ouvrirZoom(o, { retourFocus: b }));
    h.append(b);
    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = `${o.annee} · ${o.salle.titre}${o.statut === 'imagine' ? ' · souvenir du futur' : ''}`;
    const p = document.createElement('p');
    p.textContent = o.resume;
    div.append(h, meta, p);
    li.append(img, div);
    return li;
  }));
  compte.textContent = `${liste.length} œuvre${liste.length > 1 ? 's' : ''} affichée${liste.length > 1 ? 's' : ''}.`;
  if (annonce) annoncer(compte.textContent);
}
demarrer();
