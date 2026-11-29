/**
 * Siglee in plain words. Turns findings, discoveries and price checks into
 * everyday English for business owners: what's happening, why it matters to
 * you, and what you could do. No jargon, no guarantees.
 */
import { money, type Finding } from "./analyze.ts";
import { categoryOf, type CategoryId } from "./catalog.ts";
import type { Discovery } from "./collective.ts";
import type { Impact } from "./impact.ts";
import type { FairCheck } from "./price.ts";

export type Tone = "up" | "good" | "amber" | "info";

export interface Update {
  id: string;
  item?: string;
  tag: string;
  tone: Tone;
  title: string;
  body: string;
  why?: string;
  todo?: string;
  /** The discovery or finding it comes from, so the screen can open it. */
  discovery?: Discovery;
}

export interface Idea {
  id: string;
  item?: string;
  title: string;
  why: string;
  steps: string[];
  worth: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const day = (w: string) => w.replace(/s$/, "");

export const SELLERS: Record<CategoryId, string> = {
  food: "food sellers",
  building: "building material sellers",
  household: "household goods shops",
  energy: "gas and fuel sellers",
  farm: "farm suppliers",
  phones: "phone and accessory shops",
  other: "shops",
};

/** One discovery, in plain words. */
export function plainDiscovery(d: Discovery, opts: { mine?: boolean; stake?: Impact | null; currency?: string } = {}): Update {
  const cur = opts.currency ?? "₦";
  const who = SELLERS[categoryOf(d.item)];
  if (d.kind === "demand") {
    return {
      id: d.id,
      item: d.item,
      tag: "People are buying more",
      tone: "good",
      title: `${cap(d.item)} sells out on ${d.title.match(/on (\w+)/)?.[1] ?? "busy days"}`,
      body: `Shops in ${d.cities.length} cities run out of ${d.item} on the same day of the week. Customers want more than shops are making.`,
      todo: `Have more ${d.item} ready on that day.`,
      discovery: d,
    };
  }
  const where = d.cities.slice(0, 3);
  const stake = opts.stake;
  return {
    id: d.id,
    item: d.item,
    tag: "Prices are rising",
    tone: "up",
    title: `${cap(d.item)} is getting more expensive`,
    body: `${cap(who)} in ${list(where)}${d.cities.length > 3 ? ` and ${d.cities.length - 3} more cities` : ""} are paying about ${d.band.replace(/^\+/, "")} more. When it happens in many places at once, it's usually a wider shortage, not one supplier.`,
    why: stake ? `You buy about ${stake.monthlyUnits} of these a month. If this continues, that's about ${money(stake.extraMonth, cur)} more next month.` : undefined,
    todo: stake
      ? stake.perishable
        ? `Buy one week ahead, or agree a fixed price with your supplier. That could save about ${money(stake.ahead.saves, cur)}.`
        : `Buy a few weeks ahead while the price is lower. That could save about ${money(stake.ahead.saves, cur)}.`
      : `If you sell ${d.item}, check your prices and buy ahead where you can.`,
    discovery: d,
  };
}

/** Everything happening, most relevant first. */
export function happening(discoveries: Discovery[], relevant: Set<string>, stakeOf: (d: Discovery) => Impact | null, currency: string): Update[] {
  const score = (d: Discovery) => (relevant.has(d.id) ? 0 : 10) + (d.kind === "cost" ? 0 : 1);
  return [...discoveries].sort((a, b) => score(a) - score(b)).map((d) => plainDiscovery(d, { mine: relevant.has(d.id), stake: relevant.has(d.id) ? stakeOf(d) : null, currency }));
}

/** Shops like yours: your prices against anonymous signals from shops around you. */
export function shopsLikeYours(checks: FairCheck[], findings: Finding[], discoveries: Discovery[], currency: string): Update[] {
  const out: Update[] = [];
  for (const c of [...checks].sort((a, b) => (a.verdict === "above" ? -1 : 0) - (b.verdict === "above" ? -1 : 0))) {
    const band = `${Math.max(0, Math.round(c.market.lo))}–${Math.round(c.market.hi)}%`;
    if (c.verdict === "above")
      out.push({
        id: `fair:${c.item}`,
        item: c.item,
        tag: "Worth checking",
        tone: "amber",
        title: `You may be paying too much for ${c.item}`,
        body: `Your supplier raised ${c.item} by ${c.yours}%. Other shops around ${c.market.where} only saw ${band}.`,
        todo: `Ask ${c.supplier ?? "your supplier"} about the price, or compare with another supplier. That's about ${money(c.extraMonth, currency)} a month.`,
      });
    else
      out.push({
        id: `fair:${c.item}`,
        item: c.item,
        tag: c.verdict === "below" ? "You're doing well" : "You're doing fine",
        tone: "good",
        title: `You're paying the same as other shops for ${c.item}`,
        body: c.verdict === "below" ? `You're paying less than other shops around ${c.market.where}. Your supplier is a good one.` : `Shops around ${c.market.where} are paying ${band} more for ${c.item} too. Keep your supplier for now.`,
      });
  }
  const soldOut = discoveries.filter((d) => d.kind === "demand");
  if (soldOut.length)
    out.push({
      id: "soldout",
      tag: "What other shops are running out of",
      tone: "info",
      title: soldOut.map((d) => `${cap(d.item)} on ${d.title.match(/on (\w+)/)?.[1] ?? "busy days"}`).join(" · "),
      body: "When many shops run out of the same thing, customers are asking for more of it.",
    });
  void findings;
  return out;
}

/** Ways to earn more (or lose less): practical, small, never a guarantee. */
export function ideas(findings: Finding[], relevant: Discovery[], stakeOf: (d: Discovery) => Impact | null, checks: FairCheck[], currency: string, demand: Discovery[]): Idea[] {
  const out: Idea[] = [];
  const m = (n: number) => money(n, currency);
  for (const f of findings) {
    if (f.kind === "soldout")
      out.push({
        id: f.id,
        item: String(f.facts.item),
        title: `Make more ${f.facts.item} on ${f.facts.weekday}`,
        why: `It sold out on ${f.facts.weekday} ${f.facts.times} weeks in a row${f.facts.by ? `, by ${f.facts.by}` : ""}. People came and left with nothing.`,
        steps: [`Make a little more next ${day(String(f.facts.weekday))}.`, "See if it still sells out.", "Keep going until it doesn't."],
        worth: "Worth trying",
      });
    if (f.kind === "margin")
      out.push({
        id: f.id,
        item: String(f.facts.item),
        title: `Raise your ${f.facts.item} price to ${m(Number(f.facts.suggested_price))}`,
        why: `Your costs went up, but the price stayed the same. You now keep ${f.facts.margin_now}% instead of ${f.facts.margin_before}%.`,
        steps: ["Raise it a little, not all at once.", "Tell regular customers why prices moved.", "Watch if sales drop."],
        worth: "Worth doing",
      });
    if (f.kind === "credit")
      out.push({
        id: f.id,
        title: `Collect ${m(Number(f.facts.amount))} from ${f.facts.party}`,
        why: `It has been ${f.facts.days} days. That money could buy stock this week.`,
        steps: ["Send a polite reminder.", "Offer to split it into two payments.", "Agree a date."],
        worth: "Do this week",
      });
    if (f.kind === "duplicate")
      out.push({
        id: f.id,
        title: `Get back ${m(Number(f.facts.amount))} you paid twice`,
        why: `You were charged twice with the same reference${f.facts.ref ? ` (${f.facts.ref})` : ""}.`,
        steps: ["Show the two receipts.", "Ask for a refund or credit."],
        worth: "Quick win",
      });
    if (f.kind === "weekday")
      out.push({
        id: f.id,
        title: `Bring more customers in on ${f.facts.weekday}`,
        why: `${f.facts.weekday} are your slowest days, about ${Math.abs(Number(f.facts.change_pct))}% below normal.`,
        steps: [`Try a small ${day(String(f.facts.weekday))} offer.`, "Tell your regular customers.", "See if it helps after two weeks."],
        worth: "Worth trying",
      });
  }
  for (const d of relevant) {
    const s = stakeOf(d);
    if (s && s.ahead.saves > 0)
      out.push({
        id: `ahead:${d.id}`,
        item: d.item,
        title: `Buy ${d.item} early this week`,
        why: `Prices are rising in ${d.cities.length} cities. Buying ${s.ahead.weeks === 1 ? "one week" : `${s.ahead.weeks} weeks`} ahead saves about ${m(s.ahead.saves)}.`,
        steps: [s.perishable ? "Only buy what you can store well." : "Buy what you'll use in the next few weeks.", "Or agree a fixed price with your supplier."],
        worth: "Worth doing",
      });
  }
  for (const c of checks.filter((x) => x.verdict === "above"))
    out.push({
      id: `fair:${c.item}`,
      item: c.item,
      title: `Pay less for ${c.item}`,
      why: `Your supplier charges more than other shops are paying: about ${m(c.extraMonth)} a month extra.`,
      steps: [`Ask ${c.supplier ?? "your supplier"} about the price.`, "Get one other quote.", "Show them what other shops pay."],
      worth: "Worth doing",
    });
  const sold = new Set(findings.map((f) => String(f.facts.item ?? "")));
  for (const d of demand.filter((x) => !sold.has(x.item)).slice(0, 1))
    out.push({
      id: `new:${d.id}`,
      item: d.item,
      title: `People may want ${d.item} from you`,
      why: `Shops in ${d.cities.length} cities run out of ${d.item}. If your customers would buy it, it could be worth stocking.`,
      steps: ["Start with a small quantity.", "Compare prices from suppliers.", "Ask a few regular customers first."],
      worth: "Worth exploring",
    });
  return out;
}

/** The one update for Home: what matters most to this shop today. */
export function headline(all: Update[], shops: Update[]): Update | undefined {
  return all.find((u) => u.why) ?? shops.find((u) => u.tone === "amber") ?? all[0];
}

export const QUESTIONS = [
  "What is happening in my business?",
  "What products are people buying more?",
  "Is there anything I should be worried about?",
  "What are other businesses doing?",
  "What product should I consider selling?",
  "How can I attract more customers?",
];

/** "Collect ₦86,000 from Mr. Bello" -> "collect ₦86,000 from Mr. Bello" (keeps names capitalised). */
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * Answers from what Siglee already knows, in plain words (on the device).
 * Returns null for questions that need general knowledge: those go to the cloud.
 */
export function answerPlain(q: string, ctx: { name: string; happening: Update[]; shops: Update[]; ideas: Idea[]; findings: Finding[] }): string | null {
  const s = q.toLowerCase();
  const top = (xs: { title: string }[], n = 3) => xs.slice(0, n).map((x) => x.title.replace(/\.$/, "")).join("; ");
  if (/what is happening|what's happening|my business|update/.test(s)) {
    const h = ctx.happening[0];
    const worry = ctx.shops.find((x) => x.tone === "amber");
    return [h ? `${h.title}. ${h.why ?? h.body}` : "Nothing big is changing around you right now.", worry ? `Also: ${worry.title}. ${worry.todo ?? ""}` : "", ctx.ideas[0] ? `One thing you could do this week: ${lowerFirst(ctx.ideas[0].title)}.` : ""].filter(Boolean).join(" ");
  }
  if (/buying more|selling more|popular|trend/.test(s)) {
    const d = ctx.happening.filter((x) => x.tone === "good");
    const own = ctx.findings.filter((f) => f.kind === "soldout");
    return [d.length ? `Across the network: ${top(d)}.` : "", own.length ? `In your own shop: ${own.map((f) => f.title).join("; ")}.` : ""].filter(Boolean).join(" ") || "Nothing is selling out more than usual right now.";
  }
  if (/worr|risk|problem|careful|affect/.test(s)) {
    const w = [...ctx.shops.filter((x) => x.tone === "amber"), ...ctx.happening.filter((x) => x.why)];
    const debt = ctx.findings.find((f) => f.kind === "credit");
    return [w.length ? w.map((x) => `${x.title}. ${x.todo ?? ""}`).join(" ") : "", debt ? `Also, ${debt.title}: ${debt.detail}` : ""].filter(Boolean).join(" ") || "Nothing worrying right now. Keep recording your sales and costs, and Siglee will tell you when something changes.";
  }
  if (/other business|other shops|competitor|around me/.test(s)) return ctx.shops.length ? ctx.shops.map((x) => `${x.title}. ${x.body}`).join(" ") : "Not enough shops near you have shared yet.";
  if (/should i (consider )?sell|new product|start selling|stock/.test(s)) {
    const n = ctx.ideas.find((i) => i.id.startsWith("new:"));
    return n ? `${n.title}. ${n.why} ${n.steps.join(" ")}` : "Nothing new stands out yet. Watch what other shops are running out of in What's happening.";
  }
  if (/save|money|earn|profit/.test(s)) return ctx.ideas.length ? `Here's what could help most: ${top(ctx.ideas)}.` : null;
  return null;
}

/** The network behind one product, from real shared notes: how many, how many saw a rise, where. Never who. */
export interface Network {
  notes: number;
  rising: number;
  cities: number;
  live: number;
}
export function networkFor(signals: { item: string; kind: string; mid: number; city: string; sample: boolean }[], item: string): Network | null {
  const s = signals.filter((x) => x.item === item);
  if (!s.length) return null;
  return {
    notes: s.length,
    rising: s.filter((x) => x.kind === "demand" || x.mid >= 10).length,
    cities: new Set(s.map((x) => x.city)).size,
    live: s.filter((x) => !x.sample).length,
  };
}

/** Business Pulse: three plain indicators from the shop's own records. */
export interface Pulse {
  profit: { label: string; good: boolean; note: string };
  costs: { label: string; good: boolean; note: string };
  owed: { label: string; good: boolean; note: string };
}
export function pulse(findings: Finding[], currency: string): Pulse {
  const margin = findings.find((f) => f.kind === "margin");
  const ups = findings.filter((f) => f.kind === "cost" && Number(f.facts.change_pct) > 0);
  const owed = findings.filter((f) => f.kind === "credit").reduce((a, f) => a + Number(f.facts.amount), 0);
  return {
    profit: margin ? { label: "Shrinking", good: false, note: `${cap(String(margin.facts.item))} now keeps ${margin.facts.margin_now}%` } : { label: "Healthy", good: true, note: "No item is losing margin" },
    costs: ups.length ? { label: "Rising", good: false, note: `${ups.map((f) => String(f.facts.item)).join(", ")} cost more` } : { label: "Steady", good: true, note: "What you buy costs about the same" },
    owed: owed ? { label: money(owed, currency), good: false, note: "From your records" } : { label: "None", good: true, note: "Nobody owes you" },
  };
}

/** After reading a receipt: each item against the last time you bought it. */
export function receiptCheck(read: { item: string; unit_price: number; type: string }[], before: { item: string; type: string; unitPrice: number; date: string }[], currency: string): string[] {
  const out: string[] = [];
  for (const r of read.filter((x) => x.type === "purchase")) {
    const last = before.filter((b) => b.type === "purchase" && b.item === r.item.toLowerCase()).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!last) {
      out.push(`${cap(r.item)}: ${money(r.unit_price, currency)}. First time Siglee has seen this item.`);
      continue;
    }
    const d = Math.round(r.unit_price - last.unitPrice);
    if (Math.abs(d) < 1) out.push(`${cap(r.item)}: same price as last time (${money(r.unit_price, currency)}).`);
    else if (d > 0) out.push(`${cap(r.item)}: ${money(d, currency)} more than last time (${money(last.unitPrice, currency)} then, ${money(r.unit_price, currency)} now). Review your selling price.`);
    else out.push(`${cap(r.item)}: ${money(-d, currency)} cheaper than last time. Good buy.`);
  }
  return out;
}
