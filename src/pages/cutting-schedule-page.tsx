import { useState, type ReactNode } from 'react';
import { Check, Download, FileText, List, Scissors } from 'lucide-react';
import { PageBody } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardHeader, CardTitle, Chip, EmptyState, Spacer } from '@/components/ui/card';
import { InlineField, SearchInput, Select } from '@/components/ui/input';
import { SortTh, Table, TableWrap, Td, Th, useSort, type Sort } from '@/components/ui/table';
import { pickList } from '@/lib/cutting';
import type { PdfSection } from '@/lib/pdf';
import { EPS, dateA, fDepth, fLen, int, linealFeet, matchQuery, niceDate, num1, sortRows, sumPieces } from '@/lib/format';
import { cuttingReportTxt } from '@/lib/reports';
import type { LumberLine } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/app-store';
import { useExporters } from '@/state/use-exporters';

type SortKey = 'item' | 'depth' | 'length' | 'pieces';
type Section = 'ship' | 'pick' | 'cut';

const sectionCard: Record<Section, string> = {
  ship: 'border-ship bg-ship-soft',
  pick: 'border-pick bg-pick-soft',
  cut: 'border-cut bg-cut-soft'
};
const sectionDot: Record<Section, string> = { ship: 'bg-ship', pick: 'bg-pick', cut: 'bg-cut' };

/** Column-group tints of the From / To / Return schedule grid. */
const grp = {
  from: 'bg-pick-soft!',
  to: 'bg-ship-soft!',
  ret: 'bg-cut-soft!'
};
const grpHead = {
  from: 'shadow-[inset_0_-2px_0_var(--section-pick)]',
  to: 'shadow-[inset_0_-2px_0_var(--section-ship)]',
  ret: 'shadow-[inset_0_-2px_0_var(--section-cut)]'
};

