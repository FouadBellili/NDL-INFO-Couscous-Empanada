// Fenêtre de zoom : image agrandie et cartel d'un objet du musée.
import { lire, arreter, voixDisponible } from './voix.js';

let dialog;
let retourFocus = null;
let options = {};

function el(tag, attrs = {}, ...enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else n.setAttribute(k, v);
  }
  n.append(...enfants.filter(Boolean));
  return n;
}

function creer() {
  dialog = el('dialog', { class: 'zoom', 'aria-labelledby': 'zoom-titre' });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // une autre fiche a déjà été rouverte
    arreter();
    const apres = options.apresFermeture;
    options = {};
    if (retourFocus && document.contains(retourFocus)) retourFocus.focus();
    if (apres) apres();
  });
  document.body.append(dialog);
}

function texteALire(o) {
  const quand = o.statut === 'imagine' ? `Souvenir du futur, en ${o.annee}.` : `En ${o.annee}.`;
  return `${o.nom}. ${quand} ${o.auteurs}. ${o.resume} Pourquoi c'est une réussite : ${o.pourquoi}`;
}

export function ouvrirZoom(objet, opts = {}) {
  if (!dialog) creer();
  if (dialog.open) dialog.close();
  options = opts;
  retourFocus = opts.retourFocus || document.activeElement;
  const imagine = objet.statut === 'imagine';

  const fermer = el('button', { class: 'zoom-fermer', type: 'button', 'aria-label': 'Fermer' }, '✕');
  fermer.addEventListener('click', () => dialog.close());

  const img = el('img', { class: 'pixel', src: objet.image, alt: objet.alt, width: '256', height: '256' });
  const cartel = el('div', { class: 'zoom-cartel' },
    imagine ? el('p', {}, el('span', { class: 'badge-imagine', text: 'Souvenir du futur' })) : null,
    el('h2', { id: 'zoom-titre', text: objet.nom }),
    el('p', { class: 'meta', text: `${objet.annee} · ${objet.auteurs}` }),
    el('p', { class: 'resume', text: objet.resume }),
    el('h3', { text: 'Pourquoi c’est une réussite' }),
    el('p', { text: objet.pourquoi }),
    imagine
      ? el('p', { class: 'avertissement', text: 'Cette réussite n’a pas encore eu lieu : elle est imaginée par l’équipe, comme un souvenir rapporté de 2046.' })
      : objet.source ? el('p', {}, el('a', { href: objet.source, target: '_blank', rel: 'noopener', text: 'Source (nouvel onglet)' })) : null,
  );

  const actions = el('div', { class: 'zoom-actions' });
  if (voixDisponible) {
    const b = el('button', { class: 'bouton secondaire', type: 'button', text: '🔊 Lire à voix haute' });
    b.addEventListener('click', () => lire(texteALire(objet)));
    actions.append(b);
  }
  if (opts.suivant) {
    const s = el('button', { class: 'bouton', type: 'button', text: opts.suivant.libelle });
    s.addEventListener('click', () => { options.apresFermeture = null; dialog.close(); opts.suivant.action(); });
    actions.append(s);
  }
  const f = el('button', { class: 'bouton secondaire', type: 'button', text: 'Fermer' });
  f.addEventListener('click', () => dialog.close());
  actions.append(f);

  dialog.replaceChildren(
    fermer,
    el('div', { class: 'zoom-contenu' }, el('div', { class: 'zoom-image' }, img), cartel),
    actions,
  );
  dialog.showModal();
  (opts.suivant ? actions.querySelector('.bouton:not(.secondaire)') : fermer).focus();
}

export function zoomOuvert() {
  return Boolean(dialog && dialog.open);
}
