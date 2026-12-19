"""Genera src/data/mordheim/*.json a partir de lo leído en Mordheim_Definivo.pdf (págs. 40-97 del libro)."""
import json, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/punka_app/src/data/mordheim'
os.makedirs(f'{OUT}/bandas', exist_ok=True)

# ---------- Reglas de armas y equipo (texto del reglamento) ----------
R = {
 '+1 a la salvación del enemigo': 'Un enemigo herido por esta arma recibe +1 a su tirada de salvación por armadura, y se salva con 6+ si no tiene ninguna.',
 'Conmoción': 'Un resultado de 2-4 se considera aturdido al determinar la gravedad de las heridas.',
 'Filo Cortante': 'Modificador adicional de -1 a la tirada de salvación por armadura (un guerrero con F4 con Hacha aplica -2).',
 'Parada': 'Cuando el oponente tire para impactar en cuerpo a cuerpo, tira 1D6: si superas su mayor resultado para impactar, has parado ese golpe y se ignora. No se pueden parar ataques con el doble o más de tu Fuerza.',
 'Pesada': 'El modificador a la Fuerza sólo se aplica en el primer turno de cada combate cuerpo a cuerpo.',
 'Arma a Dos Manos': 'No se puede usar Escudo, Rodela ni otra arma en cuerpo a cuerpo. Con Escudo sigue recibiendo el +1 a la salvación frente a disparos.',
 'Difícil de Usar': 'No se puede blandir una segunda arma. El Mangual no permite Rodela pero sí Escudo; la Lanza sólo permite Escudo o Rodela en la otra mano.',
 'Ataca Primero': 'Ataca primero en el primer turno de cada combate cuerpo a cuerpo.',
 'Ataca Último': 'Ataca el último, aunque haya cargado.',
 'Modificador a la Caballería': '+1 a la salvación por armadura contra miniaturas montadas (reglas opcionales de caballería).',
 'Mueve o Dispara': 'No puedes moverte y disparar en el mismo turno, salvo pivotar o subir/bajar escaleras.',
 'Dos Disparos a Corto Alcance': 'Si no se mueve, puede disparar dos veces con -1 a impactar, sin superar la mitad del alcance (9").',
 'Arma Arrojadiza': 'Sin penalización por alcance ni por moverse. No se usa en cuerpo a cuerpo.',
 'Disparo en Cuerpo a Cuerpo': 'Puede disparar en el primer turno de combate cuerpo a cuerpo, antes que cualquier otro ataque, con -2 para impactar usando su HP. Es adicional a sus ataques.',
 'Recarga': 'Se tarda un turno en recargar: dispara una vez cada dos turnos. Con una ristra (dos iguales) dispara cada turno.',
 'Salvación -2': 'La miniatura herida efectúa su salvación por armadura con -2 adicional (independiente de la Fuerza 4).',
 'Cuerpo a Cuerpo (pistola)': 'Con otra arma de cuerpo a cuerpo da +1 Ataque de F4 y -2 a la salvación, una vez por combate. Con ristra, 2 ataques en el primer turno. Usa la HA y puede pararse.',
 'Precisión': '+1 para impactar con todos sus disparos y ataques cuerpo a cuerpo.',
 'Metralla': 'Traza una línea recta de 16" × 1": todas las miniaturas tocadas sufren un impacto automático de F3.',
 'Un Disparo': 'Sólo se puede disparar una vez por batalla.',
 'Escoger Objetivo': 'Puede disparar a cualquier enemigo visible, no sólo al más cercano.',
 'Salvación 6+': 'Tirada de salvación por armadura básica de 6+.',
 'Salvación 5+': 'Tirada de salvación por armadura básica de 5+.',
 'Armadura Pesada y Escudo': 'Con Armadura Pesada y Escudo se sufre -1" de Movimiento.',
 'Parada (rodela)': 'Puede intentar parar el primer impacto de cada turno de cuerpo a cuerpo: tira 1D6 y si supera el resultado para impactar del oponente, lo para. No se paran ataques con el doble o más de su Fuerza básica.',
 'Evitar Aturdimiento': 'Tirada especial de 4+ frente a un resultado de aturdido: si la supera, se considera derribado. No se modifica por la Fuerza.',
 'Arma Sagrada': '+1 en las tiradas para herir contra Poseídos y No Muertos (para el crítico sigue haciendo falta un 6). Sólo Matriarcas y Hermanas Superioras pueden llevar dos.',
 'No Puede Pararse': 'Las miniaturas atacadas con un Látigo de Acero no pueden parar con Espadas ni Rodelas.',
 'Restallido del Látigo': '+1 Ataque el turno en que carga; si le cargan, +1 Ataque contra quien le cargó, que ataca primero. Con dos Látigos sólo el primero tiene esta regla.',
 'Veneno (cerbatana)': 'Con un 6 para impactar la víctima queda herida automáticamente. No causa críticos. Tiene +1 a la salvación del enemigo (sin armadura se salva a 6+).',
 'Silencioso': 'Puede disparar estando oculto sin revelar su posición. El objetivo puede intentar detectarlo con un chequeo de Iniciativa.',
 'Salvación -3': 'La miniatura herida efectúa su salvación por armadura con -3.',
 'Par': 'Se usan por pares, una en cada mano: +1 Ataque.',
 'Trepar': '+1 a la Iniciativa en los chequeos para Trepar.',
 'Parada (garras)': 'Puede parar como con una Espada y repetir una parada fallada, como con Espada y Rodela.',
 'Estorbo': 'No puede utilizar otras armas durante la batalla.',
 'Venenosas': 'Se consideran siempre cubiertas de Loto Negro. No se les pueden aplicar más venenos.',
 'Agua Bendita': 'Un solo uso; alcance 2 × Fuerza en pulgadas, impacta con la HP sin modificadores. Causa 1 herida automática a No Muertos, Demonios y Poseídos sin salvación por armadura.',
 'Libro Sagrado': 'Un Sacerdote Guerrero o una Hermana Sigmarita con Libro Sagrado suma +1 a la tirada para recitar una plegaria.',
 'Reliquia Sagrada': 'Supera automáticamente el primer chequeo de Liderazgo de la partida. Si es el jefe, supera automáticamente el primer chequeo de Retirada si no ha hecho antes ninguno de Liderazgo.',
}

def A(nombre, tipo, alcance, fuerza, reglas=(), clase=None, **kw):
    d = {'nombre': nombre, 'tipo': tipo, 'alcance': alcance, 'fuerza': fuerza, 'reglas': list(reglas)}
    if clase: d['clase'] = clase
    d.update(kw)
    return d

