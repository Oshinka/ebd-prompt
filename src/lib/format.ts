export const EPS = 1e-6;

export const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const deq = (a: number, b: number) => Math.abs(a - b) < EPS;

/** Depth: always 3 decimals (11.875). */
export const fDepth = (n: number) => Number(n).toFixed(3);

/** Length: trailing zeros trimmed, at least one decimal (24.0, 12.5, 11.875). */
export function fLen(n: number) {
  let s = Number(n).toFixed(3).replace(/0+$/, '');
  if (s.endsWith('.')) s += '0';
  return s;
}

export function money(n: number) {
  const v = Number(n) || 0;
  return (v + (v >= 0 ? 1e-9 : -1e-9)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const num1 = (n: number) =>
  (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const int = (n: number) => (Number(n) || 0).toLocaleString('en-US');

const pad2 = (n: number) => String(n).padStart(2, '0');
const hms = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

/** "Tue Dec 01 2026 09:14:02" — legacy report header. */
export const dateA = (d: Date) => `${d.toDateString()} ${hms(d)}`;

/** "Tue Dec 01 09:14:02 2026" — legacy cutting report header. */
export function dateB(d: Date) {
  const p = d.toDateString().split(' ');
  return `${p[0]} ${p[1]} ${p[2]} ${hms(d)} ${p[3]}`;
}

export function niceDate(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}

export function dateStamp(d = new Date()) {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

export const invKey = (item: string, depth: number, len: number) => `${item}|${fDepth(depth)}|${fLen(len)}`;

export const cmp = <T extends string | number>(a: T, b: T) => (a < b ? -1 : a > b ? 1 : 0);

export function sortRows<T extends { item: string; depth: number; length: number }>(
  rows: T[],
  key: keyof T,
  dir: 1 | -1
): T[] {
  return rows
    .slice()
    .sort(
      (a, b) =>
        dir * cmp(a[key] as string | number, b[key] as string | number) ||
        cmp(a.item, b.item) ||
        a.depth - b.depth ||
        a.length - b.length
    );
}

export function matchQuery(q: string, r: { item: string; depth: number; length: number }) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return (
    r.item.toLowerCase().includes(s) ||
    fDepth(r.depth).includes(s) ||
    String(r.depth).includes(s) ||
    fLen(r.length).includes(s) ||
    String(r.length) === s
  );
}

export const linealFeet = (rows: { pieces: number; length: number }[]) =>
  rows.reduce((s, r) => s + r.pieces * r.length, 0);

export const sumPieces = (rows: { pieces: number }[]) => rows.reduce((s, r) => s + r.pieces, 0);

let seq = 5000;
export const nextId = () => ++seq;
