import { createClient } from '@supabase/supabase-js'

const supabaseProjectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabasePublicAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabaseClient = createClient(supabaseProjectUrl, supabasePublicAnonKey)