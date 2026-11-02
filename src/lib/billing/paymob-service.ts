/**
 * Paymob & Regional Payment Gateway Service
 * Pure cryptographic verification with timing-safe HMAC-SHA512 comparison,
 * callback payload parsing, and transaction lifecycle processing.
 */

import crypto from 'crypto';
import {
  PaymobTransactionPayload,
  ProcessedPaymentCallback,
  PaymentMethod,
  Invoice,
  PaymentTransaction,
} from './types';
import {
  roundToTwo,
  calculatePaymentStatus,
  validatePaymentSplit,
} from './payment-service';

/**
 * Standard Paymob transaction fields in exact canonical/alphabetical order
 * required for HMAC-SHA512 signature computation.
 */
export const PAYMOB_HMAC_CANONICAL_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

/**
 * Unwraps outer envelope if payload is wrapped in { type: 'TRANSACTION', obj: { ... } }
 */
export function getPaymobTransactionObj(payload: any): any {
  if (payload && typeof payload === 'object' && payload.obj && typeof payload.obj === 'object') {
    return payload.obj;
  }
  return payload;
}

/**
 * Extracts and canonicalizes an individual field value for HMAC concatenation.
 */
export function extractPaymobFieldValue(obj: any, key: string): string {
  if (!obj || typeof obj !== 'object') {
    return '';
  }

  let val: any;
  if (key === 'order.id') {
    val = obj.order?.id ?? obj['order.id'];
  } else if (key === 'source_data.pan') {
    val = obj.source_data?.pan ?? obj['source_data.pan'];
  } else if (key === 'source_data.sub_type') {
    val = obj.source_data?.sub_type ?? obj['source_data.sub_type'];
  } else if (key === 'source_data.type') {
    val = obj.source_data?.type ?? obj['source_data.type'];
  } else {
    val = obj[key];
  }

  if (val === undefined || val === null) {
    return '';
  }
  if (typeof val === 'boolean') {
    return val ? 'true' : 'false';
  }
  return String(val);
}

/**
 * Concatenates standard Paymob transaction fields into canonical string.
 */
export function buildPaymobConcatenatedString(payload: any): string {
  const target = getPaymobTransactionObj(payload);
  return PAYMOB_HMAC_CANONICAL_FIELDS.map((field) =>
    extractPaymobFieldValue(target, field)
  ).join('');
}

/**
 * Calculates HMAC-SHA512 digest for a Paymob transaction payload using the specified secret.
 */
export function calculatePaymobHMAC(payload: any, hmacSecret: string): string {
  if (!hmacSecret || typeof hmacSecret !== 'string') {
    throw new Error('HMAC secret is required');
  }
  const concatenated = buildPaymobConcatenatedString(payload);
  return crypto
    .createHmac('sha512', hmacSecret)
    .update(concatenated, 'utf-8')
    .digest('hex');
}

/**
 * Cryptographically verifies Paymob HMAC-SHA512 signature using constant-time comparison.
 * Returns false on missing inputs, wrong lengths, or signature mismatches.
 */
export function verifyPaymobHMAC(
  payload: any,
  hmacSecret: string,
  receivedHmac: string
): boolean {
  if (!payload || !hmacSecret || !receivedHmac || typeof receivedHmac !== 'string') {
    return false;
  }

  try {
    const calculated = calculatePaymobHMAC(payload, hmacSecret);
    const calcBuf = Buffer.from(calculated.toLowerCase(), 'utf-8');
    const recvBuf = Buffer.from(receivedHmac.trim().toLowerCase(), 'utf-8');

    if (calcBuf.length !== recvBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(calcBuf, recvBuf);
  } catch {
    return false;
  }
}

/**
 * Normalizes Paymob callback payload into typed ProcessedPaymentCallback.
 */
export function parsePaymobCallback(payload: any): ProcessedPaymentCallback {
  const target = getPaymobTransactionObj(payload);
  if (!target || typeof target !== 'object') {
    throw new Error('Invalid Paymob payload: expected object');
  }

  const transactionId = String(target.id ?? '');
  const amountCents = Number(target.amount_cents) || 0;
  const amount = roundToTwo(amountCents / 100);
  const currency = String(target.currency || 'EGP');

  const isSuccess = target.success === true || target.success === 'true';
  const isPending = target.pending === true || target.pending === 'true';
  const status: 'completed' | 'failed' | 'pending' = isSuccess
    ? 'completed'
    : isPending
    ? 'pending'
    : 'failed';

  const rawType = String(target.source_data?.type || '').toLowerCase();
  const rawSubType = String(target.source_data?.sub_type || '').toLowerCase();

  let method: PaymentMethod = 'paymob';
  if (rawSubType.includes('valu') || rawType.includes('valu')) {
    method = 'valu';
  } else if (rawSubType.includes('fawry') || rawType.includes('fawry')) {
    method = 'fawry';
  } else if (
    rawSubType.includes('vodafone') ||
    rawType.includes('vodafone') ||
    rawSubType.includes('wallet')
  ) {
    method = 'vodafone_cash';
  } else if (rawSubType.includes('instapay') || rawType.includes('instapay')) {
    method = 'instapay';
  } else if (
    rawType.includes('card') ||
    rawSubType.includes('card') ||
    rawSubType.includes('mastercard') ||
    rawSubType.includes('visa')
  ) {
    method = 'card';
  }

  const invoiceId = String(
    target.order?.merchant_order_id ??
      target.merchant_order_id ??
      target.order?.special_description ??
      target.special_description ??
      (typeof target.order?.delivery_needed === 'string' ? target.order.delivery_needed : '') ??
      target.order?.id ??
      ''
  ).trim();

  const clinicId =
    target.order?.items?.[0]?.description?.match(/clinic:([a-zA-Z0-9_-]+)/)?.[1] ||
    target.clinic_id ||
    target.order?.clinic_id ||
    undefined;

  return {
    transactionId,
    invoiceId,
    clinicId,
    amount,
    currency,
    status,
    method,
    rawMethod: target.source_data?.sub_type || target.source_data?.type,
    createdAt: target.created_at || new Date().toISOString(),
    gatewayReference: transactionId,
    pan: target.source_data?.pan,
    rawPayload: payload,
  };
}

/**
 * Audit log entry interface
 */
export interface BillingAuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  actorId: string;
  timestamp: string;
  details: Record<string, any>;
}

