export const MASCOT_TYPES = ['knight', 'researcher', 'orange', 'banana', 'peach-cheer'];

export const MASCOT_TEMPLATES = {
  knight: {
    artId: 'knight',
    name: 'Peach Knight',
    tagline: 'Brand campaigns crafted for category leaders.',
    ctaLabel: 'See Our Works',
    targetPage: 'works'
  },
  researcher: {
    artId: 'researcher',
    name: 'Peach Explorer',
    tagline: 'Strategy and culture built in Indonesia since 2019.',
    ctaLabel: 'About Buah Pikiran',
    targetPage: 'about'
  },
  orange: {
    artId: 'orange',
    name: 'Citrus Spark',
    tagline: 'SEO, AI search, and sharp editorial insights.',
    ctaLabel: 'Read Juicy Articles',
    targetPage: 'articles'
  },
  banana: {
    artId: 'banana',
    name: 'Banana Bunch',
    tagline: 'KOL storytelling, social media, and bold ideas.',
    ctaLabel: 'View Case Studies',
    targetPage: 'works'
  },
  'peach-cheer': {
    artId: 'peach-cheer',
    name: 'Peach Buddy',
    tagline: 'Ready to start your next digital project with us?',
    ctaLabel: 'Book a Discovery Call',
    targetPage: 'contact'
  }
};

export const DOLL_COUNT = 14;
export const INITIAL_COINS = 3;

export const COIN_QUESTS = [
  {
    id: 'home-scroll',
    label: 'Scroll down Homepage',
    actionLabel: 'Scroll Homepage',
    reward: 1,
    targetPage: 'home',
    scrollTargetId: 'home-testimonials'
  },
  {
    id: 'visit-about',
    label: 'Visit About Us',
    actionLabel: 'Visit About Us',
    reward: 2,
    targetPage: 'about'
  },
  {
    id: 'visit-works',
    label: 'Browse Our Works',
    actionLabel: 'See Our Works',
    reward: 2,
    targetPage: 'works'
  },
  {
    id: 'visit-case-study',
    label: 'Open a Case Study',
    actionLabel: 'Read Case Study',
    reward: 2,
    targetPage: 'case-study',
    params: { id: 'femmy-fyber' }
  },
  {
    id: 'visit-articles',
    label: 'Read Juicy Articles',
    actionLabel: 'Read Articles',
    reward: 1,
    targetPage: 'articles'
  },
  {
    id: 'visit-contact',
    label: 'Visit Contact Page',
    actionLabel: 'Open Contact',
    reward: 2,
    targetPage: 'contact'
  }
];

export const PAGE_TO_QUEST_ID = {
  about: 'visit-about',
  works: 'visit-works',
  'case-study': 'visit-case-study',
  articles: 'visit-articles',
  contact: 'visit-contact'
};

export function createRandomDollPile() {
  const typesPool = [...MASCOT_TYPES];
  while (typesPool.length < DOLL_COUNT) {
    const randType = MASCOT_TYPES[Math.floor(Math.random() * MASCOT_TYPES.length)];
    typesPool.push(randType);
  }
  for (let i = typesPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [typesPool[i], typesPool[j]] = [typesPool[j], typesPool[i]];
  }

  const layers = [
    ...Array(4).fill('top'),
    ...Array(5).fill('mid'),
    ...Array(5).fill('floor')
  ];

  const layerBuckets = { top: [], mid: [], floor: [] };
  layers.forEach((layer, idx) => layerBuckets[layer].push(idx));

  const dolls = [];
  let seq = 0;

  Object.entries(layerBuckets).forEach(([layer, indices]) => {
    const count = indices.length;
    const minSpan = layer === 'top' ? 35 : 30;
    const maxSpan = layer === 'top' ? 84 : 89;
    const step = count > 1 ? (maxSpan - minSpan) / (count - 1) : 0;

    indices.forEach((poolIdx, i) => {
      const base = minSpan + i * step;
      const jitter = (Math.random() - 0.5) * (layer === 'top' ? 9 : 7);
      const x = Math.max(29, Math.min(89, +(base + jitter).toFixed(1)));
      const tilt = +((Math.random() - 0.5) * 44).toFixed(1);
      const bottomPx =
        layer === 'top'
          ? Math.round(52 + Math.random() * 14)
          : layer === 'mid'
          ? Math.round(33 + Math.random() * 12)
          : Math.round(16 + Math.random() * 7);

      const template = MASCOT_TEMPLATES[typesPool[poolIdx]];
      seq += 1;
      dolls.push({
        ...template,
        id: `doll-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
        layer,
        x,
        bottomPx,
        tilt
      });
    });
  });

  return dolls;
}
