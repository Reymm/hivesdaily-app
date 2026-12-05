// The one deep link into About. Every About entry point uses this (never a #hash), so the page opens on the
// family photo and story at the top. A #about hash made the router look for an anchor that does not exist and
// keep the old scroll offset, which landed people at the bottom of About on the suggestion form.
export const ABOUT_TOPIC = "about";
export const ABOUT_SEARCH = { topic: ABOUT_TOPIC } as const;
export const ABOUT_HREF = `/learn?topic=${ABOUT_TOPIC}`;

export function wantsAbout(search: unknown, hash?: string) {
  return (search as { topic?: unknown } | undefined)?.topic === ABOUT_TOPIC || hash === ABOUT_TOPIC;
}

/** Puts the page at the very top, now and after the next paint (after router scroll restoration). */
export function scrollPageTop() {
  if (typeof window === "undefined") return;
  const top = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    } catch {
      window.scrollTo(0, 0);
    }
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  };
  top();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(top);
}
