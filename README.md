# LIFE-EASE – The Smart Independent Living Assistant

**Your Daily Life, Made Easier.**

LIFE-EASE helps young children and elderly people manage everyday activities more safely, comfortably and independently — with routines, reminders, a multilingual AI helper (EASE), one-tap help and consent-based family support. It **supports** parents, caregivers, emergency services and healthcare professionals; it never replaces them.

- **Frontend:** React 19 · TypeScript · Tailwind CSS · Vite · PWA (offline service worker)
- **Backend:** Firebase Authentication · Cloud Firestore (+ Security Rules) · Storage · Cloud Messaging · Cloud Functions
- **AI:** OpenAI API, called only from a Cloud Function (the key never reaches the browser), plus an on-device *Offline EASE* engine
- **Languages:** English · ಕನ್ನಡ (Kannada) · हिन्दी (Hindi) — UI, guides, AI replies and speech (extensible)

---

## Quick start (on-device demo, no keys needed)

```bash
npm install
npm run dev          # http://localhost:5173
```

Click **“Try the demo family”** to load Aarav (Kids Mode), Lakshmi Ajji (Elderly Mode) and Priya (caregiver) with sample data.
Without Firebase, everything runs and is saved on the device; the app clearly labels what needs a cloud connection (cloud AI, caregiver push alerts, cross-device family sync).

```bash
npm test             # unit tests (EASE safety, belongings search, food rules, i18n coverage…)
npm run build        # type-check + production build (service worker active in production)
npm --prefix functions test   # server-side AI safety tests
```

## Android app (APK)

