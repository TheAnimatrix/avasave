<script lang="ts">
  import { Capacitor } from '@capacitor/core';
  import { lib, setSettings } from '../lib/store.svelte';
  import { confirm, popPage, toast } from '../lib/nav.svelte';
  import { shareBackup, parseBackup, restoreBackup } from '../lib/backup.svelte';
  import { setWeeklyNudge } from '../lib/notify';
  import { fmtDate, pickFile } from '../lib/util';
  import Icon from './Icon.svelte';

  const favs = $derived(lib.saves.filter((s) => s.favorite).length);
  const places = $derived(lib.saves.filter((s) => s.place).length);
  let busy = $state('');

  async function toggleNudge() {
    const on = !lib.settings.weeklyNudge;
    const ok = await setWeeklyNudge(on, lib.saves.length);
    if (!ok) return toast('Notifications are off for avasave. Turn them on in phone settings.');
    setSettings({ weeklyNudge: on });
    toast(on ? 'Weekly nudge on: Sundays at 10:00' : 'Weekly nudge off');
  }

  async function backup() {
    busy = 'backup';
    try {
      const r = await shareBackup();
      if (r.shared) {
        setSettings({ lastBackupAt: Date.now() });
        toast(`Backup ready: ${r.name}`);
      }
    } catch (e: any) {
      toast('Backup failed: ' + (e?.message || e));
    } finally {
      busy = '';
    }
  }

  async function restore() {
    // Android file pickers often hide .json files behind odd types, so let any file through and check it here
    const f = await pickFile(Capacitor.isNativePlatform() ? undefined : 'application/json,.json');
    if (!f) return;
    let b;
    try {
      b = parseBackup(await f.text());
    } catch (e: any) {
      confirm({ title: 'Can’t restore this file', body: e?.message || String(e), actions: [{ label: 'OK', style: 'primary' }] });
      return;
    }
    const when = b.exportedAt ? fmtDate(Date.parse(b.exportedAt)) : 'an unknown date';
    const go = async (mode: 'merge' | 'replace') => {
      busy = 'restore';
      try {
        const r = await restoreBackup(b, mode);
        if (lib.settings.weeklyNudge) await setWeeklyNudge(true, lib.saves.length).catch(() => {});
        toast(mode === 'replace' ? `Restored ${r.total} saves` : `Added ${r.added}, updated ${r.updated}. You have ${r.total} saves.`, 3600);
      } catch (e: any) {
        toast('Restore failed: ' + (e?.message || e));
      } finally {
        busy = '';
      }
    };
    confirm({
      title: 'Restore this backup?',
      body: `From ${when}: ${b.saves.length} saves, ${b.categories.length} categories.\n\nMerge keeps what you have and adds what is new. Replace wipes this phone’s library and uses only the backup.`,
      actions: [
        { label: 'Merge', style: 'primary', run: () => go('merge') },
        {
          label: 'Replace',
          style: 'danger',
          run: () =>
            confirm({
              title: 'Replace everything?',
              body: `Your ${lib.saves.length} saves on this phone will be swapped for the ${b.saves.length} in the backup.`,
              actions: [
                { label: 'Cancel', style: 'plain' },
                { label: 'Replace', style: 'danger', run: () => go('replace') },
              ],
            }),
        },
        { label: 'Cancel', style: 'plain' },
      ],
    });
  }

  const dev = import.meta.env.DEV;
  async function samples() {
    if (!dev) return;
    (await import('../lib/seed')).seedSamples();
    toast('Added sample saves');
  }
</script>

