// Generates the three sample shops' records (deterministic). Run: node scripts/make-samples.mjs
import { writeFileSync } from "node:fs";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jitter = (v, p = 0.04) => Math.round(v * (1 + (rnd() * 2 - 1) * p));
const END = Date.parse("2026-11-27T00:00:00Z");
const days = Array.from({ length: 35 }, (_, i) => new Date(END - (34 - i) * 86400000));
const iso = (d) => d.toISOString().slice(0, 10);
const recent = (d) => END - d.getTime() < 14 * 86400000;

function shop({ file, buys, sells, credit, soldout, dup, weakDay }) {
  const rows = [["date", "type", "item", "qty", "unit_price", "cost", "party", "ref", "time"]];
  for (const d of days) {
    const wd = d.getUTCDay();
    if (wd === 0) continue; // closed on Sundays
    for (const b of buys) if (b.every.includes(wd)) rows.push([iso(d), "purchase", b.item, b.qty, jitter(recent(d) ? b.price * (1 + b.rise) : b.price, 0.03), "", b.supplier, "", ""]);
    for (const s of sells) {
      const cost = recent(d) ? s.cost * (1 + s.costRise) : s.cost;
      const n = Math.round(s.qty * (wd === weakDay ? 0.55 : 1) * (0.85 + rnd() * 0.3));
      rows.push([iso(d), "sale", s.item, n, s.price, Math.round(cost), "", "", ""]);
    }
    if (soldout && wd === soldout.wd) rows.push([iso(d), "soldout", soldout.item, 0, 0, "", "", "", soldout.times[Math.floor(rnd() * soldout.times.length)]]);
  }
  for (const c of credit) rows.push([c.date, c.type, c.item, 1, c.amount, "", c.party, "", ""]);
  if (dup) for (let i = 0; i < 2; i++) rows.push([dup.date, "expense", dup.item, 1, dup.amount, "", dup.party, dup.ref, ""]);
  rows.sort((a, b) => (a[0] === "date" ? -1 : b[0] === "date" ? 1 : a[0].localeCompare(b[0])));
  writeFileSync(`public/samples/${file}`, rows.map((r) => r.join(",")).join("\n") + "\n");
  console.log(file, rows.length - 1, "rows");
}

// Ada's Kitchen, Lagos (naira)
shop({
  file: "ada-lagos.csv",
  buys: [
    { item: "tomato", qty: 2, price: 3700, rise: 0.22, every: [1, 4], supplier: "Alhaji Musa" },
    { item: "rice", qty: 1, price: 68000, rise: 0.02, every: [1], supplier: "Mile 12 Rice" },
    { item: "onion", qty: 1, price: 9000, rise: 0.0, every: [2], supplier: "Mama Kemi" },
    { item: "flour", qty: 1, price: 52000, rise: 0.03, every: [3], supplier: "Bola Flour" },
  ],
  sells: [
    { item: "stew pack", qty: 26, price: 1500, cost: 1035, costRise: 0.19 },
    { item: "jollof plate", qty: 40, price: 1200, cost: 700, costRise: 0.06 },
    { item: "bread", qty: 60, price: 500, cost: 330, costRise: 0.03 },
  ],
  credit: [
    { date: "2026-10-17", type: "credit", item: "catering", amount: 86000, party: "Mr. Bello" },
    { date: "2026-11-03", type: "credit", item: "catering", amount: 24000, party: "Mrs. Okafor" },
    { date: "2026-11-10", type: "payment", item: "catering", amount: 24000, party: "Mrs. Okafor" },
  ],
  soldout: { item: "bread", wd: 5, times: ["13:40", "13:55", "14:00", "13:30"] },
  dup: { date: "2026-11-12", item: "delivery", amount: 3500, party: "QuickRide", ref: "QR-88214" },
});

// Wanjiru's kiosk, Nairobi (shillings)
shop({
  file: "wanjiru-nairobi.csv",
  buys: [
    { item: "tomato", qty: 1, price: 2400, rise: 0.18, every: [1, 4], supplier: "Wakulima Market" },
    { item: "maize flour", qty: 2, price: 1900, rise: 0.01, every: [2], supplier: "Unga Depot" },
    { item: "sugar", qty: 1, price: 3600, rise: 0.04, every: [3], supplier: "Unga Depot" },
    { item: "cooking oil", qty: 1, price: 5200, rise: 0.06, every: [5], supplier: "Gikomba Oils" },
  ],
  sells: [
    { item: "githeri plate", qty: 30, price: 120, cost: 70, costRise: 0.04 },
    { item: "stew and chapati", qty: 24, price: 150, cost: 96, costRise: 0.16 },
    { item: "tea", qty: 50, price: 30, cost: 12, costRise: 0.02 },
  ],
  credit: [
    { date: "2026-10-28", type: "credit", item: "lunch account", amount: 3800, party: "Juma Garage" },
  ],
  weakDay: 2,
});

// Rizky's warung, Jakarta (rupiah)
shop({
  file: "rizky-jakarta.csv",
  buys: [
    { item: "tomato", qty: 3, price: 18000, rise: 0.25, every: [1, 3, 5], supplier: "Pasar Induk" },
    { item: "cooking oil", qty: 2, price: 36000, rise: 0.12, every: [2], supplier: "Toko Minyak" },
    { item: "rice", qty: 1, price: 680000, rise: 0.02, every: [1], supplier: "Beras Jaya" },
    { item: "egg", qty: 2, price: 29000, rise: 0.03, every: [4], supplier: "Pasar Induk" },
  ],
  sells: [
    { item: "nasi goreng", qty: 45, price: 18000, cost: 9800, costRise: 0.11 },
    { item: "sambal set", qty: 20, price: 12000, cost: 6500, costRise: 0.27 },
    { item: "iced tea", qty: 60, price: 5000, cost: 1500, costRise: 0.0 },
  ],
  credit: [],
  soldout: { item: "nasi goreng", wd: 6, times: ["19:30", "19:45", "20:00"] },
  dup: { date: "2026-11-18", item: "gas refill", amount: 22000, party: "Agen Gas", ref: "AG-5521" },
});
