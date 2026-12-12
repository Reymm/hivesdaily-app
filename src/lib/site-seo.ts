/**
 * Search and link preview metadata for the public pages (fleet SEO pass, 11 December 2026).
 * Every public page names its own canonical address on the bare domain and carries its own title and
 * description for search results and link previews. The preview image stays the sitewide share card
 * set in __root.tsx. The JSON-LD states only what is true today: no store links or ratings while the
 * phone apps wait for review.
 */

export const SITE = 'https://hivesdaily.com';
export const HUB_APP_URL = 'https://helpinggroups.com/apps/hivesdaily';
export const APP_DESC = "Private daily hives and itch check ins, your weekly hive score, and treatment reminders for people living with chronic hives.";
export const NOSCRIPT = { text: "HivesDaily runs in your browser and needs JavaScript turned on.", support: "Support", privacy: "Privacy policy" };

/** title, description, og and twitter text and the canonical link for one public page. */
export function pageHead(path: string, title: string, description: string, extra: Record<string, unknown>[] = []) {
  const url = SITE + path;
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      ...extra,
    ],
    links: [{ rel: 'canonical', href: url }],
  };
}

/** The app as schema.org SoftwareApplication, on the app root and About. */
export function appJsonLd() {
  return {
    'script:ld+json': {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: "HivesDaily",
      url: `${SITE}/`,
      description: APP_DESC,
      applicationCategory: 'HealthApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      inLanguage: ["en-CA", "fr-CA"],
      image: 'https://hivesdaily.com/hivesdaily-share-card-1200x630.png',
      publisher: { '@type': 'Organization', name: 'Helping Groups', url: 'https://helpinggroups.com' },
    },
  };
}
