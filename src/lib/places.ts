// Place search with OpenStreetMap Nominatim. Only the words typed in the place box are sent.
import { Capacitor, CapacitorHttp } from '@capacitor/core';

export interface PlaceHit {
  name: string;
  full: string;
  lat: number;
  lon: number;
}

const UA = 'avasave/1.0 (personal bookmarking app)';

async function getJson(url: string): Promise<any> {
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.get({ url, headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, connectTimeout: 8000, readTimeout: 8000 });
    if (r.status >= 400) throw new Error('http ' + r.status);
    return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  }
  const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}

function shortName(full: string): string {
  const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.slice(0, 3).join(', ');
}

export async function searchPlaces(q: string): Promise<PlaceHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&q=${encodeURIComponent(q)}`;
  const rows: any[] = await getJson(url);
  return rows.map((r) => ({ name: shortName(r.display_name), full: r.display_name, lat: Number(r.lat), lon: Number(r.lon) }));
}

export async function reverse(lat: number, lon: number): Promise<string> {
  try {
    const r = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${lat}&lon=${lon}`);
    return r?.display_name ? shortName(r.display_name) : '';
  } catch {
    return '';
  }
}
