"""Génère data/carte.json (plan continu du musée) et place les œuvres dans rooms/*.json.
Hall central, et 4 ailes de 3 salles (une par période) : Espace au nord, Numérique au sud,
Santé à l'ouest, Climat à l'est. Usage : python3 tools/carte.py (depuis la racine du dépôt)."""
import json
W, H = 102, 80
g = [[' '] * W for _ in range(H)]
zones = {}

def salle(id, x0, y0, x1, y1, theme, periode):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if x in (x0, x1) or y in (y0, y1):
                if g[y][x] == ' ': g[y][x] = '#'
            else:
                g[y][x] = '.'
    zones[id] = {"rect": [x0 + 1, y0 + 1, x1 - 1, y1 - 1], "theme": theme, "periode": periode}

HX0, HY0, HX1, HY1 = 42, 33, 59, 46
salle('hall', HX0, HY0, HX1, HY1, 'hall', 0)
portes = []
def porte(id, theme, typ, sens, cases, entree, de, vers):
    portes.append({"id": id, "salle": theme, "type": typ, "sens": sens, "cases": cases, "entree": entree, "de": de, "vers": vers})
    for x, y in cases: g[y][x] = 'D'

for i in range(3):
    n = i + 1
    # Espace (nord)
    y1 = HY0 - 11 * i; y0 = y1 - 11
    salle(f'espace-{n}', HX0, y0, HX1, y1, 'espace', n)
    # Numérique (sud)
    y0s = HY1 + 11 * i; y1s = y0s + 11
    salle(f'numerique-{n}', HX0, y0s, HX1, y1s, 'numerique', n)
    # Santé (ouest)
    x1 = HX0 - 14 * i; x0 = x1 - 14
    salle(f'sante-{n}', x0, HY0, x1, HY1, 'sante', n)
    # Climat (est)
    x0e = HX1 + 14 * i; x1e = x0e + 14
    salle(f'climat-{n}', x0e, HY0, x1e, HY1, 'climat', n)

# Salles secrètes dans les coins (murs partagés avec les ailes)
SECRETS = {
    'secret-no': ([30, 24, 42, 33], 'Cabinet des collectifs passionnés'),
    'secret-ne': ([59, 24, 71, 33], 'Cabinet des hasards heureux'),
    'secret-so': ([30, 46, 42, 55], 'Cabinet des jeunes inventeurs'),
    'secret-se': ([59, 46, 71, 55], 'Cabinet du voyage dans le temps'),
}
for id, ((x0, y0, x1, y1), nom) in SECRETS.items():
    salle(id, x0, y0, x1, y1, 'secret', 0)
    zones[id]['nom'] = nom

for i in range(3):
    n = i + 1
    typ = 'entree' if n == 1 else 'temps'
    de = lambda t: 'hall' if n == 1 else f'{t}-{n - 1}'
    y = HY0 - 11 * i
    porte(f'porte-espace-{n}', 'espace', typ, 'h', [[50, y], [51, y]], [50, y - 2], de('espace'), f'espace-{n}')
    y = HY1 + 11 * i
    porte(f'porte-numerique-{n}', 'numerique', typ, 'h', [[50, y], [51, y]], [50, y + 2], de('numerique'), f'numerique-{n}')
    x = HX0 - 14 * i
    porte(f'porte-sante-{n}', 'sante', typ, 'v', [[x, 39], [x, 40]], [x - 2, 39], de('sante'), f'sante-{n}')
    x = HX1 + 14 * i
    porte(f'porte-climat-{n}', 'climat', typ, 'v', [[x, 39], [x, 40]], [x + 2, 39], de('climat'), f'climat-{n}')

