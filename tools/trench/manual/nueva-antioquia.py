"""Lista de Nueva Antioquía traducida a mano del compendio en inglés (The Principality of New Antioch Compendium,
v1.1), con la terminología de las traducciones al castellano. Escribe /tmp/tc/Nueva_Antioquia.json en el
formato de parse.py."""
import json, sys
SALIDA = (sys.argv[1] if len(sys.argv) > 1 else '/tmp/tc') + '/Nueva_Antioquia.json'

def A(cat, nombre, en, coste, restr='', moneda='d', excl=False):
    return {'cat': cat, 'nombre': nombre, 'en': en, 'coste': coste, 'moneda': moneda, 'restr': restr, 'exclusivo': excl}

D, C, G, E, AR, EQ = 'Armas a Distancia', 'Armas Cuerpo a Cuerpo', 'Granadas', 'Escudos', 'Armaduras', 'Equipo'
armeria = [
    A(D, 'Pistola Automática', 'Automatic Pistol', 20, 'Solo ÉLITE, Límite: 3'),
    A(D, 'Fusil Automático', 'Automatic Rifle', 40, 'Enganche de Bayoneta, Límite: 1'),
    A(D, 'Escopeta Automática', 'Automatic Shotgun', 15, 'Enganche de Bayoneta, Combo de Escudo, Límite: 2'),
    A(D, 'Fusil de Cerrojo', 'Bolt-Action Rifle', 10, 'Enganche de Bayoneta'),
    A(D, 'Lanzallamas', 'Flamethrower', 30, 'Límite: 3'),
    A(D, 'Lanzagranadas', 'Grenade Launcher', 30, 'Límite: 2'),
    A(D, 'Lanzallamas Pesado', 'Heavy Flamethrower', 55, 'Límite: 1'),
    A(D, 'Escopeta Pesada', 'Heavy Shotgun', 20, 'Combo de Escudo, Límite: 2'),
    A(D, 'Ametralladora', 'Machine Gun', 40, 'Límite: 2'),
    A(D, 'Pistola', 'Pistol', 6),
    A(D, 'Fusil Semiautomático', 'Semi-Automatic Rifle', 15, 'Enganche de Bayoneta'),
    A(D, 'Escopeta', 'Shotgun', 10, 'Enganche de Bayoneta, Combo de Escudo'),
    A(D, 'Fusil de Francotirador', 'Sniper Rifle', 35, 'Límite: 3'),
    A(D, 'Subfusil', 'Submachine Gun', 30, 'Enganche de Bayoneta, Combo de Escudo, Límite: 2'),
    A(C, 'Bayoneta', 'Bayonet', 2, 'Combo de Escudo'),
    A(C, 'Gran Martillo/Mazo', 'Great Hammer/Maul', 10),
    A(C, 'Gran Espada/Hacha', 'Great Sword/Axe', 12),
    A(C, 'Arma de Asta', 'Polearm', 7, 'Combo de Escudo'),
    A(C, 'Espada/Hacha', 'Sword/Axe', 4),
    A(C, 'Porra de Trinchera', 'Trench Club', 3),
    A(C, 'Cuchillo de Trinchera', 'Trench Knife', 1),
    A(G, 'Granadas de Fragmentación', 'Frag Grenades', 7),
    A(G, 'Granadas Incendiarias', 'Incendiary Grenades', 10, 'Límite: 2'),
    A(G, 'Carga Explosiva', 'Satchel Charge', 15, 'Límite: 3 (1 por miniatura)'),
    A(E, 'Escudo Balístico Pesado', 'Heavy Ballistic Shield', 15, 'Solo Infantería Pesada Mecanizada con Armadura Mecánica, Combo de Escudo', excl=True),
    A(E, 'Escudo de Trinchera', 'Trench Shield', 10, 'Combo de Escudo'),
    A(AR, 'Armadura Mecánica', 'Machine Armour', 50, 'Solo ÉLITE, Límite: 1 (sin contar la Infantería Pesada Mecanizada)', excl=True),
    A(AR, 'Armadura Reforzada', 'Reinforced Armour', 40, 'Solo ÉLITE y Infantería Pesada Mecanizada'),
    A(AR, 'Armadura Estándar', 'Standard Armour', 15),
    A(EQ, 'Prismáticos', 'Binoculars', 10, 'Solo ÉLITE'),
    A(EQ, 'Casco de Combate', 'Combat Helmet', 5, 'Tocado'),
    A(EQ, 'Santuario de Campaña', 'Field Shrine', 2, moneda='g'),
    A(EQ, 'Máscara de Gas', 'Gas Mask', 5),
    A(EQ, 'Píldoras de Martirio', 'Martyrdom Pills', 1, 'Solo ÉLITE, Límite: 2', moneda='g'),
    A(EQ, 'Botiquín', 'Medi-kit', 5),
    A(EQ, 'Kit de Montañero', 'Mountaineer Kit', 3, 'Límite: 4'),
    A(EQ, 'Instrumento Musical', 'Musical Instrument', 15, 'Límite: 1'),
    A(EQ, 'Pala', 'Shovel', 5),
    A(EQ, 'Bandera de Tropa', 'Troop Flag', 1, 'Límite: 1', moneda='g'),
]

