// Pixel art procédural du musée : tuiles, murs, décor, portes, personnage.
// Tout est dessiné en code sur une grille de 16 px : aucune image à télécharger.
export const T = 16;

export const THEMES = {
  hall: { sol: ['#e9e2d0', '#d8cfb8'], veine: '#c4b89c', face: '#c9a66b', faceOmbre: '#9c7a45', haut: '#3a2f3f', liseré: '#ffcd75', lumiere: 'rgba(255,214,140,', ambiance: 'rgba(40,24,10,0.30)' },
  espace: { sol: ['#1b2045', '#171b3b'], veine: '#26306a', face: '#2f2a63', faceOmbre: '#211d48', haut: '#0f0d24', liseré: '#41a6f6', lumiere: 'rgba(115,200,255,', ambiance: 'rgba(5,5,35,0.50)' },
  sante: { sol: ['#eef7f4', '#dcefea'], veine: '#bfdcd5', face: '#2f8a8f', faceOmbre: '#1f6468', haut: '#173c44', liseré: '#f4f4f4', lumiere: 'rgba(200,255,245,', ambiance: 'rgba(0,30,40,0.22)' },
  climat: { sol: ['#9a6a3c', '#8b5e33'], veine: '#74491f', face: '#3f8f4f', faceOmbre: '#2c6a3a', haut: '#1d3a24', liseré: '#a7f070', lumiere: 'rgba(255,235,170,', ambiance: 'rgba(20,30,0,0.28)' },
  secret: { sol: ['#3a1f3f', '#341b39'], veine: '#ffcd75', face: '#5d3a1a', faceOmbre: '#3d2510', haut: '#1d1020', liseré: '#ffcd75', lumiere: 'rgba(255,205,117,', ambiance: 'rgba(25,5,25,0.40)' },
  numerique: { sol: ['#1f1b30', '#1a1729'], veine: '#3a2d5c', face: '#4b2456', faceOmbre: '#341940', haut: '#140d1c', liseré: '#73eff7', lumiere: 'rgba(160,120,255,', ambiance: 'rgba(15,0,30,0.48)' },
};

const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// Hasard déterministe par case (le rendu ne change pas d'une image à l'autre)
export const alea = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------- Sols ----------
export function sol(c, zone, x, y, px, py) {
  const t = THEMES[zone];
  const a = (x + y) % 2 === 0;
  if (zone === 'hall') {
    r(c, px, py, T, T, a ? t.sol[0] : t.sol[1]);
    // veines de marbre
    c.fillStyle = t.veine;
    const v = alea(x, y);
    for (let i = 0; i < 5; i++) c.fillRect(px + ((v * 16 + i * 3) | 0) % 15, py + 2 + i * 3, 2, 1);
    r(c, px, py + 15, T, 1, 'rgba(0,0,0,0.06)');
  } else if (zone === 'espace') {
    r(c, px, py, T, T, a ? t.sol[0] : t.sol[1]);
    r(c, px, py, T, 1, t.veine); r(c, px, py, 1, T, t.veine);
    for (let i = 0; i < 3; i++) {
      const s = alea(x, y, i);
      if (s < 0.5) r(c, px + ((s * 97) | 0) % 14 + 1, py + ((s * 61) | 0) % 14 + 1, 1, 1, s < 0.12 ? '#ffffff' : '#5b6bb0');
    }
  } else if (zone === 'sante') {
    r(c, px, py, T, T, t.sol[0]);
    r(c, px + 1, py + 1, 7, 7, a ? t.sol[0] : t.sol[1]);
    r(c, px + 8, py + 8, 7, 7, a ? t.sol[0] : t.sol[1]);
    r(c, px, py + 15, T, 1, t.veine); r(c, px + 15, py, 1, T, t.veine);
    r(c, px, py + 7, T, 1, 'rgba(0,60,60,0.06)');
  } else if (zone === 'climat') {
    // parquet
    for (let i = 0; i < 4; i++) {
      const dec = (y % 2) * 8;
      r(c, px, py + i * 4, T, 4, alea(x, y * 4 + i) < 0.5 ? t.sol[0] : t.sol[1]);
      r(c, px, py + i * 4 + 3, T, 1, t.veine);
      r(c, px + ((dec + i * 5 + (alea(x, y, i) * 8 | 0)) % 16), py + i * 4, 1, 3, t.veine);
    }
  } else if (zone === 'secret') {
    r(c, px, py, T, T, a ? t.sol[0] : t.sol[1]);
    // tapis de velours à motifs dorés
    if ((x + y) % 4 === 0) { r(c, px + 7, py + 4, 2, 8, '#8a6a2a'); r(c, px + 4, py + 7, 8, 2, '#8a6a2a'); r(c, px + 7, py + 7, 2, 2, t.veine); }
    r(c, px, py + 15, T, 1, 'rgba(0,0,0,0.25)');
  } else if (zone === 'numerique') {
    r(c, px, py, T, T, a ? t.sol[0] : t.sol[1]);
    r(c, px, py, T, 1, '#2a2340'); r(c, px, py, 1, T, '#2a2340');
    const s = alea(x, y);
    c.fillStyle = t.veine;
    if (s < 0.35) { c.fillRect(px, py + 8, 10, 1); c.fillRect(px + 9, py + 8, 1, 8); r(c, px + 8, py + 7, 3, 3, '#4d3d7a'); }
    else if (s < 0.6) { c.fillRect(px + 5, py, 1, 11); c.fillRect(px + 5, py + 10, 11, 1); r(c, px + 4, py + 9, 3, 3, '#4d3d7a'); }
  }
}

