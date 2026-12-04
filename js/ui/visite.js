// Visite guidée : parcourt toutes les œuvres publiques du musée,
// aile par aile, de la période la plus ancienne à la plus récente.
// Dans chaque salle, on va toujours à l'œuvre la plus proche (trajet court).
// Les cabinets secrets restent à découvrir : la visite ne les dévoile pas.
export function construireParcours(salles, depart) {
  const parcours = [];
  let [px, py] = depart;
  for (const s of salles) {
    if (s.id === 'secrets') continue;
    const periodes = [...new Set(s.objets.map((o) => o.periode))].sort((a, b) => a - b);
    for (const per of periodes) {
      const reste = s.objets.filter((o) => o.periode === per);
      while (reste.length) {
        let i = 0, best = Infinity;
        reste.forEach((o, k) => { const d = Math.abs(o.x - px) + Math.abs(o.y - py); if (d < best) { best = d; i = k; } });
        const [o] = reste.splice(i, 1);
        parcours.push({ salle: s.id, objet: o.id });
        px = o.x; py = o.y;
      }
    }
  }
  return parcours;
}
