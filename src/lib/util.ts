export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function timeAgo(t: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  const w = Math.round(d / 7);
  if (d < 60) return `${w}w ago`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.round(d / 365)}y ago`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtDate(t: number): string {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDateTime(t: number): string {
  const d = new Date(t);
  const hh = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${hh}:${mm}`;
}

export function isoDay(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** mix a hex color with white (amount 0..1 of white) */
export function tint(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const m = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
}

/** mix a hex color with near-black (amount 0..1 of dark) */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const m = (c: number) => Math.round(c * (1 - amount) + 16 * amount);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
}

function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(1)} ${Math.max(0, Math.min(100, s)).toFixed(1)}% ${Math.max(0, Math.min(100, l)).toFixed(1)}%)`;

/** WCAG relative luminance of a hex color, 0 (black) to 1 (white) */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

/** true when light text reads better than dark text on this color (custom dark category colors) */
export function isDark(hex: string): boolean {
  const l = luminance(hex);
  // dark ink is about 0.012 luminance; compare the WCAG contrast of dark ink and of white on the color
  return (l + 0.05) / 0.062 < 1.05 / (l + 0.05);
}

/** the same-hue text color used on a category color (tiles, pills, chips): deep on light colors, pale on dark ones */
export function inkOn(hex: string): string {
  const [h, s] = toHsl(hex);
  if (isDark(hex)) return hsl(h, Math.min(s, 60), 96);
  return hsl(h, s < 15 ? s : Math.min(100, s) * 0.9, 11);
}

/** mix two hex colors, `amount` 0..1 of the second */
export function mix(a: string, b: string, amount: number): string {
  const p = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const x = p(a), y = p(b);
  const m = (i: number) => Math.round(x[i] + (y[i] - x[i]) * amount);
  return `rgb(${m(0)}, ${m(1)}, ${m(2)})`;
}

/** the two colors of the striped placeholder on a category color.
 * 'deep' sits on a tile of the same color, 'soft' stands alone (save sheet, detail cover) */
export function stripeColors(hex: string, kind: 'deep' | 'soft' = 'deep'): { dark: string; light: string } {
  const [h, s, l] = toHsl(hex);
  if (kind === 'soft') return { dark: hsl(h, s, l * 0.96), light: hsl(h, s * 0.85, l + (100 - l) * 0.24) };
  return { dark: hsl(h, s, l * 0.84), light: hsl(h, s * 0.85, l + (100 - l) * 0.28) };
}

/** inline style for a striped placeholder (stripes 6 px wide, at 45 degrees, like the design) */
export function stripeBg(hex: string, kind: 'deep' | 'soft' = 'deep'): string {
  const { dark, light } = stripeColors(hex, kind);
  return `background-color:${dark};background-image:repeating-linear-gradient(-45deg, ${light} 0 6px, ${dark} 6px 12px)`;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** first http(s) URL in a piece of shared text */
export function findUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"']+/i);
  if (m) return m[0].replace(/[),.;!?]+$/, '');
  const bare = text.match(/\b(?:www\.)?[a-z0-9-]+\.(?:com|in|net|org|io|be|tv|me|co)(?:\/[^\s]*)?/i);
  return bare ? 'https://' + bare[0] : null;
}

export function normalizeUrl(input: string): string {
  const t = input.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  return 'https://' + t;
}

/** resize an image (any src the webview can load) to a JPEG data URL */
export function resizeImage(src: string, max = 900, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve(c.toDataURL('image/jpeg', quality));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('image failed to load'));
    img.src = src;
  });
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** pick a file with the system picker */
export function pickFile(accept?: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    if (accept) input.accept = accept;
    input.style.display = 'none';
    document.body.appendChild(input);
    let done = false;
    input.onchange = () => {
      done = true;
      resolve(input.files?.[0] ?? null);
      input.remove();
    };
    // Chrome / Android WebView fire 'cancel' when the picker is closed without a file
    input.addEventListener('cancel', () => {
      if (!done) {
        done = true;
        input.remove();
        resolve(null);
      }
    });
    input.click();
  });
}
