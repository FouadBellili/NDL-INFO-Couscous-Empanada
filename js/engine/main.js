// Point d'entrée de salle.html
import { chargerSalle, allerA } from './salle.js';
import { ouvrirZoom } from '../ui/zoom.js';
import { chargerVisite, urlEtape } from '../ui/visite.js';

const params = new URLSearchParams(location.search);
const id = params.get('id') || 'espace';
const etape = params.has('visite') ? Number(params.get('visite')) : null;

async function demarrer() {
  const scene = document.getElementById('scene');
  let salle;
  try {
    salle = await chargerSalle(id, scene);
  } catch {
    document.getElementById('titre-salle').textContent = 'Salle introuvable';
    scene.innerHTML = '<p>Cette salle n’existe pas (encore). <a href="index.html">Retour au hall</a></p>';
    return;
  }
  document.title = `${salle.titre} · Musée des souvenirs du futur`;
  document.getElementById('titre-salle').textContent = `Salle « ${salle.titre} »`;
  document.getElementById('intro-salle').textContent = salle.intro;

  // Liste textuelle des œuvres de la salle (alternative au plan).
  const ul = document.getElementById('liste-objets');
  for (const o of salle.objets) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${o.nom} (${o.annee})${o.statut === 'imagine' ? ' – souvenir du futur' : ''}`;
    b.addEventListener('click', () => { allerA(o.id, false); ouvrirZoom(o, { retourFocus: b }); });
    li.append(b);
    ul.append(li);
  }

  // Salle suivante
  const index = await (await fetch('rooms/index.json')).json();
  const i = index.findIndex((s) => s.id === id);
  const suivante = index[(i + 1) % index.length];
  const lien = document.getElementById('salle-suivante');
  lien.href = `salle.html?id=${suivante.id}`;
  lien.textContent = `Salle suivante : ${suivante.titre} →`;

  if (etape !== null) await visite(salle, etape);
}

async function visite(salle, n) {
  const parcours = await chargerVisite();
  const pas = parcours[n];
  if (!pas) return;
  if (pas.salle !== salle.id) { location.href = urlEtape(parcours, n); return; }
  const o = allerA(pas.objet);
  if (!o) return;
  const dernier = n + 1 >= parcours.length;
  ouvrirZoom(o, {
    retourFocus: document.querySelector(`.objet[aria-label^="${CSS.escape(o.nom)}"]`),
    suivant: {
      libelle: dernier ? 'Terminer la visite ✓' : `Étape suivante (${n + 2}/${parcours.length}) →`,
      action: () => {
        const p = parcours[n + 1];
        if (p && p.salle === salle.id) { history.replaceState(null, '', urlEtape(parcours, n + 1)); visite(salle, n + 1); }
        else location.href = urlEtape(parcours, n + 1);
      },
    },
  });
}

demarrer();
