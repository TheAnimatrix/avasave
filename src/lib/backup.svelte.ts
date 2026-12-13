// Backup and restore: one readable JSON file with everything in it, pictures included.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { Category, Save, Settings } from './types';
import { lib, persist, replaceAll, sanitizeCategory, sanitizeSave } from './store.svelte';
import { isoDay } from './util';
import { rescheduleAll } from './notify';

export interface BackupFile {
  app: 'avasave';
  format: 1;
  exportedAt: string;
  counts: { saves: number; categories: number; favorites: number; places: number };
  settings: Settings;
  categories: Category[];
  saves: Save[];
}

export function buildBackup(): BackupFile {
  const data = $state.snapshot(lib);
  // keep the picture last in each save, so the file reads nicely from the top
  const saves = data.saves.map((s) => {
    const { cover, ...rest } = s;
    return { ...rest, cover } as Save;
  });
  return {
    app: 'avasave',
    format: 1,
    exportedAt: new Date().toISOString(),
    counts: {
      saves: data.saves.length,
      categories: data.categories.length,
      favorites: data.saves.filter((s) => s.favorite).length,
      places: data.saves.filter((s) => s.place).length,
    },
    settings: data.settings,
    categories: data.categories,
    saves,
  };
}

export function backupFileName(): string {
  return `avasave-backup-${isoDay()}.json`;
}

/** write the backup file and open the share sheet (Drive, WhatsApp, email, Files…) */
export async function shareBackup(): Promise<{ name: string; bytes: number; shared: boolean }> {
  const json = JSON.stringify(buildBackup(), null, 2) + '\n';
  const name = backupFileName();
  const bytes = new Blob([json]).size;
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return { name, bytes, shared: true };
  }
  const res = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try {
    await Share.share({ title: name, files: [res.uri], dialogTitle: 'Save your backup to…' });
    return { name, bytes, shared: true };
  } catch (e: any) {
    // closing the share sheet counts as "cancelled", not an error
    if (/cancel/i.test(String(e?.message || e))) return { name, bytes, shared: false };
    throw e;
  }
}

export function parseBackup(text: string): BackupFile {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a backup. It could not be read as JSON.');
  }
  if (!data || data.app !== 'avasave' || !Array.isArray(data.saves) || !Array.isArray(data.categories)) {
    throw new Error('This file is not an avasave backup.');
  }
  if (Number(data.format) > 1) throw new Error('This backup is from a newer avasave. Update the app first.');
  return data as BackupFile;
}

export interface RestoreResult {
  added: number;
  updated: number;
  categoriesAdded: number;
  total: number;
}

export async function restoreBackup(b: BackupFile, mode: 'merge' | 'replace'): Promise<RestoreResult> {
  if (mode === 'replace') {
    replaceAll({ categories: b.categories, saves: b.saves, settings: b.settings });
    persist(true);
    await rescheduleAll(lib.saves);
    return { added: lib.saves.length, updated: 0, categoriesAdded: lib.categories.length, total: lib.saves.length };
  }

  // merge: same category name counts as the same category; same save id keeps the newer copy
  const idMap = new Map<string, string>();
  let categoriesAdded = 0;
  for (const raw of b.categories) {
    const c = sanitizeCategory(raw);
    const same = lib.categories.find((x) => x.id === c.id) || lib.categories.find((x) => x.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    if (same) idMap.set(c.id, same.id);
    else {
      lib.categories.push(c);
      idMap.set(c.id, c.id);
      categoriesAdded++;
    }
  }
  let added = 0;
  let updated = 0;
  const touched: Save[] = [];
  for (const raw of b.saves) {
    const s = sanitizeSave(raw);
    if (s.categoryId) s.categoryId = idMap.get(s.categoryId) ?? (lib.categories.some((c) => c.id === s.categoryId) ? s.categoryId : null);
    const i = lib.saves.findIndex((x) => x.id === s.id || (!!s.url && x.url === s.url && x.createdAt === s.createdAt));
    if (i === -1) {
      lib.saves.push(s);
      touched.push(s);
      added++;
    } else if (s.updatedAt > lib.saves[i].updatedAt) {
      lib.saves[i] = s;
      touched.push(s);
      updated++;
    }
  }
  lib.saves.sort((a, b) => b.createdAt - a.createdAt);
  persist(true);
  await rescheduleAll(touched);
  return { added, updated, categoriesAdded, total: lib.saves.length };
}
