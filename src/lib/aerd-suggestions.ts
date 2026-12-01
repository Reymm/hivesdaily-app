import { supabase } from '@/integrations/supabase/client';

/** The app version sent with each suggestion (the same value the consent log records). */
export const APP_VERSION = '1.0';
export const SUGGESTION_HEADING = 'Built with the ones who live with hives.';
export const SUGGESTION_PROMPT = 'What would make this app better for you?';
export const SUGGESTION_EMAIL_LABEL = 'Email (optional) — only if you would like a reply.';
export const SUGGESTION_THANKS = 'Thank you — your idea is in. Every suggestion gets read.';
/** Only shown when the person left an email: the email's whole purpose is a way to write back. */
export const SUGGESTION_REPLY = 'If we build it, we will let you know.';

/** One row of the "suggestions" table (supabase/migrations/20261201000000_suggestions.sql). id and created_at are set by the database. */
export type SuggestionRow = { user_id: string | null; app_version: string; country: string; text: string; email: string | null };

/** The row to save: trimmed text, the email or null (never required), the account id or null. */
export function suggestionRow(a: { text: string; email?: string; country?: string; userId: string | null }): SuggestionRow {
  const email = (a.email ?? '').trim();
  return { user_id: a.userId, app_version: APP_VERSION, country: a.country || 'unknown', text: a.text.trim(), email: email || null };
}

/** The suggestions table is not in the generated Supabase types yet, so it is reached through this narrow shape. */
type Insertable = { from: (table: 'suggestions') => { insert: (row: SuggestionRow) => PromiseLike<{ error: { message: string } | null }> } };

/**
 * Saves a suggestion. Works with the automatic anonymous account (its id is sent) and with no account at all
 * (user_id null); it never signs anyone in and never asks for an email. Throws when the insert fails.
 */
export async function sendSuggestion(a: { text: string; email?: string; country?: string }): Promise<SuggestionRow> {
  let userId: string | null = null;
  try { const { data } = await supabase.auth.getSession(); userId = data.session?.user.id ?? null; } catch { userId = null; }
  const row = suggestionRow({ ...a, userId });
  if (!row.text) throw new Error('Write your idea first.');
  const { error } = await (supabase as unknown as Insertable).from('suggestions').insert(row);
  if (error) throw new Error(error.message);
  return row;
}
