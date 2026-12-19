import { useState } from 'react';
import type { Atributo, BandaMordheimDatos, GuerreroM } from './tipos';
import { ATRIBUTOS } from './tipos';
import { CATALOGO_M, HABILIDADES_M, HECHIZOS_M, LESIONES_M, MISC_M, REGLAS_EQUIPO_M } from './datos';
import {
  armasDe, costeGuerrero, costeUnidad, datosDe, desarrollos, equipoConReglas, equipoDisponible, equipoTexto, expDe, ganaExp,
  listasDeLaBanda, listasHabilidades, miscDisponible, perfilEfectivo, problemasGuerrero,
} from './logica';
import { Check, FilaContador, Regla } from '../components/ui';

interface Props {
  b: BandaMordheimDatos; g: GuerreroM; i: number; abierta: boolean; campana: boolean;
  onToggle: () => void; onChange: (fn: (g: GuerreroM) => void) => void; onDuplicar: () => void; onQuitar: () => void;
  onAscender: (listas: string[]) => void;
}

const marcar = (r: Record<string, number>, k: string, v: number) => { if (v > 0) r[k] = v; else delete r[k]; };
const alternar = (arr: string[] | undefined, k: string) => (arr ?? []).includes(k) ? (arr ?? []).filter(x => x !== k) : [...(arr ?? []), k];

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