export function tapis(c, x, y, px, py, carte) {
  r(c, px, py, T, T, '#a32d42');
  r(c, px, py, T, T, (x + y) % 2 ? '#a32d42' : '#9d2a3f');
  const bord = (dx, dy) => (carte[y + dy] || '')[x + dx] !== 'r' && (carte[y + dy] || '')[x + dx] !== 'F';
  c.fillStyle = '#ffcd75';
  if (bord(0, -1)) c.fillRect(px, py + 1, T, 1);
  if (bord(0, 1)) c.fillRect(px, py + 14, T, 1);
  if (bord(-1, 0)) c.fillRect(px + 1, py, 1, T);
  if (bord(1, 0)) c.fillRect(px + 14, py, 1, T);
  r(c, px + 7, py + 7, 2, 2, '#c94a5f');
}

// ---------- Murs (vue de 3/4 : face visible quand le sol est dessous) ----------
export function mur(c, zone, face, px, py, x, y) {
  const t = THEMES[zone];
  if (!face) {
    r(c, px, py, T, T, t.haut);
    r(c, px, py, T, 1, 'rgba(255,255,255,0.06)');
    return;
  }
  r(c, px, py, T, 4, t.haut);
  r(c, px, py + 3, T, 1, t.liseré);
  r(c, px, py + 4, T, 12, t.face);
  // panneaux muraux
  r(c, px + 2, py + 6, 12, 7, t.faceOmbre);
  r(c, px + 3, py + 7, 10, 5, t.face);
  r(c, px, py + 14, T, 2, t.faceOmbre);
  if (zone === 'espace' && alea(x, y) < 0.5) { r(c, px + 6, py + 8, 4, 3, '#0c1030'); r(c, px + 7, py + 9, 1, 1, '#fff'); }
  if (zone === 'numerique' && alea(x, y) < 0.6) r(c, px + 3, py + 10, 10, 1, '#73eff7');
}

export function ombreMur(c, px, py) {
  r(c, px, py, T, 3, 'rgba(0,0,0,0.22)');
  r(c, px, py + 3, T, 2, 'rgba(0,0,0,0.10)');
}

