import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function createFallbackSupabase() {
  const errResult = { data: null, error: { message: 'Supabase is not configured in environment variables' } };
  const chain = {
    select: () => chain,
    insert: () => chain,
    upsert: () => chain,
    update: () => chain,
    delete: () => chain,
    eq: () => chain,
    ilike: () => chain,
    match: () => chain,
    order: () => chain,
    limit: () => chain,
    single: async () => errResult,
    maybeSingle: async () => errResult,
    then: (resolve) => Promise.resolve(errResult).then(resolve),
  };
  return {
    from: () => chain,
  };
}

if (!supabaseUrl || !supabaseKey) {
  console.warn('Warning: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Running in local/tmp JSON persistence mode.');
}

export const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : createFallbackSupabase();
