<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { closeSheet } from '../lib/nav.svelte';
  import Icon from './Icon.svelte';

  let { title, children, footer, tall = false }: { title: string; children: Snippet; footer?: Snippet; tall?: boolean } = $props();

  // drag the handle or the title row down to close
  let dy = $state(0);
  let startY = 0;
  let dragging = false;
  function down(e: PointerEvent) {
    if ((e.target as HTMLElement).closest('button')) return;
    dragging = true;
    startY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (dragging) dy = Math.max(0, e.clientY - startY);
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    if (dy > 110) closeSheet();
    dy = 0;
  }
</script>

<div class="backdrop" transition:fade={{ duration: 200 }} onclick={closeSheet} role="presentation"></div>
<div class="sheet" class:tall class:dragging={dy > 0} style="transform:translateY({dy}px)" transition:fly={{ y: 700, duration: 320, easing: cubicOut, opacity: 1 }}>
  <div class="top" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} role="presentation">
    <div class="grab"><span></span></div>
    <div class="head">
      <h2>{title}</h2>
      <button class="close" aria-label="Close" onclick={closeSheet}><Icon name="x" size={19.25} stroke={2.1} /></button>
    </div>
  </div>
  <div class="body" class:nofoot={!footer}>
    {@render children()}
  </div>
  {#if footer}
    <div class="foot">{@render footer()}</div>
  {/if}
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    background: rgba(20, 19, 25, 0.3);
    z-index: 40;
  }
  .sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    max-height: calc(100% - var(--safe-top) - 7.25px);
    background: var(--bg);
    border-radius: 31.5px 31.5px 0 0;
    z-index: 41;
    display: flex;
    flex-direction: column;
    box-shadow: 0 -8.75px 35px rgba(20, 19, 25, 0.1);
  }
  .sheet.tall {
    height: calc(100% - var(--safe-top) - 7.25px);
  }
  .top {
    flex: none;
    touch-action: none;
  }
  .grab {
    height: 24.5px;
    padding-top: 11.99px;
    display: flex;
    justify-content: center;
  }
  .grab span {
    width: 39.99px;
    height: 6.04px;
    border-radius: 3.5px;
    background: #d9d8de;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10.5px;
    padding: 9.45px 19.95px 0 var(--pad);
  }
  h2 {
    margin: 0;
    font-size: 23.28px;
    line-height: 26.69px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .close {
    width: 39.99px;
    height: 39.99px;
    border-radius: 50%;
    background: #fff;
    display: grid;
    place-items: center;
    flex: none;
  }
  .body {
    overflow-y: auto;
    padding: 0 var(--pad) 21px;
    flex: 1;
    min-height: 0;
    scrollbar-width: none;
  }
  .body.nofoot {
    padding-bottom: calc(var(--safe-bottom) + 21px);
  }
  .body::-webkit-scrollbar {
    display: none;
  }
  .foot {
    flex: none;
    padding: 10.5px var(--pad) calc(var(--safe-bottom) + 14px);
    background: var(--bg);
    box-shadow: 0 -10.5px 15.75px -5.25px var(--bg);
  }
  .body :global(.label) {
    margin: 21px 4.38px 9.97px;
  }
</style>
