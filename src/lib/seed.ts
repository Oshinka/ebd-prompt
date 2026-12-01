import type { ItemType, InventoryRow, Job, Schedule, User } from './types';

export const REPORT_COMPANY = 'LP ENGINEERED WOOD PRODUCTS';

export const USERS: (User & { password: string })[] = [
  { username: 'admin', password: 'admin123', name: 'Admin User', email: 'admin@example.com', role: 'Administrator' },
  { username: 'yard', password: 'yard123', name: 'Yard User', email: 'yard@example.com', role: 'Shop Floor' }
];

export const ITEM_SEED: ItemType[] = [
  { name: 'LSL1.5', depths: [9.25, 11.875] },
  { name: 'LVL1.5', depths: [7.25, 9.25, 9.5, 11.25, 11.875, 14] },
  { name: 'LVL1.75', depths: [7.25, 9.25, 9.5, 11.25, 11.875, 14, 16] },
  { name: 'PRI40', depths: [7.25, 9.25, 9.5, 11.875, 14] },
  { name: 'PRI60', depths: [7.25, 11.875, 14, 16] },
  { name: 'RIMBOARD', depths: [9.25, 9.5, 11.875, 14] },
  { name: 'TJI210', depths: [9.5, 11.875] },
  { name: 'TJI360', depths: [11.875, 14] }
];

