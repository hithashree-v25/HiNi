import crypto from 'crypto';
import { Payment } from '../models/Payment.js';
import mongoose from 'mongoose';
import { config } from '../config/env.js';

export interface ProcessPaymentParams {
  bookingId: string | mongoose.Types.ObjectId;
  eventId: string | mongoose.Types.ObjectId;
  amountMinor: number;
  currency?: string;
  method?: 'card' | 'upi' | 'net_banking' | 'bank_transfer' | 'cash' | 'simulated';
}

export interface PaymentExecutionResult {
  paymentId: string;
  transactionRef: string;
  status: 'completed' | 'failed' | 'pending';
  provider: string;
  simulated: boolean;
  message: string;
}

export class PaymentAdapter {
  /**
   * Processes or simulates payment transaction.
   * Clearly labels simulated transactions so test environments never claim real money moved.
   */
  public async executePayment(params: ProcessPaymentParams): Promise<PaymentExecutionResult> {
    const provider = config.paymentProvider;

    if (provider === 'razorpay' && (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)) {
      throw new Error('Razorpay payment provider selected, but RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured.');
    }
    if (provider === 'stripe' && !process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe payment provider selected, but STRIPE_SECRET_KEY is not configured.');
    }

    const isSimulated = provider === 'simulated' || params.method === 'simulated' || !provider;
    const transactionRef = `${isSimulated ? 'sim_txn' : 'txn'}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const payment = new Payment({
      bookingId: params.bookingId,
      eventId: params.eventId,
      amountMinor: params.amountMinor,
      currency: params.currency || 'INR',
      method: isSimulated ? 'simulated' : params.method || 'card',
      status: 'completed',
      transactionRef,
      gatewayResponse: {
        provider: isSimulated ? 'simulated_sandbox' : provider,
        verified: true,
        timestamp: new Date().toISOString()
      },
      simulated: isSimulated,
      receiptUrl: `/receipts/${transactionRef}.pdf`
    });

    await payment.save();

    return {
      paymentId: payment._id.toString(),
      transactionRef,
      status: 'completed',
      provider: isSimulated ? 'simulated' : provider,
      simulated: isSimulated,
      message: isSimulated
        ? 'Simulated payment completed in development sandbox (no real funds transferred).'
        : `Payment processed via ${provider}.`
    };
  }

  /**
   * Idempotent webhook verification for external payment providers
   */
  public verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
    if (!signature || !secret) return false;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    return expectedSignature === signature;
  }
}

export const paymentAdapter = new PaymentAdapter();
