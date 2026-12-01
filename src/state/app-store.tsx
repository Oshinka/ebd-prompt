import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ITEM_SEED, INVENTORY_SEED, JOB_SEED, SCHEDULE_SEED, USERS } from '@/lib/seed';
import type { Draft, InventoryRow, ItemType, Job, Page, ReceivedRow, Schedule, Theme, User } from '@/lib/types';
import { storage } from '@/lib/utils';

export interface ConfirmOptions {
  title: string;
  body: string;
  okLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

export interface TextPreview {
  title: string;
  name: string;
  text: string;
}

/** Working copy of Item Types edited on the Settings page; kept across navigation while dirty. */
export interface SettingsDraft {
  items: ItemType[];
  sel: string;
  dirty: boolean;
}

interface AppState {
  user: User | null;
  theme: Theme;
  page: Page;
  sideOpen: boolean;
  itemTypes: ItemType[];
  inventory: InventoryRow[];
  jobs: Job[];
  jobIdx: number;
  drafts: Record<string, Draft>;
  schedules: Record<string, Schedule>;
  received: ReceivedRow[];
  settings: SettingsDraft;
  toast: string;
  confirm: ConfirmOptions | null;
  preview: TextPreview | null;
}

type Setter<T> = (v: T | ((prev: T) => T)) => void;

interface AppStore extends AppState {
  job: Job;
  rememberedUser: string;
  login: (username: string, password: string, remember: boolean) => string | null;
  signOut: () => void;
  setTheme: (t: Theme) => void;
  go: (p: Page) => void;
  setSideOpen: Setter<boolean>;
  setJobIdx: (i: number) => void;
  setInventory: Setter<InventoryRow[]>;
  setItemTypes: Setter<ItemType[]>;
  setDrafts: Setter<Record<string, Draft>>;
  setSchedules: Setter<Record<string, Schedule>>;
  setReceived: Setter<ReceivedRow[]>;
  setSettings: Setter<SettingsDraft>;
  updateUser: (p: Partial<User>) => void;
  showToast: (msg: string) => void;
  askConfirm: (o: ConfirmOptions) => void;
  closeConfirm: () => void;
  showPreview: (p: TextPreview | null) => void;
}

const Ctx = createContext<AppStore | null>(null);

const freshSettings = (itemTypes: ItemType[]): SettingsDraft => ({
  items: itemTypes.map((t) => ({ name: t.name, depths: t.depths.slice() })),
  sel: itemTypes[0]?.name ?? '',
  dirty: false
});

const isNarrow = () => typeof window !== 'undefined' && window.innerWidth < 900;

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const session = storage.get('ebd.session');
    const u = session ? USERS.find((x) => x.username === session) : undefined;
    return u ? { username: u.username, name: u.name, email: u.email, role: u.role } : null;
  });
  const [rememberedUser, setRememberedUser] = useState(() => storage.get('ebd.remember') ?? '');
  const [theme, setThemeState] = useState<Theme>(() => (storage.get('ebd.theme') === 'dark' ? 'dark' : 'light'));
  const [page, setPage] = useState<Page>('inventory');
  const [sideOpen, setSideOpen] = useState(() => !isNarrow());
  const [itemTypes, setItemTypes] = useState<ItemType[]>(() => ITEM_SEED.map((t) => ({ ...t, depths: t.depths.slice() })));
  const [inventory, setInventory] = useState<InventoryRow[]>(INVENTORY_SEED);
  const [jobs] = useState<Job[]>(JOB_SEED);
  const [jobIdx, setJobIdxState] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [schedules, setSchedules] = useState<Record<string, Schedule>>(() => structuredClone(SCHEDULE_SEED));
  const [received, setReceived] = useState<ReceivedRow[]>([]);
  const [settings, setSettings] = useState<SettingsDraft>(() => freshSettings(ITEM_SEED));
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null);
  const [preview, setPreview] = useState<TextPreview | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  const store = useMemo<AppStore>(
    () => ({
      user, theme, page, sideOpen, itemTypes, inventory, jobs, jobIdx, drafts, schedules, received, settings,
      toast, confirm, preview, rememberedUser,
      job: jobs[jobIdx],
      login(username, password, remember) {
        if (!username.trim() || !password) return 'Enter your username and password.';
        const u = USERS.find((x) => x.username === username.trim().toLowerCase() && x.password === password);
        if (!u) return 'Username or password is incorrect.';
        storage.set('ebd.remember', remember ? u.username : null);
        storage.set('ebd.session', remember ? u.username : null);
        setRememberedUser(remember ? u.username : '');
        setUser({ username: u.username, name: u.name, email: u.email, role: u.role });
        setPage('inventory');
        return null;
      },
      signOut() {
        storage.set('ebd.session', null);
        setUser(null);
      },
      setTheme(t) {
        storage.set('ebd.theme', t);
        setThemeState(t);
      },
      go(p) {
        if (p === 'settings' && !settings.dirty) setSettings(freshSettings(itemTypes));
        if (isNarrow()) setSideOpen(false);
        setPage(p);
      },
      setSideOpen,
      setJobIdx(i) {
        if (i >= 0 && i < jobs.length) setJobIdxState(i);
      },
      setInventory, setItemTypes, setDrafts, setSchedules, setReceived, setSettings,
      updateUser: (p) => setUser((u) => (u ? { ...u, ...p } : u)),
      showToast,
      askConfirm: setConfirm,
      closeConfirm: () => setConfirm(null),
      showPreview: setPreview
    }),
    [user, theme, page, sideOpen, itemTypes, inventory, jobs, jobIdx, drafts, schedules, received, settings, toast, confirm, preview, rememberedUser, showToast]
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useApp must be used inside <AppProvider>');
  return s;
}

export { freshSettings };
