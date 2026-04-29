export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const TILE_SIZE = 60;

export const affinities = ["Ember", "Tidal", "Verdant", "Static", "Granite", "Breeze"];

export const affinityChart = {
  Ember: { Verdant: 1.5, Tidal: 0.75, Granite: 0.75 },
  Tidal: { Ember: 1.5, Static: 0.75, Verdant: 0.75 },
  Verdant: { Tidal: 1.5, Ember: 0.75, Breeze: 0.75 },
  Static: { Tidal: 1.5, Granite: 0.75, Verdant: 0.75 },
  Granite: { Static: 1.5, Breeze: 0.75, Tidal: 0.75 },
  Breeze: { Verdant: 1.5, Granite: 1.5, Static: 0.75 },
};

export const skillBook = {
  Ember: ["Cinder Tap", "Glow Burst"],
  Tidal: ["Ripple Lash", "Mist Drop"],
  Verdant: ["Leaf Nudge", "Root Snare"],
  Static: ["Volt Flick", "Bright Snap"],
  Granite: ["Pebble Bash", "Ridge Push"],
  Breeze: ["Gust Peck", "Sky Thread"],
};

export const creatureTemplates = [
  {
    name: "Embermote",
    level: 3,
    maxHp: 28,
    hp: 28,
    attack: 9,
    defense: 5,
    speed: 7,
    affinity: "Ember",
    skills: ["Cinder Tap", "Glow Burst"],
    exp: 0,
  },
  {
    name: "Dewbun",
    level: 3,
    maxHp: 32,
    hp: 32,
    attack: 7,
    defense: 6,
    speed: 6,
    affinity: "Tidal",
    skills: ["Ripple Lash", "Mist Drop"],
    exp: 0,
  },
  {
    name: "Mosscalf",
    level: 4,
    maxHp: 36,
    hp: 36,
    attack: 8,
    defense: 8,
    speed: 4,
    affinity: "Verdant",
    skills: ["Leaf Nudge", "Root Snare"],
    exp: 0,
  },
  {
    name: "Sparkit",
    level: 4,
    maxHp: 26,
    hp: 26,
    attack: 10,
    defense: 4,
    speed: 10,
    affinity: "Static",
    skills: ["Volt Flick", "Bright Snap"],
    exp: 0,
  },
  {
    name: "Stonehog",
    level: 5,
    maxHp: 42,
    hp: 42,
    attack: 9,
    defense: 10,
    speed: 3,
    affinity: "Granite",
    skills: ["Pebble Bash", "Ridge Push"],
    exp: 0,
  },
  {
    name: "Galeowl",
    level: 5,
    maxHp: 30,
    hp: 30,
    attack: 9,
    defense: 6,
    speed: 11,
    affinity: "Breeze",
    skills: ["Gust Peck", "Sky Thread"],
    exp: 0,
  },
  {
    name: "Umbray",
    level: 6,
    maxHp: 34,
    hp: 34,
    attack: 11,
    defense: 7,
    speed: 8,
    affinity: "Static",
    skills: ["Bright Snap", "Volt Flick"],
    exp: 0,
  },
  {
    name: "Bloomimp",
    level: 6,
    maxHp: 38,
    hp: 38,
    attack: 10,
    defense: 7,
    speed: 7,
    affinity: "Verdant",
    skills: ["Root Snare", "Leaf Nudge"],
    exp: 0,
  },
];

export const starterCreature = {
  name: "Dewbun",
  level: 5,
  maxHp: 40,
  hp: 40,
  attack: 10,
  defense: 8,
  speed: 8,
  affinity: "Tidal",
  skills: ["Ripple Lash", "Mist Drop"],
  exp: 0,
};

export const mapRows = [
  "TTTTTTTTTTTTTTTT",
  "TGGGGGRRRRGGGGGT",
  "TGGGGRRRRRRGGGGGT",
  "TGGRRRGGGGRRRGGT",
  "TRRRGGGWWGGGRRRT",
  "TRRGGGGWWGGGGRRT",
  "TGGGRRRGGGRRRGGT",
  "TGGGGGRRRRGGGGGT",
  "TGGGGGGRRGGGGGGT",
];

export const tileLegend = {
  G: "grass",
  R: "road",
  W: "water",
  T: "tree",
  B: "rock",
};

export function cloneCreature(creature, levelOffset = 0) {
  const copy = structuredClone(creature);
  if (levelOffset !== 0) {
    for (let i = 0; i < Math.abs(levelOffset); i += 1) {
      const direction = Math.sign(levelOffset);
      copy.level += direction;
      copy.maxHp += direction * 4;
      copy.attack += direction;
      copy.defense += direction;
      copy.speed += direction > 0 && i % 2 === 0 ? 1 : 0;
    }
  }
  copy.maxHp = Math.max(12, copy.maxHp);
  copy.hp = copy.maxHp;
  copy.exp = copy.exp ?? 0;
  return copy;
}

export function createWildCreature() {
  const base = creatureTemplates[Math.floor(Math.random() * creatureTemplates.length)];
  const levelOffset = Math.floor(Math.random() * 3) - 1;
  return cloneCreature(base, levelOffset);
}

export function expForNextLevel(level) {
  return 24 + level * 12;
}

export function expRewardFor(creature) {
  return 16 + creature.level * 8;
}
