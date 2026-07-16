// ============================================================
// UCT Cricket — Alumni data layer
//
// One interface, two backends:
//
//   • SUPABASE  — the real thing. Used whenever supabase-config.js
//                 has been filled in.
//   • DEMO      — a localStorage fake, switched on with ?demo=1.
//                 Lets you click through the whole pipeline
//                 (register → review → approve → published)
//                 before any Supabase account exists. Data lives
//                 only in your own browser.
//
// Every page (register / admin / directory) talks to THIS file and
// nothing else, so the exact same UI code runs in both modes.
// ============================================================

import { SUPABASE_URL, SUPABASE_ANON_KEY, PHOTO_BUCKET, isConfigured } from './supabase-config.js';

export const DEMO = new URLSearchParams(location.search).get('demo') === '1';

/** True when the page can actually do something (real backend or demo). */
export const READY = DEMO || isConfigured();

/** Keep ?demo=1 when linking between pages. */
export const link = (href) => (DEMO ? href + (href.includes('?') ? '&' : '?') + 'demo=1' : href);

// ------------------------------------------------------------
// Supabase client (lazily imported so demo mode needs no network)
// ------------------------------------------------------------
let _client = null;
async function sb() {
  if (!_client) {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return _client;
}

// ------------------------------------------------------------
// Demo store
// ------------------------------------------------------------
const ROWS_KEY = 'uct-alumni-demo-rows';
const SESSION_KEY = 'uct-alumni-demo-session';

const demoRows = () => {
  try { return JSON.parse(localStorage.getItem(ROWS_KEY) || '[]'); } catch { return []; }
};
const writeDemoRows = (rows) => {
  try {
    localStorage.setItem(ROWS_KEY, JSON.stringify(rows));
  } catch {
    throw new Error('Demo storage is full. Click "Reset demo data" in the admin to clear it.');
  }
};

export function resetDemo() {
  localStorage.removeItem(ROWS_KEY);
  localStorage.removeItem(SESSION_KEY);
}

// ------------------------------------------------------------
// Image compression (shared by both modes)
// Demo images are squeezed much harder so they fit in localStorage.
// ------------------------------------------------------------
export async function compressImage(file, maxDim = 1600, quality = 0.82) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (file.size <= 5 * 1024 * 1024) return file;
    throw new Error(`"${file.name}" couldn't be read. Try saving it as a JPG first.`);
  }

  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

const toDataUrl = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Could not read image'));
    r.readAsDataURL(blob);
  });

// ------------------------------------------------------------
// Photos
// ------------------------------------------------------------
/** Upload one image, returning the stored reference (a path, or a data URL in demo). */
export async function uploadPhoto(file, prefix) {
  if (DEMO) {
    // Small + cheap: demo photos live inside localStorage.
    const small = await compressImage(file, 500, 0.6);
    return toDataUrl(small);
  }
  const compressed = await compressImage(file);
  const path = `${prefix}/${crypto.randomUUID()}.jpg`;
  const client = await sb();
  const { error } = await client.storage
    .from(PHOTO_BUCKET)
    .upload(path, compressed, { cacheControl: '3600', upsert: false, contentType: compressed.type });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);
  return path;
}

/** Turn a stored reference into something an <img src> can use. */
export function photoUrl(ref) {
  if (!ref) return null;
  if (DEMO || ref.startsWith('data:')) return ref;
  if (!_client) return null; // caller should await ready() first
  return _client.storage.from(PHOTO_BUCKET).getPublicUrl(ref).data.publicUrl;
}

/** Ensure the Supabase client exists so photoUrl() works synchronously afterwards. */
export async function ready() {
  if (!DEMO) await sb();
}

// ------------------------------------------------------------
// Profiles
// ------------------------------------------------------------
/** Public: submit a new profile. Always lands as 'pending'. */
export async function submitProfile(payload) {
  const row = { ...payload, status: 'pending' };
  if (DEMO) {
    const rows = demoRows();
    rows.unshift({ ...row, id: crypto.randomUUID(), created_at: new Date().toISOString(), admin_notes: null });
    writeDemoRows(rows);
    return;
  }
  const client = await sb();
  const { error } = await client.from('alumni').insert(row);
  if (error) throw new Error(error.message);
}

/** Admin: every submission, newest first. */
export async function listAll() {
  if (DEMO) return demoRows();
  const client = await sb();
  const { data, error } = await client.from('alumni').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

/** Public: approved + consented profiles only (the alumni page). */
export async function listPublic() {
  if (DEMO) {
    return demoRows()
      .filter((r) => r.status === 'approved' && r.publish_consent)
      .sort((a, b) => (b.season_from || 0) - (a.season_from || 0));
  }
  const client = await sb();
  const { data, error } = await client
    .from('alumni_public')
    .select('*')
    .order('season_from', { ascending: false, nullsFirst: false });
  if (error) throw new Error(error.message);
  return data || [];
}

/** Admin: approve / reject / move back to pending. */
export async function setStatus(id, status) {
  if (DEMO) {
    const rows = demoRows();
    const row = rows.find((r) => r.id === id);
    if (row) row.status = status;
    writeDemoRows(rows);
    return;
  }
  const client = await sb();
  const { error } = await client.from('alumni').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Admin: delete permanently. */
export async function removeProfile(id) {
  if (DEMO) {
    writeDemoRows(demoRows().filter((r) => r.id !== id));
    return;
  }
  const client = await sb();
  const { error } = await client.from('alumni').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------
// Auth (admin only)
// ------------------------------------------------------------
const demoListeners = new Set();
const demoSession = () => {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
};

export async function signIn(email, password) {
  if (DEMO) {
    if (!email || (password || '').length < 4) throw new Error('Enter any email and a password of 4+ characters (demo mode).');
    const session = { user: { email } };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    demoListeners.forEach((cb) => cb(session));
    return;
  }
  const client = await sb();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  if (DEMO) {
    localStorage.removeItem(SESSION_KEY);
    demoListeners.forEach((cb) => cb(null));
    return;
  }
  const client = await sb();
  await client.auth.signOut();
}

/** Fires immediately with the current session, then on every change. */
export async function onAuthChange(cb) {
  if (DEMO) {
    demoListeners.add(cb);
    cb(demoSession());
    return;
  }
  const client = await sb();
  client.auth.onAuthStateChange((_e, session) => cb(session));
  const { data } = await client.auth.getSession();
  cb(data.session);
}
