// Hoja de banda de Mordheim en PDF, con el mismo estilo que las de Punkapocalyptic y Epic.
import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import type { ListaMordheim, TipoGuerrero } from './tipos';
import { ATRIBUTOS } from './tipos';
import { CATALOGO_M, REGLAS_EQUIPO_M } from './datos';
import { bandaDe, costeGuerrero, costeTotal, equipoTexto, numGuerreros, oroDisponible, problemasListaM, tipoDe, valorBanda } from './logica';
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

export function crearPdfMordheim(l: ListaMordheim): jsPDF {
  const b = bandaDe(l);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }) as ConTabla;
  const W = 210, H = 297, M = 10;
  const T = textoPdf;

  // Cabecera
  doc.setFillColor(...PAPEL2); doc.setDrawColor(...LINEA); doc.setLineWidth(0.3);
  doc.rect(M, M, W - M * 2, 20, 'FD');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...OXIDO);
  doc.text('MORDHEIM', M + 3, M + 5.5);
  doc.setFontSize(15); doc.setTextColor(...TINTA);
  doc.text(T(l.nombre), M + 3, M + 12.5, { maxWidth: 120 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  doc.text(T(b.nombre), M + 3, M + 17.5);
  const gastado = costeTotal(l), oro = oroDisponible(l);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(`${gastado} / ${oro} co`, W - M - 3, M + 8, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...SUAVE);
  doc.text(`Tesoro: ${oro - gastado} co  ·  ${numGuerreros(l)} guerreros`, W - M - 3, M + 13, { align: 'right' });
  doc.text(`Valor de banda: ${valorBanda(l)}`, W - M - 3, M + 17.5, { align: 'right' });

  const estilos = {
    theme: 'grid' as const,
    styles: { font: 'helvetica' as const, fontSize: 7, cellPadding: 1.1, textColor: TINTA, lineColor: LINEA, lineWidth: 0.15, fillColor: PAPEL, valign: 'top' as const, overflow: 'linebreak' as const },
    headStyles: { fillColor: PAPEL2, textColor: OXIDO, fontStyle: 'bold' as const, fontSize: 7.2, halign: 'center' as const },
  };

  let y = M + 25;
  let n = 0;
  const seccion = (titulo: string, tipos: TipoGuerrero[], heroes: boolean) => {
    const gs = l.guerreros.filter(g => tipos.some(t => t.id === g.tipo));
    if (!gs.length) return;
    const cuerpo: RowInput[] = gs.map(g => {
      n++;
      const t = tipoDe(b, g.tipo)!.t;
      const nombre = `${g.cantidad > 1 ? `${g.cantidad}x ` : ''}${g.nombre || t.nombre}${g.nombre ? `\n(${t.nombre})` : ''}`;
      const eq = [...equipoTexto(g, !!t.lista), ...g.mutaciones].join(', ') || (t.lista ? '-' : 'Ninguno');
      const extra = [t.reglas.map(r => r.nombre).join(', '), t.habilidades?.length ? `Habilidades: ${t.habilidades.join(', ')}` : '', t.hechicero ?? '']
        .filter(Boolean).join('\n');
      return [
        { content: String(n), styles: { textColor: OXIDO, fontStyle: 'bold', halign: 'center' } },
        { content: T(nombre), styles: { fontStyle: 'bold' } },
        ...ATRIBUTOS.map(a => ({ content: String(t.perfil[a.clave]), styles: { halign: 'center' as const } })),
        T(eq), T(extra),
        { content: heroes ? String(t.exp) : t.animal ? '-' : '0', styles: { halign: 'center' } },
        { content: String(costeGuerrero(b, g)), styles: { halign: 'right', fontStyle: 'bold' } },
      ];
    });
    autoTable(doc, {
      ...estilos, startY: y, margin: { left: M, right: M },
      head: [[{ content: titulo, colSpan: 15, styles: { halign: 'left', fontSize: 9 } }],
        ['#', heroes ? 'Héroe' : 'Grupo', ...ATRIBUTOS.map(a => a.clave), 'Equipo', 'Reglas', 'Exp', 'co']],
      body: cuerpo,
      columnStyles: {
        0: { cellWidth: 6 }, 1: { cellWidth: 30 }, ...Object.fromEntries(ATRIBUTOS.map((_, i) => [i + 2, { cellWidth: 6.2 }])),
        11: { cellWidth: 44 }, 13: { cellWidth: 8 }, 14: { cellWidth: 9 },
      },
    });
    y = doc.lastAutoTable!.finalY + 4;
  };
  seccion('HÉROES', b.heroes, true);
  seccion('SECUACES', b.secuaces, false);

  // Armas que lleva la banda
  const armas = [...new Set(l.guerreros.flatMap(g => {
    const t = tipoDe(b, g.tipo)?.t;
    return [...(t?.lista ? ['Daga'] : []), ...Object.keys(g.equipo)];
  }))].filter(nm => ['cc', 'proyectil'].includes(CATALOGO_M[nm]?.tipo ?? ''));
  if (armas.length) {
    autoTable(doc, {
      ...estilos, startY: y, margin: { left: M, right: M },
      head: [[{ content: 'ARMAS', colSpan: 4, styles: { halign: 'left', fontSize: 9 } }], ['Arma', 'Alcance', 'Fuerza', 'Reglas especiales']],
      body: armas.map(nm => {
        const a = CATALOGO_M[nm];
        return [{ content: T(nm), styles: { fontStyle: 'bold' } }, a.alcance, a.fuerza, T([a.nota, ...a.reglas].filter(Boolean).join(', ') || '-')];
      }),
      columnStyles: { 0: { cellWidth: 45 }, 1: { cellWidth: 26 }, 2: { cellWidth: 20 } },
    });
    y = doc.lastAutoTable!.finalY + 4;
  }

  const problemas = problemasListaM(l);
  if (problemas.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(...OXIDO);
    doc.text(T(`Pendiente: ${problemas.join(' · ')}`), M, y + 2, { maxWidth: W - M * 2 });
  }

  // Anexo de reglas
  const deGuerreros = new Map<string, ReglaPdf>();
  for (const g of l.guerreros) {
    const t = tipoDe(b, g.tipo)?.t;
    if (!t) continue;
    for (const r of t.reglas) {
      const k = r.nombre + r.texto;
      const x = deGuerreros.get(k) ?? { nombre: r.nombre, nota: '', parrafos: [r.texto] };
      if (!x.nota!.split(', ').includes(t.nombre)) x.nota = x.nota ? `${x.nota}, ${t.nombre}` : t.nombre;
      deGuerreros.set(k, x);
    }
  }
  const reglasEquipo = [...new Set([...armas, ...l.guerreros.flatMap(g => Object.keys(g.equipo))].flatMap(nm => CATALOGO_M[nm]?.reglas ?? []))];
  const mutaciones = [...new Set(l.guerreros.flatMap(g => g.mutaciones))];
  anexoReglas(doc, [
    { titulo: `Reglas de la banda · ${b.nombre}`, reglas: b.reglas.map(r => ({ nombre: r.nombre, parrafos: [r.texto] })) },
    { titulo: 'Reglas de los guerreros', reglas: [...deGuerreros.values()] },
    { titulo: 'Mutaciones', reglas: mutaciones.map(nm => ({ nombre: nm, parrafos: [b.mutaciones?.find(m => m.nombre === nm)?.texto ?? ''] })) },
    { titulo: 'Armas y equipo', reglas: reglasEquipo.map(r => ({ nombre: r, parrafos: [REGLAS_EQUIPO_M[r] ?? ''] })) },
  ], {
    margen: M, arriba: M, abajo: H - 12, colores: { tinta: TINTA, oxido: OXIDO, suave: SUAVE, linea: LINEA },
    nuevaPagina: () => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...SUAVE);
      doc.text(T(`${l.nombre} · ${b.nombre}`), W - M, M - 4, { align: 'right' });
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

export function descargarPdfMordheim(l: ListaMordheim) {
  crearPdfMordheim(l).save(`${nombreArchivo(l.nombre)}.pdf`);
}
