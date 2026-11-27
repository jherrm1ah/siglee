/** The shop on this device, and the three sample shops for trying Siglee. */
export interface Shop {
  name: string;
  owner: string;
  city: string;
  country: string;
  currency: string;
  /** Sample shop (demo records) or the owner's own. */
  sample?: string;
}

export const SAMPLES: (Shop & { file: string; kind: string })[] = [
  { name: "Ada's Kitchen", owner: "Ada", city: "Lagos", country: "Nigeria", currency: "₦", file: "ada-lagos.csv", kind: "Food stall", sample: "ada" },
  { name: "Wanjiru's Kiosk", owner: "Wanjiru", city: "Nairobi", country: "Kenya", currency: "KSh ", file: "wanjiru-nairobi.csv", kind: "Lunch kiosk", sample: "wanjiru" },
  { name: "Warung Rizky", owner: "Rizky", city: "Jakarta", country: "Indonesia", currency: "Rp ", file: "rizky-jakarta.csv", kind: "Street food", sample: "rizky" },
];

export const CURRENCIES = ["₦", "KSh ", "GH₵", "Rp ", "৳", "R$", "MX$", "$", "€", "£", "₹"];
