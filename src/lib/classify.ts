// Guess the category and tags for a new save. Runs fully on the phone: no network, no cloud, no model download.
//
// How the guess works:
// 1. The save's words are split into tokens: caption and title words, hashtags, the link's site, the source app.
// 2. Each category starts with a built-in word list (Recipes, Travel, Style...). A category the user made starts
//    with its own name.
// 3. Every save already in a category teaches the guesser its words (a small Naive Bayes count table). So the more
//    the user sorts, the better it gets, and a change of category counts the next time.
// 4. Each category gets a score: how much more often the save's words show up in that category than everywhere.
//    Scores become chances that add up to 1, with a "not sure" option in the mix. The top category is picked
//    for the user only when it clearly wins.
import type { Category, Save } from './types';

// ---------- built-in word lists, keyed by lower-case default category name ----------

const SEEDS: Record<string, string> = {
  recipes: `recipe recipes cook cooking cooked bake baking baked kitchen dinner lunch breakfast brunch meal meals mealprep snack
    dessert cake cookie cookies brownie chocolate bread sourdough pasta spaghetti noodles ramen curry dal daal sabzi sabji paneer
    biryani pulao roti chapati paratha dosa idli sambar chutney masala tikka tandoori butter chicken mutton fish prawn egg eggs
    omelette salad soup sauce gravy airfryer oven stir fry fried roast grill grilled marinade spice spices ingredients tbsp tsp
    cup cups minutes chai coffee latte smoothie juice milkshake vegan vegetarian protein highprotein foodie food yummy delicious
    tasty homemade easyrecipe foodblogger instafood healthyfood healthyrecipes indianfood streetfood khana nashta halwa ladoo
    kheer pizza burger sandwich wrap tacos rice quinoa oats overnight granola tofu
    rajma chawal chole bhature poha upma khichdi raita naan kulcha tawa cooker kadai tadka jeera ghee atta maida besan chilla
    pakora samosa kachori momos maggi lassi kulfi jalebi gulab jamun barfi rasgulla payasam rasam appam puttu uttapam vada muffin
    pancake waffle cheesecake pie tart cupcake frosting dough flour yeast knead loaf bun mayo ketchup pesto hummus guacamole salsa
    tiffin lunchbox recipeoftheday cookwithme chef bhindi aloo gobi palak matar baingan kofta korma vindaloo kebab seekh shawarma
    fries nuggets steak salmon tuna shrimp mushroom broccoli spinach lentil chickpea sprouts millet ragi jowar bajra eggless boil
    simmer saute whisk chop grated serves flavour flavor crispy creamy spicy tangy cheese mozzarella`,
  travel: `travel traveling travelling traveller trip trips itinerary vacation holiday holidays getaway weekend roadtrip backpacking
    flight flights airport visa passport hotel hotels hostel resort stay airbnb booking beach beaches island islands mountain
    mountains trek trekking hike hiking trail trails camping waterfall lake sunset sunrise view views viewpoint destination
    destinations explore wanderlust travelgram traveltips placestovisit hiddengem hidden gems cafe cafes restaurant
    goa manali kasol ladakh leh spiti kerala munnar coorg ooty rishikesh himachal uttarakhand kashmir rajasthan jaipur udaipur
    varanasi pondicherry andaman meghalaya sikkim gokarna hampi mumbai delhi bangalore bengaluru hyderabad chennai kolkata
    bali thailand bangkok phuket vietnam japan tokyo kyoto dubai maldives europe paris italy rome switzerland swiss alps
    dolomites iceland london singapore srilanka nepal bhutan tour tours guide budget km drive
    chopta tungnath auli kedarnath badrinath valley pass snowfall glacier peak summit basecamp campsite tent stargazing village
    heritage fort palace temple monastery ghat backwaters houseboat safari wildlife sanctuary snorkeling scuba diving paragliding
    rafting cruise train railway ticket solo honeymoon evisa immigration forex layover luggage packing carryon map route stay
    homestay villa glamping agra darjeeling gangtok shillong cherrapunji kodaikanal wayanad alleppey varkala kovalam mysore
    chikmagalur madurai jaisalmer jodhpur pushkar amritsar shimla kasauli mussoorie nainital corbett tawang ziro kaziranga hanoi
    cambodia malaysia indonesia philippines korea seoul hongkong taiwan australia zealand america newyork canada scotland ireland
    france spain barcelona portugal lisbon greece santorini turkey istanbul cappadocia egypt morocco kenya zanzibar mauritius
    seychelles baku tbilisi almaty uzbekistan oman qatar`,
  style: `style fashion outfit outfits ootd fit fits look looks wear wearing wardrobe capsule dress dresses saree kurta lehenga
    shirt shirts tshirt tee jeans denim trousers pants chinos jacket blazer suit hoodie sweater sneakers shoes boots heels
    watch watches accessories jewelry jewellery bag bags sunglasses streetwear menswear womenswear mensfashion styling
    stylist haul thrift thrifted aesthetic grooming skincare skin serum sunscreen moisturizer moisturiser cleanser retinol
    makeup lipstick hair haircut hairstyle beard perfume fragrance cologne nails manicure color colours palette layering
    formal casual wedding ethnic festive partywear lookbook loafers derby brogues sandals socks belt tie cufflinks necklace
    bracelet earrings glasses spectacles frames eyewear cap hat scarf shawl dupatta sherwani bandhgala anarkali salwar blouse skirt
    shorts joggers cargo oversized fitted slim tailored tailoring fabric cotton linen silk wool knit checks stripes monochrome curly
    haircare shampoo conditioner hairfall dandruff frizz hairoil acne pimple pigmentation tan glow facewash toner spf shave shaving
    trimmer moustache fade undercut nailart kajal eyeliner foundation concealer blush shopping haul unboxing tryon`,
  wellness: `wellness health healthy fitness fit gym workout workouts exercise exercises training strength squat squats deadlift
    bench press pushup pushups pullup pullups plank core abs cardio hiit run running runner marathon walking
    yoga asana pranayama breathwork breathing meditation mindfulness mental mentalhealth anxiety stress calm sleep insomnia
    habit habits routine nutrition diet calories protein fatloss weightloss muscle gains hydration water fasting
    selfcare therapy journaling gratitude motivation discipline cycling swim swimming
    kettlebell dumbbell dumbbells barbell weights weightlifting powerlifting calisthenics bodyweight lunges burpees skipping
    crossfit pilates surya namaskar suryanamaskar asanas kapalbhati anulom vilom dopamine detox screentime burnout tired fatigue
    brain cortisol hormone hormones gut digestion bloating metabolism insulin sugar cholesterol heartrate vo2max endurance stamina
    halfmarathon 5k 10k pace tempo intervals sprint recovery restday sauna icebath supplements creatine whey vitamin magnesium
    omega electrolytes ayurveda ayurvedic wellbeing slowliving nightroutine morningroutine`,
  inspiration: `inspiration inspire inspiring inspired idea ideas creative creativity art artist artwork drawing draw sketch
    sketching painting paint illustration design designer graphic typography logo ui ux architecture interior interiors
    decor homedecor diy craft crafts handmade photography photo photographer quote quotes mindset success productivity
    startup business entrepreneur lesson lessons life story motivation wisdom book books reading learn learning tips
    hack hacks tutorial setup desk workspace anime manga animation
    ghibli calligraphy lettering handlettering brushpen ink charcoal portrait graphite pastel acrylic canvas sketchbook doodle
    comic comics concept 3d blender render procreate digitalart gallery museum exhibition sculpture ceramics pottery clay woodworking
    carpentry furniture tinyhouse loft cabin cozy interiordesign homeinspo plants garden gardening bonsai origami stationery
    bulletjournal notion coding programming developer app apps founder founders mindset philosophy stoic stoicism podcast ted talk`,
  physio: `physio physiotherapy physiotherapist physical therapy rehab rehabilitation injury injuries pain painful ache sore
    knee knees acl mcl meniscus patella patellar quad quads vmo hamstring hamstrings glute glutes hip hips pelvis pelvic
    back lowerback lumbar spine spinal disc sciatica posture neck shoulder shoulders rotator cuff elbow wrist ankle foot
    feet plantar fasciitis achilles tendon tendinitis tendinopathy ligament joint joints arthritis mobility stretch
    stretches stretching flexibility clamshell clamshells bridge bridges band banded resistance isometric eccentric
    activation alignment biomechanics doctor dpt chiropractor osteo massage foam roller
    frozen capsulitis itband stiffness stiff sitting ergonomic ergonomics typing carpal tunnel thumb forearm calf calves
    shin splints quadriceps adductor groin piriformis sacroiliac thoracic cervical trigger rom prehab strengthen strengthening
    painfree relief relieve tightness swelling inflammation brace taping kinesio surgery postop fracture osteoporosis scoliosis
    kyphosis flatfeet bunion hypermobility dumbbells`,
  movies: `movie movies film films cinema bollywood hollywood tollywood kollywood trailer teaser scene scenes actor actress
    director cast netflix prime primevideo hotstar disney hbo series show shows season episode episodes watch watchlist
    review reviews rating imdb letterboxd plot ending thriller horror comedy drama romance action scifi documentary
    anime marvel dc batman oscar oscars boxoffice theatre ott binge recommend recommendations soundtrack bgm dialogue
    kantara kgf rrr pushpa baahubali jawan pathaan dangal lagaan sholay drishyam manjummel premam mirzapur panchayat scam
    paatallok familyman farzi gullak pixar dreamworks avengers spiderman starwars harrypotter lotr nolan scorsese tarantino kubrick
    spielberg villeneuve fincher rajamouli climax interval twist spoiler spoilers cinematography cinematic longtake vfx cgi
    screenplay storytelling sequel prequel remake franchise cameo villain protagonist explained ranked feelgood rewatch theater
    imax fdfs blockbuster critic kdrama dramas sitcom tvshow webseries sonyliv zee5 jiocinema mubi criterion goosebumps`,
};

