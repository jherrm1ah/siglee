/**
 * Explore: discoveries as a full-screen feed. Swipe through them; tap one and a
 * line connects it to the chat bar, so you can ask about it.
 * Questions about your shop are answered on the device (Gemini Nano, or rules);
 * general questions go to Gemini in the cloud with anonymous statistics only.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { askCloud, askOnDevice, type DeviceStatus } from "./ai";
import { money, type Finding } from "./analyze";
import { facts as recordFacts, summary as recordSummary } from "./ask";
import { categoryLabel, categoryOf } from "./catalog";
import type { Discovery } from "./collective";
import { impact, type Impact } from "./impact";
import type { FairCheck } from "./price";
import { fmtBand } from "./price";
import { photoOf } from "./products";
import type { Row } from "./records";
import type { Shop } from "./shops";
import { IClose, ICloud, IDevice } from "./icons";

const TODAY = "2026-11-27";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Answer {
  d: Discovery;
  q: string;
  text: string;
  by: "nano" | "rules" | "cloud";
  stake?: Impact | null;
}

const statsOf = (d: Discovery) =>
  `Item: ${d.item}. Kind: ${d.kind === "cost" ? "cost to shops" : "demand (selling out)"}. Cities: ${d.cities.join(", ")} (${d.countries.join(", ")}). Typical change: ${d.band}. Signals: ${d.signals}. Agreement: ${d.agreement}.`;

/** Is this question about the owner's own shop (answer on the device) or general (cloud)? */
const personal = (q: string) => /\b(my|me|i|mine|shop|should|buy|stock|save|lose|cost me|for us|our)\b/i.test(q);

