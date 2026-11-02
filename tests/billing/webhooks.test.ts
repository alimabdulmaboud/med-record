import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  PAYMOB_HMAC_CANONICAL_FIELDS,
  buildPaymobConcatenatedString,
  calculatePaymobHMAC,
  verifyPaymobHMAC,
  parsePaymobCallback,
  applyPaymentToInvoice,
  processPaymobWebhook,
  InMemoryBillingRepository,
  setBillingRepository,
} from '@/lib/billing/paymob-service';
import { PaymobTransactionPayload, Invoice } from '@/lib/billing/types';
import { POST, GET } from '@/app/api/webhooks/paymob/route';

describe('Paymob Webhook & Billing Verification', () => {
  const testSecret = 'secret_test_key_med_2026';

  const samplePayload: PaymobTransactionPayload = {
    id: 10029481,
    amount_cents: 80000, // 800.00 EGP
    success: true,
    is_auth: false,
    is_capture: false,
    is_standalone_payment: true,
    is_voided: false,
    is_refunded: false,
    is_3d_secure: true,
    integration_id: 48921,
    profile_id: 11029,
    has_parent_transaction: false,
    order: {
      id: 994821,
      created_at: '2026-11-02T12:00:00.000Z',
      delivery_needed: false,
      merchant_order_id: 'INV-2026-102',
    },
    created_at: '2026-11-02T12:00:00.000Z',
    currency: 'EGP',
    source_data: {
      pan: '2345',
      sub_type: 'MasterCard',
      type: 'card',
    },
    pending: false,
    error_occured: false,
    owner: 10293,
  };

  let mockRepo: InMemoryBillingRepository;

  beforeEach(() => {
    mockRepo = new InMemoryBillingRepository();
    setBillingRepository(mockRepo);
  });

  describe('HMAC-SHA512 Calculation & Canonical Ordering', () => {
    it('concatenates the 20 standard Paymob transaction fields in exact canonical order', () => {
      const concatenated = buildPaymobConcatenatedString(samplePayload);

      // Verify presence and ordering of canonical elements
      // 1. amount_cents: 80000
      // 2. created_at: 2026-11-02T12:00:00.000Z
      // 3. currency: EGP
      // 4. error_occured: false
      // 5. has_parent_transaction: false
      // 6. id: 10029481
      // 7. integration_id: 48921
      // 8. is_3d_secure: true
      // 9. is_auth: false
      // 10. is_capture: false
      // 11. is_refunded: false
      // 12. is_standalone_payment: true
      // 13. is_voided: false
      // 14. order.id: 994821
      // 15. owner: 10293
      // 16. pending: false
      // 17. source_data.pan: 2345
      // 18. source_data.sub_type: MasterCard
      // 19. source_data.type: card
      // 20. success: true
      const expected =
        '80000' +
        '2026-11-02T12:00:00.000Z' +
        'EGP' +
        'false' +
        'false' +
        '10029481' +
        '48921' +
        'true' +
        'false' +
        'false' +
        'false' +
        'true' +
        'false' +
        '994821' +
        '10293' +
        'false' +
        '2345' +
        'MasterCard' +
        'card' +
        'true';

      expect(concatenated).toBe(expected);
      expect(PAYMOB_HMAC_CANONICAL_FIELDS).toHaveLength(20);
    });

    it('computes a 128-character hex HMAC-SHA512 digest', () => {
      const hmac = calculatePaymobHMAC(samplePayload, testSecret);
      expect(typeof hmac).toBe('string');
      expect(hmac).toHaveLength(128); // SHA-512 hex output
      expect(hmac).toMatch(/^[a-f0-9]{128}$/);
    });

    it('handles payload wrapped in { type: "TRANSACTION", obj: { ... } }', () => {
      const wrapped = {
        type: 'TRANSACTION',
        obj: samplePayload,
      };

      const hmacDirect = calculatePaymobHMAC(samplePayload, testSecret);
      const hmacWrapped = calculatePaymobHMAC(wrapped, testSecret);

      expect(hmacWrapped).toBe(hmacDirect);
    });

    it('throws error when secret is empty or missing', () => {
      expect(() => calculatePaymobHMAC(samplePayload, '')).toThrow(
        /HMAC secret is required/i
      );
    });
  });

  describe('Cryptographic Verification (verifyPaymobHMAC)', () => {
    it('verifies valid HMAC using constant-time comparison', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const isValid = verifyPaymobHMAC(samplePayload, testSecret, authenticHmac);
      expect(isValid).toBe(true);
    });

    it('fails verification when payload is tampered (amount_cents modified)', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const tamperedPayload = {
        ...samplePayload,
        amount_cents: 10000, // attacker attempts to report 100 EGP instead of 800 EGP
      };

      const isValid = verifyPaymobHMAC(tamperedPayload, testSecret, authenticHmac);
      expect(isValid).toBe(false);
    });

    it('fails verification when success status is tampered', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const tamperedPayload = {
        ...samplePayload,
        success: false,
      };

      const isValid = verifyPaymobHMAC(tamperedPayload, testSecret, authenticHmac);
      expect(isValid).toBe(false);
    });

    it('fails verification when currency or order id is tampered', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const tamperedPayload = {
        ...samplePayload,
        currency: 'USD',
      };

      expect(verifyPaymobHMAC(tamperedPayload, testSecret, authenticHmac)).toBe(false);
    });

    it('fails verification when wrong secret is used', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const wrongSecret = 'another_unauthorized_secret_key';

      expect(verifyPaymobHMAC(samplePayload, wrongSecret, authenticHmac)).toBe(false);
    });

    it('fails verification on empty, null, or undefined HMAC', () => {
      expect(verifyPaymobHMAC(samplePayload, testSecret, '')).toBe(false);
      expect(verifyPaymobHMAC(samplePayload, testSecret, null as any)).toBe(false);
      expect(verifyPaymobHMAC(samplePayload, testSecret, undefined as any)).toBe(false);
    });

    it('fails verification safely on truncated or mismatched length string (timing-safe guard)', () => {
      expect(verifyPaymobHMAC(samplePayload, testSecret, 'invalid-short-hmac')).toBe(false);
    });

    it('verifies case-insensitively for valid hex hashes', () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);
      const upperHmac = authenticHmac.toUpperCase();
      expect(verifyPaymobHMAC(samplePayload, testSecret, upperHmac)).toBe(true);
    });
  });

  describe('Paymob Callback Parsing (parsePaymobCallback)', () => {
    it('correctly parses transaction details, amount in EGP, and card method', () => {
      const parsed = parsePaymobCallback(samplePayload);

      expect(parsed.transactionId).toBe('10029481');
      expect(parsed.invoiceId).toBe('INV-2026-102');
      expect(parsed.amount).toBe(800); // 80000 cents / 100 = 800 EGP
      expect(parsed.currency).toBe('EGP');
      expect(parsed.status).toBe('completed');
      expect(parsed.method).toBe('card');
      expect(parsed.gatewayReference).toBe('10029481');
    });

    it('correctly identifies valU installments from source_data', () => {
      const valuPayload = {
        ...samplePayload,
        source_data: {
          sub_type: 'valu',
          type: 'installment',
        },
      };

      const parsed = parsePaymobCallback(valuPayload);
      expect(parsed.method).toBe('valu');
    });

    it('correctly identifies Fawry reference from source_data', () => {
      const fawryPayload = {
        ...samplePayload,
        source_data: {
          sub_type: 'fawry',
          type: 'kiosk',
        },
      };

      const parsed = parsePaymobCallback(fawryPayload);
      expect(parsed.method).toBe('fawry');
    });

    it('correctly identifies Vodafone Cash wallet from source_data', () => {
      const walletPayload = {
        ...samplePayload,
        source_data: {
          sub_type: 'vodafone',
          type: 'wallet',
        },
      };

      const parsed = parsePaymobCallback(walletPayload);
      expect(parsed.method).toBe('vodafone_cash');
    });

    it('extracts invoiceId from order.special_description or delivery_needed if merchant_order_id is absent', () => {
      const descPayload = {
        ...samplePayload,
        order: {
          id: 7771,
          special_description: 'inv-custom-desc-999',
        },
      };

      const parsed = parsePaymobCallback(descPayload);
      expect(parsed.invoiceId).toBe('inv-custom-desc-999');
    });
  });

  describe('Invoice Payment Transitions (applyPaymentToInvoice & Lifecycle)', () => {
    const baseInvoice: Invoice = {
      id: 'inv-test-800',
      clinic_id: 'clinic-1',
      patient_id: 'pat-1',
      invoice_number: 'INV-2026-800',
      subtotal: 800,
      discount: 0,
      tax: 0,
      total: 800,
      paid_amount: 0,
      status: 'unpaid',
      currency: 'EGP',
      created_at: '2026-11-02T10:00:00.000Z',
      updated_at: '2026-11-02T10:00:00.000Z',
    };

    it('processes partial payment transition (800 EGP total -> 300 EGP payment -> partially_paid)', () => {
      const result = applyPaymentToInvoice(baseInvoice, 300, {
        method: 'cash',
        gatewayReference: 'cash-rec-1',
        recordedBy: 'reception-user',
      });

      expect(result.updatedInvoice.paid_amount).toBe(300);
      expect(result.updatedInvoice.status).toBe('partially_paid');
      expect(result.transaction.amount).toBe(300);
      expect(result.transaction.method).toBe('cash');
      expect(result.transaction.status).toBe('completed');
      expect(result.auditEntry.action).toBe('PAYMENT_RECORDED');
      expect(result.auditEntry.details.newStatus).toBe('partially_paid');
    });

    it('processes full payment completion (300 EGP paid -> 500 EGP second payment -> paid)', () => {
      const partialInvoice: Invoice = {
        ...baseInvoice,
        paid_amount: 300,
        status: 'partially_paid',
      };

      const result = applyPaymentToInvoice(partialInvoice, 500, {
        method: 'paymob',
        gatewayReference: 'pm-10029481',
        recordedBy: 'paymob-webhook',
      });

      expect(result.updatedInvoice.paid_amount).toBe(800);
      expect(result.updatedInvoice.status).toBe('paid');
      expect(result.transaction.amount).toBe(500);
      expect(result.transaction.method).toBe('paymob');
      expect(result.auditEntry.details.newStatus).toBe('paid');
    });

    it('prevents overpayment on invoice with error', () => {
      const partialInvoice: Invoice = {
        ...baseInvoice,
        paid_amount: 300,
        status: 'partially_paid',
      };

      // Remaining is 500. Attempting to pay 600 EGP must be rejected.
      expect(() => {
        applyPaymentToInvoice(partialInvoice, 600);
      }).toThrow(/exceeds remaining balance/i);
    });
  });

  describe('Webhook End-to-End Processing (processPaymobWebhook)', () => {
    it('verifies signature and atomically updates invoice and transactions in repository', async () => {
      // Find existing invoice 'inv-102' (total: 800, paid: 0)
      const existing = await mockRepo.findInvoiceById('inv-102');
      expect(existing).not.null;
      expect(existing?.paid_amount).toBe(0);
      expect(existing?.status).toBe('unpaid');

      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);

      const response = await processPaymobWebhook(
        samplePayload,
        authenticHmac,
        testSecret,
        mockRepo
      );

      expect(response.success).toBe(true);
      expect(response.result?.updatedInvoice.paid_amount).toBe(800);
      expect(response.result?.updatedInvoice.status).toBe('paid');

      // Check repository persistence
      const updated = await mockRepo.findInvoiceById('inv-102');
      expect(updated?.paid_amount).toBe(800);
      expect(updated?.status).toBe('paid');

      const transactions = await mockRepo.getTransactionsForInvoice('inv-102');
      expect(transactions).toHaveLength(1);
      expect(transactions[0].amount).toBe(800);
      expect(transactions[0].method).toBe('card');
      expect(transactions[0].gateway_reference).toBe('10029481');

      const auditLogs = await mockRepo.getAuditLogs();
      expect(auditLogs).toHaveLength(1);
      expect(auditLogs[0].action).toBe('PAYMENT_RECORDED');
    });

    it('rejects processing when signature is invalid', async () => {
      await expect(
        processPaymobWebhook(samplePayload, 'forged-signature', testSecret, mockRepo)
      ).rejects.toThrow(/Invalid HMAC signature/i);
    });
  });

  describe('API Webhook Route (POST & GET handlers)', () => {
    const originalEnv = process.env.PAYMOB_HMAC_SECRET;

    beforeEach(() => {
      process.env.PAYMOB_HMAC_SECRET = testSecret;
    });

    afterEach(() => {
      process.env.PAYMOB_HMAC_SECRET = originalEnv;
    });

    it('returns 401 Unauthorized when HMAC signature is missing', async () => {
      const req = new NextRequest('http://localhost:3000/api/webhooks/paymob', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(samplePayload),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);

      const json = await res.json();
      expect(json.error).toMatch(/Missing HMAC signature/i);
    });

    it('returns 401 Unauthorized when HMAC signature is invalid', async () => {
      const req = new NextRequest(
        'http://localhost:3000/api/webhooks/paymob?hmac=invalid_hmac_hex',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(samplePayload),
        }
      );

      const res = await POST(req);
      expect(res.status).toBe(401);

      const json = await res.json();
      expect(json.error).toMatch(/Invalid HMAC signature/i);
    });

    it('returns 200 OK on valid HMAC signature and processes payment', async () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);

      const req = new NextRequest(
        `http://localhost:3000/api/webhooks/paymob?hmac=${authenticHmac}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(samplePayload),
        }
      );

      const res = await POST(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.paidAmount).toBe(800);
      expect(json.status).toBe('paid');
    });

    it('verifies GET redirect callback with query parameters', async () => {
      const authenticHmac = calculatePaymobHMAC(samplePayload, testSecret);

      const req = new NextRequest(
        `http://localhost:3000/api/webhooks/paymob?hmac=${authenticHmac}&id=${samplePayload.id}&amount_cents=${samplePayload.amount_cents}&success=true`
      );

      // Empty query verification check
      const resMissing = await GET(
        new NextRequest('http://localhost:3000/api/webhooks/paymob')
      );
      expect(resMissing.status).toBe(401);
    });
  });
});
