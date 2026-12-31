"""Genera src/data/trench a partir de los compendios de Trench Crusade en castellano (ya analizados por parse.py)
y del reglamento (perfiles estándar de los Pertrechos)."""
import json, os, re, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(AQUI))
TMP = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tc'
SALIDA = os.path.join(REPO, 'src', 'data', 'trench')
AJ = json.load(open(os.path.join(AQUI, 'ajustes.json')))

FACCIONES = [
    # id, archivo, clave de facción, alineamiento, ids de variantes (en orden)
    ('peregrinos', 'Peregrinos_de_las_Trincheras', 'PEREGRINO', 'Fiel', ['cabalgata', 'san-metodio']),
    ('procesion', 'Procesio_n_de_la_Sagrada_Afliccio_n', 'PEREGRINO', 'Fiel', ['san-lazaro', 'rebano-bendito']),
    ('prusia', 'Estado_Libre_de_Prusia', 'NUEVA ANTIOQUÍA', 'Fiel', []),
    ('sultanato', 'El_Sultanato_de_la_Muralla_de_Hierro', 'SULTANATO', 'Fiel', ['alamut', 'defensores', 'casa-sabiduria']),
    ('legiones', 'Legiones_Herejes', 'HEREJE', 'Caído', ['fantasmas', 'avaricia']),
    ('incursores', 'Incursores_Navales_Herejes', 'HEREJE', 'Caído', ['coro-ahogado', 'banco-leviatan']),
    ('corte', 'La_Corte_de_la_Serpiente_de_Siete_Cabezas', 'LA CORTE', 'Caído', ['soberbia', 'avaricia', 'lujuria', 'envidia', 'gula', 'ira', 'pereza']),
    ('grial', 'El_Culto_del_Grial_Negro', 'GRIAL NEGRO', 'Caído', ['canto-funebre']),
    ('nueva-antioquia', 'Nueva_Antioquia', 'NUEVA ANTIOQUÍA', 'Fiel', ['abisinia', 'estados-pontificios', 'eire', 'alba']),
]
EXTRA_VARIANTES = {'grial': [('gran-hambruna', 'La_Gran_Hambruna')], 'nueva-antioquia': [('brigada-roja', 'La_Brigada_Roja')]}
NOMBRES_EXTRA = {'gran-hambruna': ('La Gran Hambruna', 'The Great Hunger'), 'brigada-roja': ('La Brigada Roja', 'The Red Brigade')}


def limpia(x):
    if isinstance(x, str):
        x = re.sub(r'([A-Za-zÁÉÍÓÚÑáéíóúüñ])[‐-] ([a-záéíóúüñ])', r'\1\2', x)
        x = re.sub(r'([A-ZÁÉÍÓÚÑ])[‐-] ?([A-ZÁÉÍÓÚÑ])', r'\1\2', x)
        return x.replace('‐', '-')
    if isinstance(x, list): return [limpia(y) for y in x]
    if isinstance(x, dict): return {k: limpia(v) for k, v in x.items()}
    return x


def estipulaciones(restr):
    """Límite, Solo X, Tocado, Enganche de Bayoneta, Combo de Escudo."""
    e = {}
    m = re.search(r'Límite: ?(\d+)', restr)
    if m: e['limite'] = int(m.group(1))
    restr = re.sub(r'([a-záéíóúñ])-([a-záéíóúñ]{2,})', r'\1\2', restr)
    restr = restr.replace('Solo miniaturas que lleven Armadura Mecánica', 'Solo ÉLITE e Infantería Pesada Mecanizada')
    m = re.search(r'Solo ([^,]+?)(?:,|$)', restr)
    if m: e['solo'] = [s.strip() for s in re.split(r' y | e |, ', m.group(1)) if s.strip()]
    if 'Tocado' in restr: e['tocado'] = True
    if 'Enganche de Bayoneta' in restr: e['bayoneta'] = True
    if 'Combo de Escudo' in restr: e['comboEscudo'] = True
    return e


