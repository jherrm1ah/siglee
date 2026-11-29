# Siglee: everything to submit (copy box by box)

Deadline: Monday 30 November 2026, 11:00 PM Nigeria time (5:00 PM EST). Aim to press Submit by 12 noon.

Live app: https://siglee-seven.vercel.app
Code: https://github.com/jherrm1ah/siglee
Licence: https://github.com/jherrm1ah/siglee/blob/main/LICENSE

---

## 0. Before you submit (switch-ons, about 10 minutes)

1. reCAPTCHA: console.cloud.google.com/security/recaptcha (J account) → key starting 6Lee7z → Domains → add
   `siglee-seven.vercel.app` → Save. Wait 5 minutes.
2. Firestore: console.firebase.google.com → project rook-hybrid → Build → Firestore Database → Create database →
   Production mode → any location → Create. Then Rules tab → paste the rules from
   github.com/jherrm1ah/siglee/blob/main/firestore.rules → Publish.
3. Test in Google Chrome (VPN off): open the live app → Continue without an account → Get started →
   Ask (bottom tab) → tap "How can I attract more customers?". If the answer says "Gemini in the cloud", the cloud works.

---

## 1. Devpost: General info

Project name:
```
Siglee
```

Elevator pitch (under 200 characters):
```
Market intelligence for everyday businesses. Know what's happening. Know what to do next. Your records stay on your phone; shops help each other without sharing secrets.
```

---

## 2. Devpost: About the project

```
## Inspiration

A woman selling food in Lagos finds out tomato prices went up when she pays for it. A phone shop in Ibadan learns other shops cut prices when customers stop coming. Small businesses learn about market changes last, alone, and after the money is gone.

The tools that could help are built for people in offices: dashboards, charts and words like "market volatility". We wanted the opposite: something that feels like having a person who understands your business and keeps you informed, in simple English.

## What it does

Siglee tells a business owner what's happening around their business, why it matters to them, and what they could do next.

Home: a Business Pulse (profit, costs, money owed, in plain words), quick actions (What should I do today?, Ask Siglee, Scan a receipt, Check a price, Market research), and your daily business update. "Tomato is getting more expensive across Lagos. You buy about 16 baskets a month; that's about ₦15,400 more next month. Buy one week ahead and save about ₦3,850."

What's happening?: every change in plain words, with a photo, a simple label (Prices are rising, People are buying more) and what you can do. You can also swipe through them full screen and ask about any of them.

Shops like yours: how you compare with similar shops around you, with no names ever. "You may be paying too much for flour: your supplier raised it 19%, other shops around Lagos only saw 0 to 5%." "You're paying the same as other shops for tomato."

Ideas: practical ways to earn more or lose less: collect money owed to you (Siglee writes the polite reminder, ready for WhatsApp), raise a price that no longer covers your costs, make more of what sells out, buy early before prices rise. Never a guarantee: "worth trying", "worth exploring".

Tap any product: a panel opens with what Siglee knows about it and a chat at the bottom. Ask "Should I buy more now?" (answered on your device from your own records) or tap Market research: Gemini in the cloud searches the web (Google Search grounding) for prices, demand and what to do, with sources. Only the product and city are sent, never your records.

Ask Siglee: questions like "Is there anything I should be worried about?" or "What products are people buying more?". Questions about your own shop are answered on your device; general questions go to Gemini in the cloud with anonymous numbers only. With no internet, Gemini Nano answers on the device instead, so Siglee keeps working in a market with bad network.

Home also counts, live, what ran on the device, what was sent out and how many records were shared (always 0). Every update shows the network behind it: "122 notes from shops in 11 cities, 50 saw higher prices. No shop's records were shared." After scanning a receipt, Siglee compares each line with what you paid last time ("₦1,700 more than last time: review your selling price").

How it stays private: your records (sales, costs, customers) never leave your device. When something changes, your device can share a tiny note: the item, a rounded change like +20 to 25%, and your city. Never your name, prices or customers. A city only appears once at least 5 shops have shared, so nobody can be singled out. "What left this device" shows every byte that was ever sent.

## How we built it

Firebase AI Logic hybrid inference, with Gemini Nano on the device and Gemini in the cloud:
- ONLY_ON_DEVICE (Gemini Nano) for everything that touches private records: answering questions about your shop, writing reminders, reading receipt photos, and turning findings into today's advice.
- PREFER_IN_CLOUD (Gemini) only for general questions and for explaining patterns across many shops, from anonymous statistics.
- Gemini with Google Search grounding for market research on any product, sending only the product and city, with sources shown.
- A deterministic engine on the device finds the numbers (costs, margins, debts, sell-outs, double charges) so the money figures are always right; the AI explains them.
- Cloud Firestore stores only the anonymous notes, with security rules that accept those fields and nothing else; real-time listeners show new notes as they arrive.
- Firebase App Check with reCAPTCHA Enterprise protects every call.
- React, TypeScript and Vite on Vercel; 16 automated tests; GitHub Actions.

## Challenges we ran into

- Making shops useful to each other without exposing anyone. We share rounded bands instead of prices, never attach an ID, require 5 shops per city before anything shows, and limit each device to one note per item per week.
- Saying what the data can actually support. Siglee only claims what records and shared notes show, and never promises profit.
- Writing for business owners, not analysts: every screen was rewritten in everyday English.

## Accomplishments that we're proud of

- A fair price check that tells a trader if their supplier is overcharging, without anyone sharing a price.
- Money at stake, in naira, worked out on the device from the shop's own records.
- An app a trader can understand in seconds, with the intelligence hidden underneath.

## What we learned

The intelligence can be sophisticated; the interface shouldn't be. And hybrid AI is what makes this possible: private things stay on the device, shared knowledge comes from the network.

## What's next for Siglee

- More business types (phone shops, clothing, supermarkets, pharmacies) and more cities.
- Google and email accounts, so a shop can use Siglee on more than one device.
- Pidgin, Yoruba, Hausa and Igbo as on-device models support them.
- Working with market associations so real shops join the network.

## Disclosure

Built for this hackathon. The starting network and the three sample shops are simulated and clearly labelled; every note shared from the app is real. Product photos were made by our team with AI image tools. Written with the help of AI coding assistants, as the rules allow. Open-source libraries: React, Vite, TypeScript and the Firebase JS SDK. Licensed under Apache 2.0.
```

