import { useState, type FormEvent } from 'react';
import { Check, Package, Pencil, Plus, SlidersHorizontal, Trash2, Truck } from 'lucide-react';
import { PageBody, PageIntro } from '@/components/layout/app-shell';
import { Button, IconButton } from '@/components/ui/button';
import { Badge, Card, CardFooter, CardHeader, CardTitle, Chip, EmptyState, ErrorText, Spacer } from '@/components/ui/card';
import { Field, Input, Label, SearchInput, Select } from '@/components/ui/input';
import { InfoTip } from '@/components/ui/overlay';
import { Table, TableWrap, Td, Th, Tr } from '@/components/ui/table';
import { deq, fDepth, fLen, int, linealFeet, money, nextId, num1, r3, sumPieces } from '@/lib/format';
import type { ReceivedRow } from '@/lib/types';
import { useApp } from '@/state/app-store';

const emptyForm = { item: '', depth: '', pieces: '', length: '', cost: '', freight: '' };
type Form = typeof emptyForm;

const rowValue = (r: ReceivedRow) => r.pieces * r.length * r.cost + r.freight;

export function ReceivingPage() {
  const { itemTypes, received, setReceived, setInventory, go, askConfirm, showToast } = useApp();
  const [form, setForm] = useState<Form>(emptyForm);
  const [err, setErr] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [q, setQ] = useState('');

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErr('');
  };
  const itemType = itemTypes.find((t) => t.name === form.item);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const pieces = Number(form.pieces);
    const length = Number(form.length);
    const cost = Number(form.cost);
    const freight = form.freight === '' ? 0 : Number(form.freight);
    let msg = '';
    if (!form.item) msg = 'Choose an Item.';
    else if (!form.depth) msg = 'Choose a Depth.';
    else if (!(pieces > 0) || !Number.isInteger(pieces)) msg = 'Pieces must be a whole number above 0.';
    else if (!(length > 0)) msg = 'Length must be above 0 ft.';
    else if (form.cost === '' || !(cost >= 0)) msg = 'Enter the cost per foot.';
    else if (!(freight >= 0)) msg = 'Freight cost can’t be negative.';
    if (msg) return setErr(msg);
    const row: ReceivedRow = { id: editId ?? nextId(), item: form.item, depth: Number(form.depth), pieces, length: r3(length), cost, freight };
    setReceived((rows) => (editId ? rows.map((r) => (r.id === editId ? row : r)) : [...rows, row]));
    // Keep item, depth and cost for the next line of the same delivery.
    setForm((f) => ({ ...f, pieces: '', length: '', freight: '', cost: editId ? '' : f.cost }));
    setErr('');
    if (editId) showToast('Row updated.');
    setEditId(null);
  };

  const cancelEdit = () => {
    setEditId(null);
    setForm(emptyForm);
    setErr('');
  };

  const startEdit = (r: ReceivedRow) => {
    setEditId(r.id);
    setForm({
      item: r.item,
      depth: String(r.depth),
      pieces: String(r.pieces),
      length: String(r.length),
      cost: String(r.cost),
      freight: r.freight ? String(r.freight) : ''
    });
    setErr('');
  };

  const updateInventory = () => {
    const n = sumPieces(received);
    setInventory((inventory) => {
      const inv = inventory.map((r) => ({ ...r }));
      for (const x of received) {
        let r = inv.find((i) => i.item === x.item && deq(i.depth, x.depth) && deq(i.length, x.length));
        if (!r) {
          r = { id: nextId(), item: x.item, depth: x.depth, length: x.length, pieces: 0, value: 0, ave: 0 };
          inv.push(r);
        }
        r.pieces += x.pieces;
        r.value += rowValue(x);
        r.ave = r.pieces ? r.value / r.pieces : 0;
      }
      return inv;
    });
    setReceived([]);
    setEditId(null);
    setQ('');
    showToast(`Inventory updated: ${n} pieces received.`);
  };

  const ql = q.trim().toLowerCase();
  const rows = received.filter(
    (r) => !ql || r.item.toLowerCase().includes(ql) || fDepth(r.depth).includes(ql) || fLen(r.length).includes(ql)
  );
  const lines = received.length;
  const settingsLink = (
    <Button onClick={() => go('settings')}>
      <SlidersHorizontal aria-hidden />
      Open Settings
    </Button>
  );

  return (
    <PageBody>
      <PageIntro>Add received lumber, review it, then update inventory.</PageIntro>
      <Card>
        <CardHeader>
          <CardTitle>
            <Truck aria-hidden />
            Receive material
            {editId && <Badge tone="warn">Editing a row</Badge>}
          </CardTitle>
        </CardHeader>
        <form
          onSubmit={submit}
          noValidate
          className="grid grid-cols-[repeat(6,minmax(0,1fr))_auto] items-end gap-3 p-4 max-lg:grid-cols-3 max-sm:grid-cols-2"
        >
          <Field>
            <span className="flex items-center gap-1 text-xs font-medium">
              <label htmlFor="rv-item">Item</label>
              <InfoTip label="About Item options">
                Item Types come from Settings. Add, rename or remove them there.
                {settingsLink}
              </InfoTip>
            </span>
            <Select
              id="rv-item"
              value={form.item}
              onChange={(e) => {
                setForm((f) => ({ ...f, item: e.target.value, depth: '' }));
                setErr('');
              }}
              options={[{ value: '', label: 'Select item' }, ...itemTypes.map((t) => ({ value: t.name, label: t.name }))]}
            />
          </Field>
          <Field>
            <span className="flex items-center gap-1 text-xs font-medium">
              <label htmlFor="rv-depth">Depth (in)</label>
              <InfoTip label="About Depth options">
                Depths are set per Item Type in Settings.
                {settingsLink}
              </InfoTip>
            </span>
            <Select
              id="rv-depth"
              value={form.depth}
              onChange={set('depth')}
              disabled={!itemType}
              options={[
                { value: '', label: itemType ? 'Select depth' : 'Select item first' },
                ...(itemType?.depths.map((d) => ({ value: String(d), label: fDepth(d) })) ?? [])
              ]}
            />
          </Field>
          <Field>
            <Label htmlFor="rv-pcs">Pieces</Label>
            <Input id="rv-pcs" type="number" min={1} step={1} inputMode="numeric" placeholder="0" value={form.pieces} onChange={set('pieces')} />
          </Field>
          <Field>
            <Label htmlFor="rv-len">Length (decimal ft)</Label>
            <Input id="rv-len" type="number" min={0} step={0.001} placeholder="0.0" value={form.length} onChange={set('length')} />
          </Field>
          <Field>
            <Label htmlFor="rv-cost">Cost ($/ft)</Label>
            <Input id="rv-cost" type="number" min={0} step={0.01} placeholder="0.00" value={form.cost} onChange={set('cost')} />
          </Field>
          <Field>
            <Label htmlFor="rv-fr">Freight cost ($)</Label>
            <Input id="rv-fr" type="number" min={0} step={0.01} placeholder="0.00" value={form.freight} onChange={set('freight')} />
          </Field>
          <div className="flex gap-2 max-lg:col-span-full">
            <Button type="submit" variant="primary">
              <Plus aria-hidden />
              {editId ? 'Save Changes' : 'Add Item'}
            </Button>
            {editId && <Button onClick={cancelEdit}>Cancel</Button>}
          </div>
        </form>
        {err && <ErrorText className="-mt-1 px-4 pb-3.5">{err}</ErrorText>}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Received Materials<Badge>{rows.length} items</Badge>
          </CardTitle>
          <Spacer />
          <SearchInput
            label="Search received materials"
            wrapperClassName="w-[260px]"
            placeholder="Search item, depth or length"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </CardHeader>
        {lines === 0 && (
          <EmptyState>
            <Package aria-hidden />
            No materials added yet. Fill in the form above and choose Add Item.
          </EmptyState>
        )}
        {lines > 0 && rows.length === 0 && <EmptyState small>Nothing matches that search.</EmptyState>}
        {lines > 0 && (
          <>
            <TableWrap className="max-h-[420px]">
              <Table>
                <thead>
                  <tr>
                    <Th>Item</Th>
                    <Th num>Depth (in)</Th>
                    <Th num>Length (ft)</Th>
                    <Th num>Pieces</Th>
                    <Th num>Cost ($/ft)</Th>
                    <Th num>Freight ($)</Th>
                    <Th num>Value ($)</Th>
                    <Th>
                      <span className="sr-only">Actions</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <Tr key={r.id} tone={editId === r.id ? 'selected' : 'default'}>
                      <Td item>{r.item}</Td>
                      <Td num>{fDepth(r.depth)}</Td>
                      <Td num>{fLen(r.length)}</Td>
                      <Td num>{int(r.pieces)}</Td>
                      <Td num>{money(r.cost)}</Td>
                      <Td num>{money(r.freight)}</Td>
                      <Td num>{money(rowValue(r))}</Td>
                      <Td className="w-[1%] pr-1.5 text-right">
                        <span className="inline-flex gap-0.5">
                          <IconButton size="xs" aria-label={`Edit ${r.item} row`} onClick={() => startEdit(r)}>
                            <Pencil aria-hidden />
                          </IconButton>
                          <IconButton
                            size="xs"
                            aria-label={`Remove ${r.item} row`}
                            onClick={() => {
                              setReceived((rs) => rs.filter((x) => x.id !== r.id));
                              if (editId === r.id) setEditId(null);
                            }}
                          >
                            <Trash2 aria-hidden />
                          </IconButton>
                        </span>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
            <CardFooter>
              <Chip label="Items" value={rows.length} />
              <Chip label="Pieces" value={int(sumPieces(rows))} />
              <Chip label="Lineal ft" value={num1(linealFeet(rows))} />
              <Chip label="Value $" value={money(rows.reduce((a, r) => a + rowValue(r), 0))} />
              <Spacer />
              <Button
                onClick={() =>
                  askConfirm({
                    title: 'Clear received materials?',
                    body: `Remove all ${lines} lines from the Received Materials table. Inventory is not changed.`,
                    okLabel: 'Clear Table',
                    danger: true,
                    onConfirm: () => {
                      setReceived([]);
                      setEditId(null);
                    }
                  })
                }
              >
                Clear Table
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  askConfirm({
                    title: 'Update inventory?',
                    body: `Add ${lines} received line${lines === 1 ? '' : 's'} (${int(sumPieces(received))} pieces) to inventory. The Received Materials table will be cleared.`,
                    okLabel: 'Update Inventory',
                    onConfirm: updateInventory
                  })
                }
              >
                <Check aria-hidden />
                Update Inventory
              </Button>
            </CardFooter>
          </>
        )}
      </Card>
    </PageBody>
  );
}
