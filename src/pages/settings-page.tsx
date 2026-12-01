import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PageBody, PageIntro } from '@/components/layout/app-shell';
import { Button, focusRing, IconButton } from '@/components/ui/button';
import { Badge, Card, CardHeader, CardSub, CardTitle, EmptyState, ErrorText, Spacer } from '@/components/ui/card';
import { Input, SearchInput } from '@/components/ui/input';
import { cmp, deq, fDepth, r3 } from '@/lib/format';
import type { ItemType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { freshSettings, useApp } from '@/state/app-store';

const normalizeName = (v: string) => v.trim().toUpperCase().replace(/\s+/g, '');
const parseDepth = (v: string) => {
  const n = Number(String(v).trim());
  return n > 0 && n < 100 ? r3(n) : null;
};

export function SettingsPage() {
  const { settings: st, setSettings, itemTypes, setItemTypes, inventory, askConfirm, showToast } = useApp();
  const [itemQ, setItemQ] = useState('');
  const [depthQ, setDepthQ] = useState('');
  const [newItem, setNewItem] = useState('');
  const [newDepth, setNewDepth] = useState('');
  const [editItem, setEditItem] = useState<string | null>(null);
  const [editItemVal, setEditItemVal] = useState('');
  const [editDepth, setEditDepth] = useState<number | null>(null);
  const [editDepthVal, setEditDepthVal] = useState('');
  const [err, setErr] = useState('');

  const sel = st.items.find((i) => i.name === st.sel);

  /** Every edit marks the working copy dirty; nothing reaches the app until Save. */
  const commitItems = (items: ItemType[], selName = st.sel) => {
    setSettings({ items: items.sort((a, b) => cmp(a.name, b.name)), sel: selName, dirty: true });
    setErr('');
  };

  const addItem = (e: FormEvent) => {
    e.preventDefault();
    const name = normalizeName(newItem);
    if (!name) return setErr('Type an Item Type name first.');
    if (st.items.some((i) => i.name === name)) return setErr(name + ' already exists.');
    commitItems([...st.items, { name, depths: [] }], name);
    setNewItem('');
  };

  const saveItem = () => {
    const name = normalizeName(editItemVal);
    if (!name) return setErr('Item Type name can’t be empty.');
    if (name !== editItem && st.items.some((i) => i.name === name)) return setErr(name + ' already exists.');
    commitItems(
      st.items.map((i) => (i.name === editItem ? { ...i, name } : i)),
      st.sel === editItem ? name : st.sel
    );
    setEditItem(null);
  };

  const deleteItem = (it: ItemType) => {
    const inUse = inventory.filter((r) => r.item === it.name && r.pieces > 0).length;
    askConfirm({
      title: `Delete ${it.name}?`,
      body:
        `Remove the Item Type and its ${it.depths.length} depths from Settings.` +
        (inUse ? ` ${inUse} inventory lines still use it; they stay in inventory but ${it.name} will no longer appear in dropdowns.` : '') +
        ' Nothing changes until you save.',
      okLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        const items = st.items.filter((i) => i.name !== it.name);
        commitItems(items, st.sel === it.name ? (items[0]?.name ?? '') : st.sel);
      }
    });
  };

  const withDepths = (fn: (ds: number[]) => number[]) =>
    commitItems(st.items.map((i) => (i.name === st.sel ? { ...i, depths: fn(i.depths).sort((a, b) => a - b) } : i)));

  const addDepth = (e: FormEvent) => {
    e.preventDefault();
    if (!sel) return setErr('Select an Item Type first.');
    const d = parseDepth(newDepth);
    if (d == null) return setErr('Depth must be a number of inches above 0.');
    if (sel.depths.some((x) => deq(x, d))) return setErr(`${fDepth(d)} in already exists for ${sel.name}.`);
    withDepths((ds) => [...ds, d]);
    setNewDepth('');
  };

  const saveDepth = () => {
    const d = parseDepth(editDepthVal);
    if (d == null || !sel || editDepth == null) return setErr('Depth must be a number of inches above 0.');
    if (!deq(d, editDepth) && sel.depths.some((x) => deq(x, d))) return setErr(`${fDepth(d)} in already exists for ${sel.name}.`);
    withDepths((ds) => ds.map((x) => (deq(x, editDepth) ? d : x)));
    setEditDepth(null);
  };

  const save = () => {
    setItemTypes(st.items.map((i) => ({ name: i.name, depths: i.depths.slice() })));
    setSettings((s) => ({ ...s, dirty: false }));
    setEditItem(null);
    setEditDepth(null);
    setErr('');
    showToast('Settings saved. Dropdowns now use the new lists.');
  };

  const iq = itemQ.trim().toUpperCase();
  const items = st.items.filter((i) => !iq || i.name.includes(iq));
  const dq = depthQ.trim();
  const depths = sel ? sel.depths.filter((d) => !dq || fDepth(d).includes(dq) || String(d).includes(dq)) : [];

  const editKeys = (onSave: () => void, onCancel: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSave();
    }
    if (e.key === 'Escape') onCancel();
  };

  return (
    <PageBody>
      <PageIntro>Item Types and their Depths feed the Item and Depth dropdowns across the app.</PageIntro>
      {err && <ErrorText>{err}</ErrorText>}
      <div className="grid grid-cols-2 items-start gap-4 max-md:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>
              Item Types<Badge>{st.items.length}</Badge>
            </CardTitle>
            <Spacer />
            <SearchInput label="Search Item Types" wrapperClassName="w-[200px]" placeholder="Search" value={itemQ} onChange={(e) => setItemQ(e.target.value)} />
          </CardHeader>
          <AddRow onSubmit={addItem}>
            <label className="sr-only" htmlFor="st-new-item">New Item Type</label>
            <Input
              id="st-new-item"
              className="flex-1 uppercase"
              placeholder="New Item Type, e.g. LVL1.75"
              value={newItem}
              onChange={(e) => {
                setNewItem(e.target.value.toUpperCase());
                setErr('');
              }}
            />
          </AddRow>
          <List>
            {items.map((i) => {
              const editing = editItem === i.name;
              const on = st.sel === i.name;
              return (
                <ListRow key={i.name} selected={on}>
                  {editing ? (
                    <EditControls
                      label="Item Type name"
                      value={editItemVal}
                      onChange={(v) => setEditItemVal(v.toUpperCase())}
                      onKeyDown={editKeys(saveItem, () => setEditItem(null))}
                      onSave={saveItem}
                      onCancel={() => {
                        setEditItem(null);
                        setErr('');
                      }}
                      saveLabel="Save name"
                      cancelLabel="Cancel rename"
                      className="uppercase"
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setSettings((s) => ({ ...s, sel: i.name }));
                          setEditDepth(null);
                          setDepthQ('');
                        }}
                        className={cn(
                          'flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-sm border-0 bg-transparent px-2.5 text-left text-[13px] font-semibold text-foreground hover:bg-accent',
                          on && 'text-primary',
                          focusRing
                        )}
                      >
                        {i.name}
                        <small className="text-xs font-normal text-muted-foreground">
                          {i.depths.length} {i.depths.length === 1 ? 'depth' : 'depths'}
                        </small>
                      </button>
                      <IconButton
                        size="xs"
                        aria-label={`Rename ${i.name}`}
                        onClick={() => {
                          setEditItem(i.name);
                          setEditItemVal(i.name);
                          setErr('');
                        }}
                      >
                        <Pencil aria-hidden />
                      </IconButton>
                      <IconButton size="xs" aria-label={`Delete ${i.name}`} onClick={() => deleteItem(i)}>
                        <Trash2 aria-hidden />
                      </IconButton>
                    </>
                  )}
                </ListRow>
              );
            })}
            {items.length === 0 && <EmptyState small>No Item Types match.</EmptyState>}
          </List>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Depths (in)
              {sel && (
                <>
                  <CardSub>
                    for <b className="font-mono">{sel.name}</b>
                  </CardSub>
                  <Badge>{sel.depths.length}</Badge>
                </>
              )}
            </CardTitle>
            <Spacer />
            <SearchInput label="Search depths" wrapperClassName="w-[200px]" placeholder="Search" value={depthQ} onChange={(e) => setDepthQ(e.target.value)} />
          </CardHeader>
          <AddRow onSubmit={addDepth} disabled={!sel}>
            <label className="sr-only" htmlFor="st-new-depth">New depth in inches</label>
            <Input
              id="st-new-depth"
              className="flex-1"
              type="number"
              min={0}
              step={0.001}
              placeholder="New depth, e.g. 11.875"
              value={newDepth}
              disabled={!sel}
              onChange={(e) => {
                setNewDepth(e.target.value);
                setErr('');
              }}
            />
          </AddRow>
          <List>
            {depths.map((d) => {
              const editing = editDepth != null && deq(editDepth, d);
              return (
                <ListRow key={d}>
                  {editing ? (
                    <EditControls
                      label="Depth in inches"
                      type="number"
                      value={editDepthVal}
                      onChange={setEditDepthVal}
                      onKeyDown={editKeys(saveDepth, () => setEditDepth(null))}
                      onSave={saveDepth}
                      onCancel={() => {
                        setEditDepth(null);
                        setErr('');
                      }}
                      saveLabel="Save depth"
                      cancelLabel="Cancel edit"
                    />
                  ) : (
                    <>
                      <span className="flex-1 px-2.5 font-mono text-[13px] tabular-nums">{fDepth(d)}</span>
                      <IconButton
                        size="xs"
                        aria-label={`Edit depth ${fDepth(d)}`}
                        onClick={() => {
                          setEditDepth(d);
                          setEditDepthVal(String(d));
                          setErr('');
                        }}
                      >
                        <Pencil aria-hidden />
                      </IconButton>
                      <IconButton size="xs" aria-label={`Delete depth ${fDepth(d)}`} onClick={() => withDepths((ds) => ds.filter((x) => !deq(x, d)))}>
                        <Trash2 aria-hidden />
                      </IconButton>
                    </>
                  )}
                </ListRow>
              );
            })}
            {depths.length === 0 && <EmptyState small>No depths yet. Add the first one above.</EmptyState>}
          </List>
        </Card>
      </div>

      <div className="sticky -bottom-8 flex flex-wrap items-center gap-2.5 bg-background py-3">
        {st.dirty ? (
          <>
            <span aria-hidden className="size-2 rounded-full bg-warn" />
            <span className="text-[13px]">Unsaved changes</span>
          </>
        ) : (
          <span className="text-[13px] text-muted-foreground">All changes saved</span>
        )}
        <Spacer />
        <Button
          disabled={!st.dirty}
          onClick={() => {
            setSettings(freshSettings(itemTypes));
            setEditItem(null);
            setEditDepth(null);
            setErr('');
          }}
        >
          Discard
        </Button>
        <Button variant="primary" disabled={!st.dirty} onClick={save}>
          <Check aria-hidden />
          Save Changes
        </Button>
      </div>
    </PageBody>
  );
}

