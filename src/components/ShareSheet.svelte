<script lang="ts">
  // "Save to": the quick sheet that opens when something is shared into avasave from another app.
  import { onMount } from 'svelte';
  import { lib, addSave } from '../lib/store.svelte';
  import { closeSheet, openPage, toast } from '../lib/nav.svelte';
  import type { SaveType } from '../lib/types';
  import { detectType, fetchMeta, sourceName, storeImage } from '../lib/linkinfo';
  import { suggestTags, tagColor } from '../lib/tags';
  import { guessCategory, suggestTagsFor, type TagIdea } from '../lib/classify';
  import { findUrl, normalizeUrl, resizeImage, stripeBg } from '../lib/util';
  import { fileSrc, type SharedItem } from '../lib/shareIntent';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';
  import CatChips from './CatChips.svelte';

  let { item }: { item: SharedItem } = $props();

  const files = item.files ?? [];
  const found = files.length ? null : findUrl(item.text || '');
  const url = found ? normalizeUrl(found) : '';
  // the words around the link (an Instagram caption, a page title) become the title
  const caption = (found ? (item.text || '').replace(found, '') : item.text || '').replace(/\s+/g, ' ').trim();
  const isVideo = (m: string) => m.startsWith('video/');
  const kind: SaveType = files.length ? (isVideo(files[0].mime) ? 'video' : 'photo') : url ? detectType(url) : 'link';
  const source = files.length ? (files.every((f) => isVideo(f.mime)) ? 'Video' : 'Photo') : url ? sourceName(url) : 'Note';

  const fileName = files.length === 1 && files[0].name ? files[0].name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ') : '';
  let title = $state((caption || item.subject || fileName).slice(0, 400));
  let titleTouched = false;
  let creator = '';
  let covers = $state<string[]>([]);
  let loading = $state(false);
  let categoryId = $state<string | null>(null);
  let catTouched = false;
  let suggested = $state<string[]>([]);
  let guessed = $state(false);
  // tag ideas to tap; `chosen` is what gets saved. A tap the user made is never undone by a later refresh.
  let ideas = $state<TagIdea[]>([]);
  let chosen = $state<string[]>([]);
  const touchedTags = new Set<string>();

  const cat = $derived(lib.categories.find((c) => c.id === categoryId));
  const color = $derived(cat?.color ?? '#c9c7d1');
  const many = files.length > 1;

  /** guess the category and tags on the phone, from the caption, title, hashtags, link and source */
  function refresh() {
    const words = { title, caption: [caption, item.subject].filter(Boolean).join(' '), creator, url, source };
    const fresh = suggestTagsFor(words, lib.saves);
    // the built-in topic tags (knee, hike, outfit…) as extra ideas
    for (const t of suggestTags([title, caption, creator].join(' '), lib.saves)) if (!fresh.some((x) => x.tag === t)) fresh.push({ tag: t, on: false });
    const kept = ideas.filter((x) => touchedTags.has(x.tag));
    ideas = [...kept, ...fresh.filter((x) => !touchedTags.has(x.tag))].slice(0, 8);
    chosen = ideas.filter((x) => (touchedTags.has(x.tag) ? chosen.includes(x.tag) : x.on)).map((x) => x.tag);
    const g = guessCategory({ ...words, tags: chosen }, lib.categories, lib.saves);
    suggested = g.ranked.filter((x) => x.p >= 0.1).slice(0, 3).map((x) => x.id);
    if (!catTouched) {
      categoryId = g.pick;
      guessed = !!g.pick;
    }
  }

  function toggleTag(t: string) {
    touchedTags.add(t);
    chosen = chosen.includes(t) ? chosen.filter((x) => x !== t) : [...chosen, t];
  }

  onMount(() => {
    refresh();
    if (files.length) {
      // a small picture for each photo or video, kept in the save like any cover
      Promise.all(files.map((f) => (f.thumb ? resizeImage(fileSrc(f.thumb), 720).catch(() => '') : Promise.resolve('')))).then((c) => (covers = c));
      if (item.skipped) toast(item.skipped === 1 ? 'One file could not be saved' : `${item.skipped} files could not be saved`);
    } else if (/^https?:\/\/[^/]+\.[^/]+/.test(url)) {
      // the same link preview the Add sheet uses
      loading = true;
      fetchMeta(url)
        .then(async (m) => {
          if (m.title && !titleTouched && !caption) title = m.title.slice(0, 400);
          if (m.creator) creator = m.creator.replace(/^@/, '');
          if (m.image) covers = [await storeImage(m.image)];
        })
        .catch(() => {})
        .finally(() => {
          loading = false;
          refresh();
        });
    }
  });

  function pick(id: string) {
    categoryId = categoryId === id ? null : id;
    catTouched = true;
    guessed = false;
  }

  function save() {
    const base = { type: kind, creator, source, categoryId, tags: chosen };
    let last = null;
    if (files.length) {
      files.forEach((f, i) => {
        last = addSave({
          ...base,
          type: isVideo(f.mime) ? 'video' : 'photo',
          source: isVideo(f.mime) ? 'Video' : 'Photo',
          url: '',
          title: title.trim() || (f.name ? f.name.replace(/\.[a-z0-9]+$/i, '') : ''),
          cover: covers[i] || '',
          file: f.path,
          fileMime: f.mime,
        });
      });
    } else {
      last = addSave({ ...base, url, title: title.trim(), cover: covers[0] || '' });
    }
    closeSheet();
    const where = cat ? ` to ${cat.name}` : '';
    toast(many ? `Saved ${files.length}${where}` : `Saved${where}`);
    if (!many && last) openPage({ kind: 'save', id: (last as { id: string }).id });
  }
