import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { askOnDevice, configured, deviceStatus, explainInCloud, movesOnDevice, prepareDevice, readReceiptOnDevice, reminderOnDevice, CLOUD_MODEL, type DeviceStatus, type Meaning, type Move } from "./ai";
import { analyze, money, type Finding } from "./analyze";
import { CITIES, countriesWithSignals, discover, localPrices, MIN_CROWD, sampleSignals, SAMPLE_SHOPS, type Discovery, type StoredSignal } from "./collective";
import { answerWithoutAI, facts as recordFacts, QUESTIONS, summary as recordSummary } from "./ask";
import { CATEGORIES, categoryLabel, categoryOf, type CategoryId } from "./catalog";
import { photoOf } from "./products";
import { AskP, HappeningP, HomeP, IdeasP, openProduct, ProductSheet, ShopsP, TryThis } from "./Plain";
import { happening as plainHappening, headline as plainHeadline, ideas as plainIdeas, networkFor, pulse as plainPulse, receiptCheck, SELLERS, shopsLikeYours } from "./plain";
import { movesWithoutAI } from "./moves";
import { parseCsv, type Row } from "./records";
import { CURRENCIES, SAMPLES, type Shop } from "./shops";
import { mySignals, shareSignal, watchSignals } from "./store";
import { feed } from "./feed";
import { Explore } from "./Explore";
import { impact, type Impact } from "./impact";
import { fairCheck, fmtBand, type FairCheck } from "./price";
import { ledger, LEDGER_EVENT, record, totals, type LedgerEntry } from "./ledger";
import { CityBars, Sparkline } from "./charts";
import {
  IArrowDown,
  IBox,
  ICalendar,
  ICamera,
  ICheck,
  IChevron,
  IClock,
  IClose,
  ICloud,
  ICompass,
  ICopy,
  IDevice,
  IHome,
  IMargin,
  IRecords,
  IShield,
  IStore,
  ITrend,
  IUpload,
  IGlobe,
  IBulb,
  IChat,
  IShops,
  IMail,
  IChevronDown,
  IFlat,
} from "./icons";

type Tab = "home" | "happening" | "shops" | "ideas" | "ask" | "records" | "discover" | "today";

const KEY_SHOP = "siglee.shop.v1";
const KEY_WELCOME = "siglee.welcome.v1";
const KEY_SPLASH = "siglee.splash.v1";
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

/** A product photo, if Siglee has one for this item. */
function Photo({ item, className = "" }: { item: string; className?: string }) {
  const src = photoOf(item);
  return src ? <img className={`photo ${className}`} src={src} alt={cap(item)} loading="lazy" decoding="async" /> : null;
}

const KIND: Record<Finding["kind"], { icon: ReactNode; tone: string; label: string }> = {
  cost: { icon: <ITrend />, tone: "warn", label: "Cost" },
  margin: { icon: <IMargin />, tone: "warn", label: "Margin" },
  credit: { icon: <IClock />, tone: "amber", label: "Owed to you" },
  soldout: { icon: <IBox />, tone: "good", label: "Demand" },
  duplicate: { icon: <ICopy />, tone: "info", label: "Billing" },
  weekday: { icon: <ICalendar />, tone: "info", label: "Sales" },
};

