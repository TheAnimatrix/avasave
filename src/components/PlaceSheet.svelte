<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import L from 'leaflet';
  import { getSave, updateSave, categoryOf } from '../lib/store.svelte';
  import { closeSheet, toast } from '../lib/nav.svelte';
  import { searchPlaces, reverse, type PlaceHit } from '../lib/places';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let { saveId }: { saveId: string } = $props();
  const save = untrack(() => getSave(saveId));
  const color = categoryOf(save)?.color ?? '#141319';

  let q = $state('');
  let hits = $state<PlaceHit[]>([]);
  let busy = $state(false);
  let picked = $state<{ name: string; lat: number; lon: number } | null>(save?.place ? { ...save.place } : null);
  let el: HTMLDivElement;
  let map: L.Map | null = null;
  let marker: L.Marker | null = null;

  const icon = L.divIcon({ className: 'ava-pin', html: `<span style="background:${color}"></span>`, iconSize: [26, 26], iconAnchor: [13, 24.5] });

  function place(lat: number, lon: number, zoom?: number) {
    if (!map) return;
    if (marker) marker.setLatLng([lat, lon]);
    else marker = L.marker([lat, lon], { icon }).addTo(map);
    if (zoom) map.flyTo([lat, lon], zoom, { duration: 0.6 });
  }

  onMount(() => {
    map = L.map(el, { zoomControl: false }).setView(picked ? [picked.lat, picked.lon] : [22.5, 79], picked ? 12 : 4);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    if (picked) place(picked.lat, picked.lon);
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      place(lat, lng);
      picked = { name: 'Pinned spot', lat, lon: lng };
      const n = await reverse(lat, lng);
      if (n && picked && picked.lat === lat) picked = { ...picked, name: n };
    });
    setTimeout(() => map?.invalidateSize(), 350);
    return () => {
      try {
        map?.stop();
        map?.remove();
      } catch {
        /* already gone */
      }
      map = null;
    };
  });

  async function search() {
    const t = q.trim();
    if (!t) return;
    busy = true;
    try {
      hits = await searchPlaces(t);
      if (!hits.length) toast('No places found. Try a different name, or tap the map.');
    } catch {
      toast('Place search needs internet. You can tap the map instead.');
    } finally {
      busy = false;
    }
  }

  function choose(h: PlaceHit) {
    picked = { name: h.name, lat: h.lat, lon: h.lon };
    hits = [];
    place(h.lat, h.lon, 12);
  }

  function done() {
    if (!picked) return;
    updateSave(saveId, { place: picked });
    closeSheet();
    toast('Place added. It’s on your map now.');
  }
</script>

<Sheet title="Add place" tall>
  <form class="sbox" onsubmit={(e) => (e.preventDefault(), search())}>
    <Icon name="search" size={18.38} />
    <input placeholder="Search a place, e.g. Seceda" bind:value={q} enterkeyhint="search" />
    <button class="go" type="submit" disabled={busy || !q.trim()}>{busy ? '…' : 'Find'}</button>
  </form>

  {#if hits.length}
    <div class="hits">
      {#each hits as h}
        <button class="hit" onclick={() => choose(h)}>
          <Icon name="pin" size={16.62} />
          <span><b>{h.name}</b><small>{h.full}</small></span>
        </button>
      {/each}
    </div>
  {/if}

  <div class="mapbox"><div class="map" bind:this={el}></div></div>
  <p class="hint">{picked ? picked.name : 'Or tap the map to drop a pin.'}</p>

  {#snippet footer()}
    <button class="btn dark full" disabled={!picked} onclick={done}>Use this place</button>
  {/snippet}
</Sheet>

<style>
  .sbox {
    display: flex;
    align-items: center;
    gap: 10.5px;
    height: 54.25px;
    padding: 0 7px 0 19.25px;
    background: #fff;
    border-radius: 999px;
    margin-top: 10.5px;
  }
  .sbox input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-size: 14.88px;
  }
  .go {
    height: 40.25px;
    padding: 0 15.75px;
    border-radius: 999px;
    background: var(--ink);
    color: #fff;
    font-weight: 700;
  }
  .go:disabled {
    opacity: 0.35;
  }
  .hits {
    margin-top: 8.75px;
    background: #fff;
    border-radius: 21px;
    overflow: hidden;
  }
  .hit {
    display: flex;
    gap: 10.5px;
    align-items: flex-start;
    width: 100%;
    text-align: left;
    padding: 12.25px 15.75px;
    border-bottom: 1px solid var(--line);
  }
  .hit span {
    display: flex;
    flex-direction: column;
    gap: 1.75px;
    min-width: 0;
  }
  .hit b {
    font-weight: 650;
  }
  .hit small {
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mapbox {
    position: relative;
    height: 288.75px;
    border-radius: 24.5px;
    overflow: hidden;
    margin-top: 12.25px;
    isolation: isolate;
    background: #aad3df;
  }
  .map {
    position: absolute;
    inset: 0;
  }
  .hint {
    color: var(--muted);
    font-weight: 600;
    margin: 10.5px 5.25px 0;
  }
  .full {
    width: 100%;
  }
</style>
