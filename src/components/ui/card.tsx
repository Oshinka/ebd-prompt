import type { HTMLAttributes, ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn('min-w-0 rounded-lg border bg-card shadow-card', className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-wrap items-center gap-2.5 border-b px-3.5 py-2.5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn('m-0 flex items-center gap-2 text-sm font-semibold [&_svg]:size-4 [&_svg]:shrink-0', className)}
      {...props}
    />
  );
}

/** Secondary text beside a card title, e.g. the depth or job id. */
export function CardSub({ mono, className, ...props }: HTMLAttributes<HTMLSpanElement> & { mono?: boolean }) {
  return (
    <span
      className={cn('text-[13px] font-medium text-muted-foreground', mono && 'font-mono tabular-nums', className)}
      {...props}
    />
  );
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-wrap items-center gap-4 rounded-b-lg border-t bg-muted px-3.5 py-2', className)}
      {...props}
    />
  );
}

export function Spacer({ className }: { className?: string }) {
  return <span className={cn('flex-1', className)} />;
}

/** Bordered status/summary pill. */
export function Badge({
  tone = 'default',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'default' | 'pos' | 'warn' }) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-sm border px-2 text-xs font-medium [&_svg]:size-3.5',
        tone === 'default' && 'border-border bg-muted text-muted-foreground',
        tone === 'pos' && 'border-transparent bg-pos-tint text-pos-strong',
        tone === 'warn' && 'border-transparent bg-warn-tint text-warn',
        className
      )}
      {...props}
    />
  );
}

/** Label + tabular figure, used in card footers and summary bars. */
export function Chip({ label, value, suffix }: { label: ReactNode; value: ReactNode; suffix?: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-xs text-muted-foreground">
      {label}
      <b className="font-mono font-semibold tabular-nums text-foreground">{value}</b>
      {suffix}
    </span>
  );
}

export function EmptyState({ small, className, children }: { small?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-2.5 text-center text-[13px] text-muted-foreground [&>svg]:size-4',
        small ? 'px-3 py-5' : 'px-4 py-10',
        className
      )}
    >
      {children}
    </div>
  );
}

export function ErrorText({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="alert" className={cn('flex items-center gap-1.5 text-[13px] text-neg', className)}>
      <TriangleAlert aria-hidden className="size-4 shrink-0" />
      {children}
    </div>
  );
}
