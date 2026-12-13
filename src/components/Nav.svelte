<script lang="ts">
  import { nav, setTab, openSheet, type Tab } from '../lib/nav.svelte';
  import Icon from './Icon.svelte';

  const tabs: { id: Tab; icon: string; label: string }[] = [
    { id: 'home', icon: 'home', label: 'Home' },
    { id: 'search', icon: 'search', label: 'Search' },
    { id: 'map', icon: 'map', label: 'Map' },
    { id: 'fav', icon: 'heart', label: 'Favorites' },
  ];
  const idx = $derived(Math.max(0, tabs.findIndex((t) => t.id === nav.tab)));
</script>

<div class="dock">
  <nav class="bar" aria-label="Main">
    <span class="active" style="transform:translateX({idx * 100}%)"><span></span></span>
    {#each tabs as t}
      <button class="tab" class:on={nav.tab === t.id} aria-label={t.label} onclick={() => setTab(t.id)}>
        <Icon name={t.icon} size={22.31} stroke={2} />
      </button>
    {/each}
  </nav>
  <button class="add" aria-label="Save something" onclick={() => openSheet({ kind: 'add' })}>
    <Icon name="plus" size={25.38} stroke={2.4} />
  </button>
</div>

<style>
  .dock {
    position: absolute;
    left: 16.01px;
    right: 16.19px;
    bottom: max(calc(var(--safe-bottom) + 10px), 34.12px);
    display: flex;
    align-items: center;
    gap: 10.24px;
    z-index: 20;
    pointer-events: none;
  }
  .bar {
    pointer-events: auto;
    position: relative;
    flex: 1;
    height: 64.05px;
    background: var(--ink);
    border-radius: 999px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 6.12px 4.11px;
    box-shadow: 0 10.5px 24.5px rgba(20, 19, 25, 0.16);
  }
  .active {
    position: absolute;
    top: 6.12px;
    bottom: 6.12px;
    left: 4.11px;
    width: calc((100% - 8.22px) / 4);
    padding: 0 1.93px;
    transition: transform 0.32s cubic-bezier(0.3, 1.25, 0.5, 1);
  }
  .active span {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: #fff;
  }
  .tab {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    color: #9d9ba8;
    transition: color 0.2s;
  }
  .tab.on {
    color: var(--ink);
  }
  .add {
    pointer-events: auto;
    width: 63.52px;
    height: 63.52px;
    border-radius: 50%;
    background: var(--lime);
    color: var(--ink);
    display: grid;
    place-items: center;
    box-shadow: 0 10.5px 22.75px rgba(20, 19, 25, 0.14);
    flex: none;
  }
</style>
