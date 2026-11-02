# SDD ledger — plan: docs/superpowers/plans/2026-11-02-clinit-parity-erp-expansion.md

## Pre-flight Conflict Scan
| Task Pair / Focus | Produces vs Consumes | Findings | Ruling |
|---|---|---|---|
| Task 1.1 & 1.2 | `invoices`, `payment_transactions` | Consistent RLS default-deny; Paymob HMAC signatures match webhook | Clean |
| Global Constraints | Medical privacy & RLS | No clinical data exposed to reception or billing; billing tables separate | Clean |

Baseline commit: e95ad97 (All 76 test suites, 477 tests passing).

## Task Execution Status
- [x] Task 1.1: Billing Schema & Payment Transactions RLS: complete (commits e95ad97..d211061, review clean)
- [x] Task 1.2: Paymob & Fawry Webhook Handler & Checkout UI: complete (commits d211061..b31ea83, review clean)

## Phase 1 Complete: Digital Payments & Regional Gateways (Paymob, Fawry, ValU, InstaPay, Split Billing)
- Database schema: `clinic_payment_gateways`, `invoices`, `invoice_items`, `payment_transactions` with strict RLS default-deny.
- Pure calculation engine: `calculateInvoiceTotal`, `calculatePaymentStatus`, `validatePaymentSplit`.
- Webhook engine: Canonical 20-field Paymob HMAC-SHA512 verification with timingSafeEqual.
- UI: RTL Arabic `PaymentModal` with Western numerals, split payments, and copyable payment codes.
- Integration: Wired into Reception (`/reception`) and Doctor (`/doctor`) workspaces.
- Tests: 50 unit tests across 2 new test suites, 78 test files total (527 tests, 100% passing). Clean TypeScript check.
