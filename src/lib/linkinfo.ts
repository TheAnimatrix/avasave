// Works out what kind of link this is, and tries to fetch its title, creator and picture.
// On the phone this uses native HTTP (no CORS). If anything fails the user just types it in.
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { SaveType } from './types';
import { hostOf, resizeImage } from './util';

export function detectType(url: string): SaveType {
  const h = hostOf(url);
  let path = '';
  try {
    path = new URL(url).pathname.toLowerCase();
  } catch {
    /* ignore */
  }
  if (h.endsWith('instagram.com')) {
    if (/^\/(reel|reels)\//.test(path)) return 'reel';
    if (/^\/tv\//.test(path)) return 'video';
    if (/^\/p\//.test(path)) return 'post';
    return 'post';
  }
  if (h.endsWith('tiktok.com')) return 'tiktok';
  if (h.endsWith('youtube.com') || h === 'youtu.be' || h.endsWith('vimeo.com')) return 'video';
  return 'link';
}

export function sourceName(url: string): string {
  const h = hostOf(url);
  if (!h) return 'Link';
  if (h.endsWith('instagram.com')) return 'Instagram';
  if (h.endsWith('tiktok.com')) return 'TikTok';
  if (h.endsWith('youtube.com') || h === 'youtu.be') return 'YouTube';
  if (h.endsWith('vimeo.com')) return 'Vimeo';
  if (h.endsWith('pinterest.com') || h === 'pin.it') return 'Pinterest';
  if (h === 'x.com' || h.endsWith('twitter.com')) return 'X';
  if (h.endsWith('reddit.com')) return 'Reddit';
  if (h.endsWith('facebook.com') || h === 'fb.watch') return 'Facebook';
  const base = h.split('.').slice(-2, -1)[0] || h;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export interface LinkMeta {
  title?: string;
  creator?: string;
  image?: string;
}

const BROWSER_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const PREVIEW_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

async function getText(url: string, ua = BROWSER_UA): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.get({
      url,
      headers: { 'User-Agent': ua, 'Accept-Language': 'en' },
      responseType: 'text',
      connectTimeout: 8000,
      readTimeout: 8000,
    });
    if (r.status >= 400) throw new Error('http ' + r.status);
    return typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
  }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.text();
  } finally {
    clearTimeout(t);
  }
}

async function getJson(url: string): Promise<any> {
  const t = await getText(url);
  return JSON.parse(t);
}

function decodeEntities(s: string): string {
  const el = document.createElement('textarea');
  el.innerHTML = s;
  return el.value;
}

function metaTag(html: string, key: string): string | undefined {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? decodeEntities(m[1]).trim() : undefined;
}

function absolute(src: string | undefined, base: string): string | undefined {
  if (!src) return undefined;
  try {
    return new URL(src, base).toString();
  } catch {
    return undefined;
  }
}

async function fromOEmbed(endpoint: string): Promise<LinkMeta> {
  const j = await getJson(endpoint);
  return { title: j.title, creator: j.author_name || j.author_unique_id, image: j.thumbnail_url };
}

function parseInstagram(html: string): LinkMeta {
  const ogTitle = metaTag(html, 'og:title') || '';
  const ogDesc = metaTag(html, 'og:description') || '';
  const image = metaTag(html, 'og:image');
  let creator: string | undefined;
  let title: string | undefined;
  // og:description looks like: 12K likes, 80 comments - username on December 8, 2026: "caption text"
  const d = ogDesc.match(/-\s*([A-Za-z0-9._]+)\s+on\s+[^:]+:\s*["“]([\s\S]*?)["”]?\.?$/);
  if (d) {
    creator = d[1];
    title = d[2];
  }
  // og:title looks like: Name on Instagram: "caption text"
  const t = ogTitle.match(/^(.*?)\s+on Instagram:\s*["“]([\s\S]*?)["”]?$/);
  if (t) {
    if (!title) title = t[2];
    if (!creator) creator = t[1];
  }
  if (!title && ogTitle && !/^Instagram$/i.test(ogTitle)) title = ogTitle;
  return { title, creator, image };
}

function parseGeneric(html: string, url: string): LinkMeta {
  const title =
    metaTag(html, 'og:title') ||
    metaTag(html, 'twitter:title') ||
    (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] && decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)![1].trim()));
  const creator = metaTag(html, 'author') || metaTag(html, 'og:site_name') || metaTag(html, 'twitter:creator');
  const image = absolute(metaTag(html, 'og:image') || metaTag(html, 'twitter:image') || metaTag(html, 'og:image:url'), url);
  return { title, creator, image };
}

export async function fetchMeta(url: string): Promise<LinkMeta> {
  const h = hostOf(url);
  const enc = encodeURIComponent(url);
  try {
    if (h.endsWith('youtube.com') || h === 'youtu.be') return await fromOEmbed(`https://www.youtube.com/oembed?format=json&url=${enc}`);
    if (h.endsWith('tiktok.com')) return await fromOEmbed(`https://www.tiktok.com/oembed?url=${enc}`);
    if (h.endsWith('vimeo.com')) return await fromOEmbed(`https://vimeo.com/api/oembed.json?url=${enc}`);
    if (h.endsWith('instagram.com')) {
      const meta = parseInstagram(await getText(url, PREVIEW_UA));
      if (meta.title || meta.image) return meta;
      return parseInstagram(await getText(url));
    }
    return parseGeneric(await getText(url), url);
  } catch (e) {
    // last try: plain page scrape for oEmbed hosts too
    try {
      return parseGeneric(await getText(url), url);
    } catch {
      throw e;
    }
  }
}

/** download a picture and keep a small copy on the device, so it never expires */
export async function storeImage(src: string): Promise<string> {
  if (!src) return '';
  if (src.startsWith('data:')) return resizeImage(src, 720);
  if (Capacitor.isNativePlatform()) {
    try {
      const r = await CapacitorHttp.get({
        url: src,
        headers: { 'User-Agent': BROWSER_UA },
        responseType: 'blob',
        connectTimeout: 8000,
        readTimeout: 10000,
      });
      if (r.status < 400 && typeof r.data === 'string') {
        const type = String(r.headers?.['Content-Type'] || r.headers?.['content-type'] || 'image/jpeg').split(';')[0];
        return await resizeImage(`data:${type};base64,${r.data}`, 720);
      }
    } catch {
      /* keep the link instead */
    }
  }
  return src;
}