def P(nombre, en, coste, restr, tipo, alcance, claves, reglas, moneda='d', desc=''):
    return {'nombre': nombre, 'en': en, 'coste': coste, 'moneda': moneda, 'restr': restr, 'desc': desc, 'tipo': tipo,
            'alcance': alcance, 'claves': claves, 'reglas': reglas}

pertrechos = [
    P('Escudo Balístico Pesado', 'Heavy Ballistic Shield', 15, 'Solo miniaturas que lleven Armadura Mecánica, Combo de Escudo',
      'Escudo', '–', 'COBERTURA', [['Demasiado pesado', 'son tan pesados que solo los puede llevar la Infantería Pesada Mecanizada, e incluso así resultan demasiado aparatosos para usarlos en un cuerpo a cuerpo rápido. Se usan sobre todo como protección durante el lento avance hacia el enemigo.']]),
    P('Armadura Mecánica', 'Machine Armour', 50, 'Solo ÉLITE e Infantería Pesada Mecanizada, Límite: 1 sin contar la Infantería Pesada Mecanizada',
      'Armadura', '–', '-3 MODIFICADOR DE HERIDA', [
          ['Voluminoso', 'una miniatura que tenga Armadura Mecánica no se puede equipar con un Escudo de Trinchera y siempre tira un D3 para su Bonificación de Carga en lugar de un D6. Cambia a 40 mm el tamaño de su peana, salvo que ya sea de 40 mm o más.'],
          ['A Pie Firme', 'cuando una miniatura que tenga Armadura Mecánica sufra un resultado de Derribada en la Tabla de Heridas, trátalo como un resultado de Golpe Leve.']]),
]

def U(mn, mx, nombre, en, coste, mov, dist, cac, arm, peana, pertr, caps, claves, desc='', objetos=None, costeTexto=''):
    return {'nombre': nombre, 'en': en, 'min': mn, 'max': mx, 'coste': coste, 'moneda': 'd' if coste is not None else None, 'costeTexto': costeTexto,
            'desc': [desc] if desc else [], 'mov': mov, 'dist': dist, 'cac': cac, 'arm': arm, 'peana': peana, 'otros': {},
            'pertrechos': pertr, 'poderes': '', 'capacidades': caps, 'claves': claves, 'objetos': objetos or []}

