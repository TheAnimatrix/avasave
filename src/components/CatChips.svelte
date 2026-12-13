<script lang="ts">
  // A wrapped grid of category chips, each in its own color. The current one is drawn dark.
  import type { Category } from '../lib/types';
  import { inkOn, shade } from '../lib/util';

  let {
    categories,
    current = null,
    first = [],
    onpick,
  }: { categories: Category[]; current?: string | null; first?: string[]; onpick: (id: string) => void } = $props();

  // suggested categories come first, in the order given; the rest keep their usual order
  const list = $derived([
    ...first.map((id) => categories.find((c) => c.id === id)).filter((c): c is Category => !!c),
    ...categories.filter((c) => !first.includes(c.id)),
  ]);
</script>

<div class="chips">
  {#each list as c (c.id)}
    {@const on = c.id === current}
    <button
      class="chip"
      class:on
      aria-pressed={on}
      style="background:{on ? shade(c.color, 0.85) : c.color};color:{on ? '#fff' : inkOn(c.color)}"
      onclick={() => onpick(c.id)}
    >
      {c.name}
    </button>
  {/each}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 8.5px;
  }
  .chip {
    height: 35.6px;
    padding: 0 16px;
    border-radius: 999px;
    font-weight: 600;
    font-size: 14px;
    display: inline-flex;
    align-items: center;
    transition:
      background-color 0.18s,
      color 0.18s,
      transform 0.12s;
  }
  .chip:active {
    transform: scale(0.96);
  }
</style>
