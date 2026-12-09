import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { RazorpayPaymentProvider } from '../src/lib/payment-provider.ts'
import {
  handleRazorpayWebhook,
  __resetWebhookIdempotencyForTests,
} from '../src/lib/razorpay-webhook.ts'
import { assertSafeServerEnvironment } from '../src/lib/env-guard.ts'
import {
  assertConversationParticipant,
  assertRentAgreementAccess,
  advanceMutualConfirmation,
  buildWhatsAppChatUrl,
} from '../src/lib/chat-security.ts'

function signBody(body, secret) {
  return crypto.createHmac('sha256', secret).update(body, 'utf8').digest('hex')
}

function withEnv(vars, fn) {
  const prev = {}
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k]
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(prev)) {
        if (v === undefined) delete process.env[k]
        else process.env[k] = v
      }
    })
}

// ============================================================================
// PROMPT 1: PAYMENT WEBHOOK AUTHENTICITY, REPLAY, & ENTITLEMENT TESTS
// ============================================================================

test('Prompt 1: Valid signed payment.captured webhook upgrades intended synthetic user', async () => {
  __resetWebhookIdempotencyForTests()
  const webhookSecret = 'whsec_test_only_12345'
  const activatedCalls = []

  await withEnv({ RAZORPAY_WEBHOOK_SECRET: webhookSecret }, async () => {
    const payload = JSON.stringify({
      id: 'evt_test_001',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_001',
            status: 'captured',
            currency: 'INR',
            amount: 49900,
            notes: {
              userId: 'user_synthetic_a',
              planTier: 'yaaro_pro',
              billingCycle: 'monthly',
            },
          },
        },
      },
    })

    const sig = signBody(payload, webhookSecret)
    const res = await handleRazorpayWebhook(payload, sig, 'evt_test_001', {
      activate: async (userId, planTier, billingCycle, txRef) => {
        activatedCalls.push({ userId, planTier, billingCycle, txRef })
        return { success: true, message: 'ok' }
      },
      cancel: async () => ({ success: true, message: 'ok' }),
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.activated, true)
    assert.equal(activatedCalls.length, 1)
    assert.deepEqual(activatedCalls[0], {
      userId: 'user_synthetic_a',
      planTier: 'yaaro_pro',
      billingCycle: 'monthly',
      txRef: 'pay_test_001',
    })
  })
})

test('Prompt 1: Missing signature, invalid signature, modified body, and forged JSON are rejected', async () => {
  __resetWebhookIdempotencyForTests()
  const webhookSecret = 'whsec_test_only_12345'
  let activateCount = 0

  await withEnv({ RAZORPAY_WEBHOOK_SECRET: webhookSecret }, async () => {
    const validPayload = JSON.stringify({
      id: 'evt_test_002',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_002',
            status: 'captured',
            currency: 'INR',
            amount: 399900,
            notes: { userId: 'user_synthetic_a', planTier: 'yaaro_pro', billingCycle: 'annual' },
          },
        },
      },
    })
    const validSig = signBody(validPayload, webhookSecret)
    const deps = {
      activate: async () => {
        activateCount++
        return { success: true, message: 'ok' }
      },
      cancel: async () => ({ success: true, message: 'ok' }),
    }

    const missingRes = await handleRazorpayWebhook(validPayload, null, 'evt_test_002', deps)
    assert.equal(missingRes.status, 401)

    const badSigRes = await handleRazorpayWebhook(validPayload, '0000deadbeef', 'evt_test_002', deps)
    assert.equal(badSigRes.status, 401)

    const tamperedBody = validPayload.replace('user_synthetic_a', 'user_attacker_b')
    const tamperedRes = await handleRazorpayWebhook(tamperedBody, validSig, 'evt_test_002', deps)
    assert.equal(tamperedRes.status, 401)

    const forgedRes = await handleRazorpayWebhook('{"isPaid":true}', 'forged', null, deps)
    assert.equal(forgedRes.status, 401)

    assert.equal(activateCount, 0)
  })
})

