// Links shared into avasave from other apps (Android share sheet).
// The native side is a small plugin in android/app/src/main/java/com/avarnic/avasave/ShareIntentPlugin.java
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface SharedItem {
  text: string;
  subject?: string;
}

interface ShareIntentPlugin {
  getPending(): Promise<{ item: SharedItem | null }>;
  addListener(event: 'shared', cb: (item: SharedItem) => void): Promise<PluginListenerHandle>;
}

const ShareIntent = registerPlugin<ShareIntentPlugin>('ShareIntent');

export async function listenForShares(cb: (item: SharedItem) => void) {
  if (Capacitor.getPlatform() !== 'android') {
    // browser preview: allow ?share=<text> to test the flow
    const p = new URLSearchParams(location.search).get('share');
    if (p) cb({ text: p });
    return;
  }
  await ShareIntent.addListener('shared', cb);
  const { item } = await ShareIntent.getPending();
  if (item && item.text) cb(item);
}
