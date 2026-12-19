import type { BandaMordheimDatos, GuerreroM } from './tipos';
import { ATRIBUTOS } from './tipos';
import { CATALOGO_M, MISC_M, REGLAS_EQUIPO_M } from './datos';
import {
  armasDe, costeGuerrero, costeUnidad, datosDe, equipoConReglas, equipoDisponible, equipoTexto, miscDisponible, perfilEfectivo, problemasGuerrero,
} from './logica';
import { Check, FilaContador, Regla } from '../components/ui';

interface Props {
  b: BandaMordheimDatos; g: GuerreroM; i: number; abierta: boolean;
  onToggle: () => void; onChange: (fn: (g: GuerreroM) => void) => void; onDuplicar: () => void; onQuitar: () => void;
}

const marcar = (r: Record<string, number>, k: string, v: number) => { if (v > 0) r[k] = v; else delete r[k]; };
const alternar = (arr: string[], k: string) => arr.includes(k) ? arr.filter(x => x !== k) : [...arr, k];

/** Perfil M HA HP F R H I A L (9 casillas con el estilo de los perfiles de la app). */
export function PerfilM({ perfil }: { perfil: Record<string, number | { valor: number; base: number; cambia: boolean }> }) {
  return (
    <div className="stats" style={{ gridTemplateColumns: 'repeat(9, 1fr)' }}>
      {ATRIBUTOS.map(a => {
        const v = perfil[a.clave];
        const x = typeof v === 'number' ? { valor: v, base: v, cambia: false } : v;
        return (
          <div key={a.clave} title={x.cambia ? `${a.nombre}: ${x.base} sin modificar` : a.nombre} className={x.cambia ? 'mod' : ''}>
            <span>{a.clave}</span><b>{x.valor}</b>{x.cambia && <i>{x.base}</i>}
          </div>
        );
      })}
    </div>
  );
}