CC = 'Cuerpo a cuerpo'
CAT = [
 A('Daga', 'cc', CC, 'Usuario', ['+1 a la salvación del enemigo']),
 A('Maza', 'cc', CC, 'Usuario', ['Conmoción']),
 A('Martillo', 'cc', CC, 'Usuario', ['Conmoción']),
 A('Garrote', 'cc', CC, 'Usuario', ['Conmoción']),
 A('Hacha', 'cc', CC, 'Usuario', ['Filo Cortante']),
 A('Espada', 'cc', CC, 'Usuario', ['Parada']),
 A('Mayal', 'cc', CC, 'Usuario +2', ['Pesada', 'Arma a Dos Manos']),
 A('Mangual', 'cc', CC, 'Usuario +1', ['Pesada', 'Difícil de Usar']),
 A('Alabarda', 'cc', CC, 'Usuario +1', ['Arma a Dos Manos']),
 A('Lanza', 'cc', CC, 'Usuario', ['Ataca Primero', 'Difícil de Usar', 'Modificador a la Caballería']),
 A('Arma a Dos Manos', 'cc', CC, 'Usuario +2', ['Arma a Dos Manos', 'Ataca Último']),
 A('Martillo de Guerra Sigmarita', 'cc', CC, 'Usuario +1', ['Conmoción', 'Arma Sagrada']),
 A('Látigo de Acero', 'cc', CC, 'Usuario', ['No Puede Pararse', 'Restallido del Látigo']),
 A('Garras de Combate', 'cc', CC, 'Usuario', ['Par', 'Trepar', 'Parada (garras)', 'Estorbo'], nota='Par'),
 A('Espadas Supurantes', 'cc', CC, 'Usuario', ['Par', 'Venenosas', 'Parada'], nota='Par'),
 A('Arco Corto', 'proyectil', '16"', '3'),
 A('Arco', 'proyectil', '24"', '3'),
 A('Arco Largo', 'proyectil', '30"', '3'),
 A('Ballesta', 'proyectil', '30"', '4', ['Mueve o Dispara']),
 A('Honda', 'proyectil', '18"', '3', ['Dos Disparos a Corto Alcance']),
 A('Estrellas Arrojadizas', 'proyectil', '6"', 'Usuario', ['Arma Arrojadiza']),
 A('Pistola Ballesta', 'proyectil', '10"', '4', ['Disparo en Cuerpo a Cuerpo']),
 A('Pistola', 'proyectil', '6"', '4', ['Recarga', 'Salvación -2', 'Cuerpo a Cuerpo (pistola)']),
 A('Ristra de Pistolas', 'proyectil', '6"', '4', ['Recarga', 'Salvación -2', 'Cuerpo a Cuerpo (pistola)'], nota='Dos Pistolas: dispara cada turno; cuenta como una sola arma de proyectiles'),
 A('Pistola de Duelo', 'proyectil', '10"', '4', ['Precisión', 'Recarga', 'Salvación -2', 'Cuerpo a Cuerpo (pistola)']),
 A('Ristra de Pistolas de Duelo', 'proyectil', '10"', '4', ['Precisión', 'Recarga', 'Salvación -2', 'Cuerpo a Cuerpo (pistola)'], nota='Dos Pistolas de Duelo; cuenta como una sola arma de proyectiles'),
 A('Trabuco', 'proyectil', 'Especial', '3', ['Metralla', 'Un Disparo']),
 A('Arcabuz', 'proyectil', '24"', '4', ['Recarga', 'Mueve o Dispara', 'Salvación -2']),
 A('Rifle de Caza de Hochland', 'proyectil', '48"', '4', ['Recarga', 'Mueve o Dispara', 'Salvación -2', 'Escoger Objetivo']),
 A('Cerbatana', 'proyectil', '8"', '1', ['Veneno (cerbatana)', 'Silencioso']),
 A('Pistola Bruja', 'proyectil', '8"', '5', ['Salvación -3', 'Recarga', 'Cuerpo a Cuerpo (pistola)'], nota='Dispara una vez cada dos turnos'),
 A('Ristra de Pistolas Brujas', 'proyectil', '8"', '5', ['Salvación -3', 'Recarga', 'Cuerpo a Cuerpo (pistola)'], nota='Dos Pistolas Brujas; cuenta como una sola arma de proyectiles'),
 A('Armadura Ligera', 'armadura', '', '', ['Salvación 6+'], clase='cuerpo'),
 A('Armadura Pesada', 'armadura', '', '', ['Salvación 5+', 'Armadura Pesada y Escudo'], clase='cuerpo'),
 A('Escudo', 'armadura', '', '', ['Salvación 6+'], clase='escudo', nota='+1 a la salvación'),
 A('Rodela', 'armadura', '', '', ['Parada (rodela)'], clase='rodela'),
 A('Casco', 'armadura', '', '', ['Evitar Aturdimiento'], clase='casco'),
 A('Libro Sagrado', 'equipo', '', '', ['Libro Sagrado']),
 A('Agua Bendita', 'equipo', '', '', ['Agua Bendita']),
 A('Reliquia Sagrada', 'equipo', '', '', ['Reliquia Sagrada']),
]
nombres = {a['nombre'] for a in CAT}
json.dump({'catalogo': CAT, 'reglas': R}, open(f'{OUT}/equipo.json', 'w'), ensure_ascii=False, indent=1)

def L(*items):
    out = []
    for it in items:
        n, c = it[0], it[1]
        assert n in nombres, n
        d = {'nombre': n, 'coste': c}
        if len(it) > 2: d.update(it[2])
        out.append(d)
    return out

DAGA = ('Daga', 2)  # la primera es gratis: siempre se lleva

def P(M, HA, HP, F, R_, H, I, A_, L_):
    return {'M': M, 'HA': HA, 'HP': HP, 'F': F, 'R': R_, 'H': H, 'I': I, 'A': A_, 'L': L_}

def G(id, nombre, coste, perfil, *, max=None, min=0, lista=None, exp=0, reglas=(), hab=None, grupo=5, **kw):
    d = {'id': id, 'nombre': nombre, 'coste': coste, 'min': min, 'max': max, 'perfil': perfil, 'lista': lista, 'exp': exp,
         'reglas': [{'nombre': a, 'texto': b} for a, b in reglas]}
    d['grupo'] = grupo
    if hab is not None: d['habilidades'] = hab
    d.update(kw)
    return d

JEFE = lambda quien: ('Jefe', f'Cualquier guerrero de la banda a 6" o menos {quien} puede utilizar su atributo de Liderazgo cuando deba efectuar un chequeo de Liderazgo.')
MIEDO = ('Causa Miedo', 'Causa miedo (consulta la sección de Psicología).')
INMPSI = ('Inmune a Psicología', 'No se ve afectado por la psicología (como el miedo) y nunca abandona un combate.')
INMVEN = ('Inmune a los Venenos', 'No se ve afectado por los venenos.')
INSENS = ('Insensible al Dolor', 'Trata el resultado de aturdido en la Tabla de Heridas como derribado.')
NOCORRE = ('No Puede Correr', 'Es una lenta criatura No Muerta y no puede correr (pero puede cargar de la forma normal).')

def banda(id, **d):
    d['id'] = id
    d.setdefault('oro', 500)
    json.dump(d, open(f'{OUT}/bandas/{id}.json', 'w'), ensure_ascii=False, indent=1)
    return d

# ---------- Mercenarios ----------
MERC = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Mangual', 15), ('Arma a Dos Manos', 15), ('Lanza', 10), ('Alabarda', 10),
         ('Ballesta', 25), ('Pistola', 15), ('Ristra de Pistolas', 30), ('Pistola de Duelo', 25), ('Ristra de Pistolas de Duelo', 50), ('Arco', 10),
         ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Rodela', 5), ('Casco', 10))
TIRA = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10),
         ('Ballesta', 25), ('Pistola', 15), ('Ristra de Pistolas', 30), ('Arco', 10), ('Arco Largo', 15), ('Arcabuz', 35), ('Trabuco', 30), ('Rifle de Caza de Hochland', 200),
         ('Armadura Ligera', 20), ('Escudo', 5), ('Casco', 10))
ESGRIMA = ('Expertos en Esgrima', 'Pueden repetir cualquier tirada para impactar fallada cuando cargan. Sólo con Espadas normales, no con Espadas a Dos Manos ni otras armas.')

