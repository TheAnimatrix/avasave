<script lang="ts">
  import type { Save } from '../lib/types';
  import { categoryOf } from '../lib/store.svelte';
  import { stripeBg } from '../lib/util';
  import Icon from './Icon.svelte';

  let {
    save,
    size = 68.25,
    height = 0,
    radius = 19.25,
    play = true,
    color = '',
    stripes = 'soft',
  }: { save: Save | null; size?: number; height?: number; radius?: number; play?: boolean; color?: string; stripes?: 'deep' | 'soft' } = $props();

  let failed = $state(false);
  const bg = $derived(color || categoryOf(save)?.color || '#c9c7d1');
  const video = $derived(!!save && ['reel', 'tiktok', 'video'].includes(save.type));
  const h = $derived(height || size);
  const showImg = $derived(!!save?.cover && !failed);
  const p = $derived(Math.round(Math.min(size, h) * 0.31));
</script>

<div class="thumb" style="width:{size}px;height:{h}px;border-radius:{radius}px;{showImg ? 'background-color:' + bg : stripeBg(bg, stripes)}">
  {#if showImg}
    <img src={save!.cover} alt="" loading="lazy" decoding="async" onerror={() => (failed = true)} />
  {/if}
  {#if play && video && showImg}
    <span class="play" style="width:{p}px;height:{p}px"><Icon name="play" size={Math.round(p * 0.55)} /></span>
  {/if}
</div>

<style>
  .thumb {
    position: relative;
    overflow: hidden;
    flex: none;
    display: grid;
    place-items: center;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .play {
    position: relative;
    border-radius: 50%;
    background: rgba(20, 19, 25, 0.32);
    color: #fff;
    display: grid;
    place-items: center;
    padding-left: 1.75px;
  }
</style>
