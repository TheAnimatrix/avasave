import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Browser } from '@capacitor/browser';

/** open a saved link in its own app (Instagram, YouTube…) or the browser */
export async function openOriginal(url: string) {
  if (!url) return;
  if (!Capacitor.isNativePlatform()) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  try {
    const r = await AppLauncher.openUrl({ url });
    if (r.completed) return;
  } catch {
    /* fall through to the in-app browser */
  }
  await Browser.open({ url });
}