// item, depth, length, pieces, ave cost, value
const INV: [string, number, number, number, number, number][] = [
  ['LVL1.5', 7.25, 4, 12, 2.85, 34.2], ['LVL1.5', 7.25, 6, 39, 2.85, 111.15], ['LVL1.5', 7.25, 10, 18, 41.78, 752.0],
  ['LVL1.5', 7.25, 16, 2, 2.85, 5.7], ['LVL1.5', 7.25, 20, 25, 20.4, 510.0], ['LVL1.5', 7.25, 48, 148, 70.61, 10450.0],
  ['LVL1.5', 9.25, 12, 2, 3.6, 7.2], ['LVL1.5', 9.25, 14, 1, 3.6, 3.6], ['LVL1.5', 9.25, 16, 15, 3.6, 54.0],
  ['LVL1.5', 9.25, 18, 78, 3.6, 280.8], ['LVL1.5', 9.25, 20, 115, 3.6, 414.0], ['LVL1.5', 9.25, 22, 22, 3.6, 79.2],
  ['LVL1.5', 9.25, 24, 97, 3.6, 349.2], ['LVL1.5', 9.25, 26, 0, 3.6, 0], ['LVL1.5', 9.25, 28, 1, 3.6, 3.6],
  ['LVL1.5', 11.875, 6, 3, 4.55, 13.65], ['LVL1.5', 11.875, 8, 2, 4.55, 9.1], ['LVL1.5', 11.875, 20, 10, 22.02, 220.2],
  ['LVL1.5', 11.875, 30, 25, 33.01, 825.2], ['LVL1.5', 11.875, 36, 4, 4.55, 18.2], ['LVL1.5', 11.875, 48, 20, 52.81, 1056.2],
  ['LVL1.5', 14, 12, 2, 5.4, 10.8], ['LVL1.5', 14, 18, 2, 5.4, 10.8],
  ['LVL1.75', 7.25, 3, 9, 3.1, 27.9], ['LVL1.75', 7.25, 4, 9, 3.1, 27.9], ['LVL1.75', 7.25, 5, 2, 3.1, 6.2],
  ['LVL1.75', 7.25, 7, 2, 3.1, 6.2], ['LVL1.75', 7.25, 8, 3, 3.1, 9.3], ['LVL1.75', 7.25, 12, 1, 3.1, 3.1],
  ['LVL1.75', 7.25, 14, 1, 3.1, 3.1], ['LVL1.75', 7.25, 16, 8, 3.1, 24.8], ['LVL1.75', 7.25, 22, 1, 3.1, 3.1],
  ['LVL1.75', 7.25, 30, 25, 24.01, 600.2], ['LVL1.75', 7.25, 34, 1, 3.1, 3.1], ['LVL1.75', 7.25, 44, 4, 0, 0],
  ['LVL1.75', 7.25, 48, 58, 33.11, 1920.2], ['LVL1.75', 7.25, 52, 20, 3.1, 62.0],
  ['LVL1.75', 9.25, 4, 2, 3.95, 7.9], ['LVL1.75', 9.25, 12, 14, 3.95, 55.3], ['LVL1.75', 9.25, 16, 26, 3.95, 102.7],
  ['LVL1.75', 9.25, 20, 41, 3.95, 161.95],
  ['LVL1.75', 11.875, 4, 2, 0, 0], ['LVL1.75', 11.875, 6, 2, 2.16, 4.33], ['LVL1.75', 11.875, 8, 2, 2.89, 5.77],
  ['LVL1.75', 11.875, 10, 2, 3.61, 7.21], ['LVL1.75', 11.875, 14, 18, 5.05, 90.9], ['LVL1.75', 11.875, 18, 33, 5.05, 166.65],
  ['LVL1.75', 11.875, 24, 2, 5.05, 10.1], ['LVL1.75', 11.875, 30, 19, 21.0, 399.08], ['LVL1.75', 11.875, 48, 50, 38.41, 1920.3],
  ['LVL1.75', 11.875, 52, 20, 160.16, 3203.2],
  ['LSL1.5', 9.25, 12, 20, 3.2, 64.0], ['LSL1.5', 9.25, 16, 44, 3.2, 140.8], ['LSL1.5', 9.25, 20, 6, 3.2, 19.2],
  ['TJI210', 9.5, 16, 60, 2.1, 126.0], ['TJI210', 9.5, 18, 0, 2.1, 0], ['TJI210', 9.5, 20, 80, 2.1, 168.0], ['TJI210', 9.5, 24, 36, 2.1, 75.6],
  ['TJI360', 11.875, 18, 42, 2.75, 115.5], ['TJI360', 11.875, 22, 30, 2.75, 82.5], ['TJI360', 11.875, 32, 12, 2.75, 33.0],
  ['PRI40', 11.875, 10, 10, 15.0, 150.01], ['PRI40', 11.875, 16, 15, 24.0, 360.03], ['PRI40', 11.875, 20, 30, 30.01, 900.25],
  ['PRI40', 11.875, 24, 0, 28.8, 0], ['PRI40', 11.875, 30, 5, 48.02, 240.1], ['PRI40', 11.875, 48, 25, 72.01, 1800.13],
  ['PRI40', 11.875, 56, 10, 84.03, 840.25],
  ['RIMBOARD', 11.875, 11.5, 2, 13.81, 27.61], ['RIMBOARD', 11.875, 12, 5, 5.76, 28.81], ['RIMBOARD', 11.875, 24, 23, 24.01, 552.27],
  ['RIMBOARD', 11.875, 36, 3, 0, 0], ['RIMBOARD', 11.875, 48, 22, 57.63, 1267.86], ['RIMBOARD', 11.875, 58, 50, 69.62, 3480.75],
  ['PRI60', 14, 40, 35, 48.01, 1680.2], ['PRI60', 14, 48, 30, 57.61, 1728.2], ['PRI60', 14, 56, 40, 67.21, 2688.2],
  ['PRI60', 7.25, 10, 16, 20.38, 326.0],
  ['PRI40', 7.25, 48, 2, 192.0, 384.0],
  ['RIMBOARD', 9.25, 48, 64, 240.0, 15360.0]
];

export const INVENTORY_SEED: InventoryRow[] = INV.map(([item, depth, length, pieces, ave, value], i) => ({
  id: i + 1, item, depth, length, pieces, ave, value
}));

// [item, depth, length, count, price/ft]
type M = [string, number, number, number, number];
const job = (id: string, customer: string, m: M[]): Job => ({
  id,
  customer,
  materials: m.map(([item, depth, length, count, price], i) => ({ key: 'c' + i, item, depth, length, count, price }))
});

