<script lang="ts">
  import { lib, getSave, updateSave } from '../lib/store.svelte';
  import { closeSheet, openSheet } from '../lib/nav.svelte';
  import { TYPE_LABEL, type SaveType } from '../lib/types';
  import { inkOn } from '../lib/util';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let { saveId, what }: { saveId: string; what: 'category' | 'type' } = $props();
  const save = $derived(getSave(saveId));

  function pickCat(id: string | null) {
    updateSave(saveId, { categoryId: id });
    closeSheet();
  }
  function pickType(t: SaveType) {
    updateSave(saveId, { type: t });
    closeSheet();
  }
</script>

<Sheet title={what === 'category' ? 'Move to' : 'Type'}>
  <div class="list">
    {#if what === 'category'}
      {#each lib.categories as c (c.id)}
        <button class="opt" onclick={() => pickCat(c.id)}>
          <span class="dot" style="background:{c.color};color:{inkOn(c.color)}">{c.name.charAt(0)}</span>
          <span class="nm">{c.name}</span>
          {#if save?.categoryId === c.id}<Icon name="check" size={19.25} stroke={2.4} />{/if}
        </button>
      {/each}
      <button class="opt" onclick={() => pickCat(null)}>
        <span class="dot none"></span>
        <span class="nm">No category</span>
        {#if save && !save.categoryId}<Icon name="check" size={19.25} stroke={2.4} />{/if}
      </button>
      <button class="opt muted" onclick={() => openSheet({ kind: 'category' })}>
        <span class="dot none"><Icon name="plus" size={15.75} /></span>
        <span class="nm">New category</span>
      </button>
    {:else}
      {#each Object.entries(TYPE_LABEL) as [id, label]}
        <button class="opt" onclick={() => pickType(id as SaveType)}>
          <span class="nm">{label}</span>
          {#if save?.type === id}<Icon name="check" size={19.25} stroke={2.4} />{/if}
        </button>
      {/each}
    {/if}
  </div>
</Sheet>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 12.25px 0 calc(var(--safe-bottom) + 8.75px);
  }
  .opt {
    display: flex;
    align-items: center;
    gap: 12.25px;
    height: 54.25px;
    padding: 0 15.75px 0 10.5px;
    background: #fff;
    border-radius: 19.25px;
    text-align: left;
    font-weight: 600;
    font-size: 14.88px;
  }
  .nm {
    flex: 1;
    padding-left: 5.25px;
  }
  .dot {
    width: 35px;
    height: 35px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-weight: 800;
  }
  .dot.none {
    background: var(--field);
    color: var(--muted);
  }
  .muted {
    color: var(--muted);
  }
</style>
