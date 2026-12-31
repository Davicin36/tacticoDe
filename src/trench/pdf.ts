// Hoja de banda de Trench Crusade en PDF, con el mismo estilo que las demás.
import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import type { ListaTrench, PerfilPertrecho } from './tipos';
import { costeMiembro, costeTotal, ctxDe, equipoTexto, mejorasPara, perfilDe, problemasListaTC, propiosFijos, unidadDe } from './logica';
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

const D = (s: string) => s.replace(/ DADOS?/g, ' D');

export function crearPdfTrench(l: ListaTrench): jsPDF {
  const c = ctxDe(l);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }) as ConTabla;
  const W = 210, H = 297, M = 10;
  const T = (s: string) => textoPdf(s.replace(/♛/g, 'd').replace(/☼/g, 'G'));
  const t = costeTotal(l);

  doc.setFillColor(...PAPEL2); doc.setDrawColor(...LINEA); doc.setLineWidth(0.3);
  doc.rect(M, M, W - M * 2, 20, 'FD');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...OXIDO);
  doc.text('TRENCH CRUSADE', M + 3, M + 5.5);
  doc.setFontSize(15); doc.setTextColor(...TINTA);
  doc.text(T(l.nombre), M + 3, M + 12.5, { maxWidth: 120 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(T(c.v ? `${c.f.nombre} · ${c.v.nombre}` : c.f.nombre), M + 3, M + 17.5, { maxWidth: 130 });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(`${t.d} / ${l.ducados} ducados`, W - M - 3, M + 8, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...SUAVE);
  doc.text(`${t.g} / ${l.gloria} Gloria`, W - M - 3, M + 13, { align: 'right' });
  doc.text(`${l.miembros.length} miniaturas`, W - M - 3, M + 17.5, { align: 'right' });

  const centro = (s: string) => ({ content: T(D(s)), styles: { halign: 'center' as const } });
  const cuerpo: RowInput[] = l.miembros.map((m, i) => {
    const u = unidadDe(c, m)!;
    const x = costeMiembro(c, m);
    return [
      { content: String(i + 1), styles: { textColor: OXIDO, fontStyle: 'bold', halign: 'center' } },
      { content: T(u.nombre + (u.mercenario ? ' (Mercenario)' : '')), styles: { fontStyle: 'bold' } },
      centro(u.mov), centro(u.dist), centro(u.cac), centro(u.arm),
      T(equipoTexto(c, m).join(', ') || '-'),
      T(u.claves),
      { content: `${x.d}${x.g ? ` +${x.g}G` : ''}`, styles: { halign: 'right', fontStyle: 'bold' } },
    ];
  });
  autoTable(doc, {
    theme: 'grid', startY: M + 25, margin: { left: M, right: M },
    styles: { font: 'helvetica', fontSize: 7.2, cellPadding: 1.1, textColor: TINTA, lineColor: LINEA, lineWidth: 0.15, fillColor: PAPEL, valign: 'top', overflow: 'linebreak' },
    headStyles: { fillColor: PAPEL2, textColor: OXIDO, fontStyle: 'bold', fontSize: 7.2, halign: 'center' },
    head: [['#', 'Miniatura', 'Mov', 'Dist', 'CaC', 'Arm', 'Pertrechos', 'Palabras Clave', 'Coste']],
    body: cuerpo,
    columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 30 }, 2: { cellWidth: 16 }, 3: { cellWidth: 10 }, 4: { cellWidth: 10 }, 5: { cellWidth: 8 }, 7: { cellWidth: 34 }, 8: { cellWidth: 12 } },
  });
  const y = doc.lastAutoTable!.finalY + 4;
  const problemas = problemasListaTC(l);
  if (problemas.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...OXIDO);
    doc.text(T(`Pendiente: ${problemas.join(' · ')}`), M, y + 2, { maxWidth: W - M * 2 });
  }

  // Anexo: reglas de la banda, capacidades, pertrechos y mejoras usados
  const capac = new Map<string, ReglaPdf>();
  const pert = new Map<string, PerfilPertrecho>();
  const mej = new Map<string, ReglaPdf>();
  for (const m of l.miembros) {
    const u = unidadDe(c, m);
    if (!u) continue;
    for (const [n, x] of u.capacidades) if (n || x) {
      const k = (n || u.nombre) + x;
      const v = capac.get(k) ?? { nombre: n || u.nombre, nota: '', parrafos: x.split('\n') };
      if (!v.nota!.split(', ').includes(u.nombre)) v.nota = v.nota ? `${v.nota}, ${u.nombre}` : u.nombre;
      capac.set(k, v);
    }
    for (const n of [...(u.fijos ?? []), ...m.equipo, ...propiosFijos(u).map(p => p.nombre), ...(m.propios ?? [])]) { const p = perfilDe(c, n, u); if (p) pert.set(p.nombre, p); }
    const mj = mejorasPara(c, u);
    for (const n of m.mejoras ?? []) { const x = mj.find(z => z.nombre === n); if (x) mej.set(n, { nombre: n, parrafos: [x.texto] }); }
    for (const n of m.poderes ?? []) { const x = c.poderes.find(z => z.nombre === n); if (x) mej.set(n, { nombre: n, nota: x.clase, parrafos: x.texto.map(([a, b]) => (a ? `${a}: ${b}` : b)) }); }
  }
  anexoReglas(doc, [
    { titulo: `Reglas de ${c.f.nombre}`, reglas: c.f.reglas.map(([n, x]) => ({ nombre: n || 'Reglas de banda', parrafos: x.split('\n') })) },
    { titulo: c.v ? `Variante: ${c.v.nombre}` : '', reglas: (c.v?.reglas ?? []).map(([n, x]) => ({ nombre: n || 'Variante de Banda', parrafos: x.split('\n') })) },
    { titulo: 'Capacidades', reglas: [...capac.values()] },
    { titulo: 'Pertrechos', reglas: [...pert.values()].map(p => ({ nombre: p.nombre, nota: [p.tipo, p.alcance, p.claves].filter(x => x && x !== '–').join(' · '), parrafos: p.reglas.map(([a, b]) => (a ? `${a}: ${b}` : b)) })) },
    { titulo: 'Mejoras y Poderes', reglas: [...mej.values()] },
  ], {
    margen: M, arriba: M, abajo: H - 12, colores: { tinta: TINTA, oxido: OXIDO, suave: SUAVE, linea: LINEA },
    nuevaPagina: () => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...SUAVE);
      doc.text(T(`${l.nombre} · ${c.f.nombre}`), W - M, M - 4, { align: 'right' });
    },
  });

  const paginas = doc.getNumberOfPages();
  const fecha = new Date().toLocaleDateString('es-ES');
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p); doc.setFontSize(7); doc.setTextColor(...SUAVE);
    doc.text(`Hoja de banda · ${fecha}`, M, H - 6);
    doc.text(`${p} / ${paginas}`, W - M, H - 6, { align: 'right' });
  }
  return doc;
}

export function descargarPdfTrench(l: ListaTrench) {
  crearPdfTrench(l).save(`${nombreArchivo(l.nombre)}.pdf`);
}
