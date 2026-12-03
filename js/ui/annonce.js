// Zone aria-live : annonce les changements aux lecteurs d'écran.
let zone;
export function annoncer(texte) {
  if (!zone) {
    zone = document.getElementById('annonce');
    if (!zone) {
      zone = document.createElement('div');
      zone.id = 'annonce';
      zone.className = 'sr-only';
      zone.setAttribute('aria-live', 'polite');
      document.body.append(zone);
    }
  }
  zone.textContent = '';
  // Petit délai pour que le même texte soit annoncé deux fois de suite.
  setTimeout(() => { zone.textContent = texte; }, 30);
}