def mercenarios(id, nombre, f_jefes, hab, regla, hp_tiradores=3, oro=500, extra=None):
    reglas = [regla] + ([extra] if extra else [])
    return banda(id, nombre=nombre, familia='Mercenarios', maxGuerreros=15, oro=oro, reglas=[{'nombre': a, 'texto': b} for a, b in reglas],
        listas={'mercenarios': {'nombre': 'Equipo para Mercenarios', 'items': MERC}, 'tiradores': {'nombre': 'Equipo para Tiradores', 'items': TIRA}},
        heroes=[
          G('capitan', 'Capitán Mercenario', 60, P(4, 4, 4, f_jefes, 3, 1, 4, 1, 8), min=1, max=1, lista='mercenarios', exp=20, jefe=True, reglas=[JEFE('del Capitán Mercenario')], hab=hab[0]),
          G('campeon', 'Campeón', 35, P(4, 4, 3, f_jefes, 3, 1, 3, 1, 7), max=2, lista='mercenarios', exp=8, hab=hab[1]),
          G('recluta', 'Recluta', 15, P(4, 2, 2, 3, 3, 1, 3, 1, 6), max=2, lista='mercenarios', hab=hab[2]),
        ],
        secuaces=[
          G('guerrero', 'Guerrero', 25, P(4, 3, 3, 3, 3, 1, 3, 1, 7), lista='mercenarios'),
          G('tirador', 'Tirador', 25, P(4, 3, hp_tiradores, 3, 3, 1, 3, 1, 7), max=7, lista='tiradores'),
          G('espadachin', 'Espadachín', 35, P(4, 4, 3, 3, 3, 1, 3, 1, 7), max=5, lista='mercenarios', reglas=[ESGRIMA]),
        ], **(extra and {} or {}))

TODAS = ['Combate', 'Disparo', 'Académicas', 'Fuerza', 'Velocidad']
mercenarios('mercenarios-reikland', 'Mercenarios de Reikland', 3,
  [TODAS, ['Combate', 'Disparo', 'Fuerza'], ['Combate', 'Disparo', 'Velocidad']],
  ('Disciplina de Reikland', 'Los guerreros pueden usar el Liderazgo de su Capitán a 12" en vez de 6". Todos los Tiradores tienen +1 a su HP (ya incluido en su perfil).'),
  hp_tiradores=4)
mercenarios('mercenarios-middenheim', 'Mercenarios de Middenheim', 4,
  [TODAS, ['Combate', 'Fuerza', 'Velocidad'], ['Combate', 'Fuerza', 'Velocidad']],
  ('Fortaleza de Middenheim', 'El Capitán y los Campeones empiezan con Fuerza 4 en vez de 3 (ya incluido en su perfil).'))
mercenarios('mercenarios-marienburgo', 'Mercenarios de Marienburgo', 3,
  [TODAS, ['Combate', 'Disparo', 'Velocidad'], ['Combate', 'Disparo', 'Velocidad']],
  ('Riqueza de Marienburgo', 'Empiezan con 100 coronas de oro adicionales (600) en campaña; en una batalla individual disponen de un 20% más. +1 al buscar objetos raros.'),
  oro=600)
# Marienburgo: el 20% extra en batallas sueltas lo calcula la app
d = json.load(open(f'{OUT}/bandas/mercenarios-marienburgo.json')); d['bonusOro'] = True
json.dump(d, open(f'{OUT}/bandas/mercenarios-marienburgo.json', 'w'), ensure_ascii=False, indent=1)

# ---------- Culto de los Poseídos ----------
POS = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Arma a Dos Manos', 15), ('Lanza', 10),
        ('Arco', 15), ('Arco Corto', 10), ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Casco', 10))
ALMAS = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Arma a Dos Manos', 15), ('Mayal', 15),
          ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Casco', 10))
MUT = [
 {'nombre': 'Alma Demoníaca', 'coste': 20, 'texto': 'En su interior vive un Demonio: tirada de salvación de 4+ frente a los efectos de hechizos o plegarias.'},
 {'nombre': 'Gran Garra', 'coste': 50, 'texto': 'Un brazo termina en una gran garra: no puede llevar armas en esa mano, pero tiene +1 Ataque en cuerpo a cuerpo con +1 a la Fuerza.'},
 {'nombre': 'Pezuñas', 'coste': 40, 'texto': '+1" de Movimiento.'},
 {'nombre': 'Tentáculo', 'coste': 35, 'texto': 'Puede agarrar al oponente en cuerpo a cuerpo para reducir sus ataques en -1 (mínimo 1). Elige qué ataque pierde.'},
 {'nombre': 'Sangre Ácida', 'coste': 30, 'texto': 'Si pierde una herida en cuerpo a cuerpo, cualquiera en contacto peana con peana sufre un impacto de F3 (sin críticos).'},
 {'nombre': 'Espinas', 'coste': 35, 'texto': 'Al inicio de cada fase de cuerpo a cuerpo, cualquier miniatura en contacto peana con peana sufre un impacto automático de F1 (sin críticos).'},
 {'nombre': 'Cola de Escorpión', 'coste': 40, 'texto': '+1 Ataque de F5 en cada fase de cuerpo a cuerpo (F2 contra inmunes al veneno).'},
 {'nombre': 'Brazo Adicional', 'coste': 40, 'texto': 'Puede usar un arma de mano en el brazo adicional (+1 Ataque) o sostener un Escudo o una Rodela. Un Poseído gana +1 Ataque pero sigue sin poder llevar armas.'},
 {'nombre': 'Horroroso', 'coste': 40, 'texto': 'Causa miedo.'},
]
banda('culto-poseidos', nombre='El Culto de los Poseídos', familia='Caos', maxGuerreros=15,
  reglas=[{'nombre': 'Mutaciones', 'texto': 'Sólo se compran para Mutantes y Poseídos al reclutarlos. La primera cuesta lo indicado; la segunda y siguientes de la misma miniatura cuestan el doble.'}],
  mutaciones=MUT,
  listas={'poseidos': {'nombre': 'Equipo de los Poseídos', 'items': POS}, 'almas': {'nombre': 'Equipo de los Almas Oscuras', 'items': ALMAS}},
  heroes=[
    G('magister', 'Magíster', 70, P(4, 4, 4, 3, 3, 1, 3, 1, 8), min=1, max=1, lista='poseidos', exp=20, jefe=True, hab=['Combate', 'Académicas', 'Velocidad'],
      reglas=[JEFE('del Magíster'), ('Brujo', 'Es un brujo y puede utilizar los Rituales del Caos.')], hechicero='Rituales del Caos'),
    G('poseido', 'Poseído', 90, P(5, 4, 0, 4, 4, 2, 4, 2, 7), max=2, exp=8, hab=['Combate', 'Fuerza', 'Velocidad'], mutaciones={'min': 0},
      reglas=[MIEDO, ('Sin armas', 'Los Poseídos nunca utilizan armas ni armaduras.')]),
    G('mutante', 'Mutante', 25, P(4, 3, 3, 3, 3, 1, 3, 1, 7), max=2, lista='poseidos', hab=['Combate', 'Velocidad'], mutaciones={'min': 1},
      reglas=[('Mutaciones', 'Debe empezar con una o más mutaciones.')]),
  ],
  secuaces=[
    G('alma-oscura', 'Alma Oscura', 35, P(4, 2, 2, 4, 3, 1, 3, 1, 6), max=5, lista='almas',
      reglas=[('Enloquecidos', 'Superan automáticamente cualquier chequeo de Liderazgo que deban efectuar.')]),
    G('hermano', 'Hermano', 25, P(4, 3, 3, 3, 3, 1, 3, 1, 7), lista='poseidos'),
    G('hombre-bestia', 'Hombre Bestia', 45, P(4, 4, 3, 3, 4, 2, 3, 1, 7), max=3, lista='almas'),
  ])

