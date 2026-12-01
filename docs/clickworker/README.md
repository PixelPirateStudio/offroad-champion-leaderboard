# Clickworker implementation handoff

Last reviewed: November 23, 2026.

## Current scope

The sponsor requested a place for a future Clickworker integration. This release
adds an admin navigation item and a status page at /admin/clickworker. It makes no
Clickworker requests, collects no credentials, and does not create tasks or pay
workers. The next team owns the integration.

The page uses the existing admin session guard. That guard is not a substitute
for backend authorization: every future configuration or reporting endpoint must
authenticate the administrator on the server.

## Existing code to build on

Frontend repository: offroad-champion-leaderboard.

- src/components/admin/AdminLayout.tsx: shared desktop/mobile navigation.
- src/pages/admin/clickworker.tsx: disconnected status page.
- src/pages/admin/referrals.tsx: partner membership and referral links.
- src/pages/partners/login.tsx and src/pages/partners/index.tsx: partner portal.
- src/pages/join.tsx: registration carrying a referral code.
- src/services/referralApi.ts: referral reporting requests.
- src/components/admin/RewardSettingsPanel.tsx: reward campaign editor.

Backend repository: off-road-backend.

- docs/Referrals.md: attribution, API contracts, Unity session protocol and risks.
- docs/RewardSettings.md: campaign persistence and image uploads.
- services/referral.service.js and routes/v2/referrals.router.js: tracking/reporting.
- db/models/referral.model.js and db/migrations/20261105000000-create-referrals.js.
- routes/v2/rewards.router.js and schemas/rewardCampaign.schema.js: admin settings.
- libs/campaign-credit.js: isolated reward calculation helpers, not a payout engine.
- scripts/check-campaign-credit.js: focused calculation checks.

Read the current files and migration history before changing either repository.
The older backend documents may predate the latest reward amounts and tournament
editor option. Do not treat their historical $12 milestone as the current policy.
Do not push directly to main.

## Agreed player reward policy

- Every 12 qualifying Bet & Burn races with at least $1 wagered per race earns
  the player $1.50 in play-only credit.
- Every 400 qualifying tournament races earns the player $5 in play-only credit.
- Repeat awards are allowed while the campaign is enabled, unless the admin
  chooses one award per player.
- Campaign eligibility includes an optional player registration date window.
  This is separate from the campaign's race-counting start/end dates.
- Reward principal is not withdrawable. If a $1.50 promotional stake returns
  $6.50, $1.50 remains play-only and only the $5 profit is withdrawable.
- Disabling a campaign must not remove earned rewards. Fraud reversals need a
  separate authorized, audited process.

These are player incentives, not an agreed partner commission or Clickworker
worker payment schedule. Do not infer a worker payout from player qualification.

## What is unfinished

The campaign editor persists settings, but enabling a campaign does not yet
activate automatic wallet awards. The helpers are not connected to a durable
award ledger or every bet settlement/refund/withdrawal path.

At this handoff, the bet service uses 2 gains per USD and a $10 minimum, while
wallet conversion uses 100 gains per USD. Resolve this with the sponsor and game
team before adding money movement; preserve existing obligations. Do not silently
change the exchange rate or convert promotional balances into ordinary gains.

Referral qualification currently depends on referral attribution. General player
rewards must not require a referral unless that is an explicit campaign rule.
The Unity tournament tracking protocol still needs a real-device end-to-end test.
Session identifiers prevent duplicate counting, not fabricated gameplay.

Partners currently use existing player credentials and admin-granted membership.
There is no partner invitation/password-setup email flow. Never email passwords.
The screenshot demos used browser-only fictional data, not seeded achievements.

## Confirm before implementation

1. Ask Clickworker to confirm that the proposed game campaign is supported,
   particularly any task involving paid bets. Obtain the approved task/completion
   contract, authentication method, test environment and applicable restrictions.
2. Clarify whether workers play themselves or refer other players; who is paid,
   how much, who funds that payment, and how disputes/rejections are handled.
3. Agree on campaign/worker identifiers, attribution windows, duplicate-account
   policy, callback or polling support, and the authoritative completion signal.
4. Confirm consent and permitted data sharing. Do not send player emails or
   expose them to a worker merely because they are visible to an approved partner.
5. Define the remaining eligibility details: new-player cutoff, verification
   evidence, active-reward exclusion, overlap between campaigns, geographic/age
   restrictions, and whether promotional wagers count toward later milestones.

Starting documentation supplied by the sponsor:
https://www.clickworker.com/api/

Verify current documentation and account capabilities with Clickworker. This
handoff deliberately does not invent endpoint names, credential scopes, webhook
signatures or supported payment flows.

## Implementation sequence

1. Keep the integration disabled by default. Store secrets only in backend
   configuration or a secret manager, never NEXT_PUBLIC variables or browser storage.
2. Add a backend provider adapter after the approved API contract is available.
   Use bounded timeouts, response validation, rate limiting and redacted logs.
3. Persist external campaign/task identifiers and internal mappings with unique
   constraints. Separate player progress, reward credits and external worker
   payment states; show pending, confirmed and failed states accurately.
4. Accept completion only from trusted server evidence. If callbacks are supported,
   verify them using Clickworker's documented mechanism, reject replays, and make
   processing idempotent. Never trust a client-supplied race count or payout amount.
5. Finish the promotional ledger and settlement work independently. Use atomic
   transactions, unique award receipts, stake-source tracking and audited reversals.
   Preserve promotional principal on refunds and block it on every withdrawal path.
6. Connect the admin page to authorized backend status/reporting. Keep provider
   failures separate from already recorded game rewards. Add reconciliation and
   a documented retry process before enabling external side effects.

## Acceptance and deployment

- Test unauthorized/disabled partner access and cross-partner isolation.
- Test registration windows, campaign schedules, repeat milestones and one-time caps.
- Test duplicate race submissions, forged events and concurrent award attempts.
- Test mixed cash/promo stakes, wins, losses, refunds, expired bets and withdrawals.
- Test callback duplicates, invalid signatures, timeouts and provider outages.
- Test persistence and migrations against an isolated database, never production.
- Complete a real Unity registration-to-race-to-report walkthrough.
- Verify email consent and invite/reset flows before onboarding external partners.
- Obtain sponsor and Clickworker approval before enabling tasks or worker payments.

No live activation or production-readiness claim should be based on the status
page, screenshot fixtures or calculation-only tests.
