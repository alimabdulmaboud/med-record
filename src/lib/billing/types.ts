/**
 * Billing & Payment Types
 * Multi-clinic SaaS billing schema definitions and calculation contracts
 */

export type PaymentGatewayProvider =
  | 'paymob'
  | 'fawry'
  | 'valu'
  | 'instapay'
  | 'stripe'
  | 'tap'
  | 'geidea';

export type InvoiceStatus =
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'refunded'
  | 'void';

export type InvoiceItemType =
  | 'consultation'
  | 'procedure'
  | 'medication'
  | 'lab'
  | 'service';

export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'paymob'
  | 'fawry'
  | 'valu'
  | 'instapay'
  | 'vodafone_cash'
  | 'other';

export type PaymentTransactionStatus =
  | 'pending'
  | 'completed'
  | 'failed'
  | 'refunded';

export interface ClinicPaymentGateway {
  id: string;
  clinic_id: string;
  provider: PaymentGatewayProvider;
  is_active: boolean;
  api_key_encrypted?: string | null;
  merchant_id?: string | null;
  hmac_secret?: string | null;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
  archived_by?: string | null;
}

export interface Invoice {
  id: string;
  clinic_id: string;
  patient_id: string;
  visit_id?: string | null;
  invoice_number: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid_amount: number;
  status: InvoiceStatus;
  currency: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
  archived_by?: string | null;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  clinic_id: string;
  item_type: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export interface PaymentTransaction {
  id: string;
  invoice_id: string;
  clinic_id: string;
  patient_id: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentTransactionStatus;
  gateway_reference?: string | null;
  notes?: string | null;
  created_at: string;
  recorded_by: string;
}

export interface InvoiceItemInput {
  item_type?: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
}

export interface CalculatedInvoiceItem {
  item_type: InvoiceItemType;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface InvoiceCalculationResult {
  subtotal: number;
  discount: number;
  taxRate: number;
  tax: number;
  total: number;
  items: CalculatedInvoiceItem[];
}

export interface PaymentSplitValidation {
  isValid: boolean;
  remaining: number;
  error?: string;
}
