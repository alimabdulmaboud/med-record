# Task 1.2 Report: Paymob & Fawry Webhook Handler & Checkout UI

## Executive Summary
- **Status**: DONE
- **Commit**: `ba854bb` (`feat(billing): add Paymob webhook verification, payment service, and checkout modal`)
- **Scope**: Implemented Phase 1 Task 1.2: Paymob HMAC-SHA512 cryptographic verification with timing-safe comparison, Paymob webhook route handler, payment processing engine, RTL Arabic `PaymentModal` checkout component with real-time balance recalculation, and integration into Reception and Doctor workspaces.

---

## 1. Cryptographic HMAC Verification & Paymob Service
**File**: `src/lib/billing/paymob-service.ts`

### Canonical Ordering & HMAC-SHA512
- Enforces Paymob's 20 standard transaction fields in exact canonical/alphabetical order:
  `amount_cents`, `created_at`, `currency`, `error_occured`, `has_parent_transaction`, `id`, `integration_id`, `is_3d_secure`, `is_auth`, `is_capture`, `is_refunded`, `is_standalone_payment`, `is_voided`, `order.id`, `owner`, `pending`, `source_data.pan`, `source_data.sub_type`, `source_data.type`, `success`.
- Robust unnesting supports both outer envelopes (`{ type: "TRANSACTION", obj: { ... } }`) and direct payload objects.
- Normalized string conversions: booleans to `'true'`/`'false'`, numbers and strings preserved, null/undefined to `''`.
- Cryptographic HMAC-SHA512 digest computed with Node.js built-in `crypto.createHmac('sha512', hmacSecret)`.
- Constant-time verification using `crypto.timingSafeEqual`:
  - Length check guards against buffer length mismatch exceptions and timing side-channels.
  - Case-insensitive comparison supports lowercase and uppercase hexadecimal signatures.

### Callback Payload Parsing
- `parsePaymobCallback(payload)` normalizes raw payloads to typed `ProcessedPaymentCallback`:
  - Extracts `transactionId` and `gatewayReference`.
  - Converts `amount_cents` to EGP (`roundToTwo(amount_cents / 100)`).
  - Resolves `invoiceId` from `order.merchant_order_id`, `merchant_order_id`, `order.special_description`, or `delivery_needed`.
  - Determines payment method based on `source_data.type` and `source_data.sub_type`:
    - `'card'` (MasterCard, Visa, credit cards)
    - `'valu'` (valU installment plans)
    - `'fawry'` (Fawry kiosk reference)
    - `'vodafone_cash'` (Vodafone Cash and mobile wallets)
    - `'instapay'` (InstaPay bank transfers)
    - Fallback: `'paymob'` online gateway.
  - Resolves payment status (`'completed'` on `success: true`, `'pending'` on `pending: true`, else `'failed'`).

### In-Memory Billing Repository & Lifecycle
- `InMemoryBillingRepository` provides isolated storage and seed invoices (`inv-101` through `inv-105`) for unit testing and frontend demo mode without requiring an active external database connection.
- `applyPaymentToInvoice(invoice, amount, options)` validates against overpayment via `validatePaymentSplit`, updates `paid_amount`, computes new `status` (`partially_paid` or `paid`), creates a `PaymentTransaction`, and generates an append-only audit log record.

---

## 2. Paymob Webhook API Route
**File**: `src/app/api/webhooks/paymob/route.ts`

- **POST Route Handler**:
  - Extracts HMAC signature from query string (`?hmac=...`), request headers (`x-paymob-hmac`, `hmac`), or body payload.
  - Validates HMAC against clinic gateway secret (`process.env.PAYMOB_HMAC_SECRET`).
  - Returns HTTP 401 Unauthorized with `{ error: 'Missing HMAC signature' }` if HMAC is missing.
  - Returns HTTP 401 Unauthorized with `{ error: 'Unauthorized: Invalid HMAC signature' }` if signature verification fails or payload was tampered with.
  - On valid signature:
    - Atomically looks up invoice by ID or invoice number.
    - Applies payment transition, updates `paid_amount` and `status`.
    - Persists transaction record with `status = 'completed'` and `method = 'paymob'`.
    - Logs audit event.
    - Returns HTTP 200 with `{ success: true, transactionId, invoiceId, paidAmount, status }`.
- **GET Route Handler**:
  - Verifies GET redirect callback query parameters against HMAC signature for browser redirect flows.

---

## 3. Checkout UI Modal (`PaymentModal.tsx`)
**File**: `src/components/billing/PaymentModal.tsx`

- **Accessible & Responsive RTL Arabic UI**:
  - `dir="rtl"`, modal backdrop with blur, ESC key dismiss, accessible close buttons.
  - Arabic typography with Western numerals for financial amounts.
- **Financial Status Breakdown**:
  - Three top metric cards: Total invoice amount (إجمالي الفاتورة), Amount already paid (المدفوع سابقاً), and Remaining balance (المتبقي للسداد).
