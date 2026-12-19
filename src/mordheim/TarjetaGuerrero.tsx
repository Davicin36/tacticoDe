import type { BandaMordheimDatos, GuerreroM } from './tipos';
import { ATRIBUTOS } from './tipos';
import { CATALOGO_M, REGLAS_EQUIPO_M } from './datos';
import { costeGuerrero, costeUnidad, equipoDisponible, equipoTexto, problemasGuerrero, tipoDe } from './logica';
import { Check, FilaContador, Regla } from '../components/ui';

interface Props {
  b: BandaMordheimDatos; g: GuerreroM; i: number; abierta: boolean;
  onToggle: () => void; onChange: (fn: (g: GuerreroM) => void) => void; onDuplicar: () => void; onQuitar: () => void;
}

const marcar = (r: Record<string, number>, k: string, v: number) => { if (v > 0) r[k] = v; else delete r[k]; };

/** Perfil M HA HP F R H I A L (9 casillas con el estilo de los perfiles de la app). */
export function PerfilM({ perfil }: { perfil: Record<string, number> }) {
  return (
    <div className="stats" style={{ gridTemplateColumns: 'repeat(9, 1fr)' }}>
      {ATRIBUTOS.map(a => <div key={a.clave} title={a.nombre}><span>{a.clave}</span><b>{perfil[a.clave]}</b></div>)}
    </div>
  );
}

/** Tabla de las armas que lleva (alcance, fuerza y reglas). */
function TablaArmasM({ g, conDaga }: { g: GuerreroM; conDaga: boolean }) {
  const nombres = [...new Set([...(conDaga ? ['Daga'] : []), ...Object.keys(g.equipo)])]
    .filter(n => CATALOGO_M[n] && (CATALOGO_M[n].tipo === 'cc' || CATALOGO_M[n].tipo === 'proyectil'));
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
  const d = tipoDe(b, g.tipo);
  if (!d) return null;
  const { t, heroe } = d;
  const disponibles = equipoDisponible(b, t, heroe);
  const problemas = problemasGuerrero(b, g);
  const conDaga = !!t.lista;
  const resumen = [...equipoTexto(g, conDaga), ...g.mutaciones];
  const reglasEquipo = [...new Set(Object.keys(g.equipo).flatMap(n => CATALOGO_M[n]?.reglas ?? []))];

  return (
    <article className={`model ${abierta ? 'open' : ''} ${problemas.length ? 'bad' : ''}`}>
      <button className="mhead" onClick={onToggle}>
        <span className="idx">{i + 1}</span>
        <span className="mt">
          <b>{g.cantidad > 1 ? `${g.cantidad}x ` : ''}{g.nombre || t.nombre}</b>
          {g.nombre && <small>{t.nombre}</small>}
          {t.jefe && <i className="kt k-personaje">Jefe</i>}
          <span className="sum">{resumen.length ? resumen.join(' · ') : <i>{t.lista ? 'Sin equipar' : 'No usa armas ni armaduras'}</i>}</span>
          {problemas.length > 0 && <span className="perr">⚠ {problemas.join(' ')}</span>}
        </span>
        <span className="mc">{costeGuerrero(b, g)}<small>co</small></span>
      </button>

      {abierta && (
        <div className="mbody">
          <PerfilM perfil={t.perfil} />
          <TablaArmasM g={g} conDaga={conDaga} />

          {!heroe && <>
            <h4>Tamaño del grupo</h4>
            <div className="opts">
              <FilaContador nombre="Miniaturas en el grupo" nota={`(${costeUnidad(b, g)} co c/u con su equipo · todas igual equipadas)`}
                valor={g.cantidad} min={1} max={t.grupo ?? 20} onChange={v => onChange(x => { x.cantidad = v; })} />
            </div>
          </>}

          {t.lista ? <>
            <h4>Equipo <small>{b.listas[t.lista]?.nombre}{!heroe && g.cantidad > 1 ? ' · por miniatura' : ''}</small></h4>
            <p className="fixed">Daga gratis incluida. Máx. 2 armas de cuerpo a cuerpo y 2 de proyectiles.</p>
            <div className="opts">
              {disponibles.map(o => {
                const a = CATALOGO_M[o.nombre];
                const nombre = o.nombre === 'Daga' ? 'Daga adicional' : o.nombre;
                const nota = o.soloHeroes ? '(solo Héroes)' : a?.tipo === 'armadura' ? '' : undefined;
                return a?.tipo === 'cc' || a?.tipo === 'proyectil'
                  ? <FilaContador key={o.nombre} nombre={nombre} nota={`(${o.coste} co)`} valor={g.equipo[o.nombre] ?? 0} max={2}
                      onChange={v => onChange(x => marcar(x.equipo, o.nombre, v))} />
                  : <Check key={o.nombre} nombre={nombre} nota={nota || undefined} coste={`${o.coste} co`} activo={!!g.equipo[o.nombre]}
                      onChange={v => onChange(x => marcar(x.equipo, o.nombre, v ? 1 : 0))} />;
              })}
            </div>
          </> : <><h4>Equipo</h4><p className="fixed">No usa armas ni armaduras.</p></>}

          {t.mutaciones && b.mutaciones && <>
            <h4>Mutaciones <small>{t.mutaciones.min ? `mín. ${t.mutaciones.min} · ` : ''}la segunda y siguientes cuestan el doble</small></h4>
            <div className="chips">{b.mutaciones.map(o => (
              <button key={o.nombre} className={`chip ${g.mutaciones.includes(o.nombre) ? 'on' : ''}`}
                onClick={() => onChange(x => { x.mutaciones = x.mutaciones.includes(o.nombre) ? x.mutaciones.filter(n => n !== o.nombre) : [...x.mutaciones, o.nombre]; })}>
                {o.nombre} <small>{o.coste}</small>
              </button>
            ))}</div>
            {g.mutaciones.length > 0 && <div className="reglas">{g.mutaciones.map(n => {
              const m = b.mutaciones!.find(x => x.nombre === n);
              return m && <Regla key={n} nombre={n}><p>{m.texto}</p></Regla>;
            })}</div>}
          </>}

          {(t.reglas.length > 0 || reglasEquipo.length > 0) && <>
            <h4>Reglas especiales</h4>
            <p className="hint">Pulsa una regla para leerla.</p>
            <div className="reglas">
              {t.reglas.map(r => <Regla key={r.nombre} nombre={r.nombre}><p>{r.texto}</p></Regla>)}
              {reglasEquipo.map(r => <Regla key={r} nombre={r} nota="· equipo"><p>{REGLAS_EQUIPO_M[r]}</p></Regla>)}
            </div>
          </>}

          <p className="hint">
            {heroe ? `Héroe · empieza con ${t.exp} puntos de experiencia` : t.animal ? 'Secuaz · no gana experiencia' : 'Secuaz · empieza con 0 puntos de experiencia'}
            {t.habilidades?.length ? ` · Habilidades: ${t.habilidades.join(', ')}` : ''}
            {t.hechicero ? ` · ${t.hechicero}` : ''}
          </p>

          <div className="mfoot">
            <input className="nick" placeholder={heroe ? 'Nombre (opcional)' : 'Nombre del grupo (opcional)'} maxLength={40} value={g.nombre}
              onChange={e => onChange(x => { x.nombre = e.target.value; })} />
            <button className="ghost sm" onClick={onDuplicar}>Duplicar</button>
            <button className="ghost sm danger" onClick={onQuitar}>Quitar</button>
          </div>
        </div>
      )}
    </article>
  );
}