# ---------- Cazadores de Brujas ----------
CB = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Arma a Dos Manos', 15),
       ('Ballesta', 25), ('Pistola', 15), ('Ristra de Pistolas', 30), ('Pistola Ballesta', 35),
       ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Rodela', 5), ('Casco', 10))
ZEL = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Arma a Dos Manos', 15), ('Lanza', 10),
        ('Arco', 10), ('Arco Corto', 5), ('Armadura Ligera', 20), ('Escudo', 5), ('Casco', 10))
FLA = L(('Mayal', 15), ('Mangual', 15), ('Arma a Dos Manos', 15))
QUEMAD = ('¡Quemadlos!', 'Odia a todas las miniaturas que puedan lanzar hechizos.')
banda('cazadores-brujas', nombre='Cazadores de Brujas', familia='Imperio', maxGuerreros=12, reglas=[],
  listas={'cazadores': {'nombre': 'Equipo de los Cazadores de Brujas', 'items': CB}, 'zelotes': {'nombre': 'Equipo de los Zelotes', 'items': ZEL},
          'flagelantes': {'nombre': 'Equipo de Flagelantes', 'items': FLA}},
  heroes=[
    G('capitan', 'Capitán Cazador de Brujas', 60, P(4, 4, 4, 3, 3, 1, 4, 1, 8), min=1, max=1, lista='cazadores', exp=20, jefe=True, hab=TODAS,
      reglas=[JEFE('del Capitán Cazador de Brujas'), QUEMAD]),
    G('cazador', 'Cazador de Brujas', 25, P(4, 3, 3, 3, 3, 1, 3, 1, 7), max=3, lista='cazadores', exp=8, hab=['Combate', 'Disparo', 'Académicas', 'Velocidad'], reglas=[QUEMAD]),
    G('sacerdote', 'Sacerdote Guerrero', 40, P(4, 3, 3, 3, 3, 1, 3, 1, 8), max=1, lista='cazadores', exp=12, hab=['Combate', 'Académicas', 'Fuerza'],
      reglas=[('Plegarias', 'Es un servidor de Sigmar y puede utilizar las Plegarias de Sigmar.')], hechicero='Plegarias de Sigmar'),
  ],
  secuaces=[
    G('flagelante', 'Flagelante', 40, P(4, 3, 3, 4, 4, 1, 3, 1, 10), max=5, lista='flagelantes',
      reglas=[('Fanáticos', 'Superan automáticamente cualquier chequeo de Liderazgo. Nunca pueden convertirse en el jefe de la banda.'),
              ('Sin proyectiles', 'Nunca utilizan armas de proyectiles.')]),
    G('zelote', 'Zelote', 20, P(4, 2, 2, 3, 3, 1, 3, 1, 7), lista='zelotes'),
    G('mastin', 'Mastín de Guerra', 15, P(6, 4, 0, 4, 3, 1, 4, 1, 5), max=5, animal=True,
      reglas=[('Animales', 'Son animales y no ganan experiencia. Nunca usan armas ni armaduras.')]),
  ])

# ---------- Hermanas de Sigmar ----------
HS = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Martillo de Guerra Sigmarita', 15), ('Mayal', 15), ('Látigo de Acero', 10), ('Arma a Dos Manos', 15),
       ('Honda', 2), ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Rodela', 5), ('Casco', 10),
       ('Libro Sagrado', 120, {'soloHeroes': True}), ('Agua Bendita', 10, {'soloHeroes': True}), ('Reliquia Sagrada', 15, {'soloHeroes': True}))
banda('hermanas-sigmar', nombre='Las Hermanas de Sigmar', familia='Imperio', maxGuerreros=15,
  reglas=[{'nombre': 'Habilidades Especiales', 'texto': 'Señal de Sigmar, Protección de Sigmar, Determinación Absoluta (sólo la Matriarca), Furia Justiciera y Fe Absoluta: pueden elegirse en lugar de las listas habituales.'}],
  listas={'hermanas': {'nombre': 'Equipo de las Hermanas de Sigmar', 'items': HS}},
  heroes=[
    G('matriarca', 'Matriarca Sigmarita', 70, P(4, 4, 4, 3, 3, 1, 4, 1, 8), min=1, max=1, lista='hermanas', exp=20, jefe=True, hab=['Combate', 'Académicas', 'Fuerza', 'Velocidad', 'Especial'],
      reglas=[JEFE('de la Matriarca Sigmarita'), ('Plegarias de Sigmar', 'Ha estudiado las Plegarias de Sigmar.')], hechicero='Plegarias de Sigmar'),
    G('superiora', 'Hermana Superiora', 35, P(4, 4, 3, 3, 3, 1, 3, 1, 7), max=3, lista='hermanas', exp=8, hab=['Combate', 'Académicas', 'Fuerza', 'Velocidad', 'Especial']),
    G('augur', 'Augur', 25, P(4, 2, 2, 3, 3, 1, 3, 1, 7), max=1, lista='hermanas', sinArmadura=True, hab=['Académicas', 'Velocidad', 'Especial'],
      reglas=[('Visión Bendita', 'Puede repetir cualquier chequeo de atributo y cualquier tirada para impactar (debe aceptar el segundo resultado). Si no quedó fuera de combate, tira dos dados en la exploración y elige uno.'),
              ('Sin armadura', 'Nunca lleva armadura.')]),
  ],
  secuaces=[
    G('hermana', 'Hermana Sigmarita', 25, P(4, 3, 3, 3, 3, 1, 3, 1, 7), lista='hermanas'),
    G('novicia', 'Novicia', 15, P(4, 2, 2, 3, 3, 1, 3, 1, 6), max=10, lista='hermanas'),
  ])

# ---------- No Muertos ----------
NM = L(('Daga', 2), ('Maza', 3), ('Martillo', 3), ('Hacha', 5), ('Espada', 10), ('Arma a Dos Manos', 15), ('Lanza', 10), ('Alabarda', 10),
       ('Arco', 10), ('Arco Corto', 5), ('Armadura Ligera', 20), ('Armadura Pesada', 50), ('Escudo', 5), ('Casco', 10))
banda('no-muertos', nombre='Los No Muertos', familia='No Muertos', maxGuerreros=15, reglas=[],
  listas={'no-muertos': {'nombre': 'Equipo de los No Muertos', 'items': NM}},
  heroes=[
    G('vampiro', 'Vampiro', 110, P(6, 4, 4, 4, 4, 2, 5, 2, 8), min=1, max=1, lista='no-muertos', exp=20, jefe=True, hab=['Combate', 'Académicas', 'Fuerza', 'Velocidad'],
      reglas=[JEFE('del Vampiro'), MIEDO, INMPSI, INMVEN, INSENS]),
    G('nigromante', 'Nigromante', 35, P(4, 3, 3, 3, 3, 1, 3, 1, 7), max=1, lista='no-muertos', exp=8, hab=['Académicas', 'Velocidad'],
      reglas=[('Hechicero', 'Puede utilizar la magia Nigromántica.')], hechicero='Nigromancia'),
    G('desecho', 'Desecho', 20, P(4, 2, 2, 3, 3, 1, 3, 1, 7), max=3, lista='no-muertos', hab=['Combate', 'Fuerza']),
  ],
  secuaces=[
    G('zombi', 'Zombi', 15, P(4, 2, 0, 3, 3, 1, 1, 1, 5), animal=True,
      reglas=[('Sin armas', 'No pueden utilizar armas ni armaduras, y no sufren penalización por ello.'), NOCORRE, MIEDO, INMPSI, INMVEN, INSENS,
              ('Sin Cerebro', 'Nunca ganan experiencia.')]),
    G('necrofago', 'Necrófago', 40, P(4, 2, 2, 3, 4, 1, 3, 2, 5),
      reglas=[('Sin armas', 'Nunca utilizan armas ni armaduras.'), MIEDO]),
    G('lobo-espectral', 'Lobo Espectral', 50, P(9, 3, 0, 4, 3, 1, 2, 1, 4), max=5, animal=True,
      reglas=[('Carga', 'Tienen 2 Ataques en vez de 1 el turno en que cargan.'), NOCORRE, MIEDO, INMPSI, INMVEN,
              ('Sin Vida', 'No ganan experiencia.'), INSENS, ('Sin armas', 'Ninguna arma ni armadura.')]),
  ])

