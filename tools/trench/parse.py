"""Extrae facciones, variantes, armerías, pertrechos y unidades de los compendios de Trench Crusade
(pdftotext -layout) a JSON."""
import json, re, sys, os

COSTE = r'(\d+)\s?(♛|☼)'
CATS = ['Armas a Distancia', 'Armas Cuerpo a Cuerpo', 'Granadas', 'Escudos', 'Armaduras', 'Equipo']
RE_UNIDAD = re.compile(r'^(?:(\d+)-(\d+) |(\d+) )?(.+?) \[(.+?)\] – Coste: (?:' + COSTE + r'|(.+))$')
RE_ITEM = re.compile(r'^(.+?) \[([^\]]+)\](?: \| (.+))?$')
RE_PODER = re.compile(r'^(.+?) \[([^\]]+)\] \|(?: (\d+) ?(♛|☼) \|)? (Hechizo|Capacidad)(.*)$')


def limpiar(texto):
    lineas = texto.split('\n')
    # fin: equivalencias
    fin = max((i for i, l in enumerate(lineas) if l.startswith('Equivalencias español-inglés')), default=len(lineas))
    ini = max((i for i, l in enumerate(lineas[:fin]) if re.search(r'\.{6,}', l)), default=0) + 1
    out = []
    global CABECERAS
    cab = ''
    for l in lineas[ini:fin]:
        if l.startswith('\f'):
            cab = l.strip()
            out.append('\x00' + cab)
            continue  # cabecera de página
        if re.fullmatch(r'\s*\d+\s*', l):
            continue
        out.append(l.rstrip().replace('\u2010', '-'))
    # une palabras partidas «‐» al final de línea
    res = []
    for l in out:
        if res and res[-1].endswith('‐'):
            # continúa la palabra en la línea siguiente
            res[-1] = res[-1][:-1] + l.lstrip()
        else:
            res.append(l)
    return res


def ind(l):
    return len(l) - len(l.lstrip())


CAB = []


def unir_titulos(ls0):
    """Une cabeceras partidas en dos líneas (col 0 con '[' sin ']'). Guarda en CAB la cabecera de página de cada línea."""
    ls, cabs, c = [], [], ''
    for l in ls0:
        if l.startswith('\x00'):
            c = l[1:]; continue
        ls.append(l); cabs.append(c)
    out = []
    i = 0
    while i < len(ls):
        l = ls[i]
        if ind(l) == 0 and l.rstrip().endswith('–') and '[' in l and i + 1 < len(ls) and ls[i + 1].startswith('Coste:'):
            out.append(l.rstrip() + ' ' + ls[i + 1].strip()); CAB.append(cabs[i]); i += 2; continue
        if ind(l) == 0 and l.rstrip().endswith('– Coste:') and i + 1 < len(ls):
            out.append(l.rstrip() + ' ' + ls[i + 1].strip()); CAB.append(cabs[i]); i += 2; continue
        if ind(l) == 0 and l.count('[') > l.count(']') and i + 1 < len(ls) and ind(ls[i + 1]) == 0:
            out.append(l + ' ' + ls[i + 1].strip()); CAB.append(cabs[i]); i += 2; continue
        if RE_UNIDAD.match(l) is None and ind(l) == 0 and '– Coste' not in l and i + 1 < len(ls) and ls[i + 1].startswith(('– Coste', '] – Coste')):
            out.append(l + ' ' + ls[i + 1].strip()); CAB.append(cabs[i]); i += 2; continue
        if ind(l) == 0 and re.match(r'^[^\[]+ \[[^\]]+\]$', l) and out and ind(out[-1]) == 0 and out[-1].strip() and '[' not in out[-1] \
                and len(out[-1]) < 60 and not out[-1].rstrip().endswith(('.', ':')) and (len(out) < 2 or not out[-2].strip()):
            out[-1] = out[-1] + ' ' + l.strip(); i += 1; continue
        out.append(l); CAB.append(cabs[i]); i += 1
    return out


def coste(s):
    m = re.search(COSTE, s)
    return (int(m.group(1)), 'g' if m.group(2) == '☼' else 'd') if m else (None, None)


def parrafos(bloque):
    """Convierte líneas en párrafos; viñetas • y ◦ separan."""
    ps = []
    for l in bloque:
        s = l.strip()
        if not s:
            if ps and ps[-1] != '': ps.append('')
            continue
        if ind(l) == 0 and re.match(r'^[A-ZÁÉÍÓÚÑ][^:•]{2,70} \[[^\]]+\](?: \([^)]*\))?:', s):
            ps.append('• ' + s)
        elif s.startswith(('•', '◦')) or not ps or ps[-1] == '':
            ps.append(s)
        else:
            ps[-1] += ' ' + s
    return [p for p in ps if p]


