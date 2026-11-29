/**
 * The five main screens, in plain words: Home, What's happening?, Shops like
 * yours, Ideas, and Ask Siglee.
 */
import { useEffect, useRef, useState, type MouseEvent as RME, type ReactNode } from "react";
import { askCloud, askOnDevice, marketResearch, reminderOnDevice, type DeviceStatus } from "./ai";
import { money, type Finding } from "./analyze";
import { facts as recordFacts, summary as recordSummary } from "./ask";
import type { Discovery } from "./collective";
import { answerPlain, QUESTIONS, type Idea, type Network, type Pulse, type Update } from "./plain";
import { photoOf } from "./products";
import { ledger, LEDGER_EVENT, record, totals } from "./ledger";
import type { Row } from "./records";
import type { Shop } from "./shops";
import { ICheck, IChevron, ICloud, ICompass, IDevice, IStore } from "./icons";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/** Where an answer ran, in plain words. */
function byLabel(by: "device" | "nano" | "cloud" | "web", offline?: boolean): string {
  const off = offline ? " · the cloud couldn't be reached" : "";
  if (by === "cloud") return "Answered by Gemini in the cloud · only anonymous numbers were sent";
  if (by === "web") return "Gemini with Google Search · only the product and city were sent";
  if (by === "nano") return `Answered on this device by Gemini Nano${off}`;
  return `Worked out on this device${off}`;
}

function Pic({ item }: { item?: string }) {
  const src = item ? photoOf(item) : null;
  if (!item || !src) return null;
  const go = (e: RME) => {
    e.stopPropagation();
    openProduct(item);
  };
  return (
    <button type="button" className="p-picbtn" onClick={go} aria-label={`Ask about ${item}`}>
      <img className="p-pic" src={src} alt="" loading="lazy" />
    </button>
  );
}

