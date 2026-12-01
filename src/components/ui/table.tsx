import { useState, type HTMLAttributes, type ReactNode, type TdHTMLAttributes, type ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import type { SortDir } from '@/lib/types';
import { focusRing } from './button';

/** Scroll container for a table; sticky headers stick to its top. */
export function TableWrap({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('max-w-full overflow-auto', className)} {...props} />;
}

const tableVariants = {
  /** Striped compact grid on a card. */
  default:
    '[&_tbody_tr:nth-child(even)>td]:bg-row-stripe [&_tbody_tr:hover>td]:bg-accent [&_th]:bg-muted',
  /** Unstriped grid on a tinted section card (Ship / Pick / Cutting Schedule). */
  section: '[&_tbody_tr:hover>td]:bg-[oklch(0.5_0_0/0.06)] [&_th]:bg-card'
} as const;

export function Table({
  variant = 'default',
  className,
  ...props
}: HTMLAttributes<HTMLTableElement> & { variant?: keyof typeof tableVariants }) {
  return (
    <table
      className={cn(
        'w-full border-separate border-spacing-0 text-xs leading-4 [&_tbody_tr:last-child>td]:border-b-0',
        tableVariants[variant],
        className
      )}
      {...props}
    />
  );
}

export interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  num?: boolean;
}

export function Th({ num, className, ...props }: ThProps) {
  return (
    <th
      className={cn(
        'sticky top-0 z-10 h-8 whitespace-nowrap border-b px-2.5 text-left text-xs font-medium text-foreground',
        num && 'text-right',
        className
      )}
      {...props}
    />
  );
}

const rowTones = {
  default: '',
  /** Zero stock: muted text. */
  zero: '[&>td]:text-muted-foreground',
  /** Selected or being edited. */
  selected: '[&>td]:bg-selection!',
  /** Completed, locked line. */
  done: '[&>td]:bg-pos-tint! [&>td]:text-foreground cursor-default'
} as const;

export interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  tone?: keyof typeof rowTones;
}

export function Tr({ tone = 'default', className, ...props }: TrProps) {
  return <tr className={cn(props.onClick && 'cursor-pointer', rowTones[tone], className)} {...props} />;
}

export interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  num?: boolean;
  /** Item column: semibold. */
  item?: boolean;
}

export function Td({ num, item, className, ...props }: TdProps) {
  return (
    <td
      className={cn(
        'h-[30px] whitespace-nowrap border-b px-2.5',
        num && 'text-right font-mono tabular-nums',
        item && 'font-semibold',
        className
      )}
      {...props}
    />
  );
}

/** Header for the narrow row-checkbox column. */
export function CheckTh({ label }: { label: string }) {
  return (
    <Th className="w-[34px] py-0 pl-3 pr-0">
      <span className="sr-only">{label}</span>
    </Th>
  );
}

/** Row checkbox cell. Clicks don't bubble, so a clickable row doesn't toggle twice. */
export function CheckTd({
  label,
  checked,
  disabled,
  onChange
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <td className="h-[30px] w-[34px] border-b py-0 pl-3 pr-0">
      <input
        type="checkbox"
        aria-label={label}
        className="m-0 size-[15px] cursor-pointer align-middle disabled:cursor-not-allowed"
        checked={checked}
        disabled={disabled}
        onClick={(e) => e.stopPropagation()}
        onChange={onChange}
      />
    </td>
  );
}

export interface Sort<K extends string> {
  key: K;
  dir: SortDir;
  toggle: (k: K) => void;
  arrow: (k: K) => string;
}

/** Click a column once for ascending, again for descending. */
export function useSort<K extends string>(initialKey: K, initialDir: SortDir = 1): Sort<K> {
  const [state, setState] = useState<{ key: K; dir: SortDir }>({ key: initialKey, dir: initialDir });
  return {
    ...state,
    toggle: (k) => setState((s) => ({ key: k, dir: s.key === k ? (-s.dir as SortDir) : 1 })),
    arrow: (k) => (state.key === k ? (state.dir > 0 ? '↑' : '↓') : '↕')
  };
}

/** Header cell whose label sorts the column. */
export function SortTh<K extends string>({
  sort,
  k,
  num,
  className,
  children
}: {
  sort: Sort<K>;
  k: K;
  num?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const active = sort.key === k;
  return (
    <Th num={num} className={className} aria-sort={active ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
      <button
        type="button"
        onClick={() => sort.toggle(k)}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1 rounded-sm border-0 bg-transparent px-0.5 py-1 font-medium text-inherit hover:text-primary',
          focusRing
        )}
      >
        {children}
        <span aria-hidden className="w-2.5 text-[11px] text-muted-foreground">
          {sort.arrow(k)}
        </span>
      </button>
    </Th>
  );
}
