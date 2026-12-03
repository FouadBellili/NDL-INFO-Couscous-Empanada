// Hall d'accueil : portes vers les salles et départ de la visite guidée.
import { chargerVisite, urlEtape } from './ui/visite.js';

async function demarrer() {
  const index = await (await fetch('rooms/index.json')).json();
  const ul = document.getElementById('portes');
  const salles = await Promise.all(index.map((s) => fetch(`rooms/${s.id}.json`).then((r) => r.json())));
  salles.forEach((s) => {
    const li = document.createElement('li');
    li.className = 'porte';
    li.style.setProperty('--c', s.couleur);
    const reels = s.objets.filter((o) => o.statut === 'reel').length;
    li.innerHTML = `<a href="musee.html?salle=${s.id}">
      <h3>${s.titre}</h3>
      <p>${s.intro}</p>
      <p class="legende">${s.objets.length} œuvres en 3 périodes, dont ${s.objets.length - reels} souvenirs du futur</p>
      <div class="apercu pixel" aria-hidden="true">${s.objets.slice(0, 4).map((o) => `<img src="${o.image}" alt="" width="16" height="16">`).join('')}</div>
    </a>`;
    ul.append(li);
  });
  const visite = await chargerVisite();
  document.getElementById('lien-visite').href = urlEtape(visite, 0);
  if (location.hash === '#fin-visite') {
    const fin = document.getElementById('fin-visite');
    fin.hidden = false;
    fin.focus();
  }
}
demarrer();
