import { EPS, deq, fDepth, fLen, invKey, r3 } from './format';
import type { Batch, CutRow, InventoryRow, LumberLine, StockRow } from './types';

export const cloneBatches = (bs: Batch[]): Batch[] => bs.map((b) => ({ ...b, cuts: b.cuts.map((c) => ({ ...c })) }));

/** Stock pulled from inventory, grouped by item · depth · stock length. */
export function pickList(batches: Batch[]): (LumberLine & { key: string })[] {
  const out: (LumberLine & { key: string })[] = [];
  for (const b of batches) {
    const k = invKey(b.item, b.depth, b.stockLen);
    let r = out.find((x) => x.key === k);
    if (!r) {
      r = { key: k, item: b.item, depth: b.depth, length: b.stockLen, pieces: 0 };
      out.push(r);
    }
    r.pieces += b.pcs;
  }
  return out;
}

/** Offcuts that remain after cutting, grouped by length. They can be cut again. */
export function shortGroups(batches: Batch[]): StockRow[] {
  const out: StockRow[] = [];
  for (const b of batches.filter((x) => x.rem > EPS)) {
    const k = 's|' + invKey(b.item, b.depth, b.rem);
    let r = out.find((x) => x.key === k);
    if (!r) {
      r = { key: k, kind: 'short', item: b.item, depth: b.depth, length: b.rem, pieces: 0 };
      out.push(r);
    }
    r.pieces += b.pcs;
  }
  return out;
}

export function allocatedFor(batches: Batch[], key: string) {
  let n = 0;
  for (const b of batches) for (const c of b.cuts) if (c.key === key) n += b.pcs;
  return n;
}

export interface Take {
  cut: CutRow;
  stock: StockRow;
  pcs: number;
  rem: number;
}

export type Plan =
  | { ok: true; takes: Take[]; total: number; msg: string; tone: 'ok' }
  | { ok: false; msg: string; tone: 'hint' | 'error' };

type Reason =
  | { t: 'match' | 'short' | 'empty'; s: StockRow; c: CutRow }
  | { t: 'offcut'; s: StockRow; c: CutRow; rem: number };

/** Plans how `piecesStr` pieces of the selected cuts come out of the selected stock. Longest cuts first, shortest fitting stock first. */
export function planCut(cuts: CutRow[], stocks: StockRow[], piecesStr: string, minShort: string): Plan {
  if (!cuts.length) return { ok: false, msg: 'Select one or more items in the Cutting List.', tone: 'hint' };
  if (!stocks.length) return { ok: false, msg: 'Select stock in the Inventory List or Available Short List.', tone: 'hint' };
  const P = Number(piecesStr);
  if (piecesStr === '' || !(P > 0) || !Number.isInteger(P))
    return { ok: false, msg: 'Enter the number of pieces to allocate.', tone: 'hint' };
  const ms = Number(minShort) || 0;

  const run = (budget: number) => {
    const left = new Map(stocks.map((s) => [s.key, s.pieces]));
    const takes: Take[] = [];
    const reasons: Reason[] = [];
    let total = 0;
    const order = cuts.slice().sort((a, b) => b.length - a.length);
    for (const c of order) {
      let need = Math.min(c.remaining, budget - total);
      if (need <= 0) break;
      const cands = stocks
        .filter((s) => {
          if (s.item !== c.item || !deq(s.depth, c.depth)) {
            reasons.push({ t: 'match', s, c });
            return false;
          }
          if (s.length < c.length - EPS) {
            reasons.push({ t: 'short', s, c });
            return false;
          }
          const rem = r3(s.length - c.length);
          if (rem > EPS && rem < ms - EPS) {
            reasons.push({ t: 'offcut', s, c, rem });
            return false;
          }
          return true;
        })
        .sort((a, b) => a.length - b.length);
      for (const s of cands) {
        const av = left.get(s.key) ?? 0;
        if (av <= 0) {
          reasons.push({ t: 'empty', s, c });
          continue;
        }
        const t = Math.min(av, need);
        left.set(s.key, av - t);
        need -= t;
        total += t;
        takes.push({ cut: c, stock: s, pcs: t, rem: r3(s.length - c.length) });
        if (need <= 0) break;
      }
    }
    return { takes, total, reasons };
  };

  const max = run(Infinity);
  if (max.total === 0) {
    let r: Reason | undefined;
    for (const p of ['offcut', 'short', 'match', 'empty'] as const) {
      r = max.reasons.find((x) => x.t === p);
      if (r) break;
    }
    let msg = 'Selected stock can’t be used for the selected cut.';
    if (r?.t === 'offcut') msg = `Offcut ${fLen(r.rem)} ft is below minimum short of ${fLen(ms)} ft.`;
    if (r?.t === 'short') msg = `Stock ${fLen(r.s.length)} ft is shorter than cut length ${fLen(r.c.length)} ft.`;
    if (r?.t === 'match')
      msg = `Item and depth must match: stock is ${r.s.item} · ${fDepth(r.s.depth)}, cut is ${r.c.item} · ${fDepth(r.c.depth)}.`;
    if (r?.t === 'empty') msg = 'Selected stock has no pieces left.';
    return { ok: false, msg, tone: 'error' };
  }
  if (P > max.total)
    return { ok: false, msg: `Pieces exceed available stock or remaining cut need (max ${max.total}).`, tone: 'error' };

  const res = run(P);
  const parts = res.takes.map(
    (t) =>
      `${t.pcs} × ${fLen(t.cut.length)} ft from ${fLen(t.stock.length)} ft` + (t.rem > EPS ? ` (offcut ${fLen(t.rem)})` : '')
  );
  const msg = 'Ready: ' + parts.slice(0, 2).join('; ') + (parts.length > 2 ? `; +${parts.length - 2} more` : '');
  return { ok: true, takes: res.takes, total: res.total, msg, tone: 'ok' };
}