// ---------- Décor ----------
export function deco(c, zone, x, y, px, py) {
  if (zone === 'espace') { // maquette de fusée
    ombre(c, px + 8, py + 14, 6);
    r(c, px + 7, py + 1, 2, 2, '#b13e53');
    r(c, px + 6, py + 3, 4, 8, '#f4f4f4'); r(c, px + 6, py + 3, 1, 8, '#c9d6e0');
    r(c, px + 7, py + 5, 2, 2, '#41a6f6');
    r(c, px + 4, py + 9, 2, 3, '#b13e53'); r(c, px + 10, py + 9, 2, 3, '#b13e53');
    r(c, px + 7, py + 11, 2, 2, '#ef7d57'); r(c, px + 7, py + 13, 2, 1, '#ffcd75');
    return;
  }
  if (zone === 'numerique') { // baie de serveurs
    ombre(c, px + 8, py + 15, 7);
    r(c, px + 3, py + 1, 10, 14, '#0e0a16'); r(c, px + 4, py + 2, 8, 12, '#2a2340');
    for (let i = 0; i < 4; i++) { r(c, px + 4, py + 3 + i * 3, 8, 2, '#3a2d5c'); r(c, px + 10, py + 3 + i * 3, 1, 1, i % 2 ? '#a7f070' : '#73eff7'); }
    return;
  }
  // plante en pot (hall, santé, climat)
  ombre(c, px + 8, py + 15, 6);
  r(c, px + 5, py + 10, 6, 5, '#8b5a2b'); r(c, px + 5, py + 10, 6, 1, '#b47a45'); r(c, px + 6, py + 14, 4, 1, '#5a3a1a');
  const f = zone === 'sante' ? ['#38b764', '#a7f070'] : ['#257179', '#38b764'];
  r(c, px + 4, py + 4, 8, 6, f[0]); r(c, px + 2, py + 6, 3, 3, f[0]); r(c, px + 11, py + 5, 3, 3, f[0]);
  r(c, px + 6, py + 1, 4, 4, f[0]); r(c, px + 5, py + 5, 2, 2, f[1]); r(c, px + 9, py + 3, 2, 2, f[1]); r(c, px + 3, py + 7, 1, 1, f[1]);
}

export function banc(c, zone, px, py) {
  ombre(c, px + 8, py + 14, 7);
  const bois = zone === 'numerique' ? ['#3a2d5c', '#4d3d7a'] : zone === 'espace' ? ['#566c86', '#94b0c2'] : ['#8b5a2b', '#b47a45'];
  r(c, px, py + 5, T, 6, bois[0]); r(c, px, py + 5, T, 2, bois[1]); r(c, px, py + 8, T, 1, 'rgba(0,0,0,0.2)');
  r(c, px + 1, py + 11, 2, 3, '#1a1c2c'); r(c, px + 13, py + 11, 2, 3, '#1a1c2c');
}

export function colonne(c, px, py) {
  ombre(c, px + 8, py + 15, 7);
  r(c, px + 2, py + 12, 12, 4, '#b8ab90'); r(c, px + 2, py + 12, 12, 1, '#f4efe2');
  r(c, px + 4, py - 6, 8, 18, '#e9e2d0'); r(c, px + 4, py - 6, 2, 18, '#fffaf0'); r(c, px + 10, py - 6, 2, 18, '#c4b89c');
  r(c, px + 6, py - 6, 1, 18, '#d8cfb8'); r(c, px + 8, py - 6, 1, 18, '#d8cfb8');
  r(c, px + 2, py - 8, 12, 3, '#f4efe2'); r(c, px + 2, py - 6, 12, 1, '#c4b89c');
}

