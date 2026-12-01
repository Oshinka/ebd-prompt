import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { focusRing } from './button';

export const controlBase =
  'h-8 min-w-0 rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-55';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlBase, focusRing, className)} {...props} />;
}

export interface Option {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: Option[];
}

/** Native select styled as a control; keeps platform keyboard and mobile behaviour. */
export function Select({ options, className, ...props }: SelectProps) {
  return (
    <select className={cn(controlBase, 'pr-1.5', focusRing, className)} {...props}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('flex items-center gap-1 text-xs font-medium text-foreground', className)} {...props} />;
}

/** Label stacked over a control. */
export function Field({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex min-w-0 flex-col gap-1', className)}>{children}</div>;
}

/** Label beside a control, for toolbars. */
export function InlineField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-xs font-medium">{label}</span>
      {children}
    </label>
  );
}

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  wrapperClassName?: string;
}

export function SearchInput({ label, wrapperClassName, className, ...props }: SearchInputProps) {
  return (
    <label className={cn('relative flex min-w-0 items-center', wrapperClassName)}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
      <Input type="search" className={cn('w-full pl-[30px]', className)} {...props} />
    </label>
  );
}

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-[13px]', className)}>
      <input type="checkbox" className="m-0 size-4" {...props} />
      {label}
    </label>
  );
}
