# Siglee: share signals, never secrets

**#BuildHybridAI 2026 entry.** **Live:** https://siglee-seven.vercel.app (no account, no payment). Every shop discovers privately on its own device. Together, they see what none could alone.

Small businesses learn about market changes last, alone, and after the money is gone. Their records hold answers they
have no time to read, and they can't compare notes without exposing their books. Siglee gives every shop a private
analyst on its own device (**Gemini Nano**) and the early warning of a whole network (**Gemini in the cloud**), while the
only thing ever shared is a tiny, anonymous, rounded signal.

Built with **Firebase AI Logic** hybrid inference, **Firebase App Check** and **Cloud Firestore**.

![Siglee](docs/cover.png)

## For judges: try it in 2 minutes

No account, no payment. On the first screen, tap **Continue without an account** (Google and email sign-in are
marked *coming soon*: they will let a shop use Siglee on more than one device).

1. Open https://siglee-seven.vercel.app in **desktop Chrome** (for Gemini Nano on the device, click **Get Gemini Nano** on Home if offered).
   Without Gemini Nano, everything still works: findings are worked out on the device, and the cloud explains discoveries.
2. Tap **Ada's Kitchen** (a sample food stall in Lagos). Under **My records**, see what was found without asking:
   an unpaid debt, a shrinking margin, bread selling out on Fridays, tomato costs up 23%, a double charge.
   Each cost has a **Fair price check**: tomato is *in line with the market* (Lagos shops see +20–25% too), but flour
   is *above the market*: Bola Flour raised it 19% while Lagos sees +0–5%, about ₦8,500 a bag too much. No shop shared a
   price: your own prices are compared with the network's rounded rate of change, on the device.
   Below them, **Ask your records** ("Who still owes me money?") is answered by Gemini Nano on the device.
3. Tap **Share** next to the tomato finding. Compare what stays on the device with the tiny signal that would be shared.
4. Open **Discoveries**: tomato prices rising in 3 cities on 2 continents at once. Tap **Building materials** to see
   cement rising in Lagos, Accra and Dhaka; the categories also cover household goods, fuel and farm inputs. Open it to see Gemini's explanation,
   and exactly what Gemini was given (statistics only). Inside the tomato discovery, **For your shop** turns it into
   money: about ₦15,000 more next month at Ada's usage, and what buying one week ahead saves, worked out on the device
   from her own records. **Just shared** shows signals arriving live from other shops: no names, no amounts.
   Tap **Explore** for the discoveries as a full-screen feed: swipe through them, tap one and a line connects it to the
   chat bar. "What does this mean for my shop?" is answered on the device; "Why is it rising?" goes to Gemini in the
   cloud with anonymous statistics only.
5. Open **Today**: what's at stake this month and what acting this week saves, then concrete moves for Ada, each marked *from your records* or *from the collective*. Tap **Write the
   message** for a polite reminder drafted on the device.
6. Tap **What left this device** (sidebar, or "records ever shared" on Home): every message Siglee sent, with its exact
   contents and size. Signals are about 115 bytes; Gemini Nano tasks show "nothing left this device".
7. Turn off Wi-Fi: records, findings, questions and today's moves keep working.

## How it works

![How Siglee works](docs/how-it-works.png)

| Step | Where | What happens |
| --- | --- | --- |
| 1. Discover | On the device | The shop adds records (CSV, or a receipt photo read by **Gemini Nano**). `analyze.ts` finds patterns: costs, margins, debts, sell-outs, double charges. Records never leave the device. |
| 2. Share | On the device | For findings that could help others, the owner can share a signal: item, a 5-point band (e.g. `+20–25%`), period and city. No names, amounts or customers. Only with a tap. |
| 3. Learn together | Firestore + cloud | Signals are stored in Firestore (`firestore.rules` accept only those fields). `collective.ts` finds items rising in several cities at once; **Gemini (cloud)** explains what it likely means, from statistics only. |
| 4. Act | On the device | **Gemini Nano** combines private findings with collective discoveries into today's moves, and drafts reminders. Without Nano, rules on the device do it. |

