import { useState } from 'react';
import type { GuerreroM, ListaMordheim, PartidaM, TipoGuerrero } from './tipos';
import {
  ascender, bandaDe, bonusPeleaDesigual, costeComprado, costeTotal, datosDe, deClase, empezarCampana, equipoConReglas, espadasDisponibles,
  listaComoTexto, maxGuerreros, nuevoGuerrero, numGuerreros, oroDisponible, problemasListaM, valorBanda, type Clase,
} from './logica';
import { CATALOGO_M, PELEAS_DESIGUALES, REGLAS_EQUIPO_M } from './datos';
import { exportarListaMordheim } from '../logic/almacen';
import { descargar, nombreArchivo } from '../logic/descargar';
import { nuevoId } from '../logic/banda';
import { FilaContador, Modal, Regla } from '../components/ui';
import { PerfilM, TarjetaGuerrero } from './TarjetaGuerrero';

interface Props {
  lista: ListaMordheim;
  onCambiar: (fn: (l: ListaMordheim) => void) => void; onVolver: () => void; onBorrar: () => void; onDuplicar: () => void;
}
type ModalAbierto = null | 'anadir' | 'editar' | 'texto' | 'borrar' | 'campana' | 'partida';

const RESULTADO: Record<PartidaM['resultado'], string> = { victoria: 'Victoria', derrota: 'Derrota', empate: 'Empate' };

