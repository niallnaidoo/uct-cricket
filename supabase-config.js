// ============================================================
// UCT Cricket — Supabase connection
//
// Fill these two values in from your Supabase project:
//   Dashboard → Project Settings → Data API
//     • Project URL      →  SUPABASE_URL
//     • anon / public key →  SUPABASE_ANON_KEY
//
// These two values are SAFE to commit to a public repo. The anon key
// is designed to be public — the database is protected by Row Level
// Security (see supabase/schema.sql), which only allows the public to
// INSERT a pending profile and to read the curated alumni_public view.
//
// NEVER put the `service_role` key in here. That one bypasses all
// security and must stay secret.
// ============================================================

export const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR-ANON-PUBLIC-KEY';

export const PHOTO_BUCKET = 'alumni-photos';

// True once the placeholders above have been replaced.
export const isConfigured = () =>
  !SUPABASE_URL.includes('YOUR-PROJECT-REF') &&
  !SUPABASE_ANON_KEY.includes('YOUR-ANON');
