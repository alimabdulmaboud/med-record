# Task 1.2 Brief: Paymob & Fawry Webhook Handler & Checkout UI

## Context
Phase 1 Task 1.2 completes the payment subsystem integration. Building on Task 1.1's schema and calculation engine, this task implements Paymob webhook processing with cryptographic HMAC-SHA512 verification, payment processing service, the frontend checkout modal (`PaymentModal.tsx`), and tests.

## Requirements
1. **Paymob Cryptographic Verification & Service (`src/lib/billing/paymob-service.ts`)**:
   - `verifyPaymobHMAC(payload: PaymobTransactionPayload, hmacSecret: string, receivedHmac: string): boolean`:
     - Concatenates the standard Paymob transaction fields in exact alphabetical/canonical order:
       `amount_cents`, `created_at`, `currency`, `error_occured`, `has_parent_transaction`, `id`, `integration_id`, `is_3d_secure`, `is_auth`, `is_capture`, `is_refunded`, `is_standalone_payment`, `is_voided`, `order.id`, `owner`, `pending`, `source_data.pan`, `source_data.sub_type`, `source_data.type`, `success`.
     - Computes HMAC-SHA512 using `hmacSecret`.
     - Compares generated hex digest with `receivedHmac` using timing-safe comparison (`crypto.timingSafeEqual`).
   - `parsePaymobCallback(payload: any): ProcessedPaymentCallback`:
     - Extracts transaction ID, invoice ID (from `merchant_order_id` or `order.delivery_needed` / special description), amount in EGP (`amount_cents / 100`), status (`success: true` -> `completed`, else `failed`), payment method (`card`, `valu`, etc.).

2. **Webhook API Route (`src/app/api/webhooks/paymob/route.ts`)**:
   - Accepts POST requests.
   - Reads HMAC query parameter `hmac` or header.
   - Verifies signature using clinic gateway HMAC secret.
   - When verified and successful:
     - Atomically updates `invoices` with new `paid_amount` and appropriate status (`paid` or `partially_paid`).
     - Inserts record into `payment_transactions` with `method = 'paymob'`, `amount`, `gateway_reference`, `status = 'completed'`.
     - Logs event to `audit_log`.
   - Returns 200 HTTP response. Returns 401 on invalid HMAC signature.

3. **Checkout UI Component (`src/components/billing/PaymentModal.tsx`)**:
   - Accessible from reception and doctor consultation views.
   - Displays invoice total, amount already paid, and remaining balance.
   - Method selector:
     - Cash (نقدًا)
     - Credit Card (بطاقة بنكية / فيزا)
     - Paymob Gateway Link (بوابة Paymob)
     - Fawry Reference (فوري)
     - ValU Installments (ڤاليو)
     - InstaPay (إنستاباي)
     - Vodafone Cash (فودافون كاش)
   - Input for payment amount with quick-pay buttons (Full remaining, 50%, custom).
   - Real-time remaining balance recalculation using `validatePaymentSplit` from `src/lib/billing/payment-service.ts`.
   - Clear RTL Arabic design with Western numerals, loading spinners, and status feedback.

4. **Integration into Reception / Doctor Workspace**:
   - Add "تسجيل دفع / الفاتورة" action button into `src/app/(clinic)/reception/page.tsx` and `src/app/(clinic)/doctor/page.tsx`.

5. **Unit & Integration Tests in `tests/billing/webhooks.test.ts`**:
   - Test HMAC-SHA512 calculation and timing-safe verification.
   - Test tampered payload fails HMAC verification.
   - Test empty or missing HMAC fails verification.
   - Test successful transaction callback updates invoice and records payment transaction.
   - Test partial payment transition vs full payment transition.

6. **Verification**:
   - `npx vitest run tests/billing/webhooks.test.ts`
   - `npx vitest run` (all test suites pass 100%)
   - `npx tsc --noEmit` clean compile.
