import {
  paymentProvider,
  getExpectedAmountInRupees,
  type PaidPlanTier,
  type PaidBillingCycle,
} from '@/lib/payment-provider'
import type { activateSubscription, cancelSubscription } from '@/lib/subscription'

const SUPPORTED_ACTIVATE_EVENTS = new Set([
  'payment.captured',
  'subscription.activated',
  'subscription.charged',
])

const SUPPORTED_REVOKE_EVENTS = new Set([
  'payment.failed',
  'subscription.cancelled',
  'subscription.halted',
  'subscription.expired',
  'refund.created',
])

const processedEventIds = new Set<string>()

export function __resetWebhookIdempotencyForTests() {
  processedEventIds.clear()
}

export async function handleRazorpayWebhook(
  rawBody: string,
  signature: string | null,
  eventIdHeader: string | null,
  deps?: {
    activate?: typeof activateSubscription
    cancel?: typeof cancelSubscription
  }
): Promise<{ status: number; body: Record<string, unknown> }> {
  // 1. Verify signature against raw unparsed body — fail closed
  if (!paymentProvider.verifyWebhookSignature(rawBody, signature)) {
    console.warn('[webhook:razorpay] Rejected request: missing or invalid signature', {
      eventId: eventIdHeader || 'unknown',
    })
    return {
      status: 401,
      body: { error: 'Invalid or missing webhook signature.' },
    }
  }

  let payload: any
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return {
      status: 400,
      body: { error: 'Malformed webhook JSON payload.' },
    }
  }

  const eventType: string = typeof payload?.event === 'string' ? payload.event : ''
  const paymentEntity = payload?.payload?.payment?.entity
  const subscriptionEntity = payload?.payload?.subscription?.entity
  const refundEntity = payload?.payload?.refund?.entity

  const eventId =
    eventIdHeader ||
    payload?.id ||
    `${eventType}:${paymentEntity?.id || subscriptionEntity?.id || refundEntity?.id || ''}`

  // 2. Idempotency check — prevent duplicate processing on Razorpay retries
  if (eventId && processedEventIds.has(eventId)) {
    console.info('[webhook:razorpay] Duplicate event ignored', { eventId, eventType })
    return {
      status: 200,
      body: { received: true, deduplicated: true, eventId },
    }
  }

  // 3. Reject unknown or unsupported event types without modifying entitlements
  if (!SUPPORTED_ACTIVATE_EVENTS.has(eventType) && !SUPPORTED_REVOKE_EVENTS.has(eventType)) {
    console.info('[webhook:razorpay] Unsupported event ignored', { eventId, eventType })
    return {
      status: 200,
      body: { received: true, ignored: true, eventType },
    }
  }

  // 4. Extract and validate trusted server-side metadata
  const notes = paymentEntity?.notes || subscriptionEntity?.notes || {}
  const userId: string | undefined = typeof notes.userId === 'string' ? notes.userId.trim() : undefined
  const planTier: PaidPlanTier | undefined =
    notes.planTier === 'yaaro_pro' || notes.planTier === 'landlord_verified'
      ? notes.planTier
      : undefined
  const billingCycle: PaidBillingCycle =
    notes.billingCycle === 'annual' ? 'annual' : 'monthly'

  if (!userId) {
    console.warn('[webhook:razorpay] Missing userId in verified event notes', { eventId, eventType })
    return {
      status: 400,
      body: { error: 'Missing userId in payment notes.' },
    }
  }

  const doActivate = deps?.activate || (await import('@/lib/subscription')).activateSubscription
  const doCancel = deps?.cancel || (await import('@/lib/subscription')).cancelSubscription

  if (SUPPORTED_ACTIVATE_EVENTS.has(eventType)) {
    if (!planTier) {
      return {
        status: 400,
        body: { error: 'Invalid or missing planTier in payment notes.' },
      }
    }

    if (paymentEntity) {
      if (paymentEntity.status && paymentEntity.status !== 'captured') {
        return {
          status: 400,
          body: { error: 'Payment is not in captured state.' },
        }
      }
      if (paymentEntity.currency && paymentEntity.currency !== 'INR') {
        return {
          status: 400,
          body: { error: 'Unsupported payment currency.' },
        }
      }
      const expectedPaise = getExpectedAmountInRupees(planTier, billingCycle) * 100
      if (typeof paymentEntity.amount === 'number' && paymentEntity.amount < expectedPaise) {
        return {
          status: 400,
          body: { error: 'Captured amount is less than plan price.' },
        }
      }
    }

    const txRef = paymentEntity?.id || subscriptionEntity?.id || eventId
    const res = await doActivate(userId, planTier, billingCycle, txRef)
    if (!res.success) {
      return { status: 500, body: { error: 'Failed to activate subscription.' } }
    }

    if (eventId) processedEventIds.add(eventId)
    console.info('[webhook:razorpay] Entitlement activated', {
      eventId,
      eventType,
      planTier,
      billingCycle,
    })
    return { status: 200, body: { received: true, activated: true, eventId } }
  }

  // Handle revocation / failure / cancellation / refund lifecycle events
  const cancelRes = await doCancel(userId)
  if (!cancelRes.success) {
    return { status: 500, body: { error: 'Failed to revoke subscription.' } }
  }

  if (eventId) processedEventIds.add(eventId)
  console.info('[webhook:razorpay] Entitlement deactivated', { eventId, eventType })
  return { status: 200, body: { received: true, deactivated: true, eventId } }
}
