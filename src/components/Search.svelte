<script lang="ts">
  import { lib, allTags, categoryOf } from '../lib/store.svelte';
  import { nav } from '../lib/nav.svelte';
  import { tagColor } from '../lib/tags';
  import Icon from './Icon.svelte';
  import SaveCard from './SaveCard.svelte';

  const TYPES = [
    { id: 'all', label: 'All' },
    { id: 'reel', label: 'Reels' },
    { id: 'post', label: 'Posts' },
    { id: 'tiktok', label: 'TikTok' },
    { id: 'video', label: 'Videos' },
    { id: 'link', label: 'Links' },
  ];
  const SORTS = [
    { id: 'newest', label: 'Newest' },
    { id: 'oldest', label: 'Oldest' },
    { id: 'az', label: 'Title A-Z' },
  ] as const;

  const s = nav.search;
  // the Search tab stays open between visits: a new tag, type or sort starts from the top of the list
  let scroller: HTMLElement | undefined;
  $effect(() => {
    void [s.tag, s.type, s.sort];
    if (scroller) scroller.scrollTop = 0;
  });
  const tags = $derived(allTags().slice(0, 30));

  const results = $derived.by(() => {
    const words = s.q.toLowerCase().split(/\s+/).filter(Boolean);
    let list = lib.saves.filter((x) => {
      if (s.type !== 'all' && x.type !== s.type) return false;
      if (s.tag && !x.tags.includes(s.tag)) return false;
      if (!words.length) return true;
      const hay = [
        x.title,
        x.creator,
        x.source,
        x.url,
        categoryOf(x)?.name ?? '',
        x.place?.name ?? '',
        ...x.tags,
        ...x.subtopics,
        ...x.notes.map((n) => n.text),
      ]
        .join(' \n ')
        .toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (s.sort === 'newest') list.sort((a, b) => b.createdAt - a.createdAt);
    else if (s.sort === 'oldest') list.sort((a, b) => a.createdAt - b.createdAt);
    else list.sort((a, b) => (a.title || a.url).localeCompare(b.title || b.url, undefined, { sensitivity: 'base' }));
    return list;
  });
</script>

<div class="screen searchpage" bind:this={scroller}>
  <h1 class="page-title">Search</h1>
  <p class="page-sub">Titles, tags, places, categories and your notes.</p>

  <label class="box card">
    <Icon name="search" size={20.12} stroke={2.1} />
    <input type="search" placeholder="Try “dolomites”" bind:value={s.q} enterkeyhint="search" />
    {#if s.q}
      <button class="clear" aria-label="Clear" onclick={() => (s.q = '')}><Icon name="x" size={15.75} /></button>
    {/if}
  </label>

  <div class="hscroll types">
    {#each TYPES as t}
      <button class="chip" class:active={s.type === t.id} onclick={() => (s.type = t.id)}>{t.label}</button>
    {/each}
  </div>

  {#if tags.length}
    <div class="hscroll tags">
      {#each tags as { tag } (tag)}
        {@const c = tagColor(tag)}
        <button
          class="tag"
          class:on={s.tag === tag}
          style="background:{c.bg};color:{c.fg};--ring:{c.fg}"
          onclick={() => (s.tag = s.tag === tag ? '' : tag)}>{tag}</button
        >
      {/each}
    </div>
  {/if}

  <div class="bar">
    <span class="n">{results.length} {results.length === 1 ? 'result' : 'results'}</span>
    <div class="seg">
      {#each SORTS as o}
        <button class:on={s.sort === o.id} onclick={() => (s.sort = o.id)}>{o.label}</button>
      {/each}
    </div>
  </div>

  {#each results as x (x.id)}
    <SaveCard save={x} wide />
  {:else}
    <div class="empty card">
      <h3>Nothing found</h3>
      <p>Try another word, or clear the filters.</p>
    </div>
  {/each}
</div>

<style>
  .box {
    display: flex;
    align-items: center;
    gap: 12.25px;
    height: 53.99px;
    padding: 0 17.5px 0 19.95px;
    border-radius: 999px;
    margin: 0 0 16.01px;
    box-shadow: 0 1px 2.62px rgba(20, 19, 25, 0.03);
  }
  .box input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-size: 16.19px;
    font-weight: 500;
    padding: 0;
  }
  .box input::-webkit-search-cancel-button {
    display: none;
  }
  .clear {
    color: var(--muted);
    display: grid;
  }
  .types {
    margin-top: -1.75px;
    margin-bottom: 6.3px;
  }
  .types .chip {
    height: 37.98px;
    padding: 0 16.8px;
  }
  .tags {
    gap: 5.51px;
  }
  .tag {
    flex: none;
    height: 32.46px;
    padding: 0 12.6px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 500;
  }
  .tag.on {
    box-shadow: inset 0 0 0 1.75px var(--ring);
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 11.38px 0 10.5px;
    gap: 8.75px;
  }
  .n {
    color: var(--muted);
    font-weight: 600;
    font-size: 13.3px;
    padding-left: 4.73px;
    white-space: nowrap;
  }
  .seg {
    display: flex;
    background: #f2f1f6;
    border-radius: 999px;
    padding: 2.98px;
    margin-right: 4.02px;
  }
  .seg button {
    height: 34.48px;
    padding: 0 12.69px;
    border-radius: 999px;
    font-size: 12.69px;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
  }
  .seg button.on {
    background: #fff;
    color: var(--ink);
    box-shadow: 0 1.75px 5.25px rgba(20, 19, 25, 0.07);
  }
</style>