The hybrid split is deliberate: anything touching private records runs **only on the device** (`InferenceMode.ONLY_ON_DEVICE`);
the cloud (`PREFER_IN_CLOUD`) only ever sees anonymous signal statistics. The app shows which model did what.

### Privacy and fairness rules

- **Records never leave the device.** Findings, questions and today's moves all run on the device.
- **Signals are rounded and anonymous**: a 5-point band, the item, the period and the city. No ID is attached, so one
  shop's signals can't be linked together.
- **A crowd of at least 5 shops** must share about an item in a city before that city appears in discoveries or prices
  near you. Smaller groups show as "waiting for 5 shops", so no single shop can be singled out.
- **Spam limits without an ID**: each device can share one signal per item per week, and Firebase App Check only lets
  the real app write to Firestore. Firestore rules accept the signal fields and nothing else, and nothing can be edited
  or deleted.

### About the sample data

Until enough real shops contribute, Siglee starts from **clearly labelled sample signals** (about 505 simulated shops in 11
cities: food stalls, hardware stores, household shops, gas sellers and farm suppliers, generated in `src/collective.ts`) so the collective can be seen working. The three sample shops' records
(`public/samples/*.csv`, made by `scripts/make-samples.mjs`) are also made up. Every signal shared from the app is real and
added live.

## Screens

| Home | What's happening |
| --- | --- |
| ![Home](docs/gallery/1-home.png) | ![What's happening](docs/gallery/2-whats-happening.png) |
| ![Shops like yours](docs/gallery/3-shops-like-yours.png) | ![Ideas](docs/gallery/4-ideas.png) |
| ![Tap any product](docs/gallery/5-tap-any-product.png) | ![Ask Siglee](docs/gallery/6-ask-siglee.png) |

## Run it

```bash
npm install
npm run dev        # http://localhost:5190
npm test
```

Firebase setup (one project): enable **AI Logic** (Gemini Developer API), register a **web app** (config in `.env`),
register **App Check** with reCAPTCHA (site key in `.env`), and create a **Cloud Firestore** database with the rules in
`firestore.rules`.

## Licence

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

## What we built, and what we reused

Everything here was written for this hackathon. The Firebase setup code (App Check with reCAPTCHA, the Gemini Nano status
check) follows the same pattern as our other entry, ROOK for Chrome, by the same team. The visual direction was inspired
by our own design explorations. Open-source libraries: React, Vite, TypeScript and the Firebase JS SDK. The code was
written with the help of AI coding assistants, as the rules allow. The product photos in `public/products/` were made by our team with AI image tools to show how goods look in real markets. Any packaging names that appear in them are illustrative only; Siglee is not affiliated with any brand.

## About the keys in this repository

`.env.production` holds the Firebase web app config and the reCAPTCHA site key. These are **public by design**: they
identify the app in the browser; App Check and Firestore rules protect the backend. No secret keys, service-account files
or debug tokens are in this repository.

## Code map

- `src/records.ts`: reading a shop's CSV.
- `src/analyze.ts`: private findings and the anonymous signals they can produce (bands hide exact figures).
- `src/collective.ts`: signals across shops, sample data, and collective discoveries.
- `src/price.ts`: fair price check and estimated price (your prices against the network's rate of change).
- `src/impact.ts`: money at stake, a discovery priced for one shop from its own records.
- `src/Explore.tsx`: the full-screen Explore feed with the connected chat bar.
- `src/feed.ts`: the anonymous live feed (Just shared).
- `src/ledger.ts`: the record of what left this device.
- `src/catalog.ts`: product categories (food, building materials, household, fuel and energy, farm inputs).
- `src/moves.ts`: today's moves without AI (fallback).
- `src/ask.ts`: the private summary behind "Ask your records", and simple answers without AI.
- `src/limits.ts`: one signal per item per week from a device.
- `src/ai.ts`: Firebase, App Check, Gemini Nano (device) and Gemini (cloud).
- `src/store.ts`, `firestore.rules`: the signal store.
- `src/App.tsx`, `src/styles.css`, `src/Orb.tsx`: the app.
- `test/`: the engine, the collective (including the 5-shop floor), today's moves, questions and share limits.