TODA = 'cualquier Pertrecho de las Tablas de Armería de Nueva Antioquía.'
unidades = [
    U(1, 1, 'Teniente', 'Lieutenant', 70, '6"/Infantería', '+2 DADOS', '+2 DADOS', '0', '32 mm', 'un Teniente puede tener ' + TODA, [
        ['ACCIÓN ¡Alto el Fuego!', 'el Teniente ordena a su Banda que deje de disparar y obliga al enemigo a mover primero. Para representarlo, un Teniente puede realizar una ACCIÓN de ¡Alto el Fuego! Si lo hace, elige 1 miniatura enemiga que esté en su Línea de Visión y que el adversario pueda Activar. La Activación del Teniente termina entonces, y el adversario debe Activar a la miniatura elegida.']],
      'NUEVA ANTIOQUÍA, ÉLITE, LÍDER, DURO', 'Una Banda de Nueva Antioquía debe incluir 1 Teniente. Los Tenientes dirigen pequeñas escuadras o secciones de soldados de Nueva Antioquía en primera línea, y se encargan de conseguir armas, equipo y provisiones para sus tropas.'),
    U(0, 2, 'Sacerdotes Francotiradores', 'Sniper Priests', 50, '6"/Infantería', '+2 DADOS', '-1 DADO', '0', '25 mm', 'un Sacerdote Francotirador puede tener ' + TODA, [
        ['Fe Absoluta', 'los Sacerdotes Francotiradores no usan la vista para apuntar a sus enemigos. El jugador rival no puede gastar MARCADORES DE SANGRE para añadir -DADOS a un Ataque a Distancia de un Sacerdote Francotirador. En una campaña, trata la Lesión Ojo Perdido como una Recuperación Completa.'],
        ['ACCIÓN Apuntar', 'un Sacerdote Francotirador puede realizar una ACCIÓN de Apuntar. Si lo hace, haz una Tirada de Éxito Arriesgada por la miniatura y añade +2 DADOS a la tirada. Si es un Éxito o un Éxito Crítico, durante el resto de la Activación añade +2 DADOS a las Tiradas de Éxito de los Ataques a Distancia que haga el Sacerdote Francotirador.']],
      'NUEVA ANTIOQUÍA, ÉLITE', 'Devotos de la Iglesia que se ciegan ritualmente como ofrenda a Dios y confían solo en su fe para abatir a Sus enemigos.'),
    U(0, 1, 'Clérigo de Trinchera', 'Trench Cleric', 60, '6"/Infantería', '+1 DADO', '+1 DADO', '0', '32 mm', 'un Clérigo de Trinchera puede tener ' + TODA, [
        ['ACCIÓN ¡Dios está con Nosotros!', 'un Clérigo de Trinchera puede realizar una ACCIÓN de ¡Dios está con Nosotros! Si lo hace, haz una Tirada de Éxito Arriesgada por él. Si es un Éxito o un Éxito Crítico, puedes colocar 1 MARCADOR DE BENDICIÓN junto a una miniatura amiga a 6" o menos del Clérigo de Trinchera.'],
        ['¡Adelante, Soldados Cristianos!', 'las miniaturas amigas con NUEVA ANTIOQUÍA a 8" o menos de un Clérigo de Trinchera tienen la Palabra Clave ANULA MIEDO.']],
      'NUEVA ANTIOQUÍA, ÉLITE, ANULA MIEDO', 'Guerrero santo al que se confían las almas de los soldados de la compañía. Entona plegarias de batalla y puede invocar milagros divinos.'),
    U(0, None, 'Yeomen', 'Yeomen', 30, '6"/Infantería', '+0 DADOS', '+0 DADOS', '0', '25 mm',
      'un Yeoman se puede reclutar con un Fusil de Cerrojo por un coste reducido de 5 ♛. También puede tener ' + TODA, [
        ['Topos de Trinchera', 'los Topos de Trinchera son exploradores que usan los túneles que cruzan la Tierra de Nadie para llegar a posiciones por delante de las trincheras. Hasta 2 Yeomen pueden ascenderse a Topos de Trinchera con la Palabra Clave INFILTRADOR con un coste de +10 ♛ cada uno. Puedes incluir un 3.er Topo de Trinchera si el Valor Umbral de la partida es de 1000 ♛ o más (también en una partida suelta).']],
      'NUEVA ANTIOQUÍA', 'Los soldados básicos de Nueva Antioquía: hombres y mujeres valientes con instrucción estándar que han jurado lealtad al Duque.',
      objetos=[{'nombre': 'Fusil de Cerrojo (coste reducido)', 'en': 'Bolt-Action Rifle', 'coste': 5, 'moneda': 'd', 'restr': '', 'desc': '', 'tipo': '2 Manos', 'alcance': '24"', 'claves': '–', 'reglas': []}]),
    U(0, 5, 'Tropas de Choque', 'Shock Troopers', 45, '6"/Infantería', '+0 DADOS', '+1 DADO', '0', '25 mm', 'una miniatura de Tropas de Choque puede tener ' + TODA, [
        ['Instrucción de Asalto', 'puedes ignorar el Efecto de la Palabra Clave PESADO en 1 Arma Cuerpo a Cuerpo que tenga una miniatura de Tropas de Choque. Aun así, no puede tener más de 1 Pertrecho con la Palabra Clave PESADO.'],
        ['Carga de Choque', 'cuando tires la Bonificación de Carga de una miniatura de Tropas de Choque, tira 1 D6 adicional y usa el dado más alto para determinar la bonificación.']],
      'NUEVA ANTIOQUÍA', 'Tropas de asalto muy entrenadas en armas combinadas y tácticas de equipo de fuego, especialistas en romper las defensas enemigas y maestras del asalto rápido y el cuerpo a cuerpo.'),
    U(0, 2, 'Ingenieros de Combate', 'Combat Engineers', 80, '6"/Infantería', '+1 DADO', '+0 DADOS', '-2', '25 mm',
      'un Ingeniero de Combate siempre tiene Armadura Corporal de Ingeniero y una Pala con la Palabra Clave INNATO. El Modificador de Herida de la Armadura está incluido en el Perfil anterior. También puede tener cualquier Pertrecho de las Tablas de Armería de Nueva Antioquía, salvo Armadura.', [
        ['Demolición de Campaña', 'puedes ignorar el Efecto de la Palabra Clave PESADO en 1 Carga Explosiva que tenga un Ingeniero de Combate. Aun así, no puede tener más de 1 Pertrecho con la Palabra Clave PESADO.'],
        ['Desactivar Mina', 'cuando muevas a un Ingeniero de Combate hasta entrar en contacto con un Marcador o pieza de terreno con la Palabra Clave MINADO, puedes decir que se detendrá e intentará desactivar la mina. Si lo haces, haz una Tirada de Éxito Arriesgada por la miniatura. Si es un Éxito o un Éxito Crítico, el Marcador o pieza de terreno pierde la Palabra Clave MINADO.'],
        ['ACCIÓN Fortificar', 'un Ingeniero de Combate puede realizar una ACCIÓN de Fortificar. Si lo hace, haz una Tirada de Éxito Arriesgada por él. Si es un Éxito o un Éxito Crítico, tiene la Palabra Clave COBERTURA hasta que se aleje de su posición actual.'],
        ['ACCIÓN Colocar Mina', 'un Ingeniero de Combate puede realizar una ACCIÓN de Colocar Mina si está en contacto con una pieza de terreno que mida como máximo 8" por 8" y no tenga la Palabra Clave MINADO. Si lo hace, haz una Tirada de Éxito por la miniatura y añade +2 DADOS a la tirada. Si es un Éxito o un Éxito Crítico, la pieza de terreno obtiene la Palabra Clave MINADO.']],
      'NUEVA ANTIOQUÍA, ANULA MINADO', 'Especialistas en destruir búnkeres, descubrir campos de minas y construir emplazamientos.',
      objetos=[{'nombre': 'Armadura Corporal de Ingeniero', 'en': 'Engineer Body Armour', 'coste': None, 'moneda': None, 'restr': '', 'desc': '', 'tipo': 'Armadura', 'alcance': '–',
                'claves': '-2 MODIFICADOR DE HERIDA, INNATO, ANULA METRALLA',
                'reglas': [['Armadura Balística de Cajón', 'añade -1 DADO DE HERIDA a las Tiradas de Herida que tengan la Palabra Clave METRALLA por una miniatura que tenga Armadura Corporal de Ingeniero, aunque la Tirada de Herida tenga también la Palabra Clave IGNORA ARMADURA.']]}]),
    U(0, 3, 'Infantería Pesada Mecanizada', 'Mechanized Heavy Infantry', None, '6"/Infantería', '+1 DADO', '+0 DADOS', '-2/-3', '40 mm',
      'una miniatura de Infantería Pesada Mecanizada siempre tiene o bien Armadura Reforzada, con un coste de 85 ♛, o bien Armadura Mecánica, con un coste de 95 ♛. Su Armadura tiene la Palabra Clave INNATO, y el Modificador de Herida de la Armadura está incluido en el Perfil anterior. Puede tener cualquier Pertrecho de las Tablas de Armería de Nueva Antioquía, salvo Armadura.',
      [], 'NUEVA ANTIOQUÍA, FUERTE', 'Soldados imponentes y bien acorazados, sometidos a fuertes mejoras químicas, que llevan las armas más pesadas de la banda.', costeTexto='85/95 ♛'),
    U(0, 1, 'Médico de Combate', 'Combat Medic', 65, '6"/Infantería', '+0 DADOS', '+0 DADOS', '-1', '25 mm',
      'un Médico de Combate siempre tiene Armadura Estándar, una Máscara de Gas, un Botiquín y una Misericordia, todos con la Palabra Clave INNATO. El Modificador de Herida de la Armadura está incluido en el Perfil anterior. También puede tener cualquier Pertrecho de las Tablas de Armería de Nueva Antioquía.', [
        ['Médico Experto', 'añade +2 DADOS a la Tirada de Éxito Arriesgada cuando un Médico de Combate realice una ACCIÓN de Tratar con su Botiquín.'],
        ['Rematar a los Caídos', 'por su conocimiento de la anatomía y la fisiología, los médicos son expertos en infligir heridas debilitantes y un dolor atroz. Añade +1 DADO DE HERIDA a las Tiradas de Herida de los Ataques Cuerpo a Cuerpo hechos por un Médico de Combate si el objetivo está Derribado y no tiene las Palabras Clave GRIAL NEGRO o DEMONÍACO.']],
      'NUEVA ANTIOQUÍA, ANULA MIEDO', 'Especialistas muy entrenados que atienden a los heridos y a la vez luchan hombro con hombro en primera línea.'),
]

