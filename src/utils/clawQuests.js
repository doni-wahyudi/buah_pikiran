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

// 3D Cabinet World Bounds:
// X in [-1.32, 1.32] (left wall -> right wall), prize chute occupies front-left corner: X in [-1.24, -0.70], Z in [0.22, 0.78]
// Z in [-0.78, 0.78] (back glass -> front glass)
// Y in [0.0, 1.48] (floor -> ceiling rail)
export const WORLD_BOUNDS = {
  minX: -1.12,
  maxX: 1.12,
  minZ: -0.66,
  maxZ: 0.66,
  chuteX: -0.97,
  chuteZ: 0.50,
  floorY: 0,
  ceilingY: 1.48
};

export function isInsideChuteZone(x, z) {
  return x < -0.62 && z > 0.14;
}

// Randomly generate a settled 3D mound of 14 Buah Pikiran dolls in (x, y, z) space
export function createRandomDollPile() {
  const typesPool = [...MASCOT_TYPES];
  while (typesPool.length < DOLL_COUNT) {
    const randType = MASCOT_TYPES[Math.floor(Math.random() * MASCOT_TYPES.length)];
    typesPool.push(randType);
  }
  for (let i = typesPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [typesPool[i], typesPool[j]] = [typesPool[j], typesPool[i]];
  }

  // 10 base dolls spread across the 3D floor (avoiding the front-left chute), plus 4 top-mound dolls stacked cleanly on top
  const dolls = [];
  let seq = 0;

  // Base floor anchors spread across the wide 3D cabinet floor
  const baseAnchors = [
    { x: -0.94, z: -0.50 },
    { x: -0.44, z: -0.52 },
    { x: 0.08, z: -0.50 },
    { x: 0.58, z: -0.48 },
    { x: 1.00, z: -0.44 },
    { x: -0.78, z: -0.08 },
    { x: -0.24, z: -0.08 },
    { x: 0.30, z: -0.06 },
    { x: 0.84, z: -0.04 },
    { x: 0.16, z: 0.38 }
  ];

  // Top-mound anchors perched naturally over the dense center/right pile
  const topAnchors = [
    { x: -0.48, z: -0.28 },
    { x: 0.04, z: -0.26 },
    { x: 0.56, z: -0.22 },
    { x: 0.78, z: 0.36 }
  ];

  const placeLayer = (anchors, layer) => {
    anchors.forEach((anchor) => {
      const jitterX = (Math.random() - 0.5) * 0.24;
      const jitterZ = (Math.random() - 0.5) * 0.18;
      let x = Math.max(-1.04, Math.min(1.04, +(anchor.x + jitterX).toFixed(3)));
      let z = Math.max(-0.62, Math.min(0.56, +(anchor.z + jitterZ).toFixed(3)));

      // Keep clear of the front-left prize chute box
      if (isInsideChuteZone(x, z)) {
        if (Math.random() < 0.5) {
          x = Math.max(-0.50, x + 0.52);
        } else {
          z = Math.min(0.02, z - 0.36);
        }
      }

      const y = layer === 'top' ? +(0.17 + Math.random() * 0.06).toFixed(3) : 0;
      const tilt = +((Math.random() - 0.5) * 0.48).toFixed(3); // radians
      const template = MASCOT_TEMPLATES[typesPool[seq]];
      seq += 1;

      dolls.push({
        ...template,
        id: `doll3d-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
        layer,
        x,
        y,
        z,
        tilt
      });
    });
  };

  placeLayer(baseAnchors, 'floor');
  placeLayer(topAnchors, 'top');

  return dolls;
}