export function fontaine(c, x0, y0, px, py, temps) {
  // 2x2 cases
  ombre(c, px + 16, py + 30, 15);
  r(c, px + 1, py + 3, 30, 27, '#9c8f74'); r(c, px + 2, py + 2, 28, 27, '#d8cfb8'); r(c, px + 2, py + 2, 28, 2, '#fffaf0');
  r(c, px + 4, py + 6, 24, 20, '#257179'); r(c, px + 5, py + 7, 22, 18, '#41a6f6');
  const t = temps / 400;
  for (let i = 0; i < 6; i++) {
    const a = (t + i / 6) * Math.PI * 2;
    r(c, px + 16 + Math.round(Math.cos(a) * (6 + (i % 2) * 3)), py + 16 + Math.round(Math.sin(a) * 5), 2, 1, '#73eff7');
  }
  r(c, px + 14, py + 10, 4, 10, '#d8cfb8'); r(c, px + 14, py + 10, 1, 10, '#fffaf0');
  const j = Math.floor(temps / 120) % 3;
  r(c, px + 15, py + 4 + j, 2, 6 - j, '#c8f6ff'); r(c, px + 13 - j, py + 6 + j, 1, 2, '#c8f6ff'); r(c, px + 18 + j, py + 6 + j, 1, 2, '#c8f6ff');
}

// ---------- Socle et œuvre ----------
export function socle(c, px, py, zone) {
  ombre(c, px + 8, py + 15, 8);
  const pierre = zone === 'espace' || zone === 'numerique' ? ['#3a3f5c', '#566c86', '#262a40'] : ['#cfc6b4', '#f4efe2', '#9c8f74'];
  r(c, px + 1, py + 9, 14, 7, pierre[0]); r(c, px + 1, py + 9, 14, 1, pierre[1]); r(c, px + 1, py + 15, 14, 1, pierre[2]);
  r(c, px + 5, py + 12, 6, 2, '#ffcd75'); // plaque dorée
}
export function oeuvre(c, img, px, py, temps, decalage) {
  const flotte = Math.round(Math.sin(temps / 500 + decalage) * 1);
  // vitrine de verre
  c.fillStyle = 'rgba(180,230,255,0.10)'; c.fillRect(px + 1, py - 6 + flotte, 14, 15);
  c.drawImage(img, px, py - 7 + flotte, 16, 16);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(px + 2, py - 5 + flotte, 1, 6);
  c.strokeStyle = 'rgba(200,240,255,0.35)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py - 6.5 + flotte, 15, 16);
}

// ---------- Portes (ouverture de 0 à 1) ----------
export function porte(c, sens, index, px, py, ouverture, zone) {
  const bois = '#7a4a24', clair = '#a8693a', sombre = '#4a2a12';
  if (sens === 'h') {
    // case gauche (index 0) ou droite (index 1) d'une porte double
    const t = THEMES.hall;
    r(c, px, py, T, 4, t.haut); r(c, px, py + 3, T, 1, '#ffcd75');
    r(c, px, py + 4, T, 12, '#1a1220');
    const larg = Math.round(14 * (1 - ouverture));
    if (larg > 0) {
      const x = index === 0 ? px + 2 : px + 14 - larg;
      r(c, x, py + 4, larg, 12, bois); r(c, x, py + 4, larg, 1, clair);
      r(c, x + 1, py + 6, Math.max(larg - 2, 0), 4, clair); r(c, x + 1, py + 11, Math.max(larg - 2, 0), 3, sombre);
      if (larg > 3) r(c, index === 0 ? x + larg - 2 : x + 1, py + 9, 1, 2, '#ffcd75');
    }
    r(c, index === 0 ? px : px + 14, py + 4, 2, 12, '#ffcd75');
  } else {
    r(c, px, py, T, T, THEMES.hall.haut);
    const haut = Math.round(14 * (1 - ouverture));
    if (haut > 0) {
      const y = index === 0 ? py + 2 : py + 14 - haut;
      r(c, px + 5, y, 6, haut, bois); r(c, px + 5, y, 1, haut, clair); r(c, px + 10, y, 1, haut, sombre);
      if (haut > 3) r(c, px + 7, index === 0 ? y + haut - 2 : y + 1, 2, 1, '#ffcd75');
    }
    r(c, px + 4, index === 0 ? py : py + 14, 8, 2, '#ffcd75');
  }
}