export function Explore(p: {
  discoveries: Discovery[];
  relevant: Discovery[];
  shop: Shop | null;
  rows: Row[];
  findings: Finding[];
  checks: FairCheck[];
  status: DeviceStatus;
  onClose: () => void;
}) {
  const rel = useMemo(() => new Set(p.relevant.map((d) => d.id)), [p.relevant]);
  // Discoveries that affect this shop first (costs before demand, photos first), then the rest.
  const feed = useMemo(() => {
    const score = (d: Discovery) => (rel.has(d.id) ? 0 : 10) + (d.kind === "cost" ? 0 : 2) + (photoOf(d.item) ? 0 : 1);
    return [...p.discoveries].sort((a, b) => score(a) - score(b));
  }, [p.discoveries, rel]);
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<Discovery | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [line, setLine] = useState<{ d: string; key: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (answer ? setAnswer(null) : p.onClose());
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [answer, p]);

  // Which slide is on screen.
  const onScroll = () => {
    const el = list.current;
    if (!el) return;
    const i = Math.round(el.scrollTop / el.clientHeight);
    if (i !== active) {
      setActive(i);
      // Swiping away disconnects the card, unless an answer is open.
      if (!answer) setPicked(null);
    }
  };

  // Draw the line from the picked card down to the chip in the chat bar.
  const draw = useCallback(() => {
    const clear = () => setLine((l) => (l ? null : l));
    if (!picked || !root.current || !chip.current) return clear();
    const i = feed.findIndex((d) => d.id === picked.id);
    if (i !== active) return clear();
    const anchor = root.current.querySelector<HTMLElement>(`[data-anchor="${picked.id}"]`);
    if (!anchor) return clear();
    const box = root.current.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    const c = chip.current.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left;
    const y1 = a.top + a.height / 2 - box.top;
    const x2 = c.left + Math.min(26, c.width / 2) - box.left;
    const y2 = c.top - box.top - 2;
    const mid = (y1 + y2) / 2;
    const d = `M${Math.round(x1)} ${Math.round(y1)} C ${Math.round(x1)} ${Math.round(mid)}, ${Math.round(x2)} ${Math.round(mid)}, ${Math.round(x2)} ${Math.round(y2)}`;
    setLine((l) => (l && l.d === d ? l : { d, key: l?.key ?? Date.now() }));
  }, [picked, active, feed]);
  useLayoutEffect(() => {
    draw();
  }, [draw, answer]);
  useEffect(() => {
    addEventListener("resize", draw);
    return () => removeEventListener("resize", draw);
  }, [draw]);

  const pick = (d: Discovery) => {
    setAnswer(null);
    setPicked((cur) => (cur?.id === d.id ? null : d));
    setLine(null);
  };

  const stakeFor = (d: Discovery) => (p.shop ? impact(p.rows, d, TODAY) : null);

  const onDevice = (d: Discovery, question: string): { text: string; stake: Impact | null } => {
    const st = stakeFor(d);
    const c = p.checks.find((x) => x.item === d.item);
    const cur = p.shop?.currency ?? "₦";
    if (!p.shop) return { text: "Pick a sample shop on Home first, and Siglee will work this out from its records, on this device.", stake: null };
    if (d.kind === "demand") {
      const sold = p.findings.find((f) => f.kind === "soldout" && f.facts.item === d.item);
      return {
        text: sold
          ? `You see it too: ${d.item} sold out on ${sold.facts.weekday} week after week. Shops in ${d.cities.length} cities see the same, so demand is real. Make more on ${sold.facts.weekday}.`
          : `Your records don't show ${d.item} selling out. If you sell it, shops in ${d.cities.length} cities suggest ${d.cities.length > 5 ? "strong" : "rising"} demand on that day.`,
        stake: null,
      };
    }
    if (!st) return { text: `Your records don't show ${d.item} purchases, so this doesn't change your costs directly. It may still affect customers who buy from shops that use it.`, stake: null };
    const fair = c ? (c.verdict === "above" ? ` Also: your supplier raised it ${c.yours}%, more than the market (${fmtBand(c.market)}). Worth negotiating.` : ` Your own price rise (${c.yours}%) is in line with the market.`) : "";
    return {
      text: `You buy about ${st.monthlyUnits} units of ${d.item} a month at ${money(st.unitNow, cur)}. If prices keep rising like this, that's about ${money(st.extraMonth, cur)} more next month. ${
        st.perishable ? `${cap(d.item)} spoils, so buy one week ahead or agree a fixed price with your supplier.` : `Buying ${st.ahead.weeks} weeks ahead (${st.ahead.units} units now) saves about ${money(st.ahead.saves, cur)}.`
      }${fair}`,
      stake: st,
    };
  };

  const ask = async (question: string) => {
    const text = question.trim();
    const d = picked ?? feed[active];
    if (!text || !d || busy) return;
    if (!picked) setPicked(d);
    setBusy(true);
    setQ("");
    try {
      if (personal(text)) {
        const local = onDevice(d, text);
        let nano = "";
        if (p.status === "available" && p.shop && local.stake) {
          const ctx = `${recordSummary(recordFacts(p.rows), p.shop.currency)}\nNetwork: ${statsOf(d)}\nWorked out on the device: ${local.text}`;
          nano = await askOnDevice(text, ctx).catch(() => "");
        }
        setAnswer({ d, q: text, text: nano || local.text, by: nano ? "nano" : "rules", stake: local.stake });
      } else {
        const m = await askCloud(text, statsOf(d)).catch(() => null);
        setAnswer({
          d,
          q: text,
          text:
            m?.text ??
            (d.kind === "cost"
              ? `${cap(d.item)} costs rose together in ${d.cities.length} cities (${d.band}). That points to a wider supply squeeze rather than one supplier.`
              : `${cap(d.item)} is selling out on the same day in ${d.cities.length} cities: demand is strong.`),
          by: m ? (m.where === "cloud" ? "cloud" : "nano") : "rules",
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const suggestions = (d: Discovery) =>
    d.kind === "cost" ? ["What does this mean for my shop?", `Why is ${d.item} rising?`, "Will it keep rising?"] : ["What does this mean for my shop?", "Why does it sell out?"];

  return (
    <div className="ex" role="dialog" aria-modal="true" aria-label="Explore discoveries">
      <div className="ex__frame" ref={root}>
        <div className="ex__list" ref={list} onScroll={() => (onScroll(), draw())}>
          {feed.map((d, i) => {
            const img = photoOf(d.item, "large");
            const isPicked = picked?.id === d.id;
            return (
              <section key={d.id} className={`ex__slide ${isPicked ? "is-picked" : ""}`} onClick={() => pick(d)} aria-label={d.title}>
                {img ? <img className="ex__img" src={img} alt="" loading={i < 2 ? "eager" : "lazy"} /> : <div className={`ex__img ex__img--${categoryOf(d.item)}`} />}
                <div className="ex__shade" />
                <span className={`ex__tag ${rel.has(d.id) ? "is-you" : ""}`}>{rel.has(d.id) ? "Affects your shop" : categoryLabel(categoryOf(d.item))}</span>
                <div className="ex__body">
                  <p className="ex__k">
                    From the network · {d.signals} notes · {d.live ? `incl. ${d.live} real` : "sample network"}
                  </p>
                  <h2>{d.title}</h2>
                  <div className="ex__bars">
                    {d.byCity.slice(0, 4).map((c) => {
                      const hot = d.cities.includes(c.city);
                      const w = d.kind === "cost" ? Math.min(100, Math.max(6, (c.mid / 25) * 100)) : Math.min(100, (c.n / (d.byCity[0]?.n || 1)) * 100);
                      return (
                        <div key={c.city} className="ex__bar">
                          <span>{c.city}</span>
                          <i>
                            <b className={hot ? "" : "is-calm"} style={{ width: `${w}%` }} />
                          </i>
                          <em>{d.kind === "cost" ? `${c.mid > 0 ? "+" : ""}${Math.round(c.mid)}%` : `${c.n} shops`}</em>
                        </div>
                      );
                    })}
                  </div>
                  <p className="ex__hint">{isPicked ? "Connected. Ask anything below." : i === feed.length - 1 ? "Tap to ask about it" : "Tap to ask · swipe up for the next one"}</p>
                  <span className="ex__anchor" data-anchor={d.id} />
                </div>
              </section>
            );
          })}
        </div>

        <header className="ex__top">
          <button className="ex__x" onClick={p.onClose} aria-label="Close Explore">
            <IClose />
          </button>
          <div className="ex__dots" aria-hidden="true">
            {feed.map((d, i) => (
              <i key={d.id} className={i === active ? "is-on" : ""} />
            ))}
          </div>
          <span className="ex__count">
            {active + 1} / {feed.length}
          </span>
        </header>

        {line && !answer && (
          <svg className="ex__line" aria-hidden="true">
            <defs>
              <linearGradient id="exl" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7fe0bb" />
                <stop offset="1" stopColor="#ffffff" />
              </linearGradient>
            </defs>
            <path key={line.key} d={line.d} pathLength={1} className="ex__path" />
            <path key={`g${line.key}`} d={line.d} pathLength={1} className="ex__path ex__path--glow" />
          </svg>
        )}

        {answer && (
          <div className="ex__sheet" role="region" aria-label="Answer">
            <button className="ex__grab" onClick={() => setAnswer(null)} aria-label="Close answer" />
            <div className="ex__q">
              <span className="ex__chip ex__chip--static">
                {photoOf(answer.d.item) ? <img src={photoOf(answer.d.item)!} alt="" /> : null}
                {cap(answer.d.item)} · {answer.d.band}
              </span>
              <span>{answer.q}</span>
            </div>
            <p className="ex__ans">{answer.text}</p>
            {answer.stake && p.shop && (
              <div className="ex__two">
                <div>
                  <small>At stake next month</small>
                  <strong className="is-warn">{money(answer.stake.extraMonth, p.shop.currency)}</strong>
                </div>
                <div>
                  <small>Saved by acting now</small>
                  <strong className="is-good">{money(answer.stake.ahead.saves, p.shop.currency)}</strong>
                </div>
              </div>
            )}
            <span className={`ex__by ex__by--${answer.by}`}>
              {answer.by === "cloud" ? <ICloud s={14} /> : <IDevice s={14} />}
              {answer.by === "nano" ? "Gemini Nano, on this device · your records never left" : answer.by === "cloud" ? "Gemini in the cloud · from anonymous statistics only" : "Worked out on this device · your records never left"}
            </span>
          </div>
        )}

        <div className="ex__chat">
          {picked && !answer && (
            <div className="ex__sugg">
              {suggestions(picked).map((s) => (
                <button key={s} onClick={() => void ask(s)} disabled={busy}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            className="ex__field"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(q);
            }}
          >
            {picked && (
              <span className="ex__chip" ref={chip}>
                {photoOf(picked.item) ? <img src={photoOf(picked.item)!} alt="" /> : null}
                {cap(picked.item)} · {picked.band}
                <button type="button" aria-label="Disconnect" onClick={() => (setPicked(null), setAnswer(null), setLine(null))}>
                  <IClose s={12} />
                </button>
              </span>
            )}
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={busy ? "Thinking…" : picked ? (answer ? "Ask a follow-up…" : "Ask…") : "Ask about anything you see…"} aria-label="Ask about this discovery" />
            <button className="ex__send" disabled={busy || !q.trim()} aria-label="Ask">
              {busy ? (
                <span className="ex__spin" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
