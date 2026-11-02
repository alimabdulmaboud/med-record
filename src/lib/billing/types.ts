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

export interface PaymobTransactionPayload {
  id: number | string;
  amount_cents: number | string;
  success: boolean | string;
  is_auth: boolean | string;
  is_capture: boolean | string;
  is_standalone_payment: boolean | string;
  is_voided: boolean | string;
  is_refunded: boolean | string;
  is_3d_secure: boolean | string;
  integration_id: number | string;
  profile_id?: number | string;
  has_parent_transaction: boolean | string;
  order: {
    id: number | string;
    created_at?: string;
    delivery_needed?: boolean | string;
    merchant_order_id?: string | null;
    special_description?: string | null;
    items?: Array<{ description?: string; [key: string]: any }>;
    [key: string]: any;
  };
  created_at: string;
  currency: string;
  source_data: {
    pan?: string;
    sub_type?: string;
    type?: string;
    [key: string]: any;
  };
  pending: boolean | string;
  error_occured: boolean | string;
  owner: number | string;
  [key: string]: any;
}

export interface ProcessedPaymentCallback {
  transactionId: string;
  invoiceId: string;
  clinicId?: string;
  amount: number;
  currency: string;
  status: 'completed' | 'failed' | 'pending';
  method: PaymentMethod;
  rawMethod?: string;
  createdAt: string;
  gatewayReference: string;
  pan?: string;
  rawPayload?: any;
}