export function TarjetaGuerrero({ b, g, i, abierta, campana, onToggle, onChange, onDuplicar, onQuitar, onAscender }: Props) {
  const [nuevoObjeto, setNuevoObjeto] = useState('');
  const [listasAsc, setListasAsc] = useState<string[] | null>(null);
  const d = datosDe(b, g);
  if (!d) return null;
  const { t, heroe, clase } = d;
  const espada = clase === 'espada';
  const disponibles = equipoDisponible(b, t, heroe);
  const misc = miscDisponible(b, t, heroe);
  const problemas = problemasGuerrero(b, g);
  const resumen = [...equipoTexto(b, g), ...g.mutaciones, ...(g.habilidades ?? []), ...(g.lesiones ?? [])];
  const conReglas = equipoConReglas(b, g);
  const reglasEquipo = [...new Set(conReglas.flatMap(n => CATALOGO_M[n]?.reglas ?? []))];
  const exp = expDe(b, g);
  const dev = campana && ganaExp(t) ? desarrollos(b, g) : null;
  const listasHab = listasHabilidades(b, g);
  const especiales = listasHab.includes('Especial') ? b.habilidadesEspeciales ?? [] : [];
  const propias = espada ? t.habilidadesPropias ?? [] : [];
  const hechizos = t.hechicero ? HECHIZOS_M[t.hechicero] ?? [] : [];
  const kt = espada ? 'Espada de Alquiler' : g.promovido ? 'Ascendido' : t.jefe ? 'Jefe' : '';

  return (
    <article className={`model ${abierta ? 'open' : ''} ${problemas.length ? 'bad' : ''}`} style={g.muerto ? { opacity: 0.55 } : undefined}>
      <button className="mhead" onClick={onToggle}>
        <span className="idx">{i + 1}</span>
        <span className="mt">
          <b>{g.cantidad > 1 ? `${g.cantidad}x ` : ''}{g.nombre || t.nombre}{g.muerto ? ' ✝' : ''}</b>
          {g.nombre && <small>{t.nombre}</small>}
          {kt && <i className={`kt ${espada ? 'k-mercenario' : 'k-personaje'}`}>{kt}</i>}
          <span className="sum">{resumen.length ? resumen.join(' · ') : <i>{t.lista ? 'Sin equipar' : 'No usa armas ni armaduras'}</i>}</span>
          {dev && <span className="sum">Exp {exp}{dev.pendientes ? <b className="red"> · ¡{dev.pendientes} desarrollo{dev.pendientes > 1 ? 's' : ''} pendiente{dev.pendientes > 1 ? 's' : ''}!</b> : ''}</span>}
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

          {campana && <>
            {ganaExp(t) && dev && <>
              <h4>Experiencia <small>{dev.siguiente ? `siguiente desarrollo a ${dev.siguiente}` : 'sin más desarrollos'}{dev.pendientes ? ` · ${dev.pendientes} pendiente${dev.pendientes > 1 ? 's' : ''}` : ''}</small></h4>
              <div className="opts">
                <FilaContador nombre="Puntos de experiencia" nota={clase === 'secuaz' ? '(del grupo)' : undefined} valor={exp} max={99}
                  onChange={v => onChange(x => { x.exp = v; })} />
              </div>
              <h4>Desarrollos de atributos <small>{clase === 'secuaz' ? 'máx. +1 en cada uno' : `tira 2D6 en la tabla de ${heroe || espada ? 'Héroes' : 'Secuaces'}`}</small></h4>
              <div className="opts">
                {ATRIBUTOS.map(a => (
                  <FilaContador key={a.clave} nombre={a.nombre} valor={g.avances?.[a.clave] ?? 0} max={clase === 'secuaz' ? 1 : 5}
                    onChange={v => onChange(x => { x.avances = { ...(x.avances ?? {}), [a.clave]: v } as Partial<Record<Atributo, number>>; if (!v) delete x.avances![a.clave]; })} />
                ))}
              </div>
            </>}

            {(listasHab.length > 0 || propias.length > 0) && <>
              <h4>Habilidades <small>{[...listasHab, ...(propias.length ? ['Propias'] : [])].join(', ')}</small></h4>
              {[...listasHab.filter(l => l !== 'Especial').map(l => [l, HABILIDADES_M[l] ?? []] as const),
                ...(especiales.length ? [['Especiales de la banda', especiales] as const] : []),
                ...(propias.length ? [['Propias', propias] as const] : [])].map(([lista, habs]) => (
                <div key={lista}>
                  <p className="hint">{lista}</p>
                  <div className="chips">{habs.map(h => (
                    <button key={h.nombre} className={`chip ${(g.habilidades ?? []).includes(h.nombre) ? 'on' : ''}`}
                      onClick={() => onChange(x => { x.habilidades = alternar(x.habilidades, h.nombre); })}>{h.nombre}</button>
                  ))}</div>
                </div>
              ))}
            </>}

            {hechizos.length > 0 && <>
              <h4>{t.hechicero} <small>hechizos o plegarias conocidos</small></h4>
              <div className="chips">{[...hechizos, ...(t.hechicero !== 'Magia Menor' ? HECHIZOS_M['Magia Menor'] ?? [] : [])].map(h => (
                <button key={h} className={`chip ${(g.hechizos ?? []).includes(h) ? 'on' : ''}`}
                  onClick={() => onChange(x => { x.hechizos = alternar(x.hechizos, h); })}>{h}</button>
              ))}</div>
            </>}

            {heroe && <>
              <h4>Heridas graves</h4>
              <div className="chips">{LESIONES_M.map(l => (
                <button key={l.nombre} className={`chip ${(g.lesiones ?? []).includes(l.nombre) ? 'on' : ''}`} title={l.texto}
                  onClick={() => onChange(x => { x.lesiones = alternar(x.lesiones, l.nombre); })}>{l.nombre}</button>
              ))}</div>
            </>}

            <h4>Otro equipo <small>objetos conseguidos en la campaña</small></h4>
            {(g.otros ?? []).length > 0 && <div className="chips">{g.otros!.map(o => (
              <button key={o} className="chip on" title="Quitar" onClick={() => onChange(x => { x.otros = (x.otros ?? []).filter(y => y !== o); })}>{o} ✕</button>
            ))}</div>}
            <form className="mfoot" onSubmit={e => { e.preventDefault(); const v = nuevoObjeto.trim(); if (v) { onChange(x => { x.otros = [...(x.otros ?? []), v]; }); setNuevoObjeto(''); } }}>
              <input className="nick" placeholder="Ej.: Espada de Gromril" maxLength={40} value={nuevoObjeto} onChange={e => setNuevoObjeto(e.target.value)} />
              <button className="ghost sm">Añadir</button>
            </form>

            {clase === 'secuaz' && ganaExp(t) && !g.muerto && <>
              <h4>¡El chaval tiene talento!</h4>
              {listasAsc === null
                ? <button className="ghost sm" onClick={() => setListasAsc([])}>Ascender una miniatura a Héroe</button>
                : <>
                  <p className="hint">Elige dos listas de habilidades de Héroe de la banda.</p>
                  <div className="chips">{listasDeLaBanda(b).filter(l => l !== 'Especial').map(l => (
                    <button key={l} className={`chip ${listasAsc.includes(l) ? 'on' : ''}`} disabled={!listasAsc.includes(l) && listasAsc.length >= 2}
                      onClick={() => setListasAsc(alternar(listasAsc, l))}>{l}</button>
                  ))}</div>
                  <div className="btns">
                    <button className="ghost sm" onClick={() => setListasAsc(null)}>Cancelar</button>
                    <button className="primary" disabled={listasAsc.length !== 2} onClick={() => { onAscender(listasAsc); setListasAsc(null); }}>Ascender</button>
                  </div>
                </>}
            </>}

            <div className="opts">
              <Check nombre={clase === 'secuaz' ? 'Grupo eliminado' : 'Muerto'} nota="(se queda en el historial y no cuenta)" coste="" activo={!!g.muerto}
                onChange={v => onChange(x => { x.muerto = v; })} />
            </div>
          </>}

          {(t.reglas.length > 0 || reglasEquipo.length > 0 || (campana && ((g.habilidades?.length ?? 0) > 0 || (g.lesiones?.length ?? 0) > 0)) || g.mutaciones.length > 0) && <>
            <h4>Reglas especiales</h4>
            <p className="hint">Pulsa una regla para leerla.</p>
            <div className="reglas">
              {t.reglas.map(r => <Regla key={r.nombre} nombre={r.nombre}><p>{r.texto}</p></Regla>)}
              {g.mutaciones.map(n => <Regla key={n} nombre={n} nota="· mutación"><p>{b.mutaciones?.find(m => m.nombre === n)?.texto}</p></Regla>)}
              {(g.habilidades ?? []).map(n => {
                const h = [...Object.values(HABILIDADES_M).flat(), ...(b.habilidadesEspeciales ?? []), ...propias].find(x => x.nombre === n);
                return <Regla key={n} nombre={n} nota="· habilidad"><p>{h?.texto}</p></Regla>;
              })}
              {(g.lesiones ?? []).map(n => <Regla key={n} nombre={n} nota="· herida"><p>{LESIONES_M.find(l => l.nombre === n)?.texto}</p></Regla>)}
              {reglasEquipo.map(r => <Regla key={r} nombre={r} nota={MISC_M.some(m => m.nombre === r) ? '· equipo diverso' : '· equipo'}><p>{REGLAS_EQUIPO_M[r]}</p></Regla>)}
            </div>
          </>}

          <p className="hint">
            {espada ? 'Espada de Alquiler · gana experiencia como un Secuaz y tira en la tabla de Héroes · no cuenta para el máximo de guerreros'
              : heroe ? `Héroe${campana ? '' : ` · empieza con ${t.exp} puntos de experiencia`}` : t.animal ? 'Secuaz · no gana experiencia' : 'Secuaz'}
            {!campana && t.habilidades?.length ? ` · Habilidades: ${t.habilidades.join(', ')}` : ''}
            {!campana && t.hechicero ? ` · ${t.hechicero}` : ''}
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
