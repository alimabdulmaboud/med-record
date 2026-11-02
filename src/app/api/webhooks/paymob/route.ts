import { NextRequest, NextResponse } from 'next/server';
import {
  verifyPaymobHMAC,
  parsePaymobCallback,
  processPaymobWebhook,
  getBillingRepository,
} from '@/lib/billing/paymob-service';

/**
 * Paymob Webhook Handler Route
 * Handles real-time transaction status updates from Paymob payment gateway.
 *
 * Verifies HMAC-SHA512 cryptographic signature, updates invoices atomically,
 * creates transaction ledger entries, and writes audit logs.
 */
export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const hmacFromQuery = url.searchParams.get('hmac');
    const hmacFromHeader =
      req.headers.get('x-paymob-hmac') ||
      req.headers.get('hmac') ||
      req.headers.get('x-hmac');

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON body' },
        { status: 400 }
      );
    }

    const receivedHmac = hmacFromQuery || hmacFromHeader || body?.hmac;

    if (!receivedHmac || typeof receivedHmac !== 'string') {
      return NextResponse.json(
        { error: 'Missing HMAC signature' },
        { status: 401 }
      );
    }

    const hmacSecret = process.env.PAYMOB_HMAC_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'med_paymob_secret_key_2026');

    if (!hmacSecret) {
      console.error('[Paymob Webhook] Missing PAYMOB_HMAC_SECRET in environment');
      return NextResponse.json(
        { error: 'Server configuration error: PAYMOB_HMAC_SECRET not set' },
        { status: 500 }
      );
    }

    const isValid = verifyPaymobHMAC(body, hmacSecret, receivedHmac);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid HMAC signature' },
        { status: 401 }
      );
    }

    const repo = getBillingRepository();
    const processResult = await processPaymobWebhook(body, receivedHmac, hmacSecret, repo);

    return NextResponse.json(
      {
        success: true,
        transactionId: processResult.result?.transaction.gateway_reference,
        invoiceId: processResult.result?.updatedInvoice.id,
        invoiceNumber: processResult.result?.updatedInvoice.invoice_number,
        paidAmount: processResult.result?.updatedInvoice.paid_amount,
        status: processResult.result?.updatedInvoice.status,
        message: processResult.message || 'Payment processed successfully',
      },
      { status: 200 }
    );
  } catch (err: any) {
    if (err.message?.includes('Invalid HMAC signature')) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid HMAC signature' },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: err.message || 'Internal webhook error' },
      { status: 500 }
    );
  }
}

/**
 * Handles Paymob GET redirect callbacks
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const hmac = url.searchParams.get('hmac');

  if (!hmac) {
    return NextResponse.json({ error: 'Missing HMAC signature' }, { status: 401 });
  }

  const hmacSecret = process.env.PAYMOB_HMAC_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'med_paymob_secret_key_2026');

  if (!hmacSecret) {
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // Build simulated payload from query parameters for verification
  const queryObj: Record<string, any> = {};
  url.searchParams.forEach((val, key) => {
    if (key !== 'hmac') queryObj[key] = val;
  });

  const isValid = verifyPaymobHMAC(queryObj, hmacSecret, hmac);
  if (!isValid) {
    return NextResponse.json({ error: 'Unauthorized: Invalid HMAC signature' }, { status: 401 });
  }

  return NextResponse.json({ success: true, message: 'GET callback verified' }, { status: 200 });
}
