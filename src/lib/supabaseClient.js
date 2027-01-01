import { createClient } from '@supabase/supabase-js'

// These come from your .env.local file.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// A friendly error if the settings file is missing or mistyped.
if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase settings. Check your .env.local file, then stop and restart npm run dev.'
  )
}

// The "client" is the object the rest of the app uses to talk to Supabase.
export const supabase = createClient(supabaseUrl, supabasePublishableKey)