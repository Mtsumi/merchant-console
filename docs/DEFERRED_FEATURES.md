# Deferred merchant-console features

Features removed or hidden from the signed-in merchant path until they are
backed by real aggregator APIs (or an explicit product decision to ship a
placeholder). Reinstate by reversing the notes below and wiring the data.

Last updated: 2026-11-29 (Overview + Transactions + park Developers / Linked accounts).

## Overview

| Item | Why deferred | Reinstate when |
|------|----------------|----------------|
| **Customize** metrics | No persisted layout; chips toggled demo metrics | Product wants per-merchant dashboard layout + save API |
| **Fees paid** | `fee_charged` often null on orders (esp. YC-*); Overview used demo `xcalc` fees | Reliable fee field on list/detail orders for all PSPs |
| **FX spread paid** | Mid-market spread was illustrative only | Mid rate + locked rate available per payment |
| **Avg settlement** | Hardcoded “24 min” | Funded→delivered timestamps on orders |
| **Success rate** | Not computed from live order set on Overview | Settled / (Settled+Failed+Refunded) over a real date window |
| **New counterparties** | Demo constant “3” | Distinct beneficiaries/remitters from contacts + orders |
| **Corridor performance** | Built from demo international payouts (`XPAY`) | Corridor tags on real orders + volume aggregate |
| **Payment breakdown** | Same demo payment list | Status histogram from real orders |
| **Fake “Webhook failing · erp.acme.co”** Needs-you row | Hardcoded demo incident | Real webhook consecutive-failure signal → queue item |
| **Developers nav red “1” badge** | Demo `replayed` flag | Real failing endpoint count from webhook health |

**Kept (wired):** Gross volume and Net volume from `realTx` (loaded orders), converted to home-currency equivalent via static `XUSD` table. Orders whose currency is missing from that table are **excluded** from both totals (caption notes the count). Heading is “Loaded orders”, not a calendar window. Refine FX source / server aggregates later.

## Transactions

| Item | Why deferred | Reinstate when |
|------|----------------|----------------|
| Demo `XPAY` / checkout `CK` rows when signed out or empty | Looked like real history | Design-mode / Storybook only — never in `apiConnected` path |
| Demo bell rows (partners, connect, catalog, billing) | Roadmap modules + fake names | Those modules ship with real notifications |
| Magic day filters (`day === 38` for “Today”) | Tied to demo calendar | Prefer `createdAt` / server `from`/`to` only (partially done) |

**Kept:** List/export from `GET` orders via `mapOrderToTx`; Fees column/summary show `—` when `fee_charged` absent.

## Navigation parked (merchant-first slice)

Immediate merchants need **payment links** + **payouts**. Partner Orders API does
not require a connected external wallet for payouts. Until API/ops surfaces are
ready for self-serve:

| Item | Why deferred | Reinstate when |
|------|----------------|----------------|
| **Developers** (API keys, webhooks, events, logs) | Not needed for link-first merchants | Self-serve API merchants / partner integrations |
| **Linked accounts** (Connect) | Roadmap sub-accounts | Platform / franchise product |
| **Billing** (Subscriptions) | Already “Soon” | Recurring billing ships |
| Get started: Create API key / Register webhook | Points at parked Developers | Same as Developers |

Deep links to `keys` / `devtools` / `connect` / `reference` / `billing` redirect to Overview.

## Wallets

| Item | Plan |
|------|------|
| **Settlement address + network** | Wired: `GET/PUT /users/me/settlement-profile` (existing `wallets` + `users.wallet_address`, no migration). Merchant picks network. |
| Multi-chain balance cards / Top up | Deferred — settlement is collect destination, not a custodial balance UI |
| Fiat balance cards | Coming soon |
| “Connect your wallet” / WalletConnect | Phase-2 |
| **Partner discovery + OffRamp quote/accept** | Wired on console via JWT facade `/users/me/partner/*` (agg #1425 on `dev`). Payment-link method chips + withdraw mobile/bank quote→accept. |

## Cherry-pick to main (aggregator)

After sandbox smoke, promote these onto **main** (already merged to `dev` unless noted):

| Item | Branch / PR | On main? |
|------|-------------|----------|
| Settlement profile + order visibility | #1423 | Yes (merged) |
| JWT partner facade (`/users/me/partner/*`) | #1425 → `dev`; branch `feat/merchant-partner-facade-main` | **Still need PR/merge to main** |
| Console FE (settlement + partner UX) | merchant-console #49 | Merge console `main` separately |

## Process

When cutting more pages, append a section here in the same table form before merging.