Built with (one at a time):
```
firebase
firebase-ai-logic
gemini-nano
gemini
chrome-built-in-ai
cloud-firestore
firebase-app-check
recaptcha-enterprise
react
typescript
vite
vercel
```

Try it out links:
```
https://siglee-seven.vercel.app
```
```
https://github.com/jherrm1ah/siglee
```

Thumbnail (Devpost's main project image): docs/cover.png (github.com/jherrm1ah/siglee/blob/main/docs/cover.png, tap Download).

Image gallery: upload docs/how-it-works.png FIRST (github.com/jherrm1ah/siglee/blob/main/docs/how-it-works.png, tap Download), then the 8 images in docs/gallery, in order (github.com/jherrm1ah/siglee/tree/main/docs/gallery: open each, tap Download).

Demo video URL: your YouTube link (Public, under 3 minutes).

---

## 3. Devpost: Additional info

- Submitter type: Individual. Country: Nigeria. Organization: Orynthra Labs.
- Start date (MM-DD-YY): `11-27-26`
- Is your project new: New. This project did not exist before Nov 11, 2026.
- Platforms: Web (Chrome).

Explain how your project meets the main technology requirement:
```
Siglee is a Web (Chrome) app that uses Gemini Nano through Firebase AI Logic together with Gemini in the cloud, from one SDK (firebase/ai). Everything that touches a shop's private records runs on the device with InferenceMode.ONLY_ON_DEVICE (Gemini Nano): answering questions about the shop, writing payment reminders, reading receipt photos, and turning findings into advice. Only general questions and patterns across many shops go to the cloud with InferenceMode.PREFER_IN_CLOUD, using anonymous statistics only. The app reads inferenceSource to label where every answer ran, Firebase App Check with reCAPTCHA Enterprise protects every call, and Cloud Firestore stores only anonymous, rounded notes. The integration is in src/ai.ts.
```

Working demo URL:
```
https://siglee-seven.vercel.app
```

Testing instructions:
```
No account, sign-up or payment. Open https://siglee-seven.vercel.app in desktop Google Chrome (VPN off). Tap "Continue without an account", then "Get started": Siglee opens a sample shop (Ada's Kitchen, a food stall in Lagos, with made-up records).

1. Home: read the business update, why it matters, and what to do.
2. What's happening?: changes around the business in plain words. Tap "Swipe through them" for the full-screen view.
3. Shops like yours: the flour supplier is charging more than other shops pay; tomato is normal.
4. Ideas: tap "Write the reminder for me" on the Mr. Bello idea.
5. Tap any product photo (for example the tomatoes): ask "Should I buy more tomato now?", then tap Market research for a web search with sources.
6. Ask: tap "Is there anything I should be worried about?" (answered on the device) and "How can I attract more customers?" (Gemini in the cloud).
7. Turn off Wi-Fi and ask again: Siglee keeps answering on the device (with Gemini Nano when available) and says the cloud couldn't be reached.
8. Sidebar: "What left this device" shows every byte sent.

For Gemini Nano on the device, use Chrome with the on-device model available (chrome://on-device-internals). Without it, Siglee still works: on-device rules answer instead, and the cloud explains general questions.
```

Licence URL:
```
https://github.com/jherrm1ah/siglee/blob/main/LICENSE
```

Tick the three boxes (18+, Nigeria eligible, not a Google or Devpost employee).

---

## 4. YouTube description

```
Siglee: know what's happening. Know what to do next.

Market intelligence for everyday businesses, in plain English. Siglee tells a shop owner what's changing around their business, why it matters to them, and what they could do. Their records stay on their phone (Gemini Nano); shops help each other through tiny anonymous notes, explained by Gemini in the cloud.

Built for #BuildHybridAI 2026 with Firebase AI Logic, Gemini Nano, Gemini, Cloud Firestore and Firebase App Check.

Try it: https://siglee-seven.vercel.app
Code: https://github.com/jherrm1ah/siglee
```

---

## 5. Before you press record (5 minutes, avoids a bad take)

1. Desktop Google Chrome, VPN OFF, no other tabs or bookmarks bar showing personal things.
2. chrome://on-device-internals: Gemini Nano should show as ready. If not, record anyway: answers will say "Worked out on this device".
3. Open siglee-seven.vercel.app in a fresh Incognito window (Ctrl + Shift + N) so you start from the splash screen.
4. Do one practice run of every step in the script without recording. If the cloud answer fails, send a screenshot before recording.
5. Zoom Chrome to 110% (Ctrl and +) so text is readable in the video. Close notifications (WhatsApp, Windows).
6. Record. Watch it once before uploading. Keep it under 3 minutes.

---

## 6. Video script (record your screen in Chrome, 2 min 30 s)

Open the live app on your PC in Google Chrome. Record the screen with OBS or Win + Alt + R. Speak slowly.

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Splash, tap Continue without an account | "A food seller in Lagos finds out tomato went up when she pays for it. Small businesses learn about changes last, alone, after the money is gone. This is Siglee: know what's happening, know what to do next." |
| 0:15 | Welcome, tap Next twice, Get started | "Your records stay on your phone. Shops help each other with tiny anonymous notes. Never names, never prices." |
| 0:25 | Home | "Every day, Siglee gives you one update in plain English. Tomato is getting more expensive across Lagos. For Ada, that's about fifteen thousand naira more next month. Buy one week ahead and save almost four thousand. Worked out on her device, from her own records." |
| 0:50 | Tap What's happening? then Swipe through them, swipe twice, close | "Here's everything changing around her business: prices rising, what people are buying more. Simple words, and what she can do." |
| 1:15 | Tap Shops like yours | "She can see how she compares with shops like hers. No names, ever. Her flour supplier raised prices nineteen percent, while other shops saw almost nothing. Worth checking." |
| 1:35 | Tap Ideas, then Write the reminder for me | "Ideas to earn more: collect money she's owed, with a polite reminder ready for WhatsApp, written on her device." |
| 1:45 | Tap the tomato photo, then Market research | "Tap any product and ask about it. Market research searches the web for prices and demand, with sources. Only the product and city are sent." |
| 1:55 | Tap Ask, then How can I attract more customers? (label: Gemini in the cloud) | "She can just ask. General questions go to Gemini in the cloud, with anonymous numbers only." |
| 2:05 | Turn Wi-Fi off (the black "You're offline" bar appears). Tap Is there anything I should be worried about? (label: on this device by Gemini Nano) | "Now watch: no internet. Siglee still answers about her shop, with Gemini Nano, right on her device. In a market with bad network, that matters." |
| 2:20 | Turn Wi-Fi back on. Open What left this device | "And every byte that ever left her device is right here. Siglee: know what's happening, know what to do next. Built with Firebase AI Logic, Gemini Nano and Gemini." |

Upload to YouTube as Public, not made for kids, then paste the link into Devpost.