def viñetas(ps):
    """[título, texto] de cada viñeta «• Título [EN]: texto». Sub-viñetas ◦ se añaden al texto."""
    out = []
    for p in ps:
        if p.startswith('•'):
            s = p[1:].strip()
            m = re.match(r'^(.+?)(?: \[[^\]]+\])?(?: \(([^)]*)\))?: (.*)$', s)
            if m and len(m.group(1)) < 70:
                out.append([m.group(1) + (f' ({m.group(2)})' if m.group(2) else ''), m.group(3)])
            else:
                out.append(['', s])
        elif p.startswith('◦') and out:
            out[-1][1] += '\n• ' + re.sub(r' \[[^\]]+\]', '', p[1:].strip())
        elif out:
            out[-1][1] += '\n' + p
        else:
            out.append(['', p])
    return out


def tabla_armeria(ls, i):
    """Lee filas de armería desde ls[i]; devuelve (items, i_final)."""
    items = []
    cat = None
    while i < len(ls):
        l = ls[i]
        s = l.strip()
        if not s:
            i += 1; continue
        if ind(l) == 0 and s in CATS + ['Armas a Distancia de Anacoreta', 'Pertrechos de Anacoreta'] or (ind(l) == 0 and not re.search(COSTE + r'$', s) and len(s) < 60 and s.startswith(('Armas', 'Pertrechos de', 'Mejoras', 'Equipo'))) and not s.endswith('.'):
            cat = s; i += 1; continue
        if ind(l) >= 1 and ind(l) <= 3 and cat:
            partes = re.split(r'\s{2,}', s)
            c, mon = coste(partes[-1])
            if c is None:
                # puede ser una fila cuya columna de coste está en la línea siguiente
                break
            nombre = partes[0]
            restr = ' '.join(partes[1:-1])
            # continuaciones
            j = i + 1
            while j < len(ls) and ls[j].strip() and ind(ls[j]) >= 1 and not re.search(COSTE + r'$', ls[j].strip()) and (ind(ls[j]) > 3 or not re.search(r'\[', ls[j])):
                t = ls[j].strip()
                if ind(ls[j]) <= 3 and nombre.count('[') > nombre.count(']'):
                    nombre += ' ' + t
                elif ind(ls[j]) > 40:
                    restr += ('' if restr.endswith('-') else ' ') + t
                else:
                    nombre += ' ' + t
                j += 1
            exclusivo = nombre.startswith(('•', '+'))
            nombre = nombre.lstrip('•+ ').strip()
            m = re.match(r'^(.+?) \[(.+)\]$', nombre)
            es, en = (m.group(1), m.group(2)) if m else (nombre, '')
            items.append({'cat': cat, 'nombre': es, 'en': en, 'coste': c, 'moneda': mon, 'restr': restr.strip(), 'exclusivo': exclusivo})
            i = j; continue
        break
    return items, i


