import type { CellInput, RowInput } from 'jspdf-autotable';
import logoUrl from '@/assets/ebd-logo.png';

export interface PdfSection {
  heading: string;
  head: RowInput[];
  body: CellInput[][];
  foot?: RowInput[];
  /** Column indexes to right-align (numbers). */
  right?: number[];
}

let logoData: string | null = null;
async function loadLogo() {
  if (logoData) return logoData;
  const blob = await fetch(logoUrl).then((r) => r.blob());
  logoData = await new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
  return logoData;
}

/**
 * Letter-size PDF with the EBD logo, a right-aligned title block and one
 * slate-headed table per section (pdf-header token #64748b).
 * jsPDF is loaded on first use so it stays out of the main bundle.
 */
export async function exportPdf(title: string, meta: string[], sections: PdfSection[], filename: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  try {
    doc.addImage(await loadLogo(), 'PNG', 40, 26, 132, 43);
  } catch {
    /* logo is optional */
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(30, 41, 59);
  doc.text(title, W - 40, 42, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  meta.forEach((m, i) => doc.text(m, W - 40, 56 + i * 12, { align: 'right' }));

  let y = Math.max(88, 62 + meta.length * 12);
  for (const s of sections) {
    if (y > H - 90) {
      doc.addPage();
      y = 50;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 41, 59);
    doc.text(s.heading, 40, y);
    autoTable(doc, {
      startY: y + 6,
      head: s.head,
      body: s.body,
      foot: s.foot,
      theme: 'grid',
      showFoot: 'lastPage',
      margin: { left: 40, right: 40 },
      styles: { fontSize: 8, cellPadding: 3.5, lineColor: [226, 232, 240], lineWidth: 0.5, textColor: [30, 41, 59] },
      headStyles: { fillColor: [100, 116, 139], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold' },
      didParseCell: (data) => {
        if (s.right?.includes(data.column.index)) data.cell.styles.halign = 'right';
      }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Engineered Building Design, L.C.  ·  Page ${i} of ${pages}`, 40, H - 24);
  }
  doc.save(filename);
}