def cat_de(o):
    t = (o.get('tipo') or '').lower()
    if 'granada' in t: return 'Granadas'
    if 'armadura' in t: return 'Armaduras'
    if 'escudo' in t: return 'Escudos'
    if 'mano' in t: return 'Armas Cuerpo a Cuerpo' if o.get('alcance', '').strip() in ('C/C', '') else 'Armas a Distancia'
    return 'Equipo'


def item_armeria(a):
    x = {'nombre': a['nombre'], 'en': a['en'], 'cat': a['cat'], 'coste': a['coste'], 'moneda': a['moneda'], 'restr': re.sub(r'([a-záéíóúñ])-([a-záéíóúñ]{2,})', r'\1\2', a['restr'])}
    x.update(estipulaciones(a['restr']))
    return x


def perfil_item(o):
    return {'nombre': o['nombre'], 'en': o.get('en', ''), 'tipo': o.get('tipo', ''), 'alcance': o.get('alcance', ''),
            'claves': o.get('claves', ''), 'reglas': [r for r in o.get('reglas', []) if r[0] or r[1]]}


ESTANDAR = {}
PRECIO = re.compile(r'\((\d+) ?(♛|☼)\)$')


def mejoras_de_unidad(u):
    """Opciones de pago de una unidad: sub-viñetas «Nombre (N ♛)» o capacidades «con un coste de N ♛»,
    y objetos propios sin precio que el texto de Pertrechos vende («… por N ♛»)."""
    out = []
    for t, x in u['capacidades']:
        subs = re.findall(r'\n• ([^:\n]+?) \((\d+) ?(♛|☼)\)(?: \([^)]*\))?: ([^\n]+)', x)
        for n, c, m, tx in subs:
            out.append({'nombre': n.strip(), 'coste': int(c), 'moneda': 'g' if m == '☼' else 'd', 'texto': tx.strip()})
        if not subs:
            m2 = re.search(r'con un coste(?: adicional)? de \+?(\d+) ?(♛|☼)', x)
            if m2 and t:
                out.append({'nombre': t, 'coste': int(m2.group(1)), 'moneda': 'g' if m2.group(2) == '☼' else 'd', 'texto': x.split('\n')[0]})
    for o in u['objetos']:
        if o['coste'] is None:
            m3 = re.search(re.escape(o['nombre']) + r'[^.]{0,40}? (?:por|con un coste(?: modificado)? de) (\d+) ?(♛|☼)', u['pertrechos'])
            if m3:
                o['coste'] = int(m3.group(1)); o['moneda'] = 'g' if m3.group(2) == '☼' else 'd'
    return out


