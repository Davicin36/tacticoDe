import type { EjercitoWM, EntradaWM, ListaWarmaster, UnidadWM } from './tipos';
import { NOMBRE_TIPO } from './tipos';
import { OBJETOS_WM, REGIMIENTOS } from './datos';
import {
  agregadosPara, costeEntrada, costeObjeto, esHechicero, esPersonaje, especialesPara, extrasTexto, maximo, mejorasPara, monturasPara,
  objetosPara, problemasEntrada, reglasDe, unidadDe, usados, varianteDe,
} from './logica';
import { Check, Regla } from '../components/ui';

/** Perfil de Warmaster: Tipo, Ataques, Impactos, Armadura, Mando y Tamaño. */
export function PerfilWM({ u }: { u: UnidadWM }) {
  const casillas: [string, string, string][] = [
    ['Tipo', NOMBRE_TIPO[u.tipo], 'Tipo'], ['A', u.ataques, 'Ataques'], ['I', u.impactos, 'Impactos'],
    ['Arm', u.armadura, 'Armadura'], ['M', u.mando, 'Mando'], ['Tam', u.tamano, 'Tamaño de la unidad (peanas)'],
  ];
  return (
    <div className="stats" style={{ gridTemplateColumns: '2.2fr repeat(5, 1fr)' }}>
      {casillas.map(([k, v, t]) => <div key={k} title={t}><span>{k}</span><b style={k === 'Tipo' ? { fontSize: 12 } : undefined}>{v}</b></div>)}
    </div>
  );
}

interface Props {
  l: ListaWarmaster; ej: EjercitoWM; e: EntradaWM; i: number; abierta: boolean;
  onToggle: () => void; onChange: (fn: (e: EntradaWM) => void) => void; onDuplicar: () => void; onQuitar: () => void;
}

