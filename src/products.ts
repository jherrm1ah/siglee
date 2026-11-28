/** Product photos (made by the Siglee team, no brands). Items without one keep their icon. */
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
  "gas refill": "cooking-gas",
};

export function photoOf(item: string): string | null {
  const slug = PHOTOS[item.toLowerCase().trim()];
  return slug ? `${import.meta.env.BASE_URL}products/${slug}.webp` : null;
}