LEVANTATE = '¡Levántate y sana!: haz una Tirada de Éxito Arriesgada por la miniatura. Si es un Éxito o un Éxito Crítico, elige a la propia miniatura o a 1 miniatura amiga a 3" o menos. La miniatura elegida puede levantarse sin coste para su movimiento, y puedes retirarle hasta D3 MARCADORES DE SANGRE y/o MARCADORES DE INFECCIÓN.'
base = {'nombre': 'El Principado de Nueva Antioquía', 'en': 'The Principality of New Antioch',
        'crear': 'Las Bandas de Nueva Antioquía son Fieles y usan la Palabra Clave de Facción NUEVA ANTIOQUÍA (salvo que se indique otra cosa).',
        'reglas': [['', 'Las siguientes reglas especiales se aplican a las Bandas de Nueva Antioquía (incluidas sus Variantes de Banda).'],
                   ['Equipos de Fuego de Nueva Antioquía', 'una Banda de Nueva Antioquía puede incluir hasta 2 Equipos de Fuego. Cada uno está formado por dos miniaturas cualesquiera de la Banda. Todas las miniaturas de los Equipos de Fuego reciben la Palabra Clave EQUIPO DE FUEGO sin coste adicional en ♛. Las miniaturas con la Palabra Clave EQUIPO DE FUEGO de una Banda de Nueva Antioquía tienen la capacidad Ataque Concentrado:\n• Ataque Concentrado: si una miniatura de un Equipo de Fuego impacta a un objetivo que ya había sido impactado por un ataque del otro miembro de su Equipo de Fuego en la misma Activación conjunta, puedes gastar 3 MARCADORES DE SANGRE para convertir en Tirada de Baño de Sangre la Tirada de Herida de cualquier ataque de la segunda miniatura, aunque el objetivo no esté Derribado.']],
        'armeria': armeria, 'pertrechos': pertrechos, 'unidades': unidades, 'poderes': []}