/** Tabla de las armas que lleva (alcance, fuerza y reglas). */
function TablaArmasM({ nombres }: { nombres: string[] }) {
  if (!nombres.length) return null;
  return (
    <table className="armas">
      <thead><tr><th>Arma</th><th>Alcance</th><th>Fuerza</th></tr></thead>
      <tbody>
        {nombres.map(n => {
          const a = CATALOGO_M[n];
          return (
            <tr key={n}>
              <td><b>{n}</b>{(a.reglas.length > 0 || a.nota) && <small className="reg">{[a.nota, ...a.reglas].filter(Boolean).join(', ')}</small>}</td>
              <td>{a.alcance}</td><td>{a.fuerza}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function TarjetaGuerrero({ b, g, i, abierta, onToggle, onChange, onDuplicar, onQuitar }: Props) {
  const d = datosDe(b, g);
  if (!d) return null;
  const { t, heroe, clase } = d;
  const espada = clase === 'espada';
  const disponibles = equipoDisponible(b, t, heroe);
  const misc = miscDisponible(b, t, heroe);
  const problemas = problemasGuerrero(b, g);
  const resumen = [...equipoTexto(b, g), ...g.mutaciones];
  const conReglas = equipoConReglas(b, g);
  const reglasEquipo = [...new Set(conReglas.flatMap(n => CATALOGO_M[n]?.reglas ?? []))];
  const kt = espada ? 'Espada de Alquiler' : t.jefe ? 'Jefe' : '';

  return (
    <article className={`model ${abierta ? 'open' : ''} ${problemas.length ? 'bad' : ''}`}>
      <button className="mhead" onClick={onToggle}>
        <span className="idx">{i + 1}</span>
        <span className="mt">
          <b>{g.cantidad > 1 ? `${g.cantidad}x ` : ''}{g.nombre || t.nombre}</b>
          {g.nombre && <small>{t.nombre}</small>}
          {kt && <i className={`kt ${espada ? 'k-mercenario' : 'k-personaje'}`}>{kt}</i>}
          <span className="sum">{resumen.length ? resumen.join(' · ') : <i>{t.lista ? 'Sin equipar' : 'No usa armas ni armaduras'}</i>}</span>
          {problemas.length > 0 && <span className="perr">⚠ {problemas.join(' ')}</span>}
        </span>
        <span className="mc">{costeGuerrero(b, g)}<small>co</small></span>
      </button>

      {abierta && (
        <div className="mbody">
          <PerfilM perfil={perfilEfectivo(b, g)} />
          <TablaArmasM nombres={armasDe(b, g)} />

          {clase === 'secuaz' && <>
            <h4>Tamaño del grupo</h4>
            <div className="opts">
              <FilaContador nombre="Miniaturas en el grupo" nota={`(${costeUnidad(b, g)} co c/u con su equipo · todas igual equipadas)`}
                valor={g.cantidad} min={1} max={t.grupo ?? 20} onChange={v => onChange(x => { x.cantidad = v; })} />
            </div>
          </>}

          {espada ? <>
            <h4>Espada de Alquiler <small>{t.coste} co + {t.mantenimiento} co de mantenimiento tras cada partida</small></h4>
            {(t.equipoFijo?.length ?? 0) > 0 && <p className="fixed">Equipo: {t.equipoFijo!.join(', ')}</p>}
            {t.opciones && <div className="opts">{t.opciones.map(o => (
              <Check key={o.nombre} radio grupo={`op-${g.uid}`} nombre={o.nombre} coste="incl." activo={g.eleccion === o.nombre}
                onChange={() => onChange(x => { x.eleccion = o.nombre; })} />
            ))}</div>}
            {t.nota && <p className="hint">{t.nota}</p>}
          </> : t.lista ? <>
            <h4>Equipo <small>{b.listas[t.lista]?.nombre}{clase === 'secuaz' && g.cantidad > 1 ? ' · por miniatura' : ''}</small></h4>
            <p className="fixed">Daga gratis incluida. Máx. 2 armas de cuerpo a cuerpo y 2 de proyectiles.</p>
            <div className="opts">
              {disponibles.map(o => {
                const a = CATALOGO_M[o.nombre];
                const nombre = o.nombre === 'Daga' ? 'Daga adicional' : o.nombre;
                return a?.tipo === 'cc' || a?.tipo === 'proyectil'
                  ? <FilaContador key={o.nombre} nombre={nombre} nota={`(${o.coste} co)`} valor={g.equipo[o.nombre] ?? 0} max={2}
                      onChange={v => onChange(x => marcar(x.equipo, o.nombre, v))} />
                  : <Check key={o.nombre} nombre={nombre} nota={o.soloHeroes ? '(solo Héroes)' : undefined} coste={`${o.coste} co`} activo={!!g.equipo[o.nombre]}
                      onChange={v => onChange(x => marcar(x.equipo, o.nombre, v ? 1 : 0))} />;
              })}
            </div>
          </> : <><h4>Equipo</h4><p className="fixed">No usa armas ni armaduras.</p></>}

          {misc.length > 0 && <details className="rules">
            <summary>Equipo diverso <small>(solo Héroes)</small></summary>
            <p className="hint">Precio base: los objetos raros cuestan además lo que indica la tirada (+3D6…). En la banda inicial solo se pueden comprar los comunes.</p>
            <div className="opts">
              {misc.map(m => (
                <Check key={m.nombre} nombre={m.nombre} nota={`(${m.rareza}${m.variable ? ` · ${m.coste} ${m.variable}` : ''})`} coste={`${m.coste} co`} activo={!!g.equipo[m.nombre]}
                  onChange={v => onChange(x => marcar(x.equipo, m.nombre, v ? 1 : 0))} />
              ))}
            </div>
          </details>}

          {t.mutaciones && b.mutaciones && <>
            <h4>Mutaciones <small>{t.mutaciones.min ? `mín. ${t.mutaciones.min} · ` : ''}la segunda y siguientes cuestan el doble</small></h4>
            <div className="chips">{b.mutaciones.map(o => (
              <button key={o.nombre} className={`chip ${g.mutaciones.includes(o.nombre) ? 'on' : ''}`}
                onClick={() => onChange(x => { x.mutaciones = alternar(x.mutaciones, o.nombre); })}>
                {o.nombre} <small>{o.coste}</small>
              </button>
            ))}</div>
          </>}

          {(t.reglas.length > 0 || reglasEquipo.length > 0 || g.mutaciones.length > 0) && <>
            <h4>Reglas especiales</h4>
            <p className="hint">Pulsa una regla para leerla.</p>
            <div className="reglas">
              {t.reglas.map(r => <Regla key={r.nombre} nombre={r.nombre}><p>{r.texto}</p></Regla>)}
              {g.mutaciones.map(n => <Regla key={n} nombre={n} nota="· mutación"><p>{b.mutaciones?.find(m => m.nombre === n)?.texto}</p></Regla>)}
              {reglasEquipo.map(r => <Regla key={r} nombre={r} nota={MISC_M.some(m => m.nombre === r) ? '· equipo diverso' : '· equipo'}><p>{REGLAS_EQUIPO_M[r]}</p></Regla>)}
            </div>
          </>}

          <p className="hint">
            {espada ? 'Espada de Alquiler · no cuenta para el máximo de guerreros' + (t.habilidades?.length ? ` · Habilidades: ${t.habilidades.join(', ')}` : '')
              : heroe ? `Héroe · empieza con ${t.exp} puntos de experiencia` : t.animal ? 'Secuaz · no gana experiencia' : 'Secuaz · empieza con 0 puntos de experiencia'}
            {!espada && t.habilidades?.length ? ` · Habilidades: ${t.habilidades.join(', ')}` : ''}
            {t.hechicero ? ` · ${t.hechicero}` : ''}
          </p>

          <div className="mfoot">
            <input className="nick" placeholder={clase === 'secuaz' ? 'Nombre del grupo (opcional)' : 'Nombre (opcional)'} maxLength={40} value={g.nombre}
              onChange={e => onChange(x => { x.nombre = e.target.value; })} />
            {!espada && <button className="ghost sm" onClick={onDuplicar}>Duplicar</button>}
            <button className="ghost sm danger" onClick={onQuitar}>Quitar</button>
          </div>
        </div>
      )}
    </article>
  );
}
