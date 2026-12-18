/**
 * Google and Apple sign in, one way for the whole fleet (owner decision, Dec 12): the backend's own OAuth. On the website
 * the page goes to Google or Apple and comes back signed in. In the phone apps the system browser opens, and Google or
 * Apple sends the person back into the app through its own address (<app id>://auth-callback), where the session is
 * set and the logs join as for an email sign in. Each app lists the providers that are set up for each surface; none
 * shows until its backend has that provider's keys, so no dead button. iOS shows Google only together with Apple.
 */
import { oauthTokensOf } from './client';

export type OAuthProvider = 'google' | 'apple';
export type Surface = 'web' | 'android' | 'ios';
export type OAuthSetup = Record<Surface, OAuthProvider[]>;
type Auth = {
  signInWithOAuth(p: { provider: OAuthProvider; options: { redirectTo: string; skipBrowserRedirect?: boolean } }): Promise<{ data: { url?: string | null } | null; error: unknown }>;
  setSession(t: { access_token: string; refresh_token: string }): Promise<{ error: unknown }>;
};

export const callbackUrl = (appId: string) => `${appId}://auth-callback`;

/** The providers to show on this surface. App Store rule 4.8: an iPhone app that offers Google must also offer Apple. */
export function providersFor(setup: OAuthSetup, surface: Surface | null): OAuthProvider[] {
  if (!surface) return [];
  const list = setup[surface] ?? [];
  if (surface === 'ios' && !list.includes('apple')) return [];
  return list;
}

/** Google refuses OAuth inside Facebook and Instagram's embedded browsers; offer email there instead. */
export function isSocialBrowser(userAgent: string): boolean {
  return /\b(?:FBAN|FBAV|FBIOS|FBDV|FB_IAB|FB4A|Instagram)\b/i.test(userAgent);
}

export async function surfaceNow(): Promise<Surface> {
  try {
    const { Capacitor } = await import('@capacitor/core');
    const p = Capacitor.getPlatform();
    return p === 'ios' ? 'ios' : p === 'android' ? 'android' : 'web';
  } catch { return 'web'; }
}

/** Starts the sign in. On the website the page leaves for the provider; in a phone app the system browser opens. */
export async function startOAuth(auth: Auth, provider: OAuthProvider, surface: Surface, appId: string, webReturn: string): Promise<void> {
  if (surface === 'web') {
    const { error } = await auth.signInWithOAuth({ provider, options: { redirectTo: webReturn } });
    if (error) throw error;
    return;
  }
  const { data, error } = await auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl(appId), skipBrowserRedirect: true } });
  if (error || !data?.url) throw error ?? new Error('No sign in address');
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url: data.url, presentationStyle: 'popover' });
}

/** Phone apps: takes the sign in back when the provider returns to the app, then calls done(). Returns a stop function. */
export async function listenOAuthReturn(auth: Auth, appId: string, done: (ok: boolean) => void): Promise<() => void> {
  try {
    const { App } = await import('@capacitor/app');
    const handle = await App.addListener('appUrlOpen', ({ url }) => {
      if (!url.startsWith(callbackUrl(appId))) return;
      void (async () => {
        try { const { Browser } = await import('@capacitor/browser'); await Browser.close(); } catch { /* already closed */ }
        const tokens = oauthTokensOf(url);
        if (!tokens) { done(false); return; }
        const { error } = await auth.setSession(tokens);
        done(!error);
      })();
    });
    return () => { void handle.remove(); };
  } catch { return () => {}; }
}
