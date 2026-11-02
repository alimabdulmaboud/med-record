/**
 * Pure Billing & Payment Calculation Engine
 * Pure logic module with zero database side-effects and strict mathematical rounding.
 */

import {
  InvoiceItemInput,
  CalculatedInvoiceItem,
  InvoiceCalculationResult,
  InvoiceStatus,
  PaymentSplitValidation,
} from './types';

/**
 * Rounds a number to exactly 2 decimal places to avoid floating-point inaccuracies.
 */
export function roundToTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates invoice totals, tax, and item amounts.
 *
 * @param items Array of invoice items with description, quantity, and unit price
 * @param discount Monetary discount to subtract from the subtotal (default: 0)
 * @param taxRate Tax rate as a decimal (e.g. 0.14 for 14%) or percentage (e.g. 14) (default: 0)
 * @returns InvoiceCalculationResult containing subtotal, discount, tax, total, and calculated items
 */
export function calculateInvoiceTotal(
  items: InvoiceItemInput[],
  discount: number = 0,
  taxRate: number = 0
): InvoiceCalculationResult {
  if (!Array.isArray(items)) {
    throw new Error('Items must be an array');
  }

  if (typeof discount !== 'number' || isNaN(discount) || discount < 0) {
    throw new Error('Discount cannot be negative');
  }

  if (typeof taxRate !== 'number' || isNaN(taxRate) || taxRate < 0) {
    throw new Error('Tax rate cannot be negative');
  }

  // Normalize tax rate if passed as a whole percentage (e.g. 14 -> 0.14)
  const normalizedTaxRate = taxRate > 1 ? taxRate / 100 : taxRate;

  const calculatedItems: CalculatedInvoiceItem[] = items.map((item, index) => {
    if (!item.description || item.description.trim() === '') {
      throw new Error(`Item at index ${index} must have a non-empty description`);
    }

    if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) {
      throw new Error(`Item "${item.description}" has invalid quantity: must be greater than zero`);
    }

    if (typeof item.unit_price !== 'number' || isNaN(item.unit_price) || item.unit_price < 0) {
      throw new Error(`Item "${item.description}" has invalid unit price: must be non-negative`);
    }

    const total_price = roundToTwo(item.quantity * item.unit_price);

    return {
      item_type: item.item_type || 'consultation',
      description: item.description.trim(),
      quantity: item.quantity,
      unit_price: roundToTwo(item.unit_price),
      total_price,
    };
  });

  const subtotal = roundToTwo(
    calculatedItems.reduce((acc, item) => acc + item.total_price, 0)
  );

  const roundedDiscount = roundToTwo(discount);
  if (roundedDiscount > subtotal) {
    throw new Error(
      `Discount cannot exceed subtotal (discount: ${roundedDiscount}, subtotal: ${subtotal})`
    );
  }

  const taxableAmount = roundToTwo(subtotal - roundedDiscount);
  const tax = roundToTwo(taxableAmount * normalizedTaxRate);
  const total = roundToTwo(taxableAmount + tax);

  return {
    subtotal,
    discount: roundedDiscount,
    taxRate: normalizedTaxRate,
    tax,
    total,
    items: calculatedItems,
  };
}

/**
 * Determines the payment status of an invoice based on total amount and paid amount.
 *
 * @param total The total amount of the invoice
 * @param paidAmount The cumulative paid amount
 * @returns 'unpaid' | 'partially_paid' | 'paid'
 */
export function calculatePaymentStatus(
  total: number,
  paidAmount: number
): 'unpaid' | 'partially_paid' | 'paid' {
  if (
    typeof total !== 'number' ||
    isNaN(total) ||
    typeof paidAmount !== 'number' ||
    isNaN(paidAmount) ||
    total < 0 ||
    paidAmount < 0
  ) {
    throw new Error('Total and paid amount must be non-negative numbers');
  }

  const roundedTotal = roundToTwo(total);
  const roundedPaid = roundToTwo(paidAmount);

  if (roundedTotal === 0) {
    return 'paid';
  }

  if (roundedPaid <= 0) {
    return 'unpaid';
  }

  if (roundedPaid >= roundedTotal - 0.0001) {
    return 'paid';
  }

  return 'partially_paid';
}

/**
 * Validates a payment attempt against the invoice's remaining balance.
 * Prevents overpayment and verifies payment split logic.
 *
 * @param invoiceTotal The total amount of the invoice
 * @param currentPaid The amount already paid on the invoice
 * @param newPaymentAmount The new payment amount being recorded
 * @returns { isValid: boolean; remaining: number; error?: string }
 */
export function validatePaymentSplit(
  invoiceTotal: number,
  currentPaid: number,
  newPaymentAmount: number
): PaymentSplitValidation {
  if (
    typeof invoiceTotal !== 'number' ||
    isNaN(invoiceTotal) ||
    invoiceTotal < 0
  ) {
    return {
      isValid: false,
      remaining: 0,
      error: 'Invoice total must be non-negative',
    };
  }

  if (
    typeof currentPaid !== 'number' ||
    isNaN(currentPaid) ||
    currentPaid < 0
  ) {
    return {
      isValid: false,
      remaining: 0,
      error: 'Current paid amount must be non-negative',
    };
  }

  const remainingBefore = Math.max(0, roundToTwo(invoiceTotal - currentPaid));

  if (
    typeof newPaymentAmount !== 'number' ||
    isNaN(newPaymentAmount) ||
    newPaymentAmount <= 0
  ) {
    return {
      isValid: false,
      remaining: remainingBefore,
      error: 'Payment amount must be greater than zero',
    };
  }

  const roundedPayment = roundToTwo(newPaymentAmount);

  if (roundedPayment > remainingBefore + 0.0001) {
    return {
      isValid: false,
      remaining: remainingBefore,
      error: 'Payment amount exceeds remaining balance',
    };
  }

  const remainingAfter = Math.max(0, roundToTwo(remainingBefore - roundedPayment));

  return {
    isValid: true,
    remaining: remainingAfter,
  };
}
