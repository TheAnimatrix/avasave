// Simple on-device tag and category suggestions. No network, no model: just word lists.
import type { Category, Save } from './types';
import { tagIndex } from './store.svelte';

const STOP = new Set(
  `a an and are as at be but by for from has have how i if in into is it its just like me more most my no not of on or our out so than that the their them then there these they this to too up us was we what when where which who why will with you your yours about after again all also am any because been before being both can could did do does doing down during each few further had having he her here hers him his into let made make many may might mine much must new now off once only other over own same she should some such through under until very via want way well were while would yes yet get got go going one two three day days time see out read this comment follow link bio dont don't im it's that's here's`
    .split(/\s+/),
);

// words that hint a topic tag, and which category name they lean to
const TOPICS: { tag: string; words: string[]; category?: string }[] = [
  { tag: 'knee', words: ['knee', 'knees', 'acl', 'meniscus', 'patella'], category: 'physio' },
  { tag: 'hip', words: ['hip', 'hips', 'pelvis', 'pelvic'], category: 'physio' },
  { tag: 'glutes', words: ['glute', 'glutes', 'clamshell', 'clamshells', 'bridge'], category: 'physio' },
  { tag: 'back', words: ['back', 'spine', 'lumbar', 'posture', 'sciatica'], category: 'physio' },
  { tag: 'shoulder', words: ['shoulder', 'shoulders', 'rotator'], category: 'physio' },
  { tag: 'mobility', words: ['mobility', 'stretch', 'stretching', 'flexibility', 'warmup', 'warming'], category: 'physio' },
  { tag: 'banded', words: ['band', 'banded', 'resistance'], category: 'physio' },
  { tag: 'running', words: ['run', 'running', 'runner', 'marathon', 'jog'], category: 'wellness' },
  { tag: 'strength', words: ['strength', 'squat', 'deadlift', 'lift', 'gym', 'workout'], category: 'wellness' },
  { tag: 'yoga', words: ['yoga', 'asana', 'pranayama'], category: 'wellness' },
  { tag: 'sleep', words: ['sleep', 'insomnia', 'nap'], category: 'wellness' },
  { tag: 'recipe', words: ['recipe', 'recipes', 'cook', 'cooking', 'bake', 'baking', 'dinner', 'lunch', 'breakfast', 'meal'], category: 'recipes' },
  { tag: 'vegetarian', words: ['vegetarian', 'veg', 'paneer', 'tofu', 'vegan'], category: 'recipes' },
  { tag: 'dessert', words: ['dessert', 'cake', 'cookie', 'cookies', 'chocolate', 'sweet'], category: 'recipes' },
  { tag: 'pasta', words: ['pasta', 'spaghetti', 'noodles', 'ramen'], category: 'recipes' },
  { tag: 'travel', words: ['travel', 'trip', 'itinerary', 'visa', 'flight', 'hotel', 'hostel', 'backpacking'], category: 'travel' },
  { tag: 'hike', words: ['hike', 'hiking', 'trek', 'trekking', 'trail', 'mountain', 'mountains', 'dolomites', 'alps', 'himalaya'], category: 'travel' },
  { tag: 'beach', words: ['beach', 'island', 'goa', 'maldives', 'bali'], category: 'travel' },
  { tag: 'food spot', words: ['cafe', 'restaurant', 'street food', 'eatery'], category: 'travel' },
  { tag: 'outfit', words: ['outfit', 'ootd', 'fit', 'wear', 'wardrobe', 'dress', 'shirt', 'sneakers', 'jacket'], category: 'style' },
  { tag: 'skincare', words: ['skincare', 'skin', 'serum', 'sunscreen', 'moisturizer'], category: 'style' },
  { tag: 'hair', words: ['hair', 'haircut', 'hairstyle'], category: 'style' },
  { tag: 'movie', words: ['movie', 'movies', 'film', 'cinema', 'trailer', 'netflix', 'scene'], category: 'movies' },
  { tag: 'series', words: ['series', 'season', 'episode', 'show'], category: 'movies' },
  { tag: 'art', words: ['art', 'drawing', 'painting', 'sketch', 'illustration', 'design'], category: 'inspiration' },
  { tag: 'ideas', words: ['idea', 'ideas', 'inspiration', 'diy', 'craft'], category: 'inspiration' },
];

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .split(/[^a-z0-9#À-ɏ]+/)
    .filter(Boolean);
}

export function suggestTags(text: string, library: Save[], max = 5): string[] {
  const out: string[] = [];
  const add = (t: string) => {
    t = t.trim().toLowerCase();
    if (t && t.length <= 24 && !out.includes(t)) out.push(t);
  };
  const w = words(text);
  const set = new Set(w);
  const lower = ' ' + w.join(' ') + ' ';

  // 1. tags the user already uses that appear in the text
  const known = new Map<string, number>();
  for (const s of library) for (const t of s.tags) known.set(t, (known.get(t) || 0) + 1);
  for (const [t] of [...known.entries()].sort((a, b) => b[1] - a[1])) {
    if (lower.includes(' ' + t.toLowerCase() + ' ')) add(t);
  }
  // 2. topic words
  for (const topic of TOPICS) if (topic.words.some((x) => (x.includes(' ') ? lower.includes(' ' + x + ' ') : set.has(x)))) add(topic.tag);
  // 3. hashtags (skip generic ones)
  for (const x of w)
    if (x.startsWith('#') && x.length > 2 && !/^#(fyp|foryou|viral|trending|reels?|explore|instagood|reelsinstagram)$/.test(x)) add(x.slice(1));
  // 4. longest meaningful words as a last resort
  if (out.length < 2) {
    const freq = new Map<string, number>();
    for (const x of w) if (!x.startsWith('#') && x.length > 4 && !STOP.has(x) && !/^\d+$/.test(x)) freq.set(x, (freq.get(x) || 0) + 1);
    [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 2).forEach(([x]) => add(x));
  }
  return out.slice(0, max);
}

export function suggestCategory(text: string, tags: string[], categories: Category[], library: Save[]): string | null {
  const w = new Set(words(text));
  // category named in the text
  for (const c of categories) if (w.has(c.name.toLowerCase())) return c.id;
  // where saves with the same tags usually go
  const votes = new Map<string, number>();
  for (const s of library) {
    if (!s.categoryId) continue;
    const n = s.tags.filter((t) => tags.includes(t)).length;
    if (n) votes.set(s.categoryId, (votes.get(s.categoryId) || 0) + n);
  }
  const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best) return best[0];
  // topic word lists
  for (const topic of TOPICS) {
    if (!topic.category) continue;
    if (topic.words.some((x) => w.has(x)) || tags.includes(topic.tag)) {
      const c = categories.find((c) => c.name.toLowerCase() === topic.category);
      if (c) return c.id;
    }
  }
  return null;
}

// soft background + deep text, in the order the design uses them
const TAG_COLORS: [string, string][] = [
  ['#d2ebff', '#1e4a6d'],
  ['#caf2e7', '#005645'],
  ['#ffded9', '#6f2f2d'],
  ['#d9f0d3', '#2a5220'],
  ['#fee2ca', '#693a04'],
  ['#e7e3fe', '#483f6a'],
  ['#ffdce6', '#693245'],
  ['#fff1bf', '#5c4a00'],
];

/** each tag gets its color by its place in the list of all tags (most used first), like the design */
export function tagColor(tag: string): { bg: string; fg: string } {
  let i = tagIndex(tag);
  if (i === undefined) {
    let h = 0;
    for (const ch of tag.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    i = h;
  }
  const [bg, fg] = TAG_COLORS[i % TAG_COLORS.length];
  return { bg, fg };
}
