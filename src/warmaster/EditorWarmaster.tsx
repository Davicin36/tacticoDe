import { useState } from 'react';
import type { EntradaWM, ListaWarmaster, UnidadWM } from './tipos';
import { NOMBRE_TIPO } from './tipos';
import { OBJETOS_WM, REGIMIENTOS, REGLAS_OBJETOS } from './datos';
import {
  comprables, costeTotal, ejercitoDe, esPersonaje, esTropa, listaComoTexto, maximo, miles, minimo, nuevaEntrada, problemasListaWM,
  regimientosDisponibles, retirada, unidadDe, usados,
} from './logica';
import { PerfilWM, TarjetaUnidad } from './TarjetaUnidad';
import { exportarListaWarmaster } from '../logic/almacen';
import { descargar, nombreArchivo } from '../logic/descargar';
import { nuevoId } from '../logic/banda';
import { Modal, Regla } from '../components/ui';

interface Props {
  lista: ListaWarmaster;
  onCambiar: (fn: (l: ListaWarmaster) => void) => void; onVolver: () => void; onBorrar: () => void; onDuplicar: () => void;
}
type ModalAbierto = null | 'anadir' | 'editar' | 'texto' | 'borrar';

const limite = (mn: number, mx: number | null) => mx === null ? (mn ? `mín. ${mn}` : 'sin límite') : `${mn}–${mx}`;