# ---------- Skavens ----------
SKH = L(('Daga', 2), ('Espada', 10), ('Mayal', 15), ('Lanza', 10), ('Alabarda', 10), ('Espadas Supurantes', 50), ('Garras de Combate', 35),
        ('Honda', 2), ('Estrellas Arrojadizas', 15), ('Cerbatana', 25), ('Pistola Bruja', 35), ('Ristra de Pistolas Brujas', 70),
        ('Armadura Ligera', 20), ('Rodela', 5), ('Casco', 10))
SKS = L(('Daga', 2), ('Garrote', 3), ('Espada', 10), ('Lanza', 10), ('Honda', 2), ('Armadura Ligera', 20), ('Escudo', 5), ('Casco', 10))
banda('skavens', nombre='Skavens', familia='Skavens', maxGuerreros=20,
  reglas=[{'nombre': 'Habilidades Especiales Skavens', 'texto': 'Hambre Negra, Combate con la Cola, Trepador Nato, Infiltración y El Arte de la Muerte Silenciosa: los Héroes pueden elegirlas en lugar de las listas normales.'}],
  listas={'heroes': {'nombre': 'Equipo de Héroes Skavens', 'items': SKH}, 'secuaces': {'nombre': 'Equipo para Secuaces Skavens', 'items': SKS}},
  heroes=[
    G('asesino', 'Asesino', 60, P(6, 4, 4, 4, 3, 1, 5, 1, 7), min=1, max=1, lista='heroes', exp=20, jefe=True, hab=TODAS + ['Especial'],
      reglas=[JEFE('del Asesino'), ('Luchador Consumado', 'Aplica un -1 adicional a cualquier tirada de salvación por armadura que deba hacer el enemigo por las heridas que le inflige (disparo y cuerpo a cuerpo).')]),
    G('brujo', 'Brujo del Clan Eshin', 45, P(5, 3, 3, 3, 3, 1, 4, 1, 6), max=1, lista='heroes', exp=8, hab=['Académicas', 'Velocidad', 'Especial'],
      reglas=[('Hechicero', 'Utiliza la magia de la Rata Cornuda.')], hechicero='Magia de la Rata Cornuda'),
    G('skaven-negro', 'Skaven Negro', 40, P(6, 4, 3, 4, 3, 1, 5, 1, 6), max=2, lista='heroes', exp=8, hab=['Combate', 'Disparo', 'Fuerza', 'Velocidad', 'Especial']),
    G('acechante', 'Acechante Nocturno', 20, P(6, 2, 3, 3, 3, 1, 4, 1, 4), max=2, lista='secuaces', hab=['Combate', 'Disparo', 'Especial']),
  ],
  secuaces=[
    G('alimana', 'Alimaña', 20, P(5, 3, 3, 3, 3, 1, 4, 1, 5), lista='secuaces'),
    G('rata-gigante', 'Rata Gigante', 15, P(6, 2, 0, 3, 3, 1, 4, 1, 4), grupo=None, animal=True,
      reglas=[('Tamaño de la manada', 'Puedes reclutar tantas Ratas Gigantes como quieras.'), ('Animales', 'No ganan experiencia. Nunca usan armas ni armaduras.')]),
    G('rata-ogro', 'Rata Ogro', 210, P(6, 3, 3, 5, 5, 3, 4, 3, 4), max=1, grupo=1, animal=True, grande=True,
      reglas=[('Miedo', 'Causa miedo.'), ('Estupidez', 'Sujeta a estupidez salvo que haya un Héroe Skaven a 6" o menos.'),
              ('Experiencia', 'No gana experiencia.'), ('Objetivo Grande', 'Es un Objetivo Grande según las reglas de disparo.'), ('Sin armas', 'Nunca usa armas ni armaduras.')]),
  ])

orden = ['mercenarios-reikland', 'mercenarios-middenheim', 'mercenarios-marienburgo', 'culto-poseidos', 'cazadores-brujas', 'hermanas-sigmar', 'no-muertos', 'skavens']
idx = []
for i in orden:
    d = json.load(open(f'{OUT}/bandas/{i}.json'))
    idx.append({'id': i, 'nombre': d['nombre'], 'familia': d['familia'], 'oro': d['oro'], 'maxGuerreros': d['maxGuerreros']})
json.dump(idx, open(f'{OUT}/indice.json', 'w'), ensure_ascii=False, indent=1)
json.dump(R, open('/dev/null', 'w'))
print('ok', len(idx))

