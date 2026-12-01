import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const variants = {
  default: 'border-input bg-card text-foreground hover:bg-accent',
  primary:
    'border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover disabled:hover:border-primary disabled:hover:bg-primary',
  danger: 'border-neg bg-neg text-white hover:brightness-95',
  ghost: 'border-transparent bg-transparent hover:bg-accent'
} as const;

const sizes = {
  default: 'h-8 px-3 text-[13px]',
  sm: 'h-[26px] px-2.5 text-xs',
  lg: 'h-10 px-3 text-sm'
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export function Button({ variant = 'default', size = 'default', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-medium',
        'disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
        focusRing,
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  size?: 'default' | 'xs';
  bordered?: boolean;
}

/** Square icon-only button. Always needs an aria-label. */
export function IconButton({ size = 'default', bordered, className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent bg-transparent text-foreground hover:bg-accent',
        'disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4',
        focusRing,
        size === 'xs' ? 'size-7' : 'size-8',
        bordered && 'border-input bg-card',
        className
      )}
      {...props}
    />
  );
}
