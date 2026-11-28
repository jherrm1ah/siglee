# Devpost write-up: Siglee

Copy each section into the matching box on Devpost.

## Project name
Siglee

## Tagline
Share signals, never secrets. Every shop discovers privately on its own device; together they see what none could alone.

## Inspiration
Small businesses learn about market changes last, alone, and after the money is gone. When tomato, flour or cooking oil
prices start rising, big companies see it early. A food stall in Lagos, a kiosk in Nairobi or a warung in Jakarta finds
out weeks later, when the margin is already gone. Their own records hold answers they have no time to read, and they
can't compare notes with other shops without exposing their books: prices, customers, income.

On-device AI changes that. If every shop's device can study its own records privately, shops only need to share tiny,
anonymous signals for the whole network to see what no single shop can. Local AI becomes more than a privacy feature: it
is what makes collective intelligence possible.

## What it does
- **Discover privately.** The owner adds sales and purchase records (a CSV, or a photo of a receipt or notebook read by
  Gemini Nano). On the device, Siglee finds what they didn't know to ask: a supplier cost rising 23%, a margin that fell
  from 31% to 18%, a customer who hasn't paid in 41 days, bread that sells out every Friday by 2pm, a double charge.
- **Share a signal, not the books.** For findings that could help others, the owner sees side by side what stays on the
  device and the tiny signal that would be shared: item, a rounded 5-point band, period, city. No names, amounts or
  customers. Nothing leaves without a tap.
- **Learn together.** Signals from many shops reveal patterns: "Tomato prices rising in 3 cities on 2 continents at
  once": a wider supply squeeze, not one bad supplier. Gemini in the cloud explains what it likely means, from signal
  statistics only, and the app shows exactly what Gemini was given.
- **Act today.** Gemini Nano combines the shop's private findings with the collective's discoveries into concrete moves:
  buy ahead before Thursday, raise the stew pack price to restore the margin, keep your supplier because everyone is paying
  more, send Mr. Bello a polite reminder (drafted on the device).
- **Money at stake.** A collective discovery becomes money for one shop: "about ₦15,402 more next month at your usage;
  buying one week ahead saves ₦3,851", worked out on the device from the shop's own records. The network gives the
  rate; the records give the size. Neither side alone could say it.
- **Fair price check.** Is my supplier overcharging me? Siglee compares the shop's own price rise with the network's rise
  for the same product nearby: "Bola Flour raised flour 19%; Lagos shops see +0–5%: about ₦8,519 a bag above the
  market. Worth negotiating." Plus an estimated price in 2 weeks. Nobody shares a price: only rounded rates of change.
- **Live, and anonymous.** "Just shared" shows signals arriving from other shops in real time (Firestore listeners):
  "A building materials seller in Accra: cement cost +15–20%". No names, no amounts, and cities only appear once 5 shops
  share there.
- **What left this device.** A privacy record of every message Siglee ever sent, with its exact contents and size. A
  signal is about 115 bytes. Every Gemini Nano task is listed too, marked "nothing left this device".
- **Ask your records.** The owner can ask "Who still owes me money?" or "What sells best?". Gemini Nano answers on the
  device from a summary of the shop's own records; the question never leaves the device either.
- **Fair and private by rule.** A city only appears once at least 5 shops have shared about an item, so no one can be
  singled out. Each device can share one signal per item per week, with no ID attached, so a shop's signals can't be
  linked together.
- **Works offline.** Records, findings, questions and today's moves never need the internet.

## How we built it
- **Firebase AI Logic hybrid inference**:
  - `ONLY_ON_DEVICE` (Gemini Nano in Chrome) for everything that touches private records: reading receipt photos,
    writing today's moves, drafting reminders, with JSON `responseConstraint` for structured output.
  - `PREFER_IN_CLOUD` (Gemini) for explaining collective discoveries, given only anonymous statistics.
- **A deterministic engine on the device** (`analyze.ts`) does the arithmetic, so numbers are always right; Gemini Nano
  words and combines them.
- **Cloud Firestore** stores signals only. Security rules accept exactly the seven signal fields, in the expected shape,
  and nothing can be edited or deleted.
- **Firebase App Check** with reCAPTCHA protects AI Logic and Firestore.
- React, TypeScript and Vite; tests with Node's test runner; GitHub Actions.

## Challenges we ran into
- Keeping private data private by design: anything touching records runs only on the device, and the cloud never gets
  a single record, only rounded, anonymous signals.
- Making shared signals useful but not identifying: 5-point bands, city level, no amounts.
- Making the app work for everyone: without Gemini Nano (other browsers), findings and moves still run on the device.
- Being honest about a brand-new network: the collective starts from clearly labelled sample data so judges can see it
  work, and every real signal is added live on top.

## Accomplishments that we're proud of
- The share screen: you see exactly what stays and what leaves, before anything is sent.
- Discoveries that are genuinely collective: no single shop's data could produce them.
- Moves that combine "your records" and "the collective" into decisions, not dashboards.

## What we learned
Hybrid AI isn't only about speed or cost. Putting the private part on the device is what lets people share safely, and
sharing safely is what lets small businesses see what only big companies could see before.

## What's next for Siglee
- Real shops and markets: starting with traders' associations, and more goods and cities.
- Offline-first sharing: signals queued on a phone in a market, sent when a connection returns.
- An optional encrypted sync between an owner's phone and laptop.

## Built with
firebase, firebase-ai-logic, gemini-nano, gemini, chrome-built-in-ai, firebase-app-check, cloud-firestore, recaptcha, react, typescript, vite

## Links
- Try it: PASTE THE SIGLEE VERCEL LINK HERE (no account, no payment)
- Code: https://github.com/jherrm1ah/siglee

## Note for judges
Best in desktop Chrome with Gemini Nano. Tap "Ada's Kitchen" to try it in seconds. Sample shops and the starting
collective are simulated and labelled; signals shared from the app are real.