export function EditorMordheim({ lista, onCambiar, onVolver, onBorrar, onDuplicar }: Props) {
  const b = bandaDe(lista);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<ModalAbierto>(null);
  const [copiado, setCopiado] = useState('');
  const [generando, setGenerando] = useState(false);
  const [objeto, setObjeto] = useState('');
  const [valorRival, setValorRival] = useState(0);
  const c = lista.campana;

  /** En campaña, lo que se compra (reclutas, equipo, mutaciones) se paga del tesoro y lo que se deshace se devuelve. */
  const cambiar = (fn: (l: ListaMordheim) => void, sinDevolver = false) => onCambiar(l => {
    const antes = l.campana ? costeComprado(l) : 0;
    fn(l);
    if (l.campana) {
      const dif = costeComprado(l) - antes;
      if (dif > 0 || !sinDevolver) l.campana.tesoro -= dif;
    }
  });

  const gastado = costeTotal(lista), oro = oroDisponible(lista), quedan = c ? c.tesoro : oro - gastado;
  const n = numGuerreros(lista), max = maxGuerreros(lista);
  const problemas = problemasListaM(lista);
  const valor = valorBanda(lista);

  const cambiarG = (uid: string, fn: (g: GuerreroM) => void) =>
    cambiar(l => { const g = l.guerreros.find(x => x.uid === uid); if (g) fn(g); });

  const anadir = (t: TipoGuerrero, espada = false) => {
    const g = nuevoGuerrero(t, espada);
    if (c) g.exp = !espada && datosDe(b, g)?.clase === 'heroe' ? t.exp : 0;
    cambiar(l => { l.guerreros.push(g); });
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

  const usados = (id: string) => lista.guerreros.filter(g => g.tipo === id && !g.muerto && !g.promovido).reduce((s, g) => s + g.cantidad, 0);
  const tarjetas = (clase: Clase) => lista.guerreros
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => datosDe(b, g)?.clase === clase)
    .map(({ g, i }) => (
      <div id={`g-${g.uid}`} key={g.uid}>
        <TarjetaGuerrero b={b} g={g} i={i} abierta={!!abiertas[g.uid]} campana={!!c}
          onToggle={() => setAbiertas(a => ({ ...a, [g.uid]: !a[g.uid] }))}
          onChange={fn => cambiarG(g.uid, fn)}
          onDuplicar={() => cambiar(l => { const x: GuerreroM = { ...structuredClone(g), uid: nuevoId() }; l.guerreros.splice(i + 1, 0, x); })}
          onQuitar={() => cambiar(l => { l.guerreros = l.guerreros.filter(x => x.uid !== g.uid); }, true)}
          onAscender={listas => {
            let nuevo = '';
            cambiar(l => { nuevo = ascender(l, g.uid, listas)?.uid ?? ''; });
            requestAnimationFrame(() => nuevo && setAbiertas({ [nuevo]: true }));
          }} />
      </div>
    ));
  const reglasEquipo = [...new Set(lista.guerreros.flatMap(g => equipoConReglas(b, g)).flatMap(nm => CATALOGO_M[nm]?.reglas ?? []))];
  const espadas = espadasDisponibles(b);

  return (
    <>
      <header className="top sticky">
        <div className="bar">
          <button className="back" onClick={onVolver} aria-label="Volver">‹</button>
          <div className="ttl"><b>{lista.nombre}</b><span className="fac f-mordheim">{b.nombre}{c ? ' · Campaña' : ''}</span></div>
          <button className="ghost sm" onClick={() => setModal('editar')}>Editar</button>
        </div>
        {!c && <div className={`meter ${gastado > oro ? 'over' : ''}`}><div style={{ width: `${Math.min(100, (gastado / oro) * 100)}%` }} /></div>}
        <div className="nums">
          {c ? <span>Tesoro <b className={c.tesoro < 0 ? 'red' : ''}>{c.tesoro}</b> co</span> : <span><b>{gastado}</b>/{oro} co</span>}
          {c ? <span>Piedra <b>{c.piedra}</b></span> : <span>Tesoro <b className={quedan < 0 ? 'red' : ''}>{quedan}</b></span>}
          <span><b className={n > max ? 'red' : ''}>{n}</b>/{max}</span>
          <span>Valor <b>{valor}</b></span>
        </div>
      </header>

      <main className="wrap">
        {problemas.length > 0
          ? <div className="issues"><b>⚠ Revisa la banda</b><ul>{problemas.map(p => <li key={p}>{p}</li>)}</ul></div>
          : <div className="okbox">✔ Banda válida</div>}

        {c && (
          <section className="bandx">
            <h4>Campaña <small>· {c.partidas.length} partida{c.partidas.length === 1 ? '' : 's'}</small></h4>
            <div className="opts">
              <FilaContador nombre="Fragmentos de piedra bruja" valor={c.piedra} max={99} onChange={v => onCambiar(l => { l.campana!.piedra = v; })} />
              <label className="opt">
                <span>Tesoro <small>(coronas de oro; las compras se descuentan solas)</small></span>
                <input type="number" inputMode="numeric" value={c.tesoro} style={{ width: 90 }}
                  onChange={e => onCambiar(l => { l.campana!.tesoro = Number(e.target.value) || 0; })} />
              </label>
            </div>
            <h4>Almacén <small>equipo guardado de la banda</small></h4>
            {c.almacen.length > 0 && <div className="chips">{c.almacen.map((o, k) => (
              <button key={o + k} className="chip on" title="Quitar" onClick={() => onCambiar(l => { l.campana!.almacen.splice(k, 1); })}>{o} ✕</button>
            ))}</div>}
            <form className="mfoot" onSubmit={e => { e.preventDefault(); const v = objeto.trim(); if (v) { onCambiar(l => { l.campana!.almacen.push(v); }); setObjeto(''); } }}>
              <input className="nick" placeholder="Ej.: Arcabuz" maxLength={40} value={objeto} onChange={e => setObjeto(e.target.value)} />
              <button className="ghost sm">Guardar</button>
            </form>
            <h4>Partidas</h4>
            {c.partidas.length === 0 && <p className="hint">Aún no has registrado ninguna partida.</p>}
            {[...c.partidas].reverse().map(p => (
              <Regla key={p.id} nombre={`${p.fecha} · ${RESULTADO[p.resultado]}${p.rival ? ` contra ${p.rival}` : ''}`} nota={p.escenario ? `· ${p.escenario}` : undefined}>
                {p.notas && <p>{p.notas}</p>}
                <button className="ghost sm danger" onClick={() => onCambiar(l => { l.campana!.partidas = l.campana!.partidas.filter(x => x.id !== p.id); })}>Borrar partida</button>
              </Regla>
            ))}
            <button className="ghost" onClick={() => { setValorRival(valor); setModal('partida'); }}>+ Registrar partida</button>
            <p className="hint">Después de cada partida: anota la experiencia de cada Héroe y grupo, las heridas graves, los muertos y la piedra bruja. Lo que compres se paga del tesoro. Si vendes algo, súmalo tú al tesoro (el comercio paga la mitad).</p>
          </section>
        )}

        <h2 className="sec">Héroes</h2>
        <div className="models">
          {tarjetas('heroe')}
          {deClase(lista, 'heroe').length === 0 && <p className="empty">Empieza por el jefe de la banda.</p>}
        </div>
        <h2 className="sec">Secuaces</h2>
        <div className="models">
          {tarjetas('secuaz')}
          {deClase(lista, 'secuaz').length === 0 && <p className="empty">Los Secuaces se reclutan en grupos.</p>}
        </div>
        {deClase(lista, 'espada').length > 0 && <>
          <h2 className="sec">Espadas de Alquiler</h2>
          <div className="models">{tarjetas('espada')}</div>
        </>}
        <button className="big" onClick={() => setModal('anadir')}>+ Reclutar</button>

        {!c && (
          <section className="bandx">
            <h4>Campaña</h4>
            <p className="hint">Cuando la banda esté lista, empieza la campaña: el oro sobrante pasa al tesoro y podrás anotar experiencia, desarrollos, habilidades, heridas graves, piedra bruja y partidas. Se guarda sola en este navegador.</p>
            <button className="ghost" onClick={() => setModal('campana')}>Empezar campaña</button>
          </section>
        )}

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
            <li>Cada guerrero lleva una Daga gratis y puede tener hasta 2 armas de cuerpo a cuerpo y 2 de proyectiles. Todo un grupo de Secuaces va equipado igual. El equipo diverso es solo para Héroes.</li>
            <li>Espadas de Alquiler: una de cada tipo; no cuentan para el máximo de guerreros ni de Héroes.</li>
          </ul>
        </details>

        <div className="actions">
          <button className="ghost" onClick={() => setModal('texto')}>Ver como texto</button>
          <button className="ghost" onClick={exportarPdf} disabled={generando}>{generando ? 'Generando…' : 'Exportar PDF'}</button>
          <button className="ghost" onClick={() => descargar(`${nombreArchivo(lista.nombre)}.json`, exportarListaMordheim(lista))}>Guardar copia (JSON)</button>
          <button className="ghost" onClick={onDuplicar}>Duplicar banda</button>
          <button className="ghost danger" onClick={() => setModal('borrar')}>Borrar banda</button>
        </div>
        <p className="hint foot">La banda se guarda sola en este navegador. Usa «Guardar copia» para tenerla a salvo o pasarla a otro dispositivo (y «Importar JSON» en la pantalla principal).</p>
      </main>

      {modal === 'anadir' && (
        <Modal titulo="Reclutar" alto onClose={() => setModal(null)}>
          <p className="hint">{c ? `Tesoro: ${c.tesoro} coronas de oro.` : `Te quedan ${quedan} coronas de oro.`}</p>
          {([['Héroes', b.heroes, false], ['Secuaces (en grupos)', b.secuaces, false], ['Espadas de Alquiler', espadas, true]] as const).map(([titulo, tipos, esp]) => (
            <section key={titulo}>
              <h4>{titulo}</h4>
              <div className="picks">
                {tipos.map(t => {
                  const id = esp ? `espada:${t.id}` : t.id;
                  const maxT = esp ? 1 : t.max;
                  const lleno = maxT !== null && usados(id) >= maxT;
                  return (
                    <button key={t.id} className={`pick ${t.coste > quedan || lleno ? 'dim' : ''}`} onClick={() => anadir(t, esp)}>
                      <span className="pn"><b>{t.nombre}</b><em>{t.coste} co{esp ? ` + ${t.mantenimiento}/partida` : ''}{maxT !== null ? ` · ${usados(id)}/${maxT}` : ''}</em></span>
                      <PerfilM perfil={t.perfil} />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </Modal>
      )}

      {modal === 'campana' && (
        <Modal titulo="Empezar campaña" onClose={() => setModal(null)}>
          <p>El oro que no has gastado ({oro - gastado} co) pasa al tesoro. A partir de ahora:</p>
          <ul>
            <li>Lo que reclutes o compres se paga del tesoro.</li>
            <li>Cada guerrero lleva su experiencia y te avisa cuando gana un desarrollo.</li>
            <li>Puedes anotar desarrollos, habilidades, hechizos, heridas graves, muertos y ascensos («El chaval tiene talento»).</li>
            <li>Registras las partidas, la piedra bruja y el almacén de la banda.</li>
          </ul>
          {problemas.length > 0 && <p className="hint">⚠ La banda aún tiene avisos; puedes empezar igualmente.</p>}
          <div className="btns">
            <button className="ghost" onClick={() => setModal(null)}>Cancelar</button>
            <button className="primary" onClick={() => { onCambiar(l => empezarCampana(l)); setModal(null); }}>Empezar</button>
          </div>
        </Modal>
      )}

      {modal === 'partida' && c && (
        <Modal titulo="Registrar partida" onClose={() => setModal(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const f = String(fd.get('fecha'));
            const p: PartidaM = {
              id: nuevoId(), fecha: f ? f.split('-').reverse().join('/') : new Date().toLocaleDateString('es-ES'), rival: String(fd.get('rival')).trim(),
              escenario: String(fd.get('escenario')).trim(), resultado: String(fd.get('resultado')) as PartidaM['resultado'], notas: String(fd.get('notas')).trim(),
            };
            const piedra = Number(fd.get('piedra')) || 0, oroGanado = Number(fd.get('oro')) || 0;
            onCambiar(l => { l.campana!.partidas.push(p); l.campana!.piedra += piedra; l.campana!.tesoro += oroGanado; });
            setModal(null);
          }}>
            <label>Fecha<input name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></label>
            <label>Rival<input name="rival" maxLength={60} placeholder="Banda rival" /></label>
            <label>Escenario<input name="escenario" maxLength={60} placeholder="Ej.: Lucha callejera" /></label>
            <label>Resultado
              <select name="resultado" defaultValue="victoria">{Object.entries(RESULTADO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <label>Valor de banda del rival
              <input type="number" inputMode="numeric" value={valorRival} onChange={e => setValorRival(Number(e.target.value) || 0)} />
            </label>
            <p className="hint">Peleas desiguales: tus guerreros ganan +{bonusPeleaDesigual(valor, valorRival, PELEAS_DESIGUALES)} de experiencia extra (tu valor es {valor}).</p>
            <label>Piedra bruja encontrada<input name="piedra" type="number" min={0} inputMode="numeric" defaultValue={0} /></label>
            <label>Coronas de oro ganadas (venta de piedra bruja, etc.)<input name="oro" type="number" inputMode="numeric" defaultValue={0} /></label>
            <label>Notas<textarea name="notas" className="exp" style={{ minHeight: 80 }} placeholder="Bajas, heridas, momentos memorables…" /></label>
            <p className="hint">Después, anota la experiencia en cada guerrero y paga el mantenimiento de las Espadas de Alquiler.</p>
            <div className="btns"><button type="button" className="ghost" onClick={() => setModal(null)}>Cancelar</button><button className="primary">Guardar partida</button></div>
          </form>
        </Modal>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar banda" onClose={() => setModal(null)}>
          <form onSubmit={e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onCambiar(l => { l.nombre = String(fd.get('nombre')).trim() || l.nombre; if (!l.campana) l.oro = Math.max(100, Number(fd.get('oro')) || l.oro); });
            setModal(null);
          }}>
            <label>Nombre<input name="nombre" required maxLength={60} defaultValue={lista.nombre} /></label>
            {!c && <label>Coronas de oro<input name="oro" type="number" min={100} step={50} inputMode="numeric" defaultValue={lista.oro} /></label>}
            <p className="hint">{!c && b.bonusOro ? 'Marienburgo: 600 en campaña (pon 500) o un 20 % más en batallas sueltas. ' : ''}La banda no se puede cambiar; duplícala si quieres probar otra.</p>
            {c && <button type="button" className="ghost danger" onClick={() => { onCambiar(l => { delete l.campana; }); setModal(null); }}>Salir de la campaña</button>}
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
