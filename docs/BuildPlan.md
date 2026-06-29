# Khalasny — Build Plan

See `BuildPlan.pdf` (repo root) for the full phase-by-phase production build plan.

## Quick reference — phases

| # | Phase                        | Part    | Gated by                    |
|---|------------------------------|---------|-----------------------------|
| 0 | Repo + Django scaffold       | Backend | —                           |
| 1 | User model + data models     | Backend | —                           |
| 2 | Auth: JWT + phone OTP        | Backend | SMS provider (dev stub OK)  |
| 3 | Core marketplace API         | Backend | —                           |
| 4 | Admin verification & ops     | Backend | —                           |
| 5 | Payments (Paymob) + commission | Backend | Merchant acct (sandbox OK) |
| 6 | Notifications + SMS fallback | Backend | —                           |
| 7 | Tests, security, API freeze  | Backend | —                           |
| 8 | Expo scaffold + i18n/RTL     | Mobile  | —                           |
| 9 | Auth screens                 | Mobile  | Phase 2                     |
|10 | Browse, search, profile      | Mobile  | Phase 3                     |
|11 | Booking, ratings, editor     | Mobile  | Phases 3, 5                 |
|12 | Mobile polish & store-ready  | Mobile  | —                           |
|13 | AWS infra (Terraform)        | Infra   | AWS account                 |
|14 | CI/CD + observability        | Infra   | Phase 13                    |
|15 | Store submission + go-live   | Launch  | Business + live keys        |

## Parallel tracks (start day one)

- Business registration (GAFI, Egypt)
- Apple Developer Program ($99/yr, D-U-N-S required)
- Google Play Developer ($25 one-time)
- SMS sender-ID registration (SMSMisr / Victory Link / Vonage)
- Paymob merchant onboarding

None of these block backend or mobile coding — all gate launch (Phase 15).