function AddRow({ onSubmit, disabled, children }: { onSubmit: (e: FormEvent) => void; disabled?: boolean; children: ReactNode }) {
  return (
    <form className="flex gap-2 border-b px-3.5 py-3" onSubmit={onSubmit} noValidate>
      {children}
      <Button type="submit" variant="primary" disabled={disabled}>
        <Plus aria-hidden />
        Add
      </Button>
    </form>
  );
}

const List = ({ children }: { children: ReactNode }) => <div className="flex max-h-[460px] flex-col overflow-auto">{children}</div>;

function ListRow({ selected, children }: { selected?: boolean; children: ReactNode }) {
  return (
    <div className={cn('flex min-h-10 items-center gap-2 border-b py-0 pl-1 pr-2 last:border-b-0', selected && 'bg-selection')}>
      {children}
    </div>
  );
}

function EditControls(props: {
  label: string;
  value: string;
  type?: string;
  className?: string;
  onChange: (v: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onSave: () => void;
  onCancel: () => void;
  saveLabel: string;
  cancelLabel: string;
}) {
  return (
    <>
      <Input
        autoFocus
        aria-label={props.label}
        type={props.type}
        step={props.type === 'number' ? 0.001 : undefined}
        className={cn('h-[30px] flex-1', props.className)}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        onKeyDown={props.onKeyDown}
      />
      <IconButton size="xs" aria-label={props.saveLabel} onClick={props.onSave}>
        <Check aria-hidden />
      </IconButton>
      <IconButton size="xs" aria-label={props.cancelLabel} onClick={props.onCancel}>
        <X aria-hidden />
      </IconButton>
    </>
  );
}
