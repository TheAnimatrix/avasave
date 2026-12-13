<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { Capacitor } from '@capacitor/core';
  import { App as CapApp } from '@capacitor/app';
  import { initStatusBar } from './lib/statusbar';
  import { lib, ui, load, flush, getSave } from './lib/store.svelte';
  import { nav, goBack, openSheet, openPage, type StackPage, type Tab } from './lib/nav.svelte';
  import { pageIn, pageOut, reducedMotion, tabIn } from './lib/motion';
  import { listenForShares, type SharedItem } from './lib/shareIntent';
  import { onNotificationTap, setWeeklyNudge } from './lib/notify';
  import Nav from './components/Nav.svelte';
  import Home from './components/Home.svelte';
  import Search from './components/Search.svelte';
  import MapView from './components/MapView.svelte';
  import Favorites from './components/Favorites.svelte';
  import SaveDetail from './components/SaveDetail.svelte';
  import CategoryPage from './components/CategoryPage.svelte';
  import Library from './components/Library.svelte';
  import AddSheet from './components/AddSheet.svelte';
  import ShareSheet from './components/ShareSheet.svelte';
  import CategorySheet from './components/CategorySheet.svelte';
  import PickSheet from './components/PickSheet.svelte';
  import RemindSheet from './components/RemindSheet.svelte';
  import PlaceSheet from './components/PlaceSheet.svelte';
  import HurtsSheet from './components/HurtsSheet.svelte';
  import Dialog from './components/Dialog.svelte';

  const page = $derived(nav.stack.at(-1));
  const depth = $derived(nav.stack.length);

  // Tabs stay alive once opened, so each keeps its scroll and state, and Leaflet doesn't reload tiles on every visit.
  const TABS: Tab[] = ['home', 'search', 'map', 'fav'];
  const seen = $state<Record<Tab, boolean>>({ home: false, search: false, map: false, fav: false });
  const panes: Partial<Record<Tab, HTMLElement>> = {};
  // the tab that just left stays visible under the incoming one until that has faded in
  let leaving = $state<Tab | null>(null);
  let shownTab: Tab | null = null;
  let tabAnim: Animation | null = null;
  $effect(() => {
    const t = nav.tab;
    seen[t] = true;
    const from = shownTab;
    shownTab = t;
    if (!from || from === t) return;
    const dir = nav.dir;
    tick().then(() => {
      if (nav.tab !== t) return;
      tabAnim?.cancel();
      const el = panes[t];
      tabAnim = el ? tabIn(el, dir) : null;
      if (!tabAnim) return;
      leaving = from;
      const mine = tabAnim;
      mine.finished.then(
        () => tabAnim === mine && (leaving = null),
        () => {},
      );
    });
  });

  // focus follows the screen: into a page when it opens, back to what opened it on return
  let shownStack: StackPage[] = [];
  $effect(() => {
    const now = [...nav.stack];
    const before = shownStack;
    shownStack = now;
    if (now.length > before.length) {
      const el = document.querySelector<HTMLElement>(`.pagepane[data-key="${now.at(-1)!.key}"]`);
      el?.focus({ preventScroll: true });
    } else if (now.length < before.length) {
      const opener = before[now.length]?.opener;
      if (opener?.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement && document.activeElement.closest('[inert]')) document.activeElement.blur();
    }
  });

  /** something shared from another app: a link, text, photos or videos. Open the quick "Save to" sheet. */
  function handleShared(item: SharedItem) {
    nav.dialog = null;
    nav.sheet = null;
    setTimeout(() => openSheet({ kind: 'share', item }), 60);
  }

  onMount(() => {
    let alive = true;
    (async () => {
      await load();
      if (!alive) return;
      const params = new URLSearchParams(location.search);
      // sample data only exists in development builds, never in the app on the phone
      if (import.meta.env.DEV && params.has('seed') && lib.saves.length === 0) (await import('./lib/seed')).seedSamples();
      await listenForShares(handleShared);
      onNotificationTap((saveId) => {
        if (saveId && getSave(saveId)) {
          nav.sheet = null;
          openPage({ kind: 'save', id: saveId });
        }
      });
      // keep the weekly nudge text fresh
      if (lib.settings.weeklyNudge) setWeeklyNudge(true, lib.saves.length).catch(() => {});
    })();

    if (Capacitor.isNativePlatform()) {
      initStatusBar();
      CapApp.addListener('backButton', () => {
        if (!goBack()) CapApp.minimizeApp();
      });
      CapApp.addListener('pause', () => flush());
    } else {
      // browser: let Escape act like the Android back button
      window.addEventListener('keydown', (e) => e.key === 'Escape' && goBack());
    }
    window.addEventListener('beforeunload', () => flush());
    return () => {
      alive = false;
    };
  });
