<script lang="ts">
  import { onMount } from 'svelte';
  import L from 'leaflet';
  import { Geolocation } from '@capacitor/geolocation';
  import { lib, categoryOf } from '../lib/store.svelte';
  import { openPage, toast } from '../lib/nav.svelte';
  import Icon from './Icon.svelte';
  import SaveCard from './SaveCard.svelte';

  let el: HTMLDivElement;
  let map: L.Map | null = null;
  let layer: L.LayerGroup | null = null;
  let me: L.CircleMarker | null = null;
  let locating = $state(false);

  const pinned = $derived(lib.saves.filter((s) => s.place).sort((a, b) => b.createdAt - a.createdAt));

  function pinIcon(color: string) {
    return L.divIcon({
      className: 'ava-pin',
      html: `<span style="background:${color}"></span>`,
      iconSize: [26, 26],
      iconAnchor: [13, 24.5],
    });
  }

  function escape(t: string) {
    const d = document.createElement('div');
    d.textContent = t;
    return d.innerHTML;
  }

  function draw(fit: boolean) {
    if (!map || !layer) return;
    layer.clearLayers();
    const pts: L.LatLngExpression[] = [];
    for (const s of pinned) {
      const p = s.place!;
      const color = categoryOf(s)?.color ?? '#141319';
      const m = L.marker([p.lat, p.lon], { icon: pinIcon(color) });
      const box = document.createElement('button');
      box.className = 'ava-pop';
      box.innerHTML = `<b>${escape(s.title || s.url)}</b><small>${escape(p.name)}</small>`;
      box.onclick = () => openPage({ kind: 'save', id: s.id });
      m.bindPopup(box, { closeButton: false });
      m.addTo(layer);
      pts.push([p.lat, p.lon]);
    }
    if (fit && pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.4), { maxZoom: 9 });
  }

  onMount(() => {
    map = L.map(el, { zoomControl: false, attributionControl: true }).setView([21.5, 78], 4);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layer = L.layerGroup().addTo(map);
    draw(true);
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

  $effect(() => {
    // redraw when pins change
    pinned.map((s) => s.place!.lat + s.place!.lon + (s.categoryId ?? ''));
    draw(false);
  });

  async function nearMe() {
    if (!map) return;
    locating = true;
    try {
      const perm = await Geolocation.checkPermissions().catch(() => null);
      if (perm && perm.location !== 'granted') await Geolocation.requestPermissions().catch(() => null);
      // quick, low-power fix first (Wi-Fi / mobile network); if the phone has none, use GPS
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }).catch(() =>
        Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 }),
      );
      const ll: L.LatLngExpression = [pos.coords.latitude, pos.coords.longitude];
      if (me) me.setLatLng(ll);
      else me = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7bff', fillOpacity: 1 }).addTo(map);
      map.flyTo(ll, 11, { duration: 0.8 });
    } catch {
      toast('Could not find your location. Check that location is on.');
    } finally {
      locating = false;
    }
  }
</script>

<div class="screen">
  <h1 class="page-title">Map</h1>
  <p class="page-sub">Add a place to a save and it shows up here.</p>

  <div class="mapwrap">
    <div class="map" bind:this={el}></div>
    <button class="near" onclick={nearMe} disabled={locating}>
      <Icon name="locate" size={21} stroke={2} />
      {locating ? 'Finding…' : 'Near me'}
    </button>
  </div>

  <div class="label pinned">Pinned saves</div>
  {#each pinned as s (s.id)}
    <SaveCard save={s} wide />
  {:else}
    <div class="empty card noplaces">
      <h3>No places yet</h3>
      <p>Open any save and tap “Add place”.</p>
    </div>
  {/each}
</div>

<style>
  .mapwrap {
    position: relative;
    border-radius: 29.75px;
    overflow: hidden;
    height: 443.54px;
    max-height: calc(100vh - var(--safe-top) - 254px);
    min-height: 262.5px;
    margin: -3.85px -4.02px 0;
    background: #aad3df;
    isolation: isolate;
  }
  .map {
    position: absolute;
    inset: 0;
  }
  .near {
    position: absolute;
    top: 11.99px;
    right: 12.25px;
    z-index: 500;
    height: 44.01px;
    padding: 0 19.25px 0 14.88px;
    border-radius: 999px;
    background: #fff;
    display: flex;
    align-items: center;
    gap: 9.62px;
    font-weight: 600;
    font-size: 14.09px;
    box-shadow: 0 5.25px 15.75px rgba(20, 19, 25, 0.12);
  }
  .pinned {
    margin: 21.7px 4.38px 13.04px !important;
  }
  .noplaces {
    margin: 0 -4.02px;
    padding: 33.51px 26.25px 33.25px;
    border-radius: 26.25px;
  }
  .noplaces h3 {
    line-height: 19.69px;
  }
  :global(.ava-pin span) {
    display: block;
    width: 22.75px;
    height: 22.75px;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    border: 2.62px solid #fff;
    box-shadow: 0 2.62px 7px rgba(0, 0, 0, 0.3);
  }
  :global(.ava-pop) {
    display: flex;
    flex-direction: column;
    gap: 2.62px;
    text-align: left;
    max-width: 183.75px;
    font-family: inherit;
  }
  :global(.ava-pop b) {
    font-size: 12.25px;
    line-height: 1.3;
  }
  :global(.ava-pop small) {
    color: var(--muted);
  }
  :global(.leaflet-popup-content-wrapper) {
    border-radius: 14px;
  }
  :global(.leaflet-container) {
    font-family: inherit;
  }
</style>
