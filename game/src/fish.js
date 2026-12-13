// Deep Drop — species table and catch rolls.
export const SPECIES = [
  { name: "Pond Minnow",   rarity: "Common",    color: "#9fd8e8", belly: "#e8f7fb", minKg: 0.1, maxKg: 0.6,  price: 2,   strength: 0.25, depth: 0.25 },
  { name: "Amber Perch",   rarity: "Common",    color: "#f2b04e", belly: "#ffe3ae", minKg: 0.4, maxKg: 1.8,  price: 6,   strength: 0.4,  depth: 0.4 },
  { name: "Moss Carp",     rarity: "Common",    color: "#7fae5a", belly: "#dcebC4", minKg: 1.0, maxKg: 4.5,  price: 11,  strength: 0.55, depth: 0.55 },
  { name: "Silver Dace",   rarity: "Uncommon",  color: "#cfd8e3", belly: "#ffffff", minKg: 0.8, maxKg: 3.0,  price: 18,  strength: 0.65, depth: 0.5 },
  { name: "Ember Trout",   rarity: "Uncommon",  color: "#e06a4e", belly: "#ffd9c9", minKg: 1.5, maxKg: 6.0,  price: 30,  strength: 0.8,  depth: 0.65 },
  { name: "Moon Catfish",  rarity: "Rare",      color: "#5a6fae", belly: "#c9d4f2", minKg: 3.0, maxKg: 12.0, price: 65,  strength: 1.0,  depth: 0.8 },
  { name: "Glass Eel",     rarity: "Rare",      color: "#8fe3d0", belly: "#eafff8", minKg: 2.0, maxKg: 8.0,  price: 90,  strength: 1.15, depth: 0.88 },
  { name: "Abyss Lantern", rarity: "Legendary", color: "#3b2d5e", belly: "#8f7fd6", minKg: 8.0, maxKg: 26.0, price: 240, strength: 1.45, depth: 0.97 },
];

const RARITY_WEIGHT = { Common: 46, Uncommon: 26, Rare: 11, Legendary: 2.2 };

// Deeper casts (power closer to 1) shift the table toward rarer fish.
export function rollFish(power, rng = Math.random) {
  const depthBoost = 0.35 + power * 1.5;
  let total = 0;
  const weights = SPECIES.map((s) => {
    const rare = s.rarity === "Rare" || s.rarity === "Legendary";
    const w = RARITY_WEIGHT[s.rarity] * (rare ? depthBoost : 1.15 - power * 0.35);
    total += w;
    return w;
  });
  let pick = rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    pick -= weights[i];
    if (pick <= 0) { species = SPECIES[i]; break; }
  }
  const t = Math.pow(rng(), 1.6); // most fish land near the small end
  const kg = +(species.minKg + t * (species.maxKg - species.minKg)).toFixed(2);
  const value = Math.max(1, Math.round(species.price * (0.55 + (kg / species.maxKg) * 1.15)));
  return { ...species, kg, value };
}
