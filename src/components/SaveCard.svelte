<script lang="ts">
  import type { Save } from '../lib/types';
  import { categoryOf } from '../lib/store.svelte';
  import { openPage } from '../lib/nav.svelte';
  import { inkOn, timeAgo } from '../lib/util';
  import Thumb from './Thumb.svelte';

  let { save, wide = false }: { save: Save; wide?: boolean } = $props();
  const cat = $derived(categoryOf(save));
  const meta = $derived([save.source || 'Link', save.creator, timeAgo(save.createdAt)].filter(Boolean).join(' · '));
</script>

<button class="row card" class:wide onclick={() => openPage({ kind: 'save', id: save.id })}>
  <Thumb {save} size={68.25} radius={19.25} />
  <div class="body">
    {#if cat}
      <span class="pill" style="background:{cat.color};color:{inkOn(cat.color)}">{cat.name}</span>
    {/if}
    <div class="title clamp2">{save.title || save.url || 'Untitled'}</div>
    <div class="meta">{meta}</div>
  </div>
</button>

<style>
  .row {
    display: flex;
    gap: 14.44px;
    align-items: center;
    width: 100%;
    min-height: 111.12px;
    text-align: left;
    padding: 13.12px 15.75px 11.38px 9.97px;
    margin-bottom: 9.62px;
  }
  .row.wide {
    width: calc(100% + 8.05px);
    margin-left: -4.02px;
  }
  .body {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .pill {
    margin-bottom: 4.2px;
    /* long category names end with … instead of running past the card */
    display: block;
    max-width: 100%;
    line-height: 21px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .title {
    font-size: 14.88px;
    line-height: 20.47px;
    font-weight: 600;
    letter-spacing: -0.005em;
  }
  .meta {
    margin-top: 2.62px;
    font-size: 12.69px;
    line-height: 17.5px;
    color: var(--muted);
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
</style>
