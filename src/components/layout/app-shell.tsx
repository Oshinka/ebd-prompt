import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useState } from 'react';
import {
  ClipboardList, List, LogOut, Moon, Package, PanelLeft, Scissors, SlidersHorizontal, Sun, Truck, UserRound,
  type LucideIcon
} from 'lucide-react';
import logo from '@/assets/ebd-logo.png';
import logoDark from '@/assets/ebd-logo-dark.png';
import { focusRing, IconButton } from '@/components/ui/button';
import { Menu, MenuItem, MenuSeparator, Segmented } from '@/components/ui/overlay';
import type { Page, Theme } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/app-store';

export const PAGE_TITLES: Record<Page, string> = {
  inventory: 'Inventory',
  receiving: 'Inventory Receiving',
  jobs: 'Job Material List',
  cutting: 'Manual Cutting',
  schedule: 'Cutting Schedule',
  settings: 'Settings',
  profile: 'User Profile'
};

const NAV: { section: string; items: { page: Page; icon: LucideIcon }[] }[] = [
  { section: 'Stock', items: [{ page: 'inventory', icon: Package }, { page: 'receiving', icon: Truck }] },
  {
    section: 'Jobs',
    items: [
      { page: 'jobs', icon: ClipboardList },
      { page: 'cutting', icon: Scissors },
      { page: 'schedule', icon: List }
    ]
  },
  { section: 'System', items: [{ page: 'settings', icon: SlidersHorizontal }] }
];

export const themeOptions: { value: Theme; label: string; icon: ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun aria-hidden /> },
  { value: 'dark', label: 'Dark', icon: <Moon aria-hidden /> }
];

export function useLogo() {
  return useApp().theme === 'dark' ? logoDark : logo;
}

export function initials(name: string) {
  return (name || 'U')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function Avatar({ name, className, ...props }: { name: string; className?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = cn(
    'flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-primary text-[13px] font-bold tracking-[.02em] text-primary-foreground',
    className
  );
  if (!props.onClick) return <div className={cls}>{initials(name)}</div>;
  return (
    <button type="button" className={cn(cls, 'cursor-pointer', focusRing)} {...props}>
      {initials(name)}
    </button>
  );
}

function Sidebar() {
  const { page, go, sideOpen } = useApp();
  const src = useLogo();
  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        'z-40 flex shrink-0 flex-col overflow-hidden border-r bg-card transition-[width] duration-200 ease-out',
        'max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:shadow-pop',
        sideOpen ? 'w-[232px]' : 'w-[60px] max-md:w-0 max-md:border-r-0'
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center border-b', sideOpen ? 'px-4' : 'px-2.5')}>
        <img
          src={src}
          alt="Engineered Building Design, L.C."
          className={cn('block', sideOpen ? 'h-10 w-auto' : 'h-auto w-10 object-cover object-left')}
        />
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-auto px-2.5 py-3">
        {NAV.map((g) => (
          <div key={g.section} className="contents">
            <div
              className={cn(
                'px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[.06em] text-muted-foreground',
                !sideOpen && 'invisible h-2.5 p-0'
              )}
            >
              {g.section}
            </div>
            {g.items.map(({ page: p, icon: Icon }) => {
              const active = page === p;
              return (
                <button
                  key={p}
                  type="button"
                  title={PAGE_TITLES[p]}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => go(p)}
                  className={cn(
                    'flex h-9 w-full cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-md border-0 bg-transparent px-2.5 text-left text-[13px] font-medium text-foreground hover:bg-accent',
                    active && 'bg-accent font-semibold text-primary shadow-[inset_3px_0_0_var(--primary)]',
                    focusRing
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  {sideOpen && <span>{PAGE_TITLES[p]}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div
        className={cn(
          'whitespace-nowrap border-t px-4 py-3 text-[11px] text-muted-foreground',
          !sideOpen && 'invisible'
        )}
      >
        Engineered Building Design, L.C.
      </div>
    </aside>
  );
}

function AccountMenu() {
  const { user, go, theme, setTheme, signOut } = useApp();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return (
    <div className="relative">
      <Avatar
        name={user.name}
        aria-label={`Account menu for ${user.name}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      />
      <Menu open={open} onClose={() => setOpen(false)} className="top-11 w-[260px]">
        <div className="flex items-center gap-2.5 p-2.5">
          <Avatar name={user.name} />
          <div>
            <b className="block text-sm font-semibold">{user.name}</b>
            <small className="block text-xs leading-4 text-muted-foreground">
              @{user.username} · {user.role}
            </small>
          </div>
        </div>
        <MenuSeparator />
        <MenuItem
          onClick={() => {
            setOpen(false);
            go('profile');
          }}
        >
          <UserRound aria-hidden />
          User profile
        </MenuItem>
        <div className="flex flex-col gap-1.5 px-2.5 pb-2 pt-1.5">
          <span className="text-xs font-medium text-muted-foreground">Theme</span>
          <Segmented value={theme} onChange={setTheme} options={themeOptions} />
        </div>
        <MenuSeparator />
        <MenuItem danger onClick={signOut}>
          <LogOut aria-hidden />
          Sign out
        </MenuItem>
      </Menu>
    </div>
  );
}

export function AppShell({ fill, children }: { fill?: boolean; children: ReactNode }) {
  const { page, sideOpen, setSideOpen } = useApp();
  return (
    <div className="relative flex h-screen overflow-hidden">
      <Sidebar />
      {sideOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-35 hidden border-0 bg-scrim max-md:block"
          onClick={() => setSideOpen(false)}
        />
      )}
      <div className="flex h-screen min-w-0 flex-1 flex-col">
        <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-card pl-3 pr-5">
          <IconButton
            aria-label={sideOpen ? 'Collapse navigation' : 'Expand navigation'}
            onClick={() => setSideOpen((o) => !o)}
          >
            <PanelLeft aria-hidden />
          </IconButton>
          <div className="flex min-w-0 flex-col">
            <small className="whitespace-nowrap text-[11px] leading-[14px] text-muted-foreground max-sm:hidden">
              Engineered Building Design
            </small>
            <h1 className="m-0 truncate text-lg font-semibold leading-6">{PAGE_TITLES[page]}</h1>
          </div>
          <span className="flex-1" />
          <AccountMenu />
        </header>
        <main
          className={cn(
            'min-h-0 flex-1 max-md:p-4',
            fill ? 'flex flex-col overflow-hidden px-5 py-4 max-md:block max-md:overflow-auto' : 'overflow-auto px-6 pb-8 pt-5'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

/** Page column inside the content area. `fill` pages stretch to the viewport height. */
export function PageBody({ fill, className, children }: { fill?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col',
        fill ? 'min-h-0 max-w-none flex-1 gap-3' : 'max-w-[1400px] gap-4',
        className
      )}
    >
      {children}
    </div>
  );
}

export function PageIntro({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[13px] text-muted-foreground">{children}</p>;
}
