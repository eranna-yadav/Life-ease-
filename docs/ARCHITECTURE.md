# LIFE-EASE – System Architecture

```
User ──► LIFE-EASE Interface ──► Firebase Backend ──► OpenAI API / Notification Services ──► User Response
 (voice/text/touch)  (React PWA)        (Auth · Firestore ·        (easeChat → OpenAI;          (text, speech,
                                          Storage · Functions)       notifyCaregivers → FCM)      notifications)
```

## Frontend (`src/`)
| Path | Purpose |
|---|---|
| `store/` | Offline-first state (localStorage) with typed collections, soft-delete tombstones and change events for sync |
| `lib/sync.ts` | Two-way Firestore sync: own docs (`ownerUid == me`) + docs shared with me (`sharedWith array-contains me`) |
| `lib/ai.ts`, `lib/offlineEase.ts`, `lib/easeContext.ts` | EASE client: safety-first local intents, minimal context builder, cloud call with fallback |
| `lib/voice.ts` | Web Speech API speech-to-text and text-to-speech |
| `lib/messaging.ts`, `lib/notify.ts` | FCM registration, caregiver alerts, local notifications |
| `components/ReminderEngine.tsx` | Fires due reminders, appointment alerts and Safe-at-Home check-ins |
| `components/SOS.tsx` | Global SOS Circle |
| `i18n/` | `en`, `kn`, `hi` dictionaries (tests enforce full key coverage) |
| `public/sw.js` | Service worker: app-shell caching (Offline Lifeline) and push display |

## Backend (`functions/`, rules)
| Function | Trigger | Notes |
|---|---|---|
| `easeChat` | callable (auth) | Keyword safety screen → OpenAI moderation → chat completion with strict system prompt → output filter. Key from `OPENAI_API_KEY` secret. |
| `notifyCaregivers` | callable (auth) | Looks up *approved* `family_links` with `sos` permission and linked trusted contacts → FCM multicast → returns real `delivered` count; prunes dead tokens |
| `requestFamilyJoin` | callable (auth) | Server-side invite-code lookup; adds caller as **pending** only |
| `checkMissedCheckins` | every 5 min | Alerts approved caregivers for overdue Safe-at-Home check-ins; records the outcome |

## Firestore data model
All personal documents: `ownerUid`, `profileId`, `sharedWith[]`, `createdAt`, `updatedAt`, `deleted?`.

| Collection | Shared via permission | Key fields |
|---|---|---|
| `users/{uid}` | never | `profiles[]` (name, mode, avatar, language), `fcmTokens[]` |
| `user_settings/{uid}` | never | accessibility, language, emergency number |
| `family_groups` | members | `ownerUid`, `inviteCode`, `members{uid:{name,status}}`, `memberUids[]`, `pendingUids[]` |
| `family_links` | the member | id `ownerUid_profileId_memberUid`, `permissions[]`, `status` |
| `routines`, `tasks`, `activity_logs` | `progress` | tasks[], due, type, date |
| `reminders` | `reminders` (+ `manage_reminders` to write) | kind, time, days[], dose (as entered), verifiedBy |
| `appointments` | `appointments` | date, time, location |
| `mood_entries` | `mood` **and** entry `shareWithFamily` | mood (child notes stripped) |
| `notes` | `notes` **and** note `shareWithFamily` | title, body, voiceNoteId |
| `food_preferences` | `food` | vegetarian, allergies[], plan |
| `assistance_requests` | `sos` | type, status (honest outcome) |
| `saved_memories`, `trusted_contacts`, `smart_devices`, `safe_home_sessions` | **never** (rules enforce empty `sharedWith`) | |

Storage: `users/{uid}/voice/{id}` – owner-only, audio ≤ 10 MB.
