# EBD Inventory

Lumber inventory, receiving, job materials and cutting for Engineered Building Design, L.C.
A front-end prototype: data is seeded in memory and resets on reload (theme and "Remember me" persist in `localStorage`).

Prototype sign-in: `admin` / `admin123` or `yard` / `yard123`.

## Run

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

## Stack

React 19 + TypeScript, Vite, Tailwind CSS v4, lucide-react icons, jsPDF + jspdf-autotable (loaded on first PDF export).

## Layout

| Path | What |
| --- | --- |
| `src/styles.css` | Design tokens (Engineered Building Design system) as CSS variables, light + `.dark`, mapped to Tailwind via `@theme` |
| `src/components/ui/` | Primitives: `Button`, `IconButton`, `Input`, `Select`, `SearchInput`, `Card`, `Badge`, `Chip`, compact `Table` with sortable headers, `Modal`, `Menu`, `Segmented`, `InfoTip`, `Toast` |
| `src/components/layout/` | App shell (collapsible sidebar, top bar, account menu), shared job bar, global dialogs |
| `src/pages/` | Login, Inventory, Inventory Receiving, Job Material List, Manual Cutting, Cutting Schedule, Settings, User Profile |
| `src/lib/cutting.ts` | Cut planning, allocation, offcut tracking and committing a schedule to inventory |
| `src/lib/reports.ts`, `src/lib/pdf.ts` | Legacy fixed-width text reports, CSV / Excel / PDF exports |
| `src/state/app-store.tsx` | App state (inventory, item types, jobs, drafts, schedules) and toast / confirm / preview services |
