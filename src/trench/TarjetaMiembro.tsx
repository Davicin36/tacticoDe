import type { MiembroTC, PerfilPertrecho, UnidadTC } from './tipos';
import {
  CATEGORIAS, costeMiembro, cumpleSolo, equipoTexto, mejorasPara, numPoderes, perfilDe, poderesFijos, poderesPara, precio,
  problemasMiembro, propiosFijos, propiosOpcionales, unidadDe, type Contexto,
} from './logica';
import { Check, Regla } from '../components/ui';

/** Perfil de Trench Crusade: Movimiento, A Distancia, Cuerpo a Cuerpo, Armadura y Peana. */
export function PerfilTC({ u }: { u: UnidadTC }) {
  const casillas: [string, string, string][] = [
    ['Mov', u.mov, 'Movimiento'], ['Dist', u.dist, 'A Distancia'], ['CaC', u.cac, 'Cuerpo a Cuerpo'], ['Arm', u.arm, 'Armadura'], ['Peana', u.peana, 'Peana'],
  ];
  return (
    <div className="stats" style={{ gridTemplateColumns: '1.4fr repeat(3, 1fr) 1fr' }}>
      {casillas.map(([k, v, t]) => <div key={k} title={t}><span>{k}</span><b style={{ fontSize: 12 }}>{v.replace(' DADOS', ' D').replace(' DADO', ' D')}</b></div>)}
    </div>
  );
}

/** Texto de un Pertrecho: tipo, alcance, palabras clave y reglas. */
export function TextoPertrecho({ p }: { p: PerfilPertrecho }) {
  return <>
    <p><b>{p.tipo || '—'}</b> · {p.alcance || '—'}{p.claves && p.claves !== '–' ? ` · ${p.claves}` : ''}</p>
    {p.reglas.map(([t, x], i) => <p key={i}>{t && <b>{t}: </b>}{x}</p>)}
  </>;
}

interface Props {
  c: Contexto; m: MiembroTC; i: number; abierta: boolean;
  onToggle: () => void; onChange: (fn: (m: MiembroTC) => void) => void; onDuplicar: () => void; onQuitar: () => void;
}

const alternar = (lista: string[] | undefined, x: string, v: boolean) => v ? [...(lista ?? []), x] : (lista ?? []).filter(y => y !== x);

