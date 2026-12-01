export type Page = 'inventory' | 'receiving' | 'jobs' | 'cutting' | 'schedule' | 'settings' | 'profile';
export type Theme = 'light' | 'dark';

export interface User {
  username: string;
  name: string;
  email: string;
  role: string;
}

export interface ItemType {
  name: string;
  depths: number[];
}

export interface InventoryRow {
  id: number;
  item: string;
  depth: number;
  length: number;
  pieces: number;
  /** Average cost per piece ($). */
  ave: number;
  /** Total value ($). */
  value: number;
}

export interface Material {
  key: string;
  item: string;
  depth: number;
  length: number;
  count: number;
  /** Price per foot ($). */
  price: number;
}

export interface Job {
  id: string;
  customer: string;
  materials: Material[];
}

export interface Cut {
  len: number;
  /** Material key this cut fulfils. */
  key: string;
}

/** One stock length cut into one or more finished lengths, `pcs` times. */
export interface Batch {
  id: number;
  item: string;
  depth: number;
  stockLen: number;
  pcs: number;
  cuts: Cut[];
  /** Remaining offcut length per piece (ft). */
  rem: number;
}

export interface Schedule {
  date: string;
  by: string;
  batches: Batch[];
}

export interface Draft {
  batches: Batch[];
  history: Batch[][];
}

export interface ReceivedRow {
  id: number;
  item: string;
  depth: number;
  pieces: number;
  length: number;
  cost: number;
  freight: number;
}

/** Common shape for anything shown in an Item / Depth / Length / Pieces grid. */
export interface LumberLine {
  item: string;
  depth: number;
  length: number;
  pieces: number;
}

export interface StockRow extends LumberLine {
  key: string;
  kind: 'inv' | 'short';
}

export interface CutRow extends LumberLine {
  key: string;
  allocated: number;
  remaining: number;
}

export type SortDir = 1 | -1;
export interface SortState<K extends string = string> {
  key: K;
  dir: SortDir;
}
