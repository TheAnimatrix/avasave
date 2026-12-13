// Links, text, photos and videos shared into avasave from other apps (Android share sheet).
// The native side is a small plugin in android/app/src/main/java/com/avarnic/save/ShareIntentPlugin.java
// Photos and videos are copied into the app's own storage on the phone. Nothing is uploaded.
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface SharedFile {
  /** the copy in the app's storage */
  path: string;
  mime: string;
  name?: string;
  /** a picture to show for it: the photo itself, or a frame from the video */
  thumb?: string;
}

export interface SharedItem {
  text: string;
  subject?: string;
  files?: SharedFile[];
  /** files that could not be copied (too big, or not a photo or video) */
  skipped?: number;
}

interface ShareIntentPlugin {
  getPending(): Promise<{ item: SharedItem | null }>;
  openFile(o: { path: string; mime?: string }): Promise<void>;
  deleteFile(o: { path: string }): Promise<void>;
  addListener(event: 'shared', cb: (item: SharedItem) => void): Promise<PluginListenerHandle>;
}

const ShareIntent = registerPlugin<ShareIntentPlugin>('ShareIntent');

const hasContent = (i: SharedItem | null | undefined): i is SharedItem => !!i && (!!i.text?.trim() || !!i.files?.length);

export async function listenForShares(cb: (item: SharedItem) => void) {
  if (Capacitor.getPlatform() !== 'android') {
    // browser preview: allow ?share=<text> to test the flow
    const p = new URLSearchParams(location.search).get('share');
    if (p) cb({ text: p });
    return;
  }
  const take = async (i: SharedItem | null) => {
    if (hasContent(i)) return cb(i);
    if ((i as SharedItem | null)?.skipped) {
      const { toast } = await import('./nav.svelte');
      toast('That file could not be saved. Only photos and videos up to 300 MB work.');
    }
  };
  await ShareIntent.addListener('shared', take);
  const { item } = await ShareIntent.getPending();
  await take(item);
}

/** a web address the app's pictures can load from */
export function fileSrc(path: string): string {
  return Capacitor.isNativePlatform() ? Capacitor.convertFileSrc('file://' + path) : path;
}

export async function openSharedFile(path: string, mime?: string) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await ShareIntent.openFile({ path, mime: mime || '*/*' });
  } catch {
    const { toast } = await import('./nav.svelte');
    toast('No app on this phone can open it');
  }
}

export async function deleteSharedFile(path?: string) {
  if (!path || !Capacitor.isNativePlatform()) return;
  try {
    await ShareIntent.deleteFile({ path });
  } catch {
    /* already gone */
  }
}
