import { createClient } from "@supabase/supabase-js";

// Paste your Supabase Project URL here (base URL without /rest/v1/)
const SUPABASE_URL = "https://mzkwqxirmyegdophqjhh.supabase.co";

// Paste your Supabase Publishable / Anon Public Key here
const SUPABASE_PUBLIC_KEY = "sb_publishable_M2RX_beaR_riigOFsweeqg_-36GxnLc";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
