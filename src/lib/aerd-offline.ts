/** After a new deployment, a page opened earlier can ask for page code files that no longer exist. The route change then
 * fails silently (the address changes but the page does not). Reload once to pick up the current deployment; the
 * ten-second guard stops a loop if a file is missing for another reason. */
export function reloadOnStaleFiles() {
 if (typeof window === 'undefined') return;
 window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const key = 'aerd-stale-reload', last = Number(sessionStorage.getItem(key) ?? 0);
  if (Date.now() - last < 10000) return;
  sessionStorage.setItem(key, String(Date.now()));
  window.location.reload();
 });
}
export async function registerOffline() {
 reloadOnStaleFiles();
 if (!('serviceWorker' in navigator)) return;
 const host=window.location.hostname.toLowerCase();
 const preview=/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)
 || /^project--.+-dev\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)
 || ['lovableproject.com','lovableproject-dev.com','beta.lovable.dev'].some(d=>host===d||host.endsWith(`.${d}`));
 if(!import.meta.env.PROD||window.self!==window.top||preview||new URLSearchParams(window.location.search).get('sw')==='off') {
  const registrations=await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.filter(r=>[r.active,r.waiting,r.installing].some(w=>w&&new URL(w.scriptURL).pathname==='/sw.js')).map(r=>r.unregister()));return;
 }
 await navigator.serviceWorker.register('/sw.js');
}
