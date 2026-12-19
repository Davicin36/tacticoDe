"""Genera src/data/warmaster a partir de las tablas del Armies v2.26 (inglés, lo más actualizado:
perfiles, costes y límites) y las traducciones de tools/warmaster/es (nombres del PDF en castellano)."""
import json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
TABLAS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'tablas.json')
SALIDA = os.path.join(REPO, 'src', 'data', 'warmaster')
IDS = ["empire", "tomb-kings", "chaos", "orcs", "high-elves", "dwarfs", "skaven", "lizardmen", "bretonnia", "kislev",
       "dark-elves", "daemons", "vampire-counts", "araby", "dogs-of-war", "ogre-kingdoms", "albion", "goblins",
       "witch-hunters", "chaos-dwarfs", "wood-elves", "beastmen", "norse", "cathay", "nippon", "regiments-of-renown"]
TIPOS = {"Infantry": "infanteria", "Cavalry": "caballeria", "Chariot": "carro", "Monster": "monstruo", "Artillery": "artilleria",
         "Machine": "maquina", "General": "general", "Hero": "heroe", "Wizard": "hechicero", "Monstrous Mount": "montura-monstruosa",
         "Chariot Mount": "montura-carro", "Special Mount": "montura-especial", "Special Bonus": "mejora-especial"}
PERSONAJE = {"general": "General", "heroe": "Héroe", "hechicero": "Hechicero"}

tablas = json.load(open(TABLAS))
os.makedirs(os.path.join(SALIDA, 'ejercitos'), exist_ok=True)
indice = []
for id_, tabla in zip(IDS, tablas):
    es = json.load(open(os.path.join(AQUI, 'es', id_ + '.json')))
    assert len(es['unidades']) == len(tabla['unidades']), id_
    nombres = es['unidades']
    unidades = []
    for nombre, u in zip(nombres, tabla['unidades']):
        tipo = TIPOS[u['tipo']]
        x = {"nombre": nombre, "tipo": tipo, "ataques": u['ataques'], "impactos": u['impactos'], "armadura": u['armadura'],
             "mando": u['mando'], "tamano": u['tamano'], "coste": u['coste'], "min": u['min'], "max": u['max'],
             "reglas": [str(n) for n in (u['especial'] or [])]}
        x.update(es.get('ajustes', {}).get(nombre, {}))
        if tipo.startswith('montura') or tipo == 'mejora-especial':
            destinos = es.get('monturas', {}).get(nombre)
            assert destinos, (id_, nombre)
            x["para"] = destinos
        if nombre in es.get('agregados', {}):
            a = es['agregados'][nombre]
            x["agregadoA"] = a if isinstance(a, list) else [a]
        if nombre in es.get('invocadas', []) or u['coste'] is None: x["invocada"] = True
        if nombre in es.get('sinObjetos', []): x["sinObjetos"] = True
        if nombre in es.get('maxEjercito', {}): x["maxEjercito"] = es['maxEjercito'][nombre]
        unidades.append(x)
    todos = {u['nombre'] for u in unidades} | set(PERSONAJE.values()) | {"Infantería"}
    for u in unidades:
        for p in u.get('para', []) + u.get('agregadoA', []):
            assert p in todos, (id_, u['nombre'], p)
    d = {"id": id_, "nombre": es['nombre'], "en": es['en'], "unidades": unidades,
         "reglasEjercito": es.get('reglasEjercito', []), "reglas": es['reglas'], "hechizos": es.get('hechizos', [])}
    for k in ('mejoras', 'maxConjunto', 'rupturaSolo', 'rupturaExcluye', 'rupturaExtra', 'monturasExcluye',
              'aliados', 'cuentaComo', 'incompatibles', 'sinEnanosPerrosDeGuerra'):
        if es.get(k) not in (None, [], {}): d[k] = es[k]
    for k in ('aliados',):
        pass
    json.dump(d, open(os.path.join(SALIDA, 'ejercitos', id_ + '.json'), 'w'), ensure_ascii=False, indent=1)
    if id_ != 'regiments-of-renown':
        indice.append({"id": id_, "nombre": es['nombre']})
indice.sort(key=lambda e: e['nombre'])
json.dump(indice, open(os.path.join(SALIDA, 'indice.json'), 'w'), ensure_ascii=False, indent=1)
json.dump(json.load(open(os.path.join(AQUI, 'objetos.json'))), open(os.path.join(SALIDA, 'objetos.json'), 'w'), ensure_ascii=False, indent=1)
print(len(indice), 'ejércitos')