def unidad(u, fac=None):
    claves = re.split(r' ◦ | \(N\. del T', u['claves'])[0].strip()
    x = {'nombre': u['nombre'], 'en': u['en'], 'min': u['min'], 'max': u['max'], 'coste': u['coste'], 'moneda': u['moneda'],
         'mov': u['mov'], 'dist': u['dist'], 'cac': u['cac'], 'arm': re.sub(r'\s*\(▸.*$', '', u['arm']), 'peana': u['peana'],
         'desc': u['desc'][0] if u['desc'] else '', 'pertrechos': u['pertrechos'], 'poderes': u.get('poderes', ''),
         'capacidades': [c for c in u['capacidades'] if c[0] or c[1].strip(' .').lower() not in ('ninguna', '')], 'claves': claves}
    m_f = re.search(r'siempre (?:tiene|lleva) (.+?)(?: \(▸|\.|$)', u['pertrechos'])
    if m_f:
        fijos = [re.sub(r'^(?:un|una|unos|unas|el|la|los|las) ', '', x.strip()) for x in re.split(r', | y ', m_f.group(1))]
        propios_n = {o['nombre'] for o in u['objetos']}
        fijos = [re.sub(r' con (?:la Palabra Clave|Munición).*$', '', x) for x in fijos]
        fijos = [x for x in fijos if x and x[0].isupper() and x not in propios_n and len(x) < 40 and 'coste' not in x]
        if fijos: x['fijos'] = fijos
    mej = mejoras_de_unidad(u)
    m_c = re.match(r'(\d+) ?(?:/|o) ?(\d+) ?♛', u.get('costeTexto') or '')
    if x['coste'] is None and m_c:
        x['coste'], x['moneda'] = int(m_c.group(1)), 'd'
        mej.insert(0, {'nombre': 'Armadura Mecánica (en lugar de Armadura Reforzada)', 'coste': int(m_c.group(2)) - int(m_c.group(1)), 'moneda': 'd',
                       'texto': 'Lleva Armadura Mecánica (-3) en lugar de Armadura Reforzada (-2).'})
    if mej: x['mejoras'] = mej
    m_r = re.search(r'con una? ([A-ZÁÉÍÓÚ][^(]+?) (?:\(▸[^)]*\) )?por un coste reducido de (\d+) ?♛', u['pertrechos'])
    if m_r:
        est = ESTANDAR.get(m_r.group(1), {})
        u['objetos'] = u['objetos'] + [{**est, 'nombre': f'{m_r.group(1)} (coste reducido)', 'en': est.get('en', ''), 'coste': int(m_r.group(2)), 'moneda': 'd',
                                        'tipo': est.get('tipo', ''), 'alcance': est.get('alcance', ''), 'claves': est.get('claves', ''), 'reglas': est.get('reglas', [])}]
    propios = [perfil_item(o) | ({'coste': o['coste'], 'moneda': o['moneda']} if o['coste'] is not None else {}) for o in u['objetos']]
    if propios: x['propios'] = propios
    # «no puede tener ningún otro Pertrecho» → sin armería
    if re.search(r'[Nn]o puede tener (?:ningún )?(?:otro|otros) Pertrecho|[Nn]o puede tener Pertrechos', u['pertrechos']): x['sinArmeria'] = True
    if re.search(r'^(?:un|una|los|las) .*? siempre (?:tiene|lleva)', u['pertrechos']) and 'Mercenari' in (fac or ''):
        x['sinArmeria'] = True
    return x


def poder(p):
    x = {'nombre': p['nombre'], 'en': p['en'], 'coste': p['coste'], 'moneda': p['moneda'], 'clase': p['clase'], 'restr': p['restr'],
         'texto': p['texto']}
    x.update(estipulaciones(p['restr']))
    return x


def mejoras_globales(nombre_txt, titulo):
    """Cepas (Grial, Hambruna): viñetas «Nombre [EN] (N ♛): texto» de la sección `titulo`."""
    t = open(os.path.join(TMP, nombre_txt + '.txt')).read()
    i = t.find('\n' + titulo + '\n')
    if i < 0: return []
    bloque = t[i:i + 12000]
    out = []
    for m in re.finditer(r'\n  • ([^\n\[]+?) \[[^\]\n]+\] \((\d+) ?(♛|☼)\): (.+?)(?=\n  • |\n[A-ZÁÉÍÓÚ][^\n]*\n|\Z)', bloque, re.S):
        out.append({'nombre': m.group(1), 'coste': int(m.group(2)), 'moneda': 'g' if m.group(3) == '☼' else 'd',
                    'texto': re.sub(r'\s+', ' ', re.sub(r'‐\n\s*', '', m.group(4))).strip()})
    for m in re.finditer(r'\n([A-ZÁÉÍÓÚ][^\n\[|]+?) \[[^\]\n]+\] \| (\d+) ?(♛|☼)(?: \| ([^\n]+))?\n(.+?)(?=\n[A-ZÁÉÍÓÚ][^\n]*\[[^\n]*\] \||\n[A-ZÁÉÍÓÚ][a-záéíóú ]+\n\n|\x0c|\Z)', bloque, re.S):
        x = {'nombre': m.group(1).strip(), 'coste': int(m.group(2)), 'moneda': 'g' if m.group(3) == '☼' else 'd',
             'texto': re.sub(r'\s+', ' ', re.sub(r'‐\n\s*', '', m.group(5))).strip()}
        x.update(estipulaciones(m.group(4) or '')); x['restr'] = (m.group(4) or '').strip()
        out.append(x)
    return out


