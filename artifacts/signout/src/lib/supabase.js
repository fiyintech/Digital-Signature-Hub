import { createClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

if (!rawUrl || !supabaseAnonKey) {
  console.warn(
    "[SignOut] Supabase credentials are not configured. " +
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as secrets."
  );
}

// Normalize the URL: keep only the scheme+host so supabase-js can safely
// append /rest/v1, /auth/v1, etc. This handles cases where the user pastes
// the full REST endpoint (e.g. https://xxx.supabase.co/rest/v1/) instead of
// just the project base URL (https://xxx.supabase.co).
let supabaseUrl = "https://placeholder.supabase.co";
if (rawUrl) {
  try {
    supabaseUrl = new URL(rawUrl).origin;
  } catch {
    console.error("[SignOut] VITE_SUPABASE_URL is not a valid URL:", rawUrl);
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey || "placeholder-anon-key");
