import { useEffect, useRef, useState } from 'react';
import type { Ajustes, Banda } from '../types';
import type { EjercitoEpic, ListaEpic } from '../epic/tipos';
import { FACCIONES, faccionPorId } from '../data';
import { costeBanda, numMiniaturas, problemasBanda } from '../logic/banda';
import { exportarTodo, importar, type Estado } from '../logic/almacen';
import { INDICE_EPIC, cargarEjercito, nombreEjercito } from '../epic/datos';
import { costeLista, problemasLista } from '../epic/logica';
import { Modal } from './ui';
import { descargar } from '../logic/descargar';
import type { ListaMordheim } from '../mordheim/tipos';
import { INDICE_MORDHEIM, BANDAS_MORDHEIM } from '../mordheim/datos';
import { costeTotal as costeMordheim, numGuerreros, oroDisponible, problemasListaM } from '../mordheim/logica';
import logo from '../assets/logoTacticode.webp';
import logoMordheim from '../assets/logo-mordheim.webp';
import logoEpic from '../assets/logo-epic.webp';
import logoPunka from '../assets/logo-punka.webp';
import logoWarmaster from '../assets/logo-warmaster.webp';
import logoTorneos from '../assets/logo-torneos.webp';
import type { ListaWarmaster } from '../warmaster/tipos';
import { EJERCITOS_WM, INDICE_WM } from '../warmaster/datos';
import { costeTotal as costeWarmaster, problemasListaWM, retirada } from '../warmaster/logica';
import logoTrench from '../assets/logo-trench.webp';
import type { ListaTrench } from '../trench/tipos';
import { FACCIONES_TC, INDICE_TC } from '../trench/datos';
import { costeTotal as costeTrench, problemasListaTC } from '../trench/logica';

type Juego = 'punka' | 'epic' | 'mordheim' | 'warmaster' | 'trench';

const JUEGOS: { id: Juego; nombre: string; logo: string; clase: string }[] = [
  { id: 'mordheim', nombre: 'Mordheim', logo: logoMordheim, clase: 'mordheim' },
  { id: 'epic', nombre: 'Epic Armageddon', logo: logoEpic, clase: 'epic' },
  { id: 'warmaster', nombre: 'Warmaster Revolution', logo: logoWarmaster, clase: 'warmaster' },
  { id: 'trench', nombre: 'Trench Crusade', logo: logoTrench, clase: 'trench' },
  { id: 'punka', nombre: 'Punkapocalyptic', logo: logoPunka, clase: '' },
];

interface Props {
  bandas: Banda[]; ejercitos: ListaEpic[]; mordheim: ListaMordheim[]; warmaster: ListaWarmaster[]; trench: ListaTrench[]; ajustes: Ajustes; estado: Estado;
  onAbrir: (id: string) => void;
  onCrear: (nombre: string, faccion: string, puntos: number) => void;
  onCrearEpic: (nombre: string, ejercito: string, puntos: number) => void;
  onCrearMordheim: (nombre: string, banda: string, oro: number) => void;
  onCrearWarmaster: (nombre: string, ejercito: string, puntos: number) => void;
  onCrearTrench: (nombre: string, faccion: string, variante: string | undefined, ducados: number) => void;
  onImportar: (b: Banda[], e: ListaEpic[], m: ListaMordheim[], w: ListaWarmaster[], t: ListaTrench[]) => void;
  onBorrar: (id: string) => void;
}

const familias = [...new Set(INDICE_EPIC.map(e => e.familia))];

