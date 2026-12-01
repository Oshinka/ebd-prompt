import { useState } from 'react';
import { ArrowRight, Scissors } from 'lucide-react';
import { PageBody } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardHeader, CardSub, CardTitle, Chip, EmptyState, Spacer } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/input';
import { SortTh, Table, TableWrap, Td, Th, useSort } from '@/components/ui/table';
import { fDepth, fLen, int, matchQuery, money, num1, sortRows } from '@/lib/format';
import { useApp } from '@/state/app-store';

type SortKey = 'item' | 'depth' | 'length' | 'count' | 'price';

export function JobMaterialsPage() {
  const { job, go } = useApp();
  const [q, setQ] = useState('');
  const sort = useSort<SortKey>('item');

  const rows = sortRows(
    job.materials.map((m) => ({ ...m, pieces: m.count, value: m.count * m.length * m.price })).filter((r) => matchQuery(q, r)),
    sort.key,
    sort.dir
  );

  return (
    <PageBody>
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          label="Search materials"
          wrapperClassName="flex-[1_1_260px] max-w-[360px]"
          placeholder="Search item, depth or length"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Spacer />
        <Button variant="primary" onClick={() => go('cutting')}>
          <Scissors aria-hidden />
          Manual Cutting
          <ArrowRight aria-hidden />
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            Material list<CardSub mono>{job.id}</CardSub>
          </CardTitle>
        </CardHeader>
        {rows.length === 0 ? (
          <EmptyState small>No materials match that search.</EmptyState>
        ) : (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <SortTh sort={sort} k="item">Item</SortTh>
                  <SortTh sort={sort} k="depth" num>Depth (in)</SortTh>
                  <SortTh sort={sort} k="length" num>Length (ft)</SortTh>
                  <SortTh sort={sort} k="count" num>Count</SortTh>
                  <SortTh sort={sort} k="price" num>Price / ft ($)</SortTh>
                  <Th num>Value ($)</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <Td item>{r.item}</Td>
                    <Td num>{fDepth(r.depth)}</Td>
                    <Td num>{fLen(r.length)}</Td>
                    <Td num>{int(r.count)}</Td>
                    <Td num>{money(r.price)}</Td>
                    <Td num>{money(r.value)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}
        <CardFooter>
          <Chip label="Lines" value={rows.length} />
          <Chip label="Pieces" value={int(rows.reduce((a, r) => a + r.count, 0))} />
          <Chip label="Lineal ft" value={num1(rows.reduce((a, r) => a + r.count * r.length, 0))} />
          <Spacer />
          <Chip label="Job value $" value={money(rows.reduce((a, r) => a + r.value, 0))} />
        </CardFooter>
      </Card>
    </PageBody>
  );
}
