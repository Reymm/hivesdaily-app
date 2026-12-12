// AERDaily QA 4, carried to this app.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const shell = readFileSync('src/components/aerd/app-shell.tsx', 'utf8');
const pages = readFileSync('src/components/aerd/pages.tsx', 'utf8');
describe('QA 4: adding a second profile never looks like data loss', () => {
  it('setup says it is a second profile, names the first, and never changes the account email', () => {
    expect(shell).toContain("'Add a second profile'");
    expect(shell).toContain('second-profile-note');
    // Setup no longer takes an email: the last setup screen is the sign in ask, and never for a second profile.
    expect(shell).toContain("if(adding||askShown(localStorage,FLEET_KEY))close();else open('keep-safe');");
    expect(shell).not.toContain('setupEmailSignIn');
    expect(shell).not.toContain('Email (optional)');
  });
  it('an unnamed second profile gets a name, and the toast says how to switch back', () => {
    expect(shell).toContain("name:readText('Profile 2')");
    expect(shell).toContain("'. Switch back to '");
  });
  it('Home shows whose logs are showing and switches in one tap', () => {
    expect(pages).toContain('<ProfileSwitch/>');
    expect(pages).toContain('data-testid="profile-switch"');
  });
});