# ================= Campañas =================
H = lambda *xs: [{'nombre': a, 'texto': b} for a, b in xs]
HABILIDADES = {
 'Combate': H(
  ('Combatiente Experto', '+1 a todas las tiradas para herir en combate cuerpo a cuerpo.'),
  ('Maestro en Combate', '+1 Ataque mientras luche contra dos o más enemigos. Inmune a «Solo ante el Peligro».'),
  ('Entrenamiento Extensivo', 'Puede usar cualquier arma de cuerpo a cuerpo, no sólo las de su lista de equipo.'),
  ('A Fondo', '+1 a sus tiradas en la Tabla de Impactos Críticos en cuerpo a cuerpo.'),
  ('Experto en Esgrima', 'Repite los ataques fallados con Espada (o Espadas Supurantes) el turno en que carga.'),
  ('Echarse a un Lado', 'Tirada de salvación adicional de 5+ sin modificar cada vez que le hieren en cuerpo a cuerpo.')),
 'Disparo': H(
  ('Tiro Rápido', 'Dispara 2 veces por turno con Arco o Ballesta (no Pistola Ballesta).'),
  ('Pistolero', 'Con una Ristra de Pistolas dispara 2 veces; con una sola Pistola puede disparar el turno que recarga.'),
  ('Vista de Águila', '+6" al alcance de cualquier arma de proyectiles.'),
  ('Experto en Armas', 'Puede usar cualquier arma de proyectiles, no sólo las de su lista.'),
  ('Ágil', 'Puede moverse y disparar con armas que no lo permiten. No se combina con Tiro Rápido.'),
  ('Tirador Experto', 'Ignora los modificadores por cobertura con armas de proyectiles.'),
  ('Cazador', 'Dispara cada turno con Arcabuz o Rifle de Caza de Hochland.'),
  ('Lanzador Experto', 'Lanza hasta 3 Cuchillos o Estrellas por turno contra objetivos a su alcance. No se combina con Tiro Rápido.')),
 'Académicas': H(
  ('Lenguaje de Batalla', 'Sólo el jefe: +6" al alcance de su regla de Jefe. Los jefes No Muertos no pueden usarla.'),
  ('Hechicería', 'Sólo lanzadores de hechizos (no Hermanas ni Sacerdotes): +1 para lanzar hechizos.'),
  ('Contactos', '+2 a la tirada para encontrar objetos raros.'),
  ('Regatear', 'Descuenta 2D6 co del precio de un objeto una vez por secuencia posterior a la batalla.'),
  ('Conocimientos Arcanos', 'Puede aprender Magia Menor si tiene un Tomo de Magia. No para Cazadores de Brujas, Hermanas ni Sacerdotes.'),
  ('Buscador de Piedra Bruja', 'En la exploración puede repetir uno de los dados.'),
  ('Hechicero Guerrero', 'Sólo lanzadores de hechizos: puede llevar armadura y lanzar hechizos.'),
  ('Escriba', 'Sólo hechiceros o sacerdotes: un pergamino por batalla con un hechizo o plegaria que da +2 a la Dificultad.'),
  ('Enfoque Mental', 'Sólo hechiceros o sacerdotes: repite un dado del chequeo de Dificultad.'),
  ('Táctico', 'Sólo el jefe: recoloca guerreros tras el despliegue rival y amplía su zona de despliegue a 12".'),
  ('Presentimiento', 'Sólo el jefe: hasta 3 guerreros despliegan en edificios a 12" o más del enemigo.'),
  ('Aptitud Mágica', 'Sólo hechiceros (no Hermanas ni Sacerdotes): puede intentar dos hechizos por turno superando un chequeo de Resistencia.')),
 'Fuerza': H(
  ('Golpe Poderoso', '+1 a la Fuerza en cuerpo a cuerpo (no con Pistolas).'),
  ('Luchador de Pozo', '+1 HA y +1 Ataque combatiendo dentro de edificios o ruinas.'),
  ('Curtido', '-1 a la Fuerza de los impactos que sufra en cuerpo a cuerpo.'),
  ('Temible', 'Causa miedo.'),
  ('Fortachón', 'Usa un Arma a Dos Manos sin atacar en último lugar.'),
  ('Carga Imparable', '+1 HA cuando carga.')),
 'Velocidad': H(
  ('Salto', 'Salta 1D6" además de su movimiento, por encima de miniaturas y obstáculos de 1".'),
  ('Carrera', 'Triplica su Movimiento al correr o cargar.'),
  ('Acróbata', 'Cae o salta desde 12" sin daño superando un chequeo de Iniciativa; repite las cargas de un salto falladas.'),
  ('Reflejos Felinos', 'Si le cargan, ataca primero contra quienes le cargaron (desempata la Iniciativa).'),
  ('En Pie de un Salto', 'Ignora los resultados de derribado salvo por Casco o Insensible al Dolor.'),
  ('Esquivar', 'Esquiva con 5+ los impactos de proyectiles.'),
  ('Escalar Superficies Verticales', 'Trepa o baja el doble de su Movimiento sin chequeos de Iniciativa.')),
}
LESIONES = [
 {'nombre': 'Herida en la Pierna', 'texto': '-1 al Movimiento.', 'mod': {'M': -1}},
 {'nombre': 'Brazo Amputado', 'texto': 'Sólo puede utilizar armas a una mano.'},
 {'nombre': 'Estupidez', 'texto': 'Locura: sufre de estupidez.'},
 {'nombre': 'Furia Asesina', 'texto': 'Locura: sufre de furia asesina.'},
 {'nombre': 'Pierna Aplastada', 'texto': 'No puede correr nunca más, pero puede cargar.'},
 {'nombre': 'Herida en el Pecho', 'texto': '-1 a la Resistencia.', 'mod': {'R': -1}},
 {'nombre': 'Tuerto', 'texto': '-1 a la HP. Si pierde el otro ojo debe retirarse.', 'mod': {'HP': -1}},
 {'nombre': 'Vieja Herida de Guerra', 'texto': 'Con un 1 en 1D6 al inicio de cada batalla no puede combatir.'},
 {'nombre': 'Nervios Dañados', 'texto': '-1 a la Iniciativa.', 'mod': {'I': -1}},
 {'nombre': 'Herida en la Mano', 'texto': '-1 a la HA.', 'mod': {'HA': -1}},
 {'nombre': 'Feroz Enemistad', 'texto': 'Odia a quien le hirió (o a su jefe, su banda o ese tipo de banda, según la tirada).'},
 {'nombre': 'Endurecido', 'texto': 'Inmune al miedo.'},
 {'nombre': 'Horribles Cicatrices', 'texto': 'Causa miedo.'},
]
HECHIZOS = {
 'Plegarias de Sigmar': ['El Martillo de Sigmar', 'Corazones de Acero', 'Fuego Espiritual', 'Escudo de Fe', 'Oración Curativa', 'Armadura de la Justicia'],
 'Nigromancia': ['Absorción de Vida', 'Reanimación', 'Visión de la Muerte', 'Condenación', 'La Llamada de Vanhel', 'El Despertar'],
 'Rituales del Caos': ['Visiones Horroríficas', 'Ojo Divino', 'Sangre Demoníaca', 'Tentación del Caos', 'Alas de Oscuridad', 'Palabra de Dolor'],
 'Magia de la Rata Cornuda': ['Fuego de Disformidad', 'Hijos de la Rata Cornuda', 'Oleada de Ratas', 'Furia Negra', 'Ojo de la Disformidad', 'La Maldición del Brujo'],
 'Magia Menor': ['Fuegos de U’Zhul', 'Vuelo de Zimmeran', 'Horror de Aramar', 'Flechas Plateadas de Arha', 'Suerte de Shemtek', 'Espada de Rezhebel'],
}
MAXIMOS = {
 'humano': P(4, 6, 6, 4, 4, 3, 6, 4, 9), 'gor': P(5, 7, 6, 4, 5, 4, 6, 4, 9), 'poseido': P(6, 8, 0, 6, 6, 4, 7, 5, 10),
 'vampiro': P(6, 8, 6, 7, 6, 4, 9, 4, 10), 'skaven': P(6, 6, 6, 4, 4, 3, 7, 4, 7), 'necrofago': P(5, 5, 2, 4, 5, 3, 5, 5, 7),
}
# Experiencia (hoja de control): casillas gruesas
UMBRALES = {'heroe': [2, 4, 6, 8, 11, 14, 17, 20, 24, 28, 32, 36, 41, 46, 51, 57, 63, 69, 76, 83, 90], 'secuaz': [2, 5, 9, 14]}
DIF = [{'hasta': 50, 'mod': 0}, {'hasta': 75, 'mod': 1}, {'hasta': 100, 'mod': 2}, {'hasta': 150, 'mod': 3}, {'hasta': 300, 'mod': 4}, {'hasta': None, 'mod': 5}]
eqd = json.load(open(f'{OUT}/equipo.json'))
eqd.update({'habilidades': HABILIDADES, 'lesiones': LESIONES, 'hechizos': HECHIZOS, 'maximos': MAXIMOS, 'umbrales': UMBRALES, 'pelesDesiguales': DIF})
json.dump(eqd, open(f'{OUT}/equipo.json', 'w'), ensure_ascii=False, indent=1)