</script>

<Sheet title="Save to">
  <div class="preview card">
    <div class="thumb" style={covers[0] ? 'background-color:' + color : stripeBg(color, 'soft')}>
      {#if covers[0]}
        <img src={covers[0]} alt="" />
      {:else if !loading}
        <span class="arrow"><Icon name={files.length ? 'image' : 'arrowUpRight'} size={15.75} stroke={2.4} /></span>
      {/if}
      {#if loading}<span class="spin"></span>{/if}
      {#if many}<span class="count">{files.length}</span>{/if}
    </div>
    <div class="pfields">
      <textarea class="ptitle" rows="3" placeholder="Title" bind:value={title} oninput={() => (titleTouched = true)} onblur={refresh}></textarea>
      <span class="psrc">{many ? `${files.length} files` : source}{url ? ' · ' + url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40) : ''}</span>
    </div>
  </div>

  <div class="label">
    Category
    {#if guessed}<span class="sub">· picked for you, tap to change</span>
    {:else if suggested.length}<span class="sub">· best guesses first</span>{/if}
  </div>
  <CatChips categories={lib.categories} current={categoryId} first={suggested} onpick={pick} />

  {#if ideas.length}
    <div class="label">Tags <span class="sub">· tap to add or remove</span></div>
    <div class="tags">
      {#each ideas as idea (idea.tag)}
        {@const on = chosen.includes(idea.tag)}
        {@const c = tagColor(idea.tag)}
        <button class="tag" class:off={!on} aria-pressed={on} style={on ? `background:${c.bg};color:${c.fg}` : ''} onclick={() => toggleTag(idea.tag)}>
          {#if on}<Icon name="check" size={13} stroke={2.6} />{:else}<Icon name="plus" size={13} stroke={2.4} />{/if}
          {idea.tag}
        </button>
      {/each}
    </div>
  {/if}

  <button class="btn dark wide" onclick={save}>
    Save{cat ? ' to ' + cat.name : ''}
    <span class="dot"><Icon name="check" size={17.5} stroke={2.6} /></span>
  </button>
</Sheet>

<style>
  .preview {
    display: flex;
    gap: 14px;
    padding: 12px;
    border-radius: 24px;
    margin-top: 4px;
  }
  .thumb {
    position: relative;
    width: 76px;
    height: 90px;
    border-radius: 17.5px;
    overflow: hidden;
    display: grid;
    place-items: center;
    flex: none;
  }
  .thumb img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .arrow {
    width: 33px;
    height: 33px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.62);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
  .count {
    position: absolute;
    right: 6px;
    bottom: 6px;
    min-width: 24px;
    height: 24px;
    padding: 0 7px;
    border-radius: 999px;
    background: var(--ink);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    display: grid;
    place-items: center;
  }
  .spin {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2.6px solid rgba(255, 255, 255, 0.5);
    border-top-color: #fff;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  .pfields {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .ptitle {
    border: 0;
    outline: 0;
    background: none;
    padding: 0;
    width: 100%;
    font-size: 15.5px;
    font-weight: 600;
    line-height: 20.5px;
    height: 61.5px;
    resize: none;
  }
  .psrc {
    margin-top: auto;
    color: var(--muted);
    font-size: 12.6px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sub {
    text-transform: none;
    letter-spacing: 0;
    font-weight: 500;
    color: var(--faint);
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5.5px;
  }
  .tag {
    height: 31.7px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    padding: 0 9.3px 0 13.1px;
    font-weight: 600;
    font-size: 13.1px;
  }
  .tag {
    gap: 5px;
    padding: 0 13.1px 0 10.5px;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  .tag.off {
    background: transparent;
    color: var(--muted);
    box-shadow: inset 0 0 0 1.5px var(--line);
  }
  .wide {
    width: 100%;
    height: 57.5px;
    margin: 24px 0 calc(var(--safe-bottom) + 6px);
    font-size: 16.2px;
    font-weight: 650;
    justify-content: space-between;
    padding: 0 10px 0 24px;
  }
  .dot {
    width: 39.5px;
    height: 39.5px;
    border-radius: 50%;
    background: var(--lime);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
</style>
