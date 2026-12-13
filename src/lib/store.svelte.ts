// The whole library lives here, in memory, and is written to the device on every change.
import type { Category, Library, Save, Settings } from './types';
import { readRaw, writeRaw } from './storage';
import { uid } from './util';

export const PALETTE = [
  '#9ed24c', // recipes green
  '#00cdff', // travel blue
  '#e4b800', // style mustard
  '#ff8e7e', // wellness coral
  '#cfa2ff', // inspiration lilac
  '#00dfd5', // physio teal
  '#ff8f7b', // movies salmon
  '#30de97', // mint
  '#ff7eb6', // pink
  '#7c9bff', // periwinkle
  '#ffc44d', // sunflower
  '#b6b0ff', // lavender
];

const DEFAULT_CATEGORIES: [string, string][] = [
  ['Recipes', '#9ed24c'],
  ['Travel', '#00cdff'],
  ['Style', '#e4b800'],
  ['Wellness', '#ff8e7e'],
  ['Inspiration', '#cfa2ff'],
  ['Physio', '#00dfd5'],
  ['Movies', '#ff8f7b'],
  ['Delete', '#30de97'],
];

export function defaultCategories(now = Date.now()): Category[] {
  return DEFAULT_CATEGORIES.map(([name, color], i) => ({
    id: 'c-' + name.toLowerCase(),
    name,
    color,
    createdAt: now + i,
    updatedAt: now + i,
  }));
}

function emptyLibrary(): Library {
  return { version: 1, categories: defaultCategories(), saves: [], settings: { weeklyNudge: false } };
}

export const lib = $state<Library>({ version: 1, categories: [], saves: [], settings: { weeklyNudge: false } });
export const ui = $state({ loaded: false });

let timer: ReturnType<typeof setTimeout> | null = null;
let writing: Promise<void> = Promise.resolve();

function snapshot(): string {
  return JSON.stringify($state.snapshot(lib));
}

export function persist(now = false) {
  if (timer) clearTimeout(timer);
  const run = () => {
    timer = null;
    const json = snapshot();
    writing = writing.then(() => writeRaw(json)).catch((e) => console.error('save failed', e));
  };
  if (now) run();
  else timer = setTimeout(run, 250);
}

export async function flush() {
  if (timer) persist(true);
  await writing;
}

export function sanitizeSave(s: Partial<Save>): Save {
  const now = Date.now();
  return {
    id: String(s.id || uid()),
    url: String(s.url || ''),
    type: (['reel', 'post', 'tiktok', 'video', 'photo', 'link'].includes(s.type as string) ? s.type : 'link') as Save['type'],
    title: String(s.title || ''),
    creator: String(s.creator || ''),
    source: String(s.source || ''),
    categoryId: s.categoryId ? String(s.categoryId) : null,
    subtopics: Array.isArray(s.subtopics) ? s.subtopics.map(String) : [],
    tags: Array.isArray(s.tags) ? s.tags.map(String) : [],
    notes: Array.isArray(s.notes)
      ? s.notes.filter((n) => n && n.text).map((n) => ({ id: String(n.id || uid()), text: String(n.text), at: Number(n.at) || now }))
      : [],
    place:
      s.place && isFinite(Number(s.place.lat)) && isFinite(Number(s.place.lon))
        ? { name: String(s.place.name || 'Pinned place'), lat: Number(s.place.lat), lon: Number(s.place.lon) }
        : null,
    favorite: !!s.favorite,
    remindAt: s.remindAt ? Number(s.remindAt) : null,
    reminderId: s.reminderId ? Number(s.reminderId) : null,
    createdAt: Number(s.createdAt) || now,
    updatedAt: Number(s.updatedAt) || Number(s.createdAt) || now,
    cover: typeof s.cover === 'string' ? s.cover : '',
    coverIsCustom: !!s.coverIsCustom,
    ...(s.file ? { file: String(s.file), fileMime: String(s.fileMime || '') } : {}),
  };
}

export function sanitizeCategory(c: Partial<Category>): Category {
  const now = Date.now();
  return {
    id: String(c.id || uid()),
    name: String(c.name || 'Untitled').slice(0, 40),
    color: /^#[0-9a-f]{6}$/i.test(String(c.color)) ? String(c.color) : PALETTE[0],
    createdAt: Number(c.createdAt) || now,
    updatedAt: Number(c.updatedAt) || now,
  };
}

export async function load() {
  let data: Library | null = null;
  try {
    const raw = await readRaw();
    if (raw) data = JSON.parse(raw);
  } catch (e) {
    console.error('could not read library', e);
  }
  if (!data || !Array.isArray(data.saves)) {
    data = emptyLibrary();
    replaceAll(data);
    persist(true);
  } else {
    replaceAll(data);
  }
  ui.loaded = true;
}

export function replaceAll(data: { categories: Partial<Category>[]; saves: Partial<Save>[]; settings?: Partial<Settings> }) {
  lib.categories = (data.categories || []).map(sanitizeCategory);
  lib.saves = (data.saves || []).map(sanitizeSave);
  lib.settings = { weeklyNudge: !!data.settings?.weeklyNudge, lastBackupAt: Number(data.settings?.lastBackupAt) || null };
}

// ---------- queries ----------

export function categoryOf(s: Save | null | undefined): Category | undefined {
  if (!s || !s.categoryId) return undefined;
  return lib.categories.find((c) => c.id === s.categoryId);
}

export function getSave(id: string): Save | undefined {
  return lib.saves.find((s) => s.id === id);
}

export function savesIn(catId: string): Save[] {
  return lib.saves.filter((s) => s.categoryId === catId).sort((a, b) => b.createdAt - a.createdAt);
}

export function allTags(): { tag: string; count: number }[] {
  const m = new Map<string, number>();
  for (const s of lib.saves) for (const t of s.tags) m.set(t, (m.get(t) || 0) + 1);
  return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

const tagOrder = $derived.by(() => new Map(allTags().map((t, i) => [t.tag, i])));

export function tagIndex(tag: string): number | undefined {
  return tagOrder.get(tag);
}

// ---------- mutations ----------

export function addSave(s: Partial<Save>): Save {
  const save = sanitizeSave({ ...s, id: uid(), createdAt: Date.now(), updatedAt: Date.now() });
  lib.saves.unshift(save);
  persist();
  return save;
}

export function updateSave(id: string, patch: Partial<Save>) {
  const s = lib.saves.find((x) => x.id === id);
  if (!s) return;
  Object.assign(s, patch, { updatedAt: Date.now() });
  persist();
}

export function deleteSave(id: string) {
  lib.saves = lib.saves.filter((s) => s.id !== id);
  persist();
}

export function addCategory(name: string, color: string): Category {
  const c = sanitizeCategory({ name: name.trim(), color, id: uid() });
  lib.categories.push(c);
  persist();
  return c;
}

export function updateCategory(id: string, patch: Partial<Category>) {
  const c = lib.categories.find((x) => x.id === id);
  if (!c) return;
  Object.assign(c, patch, { updatedAt: Date.now() });
  persist();
}

/** delete a category; its saves stay, without a category */
export function deleteCategory(id: string) {
  lib.categories = lib.categories.filter((c) => c.id !== id);
  for (const s of lib.saves) if (s.categoryId === id) s.categoryId = null;
  persist();
}

export function setSettings(patch: Partial<Settings>) {
  Object.assign(lib.settings, patch);
  persist();
}
