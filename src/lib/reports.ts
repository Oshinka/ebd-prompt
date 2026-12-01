import { EPS, dateA, dateB, fDepth, fLen, money, num1 } from './format';
import { REPORT_COMPANY } from './seed';
import type { Batch, InventoryRow, Job, LumberLine } from './types';

export interface InventoryGroup {
  key: string;
  item: string;
  depth: number;
  rows: (InventoryRow & { lf: number })[];
  lf: number;
  value: number;
  pieces: number;
}

const csvEsc = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const htmlEsc = (v: string | number) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Fixed-width text report in the legacy system's layout. */
export function inventoryReportTxt(groups: InventoryGroup[], d: Date) {
  const L: string[] = [];
  L.push(' '.repeat(22) + dateA(d), '');
  L.push(' '.repeat(20) + 'INVENTORY MANAGEMENT REPORT', ' '.repeat(32) + 'FOR', ' '.repeat(20) + REPORT_COMPANY, '', '');
  groups.forEach((g, gi) => {
    L.push('ITEM        DEPTH (in)  LENGTH (ft)   PIECES   AVE. COST       VALUE');
    for (const r of g.rows)
      L.push(
        r.item.padEnd(12) +
          fDepth(r.depth).padStart(10) +
          fLen(r.length).padStart(13) +
          String(r.pieces).padStart(9) +
          money(r.ave).padStart(12) +
          money(r.value).padStart(12)
      );
    L.push('='.repeat(68));
    L.push(' '.repeat(12) + 'Total Lineal Feet : ' + num1(g.lf));
    L.push(' '.repeat(12) + 'Total Value : $ ' + money(g.value));
    if (gi < groups.length - 1) L.push('');
  });
  return L.join('\n') + '\n';
}

export function inventoryCsv(groups: InventoryGroup[]) {
  const L = ['Item,Depth (in),Length (ft),Pieces,Ave. Cost,Value'];
  for (const g of groups)
    for (const r of g.rows)
      L.push([r.item, fDepth(r.depth), fLen(r.length), r.pieces, r.ave.toFixed(2), r.value.toFixed(2)].map(csvEsc).join(','));
  return L.join('\r\n') + '\r\n';
}

/** HTML table that Excel opens as a worksheet. */
export function inventoryXls(groups: InventoryGroup[], totals: { count: number; lf: number; value: number }) {
  let h = '<html><head><meta charset="utf-8"></head><body><table border="1">';
  h += `<tr><th colspan="6" style="font-size:14pt">Engineered Building Design — Inventory Report</th></tr><tr><td colspan="6">${htmlEsc(dateA(new Date()))}</td></tr>`;
  for (const g of groups) {
    h +=
      '<tr><td colspan="6"></td></tr><tr style="background:#64748b;color:#fff"><th>Item</th><th>Depth (in)</th><th>Length (ft)</th><th>Pieces</th><th>Ave. Cost</th><th>Value</th></tr>';
    for (const r of g.rows)
      h += `<tr><td>${htmlEsc(r.item)}</td><td style="mso-number-format:'0.000'">${fDepth(r.depth)}</td><td style="mso-number-format:'0.0'">${fLen(r.length)}</td><td>${r.pieces}</td><td style="mso-number-format:'0.00'">${r.ave.toFixed(2)}</td><td style="mso-number-format:'#,##0.00'">${r.value.toFixed(2)}</td></tr>`;
    h += `<tr style="font-weight:bold"><td colspan="2">Items: ${g.rows.length}</td><td colspan="2">Lineal ft: ${num1(g.lf)}</td><td colspan="2" style="text-align:right">Value: $${money(g.value)}</td></tr>`;
  }
  h += `<tr><td colspan="6"></td></tr><tr style="font-weight:bold"><td colspan="2">All items: ${totals.count}</td><td colspan="2">Lineal ft: ${num1(totals.lf)}</td><td colspan="2" style="text-align:right">Value: $${money(totals.value)}</td></tr></table></body></html>`;
  return h;
}

/** Legacy fixed-width cutting report (CRLF line endings, as the shop printer expects). */
export function cuttingReportTxt(job: Job, ship: LumberLine[], pick: LumberLine[], batches: Batch[], d: Date) {
  const L: string[] = [''];
  const listHead = '    ITEM          DEPTH      LENGTH       PCS';
  const listRow = (r: LumberLine) =>
    '    ' + r.item.padEnd(9) + fDepth(r.depth).padStart(10) + fLen(r.length).padStart(12) + String(r.pieces).padStart(10);
  L.push(' '.repeat(23) + dateB(d), '', '');
  L.push(' '.repeat(21) + REPORT_COMPANY, ' '.repeat(28) + 'CUTTING REPORT', '', '');
  L.push('    JOB NAME:        ' + job.id, '    CUSTOMER NAME:   ' + job.customer, '', '');
  L.push('    SHIP LIST', '', listHead, '');
  ship.forEach((r) => L.push(listRow(r)));
  L.push('', '');
  L.push('    PICK LIST', '', listHead, '');
  pick.forEach((r) => L.push(listRow(r)));
  L.push('', '', '');
  L.push('    CUTTING SCHEDULE', '');
  const blocks: { item: string; list: Batch[] }[] = [];
  for (const b of batches) {
    let blk = blocks.find((x) => x.item === b.item);
    if (!blk) {
      blk = { item: b.item, list: [] };
      blocks.push(blk);
    }
    blk.list.push(b);
  }
  blocks.forEach((blk, bi) => {
    L.push('                  FROM                           TO             RETURN');
    L.push('    ---------------------------------       ------------     ------------');
    L.push('    ITEM         DEPTH   LENGTH   PCS        LENGTH  PCS      LENGTH  PCS');
    blk.list.forEach((b) =>
      b.cuts.forEach((c, i) => {
        let s =
          i === 0
            ? '    ' + b.item.padEnd(8) + fDepth(b.depth).padStart(10) + fLen(b.stockLen).padStart(9) + String(b.pcs).padStart(6)
            : ' '.repeat(37);
        s += fLen(c.len).padStart(14) + String(b.pcs).padStart(5);
        if (i === b.cuts.length - 1 && b.rem > EPS) s += fLen(b.rem).padStart(12) + String(b.pcs).padStart(5);
        L.push(s);
      })
    );
    if (bi < blocks.length - 1) L.push('');
  });
  return L.join('\r\n') + '\r\n';
}

/** Triggers a browser download. Returns false if the browser blocked it. */
export function downloadFile(name: string, mime: string, text: string) {
  try {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}
