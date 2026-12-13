// Sample saves for trying the app (and for screenshots). Covers are drawn locally, no downloads.
import type { Save } from './types';
import { defaultCategories, lib, persist } from './store.svelte';
import { uid } from './util';

function cover(a: string, b: string, shape: 'sun' | 'hill' | 'bowl' | 'person' | 'frame' | 'wave'): string {
  const shapes: Record<string, string> = {
    sun: `<circle cx="300" cy="190" r="70" fill="#fff6" /><path d="M0 420 L170 250 L290 360 L400 270 L600 440 L600 600 L0 600Z" fill="#0003"/>`,
    hill: `<path d="M0 380 Q150 240 300 360 T600 330 L600 600 L0 600Z" fill="#fff5"/><path d="M0 470 Q200 380 380 470 T600 450 L600 600 L0 600Z" fill="#0002"/>`,
    bowl: `<circle cx="300" cy="300" r="190" fill="#fff"/><circle cx="300" cy="300" r="150" fill="#fff3e0"/><circle cx="250" cy="270" r="48" fill="#ff6b4a"/><circle cx="345" cy="255" r="38" fill="#7cc04b"/><circle cx="330" cy="350" r="44" fill="#ffd23f"/><circle cx="240" cy="360" r="26" fill="#7cc04b"/>`,
    person: `<circle cx="300" cy="200" r="62" fill="#fff9"/><path d="M180 520 Q190 300 300 290 Q410 300 420 520Z" fill="#fff7"/><rect x="60" y="500" width="480" height="40" rx="20" fill="#0003"/>`,
    frame: `<rect x="110" y="120" width="380" height="300" rx="26" fill="#0004"/><circle cx="300" cy="270" r="56" fill="#fff8"/>`,
    wave: `<path d="M0 300 Q150 220 300 300 T600 300 L600 600 L0 600Z" fill="#fff4"/><path d="M0 380 Q150 300 300 380 T600 380 L600 600 L0 600Z" fill="#fff5"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/>${shapes[shape]}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const H = 3600_000;
const D = 24 * H;

export function seedSamples() {
  if (!lib.categories.length) lib.categories = defaultCategories();
  const cat = (name: string) => lib.categories.find((c) => c.name === name)?.id ?? null;
  const now = Date.now();
  const rows: Partial<Save>[] = [
    {
      url: 'https://www.instagram.com/reel/sample-knee-1/',
      type: 'reel',
      title: 'Read this if you have knee pain. Side lying clamshells are not bad, just do them slowly and with control',
      creator: 'movewell.physio',
      source: 'Instagram',
      categoryId: cat('Physio'),
      subtopics: ['Lower Back', 'Glutes', 'Knee'],
      tags: ['knee', 'glutes', 'lvl1'],
      notes: [{ id: uid(), text: 'Did 3 sets of 12 today. Left side feels weaker.', at: now - 20 * H }],
      createdAt: now - 1 * D,
      cover: cover('#3b4a3c', '#8bb36b', 'person'),
      favorite: true,
    },
    {
      url: 'https://www.instagram.com/reel/sample-hip-2/',
      type: 'reel',
      title: 'Five minute hip opener you can do before every run',
      creator: 'strongstride',
      source: 'Instagram',
      categoryId: cat('Physio'),
      subtopics: ['Hip'],
      tags: ['hip', 'mobility', 'running'],
      createdAt: now - 3 * D,
      cover: cover('#2d2a3a', '#c25b4a', 'person'),
    },
    {
      url: 'https://www.instagram.com/reel/sample-band-3/',
      type: 'reel',
      title: 'Warming up is definitely important. Banded walks for stronger glutes',
      creator: 'coach.meera',
      source: 'Instagram',
      categoryId: cat('Physio'),
      tags: ['banded', 'glutes', 'lvl2'],
      createdAt: now - 3 * D - 4 * H,
      cover: cover('#6b4a2f', '#d9a066', 'frame'),
    },
    {
      url: 'https://www.instagram.com/p/sample-dolomites/',
      type: 'post',
      title: 'Three days in the Dolomites: the easy huts, the best sunrise spot and where to park',
      creator: 'wander.with.ana',
      source: 'Instagram',
      categoryId: cat('Travel'),
      tags: ['hike', 'travel', 'mountains'],
      place: { name: 'Seceda, Dolomites, Italy', lat: 46.6, lon: 11.72 },
      createdAt: now - 2 * D,
      cover: cover('#1f6fb5', '#9fd8ff', 'sun'),
      favorite: true,
    },
    {
      url: 'https://www.youtube.com/watch?v=sample-goa',
      type: 'video',
      title: 'Goa in monsoon: quiet beaches and the best fish thali',
      creator: 'Slow Trails',
      source: 'YouTube',
      categoryId: cat('Travel'),
      tags: ['beach', 'food spot'],
      place: { name: 'Palolem Beach, Goa', lat: 15.01, lon: 74.02 },
      createdAt: now - 6 * D,
      cover: cover('#0e7c86', '#6fe0c8', 'wave'),
    },
    {
      url: 'https://www.tiktok.com/@sample/video/1',
      type: 'tiktok',
      title: 'One pan paneer tikka pasta in 20 minutes',
      creator: 'desi.kitchen',
      source: 'TikTok',
      categoryId: cat('Recipes'),
      tags: ['recipe', 'pasta', 'vegetarian'],
      createdAt: now - 4 * D,
      cover: cover('#f28c28', '#ffd39a', 'bowl'),
    },
    {
      url: 'https://www.instagram.com/reel/sample-cake/',
      type: 'reel',
      title: 'No oven chocolate mug cake',
      creator: 'bakeitsimple',
      source: 'Instagram',
      categoryId: cat('Recipes'),
      tags: ['dessert'],
      createdAt: now - 9 * D,
      cover: cover('#5a2e1c', '#b5694a', 'bowl'),
    },
    {
      url: 'https://www.instagram.com/p/sample-anime/',
      type: 'post',
      title: 'Ink sketch study of a classic anime hero',
      creator: 'linework.daily',
      source: 'Instagram',
      categoryId: cat('Inspiration'),
      tags: ['art'],
      createdAt: now - 5 * D,
      cover: cover('#24395c', '#e6b13d', 'frame'),
    },
    {
      url: 'https://www.youtube.com/watch?v=sample-news',
      type: 'video',
      title: 'How a city builds a new airport, step by step',
      creator: 'Big Builds',
      source: 'YouTube',
      categoryId: cat('Inspiration'),
      tags: ['ideas'],
      createdAt: now - 8 * D,
      cover: cover('#1b2a4a', '#5aa0e6', 'hill'),
    },
    {
      url: 'https://www.instagram.com/reel/sample-film/',
      type: 'reel',
      title: 'The quiet final scene everyone misses in this old crime drama',
      creator: 'frame.by.frame',
      source: 'Instagram',
      categoryId: cat('Movies'),
      tags: ['movie'],
      createdAt: now - 7 * D,
      cover: cover('#3a2b25', '#9a7a62', 'person'),
    },
    {
      url: 'https://example.com/old-link-1',
      type: 'link',
      title: 'Old sale page, check again later',
      creator: '',
      source: 'Example',
      categoryId: cat('Delete'),
      tags: [],
      createdAt: now - 12 * D,
      cover: '',
    },
    {
      url: 'https://example.com/old-link-2',
      type: 'link',
      title: 'Random thread I meant to read',
      creator: '',
      source: 'Example',
      categoryId: cat('Delete'),
      tags: [],
      createdAt: now - 14 * D,
      cover: '',
    },
  ];
  for (const r of rows) {
    lib.saves.push({
      id: uid(),
      url: '',
      type: 'link',
      title: '',
      creator: '',
      source: '',
      categoryId: null,
      subtopics: [],
      tags: [],
      notes: [],
      place: null,
      favorite: false,
      remindAt: null,
      reminderId: null,
      createdAt: now,
      updatedAt: r.createdAt ?? now,
      cover: '',
      coverIsCustom: false,
      ...r,
    } as Save);
  }
  lib.saves.sort((a, b) => b.createdAt - a.createdAt);
  persist(true);
}
