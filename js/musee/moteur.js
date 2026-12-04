// Moteur du musée : carte continue, caméra, personnage, portes, chemins, éclairage.
import * as A from './art.js';

const { T } = A;
const BLOQUANT = new Set(['#', ' ', 'b', 'c', 'p', 'F']);
const DIRS = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };
const TOUCHES = {
  ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite',
  z: 'haut', w: 'haut', s: 'bas', q: 'gauche', a: 'gauche', d: 'droite',
};
const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function creerMusee({ ecran, canvas, monde, plan, salles, images, ouvrirObjet, surZone, surProche, bloque, combat, refus, enigme, secretsOuverts = [] }) {
  const W = plan.largeur, H = plan.hauteur, carte = plan.carte;
  const ctx = canvas.getContext('2d');
  const objets = new Map();       // "x,y" -> objet
  const parId = new Map();
  for (const s of salles) for (const o of s.objets) { o.salle = s; objets.set(`${o.x},${o.y}`, o); parId.set(o.id, o); }
  const portes = new Map();       // "x,y" -> porte
  for (const p of plan.portes) { p.ouverture = 0; p.ouvert = false; if (p.type === 'secret') { p.verrou = !secretsOuverts.includes(p.id); if (!p.verrou) { p.ouvert = true; p.ouverture = 1; } } p.cases.forEach(([x, y], i) => portes.set(`${x},${y}`, { p, i })); }

  const zoneDe = (x, y) => {
    for (const [id, { rect: [x0, y0, x1, y1] }] of Object.entries(plan.zones)) if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return id;
    return null;
  };
  const zoneTheme = (x, y) => {
    let z = zoneDe(x, y);
    if (z) return plan.zones[z].theme;
    // murs : thème de la salle voisine
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { z = zoneDe(x + dx, y + dy); if (z) return plan.zones[z].theme; }
    return 'hall';
  };
  const car = (x, y) => (carte[y] || '')[x] || ' ';

  // ---------- Couche fixe (sols, murs, bancs) ----------
  const fixe = document.createElement('canvas');
  fixe.width = W * T; fixe.height = H * T;
  const f = fixe.getContext('2d');
  f.fillStyle = '#0b0a14'; f.fillRect(0, 0, fixe.width, fixe.height);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = car(x, y), px = x * T, py = y * T;
    if (c === ' ') { if (A.alea(x, y, 7) < 0.15) { f.fillStyle = '#2a2850'; f.fillRect(px + (A.alea(x, y) * 15 | 0), py + (A.alea(y, x) * 15 | 0), 1, 1); } continue; }
    const z = zoneTheme(x, y);
    if (c === '#') { const dessous = car(x, y + 1); A.mur(f, z, dessous !== '#' && dessous !== ' ' && dessous !== 'D', px, py, x, y); continue; }
    if (c === 'D') continue;
    if (c === 'r' || c === 'F') A.tapis(f, x, y, px, py, carte); else A.sol(f, z, x, y, px, py);
    if (car(x, y - 1) === '#' || car(x, y - 1) === 'D') A.ombreMur(f, px, py);
    if (c === 'b') A.banc(f, z, px, py);
  }

  // ---------- Lumières ----------
  const lumieres = [];
  for (const o of objets.values()) lumieres.push({ x: o.x * T + 8, y: o.y * T + 4, r: 34, coul: (A.THEMES[o.salle.id] || A.THEMES.secret).lumiere, imagine: o.statut === 'imagine' });
  const [fx0, fy0] = plan.fontaine;
  lumieres.push({ x: (fx0 + 1) * T, y: (fy0 + 1) * T, r: 60, coul: 'rgba(140,220,255,' });
  for (const p of plan.portes) { const [x, y] = p.cases[0]; lumieres.push({ x: x * T + (p.sens === 'h' ? 16 : 8), y: y * T + (p.sens === 'h' ? 12 : 16), r: 26, coul: 'rgba(255,205,117,' }); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (car(x, y) === 'c') lumieres.push({ x: x * T + 8, y: y * T - 4, r: 22, coul: 'rgba(255,214,140,' });

  const nuit = document.createElement('canvas');
  nuit.width = fixe.width; nuit.height = fixe.height;
  const n = nuit.getContext('2d');
  for (const { rect: [x0, y0, x1, y1], theme } of Object.values(plan.zones)) { n.fillStyle = A.THEMES[theme].ambiance; n.fillRect((x0 - 1) * T, (y0 - 1) * T, (x1 - x0 + 3) * T, (y1 - y0 + 3) * T); }
  n.globalCompositeOperation = 'destination-out';
  for (const l of lumieres) { const g = n.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }

  const halo = document.createElement('canvas');
  halo.width = fixe.width; halo.height = fixe.height;
  const h = halo.getContext('2d');
  for (const l of lumieres) { const g = h.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 0.8); g.addColorStop(0, l.coul + '0.30)'); g.addColorStop(1, l.coul + '0)'); h.fillStyle = g; h.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }

  // ---------- Salles secrètes cachées tant qu'elles ne sont pas découvertes ----------
  const caches = {};
  for (const p of plan.portes.filter((x) => x.type === 'secret')) {
    const [x0, y0, x1, y1] = plan.zones[p.vers].rect;
    const tuiles = [];
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      let partage = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const z = zoneDe(x + dx, y + dy); if (z && z !== p.vers) partage = true; }
      if (!partage || zoneDe(x, y) === p.vers) tuiles.push([x, y]);
    }
    caches[p.id] = { p, tuiles };
  }

  // ---------- Éléments triés par profondeur ----------
  const sprites = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = car(x, y);
    if (c === 'p') sprites.push({ y, dessin: (cx) => A.deco(cx, zoneTheme(x, y), x, y, x * T, y * T), x });
    if (c === 'c') sprites.push({ y, dessin: (cx) => A.colonne(cx, x * T, y * T), x });
  }
  let i = 0;
  for (const o of objets.values()) {
    const dec = i++;
    sprites.push({ y: o.y, x: o.x, dessin: (cx, t) => { A.socle(cx, o.x * T, o.y * T, o.salle.id); const e = combat.etatObjet(o); if (e === 'libre') A.oeuvre(cx, images.get(o.id), o.x * T, o.y * T, mouvementReduit() ? 0 : t, dec); else if (e !== 'eveil') A.voile(cx, o.x * T, o.y * T, e, t); } });
  }
  sprites.push({ y: fy0 + 1, x: fx0, dessin: (cx, t) => A.fontaine(cx, fx0, fy0, fx0 * T, fy0 * T, mouvementReduit() ? 0 : t) });
  for (const [k, { p, i: idx }] of portes) { const [x, y] = k.split(',').map(Number); sprites.push({ y: y - 0.5, x, dessin: (cx, t) => (p.type === 'secret' ? A.porteSecrete(cx, p.sens, x * T, y * T, p.ouverture, zoneTheme(x, y), p.sens === 'h' && car(x, y + 1) !== '#', t) : A.porte(cx, p.sens, idx, x * T, y * T, p.ouverture, p.salle)) }); }

  // ---------- État du personnage ----------
  const joueur = { x: plan.depart[0], y: plan.depart[1], dx: 0, dy: 0, t: 1, dir: 'haut', chemin: [], puis: null, marche: 0 };
  let zone = null, proche = null, tenues = [], camera = { x: 0, y: 0 }, cible = null, echelle = 3, vue = { l: 20, h: 12 };

  const libreBase = (x, y) => !BLOQUANT.has(car(x, y)) && !objets.has(`${x},${y}`);
  const libre = (x, y) => libreBase(x, y) && !combat.bloque(x, y);
  const porteEn = (x, y) => portes.get(`${x},${y}`)?.p;

  function ouvrirPorte(p) {
    if (p.ouvert) return;
    p.ouvert = true;
    // le déplacement est déclenché par le visiteur : il reste fluide même en mouvement réduit
  }

  function devant() { const [dx, dy] = DIRS[joueur.dir]; return [joueur.x + dx, joueur.y + dy]; }

  function majProche() {
    const [fx, fy] = devant();
    let o = objets.get(`${fx},${fy}`) || null;
    if (!o) for (const [dx, dy] of Object.values(DIRS)) { o = objets.get(`${joueur.x + dx},${joueur.y + dy}`); if (o) break; }
    o = o || null;
    if (o !== proche) { proche = o; surProche(o); }
    const z = zoneDe(joueur.x, joueur.y);
    if (z && z !== zone) { zone = z; surZone(z); combat.entreeZone(z); }
  }

  function essayerPas(dir) {
    joueur.dir = dir;
    const [dx, dy] = DIRS[dir];
    const nx = joueur.x + dx, ny = joueur.y + dy;
    const p = porteEn(nx, ny);
    if (p && p.verrou) { majProche(); return false; }
    if (p && p.ouverture < 1) { ouvrirPorte(p); majProche(); return false; }
    if (!p && !libre(nx, ny)) { majProche(); return false; }
    joueur.dx = -dx; joueur.dy = -dy; joueur.x = nx; joueur.y = ny; joueur.t = 0;
    cible = null;
    return true;
  }

  // ---------- Chemin le plus court (portes fermées = franchissables) ----------
  function chemin(ax, ay, bx, by) {
    const cle = (x, y) => y * W + x;
    const prec = new Map([[cle(ax, ay), null]]);
    const file = [[ax, ay]];
    while (file.length) {
      const [x, y] = file.shift();
      if (x === bx && y === by) break;
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx, ny = y + dy, k = cle(nx, ny);
        if (prec.has(k) || !(libre(nx, ny) || (porteEn(nx, ny) && !porteEn(nx, ny).verrou))) continue;
        prec.set(k, [x, y]); file.push([nx, ny]);
      }
    }
    if (!prec.has(cle(bx, by))) return null;
    const res = [];
    for (let c = [bx, by]; c && !(c[0] === ax && c[1] === ay); c = prec.get(cle(c[0], c[1]))) res.unshift(c);
    return res;
  }

  function caseDevant(o) {
    for (const [dx, dy, dir] of [[0, 1, 'haut'], [-1, 0, 'droite'], [1, 0, 'gauche'], [0, -1, 'bas']]) if (libre(o.x + dx, o.y + dy)) return [o.x + dx, o.y + dy, dir];
    return null;
  }

  // Emmène le personnage devant une œuvre (en marchant ou d'un coup), puis appelle `puis`.
  function allerA(id, { marcher = true, puis = null } = {}) {
    const o = parId.get(id);
    if (!o) return null;
    const c = caseDevant(o);
    if (!c) return o;
    const [x, y, dir] = c;
    const route = marcher ? chemin(joueur.x, joueur.y, x, y) : null;
    if (route && route.length) {
      joueur.chemin = route; joueur.puis = () => { joueur.dir = dir; majProche(); puis && puis(o); };
    } else {
      // ouvre les portes du trajet pour que la carte reste cohérente
      (chemin(joueur.x, joueur.y, x, y) || []).forEach(([cx, cy]) => { const p = porteEn(cx, cy); if (p) { p.ouvert = true; p.ouverture = 1; } });
      joueur.chemin = []; joueur.x = x; joueur.y = y; joueur.t = 1; joueur.dir = dir; cible = null;
      centrer(true); majProche(); puis && puis(o);
    }
    return o;
  }

  function allerEn(x, y, puis) {
    const route = chemin(joueur.x, joueur.y, x, y);
    if (!route) return;
    joueur.chemin = route; joueur.puis = puis || null;
  }

  function verrouillee(p) {
    if (p.type === 'secret') { enigme(p); return; }
    if (!combat.porteVerrouillee(p)) refus(combat.raisonPorte(p));
  }

  function voir(o, retour) {
    if (combat.etatObjet(o) !== 'libre') { refus(combat.raisonVerrou(o)); return; }
    ouvrirObjet(o, retour);
  }

  function interagir() {
    const [fx, fy] = devant();
    const p = porteEn(fx, fy);
    if (p && p.verrou) { verrouillee(p); return true; }
    if (p && !p.ouvert) { ouvrirPorte(p); return true; }
    if (proche) { voir(proche); return true; }
    return false;
  }

  // ---------- Clavier ----------
  function clavierBas(e) {
    if (bloque() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('input, select, textarea, summary')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (TOUCHES[k]) {
      e.preventDefault();
      if (!tenues.includes(TOUCHES[k])) tenues.push(TOUCHES[k]);
      joueur.chemin = []; joueur.puis = null;
      if (joueur.t >= 1 && !e.repeat) essayerPas(TOUCHES[k]);
      if (document.activeElement && document.activeElement.closest('.monde')) canvas.focus({ preventScroll: true });
      return;
    }
    if ((k === 'x' || k === 'k' || (k === ' ' && combat.actif())) && !(e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); combat.attaque(); return; }
    if ((k === 'Enter' || k === ' ') && !(e.target.closest && e.target.closest('button, a'))) {
      if (interagir()) e.preventDefault();
    }
  }
  function clavierHaut(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (TOUCHES[k]) tenues = tenues.filter((d) => d !== TOUCHES[k]);
  }
  document.addEventListener('keydown', clavierBas);
  document.addEventListener('keyup', clavierHaut);
  addEventListener('blur', () => { tenues = []; });

  // ---------- Souris / tactile ----------
  canvas.addEventListener('click', (e) => {
    if (bloque()) return;
    const b = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - b.left) / echelle + camera.x) / T);
    const y = Math.floor(((e.clientY - b.top) / echelle + camera.y) / T);
    const o = objets.get(`${x},${y}`);
    if (o) { allerA(o.id, { puis: (x) => voir(x) }); return; }
    const p = porteEn(x, y);
    if (p) { allerVersPorte(p); return; }
    if (libre(x, y)) allerEn(x, y);
  });

  function allerVersPorte(p) {
    if (p.verrou) {
      // une porte du temps verrouillée : on s'en approche, et le combat se lance
      const [cx, cy] = p.cases[0], [ex, ey] = p.entree;
      allerEn(2 * cx - ex, 2 * cy - ey, () => { joueur.dir = p.sens === 'h' ? (ey < cy ? 'haut' : 'bas') : (ex < cx ? 'gauche' : 'droite'); verrouillee(p); });
      return;
    }
    ouvrirPorte(p);
    const [ex, ey] = p.entree, [cx, cy] = p.cases[0];
    if (zoneDe(joueur.x, joueur.y) === p.vers) allerEn(2 * cx - ex, 2 * cy - ey);
    else allerEn(ex, ey);
  }

  // ---------- Boutons accessibles posés sur la carte ----------
  const boutons = new Map();
  for (const o of objets.values()) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cible';
    b.style.setProperty('--x', o.x); b.style.setProperty('--y', o.y);
    b.setAttribute('aria-label', `${o.nom}, ${o.annee}, salle ${o.salle.titre}${o.statut === 'imagine' ? ', souvenir du futur' : ''}`);
    b.title = o.nom;
    b.addEventListener('click', (e) => {
      if (combat.etatObjet(o) !== 'libre' && e.detail === 0) { refus(combat.raisonVerrou(o)); return; }
      if (e.detail === 0) allerA(o.id, { marcher: false, puis: (x) => voir(x, b) });
      else allerA(o.id, { puis: (x) => voir(x, b) });
    });
    b.addEventListener('focus', () => { cible = [o.x, o.y]; });
    if (o.zone && o.zone.startsWith('secret')) b.hidden = true;
    boutons.set(o.id, b); monde.append(b);
  }
  for (const p of plan.portes) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cible porte-cible';
    const [x, y] = p.cases[0];
    b.style.setProperty('--x', x); b.style.setProperty('--y', y);
    b.style.setProperty('--l', p.sens === 'h' ? 2 : 1); b.style.setProperty('--h', p.sens === 'h' ? 1 : 2);
    const s = salles.find((x) => x.id === p.salle);
    if (p.type === 'secret') b.setAttribute('aria-label', 'Mur fissuré : une énigme y est gravée');
    else if (p.type === 'entree') b.setAttribute('aria-label', `Porte de l’aile ${s.titre} : entrer`);
    else b.setAttribute('aria-label', `Porte du temps de l’aile ${s.titre}, vers ${s.periodes[plan.zones[p.vers].periode - 1].titre}`);
    b.addEventListener('click', () => allerVersPorte(p));
    b.addEventListener('focus', () => { cible = [x, y]; });
    monde.append(b);
  }

  // petite indication « Appuyez sur Entrée » près d'une porte fermée (texte HTML, net à toutes les échelles)
  const indice = document.createElement('div');
  indice.className = 'indice-porte'; indice.hidden = true; indice.setAttribute('aria-hidden', 'true');
  indice.innerHTML = 'Appuyez sur <kbd>Entrée</kbd>';
  monde.append(indice);
  let indiceAffiche = null;

  // ---------- Taille de l'écran ----------
  function redimensionner() {
    const larg = ecran.parentElement.clientWidth - 8;
    echelle = Math.max(2, Math.min(4, Math.round(larg / 330)));
    const hautMax = Math.min(innerHeight * 0.72, 720);
    vue = { l: Math.min(W, Math.floor(larg / (T * echelle))), h: Math.min(H, Math.max(8, Math.floor(hautMax / (T * echelle)))) };
    canvas.width = vue.l * T; canvas.height = vue.h * T;
    canvas.style.width = `${canvas.width * echelle}px`; canvas.style.height = `${canvas.height * echelle}px`;
    monde.style.width = `${W * T * echelle}px`; monde.style.height = `${H * T * echelle}px`;
    ecran.style.setProperty('--echelle', echelle);
    ecran.style.setProperty('--vue-h', `${canvas.height * echelle}px`);
    ecran.style.setProperty('--vue-l', `${canvas.width * echelle}px`);
    ctx.imageSmoothingEnabled = false;
    centrer(true);
  }
  addEventListener('resize', redimensionner);
  // un bouton focalisé ne doit jamais faire défiler l'écran de jeu
  ecran.addEventListener('scroll', () => { ecran.scrollTop = 0; ecran.scrollLeft = 0; });

  function positionJoueur() {
    // mouvement réduit : pas de glissement entre les cases, mais le même rythme de marche
    const e = joueur.t >= 1 ? 0 : 1 - joueur.t;
    return [(joueur.x + joueur.dx * e) * T, (joueur.y + joueur.dy * e) * T];
  }
  function centrer(net) {
    const [px, py] = cible ? [cible[0] * T, cible[1] * T] : positionJoueur();
    const vx = canvas.width, vy = canvas.height;
    const tx = Math.max(0, Math.min(W * T - vx, px + 8 - vx / 2));
    const ty = Math.max(0, Math.min(H * T - vy, py + 8 - vy / 2));
    if (net) { camera.x = tx; camera.y = ty; } else { camera.x += (tx - camera.x) * 0.14; camera.y += (ty - camera.y) * 0.14; }
  }

  // ---------- Boucle ----------
  let avant = performance.now();
  function boucle(t) {
    const dt = Math.min(64, t - avant); avant = t;
    // portes
    for (const p of plan.portes) {
      if (p.ouvert && p.ouverture < 1) p.ouverture = Math.min(1, p.ouverture + dt / 320);
      if (!p.ouvert && p.ouverture > 0) p.ouverture = Math.max(0, p.ouverture - dt / 260);
    }
    combat.maj(dt);
    // déplacement
    const vitesse = joueur.chemin.length > 6 ? 167 : 228;
    if (joueur.t < 1) { joueur.t = Math.min(1, joueur.t + dt / vitesse); joueur.marche += dt; if (joueur.t >= 1) majProche(); }
    if (joueur.t >= 1) {
      if (joueur.chemin.length) {
        const [nx, ny] = joueur.chemin[0];
        const dir = nx > joueur.x ? 'droite' : nx < joueur.x ? 'gauche' : ny > joueur.y ? 'bas' : 'haut';
        const p = porteEn(nx, ny);
        if (p && p.ouverture < 1) { joueur.dir = dir; ouvrirPorte(p); }
        else if (essayerPas(dir)) joueur.chemin.shift();
        else { joueur.chemin = []; joueur.puis = null; }
        if (!joueur.chemin.length && joueur.puis && joueur.t >= 1) { const fn = joueur.puis; joueur.puis = null; fn(); }
      } else if (joueur.puis) { const fn = joueur.puis; joueur.puis = null; fn(); }
      else if (tenues.length) essayerPas(tenues[tenues.length - 1]);
      else joueur.marche = 0;
    }
    centrer(false);
    dessiner(t);
    requestAnimationFrame(boucle);
  }

  function dessiner(t) {
    const [sx, sy] = combat.decalage();
    const cx = Math.round(camera.x) + sx, cy = Math.round(camera.y) + sy;
    const vx = canvas.width, vy = canvas.height;
    ctx.save();
    ctx.clearRect(0, 0, vx, vy);
    ctx.drawImage(fixe, cx, cy, vx, vy, 0, 0, vx, vy);
    ctx.translate(-cx, -cy);
    // scintillement des étoiles du sol de la salle Espace
    if (!mouvementReduit()) {
      for (const { rect: [x0, y0, x1, y1] } of Object.values(plan.zones).filter((z) => z.theme === 'espace')) for (let k = 0; k < 4; k++) {
        const s = Math.floor(t / 300) + k * 17;
        const sx = x0 + Math.floor(A.alea(s, k) * (x1 - x0 + 1)), sy = y0 + Math.floor(A.alea(k, s) * (y1 - y0 + 1));
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(sx * T + 7, sy * T + 7, 2, 2);
      }
    }
    const [jx, jy] = positionJoueur();
    const liste = sprites.filter((s) => s.x * T > cx - 48 && s.x * T < cx + vx + 48 && s.y * T > cy - 48 && s.y * T < cy + vy + 48);
    liste.push(...combat.sprites(t));
    if (!combat.clignote()) liste.push({ y: jy / T + 0.01, dessin: (c) => A.perso(c, joueur.dir, joueur.t < 1 || joueur.chemin.length || tenues.length ? Math.floor(joueur.marche / 170) + 1 : 0, Math.round(jx), Math.round(jy)) });
    liste.sort((a, b) => a.y - b.y);
    for (const s of liste) s.dessin(ctx, t);
    ctx.restore();
    // éclairage
    ctx.drawImage(nuit, cx, cy, vx, vy, 0, 0, vx, vy);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = mouvementReduit() ? 0.9 : 0.8 + Math.sin(t / 700) * 0.2;
    ctx.drawImage(halo, cx, cy, vx, vy, 0, 0, vx, vy);
    ctx.restore();
    for (const { p, tuiles } of Object.values(caches)) {
      if (p.ouverture >= 1) continue;
      ctx.fillStyle = '#0b0a14';
      for (const [x, y] of tuiles) ctx.fillRect(x * T - cx, y * T - cy, T, T);
    }
    combat.dessinerApres(ctx, t, cx, cy);
    // bulle d'aide au-dessus de l'œuvre proche
    const immobile = joueur.t >= 1 && !joueur.chemin.length;
    if (proche && combat.etatObjet(proche) === 'libre' && immobile) bulle(ctx, proche.x * T + 8 - cx, proche.y * T - 12 - cy, t);
    let indiceEn = null;
    if (!(proche && combat.etatObjet(proche) === 'libre') && immobile) {
      // bulle au-dessus d'une porte fermée voisine (devant le joueur en priorité)
      const voisines = [devant(), ...Object.values(DIRS).map(([dx, dy]) => [joueur.x + dx, joueur.y + dy]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => [joueur.x + dx, joueur.y + dy])];
      for (const [x, y] of voisines) {
        const p = porteEn(x, y);
        if (!p || p.ouverture >= 1) continue;
        if (p.type === 'secret' && (x !== devant()[0] || y !== devant()[1])) continue;
        indiceEn = `${x},${y}`;
        break;
      }
    }
    if (indiceEn !== indiceAffiche) {
      indiceAffiche = indiceEn;
      indice.hidden = !indiceEn;
      if (indiceEn) { const [x, y] = indiceEn.split(',').map(Number); indice.style.setProperty('--x', x); indice.style.setProperty('--y', y); }
    }
    monde.style.transform = `translate(${-cx * echelle}px, ${-cy * echelle}px)`;
    dessinerMiniCarte();
  }

  function bulle(c, x, y, t) {
    const texte = 'Entrée';
    c.font = '8px "Press Start 2P", monospace';
    const l = Math.ceil(c.measureText(texte).width) + 8;
    const b = mouvementReduit() ? 0 : Math.round(Math.sin(t / 200));
    const bx = Math.round(x - l / 2), by = Math.round(y - 12 + b);
    c.fillStyle = '#1a1c2c'; c.fillRect(bx - 1, by - 1, l + 2, 13);
    c.fillStyle = '#f4f4f4'; c.fillRect(bx, by, l, 11);
    c.fillStyle = '#1a1c2c'; c.fillRect(Math.round(x) - 1, by + 11, 3, 2);
    c.fillStyle = '#1a1c2c'; c.fillText(texte, bx + 4, by + 9);
  }

  // ---------- Mini-carte ----------
  let mini = null, miniFond = null;
  function miniCarte(cv) {
    mini = cv; mini.width = W * 2; mini.height = H * 2;
    fondMini();
  }
  function fondMini() {
    if (!mini) return;
    miniFond = document.createElement('canvas'); miniFond.width = mini.width; miniFond.height = mini.height;
    const m = miniFond.getContext('2d');
    const cachees = new Set();
    for (const { p, tuiles } of Object.values(caches)) if (p.verrou) for (const [x, y] of tuiles) cachees.add(`${x},${y}`);
    const coul = { secret: '#ffcd75', hall: '#c9a66b', espace: '#3b5dc9', sante: '#2f8a8f', climat: '#38b764', numerique: '#7a3a8a' };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = car(x, y); if (c === ' ' || cachees.has(`${x},${y}`)) continue;
      m.fillStyle = c === '#' ? '#0e0c18' : c === 'D' ? '#ffcd75' : objets.has(`${x},${y}`) ? '#f4f4f4' : coul[zoneTheme(x, y)];
      m.fillRect(x * 2, y * 2, 2, 2);
    }
  }
  function dessinerMiniCarte() {
    if (!mini) return;
    const m = mini.getContext('2d');
    m.drawImage(miniFond, 0, 0);
    m.strokeStyle = 'rgba(255,255,255,0.7)'; m.lineWidth = 1;
    m.strokeRect(camera.x / T * 2 + 0.5, camera.y / T * 2 + 0.5, canvas.width / T * 2, canvas.height / T * 2);
    m.fillStyle = '#ef7d57'; m.fillRect(joueur.x * 2 - 1, joueur.y * 2 - 1, 4, 4);
  }

  combat.brancher({
    plan, salles, images, objets: [...objets.values()], joueur, positionJoueur, libreBase, caseDevant, zone: () => zone,
    placer(x, y) { joueur.chemin = []; joueur.puis = null; tenues = []; joueur.x = x; joueur.y = y; joueur.t = 1; zone = zoneDe(x, y) || zone; centrer(true); majProche(); },
  });
  redimensionner();
  majProche();
  requestAnimationFrame(boucle);

  function revelerSecret(id) {
    const p = plan.portes.find((x) => x.id === id);
    p.verrou = false; p.ouvert = true;
    for (const o of objets.values()) if (o.zone === p.vers) boutons.get(o.id).hidden = false;
    fondMini();
  }

  return {
    allerA, miniCarte, parId, boutons, revelerSecret,
    teleporter(salleId) {
      const p = plan.portes.find((x) => x.salle === salleId && x.type === 'entree');
      if (!p) return;
      p.ouvert = true; p.ouverture = 1;
      joueur.x = p.entree[0]; joueur.y = p.entree[1]; joueur.t = 1;
      joueur.dir = p.sens === 'h' ? (p.entree[1] < p.cases[0][1] ? 'haut' : 'bas') : (p.entree[0] < p.cases[0][0] ? 'gauche' : 'droite');
      centrer(true); majProche();
    },
    zone: () => zone,
  };
}
