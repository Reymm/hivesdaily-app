// Fleet store badges (the same file in every app; only get-the-app.tsx differs per app).
// Websites only: nothing renders inside the iOS or Android app. Owner decision, 4 December 2026: custom badges in the
// familiar store layout (logo, small line, store name), coloured from the app's own theme so each pair fits its site.
// Owner decision, 4 December 2026 (~17:10): a badge links to the app's REAL store listing as soon as the address is
// known, even before release (the listing opens by itself on release day). The "Coming soon" caption stays under the
// pair until both stores are live. A badge with no address stays a plain, unlinked pill.
// Audit of 12 December 2026: a store that is not live yet shows an inactive pill ("Coming soon" over the store name),
// unlinked, so the pair is always symmetrical; both pills share one width.
import { useEffect, useState, type ReactNode } from 'react';
import { isNativeApp } from '@/lib/aerd-reminders';

export type StoreKey = 'appStore' | 'googlePlay';
export type StoreLinks = Record<StoreKey, string>;
export type StoreLive = Record<StoreKey, boolean>;
export type StoreCopy = {
  heading: string;
  appleTop: string;
  appleName: string;
  googleTop: string;
  googleName: string;
  comingSoon: string;
  /** Short line over the store name while that store is not live, e.g. "Coming soon". */
  soonTop: string;
};

const APPLE =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
const PLAY =
  'M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z';

/** True only once we know this is the website (false while unknown, so the phone app never flashes badges). */
export function useWebsiteOnly(): boolean {
  const [web, setWeb] = useState(false);
  useEffect(() => {
    let on = true;
    void isNativeApp().then((native) => { if (on) setWeb(!native); });
    return () => { on = false; };
  }, []);
  return web;
}

function Badge({ href: link, live, icon, top: liveTop, soonTop, name, testId }: { href: string; live: boolean; icon: string; top: string; soonTop: string; name: string; testId: string }) {
  const href = live ? link : '';
  const top = live ? liveTop : soonTop;
  const inner: ReactNode = <>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="store-badge-logo"><path d={icon} /></svg>
    <span className="store-badge-text"><span className="store-badge-top">{top}</span><span className="store-badge-name">{name}</span></span>
  </>;
  const label = `${top} ${name}`.replace(/’ /, '’');
  return href
    ? <a className="store-badge" data-testid={testId} data-live={live ? 'true' : 'false'} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>{inner}</a>
    : <span className="store-badge" data-testid={testId} data-live="false" aria-label={label} aria-disabled="true">{inner}</span>;
}

/** The badge pair. `hero` sits under the home page headline; `section` is a card with a heading (About, Supporter). */
export function StoreBadges({ links, live, copy, variant, lang }: { links: StoreLinks; live: StoreLive; copy: StoreCopy; variant: 'hero' | 'section'; lang?: string }) {
  const web = useWebsiteOnly();
  if (!web) return null;
  const soon = !(live.appStore && links.appStore) || !(live.googlePlay && links.googlePlay);
  const pair = <div className="store-badges" data-variant={variant}>
    <Badge testId="badge-app-store" href={links.appStore} live={live.appStore} icon={APPLE} top={copy.appleTop} soonTop={copy.soonTop} name={copy.appleName} />
    <Badge testId="badge-google-play" href={links.googlePlay} live={live.googlePlay} icon={PLAY} top={copy.googleTop} soonTop={copy.soonTop} name={copy.googleName} />
  </div>;
  /* Each pill already says Coming soon (audit 12 Dec): the caption under the pair stays only as a screen reader line. */
  const note = soon ? <p className="sr-only" data-testid="badges-coming-soon">{copy.comingSoon}</p> : null;
  if (variant === 'hero') return <div className="store-badges-hero" lang={lang} aria-label={copy.heading}>{pair}{note}</div>;
  return <section className="surface" lang={lang} aria-label={copy.heading}>
    <h2 className="text-lg font-semibold text-center">{copy.heading}</h2>
    <div className="mt-3">{pair}</div>{note}
  </section>;
}
