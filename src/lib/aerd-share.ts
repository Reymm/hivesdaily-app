import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';

// No HivesDaily website or store listing yet, so shares carry text only. Add the link here when one exists.
export const SHARE_URL = '';
const withUrl = SHARE_URL ? { url: SHARE_URL } : {};
export const SHARE_TEXT = 'HivesDaily is a free app for people living with chronic hives. A daily hives and itch check in, your weekly hive score, swelling and treatments in one place. Built with the chronic hives community.';

/** Native share sheet in the apps, browser share dialog on web, copy link as the fallback. */
export async function shareApp(): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (Capacitor.isNativePlatform()) {
    try { const { Share } = await import('@capacitor/share'); await Share.share({ title: 'HivesDaily', text: SHARE_TEXT, ...withUrl, dialogTitle: 'Share HivesDaily' }); return 'shared'; }
    catch { return 'cancelled'; }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try { await navigator.share({ title: 'HivesDaily', text: SHARE_TEXT, ...withUrl }); return 'shared'; }
    catch (error) { if (error instanceof Error && error.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(SHARE_URL ? `${SHARE_TEXT} ${SHARE_URL}` : SHARE_TEXT); toast.success('Copied. Paste it anywhere to share HivesDaily.'); return 'copied'; }
  catch { toast.message(SHARE_URL ? `Share this link: ${SHARE_URL}` : SHARE_TEXT); return 'failed'; }
}