abisinia = {'nombre': 'Fuerzas Expedicionarias de Abisinia', 'en': 'Expeditionary Forces of Abyssinia', 'crear': '', 'armeria': [], 'unidades': [], 'poderes': [],
    'reglas': [['', 'Las siguientes reglas especiales se aplican a una Banda de las Fuerzas Expedicionarias de Abisinia.'],
        ['Sanadores Abisinios', 'una Banda de las Fuerzas Expedicionarias de Abisinia puede incluir 0-2 Médicos de Combate.'],
        ['Panoplia de Caudillo', 'la Infantería Pesada Mecanizada de una Banda de las Fuerzas Expedicionarias de Abisinia no puede tener Armadura Mecánica.'],
        ['Fe de Etiopía', 'la secta de los Sacerdotes Francotiradores no actúa en la Dinastía Salomónica. Una Banda de las Fuerzas Expedicionarias de Abisinia no puede incluir Sacerdotes Francotiradores.'],
        ['Guardianes de Lalibela', 'una Banda de las Fuerzas Expedicionarias de Abisinia puede incluir 0-1 Clérigo de Trinchera y 0-2 Guerreros Santos. Los Guerreros Santos usan la Entrada de Banda Clérigo de Trinchera, salvo que sustituyen la ACCIÓN ¡Dios está con Nosotros! por estas capacidades:\n• ACCIÓN Salmo Bendito: un Guerrero Santo puede realizar una ACCIÓN de Salmo Bendito. Si lo hace, puedes retirar 1 MARCADOR DE BENDICIÓN del Guerrero Santo y colocarlo junto a una miniatura amiga. Esta ACCIÓN no requiere Tirada de Éxito.\n• ACCIÓN ' + LEVANTATE],
        ['Puntería a Corta Distancia', 'añade +1 DADO a las Tiradas de Éxito de los Ataques a Distancia a Corto Alcance hechos por el Teniente y por cualquier Yeoman de una Banda de las Fuerzas Expedicionarias de Abisinia, salvo que el arma sea una Granada o tenga la Palabra Clave PESADO.'],
        ['Fuerzas de Vanguardia', 'una Banda de las Fuerzas Expedicionarias de Abisinia no puede incluir Topos de Trinchera. En su lugar, hasta 4 Yeomen pueden tener la capacidad Flanqueo por +5 ♛ cada uno.\n• Flanqueo: la primera vez que se despliegue en una partida, una miniatura con esta capacidad puede desplegarse normalmente en su zona de despliegue o en contacto con cualquier borde del campo de batalla y a al menos 8" de cualquier miniatura enemiga. Se despliegan antes que las miniaturas con INFILTRADOR, pero después de todas las demás. Si un escenario obliga a las miniaturas con INFILTRADOR a desplegarse normalmente, estas también deben hacerlo.'],
        ['Nobles Guerreros', 'los Chewa son una élite guerrera tradicional. Las Tropas de Choque y las miniaturas con la Palabra Clave ÉLITE de una Banda de las Fuerzas Expedicionarias de Abisinia pueden tener la capacidad Chewa por +5 ♛ cada una.\n• Chewa: añade +1 DADO a la Tirada de Éxito de un Ataque Cuerpo a Cuerpo hecho por una miniatura con la capacidad Chewa por cada otra miniatura amiga a 1" o menos del objetivo, hasta un máximo de +2 DADOS.'],
        ['Armas de Guerra Móvil', 'una Banda de las Fuerzas Expedicionarias de Abisinia puede tener como máximo 3 Armas a Distancia con la Palabra Clave PESADO.']],
    'pertrechos': [
        P('Shotel', 'Shotel', 5, 'Solo Chewa y ÉLITE', '1 Mano', 'C/C', 'CRÍTICO', [['Rodear el Escudo', 'el Shotel está pensado para superar los escudos enemigos. Ignora los DADOS DE HERIDA o -MODIFICADORES DE HERIDA de los Escudos contra los Ataques Cuerpo a Cuerpo hechos con un Shotel. Las demás Palabras Clave y reglas especiales del Escudo se aplican normalmente.']]),
        P('Agua Bendita de Lalibela', 'Holy Water of Lalibela', 3, 'Límite: 5', 'Equipo', '–', 'CONSUMIBLE', [['Aguas Sanadoras', 'cuando despliegues una miniatura que tenga Agua Bendita de Lalibela, puedes decir que la usará. Si lo haces, hasta el final de la partida, añade +1 DADO cuando esa miniatura haga una Tirada de Éxito para una ACCIÓN que pueda retirar MARCADORES DE SANGRE y/o MARCADORES DE INFECCIÓN de una miniatura.']]),
        P('Anfarro', 'Anfarro', 10, 'Solo Chewa y ÉLITE, Tocado, Límite: 6', 'Equipo', '–', 'ANULA MIEDO', [['Prenda de Honor', 'añade +1 DADO a la Característica de Cuerpo a Cuerpo de una miniatura que tenga un Anfarro.']]),
        P('Tabot', 'Tabot', 4, 'Solo Guerrero Santo, Límite: 1', 'Equipo', '–', '–', [['Recompensas Virtuosas', 'coloca 1 MARCADOR DE BENDICIÓN junto a una miniatura que tenga un Tabot cada vez que una ACCIÓN de una miniatura amiga retire uno o más MARCADORES DE SANGRE y/o MARCADORES DE INFECCIÓN de una o más miniaturas amigas.']], moneda='g'),
    ]}

