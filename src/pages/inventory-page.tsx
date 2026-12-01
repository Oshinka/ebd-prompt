import { useMemo, useState } from 'react';
import { ChevronDown, Download, FileText, Rows2, Rows3, Search } from 'lucide-react';
import { PageBody, PageIntro } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardHeader, CardSub, CardTitle, Chip, EmptyState, Spacer } from '@/components/ui/card';
import { Checkbox, InlineField, SearchInput, Select } from '@/components/ui/input';
import { Menu, MenuItem } from '@/components/ui/overlay';
import { SortTh, Table, TableWrap, Td, Th, Tr, useSort, type Sort } from '@/components/ui/table';
import { cmp, dateA, dateStamp, fDepth, fLen, int, matchQuery, money, num1, sortRows } from '@/lib/format';
import { inventoryCsv, inventoryReportTxt, inventoryXls, type InventoryGroup } from '@/lib/reports';
import type { InventoryRow } from '@/lib/types';
import { useApp } from '@/state/app-store';
import { useExporters } from '@/state/use-exporters';

type SortKey = 'length' | 'pieces' | 'ave' | 'value';
type Row = InventoryRow & { lf: number };

export function InventoryPage() {
  const { inventory, itemTypes, showPreview, showToast } = useApp();
  const { download, pdf } = useExporters();
  const [q, setQ] = useState('');
  const [item, setItem] = useState('');
  const [depth, setDepth] = useState('');
  const [hideZero, setHideZero] = useState(false);
  const [merged, setMerged] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const sort = useSort<SortKey>('length');

  const data = useMemo(() => {
    const rows: Row[] = inventory
      .filter(
        (r) =>
          (!item || r.item === item) &&
          (!depth || fDepth(r.depth) === depth) &&
          (!hideZero || r.pieces > 0) &&
          matchQuery(q, r)
      )
      .map((r) => ({ ...r, lf: r.pieces * r.length }));
    const order = itemTypes.map((t) => t.name);
    const rank = (n: string) => (order.includes(n) ? order.indexOf(n) : 999);
    const gmap = new Map<string, InventoryGroup>();
    for (const r of rows) {
      const k = r.item + '|' + fDepth(r.depth);
      if (!gmap.has(k)) gmap.set(k, { key: k, item: r.item, depth: r.depth, rows: [], lf: 0, value: 0, pieces: 0 });
      gmap.get(k)!.rows.push(r);
    }
    const groups = [...gmap.values()].sort((a, b) => rank(a.item) - rank(b.item) || cmp(a.item, b.item) || a.depth - b.depth);
    for (const g of groups) {
      g.rows = sortRows(g.rows, sort.key, sort.dir);
      g.lf = g.rows.reduce((s, r) => s + r.lf, 0);
      g.value = g.rows.reduce((s, r) => s + r.value, 0);
      g.pieces = g.rows.reduce((s, r) => s + r.pieces, 0);
    }
    const all = sort.key === 'length' && sort.dir === 1 ? groups.flatMap((g) => g.rows) : sortRows(rows, sort.key, sort.dir);
    return {
      groups,
      all,
      lf: rows.reduce((s, r) => s + r.lf, 0),
      value: rows.reduce((s, r) => s + r.value, 0),
      pieces: rows.reduce((s, r) => s + r.pieces, 0)
    };
  }, [inventory, itemTypes, item, depth, hideZero, q, sort.key, sort.dir]);

  const itemOpts = useMemo(() => {
    const names = itemTypes.map((t) => t.name);
    for (const r of inventory) if (!names.includes(r.item)) names.push(r.item);
    return [{ value: '', label: 'All items' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [inventory, itemTypes]);

  const depthOpts = useMemo(() => {
    const ds: string[] = [];
    for (const r of inventory)
      if (!item || r.item === item) {
        const f = fDepth(r.depth);
        if (!ds.includes(f)) ds.push(f);
      }
    ds.sort((a, b) => Number(a) - Number(b));
    return [{ value: '', label: 'All depths' }, ...ds.map((n) => ({ value: n, label: n }))];
  }, [inventory, item]);

  const exportAs = (kind: 'txt' | 'pdf' | 'xls' | 'csv') => {
    setExportOpen(false);
    const base = 'inventory-report-' + dateStamp();
    if (!data.all.length) return showToast('Nothing to export with the current filters.');
    if (kind === 'txt')
      return showPreview({ title: 'Inventory report', name: base + '.txt', text: inventoryReportTxt(data.groups, new Date()) });
    if (kind === 'csv') return download(base + '.csv', 'text/csv;charset=utf-8', inventoryCsv(data.groups));
    if (kind === 'xls')
      return download(
        base + '.xls',
        'application/vnd.ms-excel',
        inventoryXls(data.groups, { count: data.all.length, lf: data.lf, value: data.value })
      );
    void pdf(
      'Inventory Report',
      [dateA(new Date()), `Items ${data.all.length}  ·  Lineal ft ${num1(data.lf)}  ·  Value $${money(data.value)}`],
      data.groups.map((g) => ({
        heading: `${g.item}  ·  ${fDepth(g.depth)} in`,
        head: [['Item', 'Depth (in)', 'Length (ft)', 'Pieces', 'Ave. Cost', 'Value']],
        body: g.rows.map((r) => [r.item, fDepth(r.depth), fLen(r.length), String(r.pieces), money(r.ave), money(r.value)]),
        foot: [[`Items: ${g.rows.length}`, '', `Lineal ft: ${num1(g.lf)}`, '', '', '$' + money(g.value)]],
        right: [1, 2, 3, 4, 5]
      })),
      base + '.pdf'
    );
  };

  const clear = () => {
    setQ('');
    setItem('');
    setDepth('');
    setHideZero(false);
  };

  return (
    <PageBody>
      <div className="flex flex-wrap items-end gap-3">
        <PageIntro>Lumber on hand, one table per Item and Depth.</PageIntro>
        <Spacer className="min-w-2" />
        <Button onClick={() => setMerged((m) => !m)} aria-pressed={merged}>
          {merged ? <Rows2 aria-hidden /> : <Rows3 aria-hidden />}
          {merged ? 'Split by item & depth' : 'Merge into one table'}
        </Button>
        <div className="relative">
          <Button variant="primary" onClick={() => setExportOpen((o) => !o)} aria-expanded={exportOpen}>
            <Download aria-hidden />
            Export
            <ChevronDown aria-hidden />
          </Button>
          <Menu open={exportOpen} onClose={() => setExportOpen(false)} className="top-[38px] w-[220px]">
            {(
              [
                ['txt', 'Text report', '.txt'],
                ['pdf', 'PDF', '.pdf'],
                ['xls', 'Excel', '.xls'],
                ['csv', 'CSV', '.csv']
              ] as const
            ).map(([k, label, ext]) => (
              <MenuItem key={k} onClick={() => exportAs(k)}>
                <FileText aria-hidden />
                {label}
                <small className="ml-auto text-[11px] text-muted-foreground">{ext}</small>
              </MenuItem>
            ))}
          </Menu>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2.5 max-lg:grid-cols-3 max-sm:grid-cols-2">
        <Kpi main label="Total value ($)" value={money(data.value)} />
        <Kpi label="Total lineal ft" value={num1(data.lf)} />
        <Kpi label="Pieces" value={int(data.pieces)} />
        <Kpi label="Items (rows)" value={int(data.all.length)} />
        <Kpi label="Item · depth tables" value={data.groups.length} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          label="Search inventory"
          wrapperClassName="flex-[1_1_260px] max-w-[360px]"
          placeholder="Search item, depth or length"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <InlineField label="Item">
          <Select
            value={item}
            onChange={(e) => {
              setItem(e.target.value);
              setDepth('');
            }}
            options={itemOpts}
          />
        </InlineField>
        <InlineField label="Depth (in)">
          <Select value={depth} onChange={(e) => setDepth(e.target.value)} options={depthOpts} />
        </InlineField>
        <Checkbox label="Hide zero pieces" checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} />
      </div>

      {data.all.length === 0 ? (
        <Card>
          <EmptyState>
            <Search aria-hidden />
            No inventory matches these filters.
            <Button onClick={clear}>Clear filters</Button>
          </EmptyState>
        </Card>
      ) : merged ? (
        <Card>
          <CardHeader>
            <CardTitle>
              All inventory<CardSub>{data.groups.length} item · depth combinations</CardSub>
            </CardTitle>
          </CardHeader>
          <TableWrap className="max-h-[640px]">
            <InventoryTable rows={data.all} sort={sort} />
          </TableWrap>
          <Totals count={data.all.length} pieces={data.pieces} lf={data.lf} value={data.value} />
        </Card>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(460px,1fr))] items-start gap-3 max-md:grid-cols-1">
          {data.groups.map((g) => (
            <Card key={g.key}>
              <CardHeader>
                <CardTitle>
                  {g.item}
                  <CardSub mono>{fDepth(g.depth)} in</CardSub>
                </CardTitle>
              </CardHeader>
              <TableWrap>
                <InventoryTable rows={g.rows} sort={sort} />
              </TableWrap>
              <Totals count={g.rows.length} pieces={g.pieces} lf={g.lf} value={g.value} />
            </Card>
          ))}
        </div>
      )}
    </PageBody>
  );
}

