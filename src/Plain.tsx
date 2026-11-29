/**
 * The five main screens, in plain words: Home, What's happening?, Shops like
 * yours, Ideas, and Ask Siglee.
 */
import { useEffect, useRef, useState } from "react";
import { askCloud, askOnDevice, reminderOnDevice, type DeviceStatus } from "./ai";
import { money, type Finding } from "./analyze";
import { facts as recordFacts, summary as recordSummary } from "./ask";
import type { Discovery } from "./collective";
import { answerPlain, QUESTIONS, type Idea, type Update } from "./plain";
import { photoOf } from "./products";
import type { Row } from "./records";
import type { Shop } from "./shops";
import { ICheck, IChevron, ICloud, ICompass, IDevice, IStore } from "./icons";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Pic({ item }: { item?: string }) {
  const src = item ? photoOf(item) : null;
  if (!item) return null;
  return src ? <img className="p-pic" src={src} alt="" loading="lazy" /> : <span className="p-pic p-pic--none">{item.charAt(0).toUpperCase()}</span>;
}

function Tag({ u }: { u: { tag: string; tone: string } }) {
  return <span className={`p-tag p-tag--${u.tone}`}>{u.tag}</span>;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ---------------- Home ---------------- */

export function HomeP(p: {
  shop: Shop;
  top?: Update;
  happeningCount: number;
  shopsCount: number;
  ideasCount: number;
  worry?: Update;
  onGo: (t: "happening" | "shops" | "ideas" | "ask") => void;
}) {
  return (
    <div className="p-page">
      <h1 className="p-h1">
        {greeting()}, {p.shop.owner}
      </h1>
      <p className="p-sub">Here's what's happening around your business.</p>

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

export function HappeningP(p: { updates: Update[]; city: string; onSwipe: () => void; onPrices: () => void; onAsk: (q: string) => void; onOpen: (d: Discovery) => void }) {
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
            <h3>{u.title}</h3>
            <p>{u.body}</p>
            {u.why && <p className="p-mine">{u.why}</p>}
            {u.todo && (
              <p className="p-todo">
                <b>What you can do:</b> {u.todo}
              </p>
            )}
            <div className="p-acts">
              <button className="p-link" onClick={() => p.onAsk(`Tell me more about ${u.item ?? "this"}: ${u.title}`)}>
                Ask about this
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
        What {p.count} {p.who} around {p.city} are seeing. No names, ever.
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
              <button className="p-link" onClick={() => void write()}>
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
        reply = { who: "siglee", text: nano || local, by: nano ? "nano" : "device" };
      } else {
        const stats = p.discoveries
          .slice(0, 6)
          .map((d) => `${d.item}: ${d.kind === "cost" ? `cost ${d.band}` : "selling out"} in ${d.cities.join(", ")}`)
          .join(". ");
        const m = await askCloud(`${text} (For a small ${p.shop.city} business. Answer in simple, friendly English, no jargon, 3 short sentences.)`, stats).catch(() => null);
        reply = m
          ? { who: "siglee", text: m.text, by: m.where === "cloud" ? "cloud" : "nano" }
          : { who: "siglee", text: "I couldn't reach the cloud for that one. Try asking about your own shop, prices around you, or what's selling: I can answer those on your device.", by: "device" };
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
                {m.by === "cloud" ? "Gemini in the cloud · from anonymous signals only" : m.by === "nano" ? "Gemini Nano · on your device" : "Worked out on your device"}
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