export function Inicio({ bandas, ejercitos, mordheim, warmaster, trench, ajustes, estado, onAbrir, onCrear, onCrearEpic, onCrearMordheim, onCrearWarmaster, onCrearTrench, onImportar, onBorrar }: Props) {
  const [nueva, setNueva] = useState(false);
  const [juego, setJuego] = useState<Juego>('punka');
  const [aviso, setAviso] = useState('');
  const [borrar, setBorrar] = useState<{ id: string; nombre: string } | null>(null);
  const [datosEpic, setDatosEpic] = useState<Record<string, EjercitoEpic>>({});
  const [ejSel, setEjSel] = useState(INDICE_EPIC[0]?.id ?? '');
  const sel = INDICE_EPIC.find(e => e.id === ejSel);
  const fichero = useRef<HTMLInputElement>(null);

  // Carga los ejércitos de Epic que se usan en las listas guardadas, para mostrar sus puntos
  useEffect(() => {
    const ids = [...new Set(ejercitos.map(l => l.ejercito))].filter(id => !datosEpic[id]);
    if (!ids.length) return;
    Promise.all(ids.map(id => cargarEjercito(id).then(e => [id, e] as const)))
      .then(pares => setDatosEpic(d => ({ ...d, ...Object.fromEntries(pares) })))
      .catch(() => {});
  }, [ejercitos, datosEpic]);

  const todas = [
    ...bandas.map(b => ({ tipo: 'punka' as const, id: b.id, actualizada: b.actualizada, b })),
    ...ejercitos.map(l => ({ tipo: 'epic' as const, id: l.id, actualizada: l.actualizada, l })),
    ...mordheim.map(m => ({ tipo: 'mordheim' as const, id: m.id, actualizada: m.actualizada, m })),
    ...warmaster.map(w => ({ tipo: 'warmaster' as const, id: w.id, actualizada: w.actualizada, w })),
    ...trench.map(t => ({ tipo: 'trench' as const, id: t.id, actualizada: t.actualizada, t })),
  ].sort((a, b) => b.actualizada - a.actualizada);

  const leerArchivo = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = importar(await f.text());
      onImportar(r.bandas, r.ejercitos, r.mordheim, r.warmaster, r.trench);
      const n = r.bandas.length + r.ejercitos.length + r.mordheim.length + r.warmaster.length + r.trench.length;
      setAviso(`Importada${n > 1 ? 's' : ''} ${n} lista${n > 1 ? 's' : ''}.`);
    } catch (e) { setAviso(e instanceof Error ? e.message : 'No se pudo leer el archivo.'); }
    if (fichero.current) fichero.current.value = '';
  };

  return (
    <>
      <header className="top">
        <div className="brand">
          <img src={logo} alt="TacticoDE" className="logo-img" />
          <div><h1>Creador de listas</h1><p>Punkapocalyptic · Epic Armageddon · Mordheim · Warmaster · Trench Crusade</p></div>
        </div>
      </header>
      <main className="wrap">
        <h2 className="sec">Crear una lista</h2>
        <div className="lists">
          {JUEGOS.map(j => (
            <button key={j.id} className={`lcard logo-juego ${j.clase}`} onClick={() => { setJuego(j.id); setNueva(true); }} aria-label={`Nueva lista de ${j.nombre}`}>
              <img src={j.logo} alt={j.nombre} />
              <span className="meta">+ Nueva lista de {j.nombre}</span>
            </button>
          ))}
        </div>

        {todas.length ? JUEGOS.filter(j => todas.some(x => x.tipo === j.id)).map(j => (
          <section key={j.id}>
            <h2 className="sec">Tus listas<small>{j.nombre}</small></h2>
            <div className="lists">
              {todas.filter(x => x.tipo === j.id).map(x => {
              if (x.tipo === 'punka') {
                const b = x.b, p = costeBanda(b, ajustes), mal = problemasBanda(b, ajustes).length;
                return (
                  <div key={b.id} className="lcwrap">
                  <button className="lcard" onClick={() => onAbrir(b.id)}>
                    <span className="juego">Punkapocalyptic</span>
                    <span className={`fac f-${b.faccion}`}>{faccionPorId[b.faccion].nombre}</span>
                    <b>{b.nombre}</b>
                    <span className="meta">{p}/{b.puntos} pts · {numMiniaturas(b)} minis {mal ? <i className="warn">⚠ {mal}</i> : <i className="ok">✔</i>}</span>
                  </button>
                  <button className="lcdel" aria-label={`Borrar ${b.nombre}`} title="Borrar lista" onClick={() => setBorrar({ id: b.id, nombre: b.nombre })}>✕</button>
                  </div>
                );
              }
              if (x.tipo === 'trench') {
                const t = x.t, mal = problemasListaTC(t).length, f = FACCIONES_TC[t.faccion], c = costeTrench(t);
                return (
                  <div key={t.id} className="lcwrap">
                  <button className="lcard trench" onClick={() => onAbrir(t.id)}>
                    <span className="juego">Trench Crusade</span>
                    <span className="fac f-trench">{f.variantes.find(v => v.id === t.variante)?.nombre ?? f.nombre}</span>
                    <b>{t.nombre}</b>
                    <span className="meta">{c.d}/{t.ducados} ♛{c.g ? ` · ${c.g} ☼` : ''} · {t.miembros.length} minis {mal ? <i className="warn">⚠ {mal}</i> : <i className="ok">✔</i>}</span>
                  </button>
                  <button className="lcdel" aria-label={`Borrar ${t.nombre}`} title="Borrar lista" onClick={() => setBorrar({ id: t.id, nombre: t.nombre })}>✕</button>
                  </div>
                );
              }
              if (x.tipo === 'warmaster') {
                const w = x.w, mal = problemasListaWM(w).length;
                return (
                  <div key={w.id} className="lcwrap">
                  <button className="lcard warmaster" onClick={() => onAbrir(w.id)}>
                    <span className="juego">Warmaster Revolution</span>
                    <span className="fac f-warmaster">{EJERCITOS_WM[w.ejercito].nombre}</span>
                    <b>{w.nombre}</b>
                    <span className="meta">{costeWarmaster(w)}/{w.puntos} pts · {retirada(w).unidades} unidades {mal ? <i className="warn">⚠ {mal}</i> : <i className="ok">✔</i>}</span>
                  </button>
                  <button className="lcdel" aria-label={`Borrar ${w.nombre}`} title="Borrar lista" onClick={() => setBorrar({ id: w.id, nombre: w.nombre })}>✕</button>
                  </div>
                );
              }
              if (x.tipo === 'mordheim') {
                const m = x.m, mal = problemasListaM(m).length;
                return (
                  <div key={m.id} className="lcwrap">
                  <button className="lcard mordheim" onClick={() => onAbrir(m.id)}>
                    <span className="juego">Mordheim</span>
                    <span className="fac f-mordheim">{BANDAS_MORDHEIM[m.banda].nombre}</span>
                    <b>{m.nombre}</b>
                    <span className="meta">{costeMordheim(m)}/{oroDisponible(m)} co · {numGuerreros(m)} guerreros {mal ? <i className="warn">⚠ {mal}</i> : <i className="ok">✔</i>}</span>
                  </button>
                  <button className="lcdel" aria-label={`Borrar ${m.nombre}`} title="Borrar lista" onClick={() => setBorrar({ id: m.id, nombre: m.nombre })}>✕</button>
                  </div>
                );
              }
              const l = x.l, d = datosEpic[l.ejercito];
              const p = d ? costeLista(d, l) : null, mal = d ? problemasLista(d, l).length : 0;
              return (
                <div key={l.id} className="lcwrap">
                <button className="lcard epic" onClick={() => onAbrir(l.id)}>
                  <span className="juego">Epic Armageddon</span>
                  <span className="fac f-epic">{nombreEjercito(l.ejercito)}</span>
                  <b>{l.nombre}</b>
                  <span className="meta">{p ?? '…'}/{l.puntos} pts · {l.formaciones.length} formaciones {d && (mal ? <i className="warn">⚠ {mal}</i> : <i className="ok">✔</i>)}</span>
                </button>
                <button className="lcdel" aria-label={`Borrar ${l.nombre}`} title="Borrar lista" onClick={() => setBorrar({ id: l.id, nombre: l.nombre })}>✕</button>
                </div>
              );
              })}
            </div>
          </section>
        )) : <p className="empty">Aún no tienes ninguna lista. Pulsa un juego para crear la primera.</p>}

        <div className="actions">
          <button className="ghost" onClick={() => fichero.current?.click()}>Importar JSON</button>
          {todas.length > 0 && <button className="ghost" onClick={() => descargar('listas-tacticode.json', exportarTodo(estado))}>Exportar todas</button>}
          <input ref={fichero} type="file" accept="application/json,.json" hidden onChange={e => leerArchivo(e.target.files?.[0])} />
        </div>
        {aviso && <p className="hint">{aviso}</p>}

        <h2 className="sec">Enlaces</h2>
        <div className="lists">
          <a className="lcard logo-juego" href="https://www.gestionatustorneos.es" target="_blank" rel="noopener noreferrer">
            <img src={logoTorneos} alt="Gestiona tus torneos" style={{ maxHeight: 150 }} />
            <span className="meta">Torneos de Warmaster · gestionatustorneos.es ↗</span>
          </a>
          <a className="lcard" href="https://plantillastow.netlify.app" target="_blank" rel="noopener noreferrer">
            <b>Calculadora de plantillas</b>
            <span className="meta">plantillastow.netlify.app ↗</span>
          </a>
        </div>

        <p className="hint foot">Las listas se guardan en este navegador. Usa «Exportar» para pasarlas a otro dispositivo.</p>
      </main>

      {borrar && (
        <Modal titulo="¿Borrar esta lista?" onClose={() => setBorrar(null)}>
          <p>Se borrará «{borrar.nombre}» de este navegador. No se puede deshacer (salvo que la tengas exportada).</p>
          <div className="btns">
            <button className="ghost" onClick={() => setBorrar(null)}>Cancelar</button>
            <button className="primary danger" onClick={() => { onBorrar(borrar.id); setBorrar(null); }}>Borrar</button>
          </div>
        </Modal>
      )}

      {nueva && (
        <Modal titulo={`Nueva lista · ${JUEGOS.find(j => j.id === juego)?.nombre}`} onClose={() => setNueva(false)}>
          <form key={juego} onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const nombre = String(fd.get('nombre')).trim() || (juego === 'epic' || juego === 'warmaster' ? 'Ejército sin nombre' : 'Banda sin nombre');
            if (juego === 'punka') onCrear(nombre, String(fd.get('faccion')), Math.max(50, Number(fd.get('puntos')) || 400));
            else if (juego === 'mordheim') onCrearMordheim(nombre, String(fd.get('banda')), Math.max(100, Number(fd.get('puntos')) || 500));
            else if (juego === 'trench') { const [fc, vr] = String(fd.get('faccionTc')).split('|'); onCrearTrench(nombre, fc, vr || undefined, Math.max(100, Number(fd.get('puntos')) || 700)); }
            else if (juego === 'warmaster') onCrearWarmaster(nombre, String(fd.get('ejercitoWm')), Math.max(500, Number(fd.get('puntos')) || 2000));
            else onCrearEpic(nombre, String(fd.get('ejercito')), Math.max(250, Number(fd.get('puntos')) || 3000));
          }}>
            <label>Nombre<input name="nombre" required maxLength={60} placeholder={juego === 'punka' ? 'Los Oxidados' : juego === 'mordheim' ? 'Los Perros de Reikland' : juego === 'warmaster' ? 'La Hueste de Altdorf' : juego === 'trench' ? 'Los Penitentes de Acre' : 'Cruzada de Armageddon'} autoFocus /></label>
            {juego === 'punka' ? (
              <label>Facción
                <select name="faccion">{FACCIONES.map(f => <option key={f.id} value={f.id}>{f.nombre}</option>)}</select>
              </label>
            ) : juego === 'mordheim' ? (
              <label>Banda
                <select name="banda">
                  {[...new Set(INDICE_MORDHEIM.map(b => b.familia))].map(fam => (
                    <optgroup key={fam} label={fam}>
                      {INDICE_MORDHEIM.filter(b => b.familia === fam).map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : juego === 'trench' ? (
              <label>Facción y variante
                <select name="faccionTc">
                  {INDICE_TC.map(f => (
                    <optgroup key={f.id} label={`${f.nombre} (${f.alineamiento})`}>
                      <option value={f.id}>{f.nombre}</option>
                      {f.variantes.map(v => <option key={v.id} value={`${f.id}|${v.id}`}>{v.nombre}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : juego === 'warmaster' ? (
              <label>Ejército
                <select name="ejercitoWm">{INDICE_WM.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
              </label>
            ) : (
              <label>Ejército (NetEA)
                <select name="ejercito" value={ejSel} onChange={ev => setEjSel(ev.target.value)}>
                  {familias.map(fam => (
                    <optgroup key={fam} label={INDICE_EPIC.find(e => e.familia === fam)?.familiaEs ?? fam}>
                      {INDICE_EPIC.filter(e => e.familia === fam).map(e => <option key={e.id} value={e.id}>{e.nombreEs ? `${e.nombreEs} (${e.nombre})` : e.nombre}</option>)}
                    </optgroup>
                  ))}
                </select>
                {sel && (
                  <span className="ejinfo">
                    <span><small>Factor de estrategia</small><b>{sel.estrategia ?? '–'}</b></span>
                    <span><small>Iniciativa</small>{sel.iniciativaEs}</span>
                  </span>
                )}
              </label>
            )}
            <label>{juego === 'mordheim' ? 'Coronas de oro' : juego === 'trench' ? 'Ducados (♛)' : 'Puntos de la partida'}
              <input name="puntos" type="number" min={juego === 'punka' ? 50 : juego === 'mordheim' || juego === 'trench' ? 100 : juego === 'warmaster' ? 500 : 250} step={juego === 'punka' ? 10 : juego === 'mordheim' || juego === 'trench' ? 50 : juego === 'warmaster' ? 250 : 25}
                defaultValue={juego === 'punka' ? 400 : juego === 'mordheim' ? 500 : juego === 'trench' ? 700 : juego === 'warmaster' ? 2000 : 3000} inputMode="numeric" />
            </label>
            <p className="hint">{juego === 'punka' ? 'Partida estándar: 350–500 puntos.' : juego === 'mordheim' ? 'Banda inicial de campaña: 500 coronas de oro (Marienburgo suma 100).' : juego === 'warmaster' ? 'Partida estándar: 2000 puntos.' : juego === 'trench' ? 'Banda inicial de campaña: 700 ducados. La Gloria se ajusta luego en «Editar».' : 'Torneo estándar: 3000 puntos.'}</p>
            <div className="btns"><button type="button" className="ghost" onClick={() => setNueva(false)}>Cancelar</button><button className="primary">Crear</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