export function TarjetaUnidad({ l, ej, e, i, abierta, onToggle, onChange, onDuplicar, onQuitar }: Props) {
  const u = unidadDe(ej, e);
  if (!u) return null;
  const problemas = problemasEntrada(l, e);
  const extras = extrasTexto(e);
  const monturas = e.ror ? [] : monturasPara(ej, u);
  const especiales = e.ror ? [] : especialesPara(ej, u);
  const agregados = e.ror ? [] : agregadosPara(ej, u);
  const mejoras = e.ror ? [] : mejorasPara(ej, u);
  const objetos = objetosPara(e, u);
  const usadosObj = new Set(l.unidades.filter(x => x.uid !== e.uid).map(x => x.objeto));
  const lleno = (m: UnidadWM) => { const mx = maximo(m, l.puntos); return mx !== null && usados(l, m.nombre) >= mx; };
  const reglas = [
    ...reglasDe(ej, u, e.ror),
    ...[e.montura, e.especial, e.agregado].map(n => ej.unidades.find(x => x.nombre === n)).filter(Boolean).flatMap(m => reglasDe(ej, m!)),
  ];
  const rorIdx = e.ror ? REGIMIENTOS.unidades.findIndex(x => x.nombre === u.nombre) : -1;
  const kt = e.ror ? 'Regimiento de Renombre' : esPersonaje(u) ? NOMBRE_TIPO[u.tipo] : '';

  return (
    <article className={`model ${abierta ? 'open' : ''} ${problemas.length ? 'bad' : ''}`}>
      <button className="mhead" onClick={onToggle}>
        <span className="idx">{i + 1}</span>
        <span className="mt">
          <b>{u.nombre}</b>
          {kt && <i className={`kt ${e.ror ? 'k-mercenario' : 'k-personaje'}`}>{kt}</i>}
          <span className="sum">{extras.length ? extras.join(' · ') : <i>{NOMBRE_TIPO[u.tipo]}</i>}</span>
          {problemas.length > 0 && <span className="perr">⚠ {problemas.join(' ')}</span>}
        </span>
        <span className="mc">{costeEntrada(ej, e)}<small>pts</small></span>
      </button>

      {abierta && (
        <div className="mbody">
          <PerfilWM u={u} />

          {agregados.length > 0 && <>
            <h4>Peana añadida</h4>
            <div className="opts">{agregados.map(a => (
              <Check key={a.nombre} nombre={a.nombre} nota={`(+1 peana · ${usados(l, a.nombre)}/${maximo(a, l.puntos) ?? '∞'})`} coste={`+${a.coste}`} activo={e.agregado === a.nombre}
                onChange={v => onChange(x => { if (v) x.agregado = a.nombre; else delete x.agregado; })} />
            ))}</div>
          </>}

          {monturas.length > 0 && <>
            <h4>Montura</h4>
            <div className="opts">
              <Check radio grupo={`mo-${e.uid}`} nombre="A pie" coste="" activo={!e.montura} onChange={() => onChange(x => { delete x.montura; })} />
              {monturas.map(m => (
                <Check key={m.nombre} radio grupo={`mo-${e.uid}`} nombre={m.nombre} coste={`+${m.coste}`}
                  nota={`(${NOMBRE_TIPO[m.tipo].toLowerCase()}, ${m.ataques} A${lleno(m) && e.montura !== m.nombre ? ' · ya tienes el máximo' : ''})`}
                  activo={e.montura === m.nombre} onChange={() => onChange(x => { x.montura = m.nombre; })} />
              ))}
            </div>
          </>}

          {(especiales.length > 0 || mejoras.length > 0) && <>
            <h4>Mejoras</h4>
            <div className="opts">
              {especiales.map(m => (
                <Check key={m.nombre} nombre={m.nombre} coste={`+${m.coste}`} activo={e.especial === m.nombre}
                  onChange={v => onChange(x => { if (v) x.especial = m.nombre; else delete x.especial; })} />
              ))}
              {mejoras.map(m => (
                <Check key={m.nombre} nombre={m.nombre} coste={`+${m.coste}`} activo={!!e.mejoras?.includes(m.nombre)}
                  onChange={v => onChange(x => { x.mejoras = v ? [...(x.mejoras ?? []), m.nombre] : (x.mejoras ?? []).filter(y => y !== m.nombre); })} />
              ))}
            </div>
          </>}

          {objetos.length > 0 && <>
            <h4>Objeto mágico <small>uno por unidad o personaje · cada objeto una vez en el ejército</small></h4>
            <div className="opts">
              <Check radio grupo={`ob-${e.uid}`} nombre="Ninguno" coste="" activo={!e.objeto} onChange={() => onChange(x => { delete x.objeto; })} />
              {objetos.map(o => {
                const v = varianteDe(o, u);
                const ocupado = usadosObj.has(o.id);
                return (
                  <Check key={o.id} radio grupo={`ob-${e.uid}`} nombre={o.nombre}
                    nota={`(${o.tipo === 'estandarte' ? 'estandarte' : o.tipo === 'arma' ? 'arma' : 'artefacto'}${v?.nombre ? ` ${v.nombre}` : ''}${ocupado ? ' · ya lo lleva otra unidad' : ''})`}
                    coste={`+${costeObjeto(o, u)}`} activo={e.objeto === o.id} onChange={() => onChange(x => { x.objeto = o.id; })} />
                );
              })}
            </div>
            {e.objeto && <p className="hint">{OBJETOS_WM.find(o => o.id === e.objeto)?.texto}</p>}
          </>}

          {(reglas.length > 0 || (esPersonaje(u) && esHechicero(e, u) && ej.hechizos.length > 0) || e.ror) && <>
            <h4>Reglas especiales</h4>
            <p className="hint">Pulsa una regla para leerla.</p>
            <div className="reglas">
              {reglas.map(([t, x]) => <Regla key={t} nombre={t}><p>{x}</p></Regla>)}
              {e.ror && rorIdx >= 0 && REGIMIENTOS.cuentaComo && <Regla nombre="Contratación" nota="· Regimiento de Renombre"><p>{REGIMIENTOS.cuentaComo[rorIdx]}</p></Regla>}
              {esHechicero(e, u) && ej.hechizos.map(([n, d, a, t]) => <Regla key={n} nombre={n} nota={`· hechizo · ${d} · ${a}`}><p>{t}</p></Regla>)}
            </div>
          </>}

          <div className="mfoot">
            <button className="ghost sm" onClick={onDuplicar}>Duplicar</button>
            <button className="ghost sm danger" onClick={onQuitar}>Quitar</button>
          </div>
        </div>
      )}
    </article>
  );
}
