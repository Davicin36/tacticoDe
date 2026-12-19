// Hoja de ejército de Warmaster Revolution en PDF, con el mismo estilo que las demás.
import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import type { EntradaWM, ListaWarmaster, UnidadWM } from './tipos';
import { NOMBRE_TIPO } from './tipos';
import { OBJETOS_WM, REGIMIENTOS } from './datos';
import { costeEntrada, costeTotal, ejercitoDe, esHechicero, esPersonaje, esTropa, extrasTexto, problemasListaWM, reglasDe, retirada, unidadDe } from './logica';
import { nombreArchivo } from '../logic/descargar';
import { anexoReglas, textoPdf, type ReglaPdf } from '../logic/pdfReglas';

type RGB = [number, number, number];
const PAPEL: RGB = [243, 234, 211];
const PAPEL2: RGB = [233, 220, 190];
const TINTA: RGB = [52, 40, 28];
const LINEA: RGB = [92, 74, 54];
const SUAVE: RGB = [120, 104, 84];
const OXIDO: RGB = [170, 62, 20];
type ConTabla = jsPDF & { lastAutoTable?: { finalY: number } };

export function crearPdfWarmaster(l: ListaWarmaster): jsPDF {
  const ej = ejercitoDe(l);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }) as ConTabla;
  const W = 210, H = 297, M = 10;
  const T = textoPdf;
  const r = retirada(l);

  doc.setFillColor(...PAPEL2); doc.setDrawColor(...LINEA); doc.setLineWidth(0.3);
  doc.rect(M, M, W - M * 2, 20, 'FD');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...OXIDO);
  doc.text('WARMASTER REVOLUTION', M + 3, M + 5.5);
  doc.setFontSize(15); doc.setTextColor(...TINTA);
  doc.text(T(l.nombre), M + 3, M + 12.5, { maxWidth: 120 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(T(ej.nombre), M + 3, M + 17.5);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(`${costeTotal(l)} / ${l.puntos} pts`, W - M - 3, M + 8, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...SUAVE);
  doc.text(`${r.unidades} unidades`, W - M - 3, M + 13, { align: 'right' });
  doc.text(`Se retira con ${r.bajas} unidades destruidas`, W - M - 3, M + 17.5, { align: 'right' });

  const estilos = {
    theme: 'grid' as const,
    styles: { font: 'helvetica' as const, fontSize: 7.4, cellPadding: 1.1, textColor: TINTA, lineColor: LINEA, lineWidth: 0.15, fillColor: PAPEL, valign: 'top' as const, overflow: 'linebreak' as const },
    headStyles: { fillColor: PAPEL2, textColor: OXIDO, fontStyle: 'bold' as const, fontSize: 7.4, halign: 'center' as const },
  };

  let y = M + 25, n = 0;
  const seccion = (titulo: string, filtro: (u: UnidadWM, e: EntradaWM) => boolean) => {
    const es = l.unidades.filter(e => { const u = unidadDe(ej, e); return !!u && filtro(u, e); });
    if (!es.length) return;
    const centro = (s: string) => ({ content: T(s), styles: { halign: 'center' as const } });
    const cuerpo: RowInput[] = es.map(e => {
      n++;
      const u = unidadDe(ej, e)!;
      const extra = [...extrasTexto(e), ...reglasDe(ej, u, e.ror).map(([t]) => t)].join(', ');
      return [
        { content: String(n), styles: { textColor: OXIDO, fontStyle: 'bold', halign: 'center' } },
        { content: T(u.nombre), styles: { fontStyle: 'bold' } },
        T(NOMBRE_TIPO[u.tipo]), centro(u.ataques), centro(u.impactos), centro(u.armadura), centro(u.mando), centro(u.tamano),
        T(extra || '-'),
        { content: String(costeEntrada(ej, e)), styles: { halign: 'right', fontStyle: 'bold' } },
      ];
    });
    autoTable(doc, {
      ...estilos, startY: y, margin: { left: M, right: M },
      head: [[{ content: titulo, colSpan: 10, styles: { halign: 'left', fontSize: 9 } }],
        ['#', 'Unidad', 'Tipo', 'A', 'I', 'Arm', 'M', 'Tam', 'Montura, objetos y reglas', 'pts']],
      body: cuerpo,
      columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 38 }, 2: { cellWidth: 20 }, 3: { cellWidth: 9 }, 4: { cellWidth: 7 }, 5: { cellWidth: 9 }, 6: { cellWidth: 7 }, 7: { cellWidth: 8 }, 9: { cellWidth: 10 } },
    });
    y = doc.lastAutoTable!.finalY + 4;
  };
  seccion('PERSONAJES', (u, e) => !e.ror && esPersonaje(u));
  seccion('TROPAS', (u, e) => !e.ror && esTropa(u));
  seccion('REGIMIENTOS DE RENOMBRE', (_, e) => !!e.ror);

  const problemas = problemasListaWM(l);
  if (problemas.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...OXIDO);
    doc.text(T(`Pendiente: ${problemas.join(' · ')}`), M, y + 2, { maxWidth: W - M * 2 });
  }

  // Anexo: reglas de las unidades usadas, hechizos y objetos
  const deUnidades = new Map<string, ReglaPdf>();
  const anotar = (t: string, x: string, quien: string) => {
    const k = t + x;
    const v = deUnidades.get(k) ?? { nombre: t, nota: '', parrafos: [x] };
    if (!v.nota!.split(', ').includes(quien)) v.nota = v.nota ? `${v.nota}, ${quien}` : quien;
    deUnidades.set(k, v);
  };
  let hayHechicero = false, hayRor = false;
  for (const e of l.unidades) {
    const u = unidadDe(ej, e);
    if (!u) continue;
    for (const [t, x] of reglasDe(ej, u, e.ror)) anotar(t, x, u.nombre);
    for (const nm of [e.montura, e.especial, e.agregado]) {
      const m = ej.unidades.find(z => z.nombre === nm);
      if (m) for (const [t, x] of reglasDe(ej, m)) anotar(t, x, m.nombre);
    }
    for (const nm of e.mejoras ?? []) { const m = ej.mejoras?.find(z => z.nombre === nm); if (m) anotar(m.nombre, m.texto, u.nombre); }
    if (esHechicero(e, u)) hayHechicero = true;
    if (e.ror) hayRor = true;
  }
  const objetos = OBJETOS_WM.filter(o => l.unidades.some(e => e.objeto === o.id));
  anexoReglas(doc, [
    { titulo: `Reglas del ejército · ${ej.nombre}`, reglas: ej.reglasEjercito.map(([t, x]) => ({ nombre: t, parrafos: [x] })) },
    { titulo: 'Reglas de las unidades', reglas: [...deUnidades.values()] },
    { titulo: 'Hechizos', reglas: hayHechicero ? ej.hechizos.map(([nm, d, a, t]) => ({ nombre: nm, nota: `${d} · ${a}`, parrafos: [t] })) : [] },
    { titulo: 'Objetos mágicos', reglas: objetos.map(o => ({ nombre: o.nombre, parrafos: [o.texto] })) },
    { titulo: 'Regimientos de Renombre', reglas: hayRor ? REGIMIENTOS.reglasEjercito.map(([t, x]) => ({ nombre: t, parrafos: [x] })) : [] },
  ], {
    margen: M, arriba: M, abajo: H - 12, colores: { tinta: TINTA, oxido: OXIDO, suave: SUAVE, linea: LINEA },
    nuevaPagina: () => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...SUAVE);
      doc.text(T(`${l.nombre} · ${ej.nombre}`), W - M, M - 4, { align: 'right' });
    },
  });

  const paginas = doc.getNumberOfPages();
  const fecha = new Date().toLocaleDateString('es-ES');
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p); doc.setFontSize(7); doc.setTextColor(...SUAVE);
    doc.text(`Hoja de ejército · ${fecha}`, M, H - 6);
    doc.text(`${p} / ${paginas}`, W - M, H - 6, { align: 'right' });
  }
  return doc;
}

export function descargarPdfWarmaster(l: ListaWarmaster) {
  crearPdfWarmaster(l).save(`${nombreArchivo(l.nombre)}.pdf`);
}
