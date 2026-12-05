// HivesDaily's own mark: three welts settling on a line of skin. Never the AERDaily three circles (owner rule, 5 December 2026).
// The same drawing as the app icon and every other icon file, made from fleet-sites/app-icons/marks.cjs.
import type { CSSProperties } from 'react';

/** The mark alone, in one colour (defaults to the text colour). */
export function AppGlyph({ color = 'currentColor', className, label, style }: { color?: string; className?: string; label?: string; style?: CSSProperties }) {
  const c = color;
  return <svg className={className} style={style} viewBox="0 0 1024 1024" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}><g transform="translate(0 -84)"><g fill={c}><path d="M262 628 A124 124 0 0 1 510 628 Z"/><path d="M532 628 A82 82 0 0 1 696 628 Z"/><path d="M716 628 A42 42 0 0 1 800 628 Z" opacity=".75"/></g><path d="M240 660 H784" fill="none" stroke={c} strokeWidth="48" strokeLinecap="round"/></g></svg>;
}

/** The app icon: the mark in white on its own colour, rounded. */
export function AppTile({ className, label, size }: { className?: string; label?: string; size?: number }) {
  const c = '#ffffff';
  return <svg className={className} width={size} height={size} viewBox="0 0 1024 1024" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <defs><linearGradient id="app-tile-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9c5a16"/><stop offset="1" stopColor="#c4873c"/></linearGradient></defs>
    <rect width="1024" height="1024" rx="230" fill="url(#app-tile-bg)"/><g transform="translate(0 -84)"><g fill={c}><path d="M262 628 A124 124 0 0 1 510 628 Z"/><path d="M532 628 A82 82 0 0 1 696 628 Z"/><path d="M716 628 A42 42 0 0 1 800 628 Z" opacity=".75"/></g><path d="M240 660 H784" fill="none" stroke={c} strokeWidth="48" strokeLinecap="round"/></g>
  </svg>;
}