export function EditorWarmaster({ lista, onCambiar, onVolver, onBorrar, onDuplicar }: Props) {
  const ej = ejercitoDe(lista);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<ModalAbierto>(null);
  const [copiado, setCopiado] = useState('');
  const [generando, setGenerando] = useState(false);

  const total = costeTotal(lista), quedan = lista.puntos - total;
  const problemas = problemasListaWM(lista);
  const r = retirada(lista);
  const rorDisp = regimientosDisponibles(lista.ejercito);
  const maxRor = miles(lista.puntos);

  const cambiarE = (uid: string, fn: (e: EntradaWM) => void) =>
    onCambiar(l => { const e = l.unidades.find(x => x.uid === uid); if (e) fn(e); });

  const anadir = (u: UnidadWM, ror = false) => {
    const e = nuevaEntrada(u, ror);
    onCambiar(l => { l.unidades.push(e); });
    setAbiertas({ [e.uid]: true });
    setModal(null);
    requestAnimationFrame(() => document.getElementById(`u-${e.uid}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };

  const exportarPdf = async () => {
    setGenerando(true);
    try {
      const { descargarPdfWarmaster } = await import('./pdf');
      descargarPdfWarmaster(lista);
    } finally {
      setGenerando(false);
    }
  };

  const grupo = (filtro: (u: UnidadWM, e: EntradaWM) => boolean) => lista.unidades
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => { const u = unidadDe(ej, e); return !!u && filtro(u, e); })
    .map(({ e, i }) => (
      <div id={`u-${e.uid}`} key={e.uid}>
        <TarjetaUnidad l={lista} ej={ej} e={e} i={i} abierta={!!abiertas[e.uid]}
          onToggle={() => setAbiertas(a => ({ ...a, [e.uid]: !a[e.uid] }))}
          onChange={fn => cambiarE(e.uid, fn)}
          onDuplicar={() => onCambiar(l => { const x: EntradaWM = { ...structuredClone(e), uid: nuevoId() }; delete x.objeto; l.unidades.splice(i + 1, 0, x); })}
          onQuitar={() => onCambiar(l => { l.unidades = l.unidades.filter(x => x.uid !== e.uid); })} />
      </div>
    ));
  const personajes = grupo((u, e) => !e.ror && esPersonaje(u));
  const tropas = grupo((u, e) => !e.ror && esTropa(u));
  const ror = grupo((_, e) => !!e.ror);

  const boton = (u: UnidadWM, esRor = false) => {
    const n = esRor ? lista.unidades.filter(e => e.ror && e.unidad === u.nombre).length : usados(lista, u.nombre);
    const mx = esRor ? 1 : maximo(u, lista.puntos);
    const lleno = mx !== null && n >= mx;
    return (
      <button key={u.nombre} className={`pick ${(u.coste ?? 0) > quedan || lleno ? 'dim' : ''}`} onClick={() => anadir(u, esRor)}>
        <span className="pn"><b>{u.nombre}</b><em>{u.coste} pts{mx !== null ? ` · ${n}/${mx}` : ''}</em></span>
        <PerfilWM u={u} />
      </button>
    );
  };
  const disponibles = comprables(ej);
  const extras = ej.unidades.filter(u => !disponibles.includes(u));

  return (
    <>
      <header className="top sticky">
        <div className="bar">
          <button className="back" onClick={onVolver} aria-label="Volver">‹</button>
          <div className="ttl"><b>{lista.nombre}</b><span className="fac f-warmaster">{ej.nombre}</span></div>
          <button className="ghost sm" onClick={() => setModal('editar')}>Editar</button>
        </div>
        <div className={`meter ${total > lista.puntos ? 'over' : ''}`}><div style={{ width: `${Math.min(100, (total / lista.puntos) * 100)}%` }} /></div>
        <div className="nums">
          <span><b>{total}</b>/{lista.puntos} pts</span>
          <span>Quedan <b className={quedan < 0 ? 'red' : ''}>{quedan}</b></span>
          <span><b>{r.unidades}</b> unidades</span>
          <span>Retirada <b>{r.bajas}</b></span>
        </div>
      </header>

      <main className="wrap">
        {problemas.length > 0
          ? <div className="issues"><b>⚠ Revisa el ejército</b><ul>{problemas.map(p => <li key={p}>{p}</li>)}</ul></div>
          : <div className="okbox">✔ Ejército válido</div>}

        <h2 className="sec">Personajes</h2>
        <div className="models">
          {personajes}
          {personajes.length === 0 && <p className="empty">Empieza por el General.</p>}
        </div>
        <h2 className="sec">Tropas</h2>
        <div className="models">
          {tropas}
          {tropas.length === 0 && <p className="empty">Añade las unidades de tropa del ejército.</p>}
        </div>
        {ror.length > 0 && <>
          <h2 className="sec">Regimientos de Renombre</h2>
          <div className="models">{ror}</div>
        </>}
        <button className="big" onClick={() => setModal('anadir')}>+ Añadir unidad</button>

        {ej.reglasEjercito.length > 0 && (
          <details className="rules">
            <summary>Reglas del ejército</summary>
            {ej.reglasEjercito.map(([t, x]) => <Regla key={t} nombre={t}><p>{x}</p></Regla>)}
          </details>
        )}
        {ej.hechizos.length > 0 && (
          <details className="rules">
            <summary>Hechizos</summary>
            {ej.hechizos.map(([n, d, a, t]) => <Regla key={n} nombre={n} nota={`· ${d} para lanzarlo · alcance ${a}`}><p>{t}</p></Regla>)}
          </details>
        )}
        <details className="rules">
          <summary>Objetos mágicos</summary>
          {REGLAS_OBJETOS.map(([t, x]) => <Regla key={t} nombre={t}><p>{x}</p></Regla>)}
          {OBJETOS_WM.map(o => (
            <Regla key={o.id} nombre={o.nombre} nota={`· ${o.variantes ? o.variantes.map(v => `${v.nombre ? `${v.nombre} ` : ''}${v.coste} (${v.nota})`).join(', ') : `${o.coste} pts`}${o.solo ? ` · solo ${o.solo.join(', ')}` : ''}`}>
              <p>{o.texto}</p>
            </Regla>
          ))}
        </details>
        <details className="rules">
          <summary>Elección del ejército</summary>
          <ul>
            <li>Un único General. Los mínimos y máximos son por cada 1000 puntos completos ({miles(lista.puntos)} con {lista.puntos} puntos); por debajo de 1000 no hay mínimos.</li>
            <li>El ejército se retira al perder la mitad de sus unidades (redondeando arriba), sin contar personajes{ej.rupturaSolo ? `; en ${ej.nombre} solo cuentan ${ej.rupturaSolo.join(', ')}` : ''}.</li>
            {ej.unidades.filter(u => !u.invocada).map(u => (
              <li key={u.nombre}><b>{u.nombre}</b> ({NOMBRE_TIPO[u.tipo].toLowerCase()}): {u.coste} pts · {limite(minimo(u, lista.puntos), maximo(u, lista.puntos))}</li>
            ))}
            {(ej.maxConjunto ?? []).map(c => <li key={c.texto}>{c.texto}</li>)}
          </ul>
        </details>
        {rorDisp.length > 0 && (
          <details className="rules">
            <summary>Regimientos de Renombre</summary>
            {REGIMIENTOS.reglasEjercito.map(([t, x]) => <Regla key={t} nombre={t}><p>{x}</p></Regla>)}
          </details>
        )}

        <div className="actions">
          <button className="ghost" onClick={() => setModal('texto')}>Ver como texto</button>
          <button className="ghost" onClick={exportarPdf} disabled={generando}>{generando ? 'Generando…' : 'Exportar PDF'}</button>
          <button className="ghost" onClick={() => descargar(`${nombreArchivo(lista.nombre)}.json`, exportarListaWarmaster(lista))}>Guardar copia (JSON)</button>
          <button className="ghost" onClick={onDuplicar}>Duplicar ejército</button>
          <button className="ghost danger" onClick={() => setModal('borrar')}>Borrar ejército</button>
        </div>
        <p className="hint foot">El ejército se guarda solo en este navegador. Usa «Guardar copia» para tenerlo a salvo o pasarlo a otro dispositivo.</p>
      </main>

      {modal === 'anadir' && (
        <Modal titulo="Añadir unidad" alto onClose={() => setModal(null)}>
          <p className="hint">Te quedan {quedan} puntos. Las monturas, mejoras, peanas añadidas y objetos mágicos se eligen dentro de cada unidad.</p>
          <section><h4>Personajes</h4><div className="picks">{disponibles.filter(esPersonaje).map(u => boton(u))}</div></section>
          <section><h4>Tropas</h4><div className="picks">{disponibles.filter(esTropa).map(u => boton(u))}</div></section>
          {rorDisp.length > 0 && (
            <section>
              <h4>Regimientos de Renombre <small>{maxRor ? `máx. ${maxRor} · uno por cada 1000 puntos` : 'desde 1000 puntos'}</small></h4>
              <div className="picks">{rorDisp.map(({ u }) => boton(u, true))}</div>
            </section>
          )}
          {extras.length > 0 && <p className="hint">Dentro de cada unidad: {extras.map(u => u.nombre).join(', ')}.</p>}
        </Modal>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar ejército" onClose={() => setModal(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onCambiar(l => { l.nombre = String(fd.get('nombre')).trim() || l.nombre; l.puntos = Math.max(500, Number(fd.get('puntos')) || l.puntos); });
            setModal(null);
          }}>
            <label>Nombre<input name="nombre" required maxLength={60} defaultValue={lista.nombre} /></label>
            <label>Puntos de la partida<input name="puntos" type="number" min={500} step={250} inputMode="numeric" defaultValue={lista.puntos} /></label>
            <p className="hint">El ejército no se puede cambiar; duplícalo si quieres probar otro.</p>
            <div className="btns"><button type="button" className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary">Guardar</button></div>
          </form>
        </Modal>
      )}

      {modal === 'texto' && (
        <Modal titulo="Ejército en texto" onClose={() => { setModal(null); setCopiado(''); }}>
          <textarea className="exp" readOnly value={listaComoTexto(lista)} />
          <div className="btns">
            <button className="primary" onClick={() => navigator.clipboard?.writeText(listaComoTexto(lista))
              .then(() => setCopiado('¡Copiado!')).catch(() => setCopiado('Selecciona el texto y cópialo a mano.'))}>Copiar</button>
          </div>
          {copiado && <p className="hint">{copiado}</p>}
        </Modal>
      )}

      {modal === 'borrar' && (
        <Modal titulo="¿Borrar este ejército?" onClose={() => setModal(null)}>
          <p className="hint">No se puede deshacer. Si quieres conservarlo, guarda antes una copia en JSON.</p>
          <div className="btns"><button className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary danger" onClick={onBorrar}>Borrar</button></div>
        </Modal>
      )}
    </>
  );
}