The web app is wrapped with [Capacitor](https://capacitorjs.com) in `android/`.

Requirements: Node 24+ (Capacitor CLI), JDK 21, Android SDK (platform 37, build-tools 36).

```bash
npm run android:apk      # builds the web app, syncs it into android/, runs ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

Install on a phone: enable *Install unknown apps*, copy the APK and open it (or `adb install app-debug.apk`).
For Play Store release, create a signing key and run `./gradlew bundleRelease`.

Notes for the Android build:
- Everything is bundled on the device, so the app works offline without a service worker.
- Calls open the phone dialler (`tel:`) after confirmation.
- Voice input in the APK uses the phone's own speech recogniser through `@capacitor-community/speech-recognition` (asks for microphone permission on first use). It needs a speech service on the phone (e.g. Google app / Speech Services); Kannada and Hindi work if that service has those languages. Read-aloud in the APK uses the phone's text-to-speech engine through `@capacitor-community/text-to-speech`; for Kannada/Hindi the phone needs those TTS voices installed (Settings → Text-to-speech). Browsers keep using the Web Speech API for both.
- Firebase/OpenAI features need the same `.env` setup as the web build (rebuild the APK after adding it).

## Connect Firebase + OpenAI (full cloud mode)

1. Create a Firebase project; enable **Authentication** (Email/Password and Google), **Firestore**, **Storage**, **Cloud Messaging**. Functions need the Blaze plan.
2. `cp .env.example .env` and fill in the web app config. Under *Cloud Messaging → Web configuration* generate a key pair and set `VITE_FIREBASE_VAPID_KEY`.
3. `cp .firebaserc.example .firebaserc` and set your project id.
4. Store the OpenAI key as a **server secret** (never in `.env`):
   ```bash
   npm --prefix functions install
   firebase functions:secrets:set OPENAI_API_KEY
   # optional: choose the model (default gpt-4o-mini)
   echo "OPENAI_MODEL=gpt-4o-mini" > functions/.env
   ```
5. Deploy: `npm run build && firebase deploy` (hosting, rules, indexes, functions).
6. In the app open **Settings → Cloud & sync**, sign in, and allow notifications. The checklist there shows which integrations are live.

Local emulators: `firebase emulators:start` and set `VITE_USE_FIREBASE_EMULATORS=true`.

## Main sections

| Section | Highlights |
|---|---|
| **Kids Mode – My Little Helper** | Morning / school / bedtime routines with visual steps & voice, stars & badges, water tracker, homework planner & study timetable, mini-games, mood button, healthy food idea, trusted adults, Safe-at-Home |
| **Elderly Mode – My Comfort Assistant** | Large high-contrast-ready UI, big clock, voice navigation, medicines (entered/verified by user, caregiver or doctor), meals, upcoming items, one-tap family calling, memory assistant, daily activities |
| **Family & Caregiver Mode** | Family profiles, consent-based permissions per person, daily summaries, reminder creation (with `manage_reminders` grant), assistance requests, invite-code connection across devices |
| **EASE AI Assistant** | Text + voice chat in 3 languages; answers from the user’s own routine, belongings, meals and reminders; strict safety rules |
| **Safety Centre** | SOS Circle, Safe-at-Home check-ins, safety guidance, trusted contacts, Offline Lifeline status |

## The 11 signature features

1. **Mood & Feelings Button** – 8 feelings, text/voice explanation, supportive non-diagnostic replies, calming ideas, breathing exercise, trusted-adult prompt, optional family sharing.
2. **Safe-at-Home Mode** – home-alone session with a check-in timer; missed check-ins can alert approved caregivers (scheduled Cloud Function). Explicitly *not* danger detection.
3. **Where Did I Keep It?** – searchable belongings memory with text & voice notes, edit/delete, multilingual synonyms; EASE answers only from saved entries.
4. **LIFE-EASE SOS Circle** – three choices (emergency/medical, unsafe, talk), confirmation before every call, emergency card, honest caregiver-alert status (reports the real FCM delivery count or says it’s unavailable).
5. **Talk in Your Own Language** – English, Kannada, Hindi for UI, guides, EASE and speech (`en-IN`, `kn-IN`, `hi-IN`); add a language by adding a dictionary in `src/i18n`.
6. **Show Me How** – 7 illustrated step-by-step guides with numbered steps, progress, next/previous, keyboard arrows and voice.
7. **Independence Journey** – daily/weekly progress, streak (no penalties), badges, encouraging messages, never compares people.
8. **Smart Home Companion** – device cards, status, brightness/speed, voice commands — **clearly labelled simulated**; real devices need a Google Home / Matter integration.
9. **Offline Lifeline** – service worker + on-device storage keep contacts, routines, guides, notes and Offline EASE working offline; Firestore persistence syncs when back online.
10. **Family Care Circle** – consent records (`family_links`), guardian consent for children, revocable sharing, remote invite → approve flow.
11. **Smart Indian Food Planner** – breakfast/lunch/snack/dinner week plan with 23 regional dishes, veg/egg preferences, allergens, dislikes, water goal, balance tips — general guidance, not medical diets.

## Medicine photo card

Medicine reminders can hold up to 2 photos (strip/box and tablet), taken with the camera or chosen from the gallery. Photos are shrunk on the device (~5–50 KB each), saved with the reminder (so they work offline and sync to caregivers who have the *reminders* permission), and shown in the reminder list, the elderly "Medicines today" card and the reminder pop-up. They are for recognition only: LIFE-EASE never tries to identify a medicine from a photo, and photos are not sent to the AI.

## Profile, special title & app settings

- **Profile** (👤 button next to SOS, and on the home page): age range, interests, hobbies and "About me" (typed or spoken). These details stay on the device: they are not synced to family and not sent to the AI.
- **Special title**: built on the device from mode, age range and top interests (e.g. *Space Buddy*, *Garden Guru*, *Kitchen Captain*) in English, Kannada and Hindi. Only positive words are used; *Try another*, *Write my own* and *Hide my title* are available.
- **Settings → Brightness**: in the Android app it sets the real screen brightness while LIFE-EASE is open (`@capacitor-community/screen-brightness`), and *Use phone brightness* restores the phone's setting. Browsers cannot change screen brightness, so on the web the app only dims its own page.
- **Settings → Permissions**: app-level switches for microphone, camera photos, reminders/notifications and cloud AI (the app stops using a feature when it is off), the phone's permission status, an *Allow* button, and *Open phone settings* in the APK (`capacitor-native-settings`) to remove a permission completely.

## Safety & privacy design

- No secret monitoring: every share is an explicit, revocable `family_links` grant; Firestore rules only let members read documents whose `sharedWith` was derived from those grants.
- Children: guardian-confirmed sharing; children’s mood notes never leave the device; EASE refuses secrecy and points to trusted adults / Childline 1098.
- EASE never diagnoses or prescribes; medicine questions about taking/skipping/changing doses are refused; output is filtered for false “I contacted someone” claims; emergencies are intercepted **before** the model (client and server).
- Minimal AI context (no phone numbers or addresses); conversations aren’t stored in the cloud.
- Calls use `tel:` after confirmation and the app states it cannot verify the call connected.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) and [`docs/DESIGN_PROCESS.md`](docs/DESIGN_PROCESS.md).

## Reminder sounds & wake-up alarm

- Every reminder has a sound (Soft chime, Happy marimba, Sunrise music box, Bright bells) with a play button to listen first. The sounds were made for LIFE-EASE (`public/sounds`, `android/app/src/main/res/raw`).
- **Wake-up alarm** page (`/alarms`, also on the home page): time, days (Every day / Mon–Fri), label, sound and snooze (5/10/15 min). The alarm screen loops the sound until Stop or Snooze; the sunrise tune starts softly and gets louder.
- **Android app:** reminders and alarms are scheduled with Android's AlarmManager (`@capacitor/local-notifications`), so they ring at the set time even when LIFE-EASE is closed, the screen is locked or the phone was restarted. Wake-up alarms use the alarm volume and keep ringing until answered (small patch in `patches/`). Notifications offer Snooze and Done.
- Needs: notification permission and “Alarms & reminders” (exact alarm) permission – the Reminders and Alarm pages show buttons for both.
- Honest limits: nothing can ring while a phone is fully switched off; some phones' battery savers can delay apps (set battery to “Unrestricted”). In a browser, reminders ring only while the app is open. Demo-family reminders are never scheduled on the phone.
