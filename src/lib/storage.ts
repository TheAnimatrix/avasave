// Where the library lives on the device.
// Native (Android / iOS): one JSON file in the app's private data folder.
// Web (dev / preview): IndexedDB.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

const FILE = 'avasave-library.json';
const TMP = 'avasave-library.tmp.json';

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('avasave', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const r = db.transaction('kv').objectStore('kv').get(key);
    r.onsuccess = () => resolve((r.result as string) ?? null);
    r.onerror = () => reject(r.error);
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function readRaw(): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return idbGet('library');
  for (const path of [FILE, TMP]) {
    try {
      const r = await Filesystem.readFile({ path, directory: Directory.Data, encoding: Encoding.UTF8 });
      return typeof r.data === 'string' ? r.data : await (r.data as Blob).text();
    } catch {
      /* try the next one */
    }
  }
  return null;
}

export async function writeRaw(json: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return idbSet('library', json);
  // write to a temp file first, then swap, so a crash mid-write never loses the library
  await Filesystem.writeFile({ path: TMP, directory: Directory.Data, data: json, encoding: Encoding.UTF8 });
  try {
    await Filesystem.deleteFile({ path: FILE, directory: Directory.Data });
  } catch {
    /* first save */
  }
  await Filesystem.rename({ from: TMP, to: FILE, directory: Directory.Data, toDirectory: Directory.Data });
}
