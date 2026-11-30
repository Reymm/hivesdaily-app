import { describe, expect, it } from 'vitest';
import { contentById, researchEducation, researchResources, resourceLink } from '@/lib/aerd-research';
import { MYTHS, SOURCES } from '@/lib/aerd-data';

describe('BroncDaily Learn library', () => {
  it('carries the eleven bronchiectasis topics from the clone pack', () => {
    expect(researchEducation.map(r => r.title_plain)).toEqual([
      'What bronchiectasis is, and the vicious cycle',
      'Airway clearance, the cornerstone',
      'Sputum colour, what it tells you',
      'Flare ups: spotting one, the course, and when hospital is right',
      'Brinsupri: what it is, how it works, and the trial results',
      'Long term antibiotics, and why the checks come first',
      'Nebulised saline and inhaled antibiotics',
      'Vaccines as part of standard care',
      'Tiredness, sleep and broken nights',
      'Explaining bronchiectasis to people who have never heard of it',
      'Sinus trouble alongside bronchiectasis',
    ]);
  });
  it('names a source on every topic and myth', () => {
    for (const r of researchEducation) { expect(r.source_name).toBeTruthy(); expect(r.source_url).toMatch(/^https:\/\//); }
    for (const m of MYTHS) { expect(m[3]).toBeTruthy(); expect(Object.values(SOURCES)).toContain(m[4]); }
  });
  it('carries no AERD, NSAID, polyp rinse, or smell and taste content', () => {
    const text = JSON.stringify([researchEducation, researchResources, MYTHS]);
    expect(text).not.toMatch(/AERD|Samter|NSAID|aspirin|polyp|rinse|smell|taste|omega|Dupixent/i);
  });
  it('the sinus card points to the care team and stays a single card', () => {
    const sinus = researchEducation.filter(r => /sinus/i.test(r.title_plain));
    expect(sinus).toHaveLength(1);
    expect(sinus[0]?.summary_patient_friendly).toMatch(/care team/);
  });
  it('vaccines ship generic, without naming a country schedule', () => {
    expect(contentById.education['edu-08']?.summary_patient_friendly).toMatch(/flu, pneumococcal and COVID/);
  });
  it('only links public resources with URLs', () => {
    expect(resourceLink({ access: 'private', url_or_null: 'https://example.org' })).toBeNull();
    expect(researchResources.every(r => resourceLink(r))).toBe(true);
  });
  it('uses no hyphens in Learn copy', () => {
    for (const r of researchEducation) for (const f of [r.title_plain, r.summary_patient_friendly]) expect(f).not.toMatch(/[A-Za-z]-[A-Za-z]/);
  });
});