def bloque_item(ls, i):
    """Pertrecho con su tabla Tipo/Alcance/Palabras Clave. ls[i] es la cabecera."""
    m = RE_ITEM.match(ls[i].strip())
    nombre, en, extra = m.group(1), m.group(2), m.group(3) or ''
    c, mon = coste(extra)
    desc, j = [], i + 1
    while j < len(ls) and not re.match(r'^\s*Tipo\s{2,}Alcance', ls[j]):
        if ind(ls[j]) == 0 and RE_ITEM.match(ls[j].strip()) and ('|' in ls[j] or j > i + 6):
            return None, i + 1
        desc.append(ls[j]); j += 1
        if j - i > 25: return None, i + 1
    if j >= len(ls): return None, i + 1
    # fila(s) de la tabla: columnas según la cabecera
    cabl = ls[j]
    c_alc = cabl.index('Alcance'); c_cla = cabl.index('Palabras Clave')
    j += 1
    filas = []
    while j < len(ls) and ls[j].strip() and not ls[j].strip().startswith('•'):
        if ind(ls[j]) == 0 and filas: break
        filas.append(ls[j]); j += 1
    col = {'t': '', 'a': '', 'c': ''}
    for f in filas:
        for m2 in re.finditer(r'\S+(?: \S+)*', f):
            x = m2.group(0); p0 = m2.start()
            k_ = 'c' if p0 >= c_cla - 2 else 'a' if p0 >= c_alc - 2 else 't'
            col[k_] += ('' if col[k_].endswith('-') or not col[k_] else ' ') + x
    tipo, alcance, claves = col['t'], col['a'], col['c']
    # reglas: viñetas o párrafo hasta la siguiente cabecera
    reglas, k = [], j
    while k < len(ls):
        l = ls[k]
        if ind(l) == 0 and l.strip() and (RE_ITEM.match(l.strip()) or RE_UNIDAD.match(l.strip()) or not l.strip().startswith(('Cuando', 'Si ', 'Un', 'La', 'El', 'Las', 'Los', 'Este', 'Esta'))):
            break
        if ind(l) == 0 and l.strip() and reglas == [] and not any(x.strip() for x in ls[j:k]) and False:
            break
        if ind(l) >= 2 and not l.strip().startswith(('•', '◦')) and ind(l) < 4 and k > j and ls[k - 1].strip() == '' and not reglas:
            break
        reglas.append(l); k += 1
    # recorta citas de trasfondo al final (líneas muy indentadas tras un vacío)
    return {
        'nombre': nombre, 'en': en, 'coste': c, 'moneda': mon,
        'restr': re.sub(COSTE, '', extra).strip(' |'),
        'desc': ' '.join(x.strip() for x in desc if x.strip()),
        'tipo': tipo.strip(), 'alcance': alcance.strip(), 'claves': re.sub(r'([A-ZÁÉÍÓÚÑ])-([A-ZÁÉÍÓÚÑ])', r'\1\2', re.sub(r'\s+', ' ', claves).strip()),
        'reglas': viñetas(parrafos(reglas)),
    }, k


def bloque_poder(ls, i):
    s = ls[i].strip()
    j = i + 1
    # la cabecera puede seguir en la línea siguiente
    if s.endswith('|') or (j < len(ls) and ind(ls[j]) == 0 and ls[j].strip() and len(ls[j].strip()) < 40 and not ls[j].strip().endswith('.')):
        s += ' ' + ls[j].strip(); j += 1
    if s.endswith('Límite:') and j < len(ls):
        s += ' ' + ls[j].strip().split()[0]; ls[j] = ' '.join(ls[j].strip().split()[1:]) or ''
        j += 1 if not ls[j] else 0
    m = RE_PODER.match(s)
    resto = m.group(6).strip(' |')
    tx = []
    while j < len(ls):
        t = ls[j].strip()
        if ind(ls[j]) == 0 and t and (RE_ITEM.match(t) or RE_UNIDAD.match(t) or t.startswith(('Entradas de Banda', 'Reglas', 'Armería', 'Poderes Goéticos', 'Lista de Poderes', 'Reclutamiento', 'CUALQUIER', 'SOLO'))):
            break
        tx.append(ls[j]); j += 1
    coste_ = (m.group(3) + ' ' + m.group(4)) if m.group(3) else ''
    hech = re.match(r'\((Coste [^)]*)\)\s*\|?\s*(.*)', resto)
    return {'nombre': m.group(1), 'en': m.group(2), 'coste': int(m.group(3)) if m.group(3) else 0, 'moneda': 'g' if m.group(4) == '☼' else 'd',
            'clase': m.group(5) + (' (' + hech.group(1) + ')' if hech else ''), 'restr': (hech.group(2) if hech else resto).strip(' |'),
            'texto': viñetas(parrafos(tx))}, j


def perfil(ls, i):
    """ls[i] es la cabecera Movimiento/A Distancia/...; devuelve dict."""
    cab = re.split(r'\s{2,}', ls[i].strip())
    j = i + 1
    while not ls[j].strip(): j += 1
    vals = re.split(r'\s{2,}', ls[j].strip())
    d = dict(zip(cab, vals))
    return {'mov': d.get('Movimiento', ''), 'dist': d.get('A Distancia', ''), 'cac': d.get('Cuerpo a Cuerpo', ''),
            'arm': d.get('Armadura', ''), 'peana': d.get('Peana', ''), 'otros': {k: v for k, v in d.items() if k not in ('Movimiento', 'A Distancia', 'Cuerpo a Cuerpo', 'Armadura', 'Peana')}}, j + 1


