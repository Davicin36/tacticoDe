import re, json
L = open('armies.txt').read().replace('\t', '  ').split('\n')
sel = [i for i, l in enumerate(L) if 'Army Selector' in l]
TIPOS = ['Chariots', 'Monstrous Mount', 'Chariot Mount', 'Special Mount', 'Special Bonus', 'Infantry', 'Cavalry', 'Chariot', 'Monster', 'Artillery', 'Machine', 'General', 'Hero', 'Wizard']
cola = re.compile(r'\s+(?P<hits>\d+|-)\s+(?P<arm>[0-6]\+?(?:\s*or\s*[0-6]\+)?|-)\s+(?P<cmd>\+?\d+|-)\s+(?P<size>\+?\d+|-)\s+(?P<pts>\+?\d+|-)\s+(?P<mm>\d+|-/-|\d+/-|-/\d+|\d+/\d+|-)\s+(?P<sp>(?:\*?\d+[\s,]*)+|-)\s*$')
out = []
for i in sel:
    nombre = L[i].strip().split(' Army Selector')[0]
    j = i
    while 'TROOP' not in L[j]: j += 1
    j += 1; filas = []
    while 'Special Rules' not in L[j]:
        l = L[j].strip()
        m = cola.search(' ' + l)
        if m:
            cab = (' ' + l)[:m.start()].strip()
            cab = re.sub(r'(Company)(Infantry)', r'\1 \2', cab)
            ms = [(mm_.start(), t) for t in TIPOS for mm_ in re.finditer(r'\b' + t + r'\b', cab)]
            if not ms: print('SIN TIPO', nombre, cab); j += 1; continue
            k, tipo = max(ms)
            if tipo == 'Chariots': tipo = 'Chariot'; k2 = k + len('Chariots')
            else: k2 = k + len(tipo)
            name = cab[:k].strip() or tipo; att = cab[k2:].strip()
            mm = m['mm']
            mn, mx = (mm.split('/') + [None])[:2] if '/' in mm else (mm, mm)
            filas.append({'nombre': name, 'tipo': tipo, 'ataques': att, 'impactos': m['hits'], 'armadura': m['arm'], 'mando': m['cmd'],
                          'tamano': m['size'], 'coste': None if m['pts'] == '-' else int(m['pts'].lstrip('+')), 'min': None if mn == '-' else int(mn), 'max': None if mx in ('-', None) else int(mx),
                          'especial': None if m['sp'].strip() == '-' else [int(x) for x in re.findall(r'\d+', m['sp'])]})
        elif l and len(l) > 3: print('?? ', nombre, repr(l))
        j += 1
    out.append({'ejercito': nombre, 'unidades': filas})
json.dump(out, open('tablas.json', 'w'), ensure_ascii=False, indent=1)
for r in out:
    print('##', r['ejercito'], len(r['unidades']), [ (u['nombre'], u['tipo'], u['ataques']) for u in r['unidades'] if not u['nombre'] or not u['ataques']])
