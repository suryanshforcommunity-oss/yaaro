import crypto from 'crypto'
import { isProductionEnvironment } from '@/lib/env-guard'

/**
 * YAARO Payment Provider Abstraction
 * Enforces fail-closed HMAC-SHA256 signature verification for Razorpay payments
 * and webhooks. Mock/test-mode checkout is strictly disabled in production
 * and requires explicit ALLOW_MOCK_PAYMENTS=true in non-production environments.
 */

export type PaidPlanTier = 'yaaro_pro' | 'landlord_verified'
export type PaidBillingCycle = 'monthly' | 'annual'

export interface PaymentOrder {
  orderId: string
  amount: number // in INR (rupees)
  currency: string
  planTier: PaidPlanTier
  billingCycle: PaidBillingCycle
  provider: 'razorpay' | 'mock'
  keyId?: string
}

export interface PaymentVerificationResult {
  success: boolean
  transactionId: string
  subscriptionId?: string
  message: string
}

export interface PaymentProvider {
  createOrder(
    userId: string,
    planTier: PaidPlanTier,
    billingCycle: PaidBillingCycle
  ): Promise<PaymentOrder>
  verifyPayment(
    orderId: string,
    paymentId: string,
    signature?: string,
    expectedUserId?: string
  ): Promise<PaymentVerificationResult>
  verifyWebhookSignature(rawBody: string, signature: string | null): boolean
  cancelSubscription(subscriptionId: string): Promise<boolean>
}

export function getExpectedAmountInRupees(
  planTier: PaidPlanTier,
  billingCycle: PaidBillingCycle
): number {
  if (planTier === 'yaaro_pro') {
    return billingCycle === 'annual' ? 3999 : 499
  }
  return billingCycle === 'annual' ? 7999 : 999
}

export function timingSafeHexEqual(expectedHex: string, actualHex: string): boolean {
  if (!expectedHex || !actualHex) return false
  const a = Buffer.from(expectedHex, 'utf8')
  const b = Buffer.from(actualHex, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export class RazorpayPaymentProvider implements PaymentProvider {
  private get keyId(): string {
    return process.env.RAZORPAY_KEY_ID?.trim() || ''
  }

  private get keySecret(): string {
    return process.env.RAZORPAY_KEY_SECRET?.trim() || ''
  }

  private get webhookSecret(): string {
    return process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || ''
  }

  public get isConfigured(): boolean {
    return !!(
      this.keyId &&
      this.keySecret &&
      !this.keyId.includes('placeholder') &&
      !this.keySecret.includes('placeholder')
    )
  }

  private isMockAllowed(): boolean {
    return !isProductionEnvironment() && process.env.ALLOW_MOCK_PAYMENTS === 'true'
  }

  async createOrder(
    userId: string,
    planTier: PaidPlanTier,
    billingCycle: PaidBillingCycle
  ): Promise<PaymentOrder> {
    if (!userId) {
      throw new Error('Authenticated userId is required to create a payment order.')
    }

    const amountInRupees = getExpectedAmountInRupees(planTier, billingCycle)

    if (this.isConfigured) {
      const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: amountInRupees * 100, // paise
          currency: 'INR',
          receipt: `yaaro_${userId.slice(0, 8)}_${Date.now()}`,
          notes: { userId, planTier, billingCycle },
        }),
      })

      const data = await res.json()
      if (!res.ok || !data?.id) {
        throw new Error('Failed to create Razorpay order.')
      }

      return {
        orderId: data.id,
        amount: amountInRupees,
        currency: 'INR',
        planTier,
        billingCycle,
        provider: 'razorpay',
        keyId: this.keyId,
      }
    }

    if (!this.isMockAllowed()) {
      throw new Error(
        'Payment gateway is not configured. Live or test Razorpay credentials are required.'
      )
    }

    const mockOrderId = `order_yaaro_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
    return {
      orderId: mockOrderId,
      amount: amountInRupees,
      currency: 'INR',
      planTier,
      billingCycle,
      provider: 'mock',
      keyId: 'rzp_test_yaaro_sandbox',
    }
  }

  async verifyPayment(
    orderId: string,
    paymentId: string,
    signature?: string,
    expectedUserId?: string
  ): Promise<PaymentVerificationResult> {
    if (!orderId || !paymentId || !signature) {
      return {
        success: false,
        transactionId: '',
        message: 'Missing orderId, paymentId, or payment signature.',
      }
    }

    if (!this.isConfigured) {
      return {
        success: false,
        transactionId: '',
        message: 'Payment gateway secret is not configured. Cannot verify payment.',
      }
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    if (!timingSafeHexEqual(expectedSignature, signature.trim())) {
      return {
        success: false,
        transactionId: '',
        message: 'Invalid payment signature.',
      }
    }

    // Verify order ownership & status against Razorpay when expectedUserId is provided
    if (expectedUserId) {
      try {
        const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')
        const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
          headers: { Authorization: `Basic ${authHeader}` },
        })
        if (!orderRes.ok) {
          return {
            success: false,
            transactionId: '',
            message: 'Unable to verify order details with payment provider.',
          }
        }
        const orderData = await orderRes.json()
        const orderOwner = orderData?.notes?.userId
        if (!orderOwner || orderOwner !== expectedUserId) {
          return {
            success: false,
            transactionId: '',
            message: 'Order ownership mismatch.',
          }
        }
      } catch {
        return {
          success: false,
          transactionId: '',
          message: 'Payment order verification failed.',
        }
      }
    }

    return {
      success: true,
      transactionId: paymentId,
      message: 'Razorpay signature verified successfully.',
    }
  }

  verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
    if (!rawBody || !signature || !this.webhookSecret || this.webhookSecret.includes('placeholder')) {
      return false
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(rawBody, 'utf8')
      .digest('hex')

    return timingSafeHexEqual(expectedSignature, signature.trim())
  }

  async cancelSubscription(_subscriptionId: string): Promise<boolean> {
    return true
  }
}

export const paymentProvider = new RazorpayPaymentProvider()
