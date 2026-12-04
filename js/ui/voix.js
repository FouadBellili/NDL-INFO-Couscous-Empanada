// Lecture à voix haute avec la synthèse vocale du navigateur (aucun serveur).
export const voixDisponible = 'speechSynthesis' in window;

export function lire(texte) {
  if (!voixDisponible) return;
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = 'fr-FR';
  const fr = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('fr'));
  if (fr) phrase.voice = fr;
  speechSynthesis.speak(phrase);
}

export function arreter() {
  if (voixDisponible) speechSynthesis.cancel();
}
