// Screen motion: pages slide in from the right and back out to the right, tabs cross-fade with a small shift.
// Short on purpose, and none at all when the phone asks for reduced motion.
import type { TransitionConfig } from 'svelte/transition';
import { cubicIn, quintOut } from 'svelte/easing';
import { nav } from './nav.svelte';

export const PAGE_IN_MS = 260;
export const PAGE_OUT_MS = 200;
export const TAB_MS = 220;
const SHIFT = 72; // px a page travels
const TAB_SHIFT = 20; // px a tab travels

export function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** a page coming on top: slides in for a push, fades in otherwise (tab change, notification) */
export function pageIn(node: HTMLElement): TransitionConfig {
  if (reducedMotion()) return { duration: 0 };
  // no taps on a page that is still sliding in, so a quick second tap cannot land on it by surprise
  node.style.pointerEvents = 'none';
  const done = () => node.style.removeProperty('pointer-events');
  setTimeout(done, PAGE_IN_MS);
  if (nav.motion === 'push') {
    return { duration: PAGE_IN_MS, easing: quintOut, css: (t, u) => `transform:translateX(${u * SHIFT}px);opacity:${t}` };
  }
  return { duration: 180, css: (t) => `opacity:${t}` };
}

let calmTimer: ReturnType<typeof setTimeout> | null = null;
/** while a page slides away, the screen it reveals takes no taps yet: a tap meant for the old page must not land on it */
function calm(app: HTMLElement | null, ms: number) {
  if (!app) return;
  app.classList.add('settling');
  if (calmTimer) clearTimeout(calmTimer);
  calmTimer = setTimeout(() => app.classList.remove('settling'), ms);
}

/** a page leaving: slides out to the right on back, fades when a tab tap closes it */
export function pageOut(node: HTMLElement): TransitionConfig {
  // a leaving page never takes taps or focus
  node.inert = true;
  node.style.pointerEvents = 'none';
  if (reducedMotion()) return { duration: 0 };
  calm(node.parentElement, nav.motion === 'pop' ? PAGE_OUT_MS : 160);
  if (nav.motion === 'pop') {
    return { duration: PAGE_OUT_MS, easing: cubicIn, css: (t, u) => `transform:translateX(${u * SHIFT}px);opacity:${t}` };
  }
  return { duration: 160, css: (t) => `opacity:${t}` };
}

/** fade a tab pane in with a small shift towards the direction of travel */
export function tabIn(node: HTMLElement, dir: number): Animation | null {
  if (reducedMotion() || typeof node.animate !== 'function') return null;
  return node.animate(
    [
      { opacity: 0, transform: `translateX(${dir * TAB_SHIFT}px)` },
      { opacity: 1, transform: 'none' },
    ],
    { duration: TAB_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
  );
}
