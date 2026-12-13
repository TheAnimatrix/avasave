// Home shortcuts: "What hurts?" (body-part sub-topics) and "Today's pick" (one save a day).
import type { Category, Save } from './types';
import { isoDay } from './util';

const BODY = new Set(
  (
    'knee knees hip hips back neck shoulder shoulders glute glutes ankle ankles foot feet heel wrist wrists elbow elbows ' +
    'hamstring hamstrings quad quads calf calves core abs spine posture pelvis pelvic achilles shin shins groin thigh thighs ' +
    'leg legs arm arms hand hands jaw chest rib ribs sciatica plantar rotator'
  ).split(' '),
);

const PHYSIO = /physio|rehab|pain|injur|body|therapy|mobility/i;

function isBodyTopic(t: string): boolean {
  const x = t.trim().toLowerCase();
  if (BODY.has(x)) return true;
  return x.split(/[\s/&,-]+/).some((w) => BODY.has(w));
}

/** sub-topics that are about the body: every sub-topic in a physio-like category, plus body-part words anywhere */
export function hurtTopics(saves: Save[], categories: Category[]): { topic: string; count: number }[] {
  const physio = new Set(categories.filter((c) => PHYSIO.test(c.name)).map((c) => c.id));
  const m = new Map<string, { topic: string; count: number }>();
  for (const s of saves) {
    const inPhysio = !!s.categoryId && physio.has(s.categoryId);
    for (const t of new Set(s.subtopics)) {
      if (!inPhysio && !isBodyTopic(t)) continue;
      const k = t.trim().toLowerCase();
      const e = m.get(k);
      if (e) e.count++;
      else m.set(k, { topic: t.trim(), count: 1 });
    }
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

/** saves that have at least one of the body sub-topics */
export function hurtSaves(saves: Save[], topics: { topic: string }[], only = ''): Save[] {
  const keys = new Set((only ? [only] : topics.map((t) => t.topic)).map((t) => t.toLowerCase()));
  return saves
    .filter((s) => s.subtopics.some((t) => keys.has(t.trim().toLowerCase())))
    .sort((a, b) => b.createdAt - a.createdAt);
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** one save picked at random for the day; the same all day, a new one tomorrow */
export function todaysPick(saves: Save[], day = isoDay()): Save | null {
  if (!saves.length) return null;
  let best: Save | null = null;
  let bestScore = -1;
  for (const s of saves) {
    const score = hash(day + '|' + s.id);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}
