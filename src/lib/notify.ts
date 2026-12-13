// Local notifications: per-save reminders and the weekly nudge. Nothing leaves the phone.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Save } from './types';

const WEEKLY_ID = 7_000_001;
const native = () => Capacitor.isNativePlatform();

export async function ensurePermission(): Promise<boolean> {
  if (!native()) {
    if (!('Notification' in window)) return true;
    if (Notification.permission === 'granted') return true;
    return (await Notification.requestPermission()) === 'granted';
  }
  let p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
  return p.display === 'granted';
}

export function reminderIdFor(save: Save): number {
  if (save.reminderId) return save.reminderId;
  let h = 0;
  for (const ch of save.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 2_000_000_000) + 1;
}

export async function scheduleReminder(save: Save, at: number): Promise<number | null> {
  const id = reminderIdFor(save);
  if (!native()) return id; // the browser preview just stores the time
  if (!(await ensurePermission())) return null;
  await cancelReminder(id);
  await LocalNotifications.schedule({
    notifications: [
      {
        id,
        title: 'Come back to this',
        body: save.title || save.url || 'Something you saved',
        schedule: { at: new Date(at), allowWhileIdle: true },
        extra: { saveId: save.id },
      },
    ],
  });
  return id;
}

export async function cancelReminder(id: number | null | undefined) {
  if (!id || !native()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    /* nothing to cancel */
  }
}

export async function setWeeklyNudge(on: boolean, count: number): Promise<boolean> {
  if (!native()) return on ? await ensurePermission() : true;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: WEEKLY_ID }] });
  } catch {
    /* none yet */
  }
  if (!on) return true;
  if (!(await ensurePermission())) return false;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: WEEKLY_ID,
        title: 'Your weekly look back',
        body: count
          ? `You have ${count} saves waiting. Open one and actually try it this week.`
          : 'Saw something worth keeping? Share it to avasave.',
        // every Sunday at 10:00
        schedule: { on: { weekday: 1, hour: 10, minute: 0 }, allowWhileIdle: true },
        extra: { weekly: true },
      },
    ],
  });
  return true;
}

/** re-create reminders after a restore (only the ones still in the future) */
export async function rescheduleAll(saves: Save[]): Promise<void> {
  if (!native()) return;
  const now = Date.now();
  for (const s of saves) {
    if (s.remindAt && s.remindAt > now) {
      try {
        await scheduleReminder(s, s.remindAt);
      } catch {
        /* skip */
      }
    }
  }
}

export function onNotificationTap(cb: (saveId: string | null) => void) {
  if (!native()) return;
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    cb((e.notification.extra && e.notification.extra.saveId) || null);
  });
}
