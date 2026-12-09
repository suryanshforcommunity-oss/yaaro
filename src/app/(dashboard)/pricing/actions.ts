'use server'

import { createClient } from '@/lib/supabase/server'
import {
  getUserSubscription,
  activateSubscription,
  cancelSubscription,
  type PlanTier,
  type BillingCycle,
} from '@/lib/subscription'
import { paymentProvider, type PaidPlanTier, type PaidBillingCycle } from '@/lib/payment-provider'

function isValidPaidPlan(planTier: string): planTier is PaidPlanTier {
  return planTier === 'yaaro_pro' || planTier === 'landlord_verified'
}

function isValidPaidCycle(billingCycle: string): billingCycle is PaidBillingCycle {
  return billingCycle === 'monthly' || billingCycle === 'annual'
}

export async function getSubscriptionOverviewAction() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, subscription: null, message: 'Please sign in.' }
    }

    const sub = await getUserSubscription(user.id)
    return { success: true, subscription: sub }
  } catch (err: any) {
    return { success: false, subscription: null, message: err.message }
  }
}

export async function createSubscriptionOrderAction(
  planTier: PlanTier,
  billingCycle: BillingCycle
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, order: null, message: 'Unauthorized' }
    }

    if (!isValidPaidPlan(planTier) || !isValidPaidCycle(billingCycle)) {
      return { success: false, order: null, message: 'Invalid plan tier or billing cycle.' }
    }

    const order = await paymentProvider.createOrder(user.id, planTier, billingCycle)
    return { success: true, order }
  } catch (err: any) {
    return { success: false, order: null, message: err.message }
  }
}

export async function confirmSubscriptionPaymentAction(
  orderId: string,
  paymentId: string,
  signature: string | undefined,
  planTier: PlanTier,
  billingCycle: BillingCycle
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, message: 'Unauthorized' }
    }

    if (!isValidPaidPlan(planTier) || !isValidPaidCycle(billingCycle)) {
      return { success: false, message: 'Invalid plan tier or billing cycle.' }
    }

    // Verify payment signature and order ownership server-side (fail closed)
    const verification = await paymentProvider.verifyPayment(
      orderId,
      paymentId,
      signature,
      user.id
    )
    if (!verification.success) {
      return { success: false, message: verification.message }
    }

    return await activateSubscription(
      user.id,
      planTier,
      billingCycle,
      verification.transactionId
    )
  } catch (err: any) {
    return { success: false, message: err.message }
  }
}

export async function cancelSubscriptionAction() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, message: 'Unauthorized' }
    }

    return await cancelSubscription(user.id)
  } catch (err: any) {
    return { success: false, message: err.message }
  }
}
