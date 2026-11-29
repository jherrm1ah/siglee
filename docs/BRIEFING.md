# Siglee: full briefing (paste this into another AI assistant)

You are helping me finish Siglee, my entry to the #BuildHybridAI 2026 hackathon on Devpost (Firebase AI Logic hybrid inference: Gemini Nano on the device + Gemini in the cloud). I am not very technical: explain things simply, step by step, with no emojis.

Deadline: Monday 30 November 2026, 11:00 PM Nigeria time (5:00 PM EST). I want to submit by 12 noon.

## Links
- Live app: https://siglee-seven.vercel.app (Vercel, auto-deploys from GitHub main)
- Code: https://github.com/jherrm1ah/siglee (public, Apache 2.0 licence)
- Everything to paste into Devpost, the YouTube description and the video script: docs/SUBMIT.md in the repo
- My other entry, already submitted: ROOK (https://rook-hybrid.vercel.app, github.com/jherrm1ah/rook-hybrid-), an AI assistant in Chrome that thinks on the device first and does tasks with you.
- Team name: Orynthra Labs. I submit as an individual from Nigeria.

## What Siglee is
Market intelligence for everyday businesses: a food seller in Lagos, a phone shop in Ibadan, a supermarket in Kaduna. The promise: "Know what's happening. Know what to do next."

The problem: small businesses learn about price changes last, alone, after the money is gone. Existing tools are dashboards full of jargon for people in offices.

How it works:
- A shop's records (sales, purchases, debts) stay on its own device. A deterministic engine finds what matters: costs going up, shrinking margins, unpaid debts, things that sell out on certain days, double charges, slow weekdays.
- When something changes, the device can share a tiny anonymous note: item, a rounded change band (for example +20 to 25%), the period, and the city. Never names, amounts or customers. No ID is attached.
- Notes from many shops reveal patterns ("tomato rising in 3 cities on 2 continents at once").
- Siglee explains everything in plain, respectful everyday English: what's happening, why it matters to you (in naira, from your own records), and what you could do. Never a guarantee of profit.

Privacy and fairness rules (do not break these):
- Never name other businesses. "Shops like yours" is always anonymous and aggregated.
- A city only appears once at least 5 shops have shared (MIN_CROWD = 5).
- One note per item per week per device (spam limit, no ID needed). Firebase App Check blocks fake clients; Firestore rules accept only the note fields and allow no edits or deletes.
- Only claim what the data supports (records + shared notes). Siglee does not know what customers search for or say.
- "What left this device" lists every message ever sent, with exact contents and byte size.
- The starting network (about 637 simulated shops in 11 cities) and the sample shops are simulated and clearly labelled.

## The app (current design)
Warm white background, white cards, charcoal text, one green accent, Geist font, mobile-first. Bottom tabs on phones, slim sidebar on desktop.

First visit: splash ("Know what's happening. Know what to do next."; Google and email sign-in shown as "Coming soon"; "Continue without an account"), then a 3-step welcome in plain words, then it opens the sample shop Ada's Kitchen (food stall, Lagos) with a "You're exploring Ada's Kitchen" bar to switch to Wanjiru's Kiosk (Nairobi), Warung Rizky (Jakarta) or "My own shop" (CSV or receipt photo).

Five sections:
1. Home: "Good afternoon, Ada", one business update (Tomato is getting more expensive; why this matters: about ₦15,402 more next month; what you can do: buy one week ahead, save about ₦3,851), a "worth checking" card, three shortcut cards, and an Ask bar.
2. What's happening?: every change in plain words with a product photo, a label (Prices are rising, People are buying more) and "What you can do". Also "Swipe through them" (full-screen Instagram-like feed with an AI chat bar; tapping a card draws a line to the chat) and "Prices near [city]" (price list with categories: food, building materials, household, fuel and energy, farm inputs, phones and accessories).
3. Shops like yours: anonymous comparison. "You may be paying too much for flour: your supplier raised it 19%, other shops around Lagos saw 0 to 5%" (fair price check). "Your tomato price is normal". What other shops run out of.
4. Ideas (ways to earn more): collect ₦86,000 from Mr. Bello (with "Write the reminder for me", copy or send on WhatsApp), raise stew pack price to ₦1,800, make more bread on Fridays, buy tomato early, pay less for flour, maybe stock what others sell out of. Each with simple steps, "worth trying/doing/exploring", and Mark as done.
5. Ask Siglee: chat with ready questions (What is happening in my business? What products are people buying more? Is there anything I should be worried about? What are other businesses doing? What product should I consider selling? How can I attract more customers?).

Tap any product (photo or name) anywhere: a panel opens with "What Siglee knows" about it and a chat at the bottom, with a green Market research button and questions like "Should I buy more tomato now?".

## How the AI is used (hybrid)
- On the device, Gemini Nano via Firebase AI Logic with InferenceMode.ONLY_ON_DEVICE: anything touching private records (questions about your shop, payment reminders, reading receipt photos, today's advice). Without Gemini Nano, on-device rules answer instead ("Worked out on your device").
- In the cloud, Gemini with InferenceMode.PREFER_IN_CLOUD: general questions and explaining patterns across many shops, from anonymous statistics only.
- Market research: Gemini with Google Search grounding, sending only the product name and city, showing sources.
- The app reads inferenceSource to label where each answer ran. Cloud model default: gemini-3.5-flash-lite.
- Firebase project: rook-hybrid (shared with ROOK). App Check with reCAPTCHA Enterprise (site key starting 6Lee7z, on my "J" Google account). Cloud Firestore collection "signals" with real-time listeners.

## Code map (React 19 + TypeScript + Vite)
- src/App.tsx: app shell, navigation, older screens (records, prices list, discovery dialog, share dialog, ledger)
- src/Plain.tsx: the five main screens and the product panel
- src/plain.ts: turns findings and discoveries into plain words (with tests)
- src/Explore.tsx: the swipe feed
- src/ai.ts: Firebase, App Check, Gemini Nano, Gemini, market research
- src/analyze.ts (findings), collective.ts (network patterns, sample data, MIN_CROWD), price.ts (fair price check), impact.ts (money at stake), feed.ts, ledger.ts, limits.ts, catalog.ts (categories), products.ts (photos in public/products), store.ts (Firestore), records.ts (CSV)
- test/: 16 tests (npm test). Build: npm run build.

## What is done
- App built, tested, live on Vercel, README and docs/SUBMIT.md ready.

## What I still have to do (in order)
1. reCAPTCHA: console.cloud.google.com/security/recaptcha (J account) → key 6Lee7z → add domain siglee-seven.vercel.app → Save, wait 5 minutes.
2. Firestore: console.firebase.google.com → rook-hybrid → Firestore Database → Create (Production mode) → Rules tab → paste firestore.rules from the repo → Publish.
3. Test in Google Chrome with VPN off: Ask tab → "How can I attract more customers?" should say "Gemini in the cloud". Tap a product → Market research should show sources.
4. Record the video (script in docs/SUBMIT.md, under 3 minutes, English), upload to YouTube as Public.
5. Create the Devpost entry and paste each box from docs/SUBMIT.md. Start date 11-27-26, "New", Web (Chrome), licence URL github.com/jherrm1ah/siglee/blob/main/LICENSE. Tick the three eligibility boxes. Submit.

## Known polish ideas (optional)
- Shorter Home on phones; reword "Your tomato price is normal" to "You're paying the same as other shops"; shorter card text; plain sidebar labels instead of "Gemini Nano / Signals only"; restyle older screens (records, prices list, discovery pop-up) to the warm white and green look.
- Add a phone and accessories sample shop in Ibadan.

## Rules from the hackathon to respect
- Must genuinely use Firebase AI Logic with Gemini Nano (Web/Chrome) plus the cloud.
- Public repo with an open-source licence, a working demo free for judges, a public YouTube video under 3 minutes in English.
- No copyrighted brands or other people's material in images; no exposed secrets (public Firebase web config and reCAPTCHA site key are fine).
- Disclose pre-existing work and AI coding assistance (already done in the README and Devpost text).
