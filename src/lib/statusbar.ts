// Status bar icons: dark by default (light screens), light while a dark category color sits under them.
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

const wantLight = new Set<object>();
let current: Style | null = null;

function apply() {
  const style = wantLight.size ? Style.Dark : Style.Light;
  if (style === current || !Capacitor.isNativePlatform()) return;
  current = style;
  StatusBar.setStyle({ style }).catch(() => {});
}

/** `owner` asks for light status bar icons (true) or lets go (false) */
export function lightStatusIcons(owner: object, on: boolean) {
  if (on) wantLight.add(owner);
  else wantLight.delete(owner);
  apply();
}

export function initStatusBar() {
  apply();
}