test('Prompt 1: Unknown/unsupported events do not grant access', async () => {
  __resetWebhookIdempotencyForTests()
  const webhookSecret = 'whsec_test_only_12345'
  let activateCount = 0

  await withEnv({ RAZORPAY_WEBHOOK_SECRET: webhookSecret }, async () => {
    const payload = JSON.stringify({
      id: 'evt_unknown_003',
      event: 'customer.created',
      payload: {
        payment: {
          entity: {
            notes: { userId: 'user_synthetic_a', planTier: 'yaaro_pro', billingCycle: 'annual' },
          },
        },
      },
    })
    const sig = signBody(payload, webhookSecret)
    const res = await handleRazorpayWebhook(payload, sig, 'evt_unknown_003', {
      activate: async () => {
        activateCount++
        return { success: true, message: 'ok' }
      },
      cancel: async () => ({ success: true, message: 'ok' }),
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.ignored, true)
    assert.equal(activateCount, 0)
  })
})

test('Prompt 1: Replaying the same webhook event does not duplicate side effects', async () => {
  __resetWebhookIdempotencyForTests()
  const webhookSecret = 'whsec_test_only_12345'
  let activateCount = 0

  await withEnv({ RAZORPAY_WEBHOOK_SECRET: webhookSecret }, async () => {
    const payload = JSON.stringify({
      id: 'evt_replay_004',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_replay_004',
            status: 'captured',
            currency: 'INR',
            amount: 49900,
            notes: { userId: 'user_synthetic_a', planTier: 'yaaro_pro', billingCycle: 'monthly' },
          },
        },
      },
    })
    const sig = signBody(payload, webhookSecret)
    const deps = {
      activate: async () => {
        activateCount++
        return { success: true, message: 'ok' }
      },
      cancel: async () => ({ success: true, message: 'ok' }),
    }

    const first = await handleRazorpayWebhook(payload, sig, 'evt_replay_004', deps)
    const second = await handleRazorpayWebhook(payload, sig, 'evt_replay_004', deps)

    assert.equal(first.status, 200)
    assert.equal(first.body.activated, true)
    assert.equal(second.status, 200)
    assert.equal(second.body.deduplicated, true)
    assert.equal(activateCount, 1)
  })
})

test('Prompt 1: Failed, cancelled, expired, and refunded states deactivate paid access', async () => {
  const webhookSecret = 'whsec_test_only_12345'
  const revokeEvents = ['payment.failed', 'subscription.cancelled', 'subscription.expired', 'refund.created']

  await withEnv({ RAZORPAY_WEBHOOK_SECRET: webhookSecret }, async () => {
    for (let idx = 0; idx < revokeEvents.length; idx++) {
      const eventName = revokeEvents[idx]
      __resetWebhookIdempotencyForTests()
      const cancelledUsers = []
      const payload = JSON.stringify({
        id: `evt_rev_${idx}`,
        event: eventName,
        payload: {
          subscription: {
            entity: {
              id: `sub_${idx}`,
              notes: { userId: 'user_synthetic_a' },
            },
          },
        },
      })
      const sig = signBody(payload, webhookSecret)
      const res = await handleRazorpayWebhook(payload, sig, `evt_rev_${idx}`, {
        activate: async () => {
          throw new Error('Should never activate on revoke event')
        },
        cancel: async (userId) => {
          cancelledUsers.push(userId)
          return { success: true, message: 'ok' }
        },
      })
      assert.equal(res.status, 200)
      assert.equal(res.body.deactivated, true)
      assert.deepEqual(cancelledUsers, ['user_synthetic_a'])
    }
  })
})

test('Prompt 1: RazorpayPaymentProvider.verifyPayment rejects mock/unconfigured/invalid signatures', async () => {
  const provider = new RazorpayPaymentProvider()

  await withEnv({ RAZORPAY_KEY_ID: undefined, RAZORPAY_KEY_SECRET: undefined }, async () => {
    const res = await provider.verifyPayment('order_yaaro_12345', 'pay_123456', 'mock_signature_valid')
    assert.equal(res.success, false)
  })

  await withEnv({ RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'secret_test_xyz' }, async () => {
    const badSig = await provider.verifyPayment('order_123', 'pay_456', 'mock_signature_valid')
    assert.equal(badSig.success, false)

    const validSig = crypto
      .createHmac('sha256', 'secret_test_xyz')
      .update('order_123|pay_456')
      .digest('hex')
    const good = await provider.verifyPayment('order_123', 'pay_456', validSig)
    assert.equal(good.success, true)
  })
})

// ============================================================================
// PROMPT 3: PREVIEW ENVIRONMENT ISOLATION & NO HARDCODED SECRETS TESTS
// ============================================================================

test('Prompt 3: Preview build with missing DB/service key fails closed', async () => {
  await withEnv(
    {
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      SUPABASE_SERVICE_ROLE_KEY: undefined,
    },
    () => {
      assert.throws(() => assertSafeServerEnvironment(), /SECURITY_CONFIG_ERROR/)
    }
  )
})

test('Prompt 3: Preview build pointing to production Supabase project ref fails closed', async () => {
  await withEnv(
    {
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_SUPABASE_URL: 'https://wxdtfzeanjbbgymkhauo.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'test_service_role_key',
      PRODUCTION_SUPABASE_REF: 'wxdtfzeanjbbgymkhauo',
    },
    () => {
      assert.throws(() => assertSafeServerEnvironment(), /PREVIEW_ISOLATION_ERROR/)
    }
  )
})

