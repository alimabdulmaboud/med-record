import { describe, it, expect } from 'vitest';
import {
  calculateInvoiceTotal,
  calculatePaymentStatus,
  validatePaymentSplit,
  roundToTwo,
} from '@/lib/billing/payment-service';
import { InvoiceItemInput } from '@/lib/billing/types';

describe('Billing Payment Service', () => {
  describe('calculateInvoiceTotal', () => {
    it('calculates totals with consultation (500 EGP) + procedure (300 EGP) - 50 EGP discount', () => {
      const items: InvoiceItemInput[] = [
        {
          item_type: 'consultation',
          description: 'كشف استشاري (Consultation)',
          quantity: 1,
          unit_price: 500,
        },
        {
          item_type: 'procedure',
          description: 'جلسة تنفس أو علاجية (Procedure)',
          quantity: 1,
          unit_price: 300,
        },
      ];

      const result = calculateInvoiceTotal(items, 50, 0);

      expect(result.subtotal).toBe(800);
      expect(result.discount).toBe(50);
      expect(result.tax).toBe(0);
      expect(result.total).toBe(750);
      expect(result.items).toHaveLength(2);
      expect(result.items[0].total_price).toBe(500);
      expect(result.items[1].total_price).toBe(300);
    });

    it('calculates multi-quantity items and tax correctly', () => {
      const items: InvoiceItemInput[] = [
        {
          description: 'Medication',
          item_type: 'medication',
          quantity: 2,
          unit_price: 150,
        },
        {
          description: 'Lab test',
          item_type: 'lab',
          quantity: 1,
          unit_price: 200,
        },
      ];

      // Subtotal = 300 + 200 = 500
      // Discount = 100 -> Taxable = 400
      // Tax rate = 14% -> Tax = 56
      // Total = 456
      const result = calculateInvoiceTotal(items, 100, 0.14);

      expect(result.subtotal).toBe(500);
      expect(result.discount).toBe(100);
      expect(result.tax).toBe(56);
      expect(result.total).toBe(456);
      expect(result.taxRate).toBe(0.14);
    });

    it('handles tax rate passed as a percentage (e.g. 14 instead of 0.14)', () => {
      const items: InvoiceItemInput[] = [
        {
          description: 'Service',
          quantity: 1,
          unit_price: 100,
        },
      ];

      const result = calculateInvoiceTotal(items, 0, 14);
      expect(result.taxRate).toBe(0.14);
      expect(result.tax).toBe(14);
      expect(result.total).toBe(114);
    });

    it('defaults item_type to consultation when omitted', () => {
      const items: InvoiceItemInput[] = [
        {
          description: 'General visit',
          quantity: 1,
          unit_price: 200,
        },
      ];

      const result = calculateInvoiceTotal(items);
      expect(result.items[0].item_type).toBe('consultation');
      expect(result.subtotal).toBe(200);
      expect(result.total).toBe(200);
      expect(result.discount).toBe(0);
      expect(result.tax).toBe(0);
    });

    it('handles empty items array', () => {
      const result = calculateInvoiceTotal([]);
      expect(result.subtotal).toBe(0);
      expect(result.total).toBe(0);
      expect(result.items).toHaveLength(0);
    });

    it('rejects negative discount with error', () => {
      const items: InvoiceItemInput[] = [
        { description: 'Visit', quantity: 1, unit_price: 100 },
      ];

      expect(() => calculateInvoiceTotal(items, -10)).toThrow(
        /Discount cannot be negative/i
      );
    });

    it('rejects discount exceeding subtotal', () => {
      const items: InvoiceItemInput[] = [
        { description: 'Visit', quantity: 1, unit_price: 100 },
      ];

      expect(() => calculateInvoiceTotal(items, 150)).toThrow(
        /Discount cannot exceed subtotal/i
      );
    });

    it('rejects negative unit price', () => {
      const items: InvoiceItemInput[] = [
        { description: 'Visit', quantity: 1, unit_price: -50 },
      ];

      expect(() => calculateInvoiceTotal(items)).toThrow(
        /invalid unit price/i
      );
    });

    it('rejects non-positive quantity', () => {
      const items: InvoiceItemInput[] = [
        { description: 'Visit', quantity: 0, unit_price: 50 },
      ];

      expect(() => calculateInvoiceTotal(items)).toThrow(
        /invalid quantity/i
      );
    });

    it('rejects empty description', () => {
      const items: InvoiceItemInput[] = [
        { description: '   ', quantity: 1, unit_price: 50 },
      ];

      expect(() => calculateInvoiceTotal(items)).toThrow(
        /non-empty description/i
      );
    });

    it('rejects negative tax rate', () => {
      const items: InvoiceItemInput[] = [
        { description: 'Visit', quantity: 1, unit_price: 100 },
      ];

      expect(() => calculateInvoiceTotal(items, 0, -0.05)).toThrow(
        /Tax rate cannot be negative/i
      );
    });
  });

  describe('calculatePaymentStatus', () => {
    it('returns unpaid when paid amount is 0', () => {
      expect(calculatePaymentStatus(800, 0)).toBe('unpaid');
    });

    it('returns partially_paid when paid amount is less than total', () => {
      expect(calculatePaymentStatus(800, 300)).toBe('partially_paid');
    });

    it('returns paid when paid amount equals total', () => {
      expect(calculatePaymentStatus(800, 800)).toBe('paid');
    });

    it('returns paid when total is 0', () => {
      expect(calculatePaymentStatus(0, 0)).toBe('paid');
    });

    it('returns paid when paid amount is greater than total', () => {
      expect(calculatePaymentStatus(800, 850)).toBe('paid');
    });

    it('throws error for negative total or paid amount', () => {
      expect(() => calculatePaymentStatus(-100, 50)).toThrow(
        /non-negative numbers/i
      );
      expect(() => calculatePaymentStatus(100, -50)).toThrow(
        /non-negative numbers/i
      );
    });
  });

  describe('validatePaymentSplit', () => {
    it('validates 800 EGP invoice paid 300 EGP cash -> partially_paid, remaining 500 EGP', () => {
      const invoiceTotal = 800;
      const currentPaid = 0;
      const newPayment = 300;

      const split = validatePaymentSplit(invoiceTotal, currentPaid, newPayment);
      expect(split.isValid).toBe(true);
      expect(split.remaining).toBe(500);
      expect(split.error).toBeUndefined();

      const newStatus = calculatePaymentStatus(invoiceTotal, currentPaid + newPayment);
      expect(newStatus).toBe('partially_paid');
    });

    it('validates second payment of 500 EGP via Paymob -> paid, remaining 0', () => {
      const invoiceTotal = 800;
      const currentPaid = 300; // previously paid
      const newPayment = 500;

      const split = validatePaymentSplit(invoiceTotal, currentPaid, newPayment);
      expect(split.isValid).toBe(true);
      expect(split.remaining).toBe(0);
      expect(split.error).toBeUndefined();

      const newStatus = calculatePaymentStatus(invoiceTotal, currentPaid + newPayment);
      expect(newStatus).toBe('paid');
    });

    it('overpayment guard: rejects payment of 600 EGP on 500 EGP remaining balance', () => {
      const invoiceTotal = 800;
      const currentPaid = 300;
      const newPayment = 600;

      const split = validatePaymentSplit(invoiceTotal, currentPaid, newPayment);
      expect(split.isValid).toBe(false);
      expect(split.remaining).toBe(500); // remains 500
      expect(split.error).toMatch(/exceeds remaining balance/i);
    });

    it('rejects zero or negative payment amounts', () => {
      const zeroSplit = validatePaymentSplit(800, 300, 0);
      expect(zeroSplit.isValid).toBe(false);
      expect(zeroSplit.error).toMatch(/greater than zero/i);

      const negSplit = validatePaymentSplit(800, 300, -50);
      expect(negSplit.isValid).toBe(false);
      expect(negSplit.error).toMatch(/greater than zero/i);
    });

    it('rejects negative invoice total or current paid', () => {
      const negInvoice = validatePaymentSplit(-100, 0, 50);
      expect(negInvoice.isValid).toBe(false);
      expect(negInvoice.error).toMatch(/must be non-negative/i);

      const negPaid = validatePaymentSplit(100, -10, 50);
      expect(negPaid.isValid).toBe(false);
      expect(negPaid.error).toMatch(/must be non-negative/i);
    });

    it('handles floating point currency calculations precisely', () => {
      const split = validatePaymentSplit(99.99, 33.33, 66.66);
      expect(split.isValid).toBe(true);
      expect(split.remaining).toBe(0);
    });
  });

  describe('roundToTwo helper', () => {
    it('accurately rounds numbers to 2 decimal places', () => {
      expect(roundToTwo(10.555)).toBe(10.56);
      expect(roundToTwo(10.554)).toBe(10.55);
      expect(roundToTwo(10.5)).toBe(10.5);
      expect(roundToTwo(10)).toBe(10);
      expect(roundToTwo(0.1 + 0.2)).toBe(0.3);
    });
  });
});
