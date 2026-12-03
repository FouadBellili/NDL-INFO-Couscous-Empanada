// Combats : un boss libère chaque aile ; aux portes du temps, les œuvres de la salle se réveillent.
import { T } from './art.js';

export const MODES = {
  normal: { coeurs: 5, alerte: 1700, etourdi: 2600, bossPV: 8, gardienPV: 3, vitesse: 1.6 },
  facile: { coeurs: 8, alerte: 2500, etourdi: 3600, bossPV: 5, gardienPV: 2, vitesse: 1.1 },
  libre: null,
};
const BOSS = {
  espace: 'L’Astéroïde Titan',
  sante: 'Le Super-Virus',
  climat: 'Le Smog Géant',
  numerique: 'Le Grand Bug',
};
const CLE = 'musee-progres-v2'; // v2 : ailes en 3 périodes (l'ancienne progression est ignorée)
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

export function creerCombat({ annoncer, banniere, hud }) {
  let api = null;
  let mode = 'normal';
  let reglages = MODES.normal;
  let progres = { salles: [], portes: [] };
  try { progres = JSON.parse(localStorage.getItem(CLE)) || progres; } catch { /* stockage indisponible */ }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(progres)); } catch { /* rien */ } };

  const st = { coeurs: 5, invul: 0, attaque: 0, recharge: 0, eveil: null, boss: null, particules: [], secousse: 0, ko: 0 };
  const tampon = document.createElement('canvas'); tampon.width = 48; tampon.height = 48;
  const tc = tampon.getContext('2d');

  const actif = () => reglages !== null;
  const salleLibre = (id) => !actif() || progres.salles.includes(id);

  function brancher(a) {
    api = a;
    progres.portes = progres.portes || [];
    st.coeurs = reglages ? reglages.coeurs : 0;
    verrouillerPortes();
    majHud();
  }

  function changerMode(m) {
    mode = m; reglages = MODES[m];
    st.boss = null; st.eveil = null; st.ko = 0;
    verrouillerPortes();
    if (reglages) {
      st.coeurs = reglages.coeurs;
      const z = api.zone();
      if (z && z !== 'hall') entreeZone(z);
    }
    majHud();
  }

  function reinitialiser() {
    progres = { salles: [], portes: [] }; sauver();
    changerMode(mode);
  }

  function etatObjet(o) {
    if (!actif()) return 'libre';
    if (st.eveil && st.eveil.ennemis.some((m) => m.o === o && m.retour < 1)) return 'eveil';
    if (!progres.salles.includes(o.salle.id)) return 'scelle';
    return 'libre';
  }

  // ---------- Boss ----------
  function entreeZone(zid) {
    const zi = api.plan.zones[zid];
    if (!actif() || !zi || zi.periode !== 1 || salleLibre(zi.theme) || st.boss) return;
    const z = zi.theme;
    const [x0, y0, x1, y1] = zi.rect;
    const bx = Math.floor((x0 + x1) / 2), by = Math.floor((y0 + y1) / 2);
    const porte = api.plan.portes.find((p) => p.salle === z && p.type === 'boss');
    porte.ouvert = false; porte.verrou = true;
    st.boss = { zone: zid, salle: z, nom: BOSS[z], x: bx, y: by, pv: reglages.bossPV, max: reglages.bossPV, phase: 'intro', temps: 1400, vague: 0, alerte: null, flash: 0, porte, enchainer: 0 };
    st.coeurs = reglages.coeurs;
    banniere(`${BOSS[z]} !`, 'La porte se referme. Évitez les cases rouges, puis frappez le boss quand il est étourdi.');
    annoncer(`Combat : ${BOSS[z]}. Évitez les cases rouges. Quand le boss est étourdi, approchez-vous et attaquez avec Espace ou X.`);
    majHud();
  }

  function caseBoss(x, y) { const b = st.boss; return b && b.phase !== 'mort' && x >= b.x && x <= b.x + 1 && y >= b.y && y <= b.y + 1; }

  function motif(n, k) {
    const b = st.boss;
    const [x0, y0, x1, y1] = api.plan.zones[b.zone].rect;
    const cx = b.x + 0.5, cy = b.y + 0.5;
    const set = new Set();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (caseBoss(x, y) || !api.libreBase(x, y)) continue;
      let d;
      switch (n % 4) {
        case 0: d = Math.floor(Math.max(Math.abs(x - cx), Math.abs(y - cy)) + 0.5) % 3 !== k % 3; break;
        case 1: d = (y + k) % 3 !== 0; break;
        case 2: d = (x + k) % 3 !== 0; break;
        default: d = (x + y + k) % 2 === 0;
      }
      if (d) set.add(`${x},${y}`);
    }
    return set;
  }

  function majBoss(dt) {
    const b = st.boss;
    if (!b) return;
    b.temps -= dt; b.flash = Math.max(0, b.flash - dt);
    if (b.temps > 0) return;
    const enrage = b.pv <= b.max / 2;
    if (b.phase === 'intro' || b.phase === 'etourdi') {
      b.phase = 'alerte'; b.vague++;
      b.alerte = motif(b.vague + (enrage ? 1 : 0), Math.floor(Math.random() * 3));
      b.temps = reglages.alerte * (enrage ? 0.8 : 1);
      b.enchainer = enrage ? 1 : 0;
      if (b.vague === 1) annoncer('Attention : le boss prépare une attaque. Placez-vous sur une case sans rouge.');
    } else if (b.phase === 'alerte') {
      b.phase = 'impact'; b.temps = 380;
      st.secousse = reduit() ? 0 : 260;
      const k = `${api.joueur.x},${api.joueur.y}`;
      if (b.alerte.has(k)) blesser();
      for (const c of b.alerte) if (Math.random() < 0.18) { const [x, y] = c.split(',').map(Number); jaillir(x * T + 8, y * T + 8, couleurBoss(b.salle), 3); }
    } else if (b.phase === 'impact') {
      if (b.enchainer > 0) {
        b.enchainer--; b.phase = 'alerte'; b.vague++;
        b.alerte = motif(b.vague + 2, Math.floor(Math.random() * 3)); b.temps = reglages.alerte * 0.75;
      } else {
        b.phase = 'etourdi'; b.alerte = null; b.temps = reglages.etourdi;
        annoncer('Le boss est étourdi : frappez-le !');
      }
    } else if (b.phase === 'mort') {
      liberer(b.salle);
    }
  }

  function liberer(z) {
    st.boss = null;
    progres.salles.push(z); sauver();
    const p = api.plan.portes.find((x) => x.salle === z && x.type === 'boss');
    p.verrou = false; p.ouvert = true;
    const titre = api.salles.find((s) => s.id === z).titre;
    banniere('Aile libérée !', `${titre} : les œuvres de 2006 à 2020 sont à vous. Pour remonter le temps, ouvrez la porte du fond.`);
    annoncer(`Bravo, aile ${titre} libérée. Pour passer à la période suivante, allez à la porte du temps au fond de la salle et appuyez sur Entrée : un combat commencera.`);
    st.coeurs = reglages.coeurs;
    majHud();
  }

  // ---------- Portes du temps : les œuvres de la salle se réveillent ----------
  function porteVerrouillee(p) {
    if (!actif() || p.type !== 'temps' || st.eveil || st.boss) return false;
    const zone = p.de;
    if (api.zone() !== zone) return false;
    const objets = api.objets.filter((o) => o.zone === zone);
    st.eveil = {
      porte: p, zone, phase: 'reveil', temps: 900,
      ennemis: objets.map((o, i) => ({ o, x: o.x + 0.5, y: o.y + 0.5, ox: o.x + 0.5, oy: o.y + 0.5, vx: 0, vy: 0, pv: reglages.gardienPV, flash: 0, k: i * 1.7, vaincu: false, retour: 0 })),
    };
    st.coeurs = reglages.coeurs;
    const s = api.salles.find((x) => x.id === p.salle);
    const per = s.periodes[api.plan.zones[p.vers].periode - 1].titre;
    banniere('Les œuvres se réveillent !', `Battez-les pour ouvrir la porte du temps vers ${per}.`);
    annoncer(`Combat : les ${objets.length} œuvres de la salle prennent vie. Frappez chacune avec Espace ou X pour ouvrir la porte vers ${per}.`);
    majHud();
    return true;
  }

  function majEveil(dt) {
    const e = st.eveil;
    if (!e) return;
    e.temps -= dt;
    if (e.phase === 'reveil') {
      const p = 1 - Math.max(0, e.temps) / 900;
      for (const m of e.ennemis) m.y = m.oy - 0.9 * p;
      if (e.temps <= 0) {
        e.phase = 'combat';
        for (const m of e.ennemis) { const a = Math.random() * Math.PI * 2; m.vx = Math.cos(a); m.vy = Math.sin(a); }
      }
      return;
    }
    if (e.phase === 'fin') { if (e.temps <= 0) ouvrirPorteTemps(); return; }
    const [jx, jy] = centreJoueur();
    const [x0, y0, x1, y1] = api.plan.zones[e.zone].rect;
    for (const m of e.ennemis) {
      m.flash = Math.max(0, m.flash - dt);
      if (m.vaincu) { m.retour = Math.min(1, m.retour + dt / 600); m.x += (m.ox - m.x) * 0.15; m.y += (m.oy - m.y) * 0.15; continue; }
      // rebondit dans la salle en se rapprochant un peu du visiteur
      const dx = jx - m.x, dy = jy - m.y, d = Math.hypot(dx, dy) || 1;
      m.vx += (dx / d) * 0.9 * dt / 1000; m.vy += (dy / d) * 0.9 * dt / 1000;
      const n = Math.hypot(m.vx, m.vy) || 1; m.vx /= n; m.vy /= n;
      const v = reglages.vitesse * dt / 1000;
      let nx = m.x + m.vx * v, ny = m.y + m.vy * v;
      if (nx < x0 + 0.4 || nx > x1 + 0.6 || !api.libreBase(Math.floor(nx), Math.floor(m.y))) { m.vx = -m.vx; nx = m.x; }
      if (ny < y0 + 0.4 || ny > y1 + 0.6 || !api.libreBase(Math.floor(m.x), Math.floor(ny))) { m.vy = -m.vy; ny = m.y; }
      m.x = nx; m.y = ny;
      if (d < 0.72) blesser();
    }
    if (e.ennemis.every((m) => m.vaincu)) { e.phase = 'fin'; e.temps = 900; }
  }

  function ouvrirPorteTemps() {
    const e = st.eveil;
    st.eveil = null;
    progres.portes.push(e.porte.id); sauver();
    e.porte.verrou = false; e.porte.ouvert = true;
    const s = api.salles.find((x) => x.id === e.porte.salle);
    const per = s.periodes[api.plan.zones[e.porte.vers].periode - 1].titre;
    banniere('La porte du temps s’ouvre', `${s.titre} : ${per}`);
    annoncer(`Bravo ! Les œuvres ont retrouvé leur vitrine. La porte vers ${per} est ouverte.`);
    st.coeurs = reglages.coeurs;
    majHud();
  }

  function verrouillerPortes() {
    for (const p of api.plan.portes) p.verrou = actif() && p.type === 'temps' && !progres.portes.includes(p.id);
    for (const p of api.plan.portes) if (p.verrou) { p.ouvert = false; p.ouverture = 0; }
  }

  // ---------- Joueur ----------
  function centreJoueur() { const [px, py] = api.positionJoueur(); return [(px + 8) / T, (py + 8) / T]; }

  function blesser() {
    if (st.invul > 0 || st.ko > 0) return;
    st.coeurs--; st.invul = 1200; st.secousse = reduit() ? 0 : 200;
    const [jx, jy] = centreJoueur();
    jaillir(jx * T, jy * T, '#ff5a6e', 10);
    if (st.coeurs <= 0) {
      st.ko = 1400;
      annoncer('Vous êtes à terre. Vous revenez à l’entrée de la salle ; relancez le combat quand vous voulez.');
    } else annoncer(`Aïe ! Il vous reste ${st.coeurs} cœur${st.coeurs > 1 ? 's' : ''}.`);
    majHud();
  }

  function relever() {
    const b = st.boss;
    st.coeurs = reglages.coeurs; st.invul = 1500;
    if (b) {
      const p = b.porte;
      const [dx, dy] = p.cases[0], [ex, ey] = p.entree;
      api.placer(2 * dx - ex, 2 * dy - ey);
      p.verrou = false; p.ouvert = false;
      st.boss = null;
    } else if (st.eveil) {
      const z = st.eveil.zone;
      st.eveil = null;
      const p = api.plan.portes.find((x) => x.vers === z);
      if (p) api.placer(p.entree[0], p.entree[1]);
    }
    majHud();
  }

  function attaque() {
    if (!actif() || st.recharge > 0 || st.ko > 0) return;
    st.attaque = 200; st.recharge = 340;
    const [jx, jy] = centreJoueur();
    const [dx, dy] = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }[api.joueur.dir];
    const ax = jx + dx * 0.85, ay = jy + dy * 0.85;
    if (st.eveil && st.eveil.phase === 'combat') for (const m of st.eveil.ennemis) {
      if (m.vaincu || Math.hypot(m.x - ax, m.y - ay) > 1.05) continue;
      m.pv--; m.flash = 160; m.x += dx * 0.5; m.y += dy * 0.5; m.vx = dx; m.vy = dy;
      jaillir(m.x * T, m.y * T, '#ffffff', 6);
      if (m.pv <= 0) {
        m.vaincu = true;
        jaillir(m.x * T, m.y * T, '#ffcd75', 18);
        const reste = st.eveil.ennemis.filter((x) => !x.vaincu).length;
        annoncer(`« ${m.o.nom} » retourne dans sa vitrine.${reste ? ` Encore ${reste}.` : ''}`);
      }
    }
    const b = st.boss;
    if (b && b.phase !== 'mort' && b.phase !== 'intro') {
      const dedans = ax > b.x - 0.4 && ax < b.x + 2.4 && ay > b.y - 0.4 && ay < b.y + 2.4;
      if (dedans) {
        if (b.phase === 'etourdi') {
          b.pv--; b.flash = 180; st.secousse = reduit() ? 0 : 120;
          jaillir(ax * T, ay * T, '#ffffff', 10);
          if (b.pv <= 0) { b.phase = 'mort'; b.temps = 1300; b.alerte = null; jaillir((b.x + 1) * T, (b.y + 1) * T, couleurBoss(b.salle), 50); annoncer(`${b.nom} est vaincu !`); }
          else annoncer(`Touché ! Il reste ${b.pv} point${b.pv > 1 ? 's' : ''} de vie au boss.`);
          majHud();
        } else jaillir(ax * T, ay * T, '#94b0c2', 4);
      }
    }
  }

  // ---------- Particules ----------
  function jaillir(x, y, coul, n) {
    if (reduit()) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 60;
      st.particules.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, vie: 400 + Math.random() * 400, coul, t: 1 + (Math.random() < 0.3) });
    }
  }
  const couleurBoss = (z) => ({ espace: '#ef7d57', sante: '#a7f070', climat: '#94b0c2', numerique: '#73eff7' })[z];

  // ---------- Boucle ----------
  function maj(dt) {
    st.invul = Math.max(0, st.invul - dt); st.attaque = Math.max(0, st.attaque - dt); st.recharge = Math.max(0, st.recharge - dt);
    st.secousse = Math.max(0, st.secousse - dt);
    for (const p of st.particules) { p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 120 * dt / 1000; p.vie -= dt; }
    st.particules = st.particules.filter((p) => p.vie > 0);
    if (!actif()) return;
    if (st.ko > 0) { st.ko -= dt; if (st.ko <= 0) relever(); return; }
    majBoss(dt);
    majEveil(dt);
  }

  function decalage() {
    if (st.secousse <= 0) return [0, 0];
    const a = st.secousse / 60;
    return [Math.round((Math.random() - 0.5) * a), Math.round((Math.random() - 0.5) * a)];
  }

  // ---------- Dessin ----------
  function sprites(t) {
    const liste = [];
    if (!actif()) return liste;
    if (st.eveil) for (const m of st.eveil.ennemis) {
      if (m.retour >= 1) continue;
      const img = api.images.get(m.o.id);
      const bob = st.eveil.phase === 'combat' && !m.vaincu ? Math.sin(t / 160 + m.k) * 1.5 : 0;
      liste.push({ y: m.y + 0.2, dessin: (c) => {
        c.save();
        if (m.vaincu) c.globalAlpha = 1 - m.retour;
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(m.x * T, m.y * T + 9, 6, 2, 0, 0, Math.PI * 2); c.fill();
        avecFlash(c, m.flash > 0, 20, (k) => oeuvreVivante(k, img, !m.vaincu && st.eveil.phase === 'combat', t + m.k * 300), m.x * T - 10, m.y * T - 12 + bob);
        c.restore();
      } });
    }
    const b = st.boss;
    if (b) {
      const echelle = b.phase === 'intro' ? Math.min(1, 1 - b.temps / 1400 + 0.1) : b.phase === 'mort' ? Math.max(0, b.temps / 1300) : 1;
      liste.push({ y: b.y + 1.6, dessin: (c) => {
        c.save();
        c.translate((b.x + 1) * T, (b.y + 1) * T + 6);
        c.scale(echelle, echelle);
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(0, 9, 15, 4, 0, 0, Math.PI * 2); c.fill();
        avecFlash(c, b.flash > 0 || (b.phase === 'mort' && Math.floor(t / 80) % 2), 48, (k) => dessinerBoss(k, b.salle, t, b.phase), -24, -36 + (b.phase === 'etourdi' ? 0 : Math.sin(t / 300) * 2));
        if (b.phase === 'etourdi') for (let i = 0; i < 3; i++) { const a = t / 300 + i * 2.1; r(c, Math.cos(a) * 14 - 1, -34 + Math.sin(a) * 4, 3, 3, '#ffcd75'); }
        c.restore();
      } });
    }
    return liste;
  }

  function avecFlash(c, flash, taille, dessin, x, y) {
    tc.clearRect(0, 0, 48, 48);
    tc.globalCompositeOperation = 'source-over';
    dessin(tc);
    if (flash) { tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = 'rgba(255,255,255,0.85)'; tc.fillRect(0, 0, 48, 48); tc.globalCompositeOperation = 'source-over'; }
    c.drawImage(tampon, 0, 0, taille, taille, Math.round(x), Math.round(y), taille, taille);
  }

  // Effets dessinés au-dessus de l'éclairage pour rester bien visibles
  function dessinerApres(c, t, cx, cy) {
    c.save(); c.translate(-cx, -cy);
    const b = st.boss;
    if (b && b.alerte) {
      const prog = b.phase === 'alerte' ? 1 - b.temps / (reglages.alerte) : 1;
      for (const k of b.alerte) {
        const [x, y] = k.split(',').map(Number);
        if (b.phase === 'impact') { r(c, x * T, y * T, T, T, 'rgba(255,240,200,0.55)'); c.globalAlpha = 0.7; r(c, x * T + 3, y * T + 3, 10, 10, couleurBoss(b.salle)); c.globalAlpha = 1; continue; }
        const pulse = reduit() ? 0.5 : 0.5 + Math.sin(t / 90) * 0.5;
        r(c, x * T, y * T, T, T, `rgba(220,30,60,${0.10 + pulse * 0.12})`);
        const m = Math.round(7 * Math.min(1, prog));
        r(c, x * T + 8 - m, y * T + 8 - m, m * 2, m * 2, 'rgba(255,90,110,0.28)');
        c.strokeStyle = 'rgba(255,120,140,0.9)'; c.lineWidth = 1; c.strokeRect(x * T + 0.5, y * T + 0.5, 15, 15);
      }
    }
    // coup d'épée de lumière
    if (st.attaque > 0) {
      const [px, py] = api.positionJoueur();
      const ang = { droite: 0, bas: Math.PI / 2, gauche: Math.PI, haut: -Math.PI / 2 }[api.joueur.dir];
      const p = 1 - st.attaque / 200;
      c.save(); c.translate(px + 8, py + 9); c.rotate(ang);
      c.strokeStyle = `rgba(255,255,255,${0.95 - p * 0.6})`; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, 13, -1.1 + p * 0.6, 1.1 + p * 0.6); c.stroke();
      c.strokeStyle = 'rgba(255,205,117,0.8)'; c.lineWidth = 1;
      c.beginPath(); c.arc(0, 0, 16, -0.9 + p * 0.6, 0.9 + p * 0.6); c.stroke();
      c.restore();
    }
    for (const p of st.particules) r(c, p.x, p.y, p.t, p.t, p.coul);
    c.restore();
    if (actif()) coeurs(c, c.canvas.height);
    if (st.ko > 0) { c.fillStyle = `rgba(10,5,20,${Math.min(0.85, 1 - st.ko / 1400 + 0.2)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height); }
  }

  function coeurs(c, h) {
    const n = reglages.coeurs;
    for (let i = 0; i < n; i++) {
      const x = 6 + i * 10, y = h - 13;
      const plein = i < st.coeurs;
      const cl = plein ? '#e43b5a' : '#3a2d3f', hi = plein ? '#ff9aa8' : '#4d3d52';
      r(c, x + 1, y, 2, 1, '#1a1c2c'); r(c, x + 5, y, 2, 1, '#1a1c2c');
      r(c, x, y + 1, 8, 3, '#1a1c2c'); r(c, x + 1, y + 4, 6, 1, '#1a1c2c'); r(c, x + 2, y + 5, 4, 1, '#1a1c2c'); r(c, x + 3, y + 6, 2, 1, '#1a1c2c');
      r(c, x + 1, y + 1, 2, 3, cl); r(c, x + 5, y + 1, 2, 3, cl); r(c, x + 3, y + 2, 2, 3, cl); r(c, x + 2, y + 4, 4, 1, cl); r(c, x + 1, y + 1, 1, 1, hi);
    }
  }

  // ---------- Pixel art des adversaires ----------
  function yeux(c, x, y, ec, colere) {
    r(c, x, y, 3, 3, '#fff'); r(c, x + ec, y, 3, 3, '#fff');
    r(c, x + 1, y + 1, 2, 2, '#1a1c2c'); r(c, x + ec + 1, y + 1, 2, 2, '#1a1c2c');
    if (colere) { r(c, x - 1, y - 2, 3, 1, '#1a1c2c'); r(c, x + ec + 1, y - 2, 3, 1, '#1a1c2c'); }
  }

  function oeuvreVivante(c, img, colere, t) {
    // contour sombre autour du sprite de l'œuvre, puis l'œuvre, puis des yeux
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(img, 2 + dx, 2 + dy, 16, 16);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = colere ? '#b13e53' : '#1a1c2c'; c.fillRect(0, 0, 20, 20);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(img, 2, 2, 16, 16);
    if (colere) { const cl = Math.floor(t / 900) % 6 === 0; yeux(c, 5, 7, 7, true); if (cl) { r(c, 5, 7, 3, 3, '#1a1c2c'); r(c, 12, 7, 3, 3, '#1a1c2c'); } }
  }

  function dessinerBoss(c, z, t, phase) {
    const colere = phase !== 'etourdi';
    const f = Math.floor(t / 160) % 2;
    if (z === 'espace') {
      for (let i = 0; i < 4; i++) { const a = t / 600 + i * Math.PI / 2; r(c, 24 + Math.cos(a) * 21 - 2, 26 + Math.sin(a) * 8 - 2, 4, 4, '#566c86'); }
      c.fillStyle = '#1a1c2c'; c.beginPath(); c.arc(24, 26, 16, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#566c86'; c.beginPath(); c.arc(24, 26, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#94b0c2'; c.beginPath(); c.arc(19, 20, 6, 0, Math.PI * 2); c.fill();
      for (const [x, y, s] of [[30, 30, 4], [17, 33, 3], [32, 19, 3]]) { r(c, x - s, y - s, s * 2, s * 2, '#333c57'); r(c, x - s, y - s, s * 2, 1, '#1a1c2c'); }
      r(c, 11, 26, 5, 1, '#ef7d57'); r(c, 15, 27, 4, 1, '#ef7d57'); r(c, 33, 23, 5, 1, '#ffcd75'); r(c, 28, 36, 1, 4, '#ef7d57');
      yeux2(c, 18, 23, colere);
    } else if (z === 'sante') {
      for (let i = 0; i < 10; i++) { const a = t / 900 + i * Math.PI / 5; const d = 18 + (i % 2 ? f : 0); r(c, 24 + Math.cos(a) * d - 2, 26 + Math.sin(a) * d - 2, 5, 5, '#b13e53'); r(c, 24 + Math.cos(a) * d - 1, 26 + Math.sin(a) * d - 1, 3, 3, '#ef7d57'); }
      c.fillStyle = '#1a1c2c'; c.beginPath(); c.arc(24, 26, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#38b764'; c.beginPath(); c.arc(24, 26, 14, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a7f070'; c.beginPath(); c.arc(20, 21, 6, 0, Math.PI * 2); c.fill();
      r(c, 29, 31, 3, 3, '#257179'); r(c, 15, 30, 2, 2, '#257179');
      yeux2(c, 18, 23, colere);
      r(c, 20, 32, 8, 2, '#1a1c2c'); r(c, 21, 32, 2, 1, '#fff'); r(c, 25, 32, 2, 1, '#fff');
    } else if (z === 'climat') {
      if (phase === 'alerte' && f) { r(c, 34, 30, 2, 6, '#ffcd75'); r(c, 32, 35, 3, 2, '#ffcd75'); r(c, 31, 37, 2, 5, '#ffcd75'); }
      c.fillStyle = '#1a1c2c';
      for (const [x, y, s] of [[14, 28, 11], [24, 20, 12], [34, 27, 10], [24, 31, 11]]) { c.beginPath(); c.arc(x, y, s + 1, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#41485c';
      for (const [x, y, s] of [[14, 28, 11], [24, 20, 12], [34, 27, 10], [24, 31, 11]]) { c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#566c86'; c.beginPath(); c.arc(21, 16, 6, 0, Math.PI * 2); c.fill();
      yeux2(c, 18, 24, colere);
      for (let i = 0; i < 3; i++) r(c, 14 + i * 9, 40 + ((Math.floor(t / 200) + i) % 3), 1, 3, '#333c57');
    } else {
      const g = phase === 'alerte' && f ? 2 : 0;
      for (let i = 0; i < 3; i++) { const d = (Math.floor(t / 150) + i) % 2 ? 2 : 0; r(c, 6, 20 + i * 7 + d, 7, 2, '#1a1c2c'); r(c, 35, 20 + i * 7 - d + 2, 7, 2, '#1a1c2c'); }
      r(c, 12, 14, 24, 28, '#1a1c2c'); r(c, 13, 15, 22, 26, '#5d275d'); r(c, 13, 15, 10, 26, '#7a3a8a'); r(c, 23, 15, 2, 26, '#1a1c2c');
      r(c, 15, 18, 5, 4, '#c58ad6'); r(c, 16, 7, 16, 9, '#1a1c2c'); r(c, 17, 8, 14, 7, '#341940');
      r(c, 18, 1, 2, 7, '#1a1c2c'); r(c, 28, 1, 2, 7, '#1a1c2c');
      r(c, 19, 10, 3, 3, colere ? '#ff3b5c' : '#73eff7'); r(c, 26, 10, 3, 3, colere ? '#ff3b5c' : '#73eff7');
      if (g) { r(c, 10 + g, 24, 28, 2, '#73eff7'); r(c, 8 - g, 33, 30, 1, '#ff3b5c'); }
    }
  }
  function yeux2(c, x, y, colere) {
    r(c, x - 1, y - 1, 6, 6, '#1a1c2c'); r(c, x + 8, y - 1, 6, 6, '#1a1c2c');
    r(c, x, y, 4, 4, '#fff'); r(c, x + 9, y, 4, 4, '#fff');
    if (colere) { r(c, x + 1, y + 1, 2, 3, '#b13e53'); r(c, x + 10, y + 1, 2, 3, '#b13e53'); r(c, x - 2, y - 3, 6, 2, '#1a1c2c'); r(c, x + 9, y - 3, 6, 2, '#1a1c2c'); }
    else { r(c, x + 1, y + 1, 1, 1, '#1a1c2c'); r(c, x + 2, y + 2, 1, 1, '#1a1c2c'); r(c, x + 10, y + 1, 1, 1, '#1a1c2c'); r(c, x + 11, y + 2, 1, 1, '#1a1c2c'); }
  }

  function majHud() {
    const eveil = st.eveil ? { nom: 'Œuvres réveillées', pv: st.eveil.ennemis.filter((m) => !m.vaincu).length, max: st.eveil.ennemis.length } : null;
    hud({ actif: actif(), mode, boss: st.boss && st.boss.phase !== 'mort' ? { nom: st.boss.nom, pv: st.boss.pv, max: st.boss.max } : eveil, salles: progres.salles.length, portes: progres.portes.length });
  }

  return {
    brancher, maj, sprites, dessinerApres, decalage, attaque, entreeZone, etatObjet, changerMode, reinitialiser, actif,
    bloque: (x, y) => actif() && caseBoss(x, y),
    clignote: () => st.invul > 0 && Math.floor(st.invul / 90) % 2 === 0,
    porteVerrouillee,
    raisonVerrou: (o) => (etatObjet(o) === 'eveil' ? 'Cette œuvre s’est réveillée : battez-la d’abord !' : `Cette œuvre est scellée : battez d’abord le boss à l’entrée de l’aile ${o.salle.titre}.`),
    raisonPorte: (p) => (p.type === 'boss' ? 'La porte est verrouillée tant que le boss n’est pas vaincu.' : 'Cette porte du temps est verrouillée. Approchez-vous depuis la salle et appuyez sur Entrée pour lancer le combat.'),
  };
}