<div class="screen libpage">
  <div class="top">
    <button class="round-btn" aria-label="Back" onclick={popPage}><Icon name="back" size={21} stroke={2.1} /></button>
  </div>

  <h1 class="page-title">Library</h1>
  <p class="page-sub">Everything stays on this phone. No account, no server.</p>

  <div class="stats">
    <div class="stat lime"><b>{lib.saves.length}</b><span>saves</span></div>
    <div class="stat lilac"><b>{lib.categories.length}</b><span>categories</span></div>
    <div class="stat pink"><b>{favs}</b><span>favorites</span></div>
    <div class="stat blue"><b>{places}</b><span>places</span></div>
  </div>

  <div class="label">Reminders</div>
  <button class="row card" onclick={toggleNudge} role="switch" aria-checked={lib.settings.weeklyNudge}>
    <span class="ic"><Icon name="bell" size={19.25} /></span>
    <span class="txt"><b>Weekly nudge</b><small>A Sunday reminder to look back at what you saved</small></span>
    <span class="toggle" class:on={lib.settings.weeklyNudge}><span></span></span>
  </button>

  <div class="label">Backup</div>
  <div class="card box">
    <div class="row plain">
      <span class="ic"><Icon name="upload" size={19.25} /></span>
      <span class="txt">
        <b>Back up</b>
        <small>One file with all your saves, notes, tags, places and covers. Send it to Drive, WhatsApp or email.</small>
      </span>
    </div>
    <button class="btn dark full" disabled={!!busy} onclick={backup}>
      {busy === 'backup' ? 'Making file…' : 'Back up now'}
    </button>
    <p class="last">{lib.settings.lastBackupAt ? 'Last backup ' + fmtDate(lib.settings.lastBackupAt) : 'No backup yet'}</p>
  </div>

  <div class="card box">
    <div class="row plain">
      <span class="ic"><Icon name="download" size={19.25} /></span>
      <span class="txt">
        <b>Restore</b>
        <small>Pick an avasave backup file. You choose to merge it or replace everything.</small>
      </span>
    </div>
    <button class="btn light full" disabled={!!busy} onclick={restore}>
      {busy === 'restore' ? 'Restoring…' : 'Restore from file'}
    </button>
  </div>

  {#if dev}
    <div class="label">Development only</div>
    <button class="row card" onclick={samples}>
      <span class="ic"><Icon name="sparkle" size={19.25} /></span>
      <span class="txt"><b>Add sample saves</b><small>Made-up saves for testing. Not in the phone app.</small></span>
      <Icon name="chevronRight" size={17.5} />
    </button>
  {/if}

  <p class="foot">avasave keeps your library in the app’s private storage on this phone.</p>
</div>

<style>
  .libpage {
    padding-top: calc(var(--safe-top) + 0.25px);
    padding-bottom: calc(var(--safe-bottom) + 35px);
  }
  .libpage :global(.page-title) {
    margin-top: 15.75px;
  }
  .top {
    display: flex;
    margin: 0 -3.76px;
  }
  .top .round-btn {
    width: 43.49px;
    height: 43.49px;
  }
  .stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10.5px;
  }
  .stat {
    border-radius: 24.5px;
    padding: 15.75px 17.5px;
    display: flex;
    flex-direction: column;
    gap: 1.75px;
  }
  .stat b {
    font-size: 35px;
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1.05;
  }
  .stat span {
    font-weight: 600;
    font-size: 14px;
    opacity: 0.75;
  }
  .lime {
    background: var(--lime);
  }
  .lilac {
    background: #e2d0ff;
  }
  .pink {
    background: #fecfc7;
  }
  .blue {
    background: #c7eeff;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12.25px;
    width: 100%;
    text-align: left;
    padding: 15.75px 15.75px 15.75px 14px;
    box-shadow: none;
    border-radius: 24.5px;
    margin-bottom: 10.5px;
  }
  .row.plain {
    padding: 0;
    margin: 0 0 14px;
    align-items: flex-start;
  }
  .ic {
    width: 43.75px;
    height: 43.75px;
    border-radius: 50%;
    background: var(--field);
    display: grid;
    place-items: center;
    flex: none;
  }
  .txt {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2.62px;
    min-width: 0;
  }
  .txt b {
    font-size: 15.31px;
    font-weight: 700;
    margin-top: 2.62px;
  }
  .txt small {
    color: var(--muted);
    font-size: 13.12px;
    line-height: 1.45;
  }
  .toggle {
    width: 49px;
    height: 29.75px;
    border-radius: 999px;
    background: #dddce3;
    position: relative;
    flex: none;
    transition: background 0.2s;
  }
  .toggle span {
    position: absolute;
    top: 3.5px;
    left: 3.5px;
    width: 22.75px;
    height: 22.75px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1.75px 4.38px rgba(0, 0, 0, 0.15);
    transition: transform 0.25s cubic-bezier(0.3, 1.3, 0.5, 1);
  }
  .toggle.on {
    background: var(--ink);
  }
  .toggle.on span {
    transform: translateX(19.25px);
    background: var(--lime);
  }
  .box {
    padding: 17.5px 15.75px 15.75px 14px;
    box-shadow: none;
    border-radius: 24.5px;
    margin-bottom: 10.5px;
  }
  .full {
    width: 100%;
  }
  .last {
    text-align: center;
    color: var(--faint);
    font-size: 12.25px;
    font-weight: 500;
    margin: 10.5px 0 0;
  }
  .foot {
    text-align: center;
    color: var(--faint);
    font-size: 12.25px;
    margin: 21px 8.75px 0;
  }
</style>
