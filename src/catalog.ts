/**
 * Product categories, so any kind of shop can find its goods in the network:
 * food stalls, hardware stores, paint shops, kiosks, farm suppliers.
 */
export type CategoryId = "food" | "building" | "household" | "energy" | "farm" | "phones" | "other";

export const CATEGORIES: { id: Exclude<CategoryId, "other">; label: string; items: string[]; words: RegExp }[] = [
  {
    id: "food",
    label: "Food & groceries",
    items: ["tomato", "pepper", "onion", "rice", "flour", "maize flour", "sugar", "egg", "maize", "pasta", "spaghetti", "noodles", "palm oil", "cooking oil", "pork", "plantain", "sausage", "shrimp", "cabbage", "ground beef", "beef", "carrot", "potato", "ginger", "turkey", "cucumber", "crayfish", "lettuce", "fish", "black pepper", "paprika", "garlic powder", "onion powder", "tomato paste", "cheese", "oats", "granola", "cereal", "bread", "tea", "iced tea", "jollof plate", "stew pack", "stew and chapati", "githeri plate", "nasi goreng", "sambal set", "catering", "lunch account"],
    words: /oat|granola|muesli|cereal|flakes|paprika|cheese|powder|paste|tomato|onion|pepper|rice|pasta|spaghetti|noodle|plantain|sausage|shrimp|prawn|crayfish|cabbage|carrot|potato|ginger|garlic|turkey|cucumber|lettuce|pork|flour|sugar|egg|oil|bread|tea|coffee|milk|meat|fish|chicken|beans|yam|maize|plate|meal|stew|soup|fruit|vegetable|spice|salt/,
  },
  {
    id: "building",
    label: "Building materials",
    items: ["cement", "tiles", "paint", "iron rods", "roofing sheets", "sand", "nails"],
    words: /cement|tile|paint|rod|iron|steel|roof|sand|gravel|block|brick|nail|plank|timber|wood|pipe|plumb|wire|glass/,
  },
  {
    id: "household",
    label: "Household",
    items: ["detergent", "bar soap", "toilet roll"],
    words: /soap|detergent|bleach|toilet|tissue|diaper|nappy|broom|bucket|cleaning|toothpaste/,
  },
  {
    id: "energy",
    label: "Fuel & energy",
    items: ["cooking gas", "kerosene", "gas refill", "charcoal"],
    words: /gas|kerosene|diesel|petrol|fuel|charcoal|battery|solar/,
  },
  {
    id: "phones",
    label: "Phones & accessories",
    items: ["phone", "smartphone", "earbuds", "power bank", "phone charger", "screen protector", "phone case", "data bundle"],
    words: /phone|earbud|earphone|headphone|power ?bank|charger|screen protector|airtime|data bundle|memory card|usb|cable/,
  },
  {
    id: "farm",
    label: "Farm inputs",
    items: ["fertilizer", "seeds", "animal feed"],
    words: /fertili[sz]er|seed|feed|pesticide|herbicide|manure/,
  },
];

export function categoryOf(item: string): CategoryId {
  const s = item.toLowerCase().trim();
  const exact = CATEGORIES.find((c) => c.items.includes(s));
  if (exact) return exact.id;
  return CATEGORIES.find((c) => c.words.test(s))?.id ?? "other";
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Other";
}