def reclutamiento(paras, base_unidades):
    """«• 0-3 Caballeros Infernales: …» → límites y exclusiones."""
    lim, vistos, notas = {}, set(), []
    nombres = {u['nombre']: u for u in base_unidades}
    sing = {re.sub(r'(es|s)$', '', n): n for n in nombres}
    for p in paras:
        m = re.match(r'^• (\d+)(?:-(\d+)|(\+))? ([^:]+?)(?::|$)(.*)', p)
        if not m: continue
        mn, mx, mas, nombre, resto = int(m.group(1)), m.group(2), m.group(3), m.group(4).strip(), m.group(5).strip()
        n = nombres.get(nombre) and nombre or sing.get(re.sub(r'(es|s)$', '', nombre))
        if not n:
            notas.append([nombre, resto]); continue
        vistos.add(n)
        lim[n] = [mn if (mx or mas) else mn, int(mx) if mx else (None if mas else mn)]
        if resto: notas.append([n, resto])
    excl = [n for n in nombres if n not in vistos]
    return lim, excl, notas


def armeria_de(grupo):
    return [item_armeria(a) for a in grupo['armeria']]


os.makedirs(os.path.join(SALIDA, 'facciones'), exist_ok=True)
estandar = limpia(json.load(open(os.path.join(TMP, 'estandar.json'))))
ESTANDAR.update({o['nombre']: o for o in estandar})
json.dump([perfil_item(o) | {'cat': o['cat']} for o in estandar], open(os.path.join(SALIDA, 'pertrechos.json'), 'w'), ensure_ascii=False, indent=1)

indice = []
SOBERBIA = [  # la lista de reclutamiento de la Soberbia no se lee bien del PDF
    '• 0-1 Pretor: debe incluir un Pretor o un Hechicero, y puede incluir a ambos. Tienen la capacidad Superior.',
    '• 0-1 Hechicero: debe incluir un Pretor o un Hechicero, y puede incluir a ambos. Tienen la capacidad Superior.',
    '• 0-3 Caballeros Infernales', '• 0-1 Cazador del Sendero de la Mano Izquierda',
    '• 0+ Desdichados de la Corte: el número de miniaturas DEMONÍACO debe superar al de Desdichados de la Corte.',
    '• 0-3 Langostas del Pozo', '• 0+ Demonios del Yugo: sin Bozal de Contención tienen ANULA MIEDO y la capacidad Soberbio.',
    '• 0-1 Santo Profanado: puede tener Bandera de Tropa y Luz Gloriosa, y sustituir su armadura por el Manto del Lucero del Alba.',
]
for fid, archivo, clave, alin, vids in FACCIONES:
    gs = limpia(json.load(open(os.path.join(TMP, archivo + '.json'))))
    base, vars_ = gs[0], gs[1:]
    f = {'id': fid, 'nombre': base['nombre'], 'en': base['en'], 'clave': clave, 'alineamiento': alin, 'crear': base.get('crear', ''),
         'reglas': base['reglas'], 'armeria': armeria_de(base), 'propios': [perfil_item(o) for o in base['pertrechos']],
         'unidades': [unidad(u) for u in base['unidades']], 'poderes': [poder(p) for p in base.get('poderes', [])], 'variantes': []}
    cep = mejoras_globales(archivo, 'Cepas del Grial [Grail Strains]') if fid == 'grial' else []
    if cep: f['mejoras'] = cep
    lista_vars = list(zip(vids, vars_))
    for vid, arch in EXTRA_VARIANTES.get(fid, []):
        g = limpia(json.load(open(os.path.join(TMP, arch + '.json'))))[0]
        g['nombre'], g['en'] = NOMBRES_EXTRA[vid]
        lista_vars.append((vid, g))
    assert len(lista_vars) == len(vids) + len(EXTRA_VARIANTES.get(fid, [])), (fid, [v['nombre'] for v in vars_])
    for vid, g in lista_vars:
        aj = AJ.get(fid, {}).get(vid, {})
        reglas = [r for r in g['reglas'] if not PRECIO.search(r[0])]
        mejoras = [{'nombre': PRECIO.sub('', r[0]).strip(), 'coste': int(PRECIO.search(r[0]).group(1)),
                    'moneda': 'g' if PRECIO.search(r[0]).group(2) == '☼' else 'd', 'texto': r[1]} for r in g['reglas'] if PRECIO.search(r[0])]
        for t, x in reglas:
            for n, c, mo, tx in re.findall(r'\n• ([^:\n]+?) \((\d+) ?(♛|☼)\)(?: \([^)]*\))?: ([^\n]+)', x):
                mejoras.append({'nombre': n.strip(), 'coste': int(c), 'moneda': 'g' if mo == '☼' else 'd', 'texto': tx.strip()})
        if vid == 'gran-hambruna':
            mejoras += mejoras_globales('La_Gran_Hambruna', 'Cepas de la Gran Hambruna')
        mejoras += aj.get('mejoras', [])
        vistos_m = set(); mejoras = [m for m in mejoras if not (m['nombre'] in vistos_m or vistos_m.add(m['nombre']))]

        arm = armeria_de(g)
        completa = len(arm) >= 20
        # Pertrechos de la variante con precio que no están en su tabla → a la armería
        arm += [item_armeria(x) for x in aj.get('armeriaExtra', [])]
        en_tabla = {a['nombre'] for a in arm}
        for o in g['pertrechos']:
            if o['coste'] is not None and o['nombre'] not in en_tabla:
                arm.append(item_armeria({'nombre': o['nombre'], 'en': o['en'], 'cat': cat_de(o), 'coste': o['coste'], 'moneda': o['moneda'], 'restr': o['restr']}))
        v = {'id': vid, 'nombre': g['nombre'], 'en': g['en'], 'reglas': reglas, 'armeria': arm, 'armeriaCompleta': completa,
             'propios': [perfil_item(o) for o in g['pertrechos']], 'unidades': [unidad(u) for u in g['unidades']],
             'poderes': [poder(p) for p in g.get('poderes', [])]}
        if mejoras: v['mejoras'] = mejoras
        rec = SOBERBIA if vid == 'soberbia' else g.get('reclutamiento')
        if fid == 'corte' and rec:
            lim, excl, notas = reclutamiento(rec, base['unidades'])
            v['limites'], v['excluir'], v['notasReclutamiento'] = lim, excl, notas
        for k in ('excluir', 'limites', 'derivadas', 'prohibidos', 'costes', 'sinMercenarios', 'mercenarios', 'inicio'):
            if k in aj:
                if isinstance(aj[k], dict) and isinstance(v.get(k), dict): v[k] = {**v[k], **aj[k]}
                elif isinstance(aj[k], list) and isinstance(v.get(k), list): v[k] = v[k] + aj[k]
                else: v[k] = aj[k]
        f['variantes'].append(v)
    json.dump(f, open(os.path.join(SALIDA, 'facciones', fid + '.json'), 'w'), ensure_ascii=False, indent=1)
    indice.append({'id': fid, 'nombre': f['nombre'], 'alineamiento': alin, 'variantes': [{'id': v['id'], 'nombre': v['nombre']} for v in f['variantes']]})