test('Prompt 3: Preview build with live Razorpay key fails closed', async () => {
  await withEnv(
    {
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_SUPABASE_URL: 'https://staging-yaaro-nonprod.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'staging_service_role_key',
      RAZORPAY_KEY_ID: 'rzp_live_should_not_be_here',
    },
    () => {
      assert.throws(() => assertSafeServerEnvironment(), /PREVIEW_ISOLATION_ERROR/)
    }
  )
})

test('Prompt 3: Preview build with dedicated non-prod DB and test keys passes', async () => {
  await withEnv(
    {
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_SUPABASE_URL: 'https://staging-yaaro-nonprod.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'staging_service_role_key',
      RAZORPAY_KEY_ID: 'rzp_test_staging_123',
      PRODUCTION_SUPABASE_REF: 'wxdtfzeanjbbgymkhauo',
    },
    () => {
      const cfg = assertSafeServerEnvironment()
      assert.equal(cfg.supabaseUrl, 'https://staging-yaaro-nonprod.supabase.co')
    }
  )
})

test('Prompt 3: Source code contains no hardcoded admin secrets or production Supabase URL fallbacks', () => {
  const adminActions = fs.readFileSync(path.resolve('src/app/admin/actions.ts'), 'utf8')
  const supabaseAdmin = fs.readFileSync(path.resolve('src/lib/supabase/admin.ts'), 'utf8')

  assert.equal(adminActions.includes('YaaroAdmin#2026!MasterKey'), false)
  assert.equal(supabaseAdmin.includes('wxdtfzeanjbbgymkhauo'), false)
  assert.equal(supabaseAdmin.includes('NEXT_PUBLIC_SUPABASE_ANON_KEY'), false)
})

// ============================================================================
// MUTUAL ROOMMATE CONFIRMATION & TWO-PARTY RENT AGREEMENT SECURITY TESTS
// ============================================================================

test('Mutual Roommate Confirmation: requires both sides before mutually_confirmed', () => {
  const conv = { participant_one: 'user_a', participant_two: 'user_b' }
  const initial = { status: 'none', initiatorId: null, confirmedBy: [] }

  // User A confirms first -> stays pending_second_party
  const afterA = advanceMutualConfirmation(initial, 'user_a', conv)
  assert.equal(afterA.status, 'pending_second_party')
  assert.deepEqual(afterA.confirmedBy, ['user_a'])

  // User A clicking again cannot self-confirm for User B
  const afterARepeat = advanceMutualConfirmation(afterA, 'user_a', conv)
  assert.equal(afterARepeat.status, 'pending_second_party')

  // User B confirms -> mutually_confirmed
  const afterBoth = advanceMutualConfirmation(afterARepeat, 'user_b', conv)
  assert.equal(afterBoth.status, 'mutually_confirmed')
  assert.deepEqual(afterBoth.confirmedBy.sort(), ['user_a', 'user_b'])
})

test('Rent Agreement Access Control: third-party hacker cannot read or modify another pair agreement', () => {
  const conv = { participant_one: 'user_a', participant_two: 'user_b' }
  const confirmedState = {
    status: 'mutually_confirmed',
    initiatorId: 'user_a',
    confirmedBy: ['user_a', 'user_b'],
  }

  // Both participants succeed
  assert.doesNotThrow(() => assertConversationParticipant(conv, 'user_a'))
  assert.doesNotThrow(() => assertRentAgreementAccess(conv, 'user_b', confirmedState))

  // Third-party hacker (user_hacker) is denied
  assert.throws(() => assertConversationParticipant(conv, 'user_hacker'), /FORBIDDEN/)
  assert.throws(() => assertRentAgreementAccess(conv, 'user_hacker', confirmedState), /FORBIDDEN/)

  // Unconfirmed pair cannot generate/access Rent Agreement yet
  const pendingState = {
    status: 'pending_second_party',
    initiatorId: 'user_a',
    confirmedBy: ['user_a'],
  }
  assert.throws(() => assertRentAgreementAccess(conv, 'user_a', pendingState), /CONFIRMATION_REQUIRED/)
})

test('WhatsApp URL helper builds valid click-to-chat links', () => {
  const withPhone = buildWhatsAppChatUrl('9876543210', 'Aarav')
  assert.equal(withPhone.startsWith('https://wa.me/919876543210?text='), true)

  const withoutPhone = buildWhatsAppChatUrl(null, 'Aarav')
  assert.equal(withoutPhone.startsWith('https://api.whatsapp.com/send?text='), true)
})

test('Email OTP verification contains no hardcoded 123456/1234 bypass', () => {
  const verificationSrc = fs.readFileSync(path.resolve('src/lib/verification.ts'), 'utf8')
  assert.equal(verificationSrc.includes("cleanToken === '123456'"), false)
  assert.equal(verificationSrc.includes("cleanToken === '1234'"), false)
})