export function ombre(c, cx, cy, rx) {
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(cx, cy, rx, 2, 0, 0, Math.PI * 2); c.fill();
}

// ---------- Personnage (4 directions, 4 images de marche) ----------
const P = { k: '#1a1c2c', peau: '#f2c39b', peauO: '#d99c74', ch: '#5a3420', chC: '#7d4a2c', veste: '#ef7d57', vesteO: '#c45a3a', vesteC: '#ffb08a', pant: '#29366f', pantC: '#3b5dc9', sac: '#38b764', sacO: '#257179' };

export function perso(c, dir, image, px, py) {
  const pas = image % 4; // 0 et 2 : repos, 1 : pied gauche, 3 : pied droit
  const rebond = pas === 1 || pas === 3 ? -1 : 0;
  ombre(c, px + 8, py + 15, 5);
  c.save();
  if (dir === 'gauche') { c.translate(px * 2 + 16, 0); c.scale(-1, 1); }
  const y = py + rebond;
  if (dir === 'bas' || dir === 'haut') {
    // jambes
    const g = pas === 1 ? 1 : pas === 3 ? -1 : 0;
    r(c, px + 5, y + 12, 3, 3 + g, P.k); r(c, px + 6, y + 12, 1, 2 + g, P.pant);
    r(c, px + 8, y + 12, 3, 3 - g, P.k); r(c, px + 9, y + 12, 1, 2 - g, P.pant);
    // corps
    r(c, px + 4, y + 7, 8, 6, P.k); r(c, px + 5, y + 8, 6, 4, P.veste); r(c, px + 5, y + 11, 6, 1, P.vesteO);
    // bras qui balancent
    r(c, px + 3, y + 8 - g, 2, 4, P.k); r(c, px + 3, y + 8 - g, 1, 3, P.veste);
    r(c, px + 11, y + 8 + g, 2, 4, P.k); r(c, px + 12, y + 8 + g, 1, 3, P.veste);
    if (dir === 'bas') {
      r(c, px + 7, y + 8, 2, 4, P.vesteC); r(c, px + 3, y + 11 - g, 1, 1, P.peau); r(c, px + 12, y + 11 + g, 1, 1, P.peau);
      // tête
      r(c, px + 3, y, 10, 8, P.k); r(c, px + 4, y + 1, 8, 6, P.peau); r(c, px + 4, y + 6, 8, 1, P.peauO);
      r(c, px + 4, y + 1, 8, 2, P.ch); r(c, px + 4, y + 3, 1, 2, P.ch); r(c, px + 11, y + 3, 1, 2, P.ch); r(c, px + 6, y + 1, 3, 1, P.chC);
      r(c, px + 6, y + 4, 1, 2, P.k); r(c, px + 9, y + 4, 1, 2, P.k); r(c, px + 5, y + 5, 1, 1, '#ff9a8a'); r(c, px + 10, y + 5, 1, 1, '#ff9a8a');
    } else {
      r(c, px + 5, y + 8, 6, 4, P.sac); r(c, px + 5, y + 8, 6, 1, P.sacO); r(c, px + 7, y + 10, 2, 1, P.sacO);
      r(c, px + 3, y, 10, 8, P.k); r(c, px + 4, y + 1, 8, 6, P.ch); r(c, px + 5, y + 1, 5, 2, P.chC); r(c, px + 4, y + 6, 8, 1, P.peauO);
    }
  } else {
    // profil (droite ; gauche = miroir)
    const g = pas === 1 ? 2 : pas === 3 ? -2 : 0;
    r(c, px + 6 - (g > 0 ? 1 : 0), y + 12, 3, 3, P.k); r(c, px + 7 + g, y + 12, 3, 3, P.k);
    r(c, px + 7 + g, y + 12, 2, 2, P.pantC); r(c, px + 6, y + 12, 2, 2, P.pant);
    r(c, px + 5, y + 7, 7, 6, P.k); r(c, px + 6, y + 8, 5, 4, P.veste); r(c, px + 4, y + 8, 2, 4, P.sac);
    r(c, px + 7 - g / 2, y + 8, 2, 4, P.k); r(c, px + 7 - g / 2, y + 8, 1, 3, P.vesteO); r(c, px + 7 - g / 2, y + 11, 1, 1, P.peau);
    r(c, px + 4, y, 9, 8, P.k); r(c, px + 5, y + 1, 7, 6, P.peau); r(c, px + 5, y + 1, 7, 2, P.ch); r(c, px + 5, y + 3, 3, 3, P.ch);
    r(c, px + 10, y + 4, 1, 2, P.k); r(c, px + 12, y + 4, 1, 1, P.peau); r(c, px + 6, y + 1, 3, 1, P.chC);
  }
  c.restore();
}