/**
 * Result of recording a payment against an invoice
 */
export interface ProcessPaymentResult {
  updatedInvoice: Invoice;
  transaction: PaymentTransaction;
  auditEntry: BillingAuditEntry;
}

/**
 * Pure function: Applies a verified payment to an invoice, validating against overpayment,
 * calculating new payment status, and generating transaction and audit records.
 */
export function applyPaymentToInvoice(
  invoice: Invoice,
  amount: number,
  options?: {
    method?: PaymentMethod;
    gatewayReference?: string;
    recordedBy?: string;
    notes?: string;
  }
): ProcessPaymentResult {
  const validation = validatePaymentSplit(invoice.total, invoice.paid_amount, amount);
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid payment amount');
  }

  const newPaidAmount = roundToTwo(invoice.paid_amount + amount);
  const newStatus = calculatePaymentStatus(invoice.total, newPaidAmount);
  const now = new Date().toISOString();

  const updatedInvoice: Invoice = {
    ...invoice,
    paid_amount: newPaidAmount,
    status: newStatus,
    updated_at: now,
  };

  const transaction: PaymentTransaction = {
    id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    invoice_id: invoice.id,
    clinic_id: invoice.clinic_id,
    patient_id: invoice.patient_id,
    amount: roundToTwo(amount),
    method: options?.method || 'paymob',
    status: 'completed',
    gateway_reference: options?.gatewayReference || null,
    notes: options?.notes || null,
    created_at: now,
    recorded_by: options?.recordedBy || 'system-webhook',
  };

  const auditEntry: BillingAuditEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    action: 'PAYMENT_RECORDED',
    entity: 'invoices',
    entityId: invoice.id,
    actorId: options?.recordedBy || 'system-webhook',
    timestamp: now,
    details: {
      invoiceNumber: invoice.invoice_number,
      paymentAmount: roundToTwo(amount),
      previousPaidAmount: invoice.paid_amount,
      newPaidAmount,
      previousStatus: invoice.status,
      newStatus,
      method: options?.method || 'paymob',
      gatewayReference: options?.gatewayReference,
    },
  };

  return { updatedInvoice, transaction, auditEntry };
}

/**
 * Interface for Billing Repository
 */
export interface IBillingRepository {
  findInvoiceById(id: string): Promise<Invoice | null>;
  findInvoiceByNumber(number: string): Promise<Invoice | null>;
  findInvoicesByPatientId(patientId: string): Promise<Invoice[]>;
  saveInvoice(invoice: Invoice): Promise<Invoice>;
  saveTransaction(transaction: PaymentTransaction): Promise<PaymentTransaction>;
  logAudit(audit: BillingAuditEntry): Promise<void>;
  getTransactionsForInvoice(invoiceId: string): Promise<PaymentTransaction[]>;
  getAuditLogs(): Promise<BillingAuditEntry[]>;
}

/**
 * In-memory Billing Repository for standalone execution and isolated unit testing.
 */
export class InMemoryBillingRepository implements IBillingRepository {
  private invoices: Map<string, Invoice> = new Map();
  private transactions: Map<string, PaymentTransaction> = new Map();
  private auditLogs: BillingAuditEntry[] = [];

  constructor() {
    this.seedDefaultInvoices();
  }

