/** Product photos (made by the Siglee team with AI image tools). Items without one keep their icon. */
const PHOTOS: Record<string, string> = {
  tomato: "tomato",
  onion: "onion",
  pepper: "pepper",
  egg: "egg",
  maize: "maize",
  "jollof plate": "jollof-plate",
  "iron rods": "iron-rods",
  "roofing sheets": "roofing-sheets",
  tiles: "tiles",
  "cooking gas": "cooking-gas",
  flour: "flour",
  rice: "rice",
  sugar: "sugar",
  cement: "cement",
  paint: "paint",
  "bar soap": "bar-soap",
  fertilizer: "fertilizer",
  seeds: "seeds",
  "palm oil": "palm-oil",
  "cooking oil": "cooking-oil",
  "iced tea": "iced-tea",
  pasta: "pasta",
  spaghetti: "spaghetti",
  noodles: "noodles",
  "gas refill": "cooking-gas",
};

export function photoOf(item: string, size: "small" | "large" = "small"): string | null {
  const slug = PHOTOS[item.toLowerCase().trim()];
  return slug ? `${import.meta.env.BASE_URL}products/${size === "large" ? "large/" : ""}${slug}.webp` : null;
}
