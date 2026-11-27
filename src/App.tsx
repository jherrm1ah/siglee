import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { configured, deviceStatus, explainInCloud, movesOnDevice, prepareDevice, readReceiptOnDevice, reminderOnDevice, type DeviceStatus, type Meaning, type Move } from "./ai";
import { analyze, money, type Finding } from "./analyze";
import { CITIES, discover, sampleSignals, SAMPLE_SHOPS, type Discovery, type StoredSignal } from "./collective";
import { movesWithoutAI } from "./moves";
import { parseCsv, type Row } from "./records";
import { CURRENCIES, SAMPLES, type Shop } from "./shops";
import { flushQueue, liveSignals, mySignals, shareSignal } from "./store";
import { Orb } from "./Orb";
import { IArrowDown, IBack, ICamera, ICheck, IChevron, IClose, ICompass, IGlobe, IHome, IRecords, IShield, ISpark, IUpload } from "./icons";

type Tab = "home" | "records" | "discover" | "today";

const KEY_SHOP = "siglee.shop.v1";
const KEY_ROWS = "siglee.rows.v1";
const KEY_SHARED = "siglee.shared-findings.v1";

const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const save = (k: string, v: unknown) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private window: works for this visit */
  }
};

const TODAY = "2026-11-27";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function App() {
  const [shop, setShop] = useState<Shop | null>(() => load(KEY_SHOP, null));
  const [rows, setRows] = useState<Row[]>(() => load(KEY_ROWS, []));
  const [tab, setTab] = useState<Tab>("home");
  const [status, setStatus] = useState<DeviceStatus>("unsupported");
  const [progress, setProgress] = useState<number | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [live, setLive] = useState<StoredSignal[]>([]);
  const [liveError, setLiveError] = useState(false);
  const [sharedIds, setSharedIds] = useState<string[]>(() => load(KEY_SHARED, []));
  const [shareFor, setShareFor] = useState<Finding | null>(null);
  const [openD, setOpenD] = useState<Discovery | null>(null);
  const [setup, setSetup] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => void deviceStatus().then(setStatus), []);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    addEventListener("online", up);
    addEventListener("offline", down);
    return () => {
      removeEventListener("online", up);
      removeEventListener("offline", down);
    };
  }, []);
  const refreshLive = useCallback(() => {
    if (!configured || !navigator.onLine) return;
    void flushQueue()
      .catch(() => 0)
      .then(() => liveSignals())
      .then((s) => {
        setLive(s);
        setLiveError(false);
      })
      .catch(() => setLiveError(true));
  }, []);
  useEffect(() => {
    if (online) refreshLive();
  }, [online, refreshLive]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const currency = shop?.currency ?? "₦";
  const findings = useMemo(() => analyze(rows, { currency }), [rows, currency]);
  const signals = useMemo(() => [...sampleSignals(), ...live], [live]);
  const discoveries = useMemo(() => discover(signals), [signals]);
  const myItems = new Set(findings.map((f) => String(f.facts.item ?? "")));
  const relevant = discoveries.filter((d) => myItems.has(d.item));
  const liveShops = new Set(live.map((s) => `${s.city}|${s.at}`)).size;

  const pickSample = async (s: (typeof SAMPLES)[number]) => {
    const text = await fetch(`${import.meta.env.BASE_URL}samples/${s.file}`).then((r) => r.text());
    const parsed = parseCsv(text).rows;
    const { file: _f, kind: _k, ...rest } = s;
    setShop(rest);
    setRows(parsed);
    save(KEY_SHOP, rest);
    save(KEY_ROWS, parsed);
    setTab("records");
  };
  const reset = () => {
    if (!confirm("Remove this shop and its records from this device?")) return;
    setShop(null);
    setRows([]);
    setSharedIds([]);
    save(KEY_SHOP, null);
    save(KEY_ROWS, null);
    save(KEY_SHARED, null);
    setTab("home");
  };
  const addRows = (more: Row[]) => {
    const next = [...rows, ...more].sort((a, b) => a.date.localeCompare(b.date));
    setRows(next);
    save(KEY_ROWS, next);
  };
  const prepare = async () => {
    setProgress(0);
    try {
      await prepareDevice((p) => setProgress(p));
      setStatus(await deviceStatus());
    } catch (e) {
      alert(`Gemini Nano couldn't be prepared: ${(e as Error).message}`);
    } finally {
      setProgress(null);
    }
  };
  const doShare = async (f: Finding) => {
    if (!f.signal || !shop) return;
    const where = await shareSignal({ ...f.signal, city: shop.city, country: shop.country });
    const ids = [...sharedIds, f.id];
    setSharedIds(ids);
    save(KEY_SHARED, ids);
    setShareFor(null);
    setToast(where === "sent" ? "Signal shared. Thank you." : "Signal saved. Siglee will send it as soon as the shared store can be reached.");
    refreshLive();
  };

  if (!configured)
    return (
      <div className="page">
        <div className="app center pad">Firebase isn't configured. Copy .env.example to .env.local.</div>
      </div>
    );

  return (
    <div className="page">
      <div className="app">
        {!online && <div className="offline">You're offline. Your records and findings still work on this device.</div>}
        <main className="screen">
          {tab === "home" && (
            <HomeScreen
              shop={shop}
              findings={findings}
              discoveries={discoveries}
              relevant={relevant}
              signals={signals.length}
              liveShops={liveShops}
              status={status}
              progress={progress}
              onPrepare={() => void prepare()}
              onSample={(s) => void pickSample(s)}
              onOwn={() => setSetup(true)}
              onOpen={(d) => setOpenD(d)}
              onTab={setTab}
              onReset={reset}
            />
          )}
          {tab === "records" && shop && (
            <RecordsScreen shop={shop} rows={rows} findings={findings} sharedIds={sharedIds} status={status} onAdd={addRows} onShare={setShareFor} onToast={setToast} />
          )}
          {tab === "discover" && <DiscoverScreen discoveries={discoveries} relevant={relevant} liveCount={live.length} liveError={liveError} onOpen={setOpenD} />}
          {tab === "today" && shop && <TodayScreen shop={shop} findings={findings} relevant={relevant} status={status} />}
          {(tab === "records" || tab === "today") && !shop && <NoShop onHome={() => setTab("home")} />}
        </main>
        <nav className="tabs" aria-label="Siglee">
          {(
            [
              ["home", "Home", <IHome key="h" />],
              ["records", "My records", <IRecords key="r" />],
              ["discover", "Discoveries", <ICompass key="d" />],
              ["today", "Today", <ICheck key="t" />],
            ] as const
          ).map(([k, label, icon]) => (
            <button key={k} className={`tab ${tab === k ? "on" : ""}`} aria-current={tab === k} onClick={() => setTab(k)}>
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </nav>
        {shareFor && shop && <ShareSheet finding={shareFor} shop={shop} onShare={() => void doShare(shareFor)} onClose={() => setShareFor(null)} />}
        {openD && <DiscoverySheet d={openD} mine={myItems.has(openD.item)} onClose={() => setOpenD(null)} onToday={() => (setOpenD(null), setTab(shop ? "today" : "home"))} />}
        {setup && (
          <SetupSheet
            onClose={() => setSetup(false)}
            onDone={(s) => {
              setShop(s);
              save(KEY_SHOP, s);
              setRows([]);
              save(KEY_ROWS, []);
              setSetup(false);
              setTab("records");
            }}
          />
        )}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </div>
  );
}

/* ---------------- Home ---------------- */

function DeviceLine({ status, progress, onPrepare }: { status: DeviceStatus; progress: number | null; onPrepare: () => void }) {
  if (progress !== null) return <span className="pill"><span className="dot" />Getting Gemini Nano… {Math.round(progress * 100)}%</span>;
  if (status === "available") return <span className="pill"><span className="dot" />Gemini Nano ready on this device</span>;
  if (status === "downloadable" || status === "downloading")
    return (
      <button className="pill pill--action" onClick={onPrepare}>
        <ISpark /> Get Gemini Nano for this device
      </button>
    );
  return <span className="pill pill--muted" title="Use desktop Chrome with built-in AI for Gemini Nano. Findings still work on this device.">Findings run on this device · Gemini Nano needs desktop Chrome</span>;
}

function HomeScreen(p: {
  shop: Shop | null;
  findings: Finding[];
  discoveries: Discovery[];
  relevant: Discovery[];
  signals: number;
  liveShops: number;
  status: DeviceStatus;
  progress: number | null;
  onPrepare: () => void;
  onSample: (s: (typeof SAMPLES)[number]) => void;
  onOwn: () => void;
  onOpen: (d: Discovery) => void;
  onTab: (t: Tab) => void;
  onReset: () => void;
}) {
  const latest = p.relevant[0] ?? p.discoveries[0];
  return (
    <div className="home">
      <header className="head">
        <span className="logo">siglee</span>
        {p.shop && (
          <button className="avatar" title={`${p.shop.name} · tap to remove from this device`} onClick={p.onReset}>
            {p.shop.owner.charAt(0)}
          </button>
        )}
      </header>
      <h1>
        Every shop sees a little.
        <br />
        Together, we see ahead.
      </h1>
      <p className="muted">Your device finds patterns in your records. Only tiny, anonymous signals are ever shared.</p>
      <Orb dots={p.signals} hot={p.relevant.length} pulse={p.status === "available"} />
      <div className="center">
        <DeviceLine status={p.status} progress={p.progress} onPrepare={p.onPrepare} />
      </div>

      {!p.shop ? (
        <section className="block">
          <h2 className="label">Try it with a sample shop</h2>
          <div className="samples">
            {SAMPLES.map((s) => (
              <button key={s.file} className="card sample" onClick={() => p.onSample(s)}>
                <span className="sample__face">{s.owner.charAt(0)}</span>
                <span>
                  <b>{s.name}</b>
                  <small>
                    {s.kind} · {s.city}
                  </small>
                </span>
                <IChevron />
              </button>
            ))}
          </div>
          <button className="btn btn--ghost" onClick={p.onOwn}>
            Use my own shop's records
          </button>
          <p className="tiny center">Sample shops use made-up records so you can see Siglee work in seconds.</p>
        </section>
      ) : (
        <>
          <div className="stats">
            <div>
              <b>{SAMPLE_SHOPS + p.liveShops}</b>
              <small>shops{p.liveShops ? "" : " (sample)"}</small>
            </div>
            <div>
              <b>{p.findings.length}</b>
              <small>your findings</small>
            </div>
            <div>
              <b>0</b>
              <small>records shared</small>
            </div>
          </div>
          {p.findings[0] && (
            <button className="card row" onClick={() => p.onTab("records")}>
              <span className="ic ic--orange">↑</span>
              <span className="grow">
                <b>Found on your device</b>
                <small>{p.findings[0].title}</small>
              </span>
              <IChevron />
            </button>
          )}
        </>
      )}
      {latest && (
        <button className="card row" onClick={() => p.onOpen(latest)}>
          <span className="ic ic--green">
            <IGlobe />
          </span>
          <span className="grow">
            <b>Latest collective discovery</b>
            <small>{latest.title}</small>
          </span>
          <IChevron />
        </button>
      )}
    </div>
  );
}

/* ---------------- My records ---------------- */

function RecordsScreen(p: {
  shop: Shop;
  rows: Row[];
  findings: Finding[];
  sharedIds: string[];
  status: DeviceStatus;
  onAdd: (r: Row[]) => void;
  onShare: (f: Finding) => void;
  onToast: (t: string) => void;
}) {
  const csv = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const days = new Set(p.rows.map((r) => r.date)).size;
  const readPhoto = async (file: File) => {
    if (p.status !== "available") return p.onToast("Reading photos needs Gemini Nano (desktop Chrome). Add a CSV instead.");
    setReading(true);
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", 0.85).split(",")[1] ?? "";
      const read = await readReceiptOnDevice({ mimeType: "image/jpeg", data }, TODAY);
      p.onAdd(read.map((r) => ({ date: r.date, type: r.type, item: r.item.toLowerCase(), qty: r.qty || 1, unitPrice: r.unit_price, ...(r.party ? { party: r.party } : {}), ...(r.ref ? { ref: r.ref } : {}) })));
      p.onToast(read.length ? `Read ${read.length} lines on your device.` : "Couldn't read lines from that photo.");
    } catch (e) {
      p.onToast(`Couldn't read the photo: ${(e as Error).message}`);
    } finally {
      setReading(false);
    }
  };
  return (
    <div>
      <header className="head">
        <div>
          <h1 className="h1--sm">My records</h1>
          <p className="muted">
            {p.shop.name} · {p.shop.city}. Read on this device, never uploaded.
          </p>
        </div>
      </header>
      <div className="drop">
        <span className="chip">{p.rows.length} lines</span>
        <span className="chip">{days} days</span>
        <span className="grow" />
        <button className="mini" onClick={() => csv.current?.click()}>
          <IUpload /> CSV
        </button>
        <button className="mini" onClick={() => photo.current?.click()} disabled={reading} title="Read a receipt or notebook page with Gemini Nano, on this device">
          <ICamera /> {reading ? "Reading…" : "Photo"}
        </button>
        <input
          ref={csv}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f)
              void f.text().then((t) => {
                const r = parseCsv(t);
                p.onAdd(r.rows);
                p.onToast(`Added ${r.rows.length} lines${r.skipped ? ` (${r.skipped} skipped)` : ""}.`);
              });
            e.target.value = "";
          }}
        />
        <input ref={photo} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (e.target.files?.[0] && void readPhoto(e.target.files[0]), (e.target.value = ""))} />
      </div>
      <div className="labelrow">
        <h2 className="label">Found without asking</h2>
        <span className="src src--dev">On your device</span>
      </div>
      {p.findings.length === 0 ? (
        <p className="muted pad-y">
          {p.rows.length ? "Nothing stands out yet. Add a few more weeks of records." : "Add your records (a CSV of sales and purchases, or a photo of a receipt) to see what Siglee finds."}{" "}
          <a href={`${import.meta.env.BASE_URL}samples/template.csv`} download>
            Download a template
          </a>
        </p>
      ) : (
        <div className="card list">
          {p.findings.map((f) => (
            <div key={f.id} className="row">
              <span className={`ic ic--${ICON[f.kind][1]}`}>{ICON[f.kind][0]}</span>
              <span className="grow">
                <b>{f.title}</b>
                <small>{f.detail}</small>
              </span>
              {f.signal &&
                (p.sharedIds.includes(f.id) ? (
                  <span className="src src--dev" title="You shared an anonymous signal about this">Shared</span>
                ) : (
                  <button className="mini mini--dark" onClick={() => p.onShare(f)}>
                    Share
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}
      <div className="pill pill--green wide">
        <span className="dot" />
        Works offline · nothing personal leaves this device
      </div>
    </div>
  );
}

const ICON: Record<Finding["kind"], [string, string]> = {
  cost: ["↑", "orange"],
  margin: ["%", "orange"],
  credit: ["!", "amber"],
  soldout: ["⌛", "green"],
  duplicate: ["×2", "blue"],
  weekday: ["↓", "blue"],
};

/* ---------------- Share sheet ---------------- */

function ShareSheet({ finding: f, shop, onShare, onClose }: { finding: Finding; shop: Shop; onShare: () => void; onClose: () => void }) {
  const s = f.signal!;
  const hidden = [f.facts.party, f.facts.now != null ? `${shop.currency}${Number(f.facts.now).toLocaleString("en-US")} a unit` : null, shop.name].filter(Boolean) as string[];
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Share a signal">
      <div className="sheet">
        <header className="sheet__head">
          <button className="iconbtn" aria-label="Back" onClick={onClose}>
            <IBack />
          </button>
          <h2>Share a signal?</h2>
        </header>
        <div className="card hero-card">
          <span className="pill pill--white">
            <span className="dot" />
            Private &amp; independent
          </span>
          <h3>Your books stay yours.</h3>
          <p className="muted">Only the small card below would leave this device, and only if you agree.</p>
        </div>
        <div className="card box">
          <div className="kicker">Your finding · stays here</div>
          <b>{f.title}</b>
          <div className="small">
            {hidden.map((h) => (
              <s key={h}>{h}</s>
            ))}
            {hidden.length ? " · " : ""}
            {shop.city}
          </div>
        </div>
        <div className="center arrow">
          <IArrowDown />
        </div>
        <div className="card box box--out">
          <div className="kicker kicker--orange">What gets shared</div>
          <div className="mono">
            <mark>{s.item}</mark> <mark>{s.band}</mark> <mark>{s.period}</mark> <mark>{shop.city}</mark>
          </div>
          <div className="tiny">Rounded. No names, no amounts, no customers.</div>
        </div>
        <div className="stack">
          <button className="btn" onClick={onShare}>
            Share this signal
          </button>
          <button className="btn btn--ghost" onClick={onClose}>
            Keep it private
          </button>
        </div>
        <p className="tiny center">
          <IShield s={13} /> Rounded and stripped on this device before anything is sent.
        </p>
      </div>
    </div>
  );
}

/* ---------------- Discoveries ---------------- */

function DiscoverScreen({ discoveries, relevant, liveCount, liveError, onOpen }: { discoveries: Discovery[]; relevant: Discovery[]; liveCount: number; liveError: boolean; onOpen: (d: Discovery) => void }) {
  const rel = new Set(relevant.map((d) => d.id));
  return (
    <div>
      <header className="head">
        <div>
          <h1 className="h1--sm">Discoveries</h1>
          <p className="muted">Patterns no single shop could see, from anonymous signals only.</p>
        </div>
      </header>
      {discoveries[0] && (
        <button className="feature" onClick={() => onOpen(discoveries[0]!)}>
          <Basket item={discoveries[0].item} />
          <span className="pill pill--white">
            <span className="dot" />
            Collective discovery
          </span>
          <h2>{discoveries[0].title}</h2>
          <span className="feature__cta">
            View details <IChevron />
          </span>
        </button>
      )}
      <div className="labelrow">
        <h2 className="label">All discoveries</h2>
        <span className="tiny">{liveCount ? `${liveCount} live signals + sample data` : "Sample data"}</span>
      </div>
      <div className="card list">
        {discoveries.map((d) => (
          <button key={d.id} className="row rowbtn" onClick={() => onOpen(d)}>
            <span className={`ic ic--${d.kind === "cost" ? "orange" : "green"}`}>{d.kind === "cost" ? "↑" : "⌛"}</span>
            <span className="grow">
              <b>{d.title}</b>
              <small>
                {d.cities.slice(0, 4).join(" · ")}
                {d.cities.length > 4 ? ` +${d.cities.length - 4}` : ""} · {d.agreement} agreement
              </small>
            </span>
            {rel.has(d.id) && <span className="src src--orange">Affects you</span>}
            <IChevron />
          </button>
        ))}
      </div>
      <p className="tiny pad-y">
        Starting data is simulated (sample) so you can see the collective work; every shared signal is added live.
        {liveError ? " Live signals couldn't be loaded right now." : ""}
      </p>
    </div>
  );
}

function Basket({ item }: { item: string }) {
  const color = item.includes("oil") ? "#e8b13a" : item.includes("bread") ? "#d39a5a" : "#e0452e";
  return (
    <svg className="feature__art" width="200" height="120" viewBox="0 0 200 120" aria-hidden="true">
      <g fill={color}>
        <circle cx="96" cy="58" r="22" />
        <circle cx="136" cy="70" r="20" />
        <circle cx="70" cy="80" r="18" />
        <circle cx="118" cy="94" r="19" />
        <circle cx="160" cy="98" r="16" />
      </g>
      {color === "#e0452e" && (
        <g stroke="#4c9a3f" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M90 38l6 4 6-4" />
          <path d="M130 51l6 4 6-4" />
          <path d="M64 63l6 4 6-4" />
        </g>
      )}
      <path d="M30 116 Q100 92 200 104 L200 120 L30 120Z" fill="#8b5a3a" opacity=".9" />
    </svg>
  );
}

function DiscoverySheet({ d, mine, onClose, onToday }: { d: Discovery; mine: boolean; onClose: () => void; onToday: () => void }) {
  const [meaning, setMeaning] = useState<Meaning | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const stats = `Item: ${d.item}. Kind: ${d.kind === "cost" ? "cost to shops" : "demand (selling out)"}. Cities: ${d.cities.join(", ")} (${d.countries.join(", ")}). Typical change: ${d.band}. Signals: ${d.signals}. Agreement: ${d.agreement}.`;
  const explain = async () => {
    setBusy(true);
    setErr(null);
    try {
      setMeaning(await explainInCloud(stats));
    } catch {
      setErr("The cloud is busy right now.");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (navigator.onLine) void explain();
  }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const fallback =
    d.kind === "cost"
      ? `${cap(d.item)} costs rose together in ${d.cities.length} cities (${d.band}). That points to a wider supply squeeze rather than one supplier. Shops that buy ahead and adjust prices early tend to protect their margins.`
      : `${cap(d.item)} is selling out on the same day in ${d.cities.length} cities. Demand is strong: preparing more on that day is likely to pay off.`;
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={d.title}>
      <div className="sheet sheet--flush">
        <div className="dhero">
          <button className="iconbtn iconbtn--light" aria-label="Close" onClick={onClose}>
            <IClose />
          </button>
          <Basket item={d.item} />
          <div className="dhero__text">
            <span className="pill pill--white">
              <span className="dot" />
              Collective discovery
            </span>
            <h2>{d.title}</h2>
          </div>
        </div>
        <div className="pad">
          <div className="card stats stats--tight">
            <div>
              <b>{d.agreement}</b>
              <small>agreement</small>
            </div>
            <div>
              <b>{d.cities.length} cities</b>
              <small>{d.cities.slice(0, 3).join(" · ")}</small>
            </div>
            <div>
              <b>{d.band}</b>
              <small>typical change</small>
            </div>
          </div>
          <h3 className="h3">What this means</h3>
          <p className="muted">{meaning?.text ?? (busy ? "Gemini is reading the signals…" : fallback)}</p>
          <div className="srcrow">
            <span className="src src--blue">{meaning ? (meaning.where === "cloud" ? "Gemini, in the cloud" : "Gemini Nano, on this device") : busy ? "Asking Gemini…" : "Worked out on this device"}</span>
            <span className="src src--dev">signals only</span>
            {d.live ? <span className="src src--orange">{d.live} live</span> : <span className="src">sample data</span>}
          </div>
          {err && (
            <p className="tiny">
              {err}{" "}
              <button className="linkbtn" onClick={() => void explain()}>
                Try again
              </button>
            </p>
          )}
          <p className="tiny">
            What Gemini was given: <span className="mono">{stats}</span>
          </p>
          <button className="btn" onClick={onToday}>
            {mine ? "See what this means for my shop" : "See today's moves"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Today ---------------- */

function TodayScreen({ shop, findings, relevant, status }: { shop: Shop; findings: Finding[]; relevant: Discovery[]; status: DeviceStatus }) {
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [by, setBy] = useState<"nano" | "rules">("rules");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [draft, setDraft] = useState<{ to: string; text: string } | null>(null);
  const key = findings.map((f) => f.id).join() + relevant.map((d) => d.id).join();
  useEffect(() => {
    let cancelled = false;
    const fallback = () => {
      if (cancelled) return;
      setMoves(movesWithoutAI(findings, relevant, shop.city, shop.currency));
      setBy("rules");
    };
    if (status !== "available") return fallback();
    setBusy(true);
    movesOnDevice(
      findings.map((f) => `${f.title}. ${f.detail}`),
      relevant.map((d) => `${d.title} (${d.cities.join(", ")}, typical change ${d.band})`),
    )
      .then((m) => {
        if (cancelled) return;
        if (m.length) {
          setMoves(m);
          setBy("nano");
        } else fallback();
      })
      .catch(fallback)
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
    };
  }, [key, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const debt = findings.find((f) => f.kind === "credit");
  const writeReminder = async () => {
    if (!debt) return;
    const to = String(debt.facts.party);
    const amount = money(Number(debt.facts.amount), shop.currency);
    let text = "";
    if (status === "available") text = await reminderOnDevice(to, amount, Number(debt.facts.days)).catch(() => "");
    setDraft({ to, text: text || `Hello ${to}, I hope you're well. This is a gentle reminder about the ${amount} from ${debt.facts.days} days ago. Thank you, ${shop.owner}.` });
  };

  return (
    <div>
      <header className="head">
        <div>
          <h1 className="h1--sm">Today's moves</h1>
          <p className="muted">From your records and the collective. You decide.</p>
        </div>
      </header>
      {busy && !moves && <p className="muted pad-y">Gemini Nano is thinking on your device…</p>}
      <div className="stack">
        {(moves ?? []).map((m) => (
          <div key={m.title} className={`card move ${done.includes(m.title) ? "move--done" : ""}`}>
            <span className={`src ${m.source === "collective" ? "src--blue" : "src--dev"}`}>{m.source === "collective" ? "From the collective" : "From your records"}</span>
            <b>{m.title}</b>
            <small>{m.why}</small>
            <div className="move__actions">
              <button className="mini" onClick={() => setDone((d) => (d.includes(m.title) ? d.filter((x) => x !== m.title) : [...d, m.title]))}>
                <ICheck s={15} /> {done.includes(m.title) ? "Done" : "Mark done"}
              </button>
              {debt && /remind|payment|paid|bello|owe/i.test(m.title) && (
                <button className="mini" onClick={() => void writeReminder()}>
                  Write the message
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {moves && !moves.length && <p className="muted pad-y">No moves today: nothing in your records needs attention.</p>}
      <p className="tiny center pad-y">{by === "nano" ? "Written by Gemini Nano on this device." : "Worked out on this device."} Your records never left it.</p>
      {draft && (
        <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Reminder">
          <div className="sheet">
            <header className="sheet__head">
              <button className="iconbtn" aria-label="Close" onClick={() => setDraft(null)}>
                <IClose />
              </button>
              <h2>Message for {draft.to}</h2>
            </header>
            <textarea className="draft" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={6} />
            <p className="tiny">Drafted on your device. Nothing is sent by Siglee.</p>
            <button className="btn" onClick={() => void navigator.clipboard?.writeText(draft.text).then(() => setDraft(null))}>
              Copy message
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NoShop({ onHome }: { onHome: () => void }) {
  return (
    <div className="center pad-y">
      <p className="muted">Pick a sample shop or add your own first.</p>
      <button className="btn" onClick={onHome}>
        Go to Home
      </button>
    </div>
  );
}

/* ---------------- Your own shop ---------------- */

function SetupSheet({ onClose, onDone }: { onClose: () => void; onDone: (s: Shop) => void }) {
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [city, setCity] = useState(CITIES[0]!.city);
  const [currency, setCurrency] = useState(CURRENCIES[0]!);
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="Your shop">
      <form
        className="sheet"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onDone({ name: name.trim(), owner: owner.trim() || name.trim(), city, country: CITIES.find((c) => c.city === city)?.country ?? "", currency });
        }}
      >
        <header className="sheet__head">
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>
            <IClose />
          </button>
          <h2>Your shop</h2>
        </header>
        <p className="muted">Kept on this device only. The city is the only thing that's ever attached to a shared signal.</p>
        <label className="field">
          Shop name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada's Kitchen" required maxLength={40} />
        </label>
        <label className="field">
          Your first name
          <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="e.g. Ada" maxLength={24} />
        </label>
        <div className="fields2">
          <label className="field">
            City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city}, {c.country}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Currency
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c.trim()}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn">Continue</button>
      </form>
    </div>
  );
}
