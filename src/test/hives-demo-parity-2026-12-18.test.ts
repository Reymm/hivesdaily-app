// Demo walk-through against AERDaily, 18 Dec 2026: the gaps found on screen, pinned so they stay fixed.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const read = (p: string) => readFileSync(resolve(__dirname, '..', '..', p), 'utf8');
const shell = read('src/components/aerd/app-shell.tsx');
const pages = read('src/components/aerd/pages.tsx');
const account = read('src/components/aerd/fleet-backup-app.tsx');
const fr = JSON.parse(read('src/lib/locales/fr-ca-map.json')) as Record<string, string>;
const header = shell.slice(shell.indexOf('className="brand-logo"'), shell.indexOf('</header>'));

describe('HivesDaily matches AERDaily where only the name should differ', () => {
  it('header: share, a plain settings gear and the sign in pill; reminders live in Settings', () => {
    expect(header).not.toContain("open('reminders')");
    expect(header).toContain('<Button variant="ghost" size="icon" aria-label={readText("Settings")} title={readText("Settings")} onClick={()=>open(\'settings\')}><Settings/></Button>');
    expect(shell).toContain("open('reminders')");
  });
  it('the account screen says Sign in or sign up until an account is linked', () => {
    expect(account).toContain("text(linked ? 'Your account' : 'Sign in or sign up')");
    expect(shell).toContain("kind==='account'?<HivesAccountTitle/>");
    expect(fr['Sign in or sign up']).toBe('Me connecter ou créer un compte');
  });
  it('timeline logs a flare up, not an AERDaily reaction', () => {
    expect(pages).not.toContain('Log a reaction');
    expect(pages).not.toContain("open('reaction')");
  });
});