  private seedDefaultInvoices() {
    const now = new Date().toISOString();
    const seeds: Invoice[] = [
      {
        id: 'inv-101',
        clinic_id: 'clinic-1',
        patient_id: 'pat-1',
        invoice_number: 'INV-2026-101',
        subtotal: 500,
        discount: 0,
        tax: 0,
        total: 500,
        paid_amount: 500,
        status: 'paid',
        currency: 'EGP',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'inv-102',
        clinic_id: 'clinic-1',
        patient_id: 'pat-2',
        invoice_number: 'INV-2026-102',
        subtotal: 800,
        discount: 0,
        tax: 0,
        total: 800,
        paid_amount: 0,
        status: 'unpaid',
        currency: 'EGP',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'inv-103',
        clinic_id: 'clinic-1',
        patient_id: 'pat-3',
        invoice_number: 'INV-2026-103',
        subtotal: 600,
        discount: 0,
        tax: 0,
        total: 600,
        paid_amount: 600,
        status: 'paid',
        currency: 'EGP',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'inv-104',
        clinic_id: 'clinic-1',
        patient_id: 'pat-4',
        invoice_number: 'INV-2026-104',
        subtotal: 750,
        discount: 0,
        tax: 0,
        total: 750,
        paid_amount: 0,
        status: 'unpaid',
        currency: 'EGP',
        created_at: now,
        updated_at: now,
      },
      {
        id: 'inv-105',
        clinic_id: 'clinic-1',
        patient_id: 'pat-5',
        invoice_number: 'INV-2026-105',
        subtotal: 450,
        discount: 0,
        tax: 0,
        total: 450,
        paid_amount: 450,
        status: 'paid',
        currency: 'EGP',
        created_at: now,
        updated_at: now,
      },
    ];

    for (const inv of seeds) {
      this.invoices.set(inv.id, inv);
    }
  }

  async findInvoiceById(id: string): Promise<Invoice | null> {
    return this.invoices.get(id) || null;
  }

  async findInvoiceByNumber(number: string): Promise<Invoice | null> {
    for (const inv of this.invoices.values()) {
      if (inv.invoice_number === number) return inv;
    }
    return null;
  }

  async findInvoicesByPatientId(patientId: string): Promise<Invoice[]> {
    return Array.from(this.invoices.values()).filter(
      (inv) => inv.patient_id === patientId
    );
  }

  async saveInvoice(invoice: Invoice): Promise<Invoice> {
    const updated = { ...invoice, updated_at: new Date().toISOString() };
    this.invoices.set(invoice.id, updated);
    return updated;
  }

  async saveTransaction(transaction: PaymentTransaction): Promise<PaymentTransaction> {
    this.transactions.set(transaction.id, transaction);
    return transaction;
  }

  async logAudit(audit: BillingAuditEntry): Promise<void> {
    this.auditLogs.push(audit);
  }

  async getTransactionsForInvoice(invoiceId: string): Promise<PaymentTransaction[]> {
    return Array.from(this.transactions.values()).filter(
      (t) => t.invoice_id === invoiceId
    );
  }

  async getAuditLogs(): Promise<BillingAuditEntry[]> {
    return [...this.auditLogs];
  }

  reset(): void {
    this.invoices.clear();
    this.transactions.clear();
    this.auditLogs = [];
    this.seedDefaultInvoices();
  }
}

let defaultRepository: IBillingRepository = new InMemoryBillingRepository();

export function getBillingRepository(): IBillingRepository {
  return defaultRepository;
}

export function setBillingRepository(repo: IBillingRepository): void {
  defaultRepository = repo;
}

/**
 * Processes a verified Paymob webhook callback against the billing repository.
 */
export async function processPaymobWebhook(
  payload: any,
  receivedHmac: string,
  hmacSecret: string,
  repo: IBillingRepository = getBillingRepository()
): Promise<{ success: boolean; result?: ProcessPaymentResult; message?: string }> {
  const isValid = verifyPaymobHMAC(payload, hmacSecret, receivedHmac);
  if (!isValid) {
    throw new Error('Unauthorized: Invalid HMAC signature');
  }

  const parsed = parsePaymobCallback(payload);

  if (parsed.status !== 'completed') {
    return {
      success: true,
      message: `Transaction ${parsed.transactionId} acknowledged with status ${parsed.status}`,
    };
  }

  // Look up invoice by ID or invoice number
  let invoice = await repo.findInvoiceById(parsed.invoiceId);
  if (!invoice) {
    invoice = await repo.findInvoiceByNumber(parsed.invoiceId);
  }

  if (!invoice) {
    // If invoice not found, create a synthesized one for this transaction
    invoice = {
      id: parsed.invoiceId || `inv-${parsed.transactionId}`,
      clinic_id: parsed.clinicId || 'clinic-1',
      patient_id: 'pat-unknown',
      invoice_number: parsed.invoiceId || `INV-${parsed.transactionId}`,
      subtotal: parsed.amount,
      discount: 0,
      tax: 0,
      total: parsed.amount,
      paid_amount: 0,
      status: 'unpaid',
      currency: parsed.currency || 'EGP',
      created_at: parsed.createdAt,
      updated_at: parsed.createdAt,
    };
  }

  const result = applyPaymentToInvoice(invoice, parsed.amount, {
    method: parsed.method,
    gatewayReference: parsed.gatewayReference,
    recordedBy: 'paymob-webhook',
    notes: `Paymob transaction #${parsed.transactionId} (${parsed.rawMethod || 'online'})`,
  });

  await repo.saveInvoice(result.updatedInvoice);
  await repo.saveTransaction(result.transaction);
  await repo.logAudit(result.auditEntry);

  return { success: true, result };
}
