import { useCallback, useEffect, useState } from 'react';
import type { Banda } from './types';
import type { ListaEpic } from './epic/tipos';
import { cargar, guardar, type Estado } from './logic/almacen';
import { nuevaBanda, nuevoId } from './logic/banda';
import { nuevaListaEpic } from './epic/logica';
import { Inicio } from './components/Inicio';
import { EditorBanda } from './components/EditorBanda';
import { EditorEpic } from './epic/EditorEpic';
import type { ListaMordheim } from './mordheim/tipos';
import { nuevaListaMordheim } from './mordheim/logica';
import { EditorMordheim } from './mordheim/EditorMordheim';
import type { ListaWarmaster } from './warmaster/tipos';
import { nuevaListaWarmaster } from './warmaster/logica';
import { EditorWarmaster } from './warmaster/EditorWarmaster';
import type { ListaTrench } from './trench/tipos';
import { nuevaListaTrench } from './trench/logica';
import { EditorTrench } from './trench/EditorTrench';

export default function App() {
  const [estado, setEstado] = useState<Estado>(cargar);
  const [abierta, setAbierta] = useState<string | null>(null);

  useEffect(() => { guardar(estado); }, [estado]);
  // Pide al navegador que no borre los datos guardados por falta de espacio
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}); }, []);

  /** Aplica un cambio a una copia de la banda (estilo "mutable" pero inmutable para React). */
  const cambiarBanda = useCallback((id: string, fn: (b: Banda) => void) => {
    setEstado(e => ({
      ...e,
      bandas: e.bandas.map(b => {
        if (b.id !== id) return b;
        const c = structuredClone(b);
        fn(c);
        c.actualizada = Date.now();
        return c;
      }),
    }));
  }, []);

  const cambiarEjercito = useCallback((id: string, fn: (l: ListaEpic) => void) => {
    setEstado(e => ({
      ...e,
      ejercitos: e.ejercitos.map(l => {
        if (l.id !== id) return l;
        const c = structuredClone(l);
        fn(c);
        c.actualizada = Date.now();
        return c;
      }),
    }));
  }, []);

  const cambiarMordheim = useCallback((id: string, fn: (l: ListaMordheim) => void) => {
    setEstado(e => ({
      ...e,
      mordheim: e.mordheim.map(l => {
        if (l.id !== id) return l;
        const c = structuredClone(l);
        fn(c);
        c.actualizada = Date.now();
        return c;
      }),
    }));
  }, []);

  const cambiarWarmaster = useCallback((id: string, fn: (l: ListaWarmaster) => void) => {
    setEstado(e => ({
      ...e,
      warmaster: e.warmaster.map(l => {
        if (l.id !== id) return l;
        const c = structuredClone(l);
        fn(c);
        c.actualizada = Date.now();
        return c;
      }),
    }));
  }, []);

  const cambiarTrench = useCallback((id: string, fn: (l: ListaTrench) => void) => {
    setEstado(e => ({
      ...e,
      trench: e.trench.map(l => {
        if (l.id !== id) return l;
        const c = structuredClone(l);
        fn(c);
        c.actualizada = Date.now();
        return c;
      }),
    }));
  }, []);

  const banda = estado.bandas.find(b => b.id === abierta);
  const listaM = estado.mordheim.find(l => l.id === abierta);
  const lista = estado.ejercitos.find(l => l.id === abierta);
  const listaW = estado.warmaster.find(l => l.id === abierta);
  const listaT = estado.trench.find(l => l.id === abierta);

  if (banda) {
    return (
      <EditorBanda
        banda={banda}
        ajustes={estado.ajustes}
        onCambiar={fn => cambiarBanda(banda.id, fn)}
        onVolver={() => setAbierta(null)}
        onBorrar={() => { setEstado(e => ({ ...e, bandas: e.bandas.filter(b => b.id !== banda.id) })); setAbierta(null); }}
        onDuplicar={() => {
          const c: Banda = { ...structuredClone(banda), id: nuevoId(), nombre: `${banda.nombre} (copia)`, actualizada: Date.now() };
          c.miniaturas.forEach(m => { m.uid = nuevoId(); });
          setEstado(e => ({ ...e, bandas: [...e.bandas, c] }));
          setAbierta(c.id);
        }}
      />
    );
  }

  if (lista) {
    return (
      <EditorEpic
        lista={lista}
        onCambiar={fn => cambiarEjercito(lista.id, fn)}
        onVolver={() => setAbierta(null)}
        onBorrar={() => { setEstado(e => ({ ...e, ejercitos: e.ejercitos.filter(l => l.id !== lista.id) })); setAbierta(null); }}
        onDuplicar={() => {
          const c: ListaEpic = { ...structuredClone(lista), id: nuevoId(), nombre: `${lista.nombre} (copia)`, actualizada: Date.now() };
          c.formaciones.forEach(f => { f.uid = nuevoId(); });
          setEstado(e => ({ ...e, ejercitos: [...e.ejercitos, c] }));
          setAbierta(c.id);
        }}
      />
    );
  }

  if (listaM) {
    return (
      <EditorMordheim
        lista={listaM}
        onCambiar={fn => cambiarMordheim(listaM.id, fn)}
        onVolver={() => setAbierta(null)}
        onBorrar={() => { setEstado(e => ({ ...e, mordheim: e.mordheim.filter(l => l.id !== listaM.id) })); setAbierta(null); }}
        onDuplicar={() => {
          const c: ListaMordheim = { ...structuredClone(listaM), id: nuevoId(), nombre: `${listaM.nombre} (copia)`, actualizada: Date.now() };
          c.guerreros.forEach(g => { g.uid = nuevoId(); });
          setEstado(e => ({ ...e, mordheim: [...e.mordheim, c] }));
          setAbierta(c.id);
        }}
      />
    );
  }

  if (listaT) {
    return (
      <EditorTrench
        lista={listaT}
        onCambiar={fn => cambiarTrench(listaT.id, fn)}
        onVolver={() => setAbierta(null)}
        onBorrar={() => { setEstado(e => ({ ...e, trench: e.trench.filter(l => l.id !== listaT.id) })); setAbierta(null); }}
        onDuplicar={() => {
          const c: ListaTrench = { ...structuredClone(listaT), id: nuevoId(), nombre: `${listaT.nombre} (copia)`, actualizada: Date.now() };
          c.miembros.forEach(m => { m.uid = nuevoId(); });
          setEstado(e => ({ ...e, trench: [...e.trench, c] }));
          setAbierta(c.id);
        }}
      />
    );
  }

  if (listaW) {
    return (
      <EditorWarmaster
        lista={listaW}
        onCambiar={fn => cambiarWarmaster(listaW.id, fn)}
        onVolver={() => setAbierta(null)}
        onBorrar={() => { setEstado(e => ({ ...e, warmaster: e.warmaster.filter(l => l.id !== listaW.id) })); setAbierta(null); }}
        onDuplicar={() => {
          const c: ListaWarmaster = { ...structuredClone(listaW), id: nuevoId(), nombre: `${listaW.nombre} (copia)`, actualizada: Date.now() };
          c.unidades.forEach(u => { u.uid = nuevoId(); });
          setEstado(e => ({ ...e, warmaster: [...e.warmaster, c] }));
          setAbierta(c.id);
        }}
      />
    );
  }

  return (
    <Inicio
      bandas={estado.bandas}
      ejercitos={estado.ejercitos}
      mordheim={estado.mordheim}
      warmaster={estado.warmaster}
      trench={estado.trench}
      ajustes={estado.ajustes}
      estado={estado}
      onAbrir={setAbierta}
      onCrear={(nombre, faccion, puntos) => {
        const b = nuevaBanda(nombre, faccion, puntos);
        setEstado(e => ({ ...e, bandas: [...e.bandas, b] }));
        setAbierta(b.id);
      }}
      onCrearEpic={(nombre, ejercito, puntos) => {
        const l = nuevaListaEpic(nombre, ejercito, puntos);
        setEstado(e => ({ ...e, ejercitos: [...e.ejercitos, l] }));
        setAbierta(l.id);
      }}
      onCrearMordheim={(nombre, banda, oro) => {
        const l = nuevaListaMordheim(nombre, banda, oro);
        setEstado(e => ({ ...e, mordheim: [...e.mordheim, l] }));
        setAbierta(l.id);
      }}
      onCrearWarmaster={(nombre, ejercito, puntos) => {
        const l = nuevaListaWarmaster(nombre, ejercito, puntos);
        setEstado(e => ({ ...e, warmaster: [...e.warmaster, l] }));
        setAbierta(l.id);
      }}
      onCrearTrench={(nombre, faccion, variante, ducados) => {
        const l = nuevaListaTrench(nombre, faccion, variante, ducados);
        setEstado(e => ({ ...e, trench: [...e.trench, l] }));
        setAbierta(l.id);
      }}
      onBorrar={id => setEstado(e => ({ ...e, bandas: e.bandas.filter(b => b.id !== id), ejercitos: e.ejercitos.filter(l => l.id !== id), mordheim: e.mordheim.filter(l => l.id !== id), warmaster: e.warmaster.filter(l => l.id !== id), trench: e.trench.filter(l => l.id !== id) }))}
      onImportar={(bs, es, ms, ws, ts) => setEstado(e => ({ ...e, bandas: [...e.bandas, ...bs], ejercitos: [...e.ejercitos, ...es], mordheim: [...e.mordheim, ...ms], warmaster: [...e.warmaster, ...ws], trench: [...e.trench, ...ts] }))}
    />
  );
}
