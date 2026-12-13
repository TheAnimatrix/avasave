<script lang="ts">
  import { lib } from '../lib/store.svelte';
  import { closeSheet } from '../lib/nav.svelte';
  import { hurtTopics, hurtSaves } from '../lib/picks';
  import Sheet from './Sheet.svelte';
  import SaveCard from './SaveCard.svelte';

  // body-part sub-topics with how many saves each has; tap one to see only those
  const topics = $derived(hurtTopics(lib.saves, lib.categories));
  let topic = $state('');
  const all = $derived(hurtSaves(lib.saves, topics));
  const shown = $derived(topic ? hurtSaves(lib.saves, topics, topic) : all);
</script>

<Sheet title="What hurts?" tall={all.length > 3}>
  <div class="hscroll parts">
    <button class="chip" class:active={!topic} onclick={() => (topic = '')}>All <span class="c">{all.length}</span></button>
    {#each topics as t (t.topic)}
      <button class="chip" class:active={topic === t.topic} onclick={() => (topic = topic === t.topic ? '' : t.topic)}>
        {t.topic} <span class="c">{t.count}</span>
      </button>
    {/each}
  </div>
  <div class="list" onclick={closeSheet} role="presentation">
    {#each shown as s (s.id)}
      <SaveCard save={s} />
    {/each}
  </div>
</Sheet>

<style>
  .parts {
    margin-top: 14px;
    margin-bottom: 14px;
  }
  .c {
    color: var(--muted);
    margin-left: 2px;
  }
  .chip.active .c {
    color: rgba(255, 255, 255, 0.7);
  }
  .list {
    padding-bottom: 4px;
  }
</style>
