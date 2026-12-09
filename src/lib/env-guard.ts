/**
 * Fail-Closed Environment & Preview Isolation Guard
 *
 * Ensures preview/staging deployments can NEVER accidentally connect to
 * production Supabase databases or live payment gateways, and ensures
 * server-only secrets fail closed when missing.
 *
 * Note: Vercel sets NODE_ENV="production" on Preview builds as well as Production builds.
 * Therefore we inspect VERCEL_ENV (and APP_ENV) rather than relying on NODE_ENV.
 */

const DEFAULT_KNOWN_PROD_SUPABASE_REF = 'wxdtfzeanjbbgymkhauo'

export function isPreviewEnvironment(): boolean {
  return (
    process.env.VERCEL_ENV === 'preview' ||
    process.env.APP_ENV === 'preview' ||
    process.env.APP_ENV === 'staging'
  )
}

export function isProductionEnvironment(): boolean {
  return process.env.VERCEL_ENV === 'production' || process.env.APP_ENV === 'production'
}

export function assertSafeServerEnvironment(): {
  supabaseUrl: string
  serviceRoleKey: string
} {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || ''
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || ''

  if (!supabaseUrl || supabaseUrl.includes('placeholder')) {
    throw new Error(
      'SECURITY_CONFIG_ERROR: NEXT_PUBLIC_SUPABASE_URL is missing or set to a placeholder.'
    )
  }

  if (!serviceRoleKey || serviceRoleKey.includes('placeholder')) {
    throw new Error(
      'SECURITY_CONFIG_ERROR: SUPABASE_SERVICE_ROLE_KEY is missing. Refusing to fall back to anon key.'
    )
  }

  if (isPreviewEnvironment()) {
    const prodRef = (process.env.PRODUCTION_SUPABASE_REF || DEFAULT_KNOWN_PROD_SUPABASE_REF).trim()
    if (prodRef && supabaseUrl.includes(prodRef)) {
      throw new Error(
        'PREVIEW_ISOLATION_ERROR: Preview deployment is configured with the production Supabase URL. Configure a dedicated non-production Supabase project for Preview scope.'
      )
    }

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim() || ''
    if (razorpayKeyId.startsWith('rzp_live_')) {
      throw new Error(
        'PREVIEW_ISOLATION_ERROR: Preview deployment cannot use live Razorpay credentials (rzp_live_*).'
      )
    }
  }

  return { supabaseUrl, serviceRoleKey }
}