/** link sites that say a lot about the category */
const SITE_SEEDS: Record<string, string[]> = {
  recipes: ['allrecipes.com', 'hebbarskitchen.com', 'vegrecipesofindia.com', 'bbcgoodfood.com', 'seriouseats.com', 'nytimes.com/cooking'],
  travel: ['booking.com', 'airbnb.com', 'airbnb.co.in', 'tripadvisor.com', 'tripadvisor.in', 'makemytrip.com', 'maps.google.com', 'goo.gl', 'maps.app.goo.gl', 'google.com/maps', 'lonelyplanet.com', 'skyscanner.com'],
  style: ['myntra.com', 'ajio.com', 'zara.com', 'hm.com', 'uniqlo.com', 'nykaa.com', 'nykaafashion.com'],
  movies: ['imdb.com', 'letterboxd.com', 'netflix.com', 'primevideo.com', 'hotstar.com', 'rottentomatoes.com'],
  inspiration: ['behance.net', 'dribbble.com', 'pinterest.com', 'pin.it'],
};

/** knobs, tuned on the test captions */
export const tune = {
  seedWeight: 2, // a built-in word counts like being seen in this many saves
  alpha: 0.5, // smoothing for words a category has never seen
  notSure: 0.5, // score of the "not sure" option; higher means fewer automatic picks
  pickAt: 0.45, // pick for the user only at this chance or more…
  lead: 0.35, // …and this far ahead of the runner-up
  minScore: 2, // …and backed by more than one weak hint (one word like "drive" is not enough)
};