export const JOB_SEED: Job[] = [
  job('26-0935-A-1', 'Sample · Cedar Ridge - Main Floor', [
    ['PRI40', 11.875, 18, 12, 1.3], ['PRI40', 11.875, 22, 8, 1.3], ['LVL1.75', 11.875, 16, 3, 3.24], ['RIMBOARD', 11.875, 16, 6, 1.28]]),
  job('26-0936-A-1', 'M & M - Wellman - Basement I-Joist', [
    ['LVL1.75', 11.875, 20, 2, 3.24], ['LVL1.75', 11.875, 22, 2, 3.24], ['LVL1.75', 11.875, 24, 2, 3.24],
    ['PRI40', 11.875, 30, 10, 1.3], ['PRI40', 11.875, 32, 15, 1.3], ['PRI40', 11.875, 38, 10, 1.3],
    ['RIMBOARD', 11.875, 12, 2, 1.28], ['RIMBOARD', 11.875, 12.5, 2, 1.28]]),
  job('26-0937-A-1', 'Sample · Maple Grove - Basement', [
    ['TJI210', 9.5, 14, 20, 1.05], ['TJI210', 9.5, 18, 12, 1.05], ['LVL1.5', 9.25, 12, 4, 2.4], ['RIMBOARD', 9.25, 16, 6, 1.1]]),
  job('26-0937-A-2', 'Sample · Maple Grove - Basement', [['LVL1.5', 9.25, 20, 6, 2.4], ['TJI210', 9.5, 22, 10, 1.05]]),
  job('26-0938-A-1', 'Sample · Riverbend - Garage', [
    ['LVL1.75', 7.25, 14, 4, 2.15], ['LVL1.75', 7.25, 10, 6, 2.15], ['PRI60', 14, 36, 8, 1.65]]),
  job('26-0938-A-2', 'Sample · Riverbend - Garage', [['PRI60', 14, 44, 6, 1.65], ['LVL1.75', 9.25, 18, 4, 2.7]]),
  job('26-0939-A-1', 'Sample · Oak Hollow - Basement', [
    ['TJI360', 11.875, 20, 16, 1.38], ['RIMBOARD', 11.875, 20, 4, 1.28], ['LVL1.5', 11.875, 18, 2, 3.05]]),
  job('26-0939-A-2', 'Sample · Oak Hollow - Basement', [['TJI360', 11.875, 28, 8, 1.38], ['LSL1.5', 9.25, 14, 6, 2.2]]),
  job('26-0940-A-1', 'Sample · Birchwood - Main Floor', [
    ['PRI40', 11.875, 26, 14, 1.3], ['LVL1.75', 11.875, 28, 2, 3.24], ['RIMBOARD', 11.875, 14, 8, 1.28]]),
  job('26-0941-A-1', 'Sample · Stonebridge - Roof', [
    ['LVL1.5', 7.25, 16, 10, 1.95], ['LVL1.5', 7.25, 8, 6, 1.95], ['LVL1.75', 7.25, 20, 4, 2.15]])
];

/** Committed cutting schedule for 26-0936-A-1 (already applied to the seeded inventory). */
export const SCHEDULE_SEED: Record<string, Schedule> = {
  '26-0936-A-1': {
    date: '2026-11-30T20:12:09',
    by: 'Admin User',
    batches: [
      { id: 1, item: 'LVL1.75', depth: 11.875, stockLen: 24, pcs: 2, cuts: [{ len: 24, key: 'c2' }], rem: 0 },
      { id: 2, item: 'LVL1.75', depth: 11.875, stockLen: 52, pcs: 2, cuts: [{ len: 22, key: 'c1' }, { len: 20, key: 'c0' }], rem: 10 },
      { id: 3, item: 'PRI40', depth: 11.875, stockLen: 30, pcs: 10, cuts: [{ len: 30, key: 'c3' }], rem: 0 },
      { id: 4, item: 'PRI40', depth: 11.875, stockLen: 48, pcs: 10, cuts: [{ len: 38, key: 'c5' }], rem: 10 },
      { id: 5, item: 'PRI40', depth: 11.875, stockLen: 48, pcs: 15, cuts: [{ len: 32, key: 'c4' }], rem: 16 },
      { id: 6, item: 'RIMBOARD', depth: 11.875, stockLen: 24, pcs: 2, cuts: [{ len: 12.5, key: 'c7' }], rem: 11.5 },
      { id: 7, item: 'RIMBOARD', depth: 11.875, stockLen: 12, pcs: 2, cuts: [{ len: 12, key: 'c6' }], rem: 0 }
    ]
  }
};
