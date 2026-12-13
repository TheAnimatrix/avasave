<script lang="ts">
  import { lib, savesIn, categoryOf } from '../lib/store.svelte';
  import { openPage, openSheet, setTab } from '../lib/nav.svelte';
  import { inkOn, isoDay, stripeBg } from '../lib/util';
  import { hurtTopics, hurtSaves, todaysPick } from '../lib/picks';
  import Icon from './Icon.svelte';
  import Logo from './Logo.svelte';
  import Thumb from './Thumb.svelte';
  import SaveCard from './SaveCard.svelte';

  const recent = $derived([...lib.saves].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20));
  const TILT = [-4, 1, 3.5];

  // the day changes while the app stays open: check once a minute
  let day = $state(isoDay());
  $effect(() => {
    const t = setInterval(() => (day = isoDay()), 60_000);
    return () => clearInterval(t);
  });
  const pick = $derived(todaysPick(lib.saves, day));
  const pickCat = $derived(categoryOf(pick));
  const pickColor = $derived(pickCat?.color || '#c9c7d1');
  const topics = $derived(hurtTopics(lib.saves, lib.categories));
  const hurtCount = $derived(hurtSaves(lib.saves, topics).length);
  const n = $derived(lib.saves.length);
</script>

<div class="screen home">
  <header class="top">
    <span class="brand"><Logo size={30} /><span class="word">avasave</span></span>
    <button class="round-btn me" aria-label="Your library and backup" onclick={() => openPage({ kind: 'library' })}>
      <Icon name="user" size={21} stroke={2} />
    </button>
  </header>

  <h1 class="page-title headline">Your library</h1>
  <p class="page-sub sub">{n} {n === 1 ? 'save' : 'saves'}, ready when you are.</p>

  <button class="find" onclick={() => setTab('search')}>
    <Icon name="search" size={18} stroke={2.2} />
    <span>Let’s find something</span>
  </button>

  {#if hurtCount}
    <button class="hurts" onclick={() => openSheet({ kind: 'hurts' })}>
      <span>What hurts?</span><span class="cnt">{hurtCount}</span>
    </button>
  {/if}

  {#if pick}
    <section class="picks card">
      <div class="ph">
        <Icon name="loader" size={16} stroke={2.2} />
        <span class="pht">From your library</span>
        <span class="npd">new picks daily</span>
      </div>
      <button class="pick" onclick={() => openPage({ kind: 'save', id: pick.id })}>
        <span class="cover" style={pick.cover ? `background-color:${pickColor}` : stripeBg(pickColor, 'soft')}>
          {#if pick.cover}
            <Thumb save={pick} size={148} height={170.25} radius={22} />
          {:else}
            <span class="initial">{(pick.source || pick.creator || pick.title || '?').trim().charAt(0).toUpperCase()}</span>
          {/if}
          <span class="badge" style="background:{pickColor};color:{inkOn(pickColor)}"><Icon name="loader" size={10.5} stroke={2.6} /> Today’s pick</span>
        </span>
        <span class="pt clamp2">{pick.title || pick.url || 'Untitled'}</span>
        <span class="pc">{pickCat?.name ?? 'No category'}</span>
      </button>
    </section>
  {/if}

  <div class="label row"><span>Categories</span><span>{lib.categories.length}</span></div>
  <div class="grid">
    {#each lib.categories as c (c.id)}
      {@const items = savesIn(c.id)}
      {@const shown = items.slice(0, 3)}
      <button class="tile" style="background:{c.color};color:{inkOn(c.color)};--ring:{c.color}" onclick={() => openPage({ kind: 'category', id: c.id })}>
        <span class="n">{items.length}</span>
        <span class="name">{c.name}</span>
        <span class="stack">
          {#if shown.length === 0}
            <span class="st flat"><Thumb save={null} size={48.12} radius={14} color={c.color} stripes="deep" /></span>
          {:else}
            {#each shown as s, i (s.id)}
              <span class="st" style="transform:rotate({shown.length === 1 ? -4 : TILT[i]}deg);z-index:{3 - i}">
                <Thumb save={s} size={48.12} radius={14} color={c.color} stripes="deep" />
              </span>
            {/each}
          {/if}
        </span>
      </button>
    {/each}
    <button class="tile new" onclick={() => openSheet({ kind: 'category' })}>
      <svg class="dash" aria-hidden="true"><rect x="1" y="1" rx="23" ry="23" /></svg>
      <span class="plus"><Icon name="plus" size={21.88} stroke={2.2} /></span>
      <span class="newtxt">New category</span>
    </button>
  </div>

  <div class="label recent-label">Recently saved</div>
  {#each recent as s (s.id)}
    <SaveCard save={s} />
  {:else}
    <div class="empty card first">
      <h3>Nothing saved yet</h3>
      <p>Share a reel, post or link to avasave from any app, or tap the green + button.</p>
    </div>
  {/each}
</div>

<style>
  /* sizes in CSS px from the design, made for a phone 360 CSS px wide (1440 device px at 4 device px per CSS px) */
  .home {
    padding-top: var(--safe-top);
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 44px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .brand :global(svg) {
    flex: none;
  }
  .word {
    font-size: 22px;
    line-height: 1.2;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .me {
    width: 44px;
    height: 44px;
    box-shadow: none;
  }
  .headline {
    margin-top: 22.5px;
    font-size: 33.8px;
    font-weight: 735;
  }
  .sub {
    margin: 9.6px 0 0;
    line-height: 1.45;
  }
  .find {
    display: flex;
    align-items: center;
    gap: 13px;
    width: 100%;
    height: 53.5px;
    margin-top: 19.5px;
    padding: 0 20px 0 21.5px;
    border-radius: 999px;
    background: var(--card);
    color: var(--ink);
    text-align: left;
  }
  .find span {
    font-size: 15.25px;
    line-height: 1.3;
    font-weight: 500;
    color: var(--faint);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .hurts {
    display: inline-flex;
    align-items: center;
    gap: 9.5px;
    height: 44px;
    margin-top: 12.25px;
    padding: 0 16.5px 0 15.75px;
    border-radius: 999px;
    background: var(--card);
    font-size: 14.2px;
    line-height: 1.3;
    font-weight: 600;
    white-space: nowrap;
  }
  .hurts .cnt {
    color: var(--muted);
  }
  .picks {
    margin-top: 20px;
    padding: 0 16px 17.5px;
    border-radius: 30px;
  }
  .ph {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 50.5px;
    padding: 3.4px 0.5px 0 4.6px;
  }
  .pht {
    flex: 1;
    min-width: 0;
    font-size: 15.1px;
    line-height: 1.3;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .npd {
    flex: none;
    font-size: 12.25px;
    line-height: 1.3;
    font-weight: 500;
    color: var(--faint);
  }
  .pick {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 148px;
    text-align: left;
  }
  .cover {
    position: relative;
    display: grid;
    place-items: center;
    width: 148px;
    height: 170.25px;
    border-radius: 22px;
    overflow: hidden;
  }
  .cover :global(.thumb) {
    position: absolute;
    inset: 0;
  }
  .initial {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.72);
    display: grid;
    place-items: center;
    font-size: 14.5px;
    font-weight: 700;
    color: var(--ink);
  }
  .badge {
    position: absolute;
    left: 8.5px;
    top: 8.25px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 9.75px 0 10.25px;
    border-radius: 999px;
    font-size: 11.3px;
    line-height: 1.3;
    font-weight: 700;
    white-space: nowrap;
  }
  .pt {
    margin-top: 8.5px;
    padding: 0 4.5px 0 5px;
    font-size: 13.7px;
    line-height: 18.5px;
    font-weight: 600;
  }
  .pc {
    margin-top: 1px;
    padding: 0 5px;
    font-size: 11.6px;
    line-height: 16px;
    font-weight: 500;
    color: var(--muted);
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row {
    display: flex;
    justify-content: space-between;
    margin: 33px 4.75px 15.5px 4.4px;
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12.78px 12.6px;
  }
  /* the tile grows with its content: the label and the pictures never overlap or get cut */
  .tile {
    position: relative;
    aspect-ratio: 175.4 / 183.6;
    border-radius: 23.62px;
    padding: 16.36px 15.75px 15.31px 16.01px;
    text-align: left;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    overflow: clip;
    min-width: 0;
  }
  .n {
    font-size: 37.62px;
    font-weight: 800;
    line-height: 37.62px;
    letter-spacing: -0.04em;
  }
  .name {
    font-size: 16.01px;
    line-height: 19.25px;
    font-weight: 600;
    margin-top: 5.34px;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    /* room for descenders inside the clip box, without moving the text */
    padding-block: 3px;
    margin-block-end: -3px;
    margin-block-start: 2.34px;
  }
  .stack {
    display: flex;
    margin-top: auto;
    padding-top: 12px;
    margin-left: -0.43px;
  }
  .st {
    position: relative;
    margin-right: -2.62px;
    border-radius: 14px;
    box-shadow: 0 0 0 2.19px var(--ring);
    display: block;
  }
  .st.flat {
    box-shadow: none;
  }
  .new {
    align-items: center;
    padding: 0;
    color: var(--muted);
  }
  .dash {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }
  .dash rect {
    width: calc(100% - 2px);
    height: calc(100% - 2px);
    fill: none;
    stroke: #dcdbe1;
    stroke-width: 2px;
    stroke-dasharray: 4.1 2;
  }
  .plus {
    margin-top: 43.75px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #fff;
    color: var(--ink);
    display: grid;
    place-items: center;
    box-shadow: 0 1px 2.62px rgba(20, 19, 25, 0.04);
  }
  .newtxt {
    margin-top: 10.06px;
    font-size: 15.14px;
    line-height: 19.25px;
    font-weight: 600;
  }
  .recent-label {
    margin: 35.88px 4.38px 15.05px;
  }
  .first {
    margin-top: 0;
  }
</style>