# Mercenarios
m = limpia(json.load(open(os.path.join(TMP, 'Mercenarios.json'))))[0]
mercs = []
for u in m['unidades']:
    x = unidad(u, 'Mercenario'); x['sinArmeria'] = True
    d = u['desc'][0] if u['desc'] else ''
    pm = re.search(r'por Bandas ([A-ZÁÉÍÓÚÑ ,y]+?)\.', d)
    x['para'] = [s.strip() for s in re.split(r', | y ', pm.group(1))] if pm else (['*'] if 'cualquier Banda' in d else [])
    x['alineamiento'] = 'Caído' if ' es Caíd' in d else 'Fiel' if ' es Fiel' in d else '*'
    x['desc'] = re.sub(r'^.*?(?:PEREGRINO|QUÍA|SULTANATO|HEREJE|CORTE|NEGRO|Banda\.)\.? ?', '', d, count=1) if pm or '*' in x['para'] else d
    mercs.append(x)
json.dump({'reglas': m['reglas'], 'unidades': mercs}, open(os.path.join(SALIDA, 'mercenarios.json'), 'w'), ensure_ascii=False, indent=1)
json.dump(indice, open(os.path.join(SALIDA, 'indice.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(indice, ensure_ascii=False))
print([(x['nombre'], x['para'], x['alineamiento']) for x in mercs])
