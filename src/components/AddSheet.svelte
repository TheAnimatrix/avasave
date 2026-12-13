<script lang="ts">
  import { onMount } from 'svelte';
  import { Capacitor } from '@capacitor/core';
  import { Clipboard } from '@capacitor/clipboard';
  import { lib, addSave } from '../lib/store.svelte';
  import { closeSheet, openPage, toast } from '../lib/nav.svelte';
  import { TYPE_LABEL, type SaveType } from '../lib/types';
  import { detectType, fetchMeta, sourceName, storeImage } from '../lib/linkinfo';
  import { suggestTags, tagColor } from '../lib/tags';
  import { guessCategory } from '../lib/classify';
  import { fileToDataUrl, findUrl, inkOn, normalizeUrl, pickFile, resizeImage, stripeBg, uid } from '../lib/util';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let { url: initUrl = '', title: initTitle = '' }: { url?: string; title?: string } = $props();

  let url = $state('');
  let title = $state('');
  let creator = $state('');
  let cover = $state('');
  let coverIsCustom = $state(false);
  let type = $state<SaveType>('link');
  let typeTouched = false;
  let categoryId = $state<string | null>(null);
  let catTouched = false;
  let note = $state('');
  let tags = $state<string[]>([]);
  let dropped = new Set<string>();
  let newTag = $state('');
  let loading = $state(false);
  let fetchedFor = '';
  let titleTouched = false;
  let creatorTouched = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cat = $derived(lib.categories.find((c) => c.id === categoryId));
  const color = $derived(cat?.color ?? '#e4b800');
  const canSave = $derived(!!(url.trim() || title.trim()));

  onMount(() => {
    if (initUrl) {
      url = initUrl;
      if (initTitle && initTitle !== initUrl) {
        title = initTitle;
      }
      onUrl(true);
    }
  });

  function refreshSuggestions() {
    const text = [title, note, creator, url].join(' ');
    const sug = suggestTags(text, lib.saves).filter((t) => !dropped.has(t));
    const manual = tags.filter((t) => !sug.includes(t) && !autoTags.has(t));
    autoTags = new Set(sug);
    tags = [...manual, ...sug].slice(0, 8);
    // the same on-phone guess as the Share sheet; only picks when it is clearly right
    if (!catTouched) categoryId = guessCategory({ title, caption: note, creator, url, tags }, lib.categories, lib.saves).pick ?? categoryId;
  }
  let autoTags = new Set<string>();

  function onUrl(now = false) {
    if (timer) clearTimeout(timer);
    const u = normalizeUrl(findUrl(url) ?? url);
    if (!typeTouched) type = detectType(u);
    if (now) run();
    else timer = setTimeout(run, 700);
  }

  async function run() {
    const u = normalizeUrl(findUrl(url) ?? url);
    if (!/^https?:\/\/[^/]+\.[^/]+/.test(u) || u === fetchedFor) return;
    fetchedFor = u;
    loading = true;
    try {
      const m = await fetchMeta(u);
      if (fetchedFor !== u) return;
      if (m.title && !titleTouched) title = m.title.slice(0, 400);
      if (m.creator && !creatorTouched) creator = m.creator.replace(/^@/, '');
      if (m.image && !coverIsCustom) {
        const img = await storeImage(m.image);
        if (!coverIsCustom && fetchedFor === u) cover = img;
      }
      if (!m.title && !m.image) toast('No preview for this link. Type a title if you like.');
    } catch {
      if (fetchedFor === u) toast('Could not load a preview. You can type the title yourself.');
    } finally {
      if (fetchedFor === u) loading = false;
      refreshSuggestions();
    }
  }

  async function paste() {
    try {
      let text = '';
      if (Capacitor.isNativePlatform()) text = (await Clipboard.read()).value || '';
      else text = await navigator.clipboard.readText();
      const found = findUrl(text);
      if (!found && !text.trim()) return toast('The clipboard is empty');
      url = found ?? text.trim();
      onUrl(true);
    } catch {
      toast('Could not read the clipboard');
    }
  }

  async function pickCover() {
    const f = await pickFile('image/*');
    if (!f) return;
    try {
      cover = await resizeImage(await fileToDataUrl(f), 900);
      coverIsCustom = true;
    } catch {
      toast('That picture could not be opened');
    }
  }

  function dropTag(t: string) {
    tags = tags.filter((x) => x !== t);
    dropped.add(t);
  }

  function commitTag() {
    const t = newTag.trim().toLowerCase().replace(/^#/, '');
    if (t && !tags.includes(t)) tags = [...tags, t];
    dropped.delete(t);
    newTag = '';
  }

  function save() {
    if (newTag.trim()) commitTag();
    const u = url.trim() ? normalizeUrl(findUrl(url) ?? url) : '';
    const s = addSave({
      url: u,
      type,
      title: title.trim(),
      creator: creator.trim().replace(/^@/, ''),
      source: u ? sourceName(u) : 'Note',
      categoryId,
      tags,
      notes: note.trim() ? [{ id: uid(), text: note.trim(), at: Date.now() }] : [],
      cover,
      coverIsCustom,
    });
    closeSheet();
    toast(cat ? `Saved to ${cat.name}` : 'Saved');
    openPage({ kind: 'save', id: s.id });
  }
</script>

<Sheet title="Save something" tall>
  <div class="label">Link</div>
  <div class="linkrow">
    <input
      class="field"
      type="url"
      inputmode="url"
      placeholder="instagram.com/reel/…"
      bind:value={url}
      oninput={() => onUrl()}
      onblur={() => onUrl(true)}
      autocapitalize="off"
      autocomplete="off"
      spellcheck="false"
    />
    <button class="pastebtn" aria-label="Paste link" onclick={paste}><Icon name="clipboard" size={19.25} stroke={2} /></button>
  </div>

  <div class="preview card">
    <button class="thumb" style={cover ? 'background-color:' + color : stripeBg(color, 'soft')} onclick={pickCover} aria-label="Pick a cover">
      {#if cover}
        <img src={cover} alt="" onerror={() => (cover = '')} />
      {:else}
        <span class="arrow"><Icon name="arrowUpRight" size={15.75} stroke={2.6} /></span>
      {/if}
      {#if loading}<span class="spin"></span>{/if}
    </button>
    <div class="pfields">
      <textarea class="ptitle" rows="2" placeholder="Title" bind:value={title} oninput={() => ((titleTouched = true), refreshSuggestions())}></textarea>
      <input class="pcreator" placeholder="@creator" bind:value={creator} oninput={() => (creatorTouched = true)} autocapitalize="off" />
      <button class="custom" onclick={pickCover}><Icon name="image" size={13.12} stroke={2.1} /> {coverIsCustom ? 'Change cover' : 'Custom cover'}</button>
    </div>
  </div>

  <div class="label">Type</div>
  <div class="hscroll">
    {#each Object.entries(TYPE_LABEL) as [id, label]}
      <button class="chip big" class:active={type === id} onclick={() => ((type = id as SaveType), (typeTouched = true))}>{label}</button>
    {/each}
  </div>

  <div class="label">Category</div>
  <div class="cats">
    {#each lib.categories as c (c.id)}
      <button
        class="cchip"
        class:on={categoryId === c.id}
        style="background:{c.color};color:{inkOn(c.color)}"
        onclick={() => ((categoryId = categoryId === c.id ? null : c.id), (catTouched = true))}
      >
        {#if categoryId === c.id}<Icon name="check" size={14.88} stroke={2.6} />{/if}
        {c.name}
      </button>
    {/each}
  </div>

  <div class="label">Note</div>
  <textarea class="field" rows="2" placeholder="A note to future you (optional)" bind:value={note} onblur={refreshSuggestions}></textarea>

  <div class="label">Tags <span class="sub">· picked on-device, tap × to drop</span></div>
  <div class="tags">
    {#each tags as t (t)}
      {@const c = tagColor(t)}
      <span class="tag" style="background:{c.bg};color:{c.fg}">
        {t}
        <button aria-label="Drop {t}" onclick={() => dropTag(t)}><Icon name="x" size={14} stroke={2} /></button>
      </span>
    {/each}
    <input class="tagin" placeholder="+ tag" bind:value={newTag} onkeydown={(e) => e.key === 'Enter' && commitTag()} onblur={commitTag} autocapitalize="off" />
  </div>

  <button class="btn dark wide" disabled={!canSave} onclick={save}>
    Save{cat ? ' to ' + cat.name : ''}
    <span class="dot"><Icon name="check" size={17.5} stroke={2.6} /></span>
  </button>
</Sheet>

<style>
  .linkrow {
    display: flex;
    gap: 8.05px;
  }
  .linkrow .field {
    flex: 1;
    min-width: 0;
    height: 54.51px;
    border-radius: 22.75px;
    padding: 0 17.5px 0 19.25px;
  }
  .pastebtn {
    width: 53.99px;
    height: 54.51px;
    border-radius: 21px;
    background: #fff;
    display: grid;
    place-items: center;
    flex: none;
  }
  .preview {
    display: flex;
    gap: 16.45px;
    padding: 12.25px;
    margin-top: 20.04px;
    border-radius: 26.25px;
  }
  .thumb {
    position: relative;
    width: 87.5px;
    height: 103.51px;
    border-radius: 19.25px;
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
    width: 35.88px;
    height: 35.88px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.62);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
  .spin {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 29.75px;
    height: 29.75px;
    border-radius: 50%;
    border: 2.62px solid rgba(255, 255, 255, 0.5);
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
  .ptitle,
  .pcreator {
    border: 0;
    outline: 0;
    background: none;
    padding: 0;
    width: 100%;
  }
  .ptitle {
    font-size: 16.19px;
    font-weight: 600;
    line-height: 21px;
    height: 52.5px;
    resize: none;
    margin-top: -0.5px;
  }
  .pcreator {
    font-size: 13.65px;
    line-height: 19.25px;
    color: var(--muted);
    font-weight: 500;
    margin-top: 2.19px;
  }
  .custom {
    display: flex;
    align-items: center;
    gap: 7px;
    font-weight: 600;
    font-size: 12.6px;
    line-height: 17.5px;
    color: var(--ink-3);
    margin-top: 8.31px;
    align-self: flex-start;
  }
  .chip.big {
    height: 37.98px;
    padding: 0 17.06px;
    font-size: 14.09px;
    font-weight: 600;
  }
  .cats {
    display: flex;
    flex-wrap: wrap;
    gap: 8.14px 7.52px;
  }
  .cchip {
    height: 37.98px;
    padding: 0 17.06px;
    border-radius: 999px;
    font-weight: 600;
    font-size: 14.09px;
    display: inline-flex;
    align-items: center;
    gap: 5.25px;
  }
  .cchip.on {
    box-shadow: 0 0 0 2.19px var(--bg), 0 0 0 3.94px var(--ink);
  }
  .cats {
    margin-top: -1.75px;
  }
  textarea.field {
    border-radius: 24.5px;
    min-height: 77px;
    padding: 14.88px 18.38px;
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
    gap: 5.51px;
  }
  .tag {
    height: 31.68px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    padding: 0 9.28px 0 13.12px;
    font-weight: 600;
    font-size: 13.12px;
  }
  .tag button {
    display: grid;
    margin-left: 7.88px;
    opacity: 0.55;
  }
  .tagin {
    height: 31.68px;
    width: 91px;
    border-radius: 999px;
    border: 0;
    outline: 0;
    background: var(--field);
    padding: 0 14px;
    font-size: 13.3px;
    font-weight: 500;
  }
  .tagin::placeholder {
    color: var(--muted);
  }
  .wide {
    width: 100%;
    height: 57.49px;
    margin-top: 26.25px;
    font-size: 16.19px;
    font-weight: 650;
    justify-content: space-between;
    padding: 0 9.97px 0 24.15px;
  }
  .dot {
    width: 39.46px;
    height: 39.46px;
    border-radius: 50%;
    background: var(--lime);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
</style>