pontificios = {'nombre': 'Fuerza de Intervención de los Estados Pontificios', 'en': 'Papal States Intervention Force', 'crear': '', 'armeria': [], 'unidades': [], 'poderes': [],
    'reglas': [['', 'Las siguientes reglas especiales se aplican a una Banda de la Fuerza de Intervención de los Estados Pontificios.'],
        ['Lejos de Casa', 'una Banda de la Fuerza de Intervención de los Estados Pontificios no puede incluir Topos de Trinchera.'],
        ['Lector', 'una Banda de la Fuerza de Intervención de los Estados Pontificios debe incluir 1 Clérigo de Trinchera, pero no tiene que incluir un Teniente. Su Clérigo de Trinchera tiene la Palabra Clave LÍDER y esta capacidad adicional:\n• ACCIÓN ' + LEVANTATE],
        ['Fuerza Especializada', 'tienes 500 ♛ y 11 ☼ para reclutar una Banda de la Fuerza de Intervención de los Estados Pontificios para una campaña. Gana 4 ☼ cada vez que pide Refuerzos. En una campaña, su Valor Umbral se reduce en 200 ♛. Al reclutarla como recién llegada o para una partida suelta, reduce en 200 los ♛ que tiene para gastar y aumenta en 11 sus ☼.'],
        ['Bendición Suprema', 'al reclutar una Banda de la Fuerza de Intervención de los Estados Pontificios, debes dar el Crucifijo del Sumo Pontífice a una de sus miniaturas. El Crucifijo que se coge al crear la Banda es gratis y no cuesta ☼ (si se pierde, el de reemplazo se paga normalmente).'],
        ['Guardia Suiza', 'el Teniente y hasta 4 miniaturas de una Banda de la Fuerza de Intervención de los Estados Pontificios pueden tener la Palabra Clave ANULA MIEDO sin coste adicional.']],
    'pertrechos': [
        P('Crucifijo del Sumo Pontífice', "Supreme Pontiff's Crucifix", 3, 'Límite: 1', 'Equipo', '–', '–', [['Reliquia Inspiradora', 'el portador de esta reliquia no termina su Activación tras fallar una Tirada de Éxito Arriesgada.']], moneda='g'),
    ]}

