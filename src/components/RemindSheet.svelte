<script lang="ts">
  import { untrack } from 'svelte';
  import { getSave, updateSave } from '../lib/store.svelte';
  import { closeSheet, toast } from '../lib/nav.svelte';
  import { scheduleReminder } from '../lib/notify';
  import { fmtDateTime } from '../lib/util';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let { saveId }: { saveId: string } = $props();

  function at(daysAhead: number, hour: number) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  }
  function nextSat() {
    const d = new Date();
    const add = (6 - d.getDay() + 7) % 7 || 7;
    return at(add, 10);
  }
  const now = new Date();
  const options = [
    ...(now.getHours() < 18 ? [{ label: 'This evening', t: at(0, 19) }] : []),
    { label: 'Tomorrow morning', t: at(1, 9) },
    { label: 'This weekend', t: nextSat() },
    { label: 'Next week', t: at(7, 9) },
    { label: 'In a month', t: at(30, 9) },
  ];

  const pad = (n: number) => String(n).padStart(2, '0');
  const existing = untrack(() => getSave(saveId)?.remindAt);
  const t0 = new Date(existing && existing > Date.now() ? existing : at(1, 9));
  let day = $state(`${t0.getFullYear()}-${pad(t0.getMonth() + 1)}-${pad(t0.getDate())}`);
  let time = $state(`${pad(t0.getHours())}:${pad(t0.getMinutes())}`);
  const picked = $derived(new Date(`${day}T${time || '09:00'}`).getTime());

  async function set(t: number) {
    const s = getSave(saveId);
    if (!s) return;
    if (!isFinite(t)) return toast('Pick a date and a time');
    if (t <= Date.now()) return toast('Pick a time in the future');
    try {
      const id = await scheduleReminder(s, t);
      if (id == null) return toast('Notifications are off for avasave. Turn them on in phone settings.');
      updateSave(saveId, { remindAt: t, reminderId: id });
      closeSheet();
      toast('I’ll remind you ' + fmtDateTime(t));
    } catch {
      toast('Could not set the reminder');
    }
  }
</script>

<Sheet title="Remind me">
  <div class="list">
    {#each options as o}
      <button class="opt" onclick={() => set(o.t)}>
        <span>{o.label}</span>
        <small>{fmtDateTime(o.t)}</small>
      </button>
    {/each}
  </div>
  <div class="label">Pick a day and time</div>
  <div class="pick">
    <label class="f">
      <Icon name="calendar" size={17.5} stroke={2} />
      <input type="date" bind:value={day} />
    </label>
    <label class="f time">
      <Icon name="clock" size={17.5} stroke={2} />
      <input type="time" bind:value={time} />
    </label>
  </div>
  <button class="btn dark setbtn" onclick={() => set(picked)}>
    Set for {isFinite(picked) ? fmtDateTime(picked) : '…'}
  </button>
</Sheet>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding-top: 14px;
  }
  .opt {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 52.5px;
    padding: 0 17.5px;
    background: #fff;
    border-radius: 19.25px;
    font-weight: 600;
    font-size: 14.44px;
  }
  small {
    color: var(--muted);
    font-weight: 500;
    font-size: 12.6px;
  }
  .pick {
    display: flex;
    gap: 7.88px;
  }
  .f {
    flex: 1.4;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8.75px;
    height: 50.75px;
    padding: 0 14px;
    background: var(--field);
    border-radius: 19.25px;
    color: var(--muted);
  }
  .f.time {
    flex: 1;
  }
  .f {
    position: relative;
  }
  /* the whole field opens the phone's own date or time picker */
  .f input::-webkit-calendar-picker-indicator {
    position: absolute;
    inset: 0;
    width: auto;
    height: auto;
    opacity: 0;
    cursor: pointer;
  }
  .f input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font-size: 14.44px;
    font-weight: 600;
    color: var(--ink);
    padding: 0;
  }
  .setbtn {
    width: 100%;
    margin-top: 10.5px;
    height: 50.75px;
  }
</style>