export function CuttingSchedulePage() {
  const { job, schedules, drafts, itemTypes, go, showPreview } = useApp();
  const { pdf } = useExporters();
  const [q, setQ] = useState('');
  const [item, setItem] = useState('');
  const shipSort = useSort<SortKey>('item');
  const pickSort = useSort<SortKey>('item');
  const schedSort = useSort<SortKey>('item');

  const sched = schedules[job.id];
  const itemNames = itemTypes.map((t) => t.name);

  if (!sched) {
    const inProgress = !!drafts[job.id]?.batches.length;
    return (
      <PageBody fill>
        <Card>
          <EmptyState>
            <List aria-hidden />
            <b className="text-inherit">No cutting schedule for {job.id}</b>
            {inProgress
              ? 'Cut allocation for this job is in progress but inventory isn’t updated yet.'
              : 'No cut allocation has been made for this job yet.'}
            <Button variant="primary" onClick={() => go('cutting')}>
              <Scissors aria-hidden />
              Open Manual Cutting
            </Button>
          </EmptyState>
        </Card>
      </PageBody>
    );
  }

  const allShip: (LumberLine & { key: string })[] = job.materials.map((m) => ({
    key: m.key, item: m.item, depth: m.depth, length: m.length, pieces: m.count
  }));
  const allPick = pickList(sched.batches);
  const allB = sched.batches;
  const qt = q.trim();
  const okRow = (r: LumberLine) => (!item || r.item === item) && matchQuery(q, r);
  const ship = allShip.filter(okRow);
  const pick = allPick.filter(okRow);
  const batches = allB
    .map((b) => ({ ...b, length: b.stockLen, pieces: b.pcs }))
    .filter(
      (b) =>
        (!item || b.item === item) &&
        (matchQuery(q, b) || b.cuts.some((x) => fLen(x.len).includes(qt)) || (b.rem > EPS && fLen(b.rem).includes(qt)))
    );

  const lines = sortRows(batches, schedSort.key, schedSort.dir).flatMap((b) =>
    b.cuts.map((x, i) => {
      const first = i === 0;
      const last = i === b.cuts.length - 1;
      return {
        key: `${b.id}-${i}`,
        first,
        item: first ? b.item : '',
        depthF: first ? fDepth(b.depth) : '',
        lengthF: first ? fLen(b.stockLen) : '',
        pcs: first ? String(b.pcs) : '',
        toLen: fLen(x.len),
        toPcs: String(b.pcs),
        retLen: last ? (b.rem > EPS ? fLen(b.rem) : '—') : '',
        retPcs: last ? (b.rem > EPS ? String(b.pcs) : '—') : ''
      };
    })
  );

  const itemOpts = [
    { value: '', label: 'All items' },
    ...itemNames
      .filter((n) => allShip.some((r) => r.item === n) || allB.some((b) => b.item === n))
      .map((n) => ({ value: n, label: n }))
  ];

  const exportTxt = () => {
    const sorted = allB
      .slice()
      .sort((a, b) => itemNames.indexOf(a.item) - itemNames.indexOf(b.item) || a.depth - b.depth || a.stockLen - b.stockLen);
    showPreview({
      title: 'Cutting report · ' + job.id,
      name: `cutting-report-${job.id}.txt`,
      text: cuttingReportTxt(job, allShip, allPick, sorted, new Date())
    });
  };

  const exportCsPdf = () => {
    const sorted = allB
      .slice()
      .sort((a, b) => itemNames.indexOf(a.item) - itemNames.indexOf(b.item) || a.depth - b.depth || a.stockLen - b.stockLen);
    const L = (r: LumberLine) => [r.item, fDepth(r.depth), fLen(r.length), String(r.pieces)];
    const head = [['Item', 'Depth (in)', 'Length (ft)', 'Pieces']];
    const sections: PdfSection[] = [
      { heading: 'Ship List', head, body: allShip.map(L), foot: [[`Lines: ${allShip.length}`, '', '', String(sumPieces(allShip))]], right: [1, 2, 3] },
      { heading: 'Pick List', head, body: allPick.map(L), foot: [[`Lines: ${allPick.length}`, '', '', String(sumPieces(allPick))]], right: [1, 2, 3] }
    ];
    const items = [...new Set(sorted.map((b) => b.item))];
    for (const it of items) {
      const body: string[][] = [];
      for (const b of sorted.filter((x) => x.item === it))
        b.cuts.forEach((c, i) => {
          const first = i === 0;
          const last = i === b.cuts.length - 1;
          const hasRem = last && b.rem > EPS;
          body.push([
            first ? b.item : '', first ? fDepth(b.depth) : '', first ? fLen(b.stockLen) : '', first ? String(b.pcs) : '',
            fLen(c.len), String(b.pcs),
            hasRem ? fLen(b.rem) : last ? '—' : '', hasRem ? String(b.pcs) : last ? '—' : ''
          ]);
        });
      sections.push({
        heading: 'Cutting Schedule  ·  ' + it,
        head: [
          [
            { content: 'From · stock', colSpan: 4 },
            { content: 'To · finished pieces', colSpan: 2 },
            { content: 'Return · remaining stock', colSpan: 2 }
          ],
          ['Item', 'Depth (in)', 'Length (ft)', 'Pieces', 'Length (ft)', 'Pieces', 'Length (ft)', 'Pieces']
        ],
        body,
        right: [1, 2, 3, 4, 5, 6, 7]
      });
    }
    void pdf(
      'Cutting Report',
      [`Job ${job.id}  ·  ${job.customer}`, 'Inventory updated ' + niceDate(sched.date), dateA(new Date())],
      sections,
      `cutting-report-${job.id}.pdf`
    );
  };

  return (
    <PageBody fill>
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          label="Search schedule"
          wrapperClassName="flex-[1_1_240px] max-w-[320px]"
          placeholder="Search item, depth or length"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <InlineField label="Item">
          <Select value={item} onChange={(e) => setItem(e.target.value)} options={itemOpts} />
        </InlineField>
        <Spacer />
        <Button onClick={exportTxt}>
          <FileText aria-hidden />
          Text report
        </Button>
        <Button variant="primary" onClick={exportCsPdf}>
          <Download aria-hidden />
          Export PDF
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-[18px] rounded-lg border bg-card px-3.5 py-2">
        <Chip label="Ship pieces" value={int(sumPieces(allShip))} />
        <Chip label="Pick pieces" value={int(sumPieces(allPick))} />
        <Chip label="Stock lineal ft" value={num1(allB.reduce((a, b) => a + b.pcs * b.stockLen, 0))} />
        <Chip
          label="Finished lineal ft"
          value={num1(allB.reduce((a, b) => a + b.pcs * b.cuts.reduce((t, x) => t + x.len, 0), 0))}
        />
        <Chip
          label="Returned"
          value={int(allB.filter((b) => b.rem > EPS).reduce((a, b) => a + b.pcs, 0))}
          suffix={
            <>
              pcs · <b className="font-mono font-semibold tabular-nums text-foreground">{num1(allB.reduce((a, b) => a + b.pcs * b.rem, 0))}</b> ft
            </>
          }
        />
        <Spacer />
        <Badge tone="pos">
          <Check aria-hidden />
          Inventory updated {niceDate(sched.date)} · {sched.by}
        </Badge>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 max-md:grid-cols-1 max-md:grid-rows-none">
        <SectionCard
          kind="ship"
          title="Ship List"
          meta={
            <>
              <Chip label="Lines" value={ship.length} />
              <Chip label="Pieces" value={int(sumPieces(ship))} />
              <Chip label="Lineal ft" value={num1(linealFeet(ship))} />
            </>
          }
        >
          <LineTable rows={sortRows(ship, shipSort.key, shipSort.dir)} sort={shipSort} />
        </SectionCard>
        <SectionCard
          kind="pick"
          title="Pick List"
          meta={
            <>
              <Chip label="Lines" value={pick.length} />
              <Chip label="Pieces" value={int(sumPieces(pick))} />
              <Chip label="Lineal ft" value={num1(linealFeet(pick))} />
            </>
          }
        >
          <LineTable rows={sortRows(pick, pickSort.key, pickSort.dir)} sort={pickSort} />
        </SectionCard>
        <SectionCard kind="cut" title="Cutting Schedule" wide meta={<Chip label="Stock lines" value={batches.length} />}>
          <Table variant="section" className="[&_td]:border-b-0">
            <thead>
              <tr>
                <GroupTh g="from" span={4}>From · stock</GroupTh>
                <GapCell head />
                <GroupTh g="to" span={2}>To · finished pieces</GroupTh>
                <GapCell head />
                <GroupTh g="ret" span={2}>Return · remaining stock</GroupTh>
              </tr>
              <tr className="[&>th]:top-7">
                <SortTh sort={schedSort} k="item" className={grp.from}>Item</SortTh>
                <SortTh sort={schedSort} k="depth" num className={grp.from}>Depth (in)</SortTh>
                <SortTh sort={schedSort} k="length" num className={grp.from}>Length (ft)</SortTh>
                <SortTh sort={schedSort} k="pieces" num className={grp.from}>Pieces</SortTh>
                <GapCell head />
                <Th num className={grp.to}>Length (ft)</Th>
                <Th num className={grp.to}>Pieces</Th>
                <GapCell head />
                <Th num className={grp.ret}>Length (ft)</Th>
                <Th num className={grp.ret}>Pieces</Th>
              </tr>
            </thead>
            <tbody>
              {lines.map((r) => (
                <tr key={r.key} className={r.first ? '[&>td]:border-t' : undefined}>
                  <Td item className={grp.from}>{r.item}</Td>
                  <Td num className={grp.from}>{r.depthF}</Td>
                  <Td num className={grp.from}>{r.lengthF}</Td>
                  <Td num className={grp.from}>{r.pcs}</Td>
                  <GapCell />
                  <Td num className={grp.to}>{r.toLen}</Td>
                  <Td num className={grp.to}>{r.toPcs}</Td>
                  <GapCell />
                  <Td num className={grp.ret}>{r.retLen}</Td>
                  <Td num className={grp.ret}>{r.retPcs}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {batches.length === 0 && <EmptyState small>No schedule lines match these filters.</EmptyState>}
        </SectionCard>
      </div>
    </PageBody>
  );
}

function SectionCard({
  kind,
  title,
  meta,
  wide,
  children
}: {
  kind: Section;
  title: string;
  meta: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Card
      className={cn('flex min-h-0 flex-col overflow-hidden border-t-[3px] max-md:h-[360px]', sectionCard[kind], wide && 'col-span-full')}
    >
      <CardHeader className="bg-transparent">
        <CardTitle>
          <span aria-hidden className={cn('size-2.5 shrink-0 rounded-[3px]', sectionDot[kind])} />
          {title}
        </CardTitle>
        <Spacer />
        {meta}
      </CardHeader>
      <TableWrap className="min-h-0 flex-1">{children}</TableWrap>
    </Card>
  );
}

function LineTable({ rows, sort }: { rows: (LumberLine & { key: string })[]; sort: Sort<SortKey> }) {
  return (
    <Table variant="section">
      <thead>
        <tr>
          <SortTh sort={sort} k="item">Item</SortTh>
          <SortTh sort={sort} k="depth" num>Depth (in)</SortTh>
          <SortTh sort={sort} k="length" num>Length (ft)</SortTh>
          <SortTh sort={sort} k="pieces" num>Pieces</SortTh>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <Td item>{r.item}</Td>
            <Td num>{fDepth(r.depth)}</Td>
            <Td num>{fLen(r.length)}</Td>
            <Td num>{int(r.pieces)}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function GroupTh({ g, span, children }: { g: keyof typeof grp; span: number; children: ReactNode }) {
  return (
    <Th
      colSpan={span}
      className={cn('h-7 text-center text-[11px] font-semibold uppercase tracking-[.04em]', grp[g], grpHead[g])}
    >
      {children}
    </Th>
  );
}

function GapCell({ head }: { head?: boolean }) {
  const cls = 'w-1.5 p-0 bg-card! shadow-none';
  return head ? <Th className={cls} /> : <td className={cls} />;
}
