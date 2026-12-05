// Fleet rule (5 December 2026): research sharing on the "Other country" path is adults only, like EREA Daily.
// Its own consent age is unknown, so the strictest one applies. Listed countries keep their own rule.
import { describe, expect, it } from 'vitest';
import { countryResearchAllowed } from '@/lib/aerd-countries';

describe('research consent on the Other country path', () => {
  it('needs the 18 or older band', () => {
    expect(countryResearchAllowed({ country: 'other' })).toBe(false);
    for (const band of ['under13', '13to14', '15', '16to17'] as const) expect(countryResearchAllowed({ country: 'other', researchAgeBand: band }), band).toBe(false);
    expect(countryResearchAllowed({ country: 'other', researchAgeBand: 'adult' })).toBe(true);
  });
  it('leaves the United States and Canada as they were (no age gate)', () => {
    for (const c of ['US', 'CA'] as const) expect(countryResearchAllowed({ country: c }), c).toBe(true);
  });
});
