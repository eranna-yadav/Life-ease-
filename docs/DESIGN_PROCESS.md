# Design process

## 1. Understand the problem
- **Children** forget multi-step routines, need visual cues, may hide worries, and are sometimes home alone.
- **Elderly people** juggle medicines and appointments, misplace belongings, find technology confusing, may feel lonely, and need help quickly.
- **Families** want to support without intruding or monitoring in secret.

## 2. Research & brainstorm (design thinking)
- **Empathise:** personas — Aarav (8, Bengaluru, Kannada/English), Lakshmi Ajji (74, prefers Kannada, reading glasses, BP medicine), Priya (working parent and caregiver).
- **Define:** “One simple, multilingual place for routines, memory, feelings and help — without surveillance.”
- **Ideate / Brainstorm:** voice-first elderly UI, visual guides, belongings memory, consented sharing, check-in timer instead of “danger detection”.
- **Evaluate:** each idea scored on safety, honesty (no fake capabilities), accessibility, offline value and build effort → 11 signature features.

## 3. Design & build
- Mode-specific personalities: playful (kids), calm & large (elderly), organised (family).
- Offline-first architecture; Firebase for identity, sync, alerts; OpenAI behind a Cloud Function with layered safety.

## 4. Test & improve
| Test | Finding | Change |
|---|---|---|
| Kannada query “ನನ್ನ ಕನ್ನಡಕ ಎಲ್ಲಿ ಇಟ್ಟೆ?” | “ಕನ್ನಡಕ” (glasses) contains “ಕನ್ನಡ” and triggered a language switch | Switch only on explicit phrases; auto-reply in the script the user typed (unit test added) |
| Large-text / elderly mode | Toggle switches stretched by min-height rules | Exempted `role=switch` controls |
| Runtime smoke test of every page | Re-render loop from derived selectors; effect cleanup error | Memoised store selectors; fixed effect returns |
| Safety review | Missed check-in alerts depended on the phone being awake | Moved to a scheduled Cloud Function |
| Privacy review | Invite codes were enumerable via rules | Join moved server-side; rules tightened |

Automated checks: `npm test` (16 tests), `npm --prefix functions test` (6 safety tests), Playwright smoke run over all 20 routes with zero console errors.
