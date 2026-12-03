// Point d'entrée de musee.html
import { creerMusee } from './moteur.js';
import { ouvrirZoom, zoomOuvert } from '../ui/zoom.js';
import { annoncer } from '../ui/annonce.js';
import { chargerVisite } from '../ui/visite.js';

const json = (u) => fetch(u).then((r) => r.json());
const chargerImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = src; });

async function demarrer() {
  const [plan, index] = await Promise.all([json('data/carte.json'), json('rooms/index.json')]);
  const salles = await Promise.all(index.map((s) => json(`rooms/${s.id}.json`)));
  const images = new Map();
  await Promise.all(salles.flatMap((s) => s.objets.map(async (o) => images.set(o.id, await chargerImage(o.image)))));
  await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const titres = Object.fromEntries(salles.map((s) => [s.id, s]));
  titres.hall = { titre: 'Hall d’accueil', intro: 'Quatre portes, quatre salles. Approchez-vous d’une porte pour l’ouvrir.' };

  const lieu = document.getElementById('lieu');
  const bandeau = document.getElementById('bandeau');
  let minuteur;
  const musee = creerMusee({
    ecran: document.getElementById('ecran'),
    canvas: document.getElementById('jeu'),
    monde: document.getElementById('monde'),
    plan, salles, images,
    bloque: zoomOuvert,
    ouvrirObjet: (o, retour) => ouvrirZoom(o, { retourFocus: retour || musee?.boutons.get(o.id) }),
    surZone: (z) => {
      const s = titres[z];
      lieu.textContent = s.titre;
      document.getElementById('ecran').style.setProperty('--couleur-salle', s.couleur || '#c9a66b');
      bandeau.querySelector('strong').textContent = s.titre;
      bandeau.querySelector('span').textContent = s.intro;
      bandeau.classList.remove('visible'); void bandeau.offsetWidth; bandeau.classList.add('visible');
      clearTimeout(minuteur); minuteur = setTimeout(() => bandeau.classList.remove('visible'), 3200);
      annoncer(`Vous entrez dans : ${s.titre}. ${s.intro}`);
    },
    surProche: (o) => { if (o) annoncer(`Devant vous : ${o.nom}. Appuyez sur Entrée pour regarder.`); },
  });
  musee.miniCarte(document.getElementById('mini'));

  // Liste des œuvres (alternative textuelle)
  const ul = document.getElementById('liste-objets');
  for (const s of salles) {
    const li = document.createElement('li');
    li.innerHTML = `<strong></strong><ul></ul>`;
    li.querySelector('strong').textContent = s.titre;
    for (const o of s.objets) {
      const l2 = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${o.nom} (${o.annee})${o.statut === 'imagine' ? ' – souvenir du futur' : ''}`;
      b.addEventListener('click', () => musee.allerA(o.id, { marcher: false, puis: () => ouvrirZoom(o, { retourFocus: b }) }));
      l2.append(b); li.querySelector('ul').append(l2);
    }
    ul.append(li);
  }

  // Visite guidée
  const parcours = await chargerVisite();
  const etape = (n) => {
    const pas = parcours[n];
    if (!pas) { annoncer('Fin de la visite guidée. Merci !'); location.href = 'index.html#fin-visite'; return; }
    musee.allerA(pas.objet, {
      puis: (o) => ouvrirZoom(o, {
        retourFocus: musee.boutons.get(o.id),
        suivant: { libelle: n + 1 >= parcours.length ? 'Terminer la visite ✓' : `Étape suivante (${n + 2}/${parcours.length}) →`, action: () => etape(n + 1) },
      }),
    });
  };
  document.getElementById('btn-visite').addEventListener('click', () => etape(0));

  const params = new URLSearchParams(location.search);
  if (params.get('salle')) musee.teleporter(params.get('salle'));
  if (params.has('visite')) etape(Number(params.get('visite')) || 0);
  document.getElementById('chargement').hidden = true;
}
demarrer();