const STOP = new Set(
  `a an and are as at be but by for from has have how i if in into is it its just like me more most my no not of on or our
  out so than that the their them then there these they this to too up us was we what when where which who why will with you
  your yours about after again all also am any because been before being both can could did do does doing down during each few
  further had having he her here hers him his let made make many may might mine much must new now off once only other over own
  same she should some such through under until very via want way well were while would yes yet get got go going one two three
  day days time see read comment follow link bio dont don't im it's that's here's save share tag tags post reel reels video
  videos watch till end part instagram youtube tiktok www com https http amp th rd nd st fyp foryou foryoupage viral trending
  explore instagood reelsinstagram reelitfeelit explorepage trendingreels`.split(/\s+/),
);

// ---------- tokens ----------

/** "#KneePain" → kneepain; "recipes" → recipe; keeps Indian-language words written in English letters */
function norm(w: string): string {
  w = w.toLowerCase().replace(/^#+/, '');
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) w = w.slice(0, -1);
  return w;
}

// big apps where every kind of post lives: their name says nothing about the category
const MIXED_SITES = /(^|\.)(instagram\.com|youtube\.com|youtu\.be|tiktok\.com|facebook\.com|fb\.watch|x\.com|twitter\.com|reddit\.com|threads\.net|snapchat\.com|linkedin\.com|whatsapp\.com|t\.me|bit\.ly)$/;

function siteOf(url: string): string[] {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^(www|m|mobile)\./, '');
    if (MIXED_SITES.test(h)) return [];
    const out = ['site:' + h];
    const first = u.pathname.split('/').filter(Boolean)[0];
    if (first) out.push('site:' + h + '/' + first);
    return out;
  } catch {
    return [];
  }
}