def unidad(ls, i):
    m = RE_UNIDAD.match(ls[i].strip())
    mn, mx, fijo, nombre, en = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
    c, mon = (int(m.group(6)), 'g' if m.group(7) == '☼' else 'd') if m.group(6) else (None, None)
    u = {'nombre': nombre, 'en': en, 'min': int(fijo or mn or 0), 'max': int(fijo or mx) if (fijo or mx) else None,
         'coste': c, 'moneda': mon, 'costeTexto': m.group(8) or ''}
    j = i + 1
    desc = []
    while j < len(ls) and not re.match(r'^\s*Movimiento\s{2,}', ls[j]):
        desc.append(ls[j]); j += 1
    u['desc'] = parrafos(desc)
    p, j = perfil(ls, j)
    u.update(p)
    # resto hasta la siguiente unidad o sección
    resto = []
    while j < len(ls):
        s = ls[j].strip()
        if ind(ls[j]) == 0 and (RE_UNIDAD.match(s) or RE_PODER.match(s) or (s.endswith('|') and '[' in s) or s.startswith(('Entradas de Banda', 'Reglas especiales', 'Reglas Especiales', 'Armería y Pertrechos', 'Unidades especiales', 'Listas de Ejemplo', 'Guía de montaje', 'Registro de cambios', 'Cambios respecto', 'Cepas'))):
            break
        resto.append(ls[j]); j += 1
    # separa Pertrechos / Capacidades / Palabras Clave / objetos
    txt = resto
    sec, cur = {}, None
    k = 0
    objetos = []
    while k < len(txt):
        l = txt[k]; s = l.strip()
        if ind(l) == 0 and s.startswith('Pertrechos:'):
            cur = 'pertrechos'; sec[cur] = [s[len('Pertrechos:'):]]
        elif ind(l) == 0 and s.startswith('Poderes:'):
            cur = 'poderes'; sec[cur] = [s[len('Poderes:'):]]
        elif ind(l) == 0 and s.startswith('Capacidades:'):
            cur = 'capacidades'; sec[cur] = [s[len('Capacidades:'):]]
        elif ind(l) == 0 and s.startswith('Palabras Clave:'):
            cur = 'claves'; sec[cur] = [s[len('Palabras Clave:'):]]
        elif ind(l) == 0 and RE_ITEM.match(s) and cur == 'claves':
            o, k2 = bloque_item(txt, k)
            if o:
                objetos.append(o); k = k2; continue
            cur = None
        elif cur == 'claves' and s and (ind(l) > 0 or len(sec['claves']) > 2):
            cur = None
        elif cur:
            sec[cur].append(l)
        k += 1
    u['pertrechos'] = ' '.join(x.strip() for x in sec.get('pertrechos', []) if x.strip())
    u['poderes'] = ' '.join(x.strip() for x in sec.get('poderes', []) if x.strip())
    u['capacidades'] = viñetas(parrafos(sec.get('capacidades', [])))
    u['claves'] = ' '.join(x.strip() for x in sec.get('claves', []) if x.strip())
    u['objetos'] = objetos
    return u, j


