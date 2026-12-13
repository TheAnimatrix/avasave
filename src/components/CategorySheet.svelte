<script lang="ts">
  import { untrack } from 'svelte';
  import { lib, addCategory, updateCategory, deleteCategory, savesIn, PALETTE } from '../lib/store.svelte';
  import { closeSheet, confirm, nav, popPage, toast } from '../lib/nav.svelte';
  import { inkOn } from '../lib/util';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let { id }: { id?: string } = $props();
  const existing = untrack(() => (id ? lib.categories.find((c) => c.id === id) : undefined));
  let name = $state(existing?.name ?? '');
  const used = new Set(lib.categories.map((c) => c.color));
  let color = $state(existing?.color ?? PALETTE.find((p) => !used.has(p)) ?? PALETTE[0]);
  const taken = $derived(lib.categories.some((c) => c.id !== id && c.name.trim().toLowerCase() === name.trim().toLowerCase()));

  function done() {
    const n = name.trim();
    if (!n || taken) return;
    if (existing) updateCategory(existing.id, { name: n, color });
    else addCategory(n, color);
    closeSheet();
    toast(existing ? 'Category updated' : `“${n}” added`);
  }

  function remove() {
    if (!existing) return;
    const count = savesIn(existing.id).length;
    confirm({
      title: `Delete “${existing.name}”?`,
      body: count ? `The ${count} ${count === 1 ? 'save' : 'saves'} in it stay in your library, without a category.` : 'It has no saves.',
      actions: [
        { label: 'Cancel', style: 'plain' },
        {
          label: 'Delete',
          style: 'danger',
          run: () => {
            closeSheet();
            if (nav.stack.at(-1)?.kind === 'category') popPage();
            deleteCategory(existing.id);
            toast('Category deleted');
          },
        },
      ],
    });
  }
</script>

<Sheet title={existing ? 'Edit category' : 'New category'}>
  <div class="preview" style="background:{color};color:{inkOn(color)}">
    <div class="n">{existing ? savesIn(existing.id).length : 0}</div>
    <div class="nm">{name.trim() || 'Name'}</div>
  </div>

  <div class="label">Name</div>
  <input class="field" placeholder="e.g. Gift ideas" maxlength="40" bind:value={name} onkeydown={(e) => e.key === 'Enter' && done()} />
  {#if taken}<p class="warn">You already have a category with this name.</p>{/if}

  <div class="label">Color</div>
  <div class="colors">
    {#each PALETTE as p}
      <button class="sw" class:on={color === p} style="background:{p}" aria-label="Color {p}" onclick={() => (color = p)}>
        {#if color === p}<Icon name="check" size={17.5} stroke={2.8} />{/if}
      </button>
    {/each}
    <label class="sw custom" aria-label="Any color">
      <input type="color" bind:value={color} />
      <Icon name="plus" size={17.5} />
    </label>
  </div>

  {#if existing}
    <button class="del" onclick={remove}><Icon name="trash" size={16.62} /> Delete category</button>
  {/if}

  {#snippet footer()}
    <button class="btn dark full" disabled={!name.trim() || taken} onclick={done}>{existing ? 'Save changes' : 'Add category'}</button>
  {/snippet}
</Sheet>

<style>
  .preview {
    width: 140px;
    border-radius: 26.25px;
    padding: 15.75px;
    margin-top: 10.5px;
  }
  .n {
    font-size: 38.5px;
    font-weight: 800;
    line-height: 1;
  }
  .nm {
    font-size: 16.62px;
    font-weight: 650;
    margin-top: 5.25px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .warn {
    color: var(--danger);
    font-size: 12.69px;
    margin: 7px 5.25px 0;
  }
  .colors {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(43.75px, 1fr));
    gap: 10.5px;
  }
  .sw {
    aspect-ratio: 1;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: rgba(20, 19, 25, 0.8);
  }
  .sw.on {
    box-shadow: 0 0 0 2.62px var(--bg), 0 0 0 4.38px var(--ink);
  }
  .custom {
    position: relative;
    background: conic-gradient(#ff7e7e, #ffd23f, #9ed24c, #00cdff, #cfa2ff, #ff7eb6, #ff7e7e);
    overflow: hidden;
    cursor: pointer;
  }
  .custom input {
    position: absolute;
    inset: 0;
    opacity: 0;
    width: 100%;
    height: 100%;
  }
  .del {
    margin-top: 24.5px;
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--danger);
    font-weight: 650;
    font-size: 14px;
    padding: 7px 3.5px;
  }
  .full {
    width: 100%;
  }
</style>
