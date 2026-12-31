import { useState } from 'react';
import type { ListaTrench, MiembroTC, UnidadTC } from './tipos';
import { REGLAS_MERCENARIOS } from './datos';
import { costeTotal, ctxDe, esElite, listaComoTexto, MAX_ELITE, nuevoMiembro, precio, problemasListaTC, unidadDe } from './logica';
import { PerfilTC, TarjetaMiembro } from './TarjetaMiembro';
import { exportarListaTrench } from '../logic/almacen';
import { descargar, nombreArchivo } from '../logic/descargar';
import { nuevoId } from '../logic/banda';
import { Modal, Regla } from '../components/ui';

interface Props {
  lista: ListaTrench;
  onCambiar: (fn: (l: ListaTrench) => void) => void; onVolver: () => void; onBorrar: () => void; onDuplicar: () => void;
}
type ModalAbierto = null | 'anadir' | 'editar' | 'texto' | 'borrar';

const limite = (u: UnidadTC) => u.max === null ? (u.min ? `${u.min}+` : '') : u.min === u.max ? `${u.min}` : `${u.min}-${u.max}`;

export function EditorTrench({ lista, onCambiar, onVolver, onBorrar, onDuplicar }: Props) {
  const c = ctxDe(lista);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<ModalAbierto>(null);
  const [copiado, setCopiado] = useState('');
  const [generando, setGenerando] = useState(false);

  const t = costeTotal(lista), quedan = lista.ducados - t.d;
  const problemas = problemasListaTC(lista);
  const elites = lista.miembros.filter(m => { const u = unidadDe(c, m); return u && esElite(u); }).length;

  const cambiarM = (uid: string, fn: (m: MiembroTC) => void) =>
    onCambiar(l => { const m = l.miembros.find(x => x.uid === uid); if (m) fn(m); });

  const anadir = (u: UnidadTC) => {
    const m = nuevoMiembro(u);
    onCambiar(l => { l.miembros.push(m); });
    setAbiertas({ [m.uid]: true });
    setModal(null);
    requestAnimationFrame(() => document.getElementById(`m-${m.uid}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };

  const exportarPdf = async () => {
    setGenerando(true);
    try {
      const { descargarPdfTrench } = await import('./pdf');
      descargarPdfTrench(lista);
    } finally {
      setGenerando(false);
    }
  };

  const grupo = (filtro: (u: UnidadTC) => boolean) => lista.miembros
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => { const u = unidadDe(c, m); return !!u && filtro(u); })
    .map(({ m, i }) => (
      <div id={`m-${m.uid}`} key={m.uid}>
        <TarjetaMiembro c={c} m={m} i={i} abierta={!!abiertas[m.uid]}
          onToggle={() => setAbiertas(a => ({ ...a, [m.uid]: !a[m.uid] }))}
          onChange={fn => cambiarM(m.uid, fn)}
          onDuplicar={() => onCambiar(l => { l.miembros.splice(i + 1, 0, { ...structuredClone(m), uid: nuevoId() }); })}
          onQuitar={() => onCambiar(l => { l.miembros = l.miembros.filter(x => x.uid !== m.uid); })} />
      </div>
    ));
  const elite = grupo(u => !u.mercenario && esElite(u));
  const tropa = grupo(u => !u.mercenario && !esElite(u));
  const mercs = grupo(u => !!u.mercenario);

  const boton = (u: UnidadTC) => {
    const n = lista.miembros.filter(m => m.unidad === u.nombre && !!m.mercenario === !!u.mercenario).length;
    const lleno = u.max !== null && n >= u.max;
    const caro = u.moneda === 'g' ? (u.coste ?? 0) > lista.gloria - t.g : (u.coste ?? 0) > quedan;
    return (
      <button key={u.nombre + (u.mercenario ? '-m' : '')} className={`pick ${caro || lleno ? 'dim' : ''}`} onClick={() => anadir(u)}>
        <span className="pn"><b>{limite(u) && `${limite(u)} `}{u.nombre}</b><em>{precio(u.coste, u.moneda)}{u.max !== null ? ` · ${n}/${u.max}` : ''}</em></span>
        <PerfilTC u={u} />
      </button>
    );
  };

  return (
    <>
      <header className="top sticky">
        <div className="bar">
          <button className="back" onClick={onVolver} aria-label="Volver">‹</button>
          <div className="ttl"><b>{lista.nombre}</b><span className="fac f-trench">{c.v?.nombre ?? c.f.nombre}</span></div>
          <button className="ghost sm" onClick={() => setModal('editar')}>Editar</button>
        </div>
        <div className={`meter ${t.d > lista.ducados ? 'over' : ''}`}><div style={{ width: `${Math.min(100, (t.d / lista.ducados) * 100)}%` }} /></div>
        <div className="nums">
          <span><b>{t.d}</b>/{lista.ducados} ♛</span>
          <span>Cofre <b className={quedan < 0 ? 'red' : ''}>{quedan}</b></span>
          <span><b className={t.g > lista.gloria ? 'red' : ''}>{t.g}</b>/{lista.gloria} ☼</span>
          <span>Élite <b className={elites > MAX_ELITE ? 'red' : ''}>{elites}</b>/{MAX_ELITE}</span>
        </div>
      </header>

      <main className="wrap">
        {problemas.length > 0
          ? <div className="issues"><b>⚠ Revisa la banda</b><ul>{problemas.map(p => <li key={p}>{p}</li>)}</ul></div>
          : <div className="okbox">✔ Banda válida</div>}

        <h2 className="sec">Élite</h2>
        <div className="models">
          {elite}
          {elite.length === 0 && <p className="empty">Empieza por el líder de la banda.</p>}
        </div>
        <h2 className="sec">Tropa</h2>
        <div className="models">
          {tropa}
          {tropa.length === 0 && <p className="empty">Añade las tropas de la banda.</p>}
        </div>
        {mercs.length > 0 && <>
          <h2 className="sec">Mercenarios</h2>
          <div className="models">{mercs}</div>
        </>}
        <button className="big" onClick={() => setModal('anadir')}>+ Reclutar</button>

        <details className="rules">
          <summary>Reglas de {c.f.nombre}</summary>
          {c.f.crear && <p className="hint">{c.f.crear}</p>}
          {c.f.reglas.map(([n, x], k) => <Regla key={k} nombre={n || 'Reglas de banda'}><p style={{ whiteSpace: 'pre-line' }}>{x}</p></Regla>)}
        </details>
        {c.v && (
          <details className="rules">
            <summary>Variante: {c.v.nombre}</summary>
            {c.v.reglas.map(([n, x], k) => <Regla key={k} nombre={n || 'Variante de Banda'}><p style={{ whiteSpace: 'pre-line' }}>{x}</p></Regla>)}
            {(c.v.notasReclutamiento ?? []).map(([n, x], k) => <Regla key={`r${k}`} nombre={n} nota="· reclutamiento"><p>{x}</p></Regla>)}
          </details>
        )}
        {c.mejoras.length > 0 && (
          <details className="rules">
            <summary>Mejoras de la banda</summary>
            {c.mejoras.map(mj => <Regla key={mj.nombre} nombre={mj.nombre} nota={`· ${precio(mj.coste, mj.moneda)}${mj.restr ? ` · ${mj.restr}` : ''}`}><p>{mj.texto}</p></Regla>)}
          </details>
        )}
        {c.poderes.length > 0 && (
          <details className="rules">
            <summary>Poderes Goéticos</summary>
            {c.poderes.map(p => <Regla key={p.nombre} nombre={p.nombre} nota={`· ${p.clase}${p.coste ? ` · ${precio(p.coste, p.moneda)}` : ''}${p.restr ? ` · ${p.restr}` : ''}`}>
              {p.texto.map(([n, x], k) => <p key={k}>{n && <b>{n}: </b>}{x}</p>)}
            </Regla>)}
          </details>
        )}
        <details className="rules">
          <summary>Crear la banda</summary>
          <ul>
            <li>Para una campaña tienes 700 ♛; lo que no gastes queda en el Cofre. Las miniaturas y Pertrechos que cuestan ☼ se pagan con Puntos de Gloria.</li>
            <li>Como máximo {MAX_ELITE} miniaturas de ÉLITE. Cada miniatura solo puede llevar un Tocado.</li>
            <li>«Límite: X» es el máximo en toda la Banda; «Solo X», que solo lo puede llevar esa Entrada o quien tenga esa Palabra Clave.</li>
            <li>La Bayoneta necesita un arma con Enganche de Bayoneta. Un Escudo y un arma de 2 Manos solo se combinan si ambos tienen Combo de Escudo.</li>
            <li>Los Mercenarios se pagan con ☼, tienen sus Pertrechos (INNATO) y no pueden comprar otros.</li>
            {[...c.unidades, ...c.mercenarios].map(u => <li key={u.nombre + (u.mercenario ? 'm' : '')}><b>{limite(u) || '0+'} {u.nombre}</b>{u.mercenario ? ' (Mercenario)' : ''}: {precio(u.coste, u.moneda)}</li>)}
          </ul>
        </details>
        {c.mercenarios.length > 0 && (
          <details className="rules">
            <summary>Mercenarios</summary>
            {REGLAS_MERCENARIOS.map(([n, x], k) => <Regla key={k} nombre={n || 'Reglas de los Mercenarios'}><p style={{ whiteSpace: 'pre-line' }}>{x}</p></Regla>)}
          </details>
        )}

        <div className="actions">
          <button className="ghost" onClick={() => setModal('texto')}>Ver como texto</button>
          <button className="ghost" onClick={exportarPdf} disabled={generando}>{generando ? 'Generando…' : 'Exportar PDF'}</button>
          <button className="ghost" onClick={() => descargar(`${nombreArchivo(lista.nombre)}.json`, exportarListaTrench(lista))}>Guardar copia (JSON)</button>
          <button className="ghost" onClick={onDuplicar}>Duplicar banda</button>
          <button className="ghost danger" onClick={() => setModal('borrar')}>Borrar banda</button>
        </div>
        <p className="hint foot">La banda se guarda sola en este navegador. Usa «Guardar copia» para tenerla a salvo o pasarla a otro dispositivo.</p>
      </main>

      {modal === 'anadir' && (
        <Modal titulo="Reclutar" alto onClose={() => setModal(null)}>
          <p className="hint">Te quedan {quedan} ♛ y {lista.gloria - t.g} ☼.</p>
          <section><h4>Élite</h4><div className="picks">{c.unidades.filter(esElite).map(boton)}</div></section>
          <section><h4>Tropa</h4><div className="picks">{c.unidades.filter(u => !esElite(u)).map(boton)}</div></section>
          {c.mercenarios.length > 0 && <section><h4>Mercenarios <small>se pagan con ☼</small></h4><div className="picks">{c.mercenarios.map(boton)}</div></section>}
        </Modal>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar banda" onClose={() => setModal(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onCambiar(l => {
              l.nombre = String(fd.get('nombre')).trim() || l.nombre;
              l.ducados = Math.max(100, Number(fd.get('ducados')) || l.ducados);
              l.gloria = Math.max(0, Number(fd.get('gloria')) || 0);
            });
            setModal(null);
          }}>
            <label>Nombre<input name="nombre" required maxLength={60} defaultValue={lista.nombre} /></label>
            <label>Ducados (♛)<input name="ducados" type="number" min={100} step={50} inputMode="numeric" defaultValue={lista.ducados} /></label>
            <label>Puntos de Gloria (☼)<input name="gloria" type="number" min={0} step={1} inputMode="numeric" defaultValue={lista.gloria} /></label>
            <p className="hint">La facción y la variante no se pueden cambiar; duplica la banda si quieres probar otra.</p>
            <div className="btns"><button type="button" className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary">Guardar</button></div>
          </form>
        </Modal>
      )}

      {modal === 'texto' && (
        <Modal titulo="Banda en texto" onClose={() => { setModal(null); setCopiado(''); }}>
          <textarea className="exp" readOnly value={listaComoTexto(lista)} />
          <div className="btns">
            <button className="primary" onClick={() => navigator.clipboard?.writeText(listaComoTexto(lista))
              .then(() => setCopiado('¡Copiado!')).catch(() => setCopiado('Selecciona el texto y cópialo a mano.'))}>Copiar</button>
          </div>
          {copiado && <p className="hint">{copiado}</p>}
        </Modal>
      )}

      {modal === 'borrar' && (
        <Modal titulo="¿Borrar esta banda?" onClose={() => setModal(null)}>
          <p className="hint">No se puede deshacer. Si quieres conservarla, guarda antes una copia en JSON.</p>
          <div className="btns"><button className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary danger" onClick={onBorrar}>Borrar</button></div>
        </Modal>
      )}
    </>
  );
}
