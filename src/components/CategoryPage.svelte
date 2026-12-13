<script lang="ts">
  import { lib, savesIn } from '../lib/store.svelte';
  import { openSheet, popPage } from '../lib/nav.svelte';
  import { inkOn, isDark, mix } from '../lib/util';
  import { lightStatusIcons } from '../lib/statusbar';
  import Icon from './Icon.svelte';
  import SaveCard from './SaveCard.svelte';

  let { id, active = true }: { id: string; active?: boolean } = $props();
  const cat = $derived(lib.categories.find((c) => c.id === id));
  const items = $derived(savesIn(id));
  // sub-topics used in this category, most used first, to filter the list
  const topics = $derived.by(() => {
    const m = new Map<string, number>();
    for (const s of items) for (const t of s.subtopics) m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
  });
  let topic = $state('');
  const shown = $derived(topic ? items.filter((s) => s.subtopics.includes(topic)) : items);

  // The category color fills the whole top, behind the status bar, buttons, count and name,
  // then fades to the page color behind the first save cards.
  const BG = '#fbfbfd'; // --bg
  const FADE = 240; // px the color takes to fade out, measured up from the bottom of the header
  const dark = $derived(!!cat && isDark(cat.color));
  const headBg = $derived.by(() => {
    if (!cat) return '';
    const c = cat.color;
    // eased stops (smoothstep), so the fade has no visible start or end line
    const stops = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((t) => {
      const e = t * t * (3 - 2 * t);
      return `${mix(c, BG, e)} calc(100% - ${Math.round(FADE * (1 - t))}px)`;
    });
    return `linear-gradient(180deg, ${c} 0, ${stops.join(', ')})`;
  });

  // light status bar icons while a dark color is under them, on the page that is showing
  let scroller = $state<HTMLElement>();
  let head = $state<HTMLElement>();
  let pastHead = $state(false);
  const owner = {};
  function onScroll() {
    if (!scroller || !head) return;
    pastHead = scroller.scrollTop > head.offsetHeight - FADE - 40;
  }
  $effect(() => {
    lightStatusIcons(owner, active && dark && !pastHead);
    return () => lightStatusIcons(owner, false);
  });
</script>

{#if cat}
  <div class="screen catpage" class:dark bind:this={scroller} onscroll={onScroll}>
    <header class="head" bind:this={head} style="background-image:{headBg};color:{inkOn(cat.color)}">
      <div class="top">
        <button class="round-btn" aria-label="Back" onclick={popPage}><Icon name="back" size={21} stroke={2.1} /></button>
        <button class="round-btn" aria-label="Edit category" onclick={() => openSheet({ kind: 'category', id })}><Icon name="edit" size={18.38} stroke={2} /></button>
      </div>
      <div class="n">{items.length}<span class="sr"> {items.length === 1 ? 'save' : 'saves'} in</span></div>
      <h1 class="name">{cat.name}</h1>
      {#if topics.length}
        <div class="hscroll topics">
          <button class="chip" class:active={!topic} onclick={() => (topic = '')}>All</button>
          {#each topics as t (t)}
            <button class="chip" class:active={topic === t} onclick={() => (topic = topic === t ? '' : t)}>{t}</button>
          {/each}
        </div>
      {/if}
    </header>
    <div class="list">
      {#each shown as s (s.id)}
        <SaveCard save={s} />
      {:else}
        <div class="empty card">
          <h3>Empty for now</h3>
          <p>Pick “{cat.name}” when you save something and it shows up here.</p>
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .catpage {
    padding-top: 0;
  }
  .head {
    /* edge to edge, from the very top of the screen; the bottom FADE px sit behind the first cards */
    margin: 0 calc(-1 * var(--pad)) -240px;
    padding: calc(var(--safe-top) + 0.25px) var(--pad) calc(240px + 15.75px);
  }
  .list {
    position: relative;
  }
  .top {
    display: flex;
    justify-content: space-between;
    margin: 0 -3.76px;
  }
  .round-btn {
    width: 43.49px;
    height: 43.49px;
    color: var(--ink);
    box-shadow: 0 3.5px 14px rgba(20, 19, 25, 0.08);
  }
  .n {
    margin-top: 22px;
    font-size: 37.62px;
    font-weight: 800;
    line-height: 37.62px;
    letter-spacing: -0.04em;
  }
  .name {
    margin: 5.25px 0 0;
    font-size: 25.5px;
    line-height: 30px;
    font-weight: 750;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .topics {
    margin-top: 16px;
    margin-bottom: -3px;
  }
  .topics .chip {
    color: var(--ink);
  }
  .topics .chip.active {
    color: #fff;
  }
  .dark .topics .chip.active {
    box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.75);
  }
</style>