// Œuvre encore voilée : scellée (salle non libérée) ou gardée (gardien à battre)
export function voile(c, px, py, etat, temps) {
  const y = py - 7;
  r(c, px + 1, y + 1, 14, 15, '#1a1c2c');
  r(c, px + 2, y + 1, 12, 14, etat === 'scelle' ? '#5d275d' : '#29366f');
  r(c, px + 2, y + 1, 12, 2, etat === 'scelle' ? '#7a3a8a' : '#3b5dc9');
  for (let i = 0; i < 3; i++) r(c, px + 4 + i * 4, y + 4, 1, 10, 'rgba(0,0,0,0.25)');
  if (etat === 'scelle') {
    r(c, px + 6, y + 5, 4, 3, '#1a1c2c'); r(c, px + 7, y + 6, 2, 2, '#5d275d');
    r(c, px + 5, y + 8, 6, 5, '#ffcd75'); r(c, px + 7, y + 10, 2, 2, '#8b5a2b');
  } else {
    const b = Math.floor(temps / 250) % 2;
    r(c, px + 7, y + 4 + b, 2, 5, '#ffcd75'); r(c, px + 7, y + 10 + b, 2, 2, '#ffcd75');
  }
}

// Passage secret : un mur fissuré qui s'effondre quand l'énigme est résolue
export function porteSecrete(c, sens, px, py, ouverture, theme, face, temps) {
  const t = THEMES[theme];
  if (ouverture >= 1) {
    r(c, px, py, T, T, '#120a14');
    r(c, px, py, T, 2, '#ffcd75'); if (sens === 'v') { r(c, px, py, 2, T, '#ffcd75'); r(c, px + 14, py, 2, T, '#ffcd75'); }
    return;
  }
  if (face) mur(c, theme, true, px, py, 0, 1); else { r(c, px, py, T, T, t.haut); r(c, px, py, T, 1, 'rgba(255,255,255,0.06)'); }
  // fissure
  const k = '#0b0612';
  r(c, px + 7, py + 3, 1, 3, k); r(c, px + 8, py + 6, 1, 2, k); r(c, px + 6, py + 8, 2, 1, k); r(c, px + 6, py + 9, 1, 3, k); r(c, px + 7, py + 12, 1, 2, k); r(c, px + 9, py + 8, 2, 1, k);
  // glyphe qui luit doucement
  const a = 0.35 + 0.35 * Math.sin(temps / 500);
  c.fillStyle = `rgba(255,205,117,${a})`; c.fillRect(px + 10, py + 4, 2, 2); c.fillRect(px + 11, py + 6, 1, 1); c.fillRect(px + 10, py + 7, 2, 1);
  if (ouverture > 0) { // éboulement
    const n = Math.floor(ouverture * 8);
    for (let i = 0; i < n; i++) r(c, px + ((i * 37) % 14), py + 2 + ((i * 53) % 12) + ouverture * 4, 3, 3, '#120a14');
  }
}