eire = {'nombre': 'Rangers de Éire', 'en': 'Eire Rangers', 'crear': '', 'armeria': [
            A(EQ, 'Balas Perforantes', 'Armour-Piercing Bullets', 5, 'Límite: 2')], 'unidades': [], 'poderes': [], 'pertrechos': [],
    'reglas': [['', 'Las siguientes reglas especiales se aplican a una Banda de los Rangers de Éire.'],
        ['Munición Ungida', 'las miniaturas de una Banda de los Rangers de Éire pueden tener Balas Perforantes con un coste de 5 ♛ cada una. Las Balas Perforantes tienen la estipulación Límite: 2.'],
        ['Berserker', 'el Teniente o uno de los Fianna de una Banda de los Rangers de Éire puede ascenderse a Berserker por +15 ♛. Un Berserker no puede tener Armadura (sí Escudos). Además, tiene la Palabra Clave ANULA MIEDO y nunca se le colocan MARCADORES DE SANGRE bajo ninguna circunstancia.'],
        ['Carnyx', 'un Instrumento Musical de una Banda de los Rangers de Éire puede tener la Palabra Clave MIEDO sin coste adicional en ♛.'],
        ['Fianna', 'los Fianna son famosos guerreros cazadores. Las Tropas de Choque de una Banda de los Rangers de Éire pueden tener las Palabras Clave INFILTRADOR y HOSTIGADOR por +10 ♛ por miniatura.'],
        ['Seguidores de San Patricio', 'el Patrono de una Banda de los Rangers de Éire es siempre un Santo Docto.'],
        ['Tácticas de Golpe y Fuga', 'añade -1 DADO a la tirada de un Ataque Cuerpo a Cuerpo cuyo objetivo sea una miniatura de una Banda de los Rangers de Éire que se esté retirando.'],
        ['Infantería Ligera', 'a las miniaturas de una Banda de los Rangers de Éire se les aplican estas restricciones:\n• Solo puede incluir 1 miniatura de Infantería Pesada Mecanizada, pero puede tener hasta 4 Ingenieros de Combate, y el Límite de Cargas Explosivas pasa a 4.\n• No puede incluir más de 3 miniaturas con Gran Espada/Hacha, y la Infantería Pesada Mecanizada no puede tener Gran Espada/Hacha.\n• Salvo las Grandes Espadas/Hachas, solo la Infantería Pesada Mecanizada puede tener Armas a Distancia y Armas Cuerpo a Cuerpo con la Palabra Clave PESADO. Los Ingenieros de Combate pueden tener Cargas Explosivas.\n• Solo la Infantería Pesada Mecanizada puede tener Armadura Reforzada o Armadura Mecánica.'],
        ['Formación Abierta', 'el Teniente de una Banda de los Rangers de Éire sustituye su capacidad ¡Alto el Fuego! por la Palabra Clave HOSTIGADOR, sin cambio en su coste en ♛.'],
        ['Fuertes en la Fe', 'Éire es un bastión de la Iglesia, con muchos guerreros sacerdotes famosos que van a la guerra. Una Banda de los Rangers de Éire puede incluir 0-2 Clérigos de Trinchera, que sustituyen la capacidad ¡Adelante, Soldados Cristianos! por estas dos:\n• ACCIÓN ' + LEVANTATE + '\n• ACCIÓN ¡Fuera, Serpientes!: elige 1 miniatura enemiga a 12" o menos del Clérigo de Trinchera y di que le ordena arrastrarse sobre el vientre como una serpiente. Después haz una Tirada de Éxito Arriesgada por el Clérigo; añade -1 DADO si la miniatura enemiga va en una peana de 40 mm o más. Si es un Éxito o un Éxito Crítico, la miniatura enemiga queda Derribada.']]}

