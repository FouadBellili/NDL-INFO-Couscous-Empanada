// Visite guidée : un parcours d'objets répartis dans plusieurs salles.
let cache;
export async function chargerVisite() {
  if (!cache) cache = await (await fetch('data/visite.json')).json();
  return cache;
}
export function urlEtape(visite, n) {
  if (n >= visite.length) return 'index.html#fin-visite';
  return `musee.html?visite=${n}`;
}
