import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'
import { assertSafeServerEnvironment } from '@/lib/env-guard'

/**
 * Creates an admin Supabase client utilizing the service role key.
 * Only use in server environments (Server Actions, Route Handlers)
 * for administrative data persistence and bypassing RLS blocks.
 * Fails closed if credentials are missing or if a preview deployment points to production.
 */
export function createAdminClient() {
  const { supabaseUrl, serviceRoleKey } = assertSafeServerEnvironment()

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