- **Payment Method Selector**:
  1. Cash (نقدًا)
  2. Credit Card POS (بطاقة بنكية / فيزا)
  3. Paymob Gateway Link (بوابة Paymob)
  4. Fawry Reference (كود فوري)
  5. ValU Installments (تقسيط ڤاليو)
  6. InstaPay Transfer (تحويل إنستاباي)
  7. Vodafone Cash & Smart Wallets (فودافون كاش ومحافظ)
- **Interactive Gateway Details**:
  - Fawry reference box with 9-digit code (`982411753`) and one-click copy button.
  - InstaPay address box (`bseha-clinic@instapay`) with copy button.
  - ValU installment tenure selector (3, 6, 9, 12 months) with real-time monthly payment calculation.
  - Vodafone Cash wallet reference box with copy button.
- **Payment Amount Input & Quick-Pay Buttons**:
  - Full remaining balance ("سداد المتبقي بالكامل (100%)").
  - Half remaining balance ("50%").
  - Custom amount input with real-time validation via `validatePaymentSplit`.
  - Real-time remaining balance recalculation showing projected remaining balance after payment.
  - Overpayment guard: instantly disables submission and displays warning if amount exceeds remaining balance.
- **Payment Confirmation & Feedback**:
  - Loading spinner during transaction submission.
  - Success banner with transaction details, updated invoice status, and callback invocation.

---

## 4. Integration into Workspaces

### Reception Workspace (`src/app/reception/page.tsx`)
- Integrated `PaymentModal` with `paymentModalOpen`, `paymentModalInvoice`, and `paymentModalPatientName` state.
- Added "تسجيل دفع / الفاتورة" action button to active consultation cards in the dashboard.
- Added "تسجيل دفع / الفاتورة" action button to each waiting queue entry in the live queue table.
- Real-time synchronization: completing payment in the modal automatically updates the queue patient's paid status badge and triggers confirmation alerts.

### Doctor Workspace (`src/app/doctor/page.tsx`)
- Integrated `PaymentModal` into consultation completion flow.
- Added "تسجيل دفع / الفاتورة" button adjacent to the consultation completion button and fee input.
- Completing payment in modal marks the visit fee as paid (`isPaid = true`).

---

## 5. Verification & Tests

### Webhooks & HMAC Test Suite (`tests/billing/webhooks.test.ts`)
- **26 tests passed (100%) in 62ms**:
  - ✓ Concatenates 20 canonical fields in exact alphabetical order.
  - ✓ Computes 128-character hex HMAC-SHA512 digest.
  - ✓ Handles envelope unwrapping (`{ type: 'TRANSACTION', obj: ... }`).
  - ✓ Requires HMAC secret (throws if empty).
  - ✓ Verifies authentic signature using constant-time comparison.
  - ✓ Tampered payload detection: modified `amount_cents` rejected.
  - ✓ Tampered payload detection: modified `success` rejected.
  - ✓ Tampered payload detection: modified `currency` rejected.
  - ✓ Wrong secret rejection.
  - ✓ Empty / null / undefined HMAC rejection.
  - ✓ Timing-safe guard on truncated or wrong-length signatures.
  - ✓ Case-insensitive hex verification.
  - ✓ Callback parsing: card, valU, Fawry, Vodafone Cash, custom descriptions.
  - ✓ Invoice payment transitions: 800 EGP total -> 300 EGP payment -> `partially_paid`.
  - ✓ Subsequent payment: 500 EGP second payment -> `paid` (remaining 0).
  - ✓ Overpayment rejection: attempting to pay 600 EGP on 500 EGP balance rejected.
  - ✓ End-to-end webhook repository updates: invoice status updated, transaction recorded, audit log entry written.
  - ✓ Invalid signature rejection during webhook processing.
  - ✓ API route POST returns HTTP 401 on missing signature.
  - ✓ API route POST returns HTTP 401 on invalid signature.
  - ✓ API route POST returns HTTP 200 and processes payment on valid signature.
  - ✓ API route GET handles query verification.

### Full Test Suite & Type Checking
- **`npx vitest run`**: All **78 test files passed** (**527 tests total**, 0 failures).
- **`npx tsc --noEmit`**: Clean compile with **0 TypeScript errors**.

---

## 6. Commits Created
- `ba854bb`: `feat(billing): add Paymob webhook verification, payment service, and checkout modal`
  - Created: `src/lib/billing/paymob-service.ts`
  - Created: `src/app/api/webhooks/paymob/route.ts`
  - Created: `src/components/billing/PaymentModal.tsx`
  - Created: `tests/billing/webhooks.test.ts`
  - Modified: `src/lib/billing/types.ts`
  - Modified: `src/lib/billing/index.ts`
  - Modified: `src/app/reception/page.tsx`
  - Modified: `src/app/doctor/page.tsx`

---

## 7. Status & Concerns
- **Status**: DONE
- **Concerns**: None. All requirements, cryptographic guarantees, UI specifications, and integration touchpoints pass verification.