</script>

<main class="app">
  {#if !ui.loaded}
    <div class="boot"><span>avasave</span></div>
  {:else}
    <!-- tabs sit under any open page: still drawn under the top page (so going back reveals them), never tappable -->
    <div class="tabs" class:hidden={depth > 1} inert={depth > 0}>
      {#each TABS as t (t)}
        {#if seen[t]}
          <div
            class="tabpane"
            class:cur={t === nav.tab}
            class:off={t !== nav.tab && t !== leaving}
            inert={t !== nav.tab}
            data-tab={t}
            bind:this={panes[t]}
          >
            {#if t === 'home'}<Home />
            {:else if t === 'search'}<Search />
            {:else if t === 'map'}<MapView />
            {:else}<Favorites />{/if}
          </div>
        {/if}
      {/each}
    </div>

    <!-- every open page stays alive under the one on top, so back returns to the same scroll and state -->
    {#each nav.stack as p, i (p.key)}
      <div
        class="pagepane"
        class:hidden={i < depth - 2}
        inert={i < depth - 1}
        tabindex="-1"
        data-key={p.key}
        data-page={p.kind}
        in:pageIn
        out:pageOut
      >
        {#if p.kind === 'save'}<SaveDetail id={p.id} />
        {:else if p.kind === 'category'}<CategoryPage id={p.id} active={i === depth - 1} />
        {:else if p.kind === 'library'}<Library />{/if}
      </div>
    {/each}

    <!-- the floating bar sits over the bottom of the page, so pages with their own Back hide it -->
    {#if !(page && (page.kind === 'library' || page.kind === 'save'))}
      <div class="dockwrap" transition:fade={{ duration: reducedMotion() ? 0 : 160 }}><Nav /></div>
    {/if}

    {#if nav.sheet}
      {#key nav.sheet}
        {#if nav.sheet.kind === 'add'}<AddSheet url={nav.sheet.url} title={nav.sheet.title} />
        {:else if nav.sheet.kind === 'share'}<ShareSheet item={nav.sheet.item} />
        {:else if nav.sheet.kind === 'category'}<CategorySheet id={nav.sheet.id} />
        {:else if nav.sheet.kind === 'pickCategory'}<PickSheet saveId={nav.sheet.saveId} what="category" />
        {:else if nav.sheet.kind === 'pickType'}<PickSheet saveId={nav.sheet.saveId} what="type" />
        {:else if nav.sheet.kind === 'remind'}<RemindSheet saveId={nav.sheet.saveId} />
        {:else if nav.sheet.kind === 'place'}<PlaceSheet saveId={nav.sheet.saveId} />
        {:else if nav.sheet.kind === 'hurts'}<HurtsSheet />{/if}
      {/key}
    {/if}

    {#if nav.dialog}<Dialog />{/if}

    {#if nav.toast}
      <div class="toast" transition:fly={{ y: 20, duration: 200 }}>{nav.toast}</div>
    {/if}
  {/if}
</main>

<style>
  .app {
    position: fixed;
    inset: 0;
    overflow: hidden;
    max-width: 640px;
    margin: 0 auto;
  }
  .tabs,
  .tabpane,
  .pagepane {
    position: absolute;
    inset: 0;
  }
  .tabs.hidden {
    visibility: hidden;
  }
  /* each tab is its own layer, so nothing inside the leaving tab can paint over the incoming one */
  .tabpane {
    z-index: 0;
  }
  .tabpane.cur {
    z-index: 1;
  }
  .tabpane.off {
    visibility: hidden;
    pointer-events: none;
  }
  .pagepane {
    z-index: 10;
    background: var(--bg);
    outline: none;
  }
  /* a page is sliding away: what it reveals waits a moment before taking taps (the dock stays live) */
  .app:global(.settling) > .tabs,
  .app:global(.settling) > .pagepane {
    pointer-events: none;
  }
  .pagepane.hidden {
    visibility: hidden;
  }
  .dockwrap {
    position: absolute;
    inset: 0;
    z-index: 20;
    pointer-events: none;
  }
  .boot {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.04em;
  }
  .toast {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(var(--safe-bottom) + 124px);
    z-index: 60;
    background: var(--ink);
    color: #fff;
    padding: 13px 20px;
    border-radius: 18px;
    font-weight: 600;
    font-size: 15px;
    max-width: calc(100% - 40px);
    width: max-content;
    text-align: center;
    box-shadow: var(--shadow-strong);
  }
</style>