export function applyTakes(batches: Batch[], takes: Take[], nextId: () => number): Batch[] {
  const out = cloneBatches(batches);
  for (const t of takes) {
    const c = t.cut;
    const s = t.stock;
    if (s.kind === 'inv') {
      out.push({ id: nextId(), item: s.item, depth: s.depth, stockLen: s.length, pcs: t.pcs, cuts: [{ len: c.length, key: c.key }], rem: t.rem });
      continue;
    }
    // Re-cut an offcut: extend the batches whose remainder is this short length.
    let need = t.pcs;
    const pool = out.filter((b) => b.item === s.item && deq(b.depth, s.depth) && deq(b.rem, s.length));
    for (const b of pool) {
      if (need <= 0) break;
      const k = Math.min(b.pcs, need);
      if (k === b.pcs) {
        b.cuts.push({ len: c.length, key: c.key });
        b.rem = r3(b.rem - c.length);
      } else {
        b.pcs -= k;
        out.push({
          ...b,
          id: nextId(),
          pcs: k,
          cuts: b.cuts.map((x) => ({ ...x })).concat([{ len: c.length, key: c.key }]),
          rem: r3(b.rem - c.length)
        });
      }
      need -= k;
    }
  }
  return out;
}

/** Removes the stock used by `batches` from inventory and returns offcuts as stock, carrying value pro rata. */
export function commitToInventory(inventory: InventoryRow[], batches: Batch[], nextId: () => number): InventoryRow[] {
  const inv = inventory.map((r) => ({ ...r }));
  const find = (item: string, depth: number, len: number) =>
    inv.find((r) => r.item === item && deq(r.depth, depth) && deq(r.length, len));
  for (const b of batches) {
    const src = find(b.item, b.depth, b.stockLen);
    let ave = 0;
    if (src) {
      ave = src.pieces > 0 ? src.value / src.pieces : src.ave;
      src.pieces = Math.max(0, src.pieces - b.pcs);
      src.value = Math.max(0, src.value - b.pcs * ave);
      if (src.pieces === 0) src.value = 0;
    }
    if (b.rem > EPS) {
      let t = find(b.item, b.depth, b.rem);
      const add = b.pcs * ave * (b.rem / b.stockLen);
      if (!t) {
        t = { id: nextId(), item: b.item, depth: b.depth, length: b.rem, pieces: 0, value: 0, ave: 0 };
        inv.push(t);
      }
      t.pieces += b.pcs;
      t.value += add;
      t.ave = t.pieces ? t.value / t.pieces : 0;
    }
  }
  return inv;
}
