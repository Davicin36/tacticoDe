import { useState } from 'react';
import type { GuerreroM, ListaMordheim, TipoGuerrero } from './tipos';
import { bandaDe, costeTotal, listaComoTexto, nuevoGuerrero, numGuerreros, oroDisponible, problemasListaM, valorBanda } from './logica';
import { CATALOGO_M, REGLAS_EQUIPO_M } from './datos';
import { exportarListaMordheim } from '../logic/almacen';
import { descargar, nombreArchivo } from '../logic/descargar';
import { nuevoId } from '../logic/banda';
import { Modal, Regla } from '../components/ui';
import { PerfilM, TarjetaGuerrero } from './TarjetaGuerrero';

interface Props {
  lista: ListaMordheim;
  onCambiar: (fn: (l: ListaMordheim) => void) => void; onVolver: () => void; onBorrar: () => void; onDuplicar: () => void;
}
type ModalAbierto = null | 'anadir' | 'editar' | 'texto' | 'borrar';

export function EditorMordheim({ lista, onCambiar, onVolver, onBorrar, onDuplicar }: Props) {
  const b = bandaDe(lista);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<ModalAbierto>(null);
  const [copiado, setCopiado] = useState('');
  const [generando, setGenerando] = useState(false);

  const gastado = costeTotal(lista), oro = oroDisponible(lista), quedan = oro - gastado;
  const n = numGuerreros(lista);
  const problemas = problemasListaM(lista);

  const cambiarG = (uid: string, fn: (g: GuerreroM) => void) =>
    onCambiar(l => { const g = l.guerreros.find(x => x.uid === uid); if (g) fn(g); });

  const anadir = (t: TipoGuerrero) => {
    const g = nuevoGuerrero(t);
    onCambiar(l => { l.guerreros.push(g); });
    setAbiertas({ [g.uid]: true });
    setModal(null);
    requestAnimationFrame(() => document.getElementById(`g-${g.uid}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };

  const exportarPdf = async () => {
    setGenerando(true);
    try {
      const { descargarPdfMordheim } = await import('./pdf');
      descargarPdfMordheim(lista);
    } finally {
      setGenerando(false);
    }
  };

  const usados = (id: string) => lista.guerreros.filter(g => g.tipo === id).reduce((s, g) => s + g.cantidad, 0);
  const tarjetas = (tipos: TipoGuerrero[]) => lista.guerreros
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => tipos.some(t => t.id === g.tipo))
    .map(({ g, i }) => (
      <div id={`g-${g.uid}`} key={g.uid}>
        <TarjetaGuerrero b={b} g={g} i={i} abierta={!!abiertas[g.uid]}
          onToggle={() => setAbiertas(a => ({ ...a, [g.uid]: !a[g.uid] }))}
          onChange={fn => cambiarG(g.uid, fn)}
          onDuplicar={() => onCambiar(l => { const c: GuerreroM = { ...structuredClone(g), uid: nuevoId() }; l.guerreros.splice(i + 1, 0, c); })}
          onQuitar={() => onCambiar(l => { l.guerreros = l.guerreros.filter(x => x.uid !== g.uid); })} />
      </div>
    ));
  const conDaga = (g: GuerreroM) => [...b.heroes, ...b.secuaces].some(t => t.id === g.tipo && !!t.lista);
  const reglasEquipo = [...new Set(lista.guerreros
    .flatMap(g => [...(conDaga(g) ? ['Daga'] : []), ...Object.keys(g.equipo)])
    .flatMap(nm => CATALOGO_M[nm]?.reglas ?? []))];

  return (
    <>
      <header className="top sticky">
        <div className="bar">
          <button className="back" onClick={onVolver} aria-label="Volver">‹</button>
          <div className="ttl"><b>{lista.nombre}</b><span className="fac f-mordheim">{b.nombre}</span></div>
          <button className="ghost sm" onClick={() => setModal('editar')}>Editar</button>
        </div>
        <div className={`meter ${gastado > oro ? 'over' : ''}`}><div style={{ width: `${Math.min(100, (gastado / oro) * 100)}%` }} /></div>
        <div className="nums">
          <span><b>{gastado}</b>/{oro} co</span>
          <span>Tesoro <b className={quedan < 0 ? 'red' : ''}>{quedan}</b></span>
          <span><b className={n > b.maxGuerreros ? 'red' : ''}>{n}</b>/{b.maxGuerreros} guerreros</span>
          <span>Valor <b>{valorBanda(lista)}</b></span>
        </div>
      </header>

      <main className="wrap">
        {problemas.length > 0
          ? <div className="issues"><b>⚠ Revisa la banda</b><ul>{problemas.map(p => <li key={p}>{p}</li>)}</ul></div>
          : <div className="okbox">✔ Banda válida</div>}

        <h2 className="sec">Héroes</h2>
        <div className="models">
          {tarjetas(b.heroes)}
          {!lista.guerreros.some(g => b.heroes.some(h => h.id === g.tipo)) && <p className="empty">Empieza por el jefe de la banda.</p>}
        </div>
        <h2 className="sec">Secuaces</h2>
        <div className="models">
          {tarjetas(b.secuaces)}
          {!lista.guerreros.some(g => b.secuaces.some(s => s.id === g.tipo)) && <p className="empty">Los Secuaces se reclutan en grupos.</p>}
        </div>
        <button className="big" onClick={() => setModal('anadir')}>+ Reclutar</button>

        {b.reglas.length > 0 && (
          <details className="rules">
            <summary>Reglas especiales de la banda</summary>
            {b.reglas.map(r => <Regla key={r.nombre} nombre={r.nombre}><p>{r.texto}</p></Regla>)}
          </details>
        )}
        {reglasEquipo.length > 0 && (
          <details className="rules">
            <summary>Reglas del equipo</summary>
            {reglasEquipo.map(r => <Regla key={r} nombre={r}><p>{REGLAS_EQUIPO_M[r]}</p></Regla>)}
          </details>
        )}
        <details className="rules">
          <summary>Elección de guerreros</summary>
          <ul>
            <li>Mínimo 3 guerreros y máximo {b.maxGuerreros}. Dispones de {oro} coronas de oro; lo que no gastes queda en el tesoro.</li>
            {b.heroes.map(t => <li key={t.id}>{t.min ? `${t.min}` : `0–${t.max}`} {t.nombre}: {t.coste} co</li>)}
            {b.secuaces.map(t => <li key={t.id}>{t.max === null ? 'Cualquier número de' : `0–${t.max}`} {t.nombre}: {t.coste} co{t.grupo === null ? ' (grupos sin límite)' : t.grupo === 1 ? '' : ' (grupos de 1–5)'}</li>)}
            <li>Cada guerrero lleva una Daga gratis y puede tener hasta 2 armas de cuerpo a cuerpo y 2 de proyectiles. Todo un grupo de Secuaces va equipado igual.</li>
          </ul>
        </details>

        <div className="actions">
          <button className="ghost" onClick={() => setModal('texto')}>Ver como texto</button>
          <button className="ghost" onClick={exportarPdf} disabled={generando}>{generando ? 'Generando…' : 'Exportar PDF'}</button>
          <button className="ghost" onClick={() => descargar(`${nombreArchivo(lista.nombre)}.json`, exportarListaMordheim(lista))}>Exportar JSON</button>
          <button className="ghost" onClick={onDuplicar}>Duplicar banda</button>
          <button className="ghost danger" onClick={() => setModal('borrar')}>Borrar banda</button>
        </div>
      </main>

      {modal === 'anadir' && (
        <Modal titulo="Reclutar" alto onClose={() => setModal(null)}>
          <p className="hint">Te quedan {quedan} coronas de oro.</p>
          {([['Héroes', b.heroes], ['Secuaces (en grupos)', b.secuaces]] as const).map(([titulo, tipos]) => (
            <section key={titulo}>
              <h4>{titulo}</h4>
              <div className="picks">
                {tipos.map(t => {
                  const lleno = t.max !== null && usados(t.id) >= t.max;
                  return (
                    <button key={t.id} className={`pick ${t.coste > quedan || lleno ? 'dim' : ''}`} onClick={() => anadir(t)}>
                      <span className="pn"><b>{t.nombre}</b><em>{t.coste} co{t.max !== null ? ` · ${usados(t.id)}/${t.max}` : ''}</em></span>
                      <PerfilM perfil={t.perfil} />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </Modal>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar banda" onClose={() => setModal(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onCambiar(l => { l.nombre = String(fd.get('nombre')).trim() || l.nombre; l.oro = Math.max(100, Number(fd.get('oro')) || l.oro); });
            setModal(null);
          }}>
            <label>Nombre<input name="nombre" required maxLength={60} defaultValue={lista.nombre} /></label>
            <label>Coronas de oro<input name="oro" type="number" min={100} step={50} inputMode="numeric" defaultValue={lista.oro} /></label>
            <p className="hint">{b.bonusOro ? 'Marienburgo: 600 en campaña (pon 500) o un 20 % más en batallas sueltas. ' : ''}La banda no se puede cambiar; duplícala si quieres probar otra.</p>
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
          <p className="hint">No se puede deshacer. Si quieres conservarla, expórtala antes a JSON.</p>
          <div className="btns"><button className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary danger" onClick={onBorrar}>Borrar</button></div>
        </Modal>
      )}
    </>
  );
}