def analizar(ruta):
    CAB.clear()
    ls = unir_titulos(limpiar(open(ruta).read()))
    titulo = None
    grupos = []  # [{nombre, en, reglas, armeria, pertrechos, unidades, texto}]
    actual = None
    ultimo_titulo = None  # última cabecera «Nombre [EN]» de col 0
    i = 0
    estado = None
    while i < len(ls):
        l = ls[i]; s = l.strip()
        if ind(l) == 0 and s:
            if actual is not None and (RE_PODER.match(s) or (s.endswith('|') and RE_PODER.match(s + ' ' + ls[i + 1].strip()))):
                p_, i = bloque_poder(ls, i); actual.setdefault('poderes', []).append(p_); continue
            mu = RE_UNIDAD.match(s)
            if mu and actual is not None:
                u, i = unidad(ls, i); actual['unidades'].append(u); continue
            if (s.startswith(('Reglas especiales', 'Reglas Especiales')) and not s.startswith('Reglas Especiales:')) or s == 'Reclutamiento de la Variante de Banda':
                if actual is None or actual['unidades'] or actual['armeria'] or actual['reglas']:
                    t = ('', '')
                    mb = re.match(r'^(.+?) \[([^\]]+)\]$', CAB[i])
                    if mb: t = (mb.group(1), mb.group(2))
                    if actual is not None and t[0] == actual['nombre']:
                        pass
                    else:
                        actual = {'nombre': re.sub(r'^Variante de Banda: (el |la |los |las )?', '', t[0]), 'en': t[1], 'reglas': [], 'armeria': [], 'pertrechos': [], 'unidades': [], 'crear': ''}
                        grupos.append(actual)
                estado = 'reclutamiento' if s.startswith('Reclutamiento') else 'reglas'; i += 1; continue
            if s.startswith('Reglas Especiales:'):
                if actual is None:
                    actual = {'nombre': ultimo_titulo[0] if ultimo_titulo else '', 'en': ultimo_titulo[1] if ultimo_titulo else '', 'reglas': [], 'armeria': [], 'pertrechos': [], 'unidades': [], 'crear': ''}
                    grupos.append(actual)
                actual['reglas'].append(['', s[len('Reglas Especiales:'):].strip()])
                estado = None; i += 1; continue
            if s == 'Crear una Banda':
                if actual is None:
                    actual = {'nombre': ultimo_titulo[0] if ultimo_titulo else '', 'en': ultimo_titulo[1] if ultimo_titulo else '', 'reglas': [], 'armeria': [], 'pertrechos': [], 'unidades': [], 'crear': ''}
                    grupos.append(actual)
                j = i + 1; t = []
                while j < len(ls) and not (ind(ls[j]) == 0 and ls[j].strip().startswith(('Reglas', 'Tablas', 'Aflicci'))):
                    t.append(ls[j]); j += 1
                actual['crear'] = ' '.join(x.strip() for x in t if x.strip())
                i = j; continue
            if s in CATS or s.startswith(('Armas a Distancia', 'Pertrechos de Anacoreta')):
                if actual is not None:
                    its, i2 = tabla_armeria(ls, i)
                    if its:
                        actual['armeria'] += its; i = i2; continue
            if RE_ITEM.match(s) and actual is not None and ('|' in s or estado == 'pertrechos'):
                o, i2 = bloque_item(ls, i)
                if o:
                    actual['pertrechos'].append(o); i = i2; continue
            if s.startswith(('Armería y Pertrechos', 'Tablas de Armería')) or s.startswith('Pertrechos d'):
                estado = 'pertrechos'; i += 1; continue
            m = re.match(r'^([^|]+?) \[([^\]]+)\]$', s)
            if m and not RE_UNIDAD.match(s):
                ultimo_titulo = (m.group(1), m.group(2))
                if estado == 'reglas': estado = None
            if s.startswith(('Entradas de Banda', 'Unidades especiales', 'Listas de Ejemplo', 'Guía de montaje', 'Cepas', 'Registro', 'Cambios respecto', 'Puntos fuertes', 'Puntos débiles')):
                estado = 'otro' if not s.startswith(('Entradas', 'Unidades')) else 'unidades'
            if estado == 'reglas' and actual is not None and s and not s.startswith('A una Banda'):
                pass
        if estado in ('reglas', 'reclutamiento') and actual is not None:
            j = i; bl = []
            while j < len(ls) and not (ind(ls[j]) == 0 and ls[j].strip() and (ls[j].strip().startswith(('Armería', 'Tablas', 'Entradas', 'Listas', 'Unidades', 'Reglas especiales', 'Reglas Especiales', 'Poderes Goéticos', 'Reclutamiento')) or RE_UNIDAD.match(ls[j].strip()) or RE_PODER.match(ls[j].strip()) or (re.match(r'^.+ \[[^\]]+\]$', ls[j].strip()) and j > i + 1 and not ls[j].strip().startswith('•')))):
                bl.append(ls[j]); j += 1
            if estado == 'reclutamiento':
                actual['reclutamiento'] = actual.get('reclutamiento', []) + [p for p in parrafos(bl)]
            else:
                actual['reglas'] += [r for r in viñetas(parrafos(bl)) if r[0] or len(r[1]) > 40]
            estado = None; i = j; continue
        i += 1
    return grupos


if __name__ == '__main__':
    for ruta in sys.argv[1:]:
        g = analizar(ruta)
        print('===', os.path.basename(ruta))
        for x in g:
            print(f"  {x['nombre']} [{x['en']}] reglas={len(x['reglas'])} armeria={len(x['armeria'])} pertrechos={len(x['pertrechos'])} unidades={[ (u['nombre'],u['coste'],u['moneda']) for u in x['unidades']]}")
        def arreglar(x):
            if isinstance(x, str): return re.sub(r'([A-ZÁÉÍÓÚÑ])- ([A-ZÁÉÍÓÚÑ])', r'\1\2', re.sub(r'([a-záéíóúüñA-Z])- ([a-záéíóúüñ])', r'\1\2', x))
            if isinstance(x, list): return [arreglar(y) for y in x]
            if isinstance(x, dict): return {k: arreglar(v) for k, v in x.items()}
            return x
        g = arreglar(g)
        json.dump(g, open('/tmp/tc/' + os.path.basename(ruta).replace('.txt', '.json'), 'w'), ensure_ascii=False, indent=1)
