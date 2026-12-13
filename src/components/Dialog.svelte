<script lang="ts">
  import { fade, scale } from 'svelte/transition';
  import { nav } from '../lib/nav.svelte';

  const d = $derived(nav.dialog!);
  async function act(run?: () => void | Promise<void>) {
    const before = nav.dialog;
    nav.dialog = null;
    await run?.();
    void before;
  }
</script>

<div class="back" transition:fade={{ duration: 150 }} onclick={() => (nav.dialog = null)} role="presentation"></div>
<div class="box" role="alertdialog" aria-modal="true" transition:scale={{ start: 0.94, duration: 180 }}>
  <h3>{d.title}</h3>
  {#if d.body}<p>{d.body}</p>{/if}
  <div class="acts" class:stack={d.actions.length > 2}>
    {#each d.actions as a}
      <button class="btn {a.style === 'danger' ? 'danger' : a.style === 'primary' ? 'dark' : 'light'}" onclick={() => act(a.run)}>{a.label}</button>
    {/each}
  </div>
</div>

<style>
  .back {
    position: absolute;
    inset: 0;
    background: rgba(20, 19, 25, 0.4);
    z-index: 50;
  }
  .box {
    position: absolute;
    left: 19.25px;
    right: 19.25px;
    top: 50%;
    translate: 0 -50%;
    z-index: 51;
    background: #fff;
    border-radius: 28px;
    padding: 22.75px 19.25px 17.5px;
    box-shadow: var(--shadow-strong);
  }
  h3 {
    margin: 0 3.5px 8.75px;
    font-size: 19.25px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  p {
    margin: 0 3.5px 17.5px;
    color: var(--ink-2);
    line-height: 1.5;
    font-size: 14px;
    white-space: pre-line;
  }
  .acts {
    display: flex;
    gap: 8.75px;
  }
  .acts .btn {
    flex: 1;
    height: 47.25px;
  }
  .acts.stack {
    flex-direction: column;
  }
  .danger {
    background: #fde4e1;
    color: var(--danger);
  }
</style>
