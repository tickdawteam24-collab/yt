// lib/supabase.js
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

// Server-side only (secret key দিয়ে — full access)
export const supabase = createClient(supabaseUrl, supabaseSecret);