export function TarjetaMiembro({ c, m, i, abierta, onToggle, onChange, onDuplicar, onQuitar }: Props) {
  const u = unidadDe(c, m);
  if (!u) return null;
  const problemas = problemasMiembro(c, m);
  const coste = costeMiembro(c, m);
  const eq = equipoTexto(c, m);
  const armeria = u.sinArmeria ? [] : c.armeria.filter(a => cumpleSolo(a, u));
  const mejoras = mejorasPara(c, u);
  const poderes = poderesPara(c, u);
  const fijosP = poderesFijos(c, u);
  const usados = [...(u.fijos ?? []), ...m.equipo, ...propiosFijos(u).map(p => p.nombre), ...(m.propios ?? [])];
  const conPerfil = [...new Set(usados)].map(n => perfilDe(c, n, u)).filter(Boolean) as PerfilPertrecho[];

  return (
    <article className={`model ${abierta ? 'open' : ''} ${problemas.length ? 'bad' : ''}`}>
      <button className="mhead" onClick={onToggle}>
        <span className="idx">{i + 1}</span>
        <span className="mt">
          <b>{u.nombre}</b>
          {u.mercenario && <i className="kt k-mercenario">Mercenario</i>}
          {!u.mercenario && u.claves.includes('ÉLITE') && <i className="kt k-personaje">Élite</i>}
          <span className="sum">{eq.length ? eq.join(' · ') : <i>Sin Pertrechos</i>}</span>
          {problemas.length > 0 && <span className="perr">⚠ {problemas.join(' ')}</span>}
        </span>
        <span className="mc">{coste.d}<small>♛{coste.g ? ` +${coste.g}☼` : ''}</small></span>
      </button>

      {abierta && (
        <div className="mbody">
          <PerfilTC u={u} />
          <p className="hint">{u.claves}</p>
          {u.nota && <p className="hint">{u.nota}</p>}
          {u.pertrechos && <p className="hint"><b>Pertrechos:</b> {u.pertrechos}</p>}

          {propiosOpcionales(u).length > 0 && <>
            <h4>Pertrechos propios</h4>
            <div className="opts">{propiosOpcionales(u).map(p => (
              <Check key={p.nombre} nombre={p.nombre} coste={`+${precio(p.coste, p.moneda)}`} activo={!!m.propios?.includes(p.nombre)}
                onChange={v => onChange(x => { x.propios = alternar(x.propios, p.nombre, v); })} />
            ))}</div>
          </>}

          {mejoras.length > 0 && <>
            <h4>Mejoras</h4>
            <div className="opts">{mejoras.map(mj => (
              <Check key={mj.nombre} nombre={mj.nombre} nota={mj.restr ? `(${mj.restr})` : undefined} coste={`+${precio(mj.coste, mj.moneda)}`}
                activo={!!m.mejoras?.includes(mj.nombre)} onChange={v => onChange(x => { x.mejoras = alternar(x.mejoras, mj.nombre, v); })} />
            ))}</div>
          </>}

          {poderes.length > 0 && <>
            <h4>Poderes Goéticos <small>hasta {numPoderes(u)}</small></h4>
            <div className="opts">{poderes.map(p => (
              <Check key={p.nombre} nombre={p.nombre} nota={`(${p.clase}${p.restr ? ` · ${p.restr}` : ''})`} coste={`+${precio(p.coste, p.moneda)}`}
                activo={!!m.poderes?.includes(p.nombre)} onChange={v => onChange(x => { x.poderes = alternar(x.poderes, p.nombre, v); })} />
            ))}</div>
          </>}

          {armeria.length > 0 && <>
            <h4>Armería</h4>
            {CATEGORIAS.concat([...new Set(armeria.map(a => a.cat))].filter(k => !CATEGORIAS.includes(k))).map(cat => {
              const its = armeria.filter(a => a.cat === cat);
              if (!its.length) return null;
              return (
                <details key={cat} className="rules" open={its.some(a => m.equipo.includes(a.nombre))}>
                  <summary>{cat} {its.filter(a => m.equipo.includes(a.nombre)).length ? `· ${its.filter(a => m.equipo.includes(a.nombre)).length}` : ''}</summary>
                  <div className="opts">{its.map(a => (
                    <Check key={a.nombre} nombre={a.nombre} nota={a.restr ? `(${a.restr})` : undefined} coste={`+${precio(a.coste, a.moneda)}`}
                      activo={m.equipo.includes(a.nombre)} onChange={v => onChange(x => { x.equipo = alternar(x.equipo, a.nombre, v); })} />
                  ))}</div>
                </details>
              );
            })}
          </>}

          <h4>Reglas</h4>
          <p className="hint">Pulsa una regla para leerla.</p>
          <div className="reglas">
            {u.capacidades.filter(([t, x]) => t || x).map(([t, x], k) => <Regla key={k} nombre={t || 'Capacidad'}><p style={{ whiteSpace: 'pre-line' }}>{x}</p></Regla>)}
            {conPerfil.map(p => <Regla key={p.nombre} nombre={p.nombre} nota="· pertrecho"><TextoPertrecho p={p} /></Regla>)}
            {[...fijosP, ...c.poderes.filter(p => m.poderes?.includes(p.nombre))].map(p => (
              <Regla key={p.nombre} nombre={p.nombre} nota={`· ${p.clase}`}>{p.texto.map(([t, x], k) => <p key={k}>{t && <b>{t}: </b>}{x}</p>)}</Regla>
            ))}
            {mejoras.filter(x => m.mejoras?.includes(x.nombre)).map(x => <Regla key={x.nombre} nombre={x.nombre} nota="· mejora"><p>{x.texto}</p></Regla>)}
          </div>

          <div className="mfoot">
            <button className="ghost sm" onClick={onDuplicar}>Duplicar</button>
            <button className="ghost sm danger" onClick={onQuitar}>Quitar</button>
          </div>
        </div>
      )}
    </article>
  );
}