alba = {'nombre': 'Destacamento de Asalto del Reino de Alba', 'en': 'Kingdom of Alba Assault Detachment', 'crear': '', 'unidades': [], 'poderes': [],
    'armeria': [A(EQ, 'Balas Dum-Dum', 'Dum-Dum Bullets', 5, 'Límite: 3')],
    'reglas': [['', 'Las siguientes reglas especiales se aplican a una Banda del Destacamento de Asalto del Reino de Alba.'],
        ['Gaitas', 'un Instrumento Musical de una Banda del Destacamento de Asalto del Reino de Alba puede mejorarse a unas Gaitas sin coste adicional en ♛. Las miniaturas amigas a 8" o menos de una miniatura con Gaitas tienen la Palabra Clave ANULA MIEDO.'],
        ['Valientes', 'añade +1 DADO a las Tiradas de Éxito de los Chequeos de Moral de una Banda del Destacamento de Asalto del Reino de Alba.'],
        ['Armadura Mecánica Celta', 'las miniaturas con Armadura Mecánica de esta Banda tienen una Bonificación de Carga de D6" (la Armadura Mecánica no la reduce a D3").'],
        ['Forjadores de Claymores', 'las Grandes Espadas/Hachas cuestan 7 ♛ en lugar de 12 para las miniaturas de esta Banda.'],
        ['Acero Frío', 'reduce a la mitad el coste de un Arma Cuerpo a Cuerpo la primera vez que se compra para la Banda. Por ejemplo, la primera Espada/Hacha costaría 2 ♛ y las siguientes 4 ♛ cada una.'],
        ['Munición Dum-Dum', 'las miniaturas de esta Banda pueden tener Balas Dum-Dum con un coste de 5 ♛ cada una. Las Balas Dum-Dum tienen la estipulación Límite: 3.'],
        ['Fuerza de las Tierras Altas', 'el Teniente de esta Banda tiene la Palabra Clave FUERTE sin coste adicional. Además, las Tropas de Choque sustituyen la capacidad Instrucción de Asalto por Legado de los Reivers:\n• Legado de los Reivers: puedes ignorar el Efecto de la Palabra Clave PESADO en 1 Arma Cuerpo a Cuerpo que tenga una miniatura de Tropas de Choque; aun así, no puede tener más de 1 Pertrecho con PESADO. Además, puede equipar y usar un Arma Cuerpo a Cuerpo de 2 Manos como si fuera de 1 Mano.'],
        ['Armadura Ligera', 'solo el Teniente y la Infantería Pesada Mecanizada de esta Banda pueden tener Armadura Mecánica o Armadura Reforzada.'],
        ['Centrados en el Cuerpo a Cuerpo', 'la Infantería Pesada Mecanizada de esta Banda tiene una Característica de Cuerpo a Cuerpo de +1 DADO y una Característica A Distancia de +0 DADOS.'],
        ['Carga Desenfrenada', 'las miniaturas de esta Banda tienen la Palabra Clave IGNORA OBSTÁCULO DEFENDIDO.'],
        ['Suministros Escasos', 'las Escopetas Automáticas, Lanzagranadas, Ametralladoras, Fusiles de Francotirador y Subfusiles tienen un Límite de 1 en esta Banda.']],
    'pertrechos': [
        P('Hacha de Lochaber', 'Lochaber Axe', 20, '', '2 Manos', 'C/C', '+2 DADOS DE HERIDA, BLOQUEO, CRÍTICO, APARATOSO, PESADO', [['Hacha y asta', 'combina la potencia de un hacha de batalla con las cualidades defensivas de un arma de asta.']]),
    ]}

json.dump([base, abisinia, pontificios, eire, alba], open(SALIDA, 'w'), ensure_ascii=False, indent=1)
print('ok', SALIDA)