function Kpi({ label, value, main }: { label: string; value: string | number; main?: boolean }) {
  return (
    <div className="flex min-w-0 flex-row flex-wrap items-baseline justify-between gap-x-2.5 rounded-md border bg-card px-3 py-2">
      <span className="whitespace-nowrap text-xs font-medium leading-4 text-muted-foreground">{label}</span>
      <b
        className={`truncate font-mono text-base font-bold leading-[22px] tabular-nums ${main ? 'text-primary' : ''}`}
      >
        {value}
      </b>
    </div>
  );
}

function InventoryTable({ rows, sort }: { rows: Row[]; sort: Sort<SortKey> }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Item</Th>
          <Th num>Depth (in)</Th>
          <SortTh sort={sort} k="length" num>
            Length (ft)
          </SortTh>
          <SortTh sort={sort} k="pieces" num>
            Pieces
          </SortTh>
          <SortTh sort={sort} k="ave" num>
            Ave. Cost ($)
          </SortTh>
          <SortTh sort={sort} k="value" num>
            Value ($)
          </SortTh>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const zero = r.pieces === 0;
          return (
            <Tr key={r.id} tone={zero ? 'zero' : 'default'}>
              <Td item>{r.item}</Td>
              <Td num>{fDepth(r.depth)}</Td>
              <Td num>{fLen(r.length)}</Td>
              <Td num className={zero ? 'font-semibold text-neg!' : undefined}>
                {int(r.pieces)}
              </Td>
              <Td num>{money(r.ave)}</Td>
              <Td num>{money(r.value)}</Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}

function Totals({ count, pieces, lf, value }: { count: number; pieces: number; lf: number; value: number }) {
  return (
    <CardFooter>
      <Chip label="Items" value={count} />
      <Chip label="Pieces" value={int(pieces)} />
      <Chip label="Lineal ft" value={num1(lf)} />
      <Spacer />
      <Chip label="Value $" value={money(value)} />
    </CardFooter>
  );
}
