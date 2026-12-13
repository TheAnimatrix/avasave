// Which screen is showing, plus sheets, dialogs and toasts.
import type { SharedItem } from './shareIntent';
export type Tab = 'home' | 'search' | 'map' | 'fav';

export type Page = { kind: 'save'; id: string } | { kind: 'category'; id: string } | { kind: 'library' };
/** a page on the stack: `key` tells two visits to the same page apart, `opener` gets focus back on return */
export type StackPage = Page & { key: number; opener?: HTMLElement | null };
/** how the last screen change happened, so each screen picks its own motion */
export type Motion = 'push' | 'pop' | 'tab' | 'none';

export type Sheet =
  | { kind: 'add'; url?: string; title?: string }
  | { kind: 'share'; item: SharedItem }
  | { kind: 'category'; id?: string }
  | { kind: 'place'; saveId: string }
  | { kind: 'remind'; saveId: string }
  | { kind: 'pickCategory'; saveId: string }
  | { kind: 'pickType'; saveId: string }
  | { kind: 'hurts' };

export interface Dialog {
  title: string;
  body?: string;
  actions: { label: string; style?: 'primary' | 'danger' | 'plain'; run?: () => void | Promise<void> }[];
}

export const nav = $state({
  tab: 'home' as Tab,
  stack: [] as StackPage[],
  sheet: null as Sheet | null,
  dialog: null as Dialog | null,
  toast: '' as string,
  search: { q: '', tag: '' as string, type: 'all' as string, sort: 'newest' as 'newest' | 'oldest' | 'az' },
  dir: 1, // 1 = going forward, -1 = going back (for slide direction)
  motion: 'none' as Motion,
});

let pageSeq = 0;

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export function toast(msg: string, ms = 2600) {
  nav.toast = msg;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (nav.toast = ''), ms);
}

const TAB_ORDER: Tab[] = ['home', 'search', 'map', 'fav'];

export function openPage(p: Page) {
  nav.dir = 1;
  nav.motion = 'push';
  const opener = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
  nav.stack.push({ ...p, key: ++pageSeq, opener });
}

export function popPage() {
  if (!nav.stack.length) return;
  nav.dir = -1;
  nav.motion = 'pop';
  nav.stack.pop();
}

export function setTab(t: Tab) {
  if (t === nav.tab && !nav.stack.length) return;
  nav.dir = TAB_ORDER.indexOf(t) >= TAB_ORDER.indexOf(nav.tab) ? 1 : -1;
  // the same tab under open pages: close them like going back
  nav.motion = t === nav.tab ? 'pop' : 'tab';
  nav.stack = [];
  nav.tab = t;
}

export function openSheet(s: Sheet) {
  nav.sheet = s;
}

export function closeSheet() {
  nav.sheet = null;
}

export function confirm(d: Dialog) {
  nav.dialog = d;
}

/** Android back button. Returns false when there is nothing left to close. */
export function goBack(): boolean {
  if (nav.dialog) {
    nav.dialog = null;
    return true;
  }
  if (nav.sheet) {
    nav.sheet = null;
    return true;
  }
  if (nav.stack.length) {
    popPage();
    return true;
  }
  if (nav.tab !== 'home') {
    setTab('home');
    return true;
  }
  return false;
}