ESPECIALES = {
 'hermanas-sigmar': H(
  ('Señal de Sigmar', 'Los Poseídos o No Muertos pierden su primer ataque contra ella en el primer turno de cuerpo a cuerpo (mínimo 1).'),
  ('Protección de Sigmar', 'Anula con 4+ cualquier hechizo lanzado contra ella.'),
  ('Determinación Absoluta', 'Sólo la Matriarca: repite los chequeos de Retirada fallidos.'),
  ('Furia Justiciera', 'Odia a todas las miniaturas de bandas de Skavens, No Muertos o Poseídos.'),
  ('Fe Absoluta', 'Repite los chequeos de Miedo fallidos y no chequea por luchar contra varios oponentes.')),
 'skavens': H(
  ('Hambre Negra', 'Al inicio de su turno: +1 Ataque y +1D3" de Movimiento, pero sufre 1D3 impactos de F3 sin salvación al final del turno.'),
  ('Combate con la Cola', 'Blande un Cuchillo, Escudo o Espada con la cola: +1 Ataque con esa arma o +1 a la salvación.'),
  ('Trepador Nato', 'No necesita chequeos de Iniciativa para trepar.'),
  ('Infiltración', 'Despliega después del rival en cualquier lugar fuera de su visión y a más de 12" del enemigo.'),
  ('El Arte de la Muerte Silenciosa', 'Combate sin armas sin penalización como si tuviera dos armas (+1 A) y causa críticos con 5-6. Con Garras de Combate, +2 A.')),
}
RAZA = {'poseido': 'poseido', 'hombre-bestia': 'gor', 'vampiro': 'vampiro', 'necrofago': 'necrofago'}
for i in orden:
    p_ = f'{OUT}/bandas/{i}.json'; d = json.load(open(p_))
    if i in ESPECIALES: d['habilidadesEspeciales'] = ESPECIALES[i]
    for t in d['heroes'] + d['secuaces']:
        if t.get('animal'): t['raza'] = None
        elif i == 'skavens': t['raza'] = 'skaven'
        else: t['raza'] = RAZA.get(t['id'], 'humano')
    json.dump(d, open(p_, 'w'), ensure_ascii=False, indent=1)
print('campañas ok')

# ================= Equipo misceláneo y Espadas de Alquiler =================
NUEVAS_ARMAS = [
 A('Báculo', 'cc', CC, 'Usuario', ['Conmoción']),
 A('Lanza de Caballería', 'cc', CC, 'Usuario +2', ['Arma de Caballería', 'Modificador a la Caballería']),
 A('Guantelete con Pincho', 'cc', CC, 'Usuario', ['Guantelete con Pincho']),
 A('Arco Élfico', 'proyectil', '36"', '3', ['Salvación -1']),
]
R.update({
 'Arma de Caballería': 'Sólo se puede usar a caballo; sin montura se considera una Lanza normal.',
 'Guantelete con Pincho': 'Cuenta como un arma de mano adicional y como una Rodela.',
 'Salvación -1': 'La miniatura herida efectúa su salvación por armadura con -1 adicional.',
})
M_ = lambda nombre, coste, rareza, texto, variable='', **kw: dict(nombre=nombre, coste=coste, variable=variable, rareza=rareza, texto=texto, **kw)
SIN_RELIGIOSOS = ['cazadores-brujas', 'hermanas-sigmar']
MISC = [
 M_('Ajo', 1, 'Común', 'Un Vampiro debe superar un chequeo de Liderazgo para cargar contra quien lo lleve. Sólo dura una batalla.', excluye=['no-muertos']),
 M_('Agua Bendita', 10, 'Raro 6', 'Un solo uso; alcance 2 × Fuerza en pulgadas, impacta con la HP sin modificadores. Causa 1 herida automática a No Muertos, Demonios y Poseídos sin salvación.', '+3D6', excluye=['no-muertos', 'culto-poseidos']),
 M_('Amuleto de Buena Suerte', 10, 'Raro 6', 'La primera vez que le impacten en la batalla, con 4+ en 1D6 ignora el impacto. Varios amuletos no se suman.'),
 M_('Capa de Seda de Catai', 50, 'Raro 9', 'Si el jefe de una banda Mercenaria la lleva, repite su primer chequeo de Retirada fallido. Si el jefe queda fuera de combate, con 1-3 en 1D6 la capa se estropea.', '+2D6'),
 M_('Capa Élfica', 100, 'Raro 12', 'Quien le dispare con un arma de proyectiles sufre -1 para impactar.', '+1D6×10'),
 M_('Cerveza Bugman', 50, 'Raro 9', 'Toda la banda es inmune al miedo durante la batalla siguiente. Los Elfos no pueden beberla.', '+3D6'),
 M_('Cuerda y Garfio', 5, 'Común', 'Repite los chequeos de Iniciativa fallados al trepar o bajar.'),
 M_('Flechas de Caza', 25, 'Raro 8', 'Con Arco Corto, Arco, Arco Largo o Arco Élfico: +1 a las tiradas en la Tabla de Heridas.', '+1D6'),
 M_('Hierbas Curativas', 20, 'Raro 8', 'Al inicio de una fase de recuperación, si no está trabado, recupera todas las heridas perdidas en la partida.', '+2D6'),
 M_('Hongos Sombrero Loco', 30, 'Raro 9', 'Antes de la batalla: entra en furia asesina. Sin efecto en No Muertos ni Poseídos. Después, con un 1 en 1D6 queda estúpido para siempre.', '+3D6'),
 M_('Lágrimas de Shallaya', 10, 'Raro 7', 'Inmune a todos los venenos durante la batalla.', '+2D6', excluye=['no-muertos', 'culto-poseidos']),
 M_('Lámpara', 10, 'Común', '+4" a la distancia a la que detecta enemigos ocultos.'),
 M_('Libro de Cocina Halfling', 30, 'Raro 7', '+1 al número máximo de guerreros de la banda (+2 si ya hay un Explorador Halfling).', '+3D6', excluye=['no-muertos'], maxGuerreros=1),
 M_('Libro Sagrado', 100, 'Raro 8', 'Un Sacerdote Guerrero o una Hermana Sigmarita suma +1 a la tirada para recitar una plegaria.', '+1D6×10', solo=SIN_RELIGIOSOS),
 M_('Loto Negro', 10, 'Raro 9', 'Un arma cubierta de Loto Negro hiere automáticamente con un 6 para impactar (tira otro dado para ver si es crítico). Dura una batalla.', '+1D6', excluye=SIN_RELIGIOSOS),
 M_('Mapa de Mordheim', 20, 'Raro 9', 'Al comprarlo tira 1D6: 1 falso (el rival elige el siguiente escenario); 2-3 inexacto (repites un dado de la siguiente exploración); 4+ mejores resultados según el reglamento.', '+4D6'),
 M_('Pólvora Refinada', 30, 'Raro 11', '+1 a la Fuerza de todas sus armas de pólvora durante una batalla.'),
 M_('Raíz de Mandrágora', 25, 'Raro 8', '+1 R durante la batalla y trata aturdido como derribado. Sin efecto en No Muertos ni Poseídos. Después, con 2-3 en 2D6 pierde 1 R para siempre.', '+1D6'),
 M_('Red', 5, 'Común', 'Una vez por partida, en lugar de disparar: alcance 8" con la HP. Si impacta, el objetivo tira 1D6; si supera su Fuerza no puede moverse, disparar ni lanzar hechizos su siguiente turno. La Red se pierde.'),
 M_('Reliquia Sagrada', 15, 'Raro 8', 'Supera automáticamente el primer chequeo de Liderazgo de la partida; si es el jefe, el primer chequeo de Retirada si no ha hecho antes ninguno de Liderazgo.', '+3D6'),
 M_('Sombra Carmesí', 35, 'Raro 8', '+1D3 I, +1 M y +1 F durante la batalla. Sin efecto en No Muertos ni Poseídos. Después tira 2D6: 2-3 adicto; 12 +1 I permanente.', '+1D6'),
 M_('Tomo de Magia', 200, 'Raro 12', 'Un hechicero de la banda gana un hechizo adicional permanente de su lista o de Magia Menor.', '+1D6×25', excluye=SIN_RELIGIOSOS),
 M_('Veneno Negro', 30, 'Raro 8', 'Los impactos del arma envenenada tienen +1 a la Fuerza. Dura una batalla.', '+2D6', excluye=SIN_RELIGIOSOS),
 M_('Caballo', 40, 'Raro 8', 'Montura (M8 HA0 HP0 F3 R3 H1 I3 A0 L5). Sólo con las reglas opcionales de miniaturas a caballo. Sólo Humanos.', humanos=True, excluye=['skavens', 'no-muertos']),
 M_('Caballo de Guerra', 80, 'Raro 11', 'Montura (M8 HA3 HP0 F3 R3 H1 I3 A1 L5). Sólo con las reglas opcionales de miniaturas a caballo. Sólo Humanos.', humanos=True, excluye=['skavens', 'no-muertos']),
]
for m in MISC:
    R[m['nombre']] = m['texto']
    if m['nombre'] not in nombres:
        CAT.append(A(m['nombre'], 'equipo', '', '', [m['nombre']]))
        nombres.add(m['nombre'])
