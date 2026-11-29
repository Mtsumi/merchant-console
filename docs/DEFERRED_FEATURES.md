# Deferred merchant-console features

Features removed or hidden from the signed-in merchant path until they are
backed by real aggregator APIs (or an explicit product decision to ship a
placeholder). Reinstate by reversing the notes below and wiring the data.

Last updated: 2026-11-29 (Overview + Transactions core pass).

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

**Kept (wired):** Gross volume and Net volume from `realTx` (loaded orders), converted to home-currency equivalent via static FX table. Refine FX source later.

## Transactions

| Item | Why deferred | Reinstate when |
|------|----------------|----------------|
| Demo `XPAY` / checkout `CK` rows when signed out or empty | Looked like real history | Design-mode / Storybook only — never in `apiConnected` path |
| Demo bell rows (partners, connect, catalog, billing) | Roadmap modules + fake names | Those modules ship with real notifications |
| Magic day filters (`day === 38` for “Today”) | Tied to demo calendar | Prefer `createdAt` / server `from`/`to` only (partially done) |

**Kept:** List/export from `GET` orders via `mapOrderToTx`; Fees column/summary show `—` when `fee_charged` absent.

## Wallets (next pass)

| Item | Plan |
|------|------|
| Multi-chain USDC (Base / Polygon labels) | Defer — ship **one** USDC wallet; do not name the chain in UI |
| Stellar under the hood + CCTP deposits | Keep BE path; UI copy stays “USDC wallet” |
| Fiat balance card when partner-account rail missing | Already zero/hidden when signed in |

## Process

When cutting more pages (Payment links, Developers, Settings, …), append a
section here in the same table form before merging.