ENIGMES = [
    ('porte-secret-no', 'secret-no', 'h', [[35, 33]], [35, 31], 'sante-1',
     'Une phrase est gravée dans le mur : « Elles ont découvert les ciseaux qui coupent l’ADN. Qui sont-elles ? »',
     ['Katalin Karikó et Drew Weissman', 'Emmanuelle Charpentier et Jennifer Doudna', 'Demis Hassabis et John Jumper'], 1,
     'Indice : regardez la fiche des ciseaux génétiques CRISPR, dans cette salle.'),
    ('porte-secret-ne', 'secret-ne', 'v', [[59, 27]], [61, 27], 'espace-1',
     'Une phrase est gravée dans le mur : « En quelle année a-t-on vu pour la première fois l’ombre d’un trou noir ? »',
     ['2015', '2019', '2021'], 1,
     'Indice : une œuvre de cette salle montre un anneau orange autour d’un cercle noir.'),
    ('porte-secret-so', 'secret-so', 'v', [[42, 51]], [40, 51], 'numerique-1',
     'Une phrase est gravée dans le mur : « Je suis grand comme une carte de crédit. Combien coûtais-je à ma sortie ? »',
     ['Environ 35 dollars', 'Environ 350 dollars', 'Environ 3 500 dollars'], 0,
     'Indice : regardez la fiche du Raspberry Pi, dans cette salle.'),
    ('porte-secret-se', 'secret-se', 'h', [[65, 46]], [65, 48], 'climat-1',
     'Une phrase est gravée dans le mur : « Combien de pays étaient réunis à la COP21 pour l’Accord de Paris ? »',
     ['27', '195', '50'], 1,
     'Indice : regardez la fiche de l’Accord de Paris, dans cette salle.'),
]
for id, vers, sens, cases, entree, de, q, choix, bonne, indice in ENIGMES:
    portes.append({"id": id, "salle": "secrets", "type": "secret", "sens": sens, "cases": cases, "entree": entree, "de": de, "vers": vers,
                   "enigme": {"question": q, "choix": choix, "bonne": bonne, "indice": indice}})
    for x, y in cases: g[y][x] = 'D'

def put(c, pts):
    for x, y in pts: g[y][x] = c

# Hall : tapis en croix, fontaine, colonnes, bancs, plantes
for y in range(HY0 + 1, HY1): put('r', [(50, y), (51, y)])
for x in range(HX0 + 1, HX1): put('r', [(x, 39), (x, 40)])
put('F', [(50, 39), (51, 39), (50, 40), (51, 40)])
put('c', [(45, 36), (56, 36), (45, 43), (56, 43)])
put('b', [(47, 36), (48, 36), (53, 36), (54, 36), (47, 43), (48, 43), (53, 43), (54, 43)])
put('p', [(43, 34), (58, 34), (43, 45), (58, 45)])
# Plantes (ou décor du thème) dans les coins de chaque salle
for id, z in zones.items():
    if id == 'hall': continue
    x0, y0, x1, y1 = z["rect"]
    put('p', [(x0, y0), (x1, y0), (x0, y1), (x1, y1)])

# Œuvres : dans les coins intérieurs, hors du passage entre les portes
pos_objets = {}
for sid in ('espace', 'sante', 'climat', 'numerique'):
    f = f'rooms/{sid}.json'
    d = json.load(open(f))
    d.pop('carte', None)
    for n in (1, 2, 3):
        x0, y0, x1, y1 = zones[f'{sid}-{n}']["rect"]
        coins = [(x0 + 2, y0 + 2), (x1 - 2, y0 + 2), (x0 + 2, y1 - 2), (x1 - 2, y1 - 2)]
        objs = [o for o in d['objets'] if o['periode'] == n]
        assert len(objs) <= 4, (sid, n)
        for o, (x, y) in zip(objs, coins):
            o['x'], o['y'] = x, y
            assert g[y][x] == '.', (sid, x, y, g[y][x])
            o['zone'] = f'{sid}-{n}'
    json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2)

d = json.load(open('rooms/secrets.json'))
for zid in ('secret-no', 'secret-ne', 'secret-so', 'secret-se'):
    x0, y0, x1, y1 = zones[zid]["rect"]
    objs = [o for o in d['objets'] if o['zone_secrete'] == zid]
    for o, (x, y) in zip(objs, [(x0 + 3, y0 + 3), (x1 - 3, y0 + 3)]):
        o['x'], o['y'], o['zone'], o['periode'] = x, y, zid, 0
        assert g[y][x] == '.', (zid, x, y, g[y][x])
json.dump(d, open('rooms/secrets.json', 'w'), ensure_ascii=False, indent=2)

json.dump({
    "largeur": W, "hauteur": H,
    "depart": [50, 43],
    "fontaine": [50, 39],
    "zones": zones,
    "portes": portes,
    "carte": [''.join(r) for r in g],
}, open('data/carte.json', 'w'), ensure_ascii=False, indent=1)
print('\n'.join(''.join(r) for r in g))
