/**
 * A shop's records: parsed from a CSV the owner adds (or from a receipt photo,
 * read on the device). They never leave the device.
 *
 * CSV columns (header row, any order; unknown columns are ignored):
 *   date, type, item, qty, unit_price, cost, party, ref, time
 * type: sale | purchase | credit (sold on credit) | payment (money received) | expense | soldout
 */

export type RecordType = "sale" | "purchase" | "credit" | "payment" | "expense" | "soldout";

export interface Row {
  date: string; // YYYY-MM-DD
  type: RecordType;
  item: string;
  qty: number;
  unitPrice: number;
  /** Cost of goods per unit, for sales (lets us see margins). */
  cost?: number;
  party?: string;
  ref?: string;
  time?: string; // HH:MM
}

const TYPES: RecordType[] = ["sale", "purchase", "credit", "payment", "expense", "soldout"];

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const num = (s: string | undefined) => {
  const n = Number((s ?? "").replace(/[^\d.\-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export function parseCsv(text: string): { rows: Row[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], skipped: 0 };
  const head = splitCsvLine(lines[0]!).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const col = (name: string, ...alts: string[]) => [name, ...alts].map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const c = {
    date: col("date"),
    type: col("type", "kind"),
    item: col("item", "product", "description"),
    qty: col("qty", "quantity"),
    price: col("unit_price", "price"),
    cost: col("cost", "unit_cost"),
    party: col("party", "customer", "supplier"),
    ref: col("ref", "reference"),
    time: col("time"),
  };
  const rows: Row[] = [];
  let skipped = 0;
  for (const line of lines.slice(1)) {
    const f = splitCsvLine(line);
    const type = (f[c.type] ?? "").toLowerCase() as RecordType;
    const date = (f[c.date] ?? "").slice(0, 10);
    if (!TYPES.includes(type) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      skipped++;
      continue;
    }
    const row: Row = { date, type, item: (f[c.item] ?? "").toLowerCase(), qty: num(f[c.qty]) || 1, unitPrice: num(f[c.price]) };
    if (c.cost >= 0 && f[c.cost]) row.cost = num(f[c.cost]);
    if (c.party >= 0 && f[c.party]) row.party = f[c.party];
    if (c.ref >= 0 && f[c.ref]) row.ref = f[c.ref];
    if (c.time >= 0 && f[c.time]) row.time = f[c.time];
    rows.push(row);
  }
  return { rows, skipped };
}