export interface SaveText {
  title?: string;
  caption?: string;
  creator?: string;
  url?: string;
  source?: string;
  type?: string;
  tags?: string[];
  notes?: string[];
  subtopics?: string[];
}

/** split camelCase or joined hashtags a little: #KneePainRelief → knee pain relief */
function splitTag(raw: string): string[] {
  const parts = raw.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_]+/);
  return parts.length > 1 ? parts : [];
}

export function tokens(t: SaveText): string[] {
  const out: string[] = [];
  const text = [t.title, t.caption, t.creator, ...(t.notes ?? []), ...(t.subtopics ?? [])].filter(Boolean).join(' ');
  const clean = text.replace(/https?:\/\/\S+/g, ' ');
  for (const m of clean.matchAll(/#?[\p{L}\p{N}]+/gu)) {
    const raw = m[0];
    if (raw.startsWith('#')) for (const p of splitTag(raw.slice(1))) out.push(norm(p));
    const w = norm(raw);
    if (w.length < 2 || STOP.has(w) || /^\d+$/.test(w)) continue;
    out.push(w);
  }
  for (const tag of t.tags ?? []) for (const p of tag.toLowerCase().split(/\s+/)) if (p) out.push(norm(p));
  // the link's site stands in for the app it came from (instagram.com/reel, youtube.com…)
  if (t.url) out.push(...siteOf(t.url));
  return out;
}

export function saveText(s: Save): SaveText {
  return {
    title: s.title,
    creator: s.creator,
    url: s.url,
    source: s.source,
    type: s.type,
    tags: s.tags,
    notes: s.notes.map((n) => n.text),
    subtopics: s.subtopics,
  };
}

// ---------- the count table ----------

interface Model {
  /** per category: token → count */
  counts: Map<string, Map<string, number>>;
  totals: Map<string, number>;
  /** all categories together */
  all: Map<string, number>;
  allTotal: number;
  vocab: number;
}

let cache: { key: string; model: Model } | null = null;

function modelKey(categories: Category[], saves: Save[]): string {
  let h = saves.length;
  for (const s of saves) h = (h * 31 + (s.updatedAt % 100000) + (s.categoryId ? s.categoryId.length : 0)) >>> 0;
  return categories.map((c) => c.id + c.name).join('|') + '#' + h + '#' + tune.seedWeight + tune.alpha;
}

function bump(m: Map<string, number>, k: string, n: number) {
  m.set(k, (m.get(k) || 0) + n);
}

export function buildModel(categories: Category[], saves: Save[]): Model {
  const key = modelKey(categories, saves);
  if (cache && cache.key === key) return cache.model;
  const counts = new Map<string, Map<string, number>>();
  const totals = new Map<string, number>();
  const all = new Map<string, number>();
  let allTotal = 0;
  const add = (cid: string, tok: string, n: number) => {
    let m = counts.get(cid);
    if (!m) counts.set(cid, (m = new Map()));
    bump(m, tok, n);
    bump(totals, cid, n);
    bump(all, tok, n);
    allTotal += n;
  };
  for (const c of categories) {
    counts.set(c.id, new Map());
    const name = c.name.toLowerCase();
    // its own name is always a strong hint ("Physio" → physio, #physio)
    for (const w of name.split(/\s+/)) if (w) add(c.id, norm(w), tune.seedWeight * 2);
    const seed = SEEDS[name];
    if (seed) for (const w of seed.split(/\s+/)) if (w) add(c.id, norm(w), tune.seedWeight);
    for (const site of SITE_SEEDS[name] ?? []) add(c.id, 'site:' + site, tune.seedWeight * 2);
  }
  // learn from the user's own sorting: each word once per save
  for (const s of saves) {
    if (!s.categoryId || !counts.has(s.categoryId)) continue;
    for (const tok of new Set(tokens(saveText(s)))) add(s.categoryId, tok, 1);
  }
  const model = { counts, totals, all, allTotal, vocab: all.size + 1 };
  cache = { key, model };
  return model;
}

// ---------- the guess ----------

export interface Guess {
  /** best first, with chances that add up to 1 together with "not sure" */
  ranked: { id: string; p: number }[];
  /** set only when the top one clearly wins */
  pick: string | null;
}

export function guessCategory(t: SaveText, categories: Category[], saves: Save[]): Guess {
  const m = buildModel(categories, saves);
  const toks = tokens(t);
  const scores: { id: string; s: number }[] = [];
  // a word found in most categories (like instagram.com, "best", "how") tells little, so it counts for less
  const spread = new Map<string, number>();
  for (const tok of new Set(toks)) {
    let k = 0;
    for (const c of categories) if (m.counts.get(c.id)!.get(tok)) k++;
    spread.set(tok, k);
  }
  const C = Math.max(2, categories.length);
  for (const c of categories) {
    const cm = m.counts.get(c.id)!;
    const ct = (m.totals.get(c.id) || 0) + tune.alpha * m.vocab;
    let s = 0;
    for (const tok of toks) {
      const seen = m.all.get(tok);
      if (!seen) continue; // a word nobody has seen says nothing
      const n = cm.get(tok) || 0;
      if (!n) continue; // only words this category has seen can vote for it (small categories would win on smoothing alone)
      const inCat = (n + tune.alpha) / ct;
      const overall = (seen + tune.alpha) / (m.allTotal + tune.alpha * m.vocab);
      // only words that lean toward this category add to it; this keeps long captions from drowning short ones
      const rare = Math.log(C / spread.get(tok)!) / Math.log(C);
      s += Math.max(0, Math.log(inCat / overall)) * rare;
    }
    scores.push({ id: c.id, s });
  }
  const top = Math.max(tune.notSure, ...scores.map((x) => x.s));
  const exp = scores.map((x) => ({ id: x.id, e: Math.exp(x.s - top) }));
  const none = Math.exp(tune.notSure - top);
  const sum = none + exp.reduce((a, x) => a + x.e, 0);
  const ranked = exp
    .map((x, i) => ({ id: x.id, p: x.e / sum, s: scores[i].s }))
    .filter((x) => x.s > 0 && x.p > 0.02)
    .map(({ id, p }) => ({ id, p }))
    .sort((a, b) => b.p - a.p);
  const [a, b] = ranked;
  const topScore = scores.find((x) => x.id === a?.id)?.s ?? 0;
  const pick = a && a.p >= tune.pickAt && a.p - (b?.p ?? 0) >= tune.lead && topScore >= tune.minScore ? a.id : null;
  return { ranked, pick };
}

// ---------- tags ----------

const GENERIC_TAGS = /^(fyp|foryou|foryoupage|viral|trending|reels?|explore|explorepage|instagood|reelsinstagram|reelitfeelit|trendingreels|love|instadaily|photooftheday|follow|like|likes|share|insta|instagram|youtube|shorts|tiktok|video)$/;

/** a tag to offer, and whether it starts picked (the user's own tags and the post's hashtags do; guessed words don't) */
export interface TagIdea {
  tag: string;
  on: boolean;
}

/** tags to offer: the user's own tags found in the text, hashtags, then words that stand out against the library */
export function suggestTagsFor(t: SaveText, saves: Save[], max = 8): TagIdea[] {
  const out: TagIdea[] = [];
  const add = (x: string, on: boolean) => {
    x = x.trim().toLowerCase();
    if (x && x.length >= 2 && x.length <= 24 && !out.some((o) => o.tag === x) && !GENERIC_TAGS.test(x)) out.push({ tag: x, on });
  };
  const text = [t.title, t.caption, t.creator].filter(Boolean).join(' ');
  const lower = ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}#]+/gu, ' ') + ' ';

  // 1. tags the user already uses that show up in the text, most used first
  const known = new Map<string, number>();
  for (const s of saves) for (const x of s.tags) bump(known, x.toLowerCase(), 1);
  for (const [x] of [...known.entries()].sort((a, b) => b[1] - a[1]))
    if (lower.includes(' ' + x + ' ') || lower.includes(' #' + x.replace(/\s+/g, '') + ' ')) add(x, true);

  // 2. hashtags, as written
  for (const h of text.matchAll(/#([\p{L}\p{N}_]+)/gu)) add(h[1], true);

  // 3. words that are frequent here but rare in the library (TF-IDF), offered but not picked
  const docs = saves.length + 1;
  const df = new Map<string, number>();
  for (const s of saves) for (const w of new Set(tokens({ title: s.title, tags: s.tags }))) bump(df, w, 1);
  const tf = new Map<string, number>();
  for (const w of tokens({ title: t.title, caption: t.caption })) if (!w.includes(':') && w.length > 3 && !/^\d/.test(w)) bump(tf, w, 1);
  [...tf.entries()]
    .map(([w, n]) => ({ w, score: n * Math.log((docs + 1) / ((df.get(w) || 0) + 1)) + w.length / 100 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .forEach((x) => add(x.w, false));
  return out.slice(0, max);
}