for a in NUEVAS_ARMAS:
    if a['nombre'] not in nombres: CAT.append(a); nombres.add(a['nombre'])
# las reglas de los objetos de las Hermanas usan el mismo nombre
for a in CAT:
    if a['nombre'] in ('Agua Bendita', 'Libro Sagrado', 'Reliquia Sagrada'): a['reglas'] = [a['nombre']]

MERCS = ['mercenarios-reikland', 'mercenarios-middenheim', 'mercenarios-marienburgo']
def E(id, nombre, coste, mant, valor, perfil, equipo, hab, *, reglas=(), patrones=None, excluye=(), opciones=None, raza='humano', propias=(), nota='', hechicero=None, **kw):
    d = G(id, nombre, coste, perfil, max=1, lista=None, exp=0, reglas=reglas, hab=hab, grupo=1, raza=raza, **kw)
    d.update({'mantenimiento': mant, 'valor': valor, 'equipoFijo': equipo, 'patrones': patrones, 'excluye': list(excluye),
              'habilidadesPropias': H(*propias), 'nota': nota})
    if opciones: d['opciones'] = [{'nombre': a, 'armas': b} for a, b in opciones]
    if hechicero: d['hechicero'] = hechicero
    return d
ESPADAS = [
 E('luchador-pozo', 'Luchador de Pozo', 30, 15, 22, P(4, 4, 3, 4, 4, 1, 4, 2, 7), ['Mangual', 'Guantelete con Pincho', 'Casco'], ['Combate', 'Velocidad', 'Fuerza'],
   excluye=['no-muertos', 'skavens'], nota='El Guantelete con Pincho cuenta como arma de mano adicional y Rodela.'),
 E('ogro', 'Guardaespaldas Ogro', 80, 30, 25, P(6, 3, 2, 4, 4, 3, 3, 2, 7), ['Armadura Ligera'], ['Combate', 'Fuerza'], raza='ogro', grande=True,
   excluye=['skavens'], reglas=[('Miedo', 'Causa miedo.'), ('Objetivo Grande', 'Es un Objetivo Grande según las reglas de disparo.')],
   opciones=[('Dos Espadas', ['Espada', 'Espada']), ('Dos Hachas', ['Hacha', 'Hacha']), ('Dos Garrotes', ['Garrote', 'Garrote']), ('Espada y Hacha', ['Espada', 'Hacha']),
             ('Espada y Garrote', ['Espada', 'Garrote']), ('Hacha y Garrote', ['Hacha', 'Garrote']), ('Arma a Dos Manos', ['Arma a Dos Manos'])]),
 E('halfling', 'Explorador Halfling', 15, 5, 5, P(4, 2, 4, 2, 2, 1, 4, 1, 8), ['Arco', 'Daga', 'Olla de Cocina (cuenta como Casco)'], ['Velocidad', 'Disparo'], raza='halfling',
   excluye=['skavens', 'no-muertos', 'culto-poseidos'], maxGuerreros=1,
   reglas=[('Cocinero', 'La banda puede tener un guerrero más de su máximo (no aumenta el máximo de Héroes).')]),
 E('hechicero', 'Hechicero', 30, 15, 16, P(4, 2, 2, 3, 3, 1, 4, 1, 8), ['Báculo'], ['Académicas'], excluye=SIN_RELIGIOSOS, hechicero='Magia Menor',
   reglas=[('Brujo', 'Es un mago y tiene dos hechizos al azar de Magia Menor. Al ganar una habilidad puede elegir un hechizo nuevo de Magia Menor.')]),
 E('aventurero', 'Aventurero', 50, 20, 21, P(4, 4, 3, 4, 3, 1, 4, 1, 7), ['Armadura Pesada', 'Escudo', 'Lanza de Caballería', 'Espada'], ['Combate', 'Fuerza'],
   patrones=MERCS + ['cazadores-brujas'], nota='Con las reglas de caballería va en Caballo de Guerra (salvación 3+; a pie 4+).'),
 E('elfo', 'Explorador Elfo', 40, 20, 12, P(5, 4, 5, 3, 3, 1, 6, 1, 8), ['Arco Élfico', 'Espada', 'Capa Élfica'], ['Disparo', 'Velocidad'], raza='elfo',
   patrones=MERCS + ['cazadores-brujas'],
   reglas=[('Buscador', 'En la tabla de exploración puede modificar un dado en -1/+1.'), ('Vista Excelente', 'Detecta enemigos ocultos al doble de su Iniciativa en pulgadas.')],
   propias=[('Faérico', 'Los hechizos hostiles no le afectan con 4+ en 1D6.'), ('Suerte', 'Una vez por partida repite cualquier tirada propia.')],
   nota='Si la banda tiene un Enano Matatrolls, el mantenimiento es de 40 co.'),
 E('matatrolls', 'Enano Matatrolls', 25, 10, 12, P(3, 4, 3, 3, 4, 1, 2, 1, 9), [], ['Combate', 'Fuerza'], raza='enano',
   patrones=MERCS + ['cazadores-brujas'], opciones=[('Dos Hachas', ['Hacha', 'Hacha']), ('Hacha a Dos Manos', ['Arma a Dos Manos'])],
   reglas=[('Juramento de Muerte', 'Inmune a la psicología y no chequea por combatir solo.'),
           ('Difícil de Matar', 'Sólo queda fuera de combate con un 6 en la Tabla de Heridas; un 5 es aturdido.'),
           ('Cabeza Dura', 'Ignora las reglas especiales de Mazas, Garrotes, etc.')],
   propias=[('Carga Feroz', 'Dobla sus ataques el turno en que carga, con -1 para impactar.'),
            ('Matador de Monstruos', 'Siempre hiere con 4+ salvo que su Fuerza necesite menos.'),
            ('Enloquecido', '+1 para impactar el turno en que carga.')],
   nota='Si la banda tiene un Explorador Elfo, el mantenimiento es de 20 co.'),
]
eqd = json.load(open(f'{OUT}/equipo.json'))
eqd['catalogo'] = CAT; eqd['reglas'] = R
eqd['miscelanea'] = MISC; eqd['espadas'] = ESPADAS
eqd['maximos'].update({'elfo': P(5, 7, 7, 4, 4, 3, 9, 4, 10), 'enano': P(3, 7, 6, 4, 5, 3, 5, 4, 10), 'ogro': P(6, 6, 5, 5, 5, 5, 6, 5, 9), 'halfling': P(4, 5, 7, 3, 3, 3, 9, 4, 10)})
json.dump(eqd, open(f'{OUT}/equipo.json', 'w'), ensure_ascii=False, indent=1)
print('misc y espadas ok', len(MISC), len(ESPADAS))
