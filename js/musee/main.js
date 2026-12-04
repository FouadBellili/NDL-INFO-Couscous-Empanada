// Point d'entrée de musee.html
import { creerMusee } from './moteur.js';
import { ouvrirZoom, zoomOuvert } from '../ui/zoom.js';
import { annoncer } from '../ui/annonce.js';
import { construireParcours } from '../ui/visite.js';
import { creerCombat } from './combat.js';
import { poserEnigme, enigmeOuverte } from '../ui/enigme.js';

const json = (u) => fetch(u).then((r) => r.json());
const chargerImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = src; });

async function demarrer() {
  const [plan, index] = await Promise.all([json('data/carte.json'), json('rooms/index.json')]);
  const salles = await Promise.all([...index.map((s) => json(`rooms/${s.id}.json`)), json('rooms/secrets.json')]);
  const images = new Map();
  await Promise.all(salles.flatMap((s) => s.objets.map(async (o) => images.set(o.id, await chargerImage(o.image)))));
  await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const titres = { hall: { titre: 'Hall d’accueil', intro: 'Quatre portes, quatre ailes. Chaque aile remonte le temps, de 2006 à 2046.', couleur: '#c9a66b' } };
  for (const [id, z] of Object.entries(plan.zones)) {
    if (id === 'hall') continue;
    if (z.theme === 'secret') { titres[id] = { titre: z.nom, intro: 'Vous avez trouvé une salle secrète !', couleur: '#ffcd75' }; continue; }
    const s = salles.find((x) => x.id === z.theme);
    const per = s.periodes[z.periode - 1].titre;
    titres[id] = { titre: `${s.titre} · ${per}`, intro: z.periode === 1 ? s.intro : z.periode === 3 ? 'Souvenirs du futur : ces réussites n’ont pas encore eu lieu.' : `Les réussites de ${per}.`, couleur: s.couleur };
  }

  const lieu = document.getElementById('lieu');
  const bandeau = document.getElementById('bandeau');
  let minuteur;
  const banniere = (titre, texte) => {
    bandeau.querySelector('strong').textContent = titre;
    bandeau.querySelector('span').textContent = texte;
    bandeau.classList.remove('visible'); void bandeau.offsetWidth; bandeau.classList.add('visible');
    clearTimeout(minuteur); minuteur = setTimeout(() => bandeau.classList.remove('visible'), 3600);
  };
  const barre = document.getElementById('boss');
  const choixMode = document.getElementById('mode');
  const btnAttaque = document.getElementById('btn-attaque');
  const progres = document.getElementById('progres');
  const combat = creerCombat({
    annoncer, banniere,
    hud: ({ actif, boss, salles: ns, portes: np }) => {
      barre.hidden = !boss;
      if (boss) { barre.querySelector('strong').textContent = boss.nom; barre.querySelector('i').style.width = `${(boss.pv / boss.max) * 100}%`; }
      btnAttaque.hidden = !actif;
      progres.textContent = actif ? `Ailes libérées : ${ns}/4 · Portes du temps ouvertes : ${np}/8` : 'Visite libre : tout le musée est ouvert.';
    },
  });
  let secrets = [];
  try { secrets = JSON.parse(localStorage.getItem('musee-secrets-v1')) || []; } catch { /* rien */ }
  let modeSauve = 'normal';
  try { modeSauve = localStorage.getItem('musee-mode') || 'normal'; } catch { /* rien */ }
  choixMode.value = modeSauve;
  const changerModeSansSauver = combat.changerMode;
  combat.changerMode = ((f) => (m) => { f(m); try { localStorage.setItem('musee-mode', m); } catch { /* rien */ } })(combat.changerMode);
  const musee = creerMusee({
    ecran: document.getElementById('ecran'),
    canvas: document.getElementById('jeu'),
    monde: document.getElementById('monde'),
    plan, salles, images,
    bloque: () => zoomOuvert() || enigmeOuverte(),
    secretsOuverts: secrets,
    enigme: (p) => {
      annoncer('Un mur fissuré : une énigme y est gravée.');
      poserEnigme(p.enigme, () => {
        secrets.push(p.id);
        try { localStorage.setItem('musee-secrets-v1', JSON.stringify(secrets)); } catch { /* rien */ }
        musee.revelerSecret(p.id);
        const z = plan.zones[p.vers];
        banniere('Passage secret !', `${z.nom} s’ouvre devant vous.`);
        annoncer(`Bonne réponse ! Le mur s’effondre : ${z.nom} est ouvert.`);
      });
    },
    combat,
    refus: (texte) => { banniere('Pas encore…', texte); annoncer(texte); },
    ouvrirObjet: (o, retour) => ouvrirZoom(o, { retourFocus: retour || musee?.boutons.get(o.id) }),
    surZone: (z) => {
      const s = titres[z];
      lieu.textContent = s.titre;
      document.getElementById('ecran').style.setProperty('--couleur-salle', s.couleur || '#c9a66b');
      banniere(s.titre, s.intro);
      annoncer(`Vous entrez dans : ${s.titre}. ${s.intro}`);
    },
    surProche: (o) => { if (o) annoncer(`Devant vous : ${o.nom}. Appuyez sur Entrée pour regarder.`); },
  });
  musee.miniCarte(document.getElementById('mini'));
  combat.changerMode(modeSauve);
  choixMode.addEventListener('change', () => { combat.changerMode(choixMode.value); annoncer(choixMode.selectedOptions[0].textContent); });
  btnAttaque.addEventListener('click', () => combat.attaque());
  document.getElementById('btn-reset').addEventListener('click', () => { combat.reinitialiser(); try { localStorage.removeItem('musee-secrets-v1'); } catch { /* rien */ } setTimeout(() => location.reload(), 1200); banniere('Nouvelle aventure', 'Les ailes et les portes du temps sont de nouveau verrouillées.'); });

  // Liste des œuvres (alternative textuelle)
  const ul = document.getElementById('liste-objets');
  for (const s of salles.filter((x) => x.id !== 'secrets')) {
    const li = document.createElement('li');
    li.innerHTML = `<strong></strong><ul></ul>`;
    li.querySelector('strong').textContent = s.titre;
    for (const o of s.objets) {
      const per = s.periodes[o.periode - 1].titre;
      const l2 = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${o.nom} (${o.annee})${o.statut === 'imagine' ? ' – souvenir du futur' : ''}`;
      b.title = per;
      b.addEventListener('click', () => {
        if (combat.etatObjet(o) !== 'libre') { const t = combat.raisonVerrou(o) + ' Ou choisissez le mode « Visite libre ».'; banniere('Pas encore…', t); annoncer(t); return; }
        musee.allerA(o.id, { marcher: false, puis: () => ouvrirZoom(o, { retourFocus: b }) });
      });
      l2.append(b); li.querySelector('ul').append(l2);
    }
    ul.append(li);
  }

  // Visite guidée
  const parcours = construireParcours(salles, plan.depart);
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
  const lancerVisite = (n) => {
    if (combat.actif()) { choixMode.value = 'libre'; changerModeSansSauver('libre'); banniere('Visite guidée', 'Les combats sont désactivés pendant la visite guidée. Ils reviendront au prochain chargement de la page.'); }
    etape(n);
  };
  document.getElementById('btn-visite').addEventListener('click', () => lancerVisite(0));

  const params = new URLSearchParams(location.search);
  if (params.get('salle')) musee.teleporter(params.get('salle'));
  if (params.has('visite')) lancerVisite(Number(params.get('visite')) || 0);
  document.getElementById('chargement').hidden = true;
}
demarrer();
