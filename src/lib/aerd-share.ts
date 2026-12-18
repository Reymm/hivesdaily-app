import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';
import { appText } from './aerd-language';

// Shares carry the website link, so the person receiving it can open the app's site.
export const SHARE_URL = 'https://hivesdaily.com';
const withUrl = SHARE_URL ? { url: SHARE_URL } : {};
export const SHARE_TEXT = 'HivesDaily is a free app for people living with chronic hives. A daily hives and itch check-in, a plain weekly view of your own logs, swelling and treatments in one place. Built with the chronic hives community.';

/** Native share sheet in the apps, browser share dialog on web, copy link as the fallback. */
export async function shareApp(): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (Capacitor.isNativePlatform()) {
    try { const { Share } = await import('@capacitor/share'); await Share.share({ title: 'HivesDaily', text: appText(SHARE_TEXT), ...withUrl, dialogTitle: appText('Share HivesDaily') }); return 'shared'; }
    catch { return 'cancelled'; }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try { await navigator.share({ title: 'HivesDaily', text: appText(SHARE_TEXT), ...withUrl }); return 'shared'; }
    catch (error) { if (error instanceof Error && error.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(SHARE_URL ? `${appText(SHARE_TEXT)} ${SHARE_URL}` : appText(SHARE_TEXT)); toast.success(appText('Copied. Paste it anywhere to share HivesDaily.')); return 'copied'; }
  catch { toast.message(SHARE_URL ? `${appText('Share this link: ')}${SHARE_URL}` : appText(SHARE_TEXT)); return 'failed'; }
}
