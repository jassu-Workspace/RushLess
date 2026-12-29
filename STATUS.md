# Agentix · project status

**Current phase** — Local rehearsal ready. Signed ARM64 APK available. Hosted setup and physical-device checks remain pending.

## Update log

| Update | Change | Evidence |
| --- | --- | --- |
| 001 | Selected PS01 after comparing PS01 and PS05. | Student decision in project conversation |
| 002 | Captured campus schedules, accounts, three roles, two outlets, pricing, payment, collection and cleanup. | [MEMORY.md](MEMORY.md) |
| 003 | Defined acceptance checks and a live judging scenario. | [GOAL.md](GOAL.md) |
| 004 · 2026-12-29 | Q1 B approved. Keep lightweight cloud receipts for paid and collected orders across devices. | MEMORY.md, GOAL.md and STATUS.md. Documentation only. |
| 005 · 2026-12-29 | Recorded Q2–Q12 responses and drafted the UI plan. | MEMORY.md, GOAL.md and UI-PLAN.md. Design review pending. |
| 006 · 2026-12-29 | Drafted five mobile screens and presenter scripts. | [Review board](drafts/overview.png) and [scripts](drafts/scripts.md). Static only. |
| 007 · 2026-12-29 | Approved palette and realistic imagery. Planned mobile, web, database and demo. | [Plan](docs/superpowers/plans/2026-12-29-rushless.md) and [homepage](drafts/01-menu-v2.png). Static review only. |
| 008 · 2026-12-29 | Built all three roles, web landing, campus menu, booking, queue, receipts and reporting. | [Source guide](README.md) and [verification](docs/demo-results.md). |
| 009 · 2026-12-29 | Saved the existing project URL in the ignored environment file. Left the key blank. | Local PostgreSQL tests passed. Supabase access, setup and deployment remain pending. |
| 010 · 2026-12-29 | Fixed missed-call blocking and packaged the QR decoder locally. | Five browser sessions passed, including a simulated camera scan. |
| 011 · 2026-12-29 | Confirmed Supabase Auth accepted the configured publishable key. Prepared [initial setup](RushLess-setup.sql) and dynamic email suffix handling. | Auth returned 200. The table check returned PGRST205. Intercepted registration tests passed. |
| 012 · 2026-12-29 | Pinned Expo-compatible native packages. Signed RushLess.apk and checked its embedded public configuration. | Gradle passed. APK v2/v3 signatures, alignment, checksum and emulator install passed. |
| 013 · 2026-12-29 | Rebuilt with native library extraction after a loader error. Use the replacement 36 MB RushLess.apk. | Verified signature, alignment, checksum, emulator installation and [native home screen](docs/android-launch.png). |

Append a dated row after each change. Include the decision, affected files, verification output and remaining blockers.
Keep current requirements in MEMORY.md. Mark GOAL.md checks only after verification.

## Decision log

| Question | Decision |
| --- | --- |
| 1 | B. Cloud history only for paid and collected purchases. |
| 2 | B. Keep revenue and uncollected counts. Delete individual orders at 22:00 IST. |
| 3 | B. Advance and immediate orders, subject to capacity. |
| 4 | C. Second lunch runs 13:05–14:05. |
| 5 | A. Evening booking runs 14:00–17:10. Serve 14:30–17:30. |
| 6 | B. Daily reset and ongoing adjustments from each stock opening. |
| 7 | Years 24, 25 and 26 only. Fixed L3 and A. Entry 1 or 5. Two department and two student characters. |
| 8 | B/B. Split carts by outlet and release unpaid holds after the agreed 15-minute grace period. |
| 9 | Global 1–999 sequence per session across outlets. Reset three times daily. |
| 10 | B. Earlier confirmed payments receive queue priority within each outlet and pickup window. |
| 11 | All assigned admins manage inventory. Counting units remain a proposal. |
| 12 | React Native, Expo, Supabase and full web application with public landing page. |

## Review items

- Use the approved palette and realistic food imagery from [UI-PLAN.md](UI-PLAN.md).
- Confirm mixed suffixes and registration verification before enforcing account rules.
- Review stock units, token overflow, evening preorders and late reservations in MEMORY.md.
- The revised 13:05 pickup implies a 13:00 advance cutoff under the five-minute rule.

## Next milestones

- [x] Resolve retention and scheduling rules first.
- [ ] Assign team responsibilities and review the UI plan.
- [x] Test the complete puri workflow before adding optional features.
- [x] Verify outlet isolation, concurrency, cleanup and analytics.
- [ ] Rehearse the live demo and measure results.

## Earlier ideas awaiting approval

Time and budget recommendations, staggered pickup, kitchen batching, congestion estimates and a 100-student simulation remain optional.
Demand forecasting, surplus discounts and recommendation explanations also remain optional.
The college's specified pickup choices take priority over automatic scheduling.

## Self-registration
Updated Android build uses rush-register. Apply migration 003 and deploy the function before testing live enrollment. Roll ownership remains unverified.

Feature update: 004 migration adds rush counts, ready timing, sold-out demand and food checks. Local tests pass. Deploy migration before testing live. APK rebuilt. Vercel unavailable.
