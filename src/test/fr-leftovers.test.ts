// AERDaily QA 14, carried to this app: these lines are translated whole in French.
import { describe, expect, it } from 'vitest';
import { translateTemplate } from '@/lib/aerd-language';
describe('QA 14: French leftovers', () => {
  it('day count, last backup and the web price read in French', () => {
    expect(translateTemplate(['In ', ' days'], [6], 'fr-CA')).toBe('Dans 6 jours');
    expect(translateTemplate(['Last backed up: ', '.'], ['2026-12-04'], 'fr-CA')).toBe('Dernière sauvegarde : 2026-12-04.');
    expect(translateTemplate(['', ' a month · cancel anytime'], ['1,99 $'], 'fr-CA')).toBe('1,99 $ par mois · annulable en tout temps');
    expect(translateTemplate(['In ', ' days'], [6], 'en-CA')).toBe('In 6 days');
  });
});
