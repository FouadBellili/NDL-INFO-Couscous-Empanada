"""Génère data/carte.json (plan continu du musée) et place les œuvres dans rooms/*.json.
Usage : python3 tools/carte.py (depuis la racine du dépôt)."""
import json
W, H = 46, 40
g = [[' '] * W for _ in range(H)]
zones = {}

def salle(id, x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            bord = x in (x0, x1) or y in (y0, y1)
            if bord:
                if g[y][x] == ' ': g[y][x] = '#'
            else:
                g[y][x] = '.'
    zones[id] = [x0 + 1, y0 + 1, x1 - 1, y1 - 1]

salle('espace', 14, 0, 31, 13)
salle('hall', 14, 13, 31, 26)
salle('sante', 0, 13, 14, 26)
salle('climat', 31, 13, 45, 26)
salle('numerique', 14, 26, 31, 39)

portes = [
    {"id": "porte-espace", "salle": "espace", "sens": "h", "cases": [[22, 13], [23, 13]], "entree": [22, 11]},
    {"id": "porte-numerique", "salle": "numerique", "sens": "h", "cases": [[22, 26], [23, 26]], "entree": [22, 28]},
    {"id": "porte-sante", "salle": "sante", "sens": "v", "cases": [[14, 19], [14, 20]], "entree": [12, 19]},
    {"id": "porte-climat", "salle": "climat", "sens": "v", "cases": [[31, 19], [31, 20]], "entree": [33, 19]},
]
for p in portes:
    for x, y in p["cases"]: g[y][x] = 'D'

def put(c, pts):
    for x, y in pts: g[y][x] = c

# Hall : tapis rouge en croix, fontaine, colonnes, bancs, plantes
for y in range(14, 26): put('r', [(22, y), (23, y)])
for x in range(15, 31): put('r', [(x, 19), (x, 20)])
put('F', [(22, 19), (23, 19), (22, 20), (23, 20)])
put('c', [(17, 16), (28, 16), (17, 23), (28, 23)])
put('b', [(19, 16), (20, 16), (25, 16), (26, 16), (19, 23), (20, 23), (25, 23), (26, 23)])
put('p', [(15, 14), (30, 14), (15, 25), (30, 25)])
# Décor des salles (rendu selon le thème de la salle)
put('p', [(15, 1), (30, 1), (15, 12), (30, 12)])
put('p', [(1, 14), (1, 25), (13, 14), (13, 25)])
put('p', [(32, 14), (44, 14), (32, 25), (44, 25)])
put('p', [(15, 27), (30, 27), (15, 38), (30, 38)])
put('b', [(21, 7), (24, 7)])           # bancs Espace
put('b', [(6, 19), (8, 20)])            # Santé
put('b', [(37, 19), (39, 20)])          # Climat
put('b', [(21, 32), (24, 32)])          # Numérique

POS = {
    'espace': [(17, 3), (21, 3), (24, 3), (28, 3), (17, 8), (28, 8)],
    'sante': [(3, 16), (7, 16), (11, 16), (3, 23), (7, 23), (11, 23)],
    'climat': [(34, 16), (38, 16), (42, 16), (34, 23), (38, 23), (42, 23)],
    'numerique': [(17, 35), (21, 35), (24, 35), (28, 35), (17, 30), (28, 30)],
}
for sid, pts in POS.items():
    f = f'rooms/{sid}.json'
    d = json.load(open(f))
    d.pop('carte', None)
    for o, (x, y) in zip(d['objets'], pts):
        o['x'], o['y'] = x, y
        assert g[y][x] == '.', (sid, x, y, g[y][x])
        g[y][x] = 'O'
    json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2)
for sid, pts in POS.items():
    for x, y in pts: g[y][x] = '.'   # les œuvres sont posées par le moteur

json.dump({
    "largeur": W, "hauteur": H,
    "depart": [22, 23],
    "zones": zones,
    "portes": portes,
    "carte": [''.join(r) for r in g],
}, open('data/carte.json', 'w'), ensure_ascii=False, indent=1)
print('\n'.join(''.join(r) for r in g))
