<script lang="ts">
  import { lib } from '../lib/store.svelte';
  import Icon from './Icon.svelte';
  import SaveCard from './SaveCard.svelte';

  const favs = $derived(lib.saves.filter((s) => s.favorite).sort((a, b) => b.updatedAt - a.updatedAt));
</script>

<div class="screen">
  <h1 class="page-title">Favorites</h1>
  <p class="page-sub">The ones you keep coming back to.</p>

  {#each favs as s (s.id)}
    <SaveCard save={s} wide />
  {:else}
    <div class="empty pink">
      <div class="icon-circle"><Icon name="heart" size={23.62} stroke={2} /></div>
      <h3>No favorites yet</h3>
      <p>Tap the heart on any save and it lands here.</p>
    </div>
  {/each}
</div>

<style>
  .pink {
    background: #fecfc7;
    margin: 9.28px -4.02px 0;
    padding: 48.48px 26.25px 48.74px;
    border-radius: 29.75px;
  }
  .pink h3 {
    font-size: 17.06px;
    line-height: 22.22px;
    margin: 17.15px 0 7.88px;
  }
  .pink p {
    color: #614e47;
    line-height: 21px;
    font-weight: 500;
  }
  .pink .icon-circle {
    margin-bottom: 0;
  }
</style>
