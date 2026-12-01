import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { focusRing } from './button';

function useEscape(onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose, active]);
}

export function Modal({
  label,
  wide,
  onClose,
  footer,
  children
}: {
  label: string;
  wide?: boolean;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEscape(onClose);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => prev?.focus?.();
  }, []);
  return (
    <>
      <button
        aria-label="Close dialog"
        className="fixed inset-0 z-55 m-0 cursor-default border-0 bg-modal-scrim p-0"
        onClick={onClose}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          'fixed left-1/2 top-1/2 z-56 flex -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border bg-card shadow-pop',
          wide ? 'max-h-[calc(100vh-48px)] w-[min(860px,calc(100vw-32px))]' : 'w-[min(440px,calc(100vw-32px))]'
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2 px-5 py-[18px]">{children}</div>
        <div className="flex justify-end gap-2 rounded-b-xl border-t bg-muted px-5 py-3">{footer}</div>
      </div>
    </>
  );
}

/** Popover menu anchored under its trigger; an invisible backdrop closes it. */
export function Menu({
  open,
  onClose,
  className,
  children
}: {
  open: boolean;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  useEscape(onClose, open);
  if (!open) return null;
  return (
    <>
      <button
        aria-label="Close menu"
        className="fixed inset-0 z-45 m-0 cursor-default border-0 bg-transparent p-0"
        onClick={onClose}
      />
      <div
        role="menu"
        className={cn('absolute right-0 z-50 flex flex-col rounded-lg border bg-card p-1.5 shadow-pop', className)}
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({
  danger,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        'flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-sm border-0 bg-transparent px-2.5 text-left text-[13px] text-foreground hover:bg-accent [&_svg]:size-4',
        danger && 'text-neg',
        focusRing,
        className
      )}
      {...props}
    />
  );
}

export const MenuSeparator = () => <div className="my-1 h-px bg-border" />;

export function Toast({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-60 flex max-w-[420px] items-center gap-2 rounded-lg bg-foreground px-3.5 py-2.5 text-[13px] text-background shadow-pop"
    >
      <Check aria-hidden className="size-4 shrink-0" />
      {text}
    </div>
  );
}

/** Two-or-more option toggle, e.g. Light / Dark. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn('flex gap-0.5 rounded-md border bg-muted p-0.5', className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm border-0 bg-transparent text-xs font-medium text-muted-foreground [&_svg]:size-4',
              on && 'bg-card text-foreground shadow-card outline outline-1 outline-border',
              focusRing
            )}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Info icon that reveals a small popover on hover or focus. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={label}
        className="inline-flex size-5 cursor-help items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted-foreground outline-none hover:bg-accent hover:text-primary focus-visible:bg-accent focus-visible:text-primary"
      >
        <Info aria-hidden className="size-4" />
      </button>
      <span
        role="tooltip"
        className="absolute -left-2 top-[22px] z-50 hidden w-60 flex-col gap-2.5 rounded-lg border bg-card p-3 text-xs font-normal leading-[17px] text-foreground shadow-pop before:absolute before:inset-x-0 before:-top-2.5 before:h-2.5 group-focus-within:flex group-hover:flex"
      >
        {children}
      </span>
    </span>
  );
}