const NAV: [Tab, string, ReactNode, string?][] = [
  ["home", "Home", <IHome key="h" />],
  ["happening", "What's happening?", <ICompass key="w" />, "Happening"],
  ["shops", "Shops like yours", <IShops key="s" />, "Shops"],
  ["ideas", "Ideas", <IBulb key="i" />],
  ["ask", "Ask Siglee", <IChat key="a" />, "Ask"],
];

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
  const [showLedger, setShowLedger] = useState(false);
  const [explore, setExplore] = useState(false);
  const [splash, setSplash] = useState(() => !load(KEY_SPLASH, false));
  const [welcome, setWelcome] = useState(() => !load(KEY_WELCOME, false));
  const [toast, setToast] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);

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
  // Live: every signal any shop shares arrives here within about a second.
  useEffect(() => {
    if (!configured || !online) return;
    return watchSignals(
      (s) => {
        setLive(s);
        setLiveError(false);
      },
      () => setLiveError(true),
    );
  }, [online]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [tab]);

  const currency = shop?.currency ?? "₦";
  const findings = useMemo(() => analyze(rows, { currency }), [rows, currency]);
  // Reading the records is real on-device work: count it once per shop per visit.
  const readOnce = useRef("");
  useEffect(() => {
    const k = `${shop?.name ?? ""}:${rows.length}`;
    if (!shop || !rows.length || readOnce.current === k) return;
    readOnce.current = k;
    record("device", `Read ${rows.length} record lines and found ${findings.length} things, on this device`);
  }, [shop, rows.length, findings.length]);
  const signals = useMemo(() => [...sampleSignals(Date.now()), ...live], [live]);
  const discoveries = useMemo(() => discover(signals), [signals]);
  const checks = useMemo(
    () => (shop ? findings.map((f) => fairCheck(f, signals, shop.city, shop.country)).filter((x): x is FairCheck => x != null) : []),
    [findings, signals, shop],
  );
  const myItems = new Set(findings.map((f) => String(f.facts.item ?? "")));
  const relevant = discoveries.filter((d) => myItems.has(d.item));
  const liveShops = new Set(live.map((s) => `${s.city}|${s.at}`)).size;

  // Plain words for the five main screens.
  const cur = shop?.currency ?? "₦";
  const stakeOf = (d: Discovery) => (shop ? impact(rows, d, TODAY) : null);
  const relIds = new Set(relevant.map((d) => d.id));
  const pHappening = plainHappening(discoveries, relIds, stakeOf, cur);
  const pShops = shopsLikeYours(checks, findings, discoveries, cur);
  const pIdeas = plainIdeas(findings, relevant, stakeOf, checks, cur, discoveries.filter((d) => d.kind === "demand"));
  const pTop = plainHeadline(pHappening, pShops);
  const myCat = (() => {
    const n = new Map<CategoryId, number>();
    for (const f of findings) if (f.facts.item) n.set(categoryOf(String(f.facts.item)), (n.get(categoryOf(String(f.facts.item))) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "food";
  })();
  const peers = (() => {
    const n = new Map<string, number>();
    for (const sg of signals) if (shop && sg.city === shop.city && categoryOf(sg.item) === myCat) n.set(sg.item, (n.get(sg.item) ?? 0) + 1);
    return Math.max(0, ...n.values());
  })();
  const netOf = (item?: string) => (item ? networkFor(signals, item) : null);
  const [scanNow, setScanNow] = useState(false);
  const [askInitial, setAskInitial] = useState<string | undefined>(undefined);
  const [product, setProduct] = useState<string | null>(null);
  useEffect(() => {
    const on = (e: Event) => setProduct(String((e as CustomEvent).detail));
    addEventListener("siglee:product", on);
    return () => removeEventListener("siglee:product", on);
  }, []);
  const askAbout = (q: string) => {
    setAskInitial(q);
    setTab("ask");
  };

  const pickSample = async (s: (typeof SAMPLES)[number], go: Tab = "records") => {
    const text = await fetch(`${import.meta.env.BASE_URL}samples/${s.file}`).then((r) => r.text());
    const parsed = parseCsv(text).rows;
    const { file: _f, kind: _k, ...rest } = s;
    setShop(rest);
    setRows(parsed);
    save(KEY_SHOP, rest);
    save(KEY_ROWS, parsed);
    setTab(go);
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
    if (where === "limited") {
      setShareFor(null);
      setToast(`You already shared a note about ${f.signal.item} this week. One per item per week keeps the network fair.`);
      return;
    }
    const ids = [...sharedIds, f.id];
    setSharedIds(ids);
    save(KEY_SHARED, ids);
    setShareFor(null);
    setToast(where === "sent" ? "Shared with other shops. Thank you." : "Saved. It will be sent as soon as you're back online.");
  };

  if (!configured) return <div className="fatal">Firebase isn't configured. Copy .env.example to .env.local.</div>;

  return (
    <div className="shell">
      <aside className="side">
        <Brand />
        <nav className="side__nav" aria-label="Siglee">
          {NAV.map(([k, label, icon]) => (
            <button key={k} className={`side__link ${tab === k || (k === "happening" && tab === "discover") ? "is-on" : ""}`} aria-current={tab === k} onClick={() => setTab(k)}>
              {icon}
              {label}
              {k === "records" && findings.length > 0 && <span className="count">{findings.length}</span>}
            </button>
          ))}
        </nav>
        {shop && (
          <button className={`side__link side__link--shop ${tab === "records" ? "is-on" : ""}`} onClick={() => setTab("records")}>
            <IRecords />
            My shop's records
            {findings.length > 0 && <span className="count">{findings.length}</span>}
          </button>
        )}
        <div className="side__foot">
          {shop ? (
            <div className="shopcard">
              <span className="shopcard__mark">
                <IStore />
              </span>
              <span className="grow">
                <b>{shop.name}</b>
                <small>
                  {shop.city}
                  {shop.sample ? " · sample shop" : ""}
                </small>
              </span>
              <button className="textbtn" onClick={reset}>
                Change
              </button>
            </div>
          ) : null}
          <Engines status={status} progress={progress} onPrepare={() => void prepare()} />
          <button className="ledgerlink" onClick={() => setShowLedger(true)}>
            <IShield /> What left this device
          </button>
          <p className="fine">Records stay on this device. Only anonymous notes are shared.</p>
        </div>
      </aside>

      <div className="col">
        <header className="mhead">
          <Brand />
          {shop && (
            <button className="avatar" title={`${shop.name}: my shop`} onClick={() => setTab("records")}>
              {shop.owner.charAt(0)}
            </button>
          )}
        </header>
        {!online && <div className="offline">You're offline. Siglee still answers questions about your shop, right here on this device.</div>}
        <main className="main" ref={main}>
          <div className="view" key={tab}>
            {tab === "home" && shop && (
              <>
                {shop.sample && (
                  <SampleBar shop={shop} onSample={(x) => void pickSample(x, "home")} onOwn={() => setSetup(true)} />
                )}
                <HomeP
                  shop={shop}
                  tour={shop.sample ? <TryThis onProduct={() => openProduct("tomato")} onAsk={() => setTab("ask")} onLedger={() => setShowLedger(true)} /> : null}
                  top={pTop}
                  worry={pShops.find((u) => u.tone === "amber")}
                  happeningCount={pHappening.length}
                  shopsCount={pShops.length}
                  ideasCount={pIdeas.length}
                  pulse={plainPulse(findings, cur)}
                  net={netOf}
                  onScan={() => (setScanNow(true), setTab("records"))}
                  onResearch={() => openProduct(pTop?.item ?? "tomato")}
                  onLedger={() => setShowLedger(true)}
                  onGo={(t) => setTab(t)}
                />
              </>
            )}
            {tab === "happening" && <HappeningP net={netOf} updates={pHappening} city={shop?.city ?? "you"} onSwipe={() => setExplore(true)} onPrices={() => setTab("discover")} onAsk={askAbout} onOpen={setOpenD} />}
            {tab === "shops" && shop && <ShopsP updates={pShops} who={SELLERS[myCat]} city={shop.city} count={peers} />}
            {tab === "ideas" && shop && <IdeasP ideas={pIdeas} findings={findings} shop={shop} status={status} />}
            {tab === "ask" && shop && (
              <AskP shop={shop} rows={rows} status={status} initial={askInitial} onUsed={() => setAskInitial(undefined)} discoveries={discoveries} ctx={{ name: shop.owner, happening: pHappening, shops: pShops, ideas: pIdeas, findings }} />
            )}
            {(tab === "shops" || tab === "ideas" || tab === "ask") && !shop && <NoShop onHome={() => setTab("home")} />}
            {tab === "home" && !shop && (
              <HomeView
                shop={shop}
                findings={findings}
                discoveries={discoveries}
                relevant={relevant}
                signals={signals.length}
                liveShops={liveShops}
                status={status}
                progress={progress}
                onPrepare={() => void prepare()}
                onSample={(s) => void pickSample(s, "home")}
                onOwn={() => setSetup(true)}
                onOpen={setOpenD}
                onTab={setTab}
                onLedger={() => setShowLedger(true)}
              />
            )}
            {tab === "records" && shop && <RecordsView scanNow={scanNow} onScanned={() => setScanNow(false)} shop={shop} rows={rows} findings={findings} checks={checks} sharedIds={sharedIds} status={status} onAdd={addRows} onShare={setShareFor} onToast={setToast} />}
            {tab === "discover" && <DiscoverView onExplore={() => setExplore(true)} checks={checks} currency={shop?.currency ?? "₦"} discoveries={discoveries} relevant={relevant} signals={signals} home={shop?.country ?? "Nigeria"} liveCount={live.length} liveError={liveError} onOpen={setOpenD} />}
            {tab === "today" && shop && <TodayView shop={shop} rows={rows} checks={checks} findings={findings} relevant={relevant} status={status} />}
            {(tab === "records" || tab === "today") && !shop && <NoShop onHome={() => setTab("home")} />}
          </div>
        </main>
        <nav className="tabs" aria-label="Siglee">
          {NAV.map(([k, label, icon, short]) => (
            <button key={k} className={`tab ${tab === k || (k === "happening" && tab === "discover") ? "is-on" : ""}`} aria-current={tab === k} onClick={() => setTab(k)}>
              {icon}
              <span>{short ?? label}</span>
            </button>
          ))}
        </nav>
      </div>

      {shareFor && shop && <ShareDialog finding={shareFor} shop={shop} onShare={() => void doShare(shareFor)} onClose={() => setShareFor(null)} />}
      {openD && <DiscoveryDialog d={openD} mine={myItems.has(openD.item)} shop={shop} rows={rows} onClose={() => setOpenD(null)} onToday={() => (setOpenD(null), setTab(shop ? "today" : "home"))} />}
      {setup && (
        <SetupDialog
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
      {showLedger && <LedgerDialog onClose={() => setShowLedger(false)} />}
      {product && (
        <ProductSheet
          net={netOf(product)}
          item={product}
          shop={shop}
          status={status}
          known={[...pHappening, ...pShops].filter((u) => u.item === product)}
          onClose={() => setProduct(null)}
        />
      )}
      {explore && <Explore discoveries={discoveries} relevant={relevant} shop={shop} rows={rows} findings={findings} checks={checks} status={status} onClose={() => setExplore(false)} />}
      {splash && (
        <Splash
          onContinue={() => {
            setSplash(false);
            save(KEY_SPLASH, true);
          }}
        />
      )}
      {!splash && welcome && (
        <Welcome
          onDone={() => {
            setWelcome(false);
            save(KEY_WELCOME, true);
            // Land in a working shop straight away: Ada's Kitchen, clearly marked as a sample.
            if (!shop) void pickSample(SAMPLES[0]!, "home");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function Splash({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="splash" role="dialog" aria-modal="true" aria-label="Welcome to Siglee">
      <div className="splash__inner">
        <h1 className="splash__name">
          <Wordmark size={64} />
        </h1>
        <p className="splash__tag">Know what's happening. Know what to do next.</p>
        <div className="splash__auth">
          <button className="authbtn" disabled aria-describedby="soon">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
              <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
            </svg>
            Continue with Google
          </button>
          <button className="authbtn" disabled aria-describedby="soon">
            <IMail /> Continue with email
          </button>
          <p id="soon" className="splash__soon">
            <span>Coming soon</span> Accounts will let you keep your shop on more than one device. Your records will still stay yours.
          </p>
        </div>
        <button className="btn splash__go" onClick={onContinue}>
          Continue without an account <IChevron />
        </button>
        <p className="splash__fine">No sign-up needed. Everything works today.</p>
      </div>
    </div>
  );
}

/** The wordmark: "siglee", ending in a fading signal (a short bar and a dot). */
function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }} aria-label="siglee" role="img">
      <span aria-hidden="true">siglee</span>
      <i className="wordmark__bar" aria-hidden="true" />
      <i className="wordmark__dot" aria-hidden="true" />
    </span>
  );
}

function SampleBar({ shop, onSample, onOwn }: { shop: Shop; onSample: (x: (typeof SAMPLES)[number]) => void; onOwn: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`samplebar samplebar--slim ${open ? "is-open" : ""}`}>
      <span className="samplebar__mark">{shop.owner.charAt(0)}</span>
      <span className="grow">
        <b>Sample shop: {shop.name}</b>
        <small>{shop.city} · made-up records</small>
      </span>
      <button className="chip2" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Close" : "Switch"}
      </button>
      {open && (
        <span className="samplebar__btns">
          {SAMPLES.filter((x) => x.sample !== shop.sample).map((x) => (
            <button key={x.file} className="chip2" onClick={() => (setOpen(false), onSample(x))}>
              {x.name} · {x.city}
            </button>
          ))}
          <button className="chip2 chip2--dark" onClick={onOwn}>
            Use my own shop
          </button>
        </span>
      )}
    </div>
  );
}

function Brand() {
  return (
    <span className="brand">
      <Wordmark />
    </span>
  );
}

function Engines({ status, progress, onPrepare }: { status: DeviceStatus; progress: number | null; onPrepare: () => void }) {
  const nano =
    progress !== null ? (
      <span className="muted">Downloading… {Math.round(progress * 100)}%</span>
    ) : status === "available" ? (
      <span className="ok">Ready</span>
    ) : status === "downloadable" || status === "downloading" ? (
      <button className="textbtn" onClick={onPrepare}>
        Download
      </button>
    ) : (
      <span className="muted" title="Gemini Nano runs in desktop Chrome with built-in AI. Findings still work on this device.">
        Not in this browser
      </span>
    );
  return (
    <div className="engines" aria-label="AI on this device and in the cloud">
      <div>
        <IDevice />
        <span className="grow">
          On this device <small className="engines__sub">Gemini Nano</small>
        </span>
        {nano}
      </div>
      <div>
        <ICloud />
        <span className="grow">
          In the cloud <small className="engines__sub">Gemini</small>
        </span>
        <span className="muted">Anonymous only</span>
      </div>
    </div>
  );
}

/* ---------------- Home ---------------- */

function HomeView(p: {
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
  onLedger: () => void;
}) {
  const latest = p.relevant[0] ?? p.discoveries[0];
  return (
    <div className="home">
      <section className="home__hero">
        <p className="eyebrow">{p.shop ? `${p.shop.name} · ${p.shop.city}` : "Private by design"}</p>
        <h1 className="display">
          Every shop sees a little.
          <br />
          <em>Together, we see ahead.</em>
        </h1>
        <p className="lede">Your device studies your records. Only tiny, anonymous notes are ever shared, and the network finds what no single shop could.</p>
        <div className="pulse" aria-label="Right now in the network">
          <p className="pulse__k">
            <span className="live" aria-hidden="true" /> Right now in the network
          </p>
          {p.discoveries
            .filter((d) => d.kind === "cost" && photoOf(d.item))
            .slice(0, 3)
            .map((d) => (
              <button key={d.id} className="pulse__row" onClick={() => p.onOpen(d)}>
                <Photo item={d.item} />
                <span className="grow">
                  <b>{cap(d.item)}</b>
                  <small>
                    {d.cities.slice(0, 3).join(" · ")}
                    {d.cities.length > 3 ? ` +${d.cities.length - 3}` : ""}
                  </small>
                </span>
                <span className="pulse__band">{d.band}</span>
              </button>
            ))}
          <p className="pulse__fine">
            {p.signals.toLocaleString()} anonymous notes from {(SAMPLE_SHOPS + p.liveShops).toLocaleString()} shops (sample network)
          </p>
        </div>
        <div className="home__engines">
          <Engines status={p.status} progress={p.progress} onPrepare={p.onPrepare} />
        </div>
      </section>

      <section className="home__side">
      {p.shop?.sample && (
          <div className="samplebar">
            <span className="samplebar__mark">{p.shop.owner.charAt(0)}</span>
            <span className="grow">
              <b>You're exploring {p.shop.name}</b>
              <small>A sample {SAMPLES.find((x) => x.sample === p.shop!.sample)?.kind.toLowerCase() ?? "shop"} in {p.shop.city} with made-up records. Try another, or use your own.</small>
            </span>
            <span className="samplebar__btns">
              {SAMPLES.filter((x) => x.sample !== p.shop!.sample).map((x) => (
                <button key={x.file} className="chip2" onClick={() => p.onSample(x)}>
              {x.city}
                </button>
              ))}
              <button className="chip2 chip2--dark" onClick={p.onOwn}>
                My own shop
              </button>
            </span>
          </div>
        )}
        {!p.shop ? (
          <>
            <h2 className="h2">Start with a sample shop</h2>
            <p className="muted">Made-up records from three shops, so you can see Siglee work in seconds.</p>
            <div className="samples">
              {SAMPLES.map((s) => (
                <button key={s.file} className="sample" onClick={() => p.onSample(s)}>
                  <span className="sample__mark">{s.owner.charAt(0)}</span>
                  <span className="grow">
                    <b>{s.name}</b>
                    <small>
                      {s.kind} · {s.city}, {s.country}
                    </small>
                  </span>
                  <IChevron />
                </button>
              ))}
            </div>
            <button className="btn btn--ghost" onClick={p.onOwn}>
              Use my own shop's records
            </button>
          </>
        ) : (
          <>
            <div className="kpis">
              <div>
                <b>{SAMPLE_SHOPS + p.liveShops}</b>
                <small>shops in the network{p.liveShops ? "" : " (sample)"}</small>
              </div>
              <div>
                <b>{p.findings.length}</b>
                <small>findings on your device</small>
              </div>
              <button className="kpi-btn" onClick={p.onLedger}>
                <b>0</b>
                <small>records ever shared · see what left</small>
              </button>
            </div>
            {p.findings[0] && (
              <button className="tile" onClick={() => p.onTab("records")}>
                <span className="tile__k">On your device</span>
                <b>{p.findings[0].title}</b>
                <small>{p.findings[0].detail}</small>
                <span className="tile__go">
                  See all {p.findings.length} findings <IChevron />
                </span>
              </button>
            )}
          </>
        )}
        {latest && (
          <button className="tile tile--dark" onClick={() => p.onOpen(latest)}>
            <span className="tile__k">From the network</span>
            <b>{latest.title}</b>
            <small>{latest.cities.join(" · ")}</small>
            <span className="tile__go">
              What it means <IChevron />
            </span>
          </button>
        )}
      </section>
    </div>
  );
}

/* ---------------- My records ---------------- */

function RecordsView(p: { scanNow: boolean; onScanned: () => void; shop: Shop; rows: Row[]; findings: Finding[]; checks: FairCheck[]; sharedIds: string[]; status: DeviceStatus; onAdd: (r: Row[]) => void; onShare: (f: Finding) => void; onToast: (t: string) => void }) {
  const csv = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [checked, setChecked] = useState<string[] | null>(null);
  useEffect(() => {
    if (p.scanNow) {
      p.onScanned();
      photo.current?.click();
    }
  }, [p.scanNow]); // eslint-disable-line react-hooks/exhaustive-deps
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
      setChecked(receiptCheck(read, p.rows, p.shop.currency));
      p.onAdd(read.map((r) => ({ date: r.date, type: r.type, item: r.item.toLowerCase(), qty: r.qty || 1, unitPrice: r.unit_price, ...(r.party ? { party: r.party } : {}), ...(r.ref ? { ref: r.ref } : {}) })));
      p.onToast(read.length ? `Gemini Nano read ${read.length} lines on your device.` : "Couldn't read lines from that photo.");
    } catch (e) {
      p.onToast(`Couldn't read the photo: ${(e as Error).message}`);
    } finally {
      setReading(false);
    }
  };
  return (
    <div>
      <header className="pagehead">
        <div>
          <p className="eyebrow">Your shop's records</p>
          <h1 className="title">What Siglee noticed</h1>
          <p className="muted">
            {p.rows.length} lines over {days} days, read on this device. Nothing here is uploaded.
          </p>
        </div>
        <div className="pagehead__actions">
          <button className="btn btn--sm btn--ghost" onClick={() => csv.current?.click()}>
            <IUpload /> Add CSV
          </button>
          <button className="btn btn--sm btn--ghost" onClick={() => photo.current?.click()} disabled={reading} title="Read a receipt or notebook page with Gemini Nano, on this device">
            <ICamera /> {reading ? "Reading…" : "Add photo"}
          </button>
        </div>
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
      </header>
      {checked && checked.length > 0 && (
        <div className="p-card receipt-check">
          <span className="p-tag p-tag--good">Receipt read on your device</span>
          <h3>Compared with what you paid before</h3>
          <ul>
            {checked.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <button className="p-link" onClick={() => setChecked(null)}>
            Done
          </button>
        </div>
      )}
      {p.findings.length === 0 ? (
        <div className="empty">
          <p>{p.rows.length ? "Nothing stands out yet. A few more weeks of records will help." : "Add your sales and purchases as a CSV, or a photo of a receipt, to see what Siglee finds."}</p>
          <a href={`${import.meta.env.BASE_URL}samples/template.csv`} download>
            Download a CSV template
          </a>
        </div>
      ) : (
        <div className="findings">
          {p.findings.map((f, i) => (
            <article key={f.id} className="finding" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="finding__top">
                <span className={`glyph glyph--${KIND[f.kind].tone}`}>{KIND[f.kind].icon}</span>
                <span className="finding__k">{KIND[f.kind].label}</span>
                <Photo item={String(f.facts.item ?? "")} className="photo--end" />
              </div>
              <h3>{f.title}</h3>
              <p>{f.detail}</p>
              {(() => {
                const c = p.checks.find((x) => f.kind === "cost" && x.item === f.facts.item);
                return c ? <FairLine c={c} currency={p.shop.currency} /> : null;
              })()}
              {(f.series || f.signal) && (
              <div className="finding__foot">
                {f.series ? <Sparkline values={f.series.values} unit={f.series.unit} currency={p.shop.currency} /> : <span />}
                {f.signal &&
                  (p.sharedIds.includes(f.id) ? (
                    <span className="shared">
                      <ICheck s={14} /> Shared with other shops
                    </span>
                  ) : (
                    <button className="textbtn textbtn--strong" onClick={() => p.onShare(f)}>
                      Share with other shops <IChevron s={14} />
                    </button>
                  ))}
              </div>
              )}
            </article>
          ))}
        </div>
      )}
      {p.rows.length > 0 && <AskRecords rows={p.rows} currency={p.shop.currency} status={p.status} />}
    </div>
  );
}

function AskRecords({ rows, currency, status }: { rows: Row[]; currency: string; status: DeviceStatus }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [a, setA] = useState<{ q: string; text: string; by: "nano" | "rules" } | null>(null);
  const f = useMemo(() => recordFacts(rows), [rows]);
  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    setQ(text);
    setBusy(true);
    try {
      const nano = status === "available" ? await askOnDevice(text, recordSummary(f, currency)).catch(() => "") : "";
      setA(nano ? { q: text, text: nano, by: "nano" } : { q: text, text: answerWithoutAI(text, f, currency), by: "rules" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="ask" aria-label="Ask your records">
      <div className="ask__head">
        <span className="glyph glyph--info">
          <IDevice />
        </span>
        <div>
          <h2 className="h2">Ask about your records</h2>
          <p className="muted">Answered on this device. Your question and your records never leave it.</p>
        </div>
      </div>
      <form
        className="ask__form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Who still owes me money?" aria-label="Your question" />
        <button className="btn btn--sm" disabled={busy || !q.trim()}>
          {busy ? "Thinking…" : "Ask"}
        </button>
      </form>
      <div className="ask__chips">
        {QUESTIONS.map((x) => (
          <button key={x} className="chip" onClick={() => void ask(x)} disabled={busy}>
            {x}
          </button>
        ))}
      </div>
      {a && (
        <div className="ask__answer" aria-live="polite">
          <p className="ask__q">{a.q}</p>
          <p>{a.text}</p>
          <small className="ask__by">
            <IDevice s={13} /> {a.by === "nano" ? "Gemini Nano, on this device" : "Worked out on this device"}
          </small>
        </div>
      )}
    </section>
  );
}

/* ---------------- Share ---------------- */

function Dialog({ label, onClose, children, wide = false }: { label: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`dialog__panel ${wide ? "dialog__panel--wide" : ""}`}>
        <button className="dialog__x" aria-label="Close" onClick={onClose}>
          <IClose />
        </button>
        {children}
      </div>
    </div>
  );
}

const STEPS: { icon: ReactNode; k: string; title: string; body: string }[] = [
  { icon: <IDevice />, k: "1 · Your business", title: "Siglee keeps an eye on your business for you.", body: "Add your sales and what you buy. Siglee reads them on your phone or computer and tells you what matters: costs going up, money owed to you, things that sell out. Your records never leave your device." },
  { icon: <IShield />, k: "2 · Shops like yours", title: "Shops help each other, without sharing secrets.", body: "When something changes, like tomato getting more expensive, your device can share a tiny note: the item, roughly how much, and your city. Never your name, your prices or your customers." },
  { icon: <ICloud />, k: "3 · What to do next", title: "Know what's happening. Know what to do next.", body: `Siglee puts the notes from many shops together and explains, in plain words, what's changing and what you could do. A city only shows once at least ${MIN_CROWD} shops have shared, so nobody can be singled out.` },
];

function Welcome({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const s = STEPS[i]!;
  const last = i === STEPS.length - 1;
  return (
    <Dialog label="Welcome to Siglee" onClose={onDone}>
      <div className="welcome">
        <span className="welcome__icon">{s.icon}</span>
        <p className="eyebrow">{s.k}</p>
        <h2 className="title">{s.title}</h2>
        <p className="muted">{s.body}</p>
        <div className="welcome__dots" aria-hidden="true">
          {STEPS.map((_, j) => (
            <span key={j} className={j === i ? "is-on" : ""} />
          ))}
        </div>
        <div className="welcome__actions">
          {i > 0 ? (
            <button className="btn btn--ghost btn--sm" onClick={() => setI(i - 1)}>
              Back
            </button>
          ) : (
            <button className="btn btn--ghost btn--sm" onClick={onDone}>
              Skip
            </button>
          )}
          <button className="btn btn--sm" onClick={() => (last ? onDone() : setI(i + 1))}>
            {last ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function ShareDialog({ finding: f, shop, onShare, onClose }: { finding: Finding; shop: Shop; onShare: () => void; onClose: () => void }) {
  const s = f.signal!;
  const hidden = [f.facts.now != null ? `${money(Number(f.facts.now), shop.currency)} per unit` : null, shop.name].filter(Boolean) as string[];
  return (
    <Dialog label="Share with other shops" onClose={onClose}>
      <p className="eyebrow">Share with other shops</p>
      <h2 className="title">Your books stay yours.</h2>
      <p className="muted">Only the highlighted card would leave this device, and only if you agree.</p>
      <div className="compare">
        <div className="compare__box">
          <span className="kicker">Stays on this device</span>
          <b>{f.title}</b>
          <span className="struck">
            {hidden.map((h) => (
              <s key={h}>{h}</s>
            ))}
          </span>
        </div>
        <span className="compare__arrow">
          <IArrowDown />
        </span>
        <div className="compare__box compare__box--out">
          <span className="kicker">Would be shared</span>
          <dl className="sig">
            <div>
              <dt>Item</dt>
              <dd>{s.item}</dd>
            </div>
            <div>
              <dt>Change</dt>
              <dd>{s.band}</dd>
            </div>
            <div>
              <dt>Period</dt>
              <dd>{s.period}</dd>
            </div>
            <div>
              <dt>City</dt>
              <dd>{shop.city}</dd>
            </div>
          </dl>
          <span className="fine">{/%/.test(s.band) ? "Rounded to a 5-point band. " : ""}No names, amounts or customers.</span>
        </div>
      </div>
      <div className="row2">
        <button className="btn btn--ghost" onClick={onClose}>
          Keep it private
        </button>
        <button className="btn" onClick={onShare}>
          Share this note
        </button>
      </div>
      <p className="fine center">
        <IShield s={13} /> Rounded and stripped on this device before anything is sent.
      </p>
    </Dialog>
  );
}

/* ---------------- Discoveries ---------------- */

function DiscoverView({
  onExplore,
  checks,
  currency,
  discoveries,
  relevant,
  signals,
  home,
  liveCount,
  liveError,
  onOpen,
}: {
  discoveries: Discovery[];
  relevant: Discovery[];
  signals: StoredSignal[];
  onExplore: () => void;
  checks: FairCheck[];
  currency: string;
  home: string;
  liveCount: number;
  liveError: boolean;
  onOpen: (d: Discovery) => void;
}) {
  const rel = new Set(relevant.map((d) => d.id));
  const [area, setArea] = useState<string>(() => load("siglee.area.v1", home));
  const pick = (a: string) => {
    setArea(a);
    save("siglee.area.v1", a);
  };
  const [cat, setCat] = useState<CategoryId | "all">(() => load("siglee.category.v1", "all"));
  const pickCat = (c: CategoryId | "all") => {
    setCat(c);
    save("siglee.category.v1", c);
  };
  const inCat = (item: string) => cat === "all" || categoryOf(item) === cat;
  const countries = useMemo(() => countriesWithSignals(signals), [signals]);
  const allPrices = useMemo(() => localPrices(signals, area === "all" ? "all" : area), [signals, area]);
  const prices = allPrices.filter((p) => inCat(p.item));
  const shown = discoveries.filter((d) => inCat(d.item));
  const counts = new Map<string, number>();
  for (const p of allPrices) counts.set(categoryOf(p.item), (counts.get(categoryOf(p.item)) ?? 0) + 1);
  const cats = [...CATEGORIES.map((c) => ({ id: c.id as CategoryId, label: c.label })), { id: "other" as CategoryId, label: "Other" }].filter((c) => counts.get(c.id));
  // Discoveries that touch the chosen country come first.
  const ordered = area === "all" ? shown : [...shown.filter((d) => d.countries.includes(area)), ...shown.filter((d) => !d.countries.includes(area))];
  const [lead, ...rest] = ordered;
  return (
    <div>
      <header className="pagehead">
        <div>
          <p className="eyebrow">Prices</p>
          <h1 className="title">How prices are moving</h1>
          <p className="muted">What shops around you are paying, from anonymous notes only.</p>
        </div>
        <div className="pagehead__right">
        <button className="explore-btn" onClick={onExplore}>
          <ICompass /> Swipe through
        </button>
        <label className="picker">
          <IGlobe />
          <select value={area} onChange={(e) => pick(e.target.value)} aria-label="Country">
            <option value={home}>Near me ({home})</option>
            {countries
              .filter((c) => c !== home)
              .map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            <option value="all">All countries</option>
          </select>
          <IChevronDown />
        </label>
        </div>
      </header>
      <div className="cats" role="tablist" aria-label="Product categories">
        <button role="tab" aria-selected={cat === "all"} className={`cat ${cat === "all" ? "is-on" : ""}`} onClick={() => pickCat("all")}>
          All products <span>{allPrices.length}</span>
        </button>
        {cats.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={`cat ${cat === c.id ? "is-on" : ""}`} onClick={() => pickCat(c.id)}>
            {c.label} <span>{counts.get(c.id)}</span>
          </button>
        ))}
      </div>
      <section className="near">
        <div className="near__head">
          <h2 className="h2">{area === "all" ? "Prices everywhere" : `Prices near you · ${area}`}</h2>
          <span className="note">{liveCount ? `${liveCount} live notes + sample data` : "Sample data"} · last 2 weeks</span>
        </div>
        {prices.length === 0 ? (
          <p className="muted">No {cat === "all" ? "" : `${categoryLabel(cat).toLowerCase()} `}price notes from {area === "all" ? "anywhere" : area} yet. Be the first shop to share one.</p>
        ) : (
          <div className="near__table" role="table" aria-label="Price changes by city">
            {prices.map((p) => (
              <div className="near__row near__row--tap" role="row" key={p.item} onClick={() => openProduct(p.item)}>
                <span className="near__item" role="cell">
                  {photoOf(p.item) ? <Photo item={p.item} /> : <span className={`glyph glyph--${p.cities[0]!.mid >= 10 ? "warn" : "good"}`}>{p.cities[0]!.mid >= 10 ? <ITrend /> : <IFlat />}</span>}
                  <span className="near__name">
                    <b>{cap(p.item)}</b>
                    {cat === "all" && <small>{categoryLabel(categoryOf(p.item))}</small>}

                  </span>
                </span>
                <span className="near__cities" role="cell">
                  {(() => {
                    const c = checks.find((x) => x.item === p.item);
                    return c ? (
                      <span className={`cityband is-you ${c.verdict === "above" ? "is-over" : ""}`} title={c.verdict === "above" ? "Your price, and the fair price at the market's pace" : "Your price, and the estimate in 2 weeks"}>
                        You {money(c.unitNow, currency)} <b>→ {c.verdict === "above" ? "fair " : ""}{money(c.next.lo, currency)}–{c.next.hi.toLocaleString("en-US")}</b>
                      </span>
                    ) : null;
                  })()}
                  {p.cities.slice(0, area === "all" ? 6 : 4).map((c) => (
                    <span key={c.city} className={`cityband ${c.mid >= 10 ? "is-hot" : c.mid <= -5 ? "is-down" : ""}`}>
                      {c.city} <b>{c.mid > 0 ? "+" : ""}{Math.round(c.mid)}%</b>
                    </span>
                  ))}
                  {p.hidden > 0 && (
                    <span className="cityband is-wait" title={`Cities appear once at least ${MIN_CROWD} shops share, so no single shop can be picked out.`}>
                      +{p.hidden} waiting for {MIN_CROWD} shops
                    </span>
                  )}
                </span>
                <span className="near__n" role="cell">{p.signals} notes</span>
              </div>
            ))}
          </div>
        )}
      </section>
      <JustShared signals={signals} area={area} cat={cat} />
      <h2 className="h2 h2--section">
        {area === "all" ? "Collective discoveries" : `Discoveries · ${area} first`}
        {cat !== "all" ? ` · ${categoryLabel(cat)}` : ""}
      </h2>
      {!lead && <p className="muted">No collective discoveries in {categoryLabel(cat as CategoryId).toLowerCase()} yet.</p>}
      {lead && (
        <button className="lead" onClick={() => onOpen(lead)}>
          <div className="lead__text">
            <Photo item={lead.item} className="photo--lead" />
            <span className="tile__k">From the network{rel.has(lead.id) ? " · affects your shop" : ""}</span>
            <h2>{lead.title}</h2>
            <p>
              {lead.signals} notes · {lead.agreement.toLowerCase()} agreement · typical change {lead.band}
            </p>
            <span className="tile__go">
              What it means <IChevron />
            </span>
          </div>
          <CityBars rows={lead.byCity} kind={lead.kind} />
        </button>
      )}
      <div className="dlist">
        {rest.map((d) => (
          <button key={d.id} className="ditem" onClick={() => onOpen(d)}>
            {photoOf(d.item) ? <Photo item={d.item} /> : <span className={`glyph glyph--${d.kind === "cost" ? "warn" : "good"}`}>{d.kind === "cost" ? <ITrend /> : <IBox />}</span>}
            <span className="grow">
              <b>{d.title}</b>
              <small>
                {d.cities.slice(0, 4).join(" · ")}
                {d.cities.length > 4 ? ` +${d.cities.length - 4} more` : ""}
              </small>
            </span>
            {rel.has(d.id) && <span className="affects">Affects you</span>}
            <IChevron />
          </button>
        ))}
      </div>
      <p className="fine">
        A city only counts once at least {MIN_CROWD} shops share, so no single shop can be picked out. The starting network is simulated sample data; every note shared from the app is added live.
        {liveError ? " Live signals couldn't be loaded right now." : ""}
      </p>
    </div>
  );
}

function LedgerDialog({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<LedgerEntry[]>(() => ledger());
  useEffect(() => {
    const up = () => setEntries(ledger());
    addEventListener(LEDGER_EVENT, up);
    return () => removeEventListener(LEDGER_EVENT, up);
  }, []);
  const t = totals(entries);
  const label = { network: "To the network", cloud: "To Gemini in the cloud", device: "On this device" } as const;
  return (
    <Dialog label="What left this device" onClose={onClose} wide>
      <p className="eyebrow">Privacy record</p>
      <h2 className="title">What left this device</h2>
      <p className="muted">Every message Siglee sent out, with its exact contents. Kept only here.</p>
      <div className="kpis kpis--tight">
        <div>
          <b>0</b>
          <small>records, names or amounts</small>
        </div>
        <div>
          <b>{t.bytes.toLocaleString()} B</b>
          <small>left in {t.sent} message{t.sent === 1 ? "" : "s"}</small>
        </div>
        <div>
          <b>{t.onDevice}</b>
          <small>tasks done on the device</small>
        </div>
      </div>
      {entries.length === 0 ? (
        <p className="muted">Nothing yet. Share a note with other shops or ask a question, and it will appear here.</p>
      ) : (
        <ul className="ledger">
          {entries.slice(0, 40).map((e, i) => (
            <li key={i} className={`ledger__row ledger__row--${e.to}`}>
              <span className={`glyph glyph--${e.to === "device" ? "good" : e.to === "cloud" ? "info" : "amber"}`}>{e.to === "device" ? <IDevice /> : e.to === "cloud" ? <ICloud /> : <IGlobe />}</span>
              <span className="grow">
                <small>
                  {label[e.to]} · {new Date(e.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </small>
                <b>{e.what}</b>
                {e.to === "device" ? <em>Nothing left this device.</em> : <code>{e.payload}</code>}
              </span>
              <span className="ledger__bytes">{e.to === "device" ? "0 B" : `${e.bytes} B`}</span>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

function JustShared({ signals, area, cat }: { signals: StoredSignal[]; area: string; cat: CategoryId | "all" }) {
  const now = Date.now();
  const mine = mySignals().map((m) => ({ ...m, sample: false }));
  let items = feed(signals, { now, mine, country: area, category: cat });
  if (items.length < 3 && area !== "all") items = feed(signals, { now, mine, country: "all", category: cat });
  if (!items.length) return null;
  return (
    <section className="feed" aria-label="Just shared">
      <div className="feed__head">
        <h2 className="h2">
          <span className="live" aria-hidden="true" /> Just shared
        </h2>
        <span className="note">No names. No amounts. Only rounded signals.</span>
      </div>
      <ul className="feed__list">
        {items.map((x, i) => (
          <li key={x.key} className={`feed__row ${x.mine ? "is-mine" : ""} ${x.fresh ? "is-fresh" : ""}`} style={{ animationDelay: `${i * 70}ms` }}>
            {photoOf(x.item) ? <Photo item={x.item} /> : <span className="glyph glyph--info"><IStore /></span>}
            <span className="grow">
              <small>{x.who}</small>
              <b>{x.what}</b>
            </span>
            <span className={`feed__when ${x.fresh ? "is-fresh" : ""}`}>{x.when}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FairLine({ c, currency }: { c: FairCheck; currency: string }) {
  return (
    <div className={`fair fair--${c.verdict.replace(" ", "-")}`}>
      <span className="fair__k">Fair price check</span>
      <span>
        {c.verdict === "above" ? (
          <>
            <b>Above the market.</b> Shops in {c.market.where} see {fmtBand(c.market)}; you paid +{c.yours}%. About {money(c.extraPerUnit, currency)} a unit more.
          </>
        ) : c.verdict === "below" ? (
          <>
            <b>Better than the market.</b> Shops in {c.market.where} see {fmtBand(c.market)}.
          </>
        ) : (
          <>
            <b>In line with the market.</b> Shops in {c.market.where} see {fmtBand(c.market)} too.
          </>
        )}
      </span>
      <span className="fair__next">
        {c.verdict === "above" ? "Fair price at the market's pace" : "Estimated in 2 weeks"}: {money(c.next.lo, currency)}–{money(c.next.hi, currency)} a unit
      </span>
    </div>
  );
}

function AtStake({ i, currency }: { i: Impact; currency: string }) {
  return (
    <section className="stake">
      <p className="stake__k">
        <IDevice s={14} /> For your shop · worked out on this device from your records
      </p>
      <div className="stake__nums">
        <div>
          <b>{money(i.extraMonth, currency)}</b>
          <small>more next month if this continues</small>
        </div>
        <div>
          <b className="is-good">{money(i.ahead.saves, currency)}</b>
          <small>
            saved by buying {i.ahead.weeks === 1 ? "one week" : `${i.ahead.weeks} weeks`} ahead ({i.ahead.units} units now)
          </small>
        </div>
      </div>
      <p className="stake__why">
        You buy about {i.monthlyUnits} units of {i.item} a month at {money(i.unitNow, currency)}. The network sees it rising about {i.rise}% in {i.rise >= 10 ? "several cities" : "places"}.
        {i.perishable ? ` ${cap(i.item)} spoils, so only one week ahead, or agree a fixed price with your supplier.` : ""}
      </p>
    </section>
  );
}

function DiscoveryDialog({ d, mine, shop, rows, onClose, onToday }: { d: Discovery; mine: boolean; shop: Shop | null; rows: Row[]; onClose: () => void; onToday: () => void }) {
  const mineImpact = shop ? impact(rows, d, TODAY) : null;
  const [meaning, setMeaning] = useState<Meaning | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const stats = `Item: ${d.item}. Kind: ${d.kind === "cost" ? "cost to shops" : "demand (selling out)"}. Cities: ${d.cities.join(", ")} (${d.countries.join(", ")}). Typical change: ${d.band}. Signals: ${d.signals}. Agreement: ${d.agreement}.`;
  const explain = async () => {
    setBusy(true);
    setErr(false);
    try {
      setMeaning(await explainInCloud(stats));
    } catch {
      setErr(true);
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
    <Dialog label={d.title} onClose={onClose} wide>
      <p className="eyebrow">From the network</p>
      <h2 className="title">{d.title}</h2>
      <div className="kpis kpis--tight">
        <div>
          <b>{d.agreement}</b>
          <small>agreement</small>
        </div>
        <div>
          <b>{d.cities.length}</b>
          <small>cities</small>
        </div>
        <div>
          <b>{d.band}</b>
          <small>typical change</small>
        </div>
      </div>
      <CityBars rows={d.byCity} kind={d.kind} />
      {mineImpact && shop && <AtStake i={mineImpact} currency={shop.currency} />}
      <h3 className="h3">What this means</h3>
      <p className="body">{meaning?.text ?? (busy ? "Gemini is reading the notes…" : fallback)}</p>
      <p className="by">
        {meaning ? (meaning.where === "cloud" ? `Gemini (${CLOUD_MODEL}), in the cloud` : "Gemini Nano, on this device") : busy ? "Asking Gemini…" : "Worked out on this device"} · from anonymous notes only
        {d.live ? ` · includes ${d.live} real notes` : " · sample network"}
        {err && (
          <>
            {" · "}
            <button className="textbtn" onClick={() => void explain()}>
              Ask again
            </button>
          </>
        )}
      </p>
      <details className="given">
        <summary>Exactly what Gemini was given</summary>
        <code>{stats}</code>
      </details>
      <button className="btn" onClick={onToday}>
        {mine ? "See what this means for my shop" : "See today's moves"}
      </button>
    </Dialog>
  );
}

/* ---------------- Today ---------------- */

function TodayView({ shop, rows, checks, findings, relevant, status }: { shop: Shop; rows: Row[]; checks: FairCheck[]; findings: Finding[]; relevant: Discovery[]; status: DeviceStatus }) {
  const over = checks.filter((c) => c.verdict === "above");
  const stakes = relevant.map((d) => impact(rows, d, TODAY)).filter((x): x is Impact => x != null);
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
    <div className="today">
      <header className="pagehead">
        <div>
          <p className="eyebrow">Today</p>
          <h1 className="title">Your moves for today</h1>
          <p className="muted">From your records and the network. You decide.</p>
        </div>
      </header>
      {stakes.length > 0 && (
        <div className="stakebar">
          <div>
            <small>At stake this month</small>
            <b>{money(stakes.reduce((a, x) => a + x.extraMonth, 0), shop.currency)}</b>
          </div>
          <div>
            <small>You can save by acting this week</small>
            <b className="is-good">{money(stakes.reduce((a, x) => a + x.ahead.saves, 0), shop.currency)}</b>
          </div>
          <p>
            From {stakes.map((x) => x.item).join(" and ")} rising across the network, priced with your own records. Worked out on this device.
          </p>
        </div>
      )}
      {over.map((c) => (
        <div key={c.item} className="haggle">
          <span className="haggle__k">Worth negotiating · fair price check</span>
          <h3>
            Ask {c.supplier ?? "your supplier"} about {c.item}
          </h3>
          <p>
            Your price rose <b>{c.yours}%</b> in 2 weeks. Shops in {c.market.where} see <b>{fmtBand(c.market)}</b>. That's about{" "}
            <b>{money(c.extraPerUnit, shop.currency)}</b> a unit, or <b>{money(c.extraMonth, shop.currency)} a month</b>, above the market.
          </p>
          <small>Compared with anonymous notes only. No shop shared a price.</small>
        </div>
      ))}
      {busy && !moves && <p className="muted">Gemini Nano is thinking on your device…</p>}
      <ol className="moves">
        {(moves ?? []).map((m, i) => (
          <li key={m.title} className={`move ${done.includes(m.title) ? "is-done" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
            <span className="move__n">{i + 1}</span>
            <div className="grow">
              <span className={`move__src ${m.source === "collective" ? "is-net" : "is-own"}`}>{m.source === "collective" ? "From the network" : "From your records"}</span>
              <b>{m.title}</b>
              <p>
                {m.why}
                {(() => {
                  const st = stakes.find((x) => m.title.toLowerCase().includes(`buy extra ${x.item}`) || m.title.toLowerCase().includes(`buy ${x.item}`));
                  return st ? <span className="move__save"> Saves about {money(st.ahead.saves, shop.currency)}.</span> : null;
                })()}
              </p>
              <div className="move__actions">
                <button className="textbtn" onClick={() => setDone((d) => (d.includes(m.title) ? d.filter((x) => x !== m.title) : [...d, m.title]))}>
                  <ICheck s={14} /> {done.includes(m.title) ? "Done" : "Mark done"}
                </button>
                {debt && /remind|payment|paid|owe/i.test(m.title) && (
                  <button className="textbtn textbtn--strong" onClick={() => void writeReminder()}>
                    Write the message
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {moves && !moves.length && <p className="muted">Nothing needs attention today.</p>}
      <p className="by">{by === "nano" ? "Written by Gemini Nano on this device." : "Worked out on this device."} Your records never left it.</p>
      {draft && (
        <Dialog label={`Message for ${draft.to}`} onClose={() => setDraft(null)}>
          <p className="eyebrow">Drafted on your device</p>
          <h2 className="title">Message for {draft.to}</h2>
          <textarea className="draft" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={6} />
          <p className="fine">Siglee doesn't send anything. Copy it into WhatsApp, SMS or email.</p>
          <button className="btn" onClick={() => void navigator.clipboard?.writeText(draft.text).then(() => setDraft(null))}>
            Copy message
          </button>
        </Dialog>
      )}
    </div>
  );
}

function NoShop({ onHome }: { onHome: () => void }) {
  return (
    <div className="empty">
      <p>Pick a sample shop or add your own first.</p>
      <button className="btn btn--sm" onClick={onHome}>
        Go to Home
      </button>
    </div>
  );
}

/* ---------------- Your own shop ---------------- */

function SetupDialog({ onClose, onDone }: { onClose: () => void; onDone: (s: Shop) => void }) {
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [city, setCity] = useState(CITIES[0]!.city);
  const [currency, setCurrency] = useState(CURRENCIES[0]!);
  return (
    <Dialog label="Your shop" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onDone({ name: name.trim(), owner: owner.trim() || name.trim(), city, country: CITIES.find((c) => c.city === city)?.country ?? "", currency });
        }}
      >
        <p className="eyebrow">Your shop</p>
        <h2 className="title">Kept on this device</h2>
        <p className="muted">Your city is the only thing ever attached to a note you choose to share.</p>
        <label className="field">
          Shop name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada's Kitchen" required maxLength={40} />
        </label>
        <label className="field">
          Your first name
          <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="e.g. Ada" maxLength={24} />
        </label>
        <div className="row2">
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
    </Dialog>
  );
}