function Tag({ u }: { u: { tag: string; tone: string } }) {
  return <span className={`p-tag p-tag--${u.tone}`}>{u.tag}</span>;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Net({ n, item, compact = false }: { n: Network | null; item?: string; compact?: boolean }) {
  if (!n || !item) return null;
  if (compact)
    return (
      <p className="p-netline">
        <span className="p-netline__dot" />
        {n.notes} notes from {n.cities} {n.cities === 1 ? "city" : "cities"}
        {n.rising ? ` · ${n.rising} saw ${item.match(/bread|plate/) ? "it sell out" : "higher prices"}` : ""}
        <span className="p-netline__tag">{n.live ? `incl. ${n.live} real` : "sample network"}</span>
      </p>
    );
  return (
    <div className="p-net">
      <span className="p-net__k">From the network</span>
      <span>
        <b>{n.notes}</b> notes from shops in <b>{n.cities}</b> {n.cities === 1 ? "city" : "cities"}
        {n.rising ? (
          <>
            {" "}
            · <b>{n.rising}</b> saw {item.match(/bread|plate/) ? "it sell out" : "higher prices"}
          </>
        ) : null}
      </span>
      <small>{n.live ? `Includes ${n.live} real note${n.live === 1 ? "" : "s"} shared from the app; the rest is a sample network for the demo.` : "Sample network for the demo."} No shop's records were shared.</small>
    </div>
  );
}

/* ---------------- Home ---------------- */

export function HomeP(p: {
  shop: Shop;
  top?: Update;
  happeningCount: number;
  shopsCount: number;
  ideasCount: number;
  worry?: Update;
  pulse: Pulse;
  net: (item?: string) => Network | null;
  onGo: (t: "happening" | "shops" | "ideas" | "ask") => void;
  onScan: () => void;
  onResearch: () => void;
  tour?: ReactNode;
  onLedger: () => void;
}) {
  const P = p.pulse;
  return (
    <div className="p-page">
      <h1 className="p-h1">
        {greeting()}, {p.shop.owner}
      </h1>
      <p className="p-sub">Here's what's happening around your business.</p>

      <div className="p-pulse" aria-label="Business pulse">
        {[
          ["Profit", P.profit],
          ["Costs", P.costs],
          ["Owed to you", P.owed],
        ].map(([k, v]) => {
          const x = v as Pulse["profit"];
          return (
            <div key={k as string} className={`p-pulse__i ${x.good ? "is-good" : "is-bad"}`}>
              <small>{k as string}</small>
              <b>{x.label}</b>
              <span>{x.note}</span>
            </div>
          );
        })}
      </div>

      <HybridStrip onOpen={p.onLedger} />

      {p.top && (
        <section className="p-card p-card--hero">
          <p className="p-k">
            <span className="p-dot" /> Your business update
          </p>
          <div className="p-hero">
            <Pic item={p.top.item} />
            <h2>{p.top.title}.</h2>
          </div>
          <p>{p.top.body}</p>
          <Net n={p.net(p.top.item)} item={p.top.item} />
          {p.top.why && (
            <div className="p-why">
              <b>Why this matters to you</b>
              <p>{p.top.why}</p>
            </div>
          )}
          {p.top.todo && (
            <div className="p-why p-why--do">
              <b>What you can do</b>
              <p>{p.top.todo}</p>
            </div>
          )}
          <button className="p-btn" onClick={() => p.onGo("happening")}>
            See what's happening <IChevron />
          </button>
        </section>
      )}

      {p.tour}

      <div className="p-quick">
        <button onClick={() => p.onGo("ideas")} className="p-quick__main">
          What should I do today?
        </button>
        <button onClick={() => p.onGo("ask")}>Ask Siglee</button>
        <button onClick={p.onScan}>Scan a receipt</button>
        <button onClick={() => p.onGo("shops")}>Check a price</button>
        <button onClick={p.onResearch}>Market research</button>
      </div>

      {p.worry && (
        <button className="p-card p-row" onClick={() => p.onGo("shops")}>
          <Tag u={p.worry} />
          <b>{p.worry.title}</b>
          <small>{p.worry.body}</small>
        </button>
      )}

      <div className="p-three">
        <button className="p-mini" onClick={() => p.onGo("happening")}>
          <span className="p-ic">
            <ICompass />
          </span>
          <b>What's happening</b>
          <small>{p.happeningCount} changes near you</small>
        </button>
        <button className="p-mini" onClick={() => p.onGo("shops")}>
          <span className="p-ic">
            <IStore />
          </span>
          <b>Shops like yours</b>
          <small>How you compare</small>
        </button>
        <button className="p-mini" onClick={() => p.onGo("ideas")}>
          <span className="p-ic">
            <ICheck />
          </span>
          <b>Ways to earn more</b>
          <small>
            {p.ideasCount} idea{p.ideasCount === 1 ? "" : "s"} for you
          </small>
        </button>
      </div>

      <button className="p-askbar" onClick={() => p.onGo("ask")}>
        Ask Siglee anything about your business…
        <span>
          <IChevron />
        </span>
      </button>
    </div>
  );
}

/* ---------------- What's happening? ---------------- */

export function HappeningP(p: { net: (item?: string) => Network | null; updates: Update[]; city: string; onSwipe: () => void; onPrices: () => void; onAsk: (q: string) => void; onOpen: (d: Discovery) => void }) {
  const [q, setQ] = useState("");
  return (
    <div className="p-page p-page--chat">
      <h1 className="p-h1">What's happening?</h1>
      <p className="p-sub">Changes around your business, in plain words.</p>
      <div className="p-links">
        <button className="p-chip" onClick={p.onSwipe}>
          Swipe through them
        </button>
        <button className="p-chip" onClick={p.onPrices}>
          Prices near {p.city}
        </button>
      </div>
      {p.updates.map((u) => (
        <article key={u.id} className="p-card p-item">
          <Pic item={u.item} />
          <div className="grow">
            <Tag u={u} />
            <h3 className={u.item ? "p-tap" : ""} onClick={() => u.item && openProduct(u.item)}>{u.title}</h3>
            <p>{u.body}</p>
            <Net n={p.net(u.item)} item={u.item} compact />
            {u.why && <p className="p-mine">{u.why}</p>}
            {u.todo && (
              <p className="p-todo">
                <b>What you can do:</b> {u.todo}
              </p>
            )}
            <div className="p-acts">
              <button className="p-link" onClick={() => (u.item ? openProduct(u.item) : p.onAsk(u.title))}>
                Ask about {u.item ?? "this"}
              </button>
              {u.discovery && (
                <button className="p-link" onClick={() => p.onOpen(u.discovery!)}>
                  See the details
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
      <form
        className="p-chatbar"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) p.onAsk(q.trim());
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask Siglee about any of these…" aria-label="Ask Siglee" />
        <button aria-label="Ask" disabled={!q.trim()}>
          <IChevron />
        </button>
      </form>
    </div>
  );
}

/* ---------------- Shops like yours ---------------- */

export function ShopsP(p: { updates: Update[]; who: string; city: string; count: number }) {
  return (
    <div className="p-page">
      <h1 className="p-h1">Shops like yours</h1>
      <p className="p-sub">
        What {p.count} {p.who} around {p.city} are seeing in the sample network. No names, ever.
      </p>
      {p.updates.map((u) => (
        <article key={u.id} className={`p-card ${u.tone === "amber" ? "p-card--warn" : ""}`}>
          <div className="p-head">
            <Pic item={u.item} />
            <div className="grow">
              <Tag u={u} />
              <h3>{u.title}</h3>
            </div>
          </div>
          <p>{u.body}</p>
          {u.todo && (
            <div className="p-why p-why--do">
              <b>What you can do</b>
              <p>{u.todo}</p>
            </div>
          )}
        </article>
      ))}
      <p className="p-fine">Siglee compares your own prices with anonymous, rounded signals from other shops. No shop ever shares its name, prices or customers.</p>
    </div>
  );
}

/* ---------------- Ideas ---------------- */

export function IdeasP(p: { ideas: Idea[]; findings: Finding[]; shop: Shop; status: DeviceStatus }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const debt = p.findings.find((f) => f.kind === "credit");
  const write = async () => {
    if (!debt) return;
    const to = String(debt.facts.party);
    const amount = money(Number(debt.facts.amount), p.shop.currency);
    let text = "";
    if (p.status === "available") text = await reminderOnDevice(to, amount, Number(debt.facts.days)).catch(() => "");
    setDraft(text || `Hello ${to}, I hope you're well. This is a gentle reminder about the ${amount} from ${debt.facts.days} days ago. Could we agree a date for payment? Thank you, ${p.shop.owner}.`);
  };
  return (
    <div className="p-page">
      <h1 className="p-h1">Ways to earn more</h1>
      <p className="p-sub">Ideas from your own records and from shops around you. Try what makes sense for you.</p>
      {p.ideas.map((i) => (
        <article key={i.id} className={`p-card ${done.includes(i.id) ? "is-done" : ""}`}>
          <div className="p-head">
            <Pic item={i.item} />
            <div className="grow">
              <span className="p-tag p-tag--good">{i.worth}</span>
              <h3>{i.title}</h3>
            </div>
          </div>
          <p>{i.why}</p>
          <ol className="p-steps">
            {i.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <div className="p-acts">
            <button className="p-link" onClick={() => setDone((d) => (d.includes(i.id) ? d.filter((x) => x !== i.id) : [...d, i.id]))}>
              <ICheck s={14} /> {done.includes(i.id) ? "Done" : "Mark as done"}
            </button>
            {i.id.startsWith("credit") && (
              <button className="p-pill" onClick={() => void write()}>
                Write the reminder for me
              </button>
            )}
          </div>
          {i.id.startsWith("credit") && draft && (
            <div className="p-draft">
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} />
              <div className="p-acts">
                <button className="p-link" onClick={() => void navigator.clipboard?.writeText(draft)}>
                  Copy
                </button>
                <a className="p-link" href={`https://wa.me/?text=${encodeURIComponent(draft)}`} target="_blank" rel="noreferrer">
                  Send on WhatsApp
                </a>
              </div>
              <small className="p-fine">{p.status === "available" ? "Written by Gemini Nano, on your device." : "Written on your device."}</small>
            </div>
          )}
        </article>
      ))}
      {p.ideas.length === 0 && <p className="p-sub">No ideas yet. Add a few weeks of sales and purchases, and Siglee will find some.</p>}
    </div>
  );
}

/* ---------------- Ask Siglee ---------------- */

interface Msg {
  who: "me" | "siglee";
  text: string;
  by?: "device" | "nano" | "cloud";
  offline?: boolean;
}

export function AskP(p: {
  shop: Shop;
  rows: Row[];
  status: DeviceStatus;
  initial?: string;
  ctx: Parameters<typeof answerPlain>[1];
  discoveries: Discovery[];
  onUsed: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "siglee", text: `Hi ${p.shop.owner}. Ask me anything about your business or what's happening around it. Questions about your own shop are answered on your device.` }]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const sentInitial = useRef(false);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    setQ("");
    setMsgs((m) => [...m, { who: "me", text }]);
    setBusy(true);
    try {
      const local = answerPlain(text, p.ctx);
      let reply: Msg;
      if (local) {
        let nano = "";
        if (p.status === "available") {
          const summary = `${recordSummary(recordFacts(p.rows), p.shop.currency)}\nWhat Siglee found: ${local}`;
          nano = await askOnDevice(`${text} Answer in simple, friendly English, as a helpful business assistant.`, summary).catch(() => "");
        }
        if (!nano) record("device", "Answered a question about your shop, on this device");
        reply = { who: "siglee", text: nano || local, by: nano ? "nano" : "device" };
      } else {
        const stats = p.discoveries
          .slice(0, 6)
          .map((d) => `${d.item}: ${d.kind === "cost" ? `cost ${d.band}` : "selling out"} in ${d.cities.join(", ")}`)
          .join(". ");
        const m = navigator.onLine ? await within(askCloud(`${text} (For a small ${p.shop.city} business. Answer in simple, friendly English, no jargon, 3 short sentences.)`, stats), 20000).catch(() => null) : null;
        if (m) reply = { who: "siglee", text: m.text, by: m.where === "cloud" ? "cloud" : "nano" };
        else {
          // The cloud can't be reached: Gemini Nano answers on the device instead, from what this device already knows.
          let nano = "";
          if (p.status === "available") {
            const summary = `${recordSummary(recordFacts(p.rows), p.shop.currency)}\nWhat other shops are seeing: ${stats}`;
            nano = await askOnDevice(`${text} Answer in simple, friendly English, as a helpful business assistant.`, summary).catch(() => "");
          }
          reply = nano
            ? { who: "siglee", text: nano, by: "nano", offline: true }
            : {
                who: "siglee",
                text: "I can't reach the cloud right now, so I can only answer from this device. Ask me about your own shop, what's changing around you, or what's selling, and I'll answer here.",
                by: "device",
                offline: true,
              };
        }
      }
      setMsgs((m) => [...m, reply]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (p.initial && !sentInitial.current) {
      sentInitial.current = true;
      void ask(p.initial);
      p.onUsed();
    }
  }, [p.initial]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  return (
    <div className="p-page p-page--chat">
      <h1 className="p-h1">Ask Siglee</h1>
      <p className="p-sub">Like asking someone who knows your business.</p>
      <div className="p-msgs">
        {msgs.map((m, i) => (
          <div key={i} className={`p-msg p-msg--${m.who}`}>
            <p>{m.text}</p>
            {m.by && (
              <small className={`p-by p-by--${m.by}`}>
                {m.by === "cloud" ? <ICloud s={12} /> : <IDevice s={12} />}
                {byLabel(m.by, m.offline)}
              </small>
            )}
          </div>
        ))}
        {busy && <div className="p-msg p-msg--siglee p-msg--busy">Thinking…</div>}
        <div ref={end} />
      </div>
      {msgs.length < 3 && (
        <div className="p-suggest">
          {QUESTIONS.map((s) => (
            <button key={s} className="p-chip" onClick={() => void ask(s)} disabled={busy}>
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="p-chatbar"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about your business…" aria-label="Ask Siglee" />
        <button aria-label="Ask" disabled={busy || !q.trim()}>
          <IChevron />
        </button>
      </form>
    </div>
  );
}

export { cap };

/* ---------------- Tap any product: what Siglee knows, plus a chat with market research ---------------- */

export const openProduct = (item: string) => dispatchEvent(new CustomEvent("siglee:product", { detail: item }));

interface PMsg {
  who: "me" | "siglee";
  text: string;
  by?: "device" | "nano" | "cloud" | "web";
  offline?: boolean;
  sources?: { title: string; uri: string }[];
}

export function ProductSheet(p: { net: Network | null; item: string; shop: Shop | null; status: DeviceStatus; known: Update[]; onClose: () => void }) {
  const name = cap(p.item);
  const [msgs, setMsgs] = useState<PMsg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const city = p.shop?.city ?? "Lagos";
  const country = p.shop?.country ?? "Nigeria";
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && p.onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [p]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const local = () =>
    p.known.length
      ? p.known.map((u) => [u.title + ".", u.why, u.todo ? `What you can do: ${u.todo}` : ""].filter(Boolean).join(" ")).join(" ")
      : "";

  const ask = async (question: string, research = false) => {
    const text = question.trim();
    if (!text || busy) return;
    setQ("");
    setMsgs((m) => [...m, { who: "me", text }]);
    setBusy(true);
    try {
      const mine = /\b(my|i|me|should i|for me|my shop)\b/i.test(text) && !research;
      if (mine && local()) {
        let nano = "";
        if (p.status === "available") nano = await askOnDevice(`${text} Answer in simple, friendly English.`, `About ${p.item}: ${local()}`).catch(() => "");
        if (!nano) record("device", `Answered a question about ${p.item}, on this device`);
        setMsgs((m) => [...m, { who: "siglee", text: nano || local(), by: nano ? "nano" : "device" }]);
      } else {
        const r = navigator.onLine ? await within(marketResearch(p.item, city, country, research ? undefined : text), 30000).catch(() => null) : null;
        if (r) setMsgs((m) => [...m, { who: "siglee", text: r.text, by: "web", sources: r.sources }]);
        else {
          // No internet: answer from what this device already knows, with Gemini Nano when it's there.
          let nano = "";
          if (p.status === "available" && local()) nano = await askOnDevice(`${text} Answer in simple, friendly English.`, `About ${p.item}: ${local()}`).catch(() => "");
          const fallback = local()
            ? `Market research needs the internet, so here's what I know on this device. ${local()}`
            : `Market research needs the internet. Try again once you're connected.`;
          setMsgs((m) => [...m, { who: "siglee", text: nano || fallback, by: nano ? "nano" : "device", offline: true }]);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const suggestions = [`Do market research on ${p.item}`, `Should I buy more ${p.item} now?`, `What price should I sell ${p.item} at?`, `Where can I buy ${p.item} cheaper?`];

  return (
    <div className="ps" role="dialog" aria-modal="true" aria-label={name} onClick={(e) => e.target === e.currentTarget && p.onClose()}>
      <div className="ps__panel">
        <header className="ps__head">
          <Pic item={p.item} />
          <div className="grow">
            <b>{name}</b>
            <small>
              Around {city} · ask anything
            </small>
          </div>
          <button className="ps__x" onClick={p.onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="ps__body">
          <Net n={p.net} item={p.item} />
          {p.known.length > 0 && (
            <div className="ps__known">
              <p className="p-k">What Siglee knows</p>
              {p.known.map((u) => (
                <div key={u.id} className="ps__fact">
                  <Tag u={u} />
                  <b>{u.title}</b>
                  {u.todo && <small>{u.todo}</small>}
                </div>
              ))}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`p-msg p-msg--${m.who}`}>
              <p>{m.text}</p>
              {m.sources && m.sources.length > 0 && (
                <div className="ps__src">
                  {m.sources.map((s) => (
                    <a key={s.uri} href={s.uri} target="_blank" rel="noreferrer">
                      {s.title}
                    </a>
                  ))}
                </div>
              )}
              {m.by && (
                <small className={`p-by p-by--${m.by === "web" ? "cloud" : m.by}`}>
                  {m.by === "web" || m.by === "cloud" ? <ICloud s={12} /> : <IDevice s={12} />}
                  {byLabel(m.by, m.offline)}
                </small>
              )}
            </div>
          ))}
          {busy && <div className="p-msg p-msg--siglee p-msg--busy">Looking into it…</div>}
          <div ref={end} />
        </div>
        <div className="ps__foot">
          {msgs.length === 0 && (
            <div className="ps__sugg">
              <button className="p-chip ps__research" onClick={() => void ask(`Do market research on ${p.item}`, true)} disabled={busy}>
                <ICompass s={14} /> Market research
              </button>
              {suggestions.slice(1).map((s) => (
                <button key={s} className="p-chip" onClick={() => void ask(s)} disabled={busy}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            className="ps__bar"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(q);
            }}
          >
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Ask about ${p.item}…`} aria-label={`Ask about ${p.item}`} autoFocus />
            <button aria-label="Ask" disabled={busy || !q.trim()}>
              <IChevron />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---------------- A one-minute tour for first-time visitors ---------------- */

const KEY_TOUR = "siglee.tour-done.v1";

export function TryThis(p: { onProduct: () => void; onAsk: () => void; onLedger: () => void }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(KEY_TOUR) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(KEY_TOUR, "1");
    } catch {
      /* private window */
    }
  };
  const steps: [string, string, () => void][] = [
    ["Tap the tomatoes", "Ask about them, or run market research on the web.", p.onProduct],
    ["Ask Siglee", "Your shop's questions are answered on this device.", p.onAsk],
    ["See what left this device", "Every byte ever sent, listed.", p.onLedger],
  ];
  return (
    <section className="p-tour" aria-label="Try Siglee in one minute">
      <div className="p-tour__head">
        <b>Try Siglee in one minute</b>
        <button className="p-link" onClick={close}>
          Got it
        </button>
      </div>
      <ol>
        {steps.map(([t, d, go], i) => (
          <li key={t}>
            <button onClick={go}>
              <span className="p-tour__n">{i + 1}</span>
              <span className="grow">
                <b>{t}</b>
                <small>{d}</small>
              </span>
              <IChevron />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- Hybrid AI, live: what ran here and what went out ---------------- */

function HybridStrip({ onOpen }: { onOpen: () => void }) {
  const [t, setT] = useState(() => totals(ledger()));
  useEffect(() => {
    const up = () => setT(totals(ledger()));
    addEventListener(LEDGER_EVENT, up);
    return () => removeEventListener(LEDGER_EVENT, up);
  }, []);
  return (
    <button className="p-hybrid" onClick={onOpen} aria-label="What left this device">
      <span>
        <IDevice s={14} /> <b>{t.onDevice}</b> on this device
      </span>
      <span>
        <ICloud s={14} /> <b>{t.sent}</b> sent{t.bytes ? ` (${t.bytes < 1024 ? `${t.bytes} B` : `${(t.bytes / 1024).toFixed(1)} KB`})` : ""}
      </span>
      <span className="p-hybrid__zero">
        <b>0</b> records shared
      </span>
      <IChevron />
    </button>
  );
}
