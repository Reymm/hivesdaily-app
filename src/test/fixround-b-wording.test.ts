// H6 and M10/M11: medicine approval lines follow the build spec; Learn and the research card agree on the UAS7 and the cause.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RESEARCH_WORDING_VERSION } from '@/lib/aerd-consent-schema';
import { UAS7_EXPLAINER } from '@/lib/aerd-data';
import { NEWS } from '@/lib/aerd-news';

const src = (f: string) => readFileSync(join(process.cwd(), 'src/components/aerd', f), 'utf8');

describe('the weekly score is the UAS7 everywhere (M10)', () => {
  it('Learn says the weekly score is the UAS7 and only the monthly check is our own wording', () => {
    const learn = src('pages.tsx');
    expect(learn).not.toContain('The app’s own score is not a validated questionnaire');
    expect(learn).toContain('The weekly hive score in HivesDaily is the UAS7, the score hives specialists use');
    expect(learn).toContain('The monthly control check is four questions in our own words, not a validated questionnaire.');
    expect(UAS7_EXPLAINER).toContain('the same score hives specialists use');
  });
});

describe('research wording no longer says chronic hives has no known cause (M11)', () => {
  it('the card, the settings panel and the thank you agree with Learn', () => {
    const extras = src('extras.tsx');
    expect(extras).not.toMatch(/no known cause|No known cause|the cause and the cure|one day a cure|Help change that/);
    // Matt, 18 Dec 2026: no promise that research finds a cure; the plain fact stays.
    expect(extras).toContain('Your logs could help research.');
    expect(extras).toContain('Chronic hives has no cure yet, and why it starts is only partly understood.');
  });
  it('the wording change has a new version', () => {
    expect(RESEARCH_WORDING_VERSION).toBe('research-v4-hives-2026-12-18');
  });
});

describe('no unverified Rhapsido approvals (H6)', () => {
  it('News carries only the US approval', () => {
    expect(NEWS.filter(n => /Rhapsido/.test(n.title)).map(n => n.title)).toEqual(['Rhapsido approved in the US for chronic hives']);
  });
});

describe('leftover AERDaily API routes are gone (M13)', () => {
  it('no food lookup or medicine lookup route ships', async () => {
    const { existsSync } = await import('node:fs');
    for (const f of ['food-lookup.ts', 'med-lookup.ts']) expect(existsSync(join(process.cwd(), 'src/routes/api/public', f))).toBe(false);
    expect(readFileSync(join(process.cwd(), 'src/routeTree.gen.ts'), 'utf8')).not.toMatch(/food-lookup|med-lookup/);
  });
});
