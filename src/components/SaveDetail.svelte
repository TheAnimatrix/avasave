<script lang="ts">
  import { lib, categoryOf, deleteSave, updateSave } from '../lib/store.svelte';
  import { confirm, openSheet, popPage, setTab, nav, toast } from '../lib/nav.svelte';
  import { TYPE_LABEL } from '../lib/types';
  import { fmtDate, fmtDateTime, inkOn, stripeBg, tint, uid } from '../lib/util';
  import { tagColor } from '../lib/tags';
  import { openOriginal } from '../lib/open';
  import { cancelReminder } from '../lib/notify';
  import { slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { reducedMotion } from '../lib/motion';
  import { deleteSharedFile, openSharedFile } from '../lib/shareIntent';
  import Icon from './Icon.svelte';
  import CatChips from './CatChips.svelte';

  let { id }: { id: string } = $props();
  const save = $derived(lib.saves.find((s) => s.id === id));
  const cat = $derived(categoryOf(save));
  const color = $derived(cat?.color ?? '#c9c7d1');
  const video = $derived(!!save && ['reel', 'tiktok', 'video'].includes(save.type));

  let comment = $state('');
  let addingTag = $state(false);
  let newTag = $state('');
  let addingTopic = $state(false);
  let newTopic = $state('');
  let editingTitle = $state(false);
  let coverFailed = $state(false);
  let picking = $state(false);

  function moveTo(cid: string) {
    if (save && save.categoryId !== cid) updateSave(save.id, { categoryId: cid });
    picking = false;
  }

  /** a shared photo or video opens from the phone; a link opens in its app */
  function openIt() {
    if (!save) return;
    if (save.file) openSharedFile(save.file, save.fileMime);
    else openOriginal(save.url);
  }

  function del() {
    if (!save) return;
    const s = save;
    confirm({
      title: 'Delete this save?',
      body: 'It will be gone from this phone. This cannot be undone.',
      actions: [
        { label: 'Cancel', style: 'plain' },
        {
          label: 'Delete',
          style: 'danger',
          run: async () => {
            await cancelReminder(s.reminderId);
            popPage();
            deleteSave(s.id);
            deleteSharedFile(s.file);
            toast('Deleted');
          },
        },
      ],
    });
  }

  function addComment() {
    const t = comment.trim();
    if (!t || !save) return;
    updateSave(save.id, { notes: [...save.notes, { id: uid(), text: t, at: Date.now() }] });
    comment = '';
  }

  function removeNote(nid: string) {
    if (!save) return;
    updateSave(save.id, { notes: save.notes.filter((n) => n.id !== nid) });
  }

  function commitTag() {
    const t = newTag.trim().toLowerCase().replace(/^#/, '');
    if (t && save && !save.tags.includes(t)) updateSave(save.id, { tags: [...save.tags, t] });
    newTag = '';
    addingTag = false;
  }

  function commitTopic() {
    const t = newTopic.trim();
    if (t && save && !save.subtopics.includes(t)) updateSave(save.id, { subtopics: [...save.subtopics, t] });
    newTopic = '';
    addingTopic = false;
  }

  function dropTopic(t: string) {
    if (!save) return;
    const s = save;
    confirm({
      title: `Remove “${t}”?`,
      body: 'Sub-topics are short labels inside a category, like Knee or Hip.',
      actions: [
        { label: 'Keep', style: 'plain' },
        { label: 'Remove', style: 'danger', run: () => updateSave(s.id, { subtopics: s.subtopics.filter((x) => x !== t) }) },
      ],
    });
  }

  function tagSearch(t: string) {
    nav.search.tag = t;
    nav.search.q = '';
    setTab('search');
  }

  function focus(el: HTMLElement) {
    setTimeout(() => el.focus(), 30);
  }

  function clearReminder() {
    if (!save) return;
    cancelReminder(save.reminderId);
    updateSave(save.id, { remindAt: null });
  }

  const remindLabel = $derived(
    save?.remindAt ? (save.remindAt > Date.now() ? 'On ' + fmtDateTime(save.remindAt) : 'Was set for ' + fmtDateTime(save.remindAt)) : '',
  );
</script>

{#if save}
  <div class="screen detail" style="background-attachment:local;background-image:linear-gradient(180deg, {tint(color, 0.83)} 0, {tint(color, 0.9)} 262.5px, var(--bg) 525px)">
    <div class="top">
      <button class="round-btn" aria-label="Back" onclick={popPage}><Icon name="back" size={21} stroke={2.1} /></button>
      <div class="right">
        <button
          class="round-btn"
          class:fav={save.favorite}
          aria-label={save.favorite ? 'Remove from favorites' : 'Add to favorites'}
          onclick={() => updateSave(save.id, { favorite: !save.favorite })}
        >
          <Icon name="heart" size={21} stroke={2.1} fill={save.favorite ? 'currentColor' : 'none'} />
        </button>
        <button class="round-btn trash" aria-label="Delete" onclick={del}><Icon name="trash" size={19.25} /></button>
      </div>
    </div>

    <button class="cover" style={save.cover && !coverFailed ? 'background-color:' + color : stripeBg(color, 'soft')} onclick={openIt}>
      {#if save.cover && !coverFailed}
        <img src={save.cover} alt="" onerror={() => (coverFailed = true)} />
      {/if}
      {#if video}
        <span class="play"><Icon name="play" size={29.75} /></span>
      {:else if !save.cover || coverFailed}
        <span class="play light"><Icon name="arrowUpRight" size={26.25} stroke={2.4} /></span>
      {/if}
    </button>

    <div class="pills">
      <button
        class="cat"
        class:open={picking}
        aria-expanded={picking}
        style="background:{cat ? color : '#fff'};color:{cat ? inkOn(color) : 'var(--muted)'}"
        onclick={() => (picking = !picking)}
      >
        {cat?.name ?? 'No category'} <span class="tri"></span>
      </button>
      <button class="typ" onclick={() => openSheet({ kind: 'pickType', saveId: save.id })}>{TYPE_LABEL[save.type]}</button>
      <span class="when">Saved {fmtDate(save.createdAt)}</span>
    </div>

    {#if picking}
      <div class="picker card" transition:slide={{ duration: reducedMotion() ? 0 : 220, easing: cubicOut }}>
        <CatChips categories={lib.categories} current={save.categoryId} onpick={moveTo} />
      </div>
    {/if}

    {#if editingTitle}
      <textarea
        class="title-edit"
        rows="4"
        value={save.title}
        use:focus
        onblur={(e) => {
          updateSave(save.id, { title: (e.currentTarget as HTMLTextAreaElement).value.trim() });
          editingTitle = false;
        }}
      ></textarea>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <h1 class="title" onclick={() => (editingTitle = true)}>{save.title || 'Untitled'}</h1>
    {/if}
    <div class="src">{[save.source || 'Link', save.creator].filter(Boolean).join(' · ')}</div>

    <button class="view" onclick={openIt} disabled={!save.url && !save.file}>
      <span>{save.file ? (save.fileMime?.startsWith('video/') ? 'Open video' : 'Open photo') : 'View original'}</span>
      <span class="go"><Icon name="external" size={17.5} stroke={2.2} /></span>
    </button>

    <div class="topics">
      {#each save.subtopics as t (t)}
        <button class="topic" style="background:{color};color:{inkOn(color)}" onclick={() => dropTopic(t)}>{t}</button>
      {/each}
      {#if addingTopic}
        <input class="mini" placeholder="Sub-topic" bind:value={newTopic} use:focus onblur={commitTopic} onkeydown={(e) => e.key === 'Enter' && commitTopic()} />
      {:else}
        <button class="topic add" aria-label="Add sub-topic" onclick={() => (addingTopic = true)}><Icon name="plus" size={14.88} stroke={2.4} /></button>
      {/if}
    </div>

    <div class="label">Tags</div>
    <div class="tags">
      {#each save.tags as t (t)}
        {@const c = tagColor(t)}
        <span class="tag" style="background:{c.bg};color:{c.fg}">
          <button class="tname" onclick={() => tagSearch(t)}>{t}</button>
          <button class="tx" aria-label="Remove tag {t}" onclick={() => updateSave(save.id, { tags: save.tags.filter((x) => x !== t) })}>
            <Icon name="x" size={14} stroke={2} />
          </button>
        </span>
      {/each}
      {#if addingTag}
        <input class="mini" placeholder="tag" bind:value={newTag} use:focus onblur={commitTag} onkeydown={(e) => e.key === 'Enter' && commitTag()} />
      {:else}
        <button class="tag plus" onclick={() => (addingTag = true)}><Icon name="plus" size={15.75} stroke={2} /> Tag</button>
      {/if}
    </div>
    <p class="hint">Tap a tag in Search to see everything with it.</p>

    <div class="remind card">
      <span class="bell"><Icon name="bell" size={19.25} stroke={2} /></span>
      <div class="rtext">
        <b>Remind me</b>
        <span>{remindLabel || 'Get a nudge to come back to this'}</span>
      </div>
      {#if save.remindAt}
        <button class="set ghost" onclick={clearReminder}>Clear</button>
      {/if}
      <button class="set" onclick={() => openSheet({ kind: 'remind', saveId: save.id })}>{save.remindAt ? 'Change' : 'Set'}</button>
    </div>

    {#if save.place}
      <div class="place">
        <Icon name="pin" size={17.5} />
        <button class="pname" onclick={() => setTab('map')}>{save.place.name}</button>
        <button class="pedit" onclick={() => openSheet({ kind: 'place', saveId: save.id })}>Change</button>
        <button class="pedit" aria-label="Remove place" onclick={() => updateSave(save.id, { place: null })}><Icon name="x" size={14} /></button>
      </div>
    {:else}
      <button class="place add" onclick={() => openSheet({ kind: 'place', saveId: save.id })}>
        <Icon name="pin" size={17.5} stroke={2} /> Add place
      </button>
    {/if}

    <div class="label notes-label">Notes to future you</div>
    {#each save.notes as n (n.id)}
      <div class="note card">
        <p>{n.text}</p>
        <div class="nmeta">
          <span>{fmtDateTime(n.at)}</span>
          <button aria-label="Delete note" onclick={() => removeNote(n.id)}><Icon name="x" size={13.12} /></button>
        </div>
      </div>
    {/each}
    <div class="comment card">
      <input placeholder="Add a comment…" bind:value={comment} enterkeyhint="send" onkeydown={(e) => e.key === 'Enter' && addComment()} />
      <button class="send" class:ready={comment.trim()} aria-label="Add note" onclick={addComment}><Icon name="arrowRight" size={19.25} stroke={2} /></button>
    </div>
    <p class="hint why">Why you saved it, what you tried, how it went.</p>
  </div>
{/if}

<style>
  .detail {
    padding-top: calc(var(--safe-top) + 0.25px);
    /* no floating bar on this page, so only the gesture area needs room */
    padding-bottom: calc(var(--safe-bottom) + 24px);
  }
  .top {
    display: flex;
    justify-content: space-between;
    margin: 0 -3.76px;
  }
  .right {
    display: flex;
    gap: 8.49px;
  }
  .round-btn {
    width: 43.49px;
    height: 43.49px;
    box-shadow: 0 3.5px 14px rgba(20, 19, 25, 0.05);
  }
  .fav {
    color: #e5484d;
  }
  .trash {
    color: var(--danger);
  }
  .cover {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 365.7 / 310.5;
    border-radius: 29.75px;
    overflow: hidden;
    margin: 10.15px 0 20.65px;
    box-shadow: 0 14px 29.75px rgba(20, 19, 25, 0.1);
  }
  .cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .play {
    position: relative;
    width: 68.25px;
    height: 68.25px;
    border-radius: 50%;
    background: rgba(20, 19, 25, 0.22);
    color: #fff;
    display: grid;
    place-items: center;
    padding-left: 4.38px;
  }
  .play :global(svg) {
    width: 38.5px;
    height: 38.5px;
  }
  .play.light {
    background: rgba(255, 255, 255, 0.55);
    color: var(--ink);
    padding: 0;
  }
  .play.light :global(svg) {
    width: 26.25px;
    height: 26.25px;
  }
  .pills {
    display: flex;
    align-items: center;
    gap: 9.1px;
    flex-wrap: wrap;
  }
  .cat,
  .typ {
    height: 35.52px;
    border-radius: 999px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
  }
  .cat {
    padding: 0 18.03px 0 16.28px;
    font-size: 13.83px;
    gap: 7.88px;
  }
  .picker {
    margin-top: 13px;
    padding: 12px;
    border-radius: 24px;
  }
  .tri {
    transition: transform 0.2s;
    width: 0;
    height: 0;
    border-left: 2.89px solid transparent;
    border-right: 2.89px solid transparent;
    border-top: 4.73px solid currentColor;
    margin-top: 1px;
  }
  .cat.open .tri {
    transform: rotate(180deg);
  }
  .typ {
    background: #fff;
    padding: 0 14.88px;
    font-size: 13.12px;
    color: var(--ink-3);
  }
  .when {
    color: var(--faint);
    font-weight: 500;
    font-size: 13.12px;
  }
  .title {
    font-size: 24.5px;
    line-height: 28.96px;
    font-weight: 800;
    letter-spacing: -0.006em;
    margin: 15.05px 0 0;
    overflow-wrap: anywhere;
  }
  .title-edit {
    width: 100%;
    font-size: 21px;
    font-weight: 700;
    line-height: 1.3;
    border: 0;
    outline: 0;
    border-radius: 17.5px;
    padding: 12.25px 14px;
    margin: 14.88px 0 0;
    background: #fff;
    resize: none;
  }
  .src {
    color: var(--muted);
    font-weight: 500;
    font-size: 14.7px;
    line-height: 20.56px;
    margin-top: 10.59px;
  }
  .view {
    width: 100%;
    height: 57.49px;
    margin: 21.61px 0 12.25px;
    background: var(--ink);
    color: #fff;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 9.97px 0 24.15px;
    font-size: 16.19px;
    font-weight: 650;
  }
  .view:disabled {
    opacity: 0.4;
  }
  .go {
    width: 39.46px;
    height: 39.46px;
    border-radius: 50%;
    background: var(--lime);
    color: var(--ink);
    display: grid;
    place-items: center;
  }
  .topics,
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5.51px;
  }
  .topic {
    height: 32.46px;
    padding: 0 12.86px;
    border-radius: 999px;
    font-weight: 600;
    font-size: 13.12px;
    display: inline-flex;
    align-items: center;
  }
  .topic.add {
    background: transparent;
    box-shadow: inset 0 0 0 1.5px var(--line);
    color: var(--faint);
    width: 32.46px;
    padding: 0;
    justify-content: center;
  }
  .detail :global(.label) {
    margin: 25.55px 4.38px 13.3px;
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
  .tag .tname {
    font-weight: 600;
  }
  .tx {
    display: grid;
    margin-left: 7.88px;
    opacity: 0.55;
  }
  .tag.plus {
    background: var(--field);
    color: var(--muted);
    padding: 0 10.15px 0 11.99px;
    gap: 3.24px;
    font-weight: 500;
  }
  .mini {
    height: 31.68px;
    width: 113.75px;
    border-radius: 999px;
    border: 0;
    outline: 1.75px solid var(--ink);
    padding: 0 14px;
    font-size: 13.3px;
    background: #fff;
  }
  .hint {
    color: var(--faint);
    font-size: 12.08px;
    line-height: 16.89px;
    font-weight: 500;
    margin: 8.14px 4.38px 0;
  }
  .remind {
    display: flex;
    align-items: center;
    gap: 12.95px;
    min-height: 84px;
    padding: 12.25px 11.99px 12.25px 15.92px;
    margin-top: 25.29px;
    border-radius: 26.25px;
  }
  .bell {
    width: 39.99px;
    height: 39.99px;
    border-radius: 50%;
    background: var(--field);
    display: grid;
    place-items: center;
    flex: none;
  }
  .rtext {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1.75px;
    min-width: 0;
  }
  .rtext b {
    font-size: 15.14px;
    line-height: 19.25px;
    font-weight: 700;
  }
  .rtext span {
    color: var(--muted);
    font-size: 12.6px;
    line-height: 18.64px;
    font-weight: 500;
  }
  .set {
    height: 35.79px;
    padding: 0 14px;
    min-width: 53.99px;
    border-radius: 999px;
    background: var(--ink);
    color: #fff;
    font-weight: 700;
    font-size: 14.44px;
    flex: none;
  }
  .set.ghost {
    background: var(--field);
    color: var(--ink);
    padding: 0 12.25px;
    min-width: 0;
  }
  .place {
    display: flex;
    align-items: center;
    gap: 7.35px;
    margin: 19.25px 0 0 7px;
    color: var(--ink-2);
    font-weight: 600;
    font-size: 13.12px;
    line-height: 18.38px;
  }
  .place.add {
    color: var(--muted);
  }
  .place :global(svg) {
    flex: none;
  }
  .pname {
    flex: 1;
    text-align: left;
    font-weight: 650;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pedit {
    color: var(--muted);
    font-size: 13.12px;
    display: grid;
  }
  .notes-label {
    margin-top: 42.88px !important;
    margin-bottom: 15.92px !important;
  }
  .note {
    padding: 14px 17.5px 10.5px 20.12px;
    margin-bottom: 8.75px;
    border-radius: 22.75px;
  }
  .note p {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    white-space: pre-wrap;
    user-select: text;
    -webkit-user-select: text;
  }
  .nmeta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: var(--faint);
    font-size: 11.81px;
    margin-top: 5.25px;
  }
  .nmeta button {
    display: grid;
    padding: 3.5px;
  }
  .comment {
    display: flex;
    align-items: center;
    height: 59.5px;
    padding: 0 8.31px 0 20.12px;
    border-radius: 999px;
  }
  .comment input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-size: 15.14px;
    font-weight: 500;
    padding: 0;
  }
  .send {
    width: 43.49px;
    height: 43.49px;
    border-radius: 50%;
    background: var(--lime-soft);
    color: #9fa297;
    display: grid;
    place-items: center;
    transition: background 0.2s, color 0.2s;
  }
  .send.ready {
    background: var(--lime);
    color: var(--ink);
  }
  .why {
    font-size: 14px;
    line-height: 19.69px;
    margin-top: 12.34px;
  }
</style>
