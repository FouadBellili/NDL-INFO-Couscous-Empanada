// Fenêtre d'énigme : une question à choix, accessible au clavier et au lecteur d'écran.
let dialog;
export function poserEnigme({ question, choix, bonne, indice }, reussite) {
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'zoom enigme';
    dialog.setAttribute('aria-labelledby', 'enigme-titre');
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }
  const retour = document.activeElement;
  dialog.innerHTML = `
    <button class="zoom-fermer" type="button" aria-label="Fermer">✕</button>
    <div class="enigme-contenu">
      <h2 id="enigme-titre">Un mur fissuré…</h2>
      <p class="question"></p>
      <div class="choix" role="group" aria-label="Réponses possibles"></div>
      <p class="retour" aria-live="assertive"></p>
    </div>`;
  dialog.querySelector('.question').textContent = question;
  dialog.querySelector('.zoom-fermer').addEventListener('click', () => dialog.close());
  const zone = dialog.querySelector('.choix');
  const msg = dialog.querySelector('.retour');
  choix.forEach((texte, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bouton secondaire'; b.textContent = texte;
    b.addEventListener('click', () => {
      if (i === bonne) {
        msg.textContent = 'Le mur tremble et s’effondre !';
        setTimeout(() => { dialog.close(); reussite(); }, 700);
      } else {
        b.disabled = true;
        msg.textContent = `Ce n’est pas ça… ${indice}`;
        dialog.classList.remove('secoue'); void dialog.offsetWidth; dialog.classList.add('secoue');
      }
    });
    zone.append(b);
  });
  dialog.addEventListener('close', () => { if (retour && document.contains(retour)) retour.focus(); }, { once: true });
  dialog.showModal();
  zone.querySelector('button').focus();
}
export const enigmeOuverte = () => Boolean(dialog && dialog.open);
