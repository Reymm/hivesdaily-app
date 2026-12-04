import { useReadingLanguage } from './reading-language';
import { StoreBadges, type StoreLive } from './store-badges';

/** HivesDaily's own store listings. The App Store address goes in once Apple assigns the app its id. */
export const STORE_LINKS = {
  appStore: '',
  googlePlay: 'https://play.google.com/store/apps/details?id=com.hivesdaily.app',
};
/** Flip a store to true the day HivesDaily is live there. The badges already link to the real listings; once both stores are true, the "Coming soon" caption goes. */
export const STORE_LIVE: StoreLive = { appStore: false, googlePlay: false };

/** "Get the app": HivesDaily's store badges, on the website only (never inside the phone app). */
export function GetTheApp({ variant = 'section' }: { variant?: 'hero' | 'section' }) {
  const { text: readText } = useReadingLanguage();
  return <StoreBadges variant={variant} links={STORE_LINKS} live={STORE_LIVE} copy={{
    heading: readText('Get the app'),
    appleTop: readText('Download on the'),
    appleName: readText('App Store'),
    googleTop: readText('Get it on'),
    googleName: 'Google Play',
    comingSoon: readText('Coming soon to the App Store and Google Play.'),
  }} />;
}
