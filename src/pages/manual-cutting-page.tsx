import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Download, Scissors, TriangleAlert, Undo } from 'lucide-react';
import { PageBody } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardHeader, CardSub, CardTitle, Chip, EmptyState, Spacer } from '@/components/ui/card';
import { Field, Input, Label, Select } from '@/components/ui/input';
import { CheckTd, CheckTh, SortTh, Table, TableWrap, Td, Th, Tr, useSort } from '@/components/ui/table';
import { allocatedFor, applyTakes, cloneBatches, commitToInventory, pickList, planCut, shortGroups } from '@/lib/cutting';
import { EPS, dateA, deq, fDepth, fLen, int, invKey, linealFeet, niceDate, nextId, num1, sortRows, sumPieces } from '@/lib/format';
import type { CutRow, Draft, LumberLine, StockRow } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/app-store';
import { useExporters } from '@/state/use-exporters';

const EMPTY_DRAFT: Draft = { batches: [], history: [] };

export function ManualCuttingPage() {
  const { job, inventory, itemTypes, drafts, setDrafts, schedules, setSchedules, setInventory, user, go, askConfirm, showToast } =
    useApp();
  const { pdf } = useExporters();

  const [item, setItem] = useState('');
  const [depth, setDepth] = useState('');
  const [len, setLen] = useState('');
  const [minShort, setMinShort] = useState('2');
  const [pieces, setPieces] = useState('');
  const [selCut, setSelCut] = useState<string[]>([]);
  const [selStock, setSelStock] = useState<string[]>([]);
  const invSort = useSort<'depth' | 'length'>('length');
  const shortSort = useSort<'depth' | 'length'>('length');
  const usedSort = useSort<'item' | 'depth' | 'length'>('item');

  const sched = schedules[job.id];
  const draft = drafts[job.id] ?? EMPTY_DRAFT;
  const locked = !!sched;

  const ctx = useMemo(() => {
    const batches = sched ? sched.batches : draft.batches;
    // Stock already allocated in the draft is held back from the Inventory List.
    const held = new Map<string, number>();
    if (!sched)
      for (const b of draft.batches) {
        const k = invKey(b.item, b.depth, b.stockLen);
        held.set(k, (held.get(k) ?? 0) + b.pcs);
      }
    const invRows: StockRow[] = inventory
      .map((r) => {
        const k = invKey(r.item, r.depth, r.length);
        return { key: 'i|' + k, kind: 'inv' as const, item: r.item, depth: r.depth, length: r.length, pieces: r.pieces - (held.get(k) ?? 0) };
      })
      .filter((r) => r.pieces > 0);
    const cutRows: CutRow[] = job.materials.map((m) => {
      const a = allocatedFor(batches, m.key);
      return { key: m.key, item: m.item, depth: m.depth, length: m.length, pieces: m.count, allocated: a, remaining: Math.max(0, m.count - a) };
    });
    return { batches, invRows, cutRows, shorts: shortGroups(batches), used: pickList(batches) };
  }, [sched, draft, inventory, job]);

  const plan = useMemo(() => {
    if (locked) return { ok: false as const, msg: 'Inventory is already updated for this job.', tone: 'hint' as const };
    const cuts = ctx.cutRows.filter((c) => selCut.includes(c.key) && c.remaining > 0);
    const stocks = [...ctx.invRows, ...ctx.shorts].filter((s) => selStock.includes(s.key));
    return planCut(cuts, stocks, pieces, minShort);
  }, [locked, ctx, selCut, selStock, pieces, minShort]);

  const resetSelection = () => {
    setSelCut([]);
    setSelStock([]);
    setPieces('');
  };
  const saveDraft = (d: Draft) => setDrafts((all) => ({ ...all, [job.id]: d }));

  const allocate = () => {
    if (!plan.ok) return;
    saveDraft({ batches: applyTakes(draft.batches, plan.takes, nextId), history: [...draft.history, cloneBatches(draft.batches)] });
    resetSelection();
    showToast(`Allocated ${plan.total} piece${plan.total === 1 ? '' : 's'}.`);
  };

  const undo = () => {
    const h = draft.history;
    if (!h.length) return;
    saveDraft({ batches: h[h.length - 1], history: h.slice(0, -1) });
    resetSelection();
    showToast('Last allocation undone.');
  };

  const clearAll = () =>
    askConfirm({
      title: 'Clear all allocations?',
      body: `Remove every allocation for job ${job.id}. You can undo this before updating inventory.`,
      okLabel: 'Clear Allocations',
      danger: true,
      onConfirm: () => {
        saveDraft({ batches: [], history: [...draft.history, cloneBatches(draft.batches)] });
        resetSelection();
        showToast('All allocations cleared. Undo restores them.');
      }
    });

  const commit = () =>
    askConfirm({
      title: 'Update inventory?',
      body: `Remove ${int(sumPieces(ctx.used))} stock pieces from inventory and return ${int(sumPieces(ctx.shorts))} offcut pieces as stock for job ${job.id}. This can’t be undone.`,
      okLabel: 'Update Inventory',
      onConfirm: () => {
        setInventory((inv) => commitToInventory(inv, draft.batches, nextId));
        setSchedules((s) => ({
          ...s,
          [job.id]: { date: new Date().toISOString(), by: user?.name ?? '', batches: cloneBatches(draft.batches) }
        }));
        setDrafts((all) => {
          const next = { ...all };
          delete next[job.id];
          return next;
        });
        resetSelection();
        go('schedule');
        showToast(`Inventory updated for ${job.id}.`);
      }
    });

  const toggleCut = (row: CutRow) => {
    if (row.remaining <= 0 || locked) return;
    const on = selCut.includes(row.key);
    const next = on ? selCut.filter((k) => k !== row.key) : [...selCut, row.key];
    const sel = ctx.cutRows.filter((c) => next.includes(c.key));
    setSelCut(next);
    setPieces(sel.length ? String(sel.reduce((s, c) => s + c.remaining, 0)) : '');
    // Selecting a cut narrows the Inventory List to stock that can supply it.
    if (!on) {
      setItem(row.item);
      setDepth(fDepth(row.depth));
      setLen(fLen(row.length));
    }
  };
  const toggleStock = (row: StockRow) => {
    if (locked) return;
    setSelStock((s) => (s.includes(row.key) ? s.filter((k) => k !== row.key) : [...s, row.key]));
  };

  const exportMcPdf = () => {
    const L = (r: LumberLine) => [r.item, fDepth(r.depth), fLen(r.length), String(r.pieces)];
    const head = [['Item', 'Depth (in)', 'Length (ft)', 'Pieces']];
    void pdf(
      'Manual Cutting',
      [`Job ${job.id}  ·  ${job.customer}`, dateA(new Date())],
      [
        {
          heading: 'Cutting List',
          head: [['Item', 'Depth (in)', 'Length (ft)', 'Pieces', 'Allocated']],
          body: ctx.cutRows.map((r) => [...L(r), `${r.allocated} / ${r.pieces}`]),
          right: [1, 2, 3, 4]
        },
        { heading: 'Inventory Used', head, body: ctx.used.map(L), right: [1, 2, 3] },
        { heading: 'Available Short List', head, body: ctx.shorts.map(L), right: [1, 2, 3] },
        {
          heading: 'Inventory List (available)',
          head,
          body: ctx.invRows.filter((r) => ctx.cutRows.some((c) => c.item === r.item && deq(c.depth, r.depth))).map(L),
          right: [1, 2, 3]
        }
      ],
      `manual-cutting-${job.id}.pdf`
    );
  };

  // Filter options come from available stock.
  const itemOpts = useMemo(() => {
    const names = itemTypes.map((t) => t.name);
    for (const r of ctx.invRows) if (!names.includes(r.item)) names.push(r.item);
    return [{ value: '', label: 'All items' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [itemTypes, ctx.invRows]);
  const depthOpts = useMemo(() => {
    const ds: string[] = [];
    for (const r of ctx.invRows)
      if (!item || r.item === item) {
        const f = fDepth(r.depth);
        if (!ds.includes(f)) ds.push(f);
      }
    ds.sort((a, b) => Number(a) - Number(b));
    return [{ value: '', label: 'All depths' }, ...ds.map((n) => ({ value: n, label: n }))];
  }, [ctx.invRows, item]);

  const minLen = Number(len) || 0;
  const invRows = sortRows(
    ctx.invRows.filter((r) => (!item || r.item === item) && (!depth || fDepth(r.depth) === depth) && r.length >= minLen - EPS),
    invSort.key,
    invSort.dir
  );
  const shorts = sortRows(ctx.shorts, shortSort.key, shortSort.dir);
  const used = sortRows(ctx.used, usedSort.key, usedSort.dir);
  const remainingLines = ctx.cutRows.filter((c) => c.remaining > 0).length;
  const allDone = remainingLines === 0;
  const updateHint = locked ? '' : allDone ? 'All lines allocated' : `${remainingLines} lines left to allocate`;

  const stockRow = (r: StockRow) => {
    const sel = selStock.includes(r.key);
    return (
      <Tr key={r.key} tone={sel ? 'selected' : 'default'} onClick={() => toggleStock(r)}>
        <CheckTd
          label={`Select ${r.item} ${fDepth(r.depth)} × ${fLen(r.length)} ft`}
          checked={sel}
          disabled={locked}
          onChange={() => toggleStock(r)}
        />
        <Td item>{r.item}</Td>
        <Td num>{fDepth(r.depth)}</Td>
        <Td num>{fLen(r.length)}</Td>
        <Td num>{int(r.pieces)}</Td>
      </Tr>
    );
  };

  return (
    <PageBody fill>
      {locked && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg bg-pos-tint px-3 py-2 text-[13px]">
          <Check aria-hidden className="size-4 text-pos-strong" />
          <span>
            Inventory was updated for this job on {niceDate(sched.date)} by {sched.by}. Allocations are locked.
          </span>
          <Spacer />
          <Button onClick={() => go('schedule')}>
            View Cutting Schedule
            <ArrowRight aria-hidden />
          </Button>
          <Button onClick={exportMcPdf}>
            <Download aria-hidden />
            Export PDF
          </Button>
        </div>
      )}

      {!locked && (
        <>
          <div className="flex flex-wrap items-end gap-2.5 rounded-lg border bg-card px-3 py-2.5">
            <Field>
              <Label htmlFor="mc-item">Item</Label>
              <Select
                id="mc-item"
                className="w-[130px]"
                value={item}
                onChange={(e) => {
                  setItem(e.target.value);
                  setDepth('');
                }}
                options={itemOpts}
              />
            </Field>
            <Field>
              <Label htmlFor="mc-depth">Depth (in)</Label>
              <Select id="mc-depth" className="w-[130px]" value={depth} onChange={(e) => setDepth(e.target.value)} options={depthOpts} />
            </Field>
            <Field>
              <Label htmlFor="mc-len">Length (ft) ≥</Label>
              <Input id="mc-len" className="w-24" type="number" min={0} step={0.5} placeholder="Any" value={len} onChange={(e) => setLen(e.target.value)} />
            </Field>
            <Field>
              <Label htmlFor="mc-min">Minimum short (ft)</Label>
              <Input id="mc-min" className="w-24" type="number" min={0} step={0.5} value={minShort} onChange={(e) => setMinShort(e.target.value)} />
            </Field>
            <div className="flex items-end gap-2 rounded-md border bg-muted px-2 py-1.5">
              <Field>
                <Label htmlFor="mc-pcs">Pieces</Label>
                <Input id="mc-pcs" className="w-[72px]" type="number" min={1} step={1} required placeholder="0" value={pieces} onChange={(e) => setPieces(e.target.value)} />
              </Field>
              <Button variant="primary" onClick={allocate} disabled={!plan.ok}>
                <Scissors aria-hidden />
                Allocate Cut
              </Button>
            </div>
            <Spacer />
            <Button onClick={undo} disabled={draft.history.length === 0}>
              <Undo aria-hidden />
              Undo
            </Button>
            <Button onClick={clearAll} disabled={!draft.batches.length}>
              Clear
            </Button>
            <Button onClick={exportMcPdf}>
              <Download aria-hidden />
              PDF
            </Button>
            <Button variant="primary" onClick={commit} disabled={!allDone || !draft.batches.length} title={updateHint}>
              <Check aria-hidden />
              Update Inventory
            </Button>
          </div>
          <div
            role="status"
            className={cn(
              'flex min-h-4 items-center gap-1.5 text-xs leading-4 text-muted-foreground',
              plan.tone === 'error' && 'font-medium text-neg',
              plan.tone === 'ok' && 'font-medium text-pos-strong'
            )}
          >
            {plan.tone === 'error' && <TriangleAlert aria-hidden className="size-4 shrink-0" />}
            {plan.msg}
            <Spacer />
            <span>{updateHint}</span>
          </div>
        </>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 max-md:grid-cols-1 max-md:grid-rows-none">
        <Panel
          title="Inventory List"
          action={
            (item || depth || len) && (
              <Button variant="ghost" size="sm" onClick={() => { setItem(''); setDepth(''); setLen(''); }}>
                Clear filters
              </Button>
            )
          }
          footer={<Totals rows={invRows} />}
        >
          <Table>
            <thead>
              <tr>
                <CheckTh label="Select stock" />
                <Th>Item</Th>
                <SortTh sort={invSort} k="depth" num>Depth (in)</SortTh>
                <SortTh sort={invSort} k="length" num>Length (ft)</SortTh>
                <Th num>Pieces</Th>
              </tr>
            </thead>
            <tbody>{invRows.map(stockRow)}</tbody>
          </Table>
          {invRows.length === 0 && <EmptyState small>No stock matches these filters.</EmptyState>}
        </Panel>

        <Panel
          title={<>Cutting List<CardSub mono>{job.id}</CardSub></>}
          footer={
            <>
              <Chip label="Lines" value={ctx.cutRows.length} />
              <Chip label="Pieces" value={int(sumPieces(ctx.cutRows))} />
              <Chip label="Allocated" value={int(ctx.cutRows.reduce((a, r) => a + r.allocated, 0))} />
              <Chip label="Lineal ft" value={num1(linealFeet(ctx.cutRows))} />
            </>
          }
        >
          <Table>
            <thead>
              <tr>
                <CheckTh label="Select cut" />
                <Th>Item</Th>
                <Th num>Depth (in)</Th>
                <Th num>Length (ft)</Th>
                <Th num>Pieces</Th>
                <Th num>Allocated</Th>
              </tr>
            </thead>
            <tbody>
              {ctx.cutRows.map((c) => {
                const sel = selCut.includes(c.key);
                const done = c.remaining === 0;
                return (
                  <Tr
                    key={c.key}
                    tone={done ? 'done' : sel ? 'selected' : 'default'}
                    onClick={done || locked ? undefined : () => toggleCut(c)}
                  >
                    <CheckTd
                      label={`Select cut ${c.item} ${fLen(c.length)} ft`}
                      checked={sel}
                      disabled={done || locked}
                      onChange={() => toggleCut(c)}
                    />
                    <Td item>{c.item}</Td>
                    <Td num>{fDepth(c.depth)}</Td>
                    <Td num>{fLen(c.length)}</Td>
                    <Td num>{int(c.pieces)}</Td>
                    <Td
                      num
                      className={cn(done ? 'font-semibold text-pos-strong' : c.allocated > 0 && !sel && 'font-semibold text-warn')}
                    >
                      {c.allocated} / {c.pieces}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </Panel>

        <Panel title="Available Short List" footer={<Totals rows={shorts} />}>
          <Table>
            <thead>
              <tr>
                <CheckTh label="Select stock" />
                <Th>Item</Th>
                <SortTh sort={shortSort} k="depth" num>Depth (in)</SortTh>
                <SortTh sort={shortSort} k="length" num>Length (ft)</SortTh>
                <Th num>Pieces</Th>
              </tr>
            </thead>
            <tbody>{shorts.map(stockRow)}</tbody>
          </Table>
          {shorts.length === 0 && <EmptyState small>Offcuts left after cutting show here and can be cut again.</EmptyState>}
        </Panel>

        <Panel title="Inventory Used" footer={<Totals rows={used} />}>
          <Table>
            <thead>
              <tr>
                <Th>Item</Th>
                <SortTh sort={usedSort} k="depth" num>Depth (in)</SortTh>
                <SortTh sort={usedSort} k="length" num>Length (ft)</SortTh>
                <Th num>Pieces</Th>
              </tr>
            </thead>
            <tbody>
              {used.map((r) => (
                <tr key={r.key}>
                  <Td item>{r.item}</Td>
                  <Td num>{fDepth(r.depth)}</Td>
                  <Td num>{fLen(r.length)}</Td>
                  <Td num>{int(r.pieces)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {used.length === 0 && <EmptyState small>Stock you allocate shows here.</EmptyState>}
        </Panel>
      </div>
    </PageBody>
  );
}

function Panel({ title, action, footer, children }: { title: ReactNode; action?: ReactNode; footer: ReactNode; children: ReactNode }) {
  return (
    <Card className="flex min-h-0 flex-col overflow-hidden max-md:h-[360px]">
      <CardHeader className="px-3 py-2">
        <CardTitle>{title}</CardTitle>
        <Spacer />
        {action}
      </CardHeader>
      <TableWrap className="min-h-0 flex-1">{children}</TableWrap>
      <CardFooter className="px-3 py-1.5">{footer}</CardFooter>
    </Card>
  );
}

function Totals({ rows }: { rows: LumberLine[] }) {
  return (
    <>
      <Chip label="Rows" value={rows.length} />
      <Chip label="Pieces" value={int(sumPieces(rows))} />
      <Chip label="Lineal ft" value={num1(linealFeet(rows))} />
    </>
  );
}
