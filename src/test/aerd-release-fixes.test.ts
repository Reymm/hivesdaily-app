import { describe, expect, it } from 'vitest';
import { blankProfile, cycleEnabled, endPeriod, parseBackup, startPeriod, withGender } from '@/lib/aerd-store';
import { suggestionEmail } from '@/lib/aerd-export';

describe('setup and cycle rules', () => {
  it('Female enables a real period logger', () => {
    const p = withGender(blankProfile(), 'Female');
    expect(cycleEnabled(p)).toBe(true);
    const started = startPeriod(p, '2026-11-01');
    expect(started.periods).toEqual([{id:expect.any(String),start:'2026-11-01',end:''}]);
    expect(endPeriod(started, '2026-11-05').periods[0]?.end).toBe('2026-11-05');
  });
  it('Male hides cycles even if a legacy toggle is on', () => {
    const p = {...withGender(blankProfile(), 'Male'), cycleTracking:true};
    expect(cycleEnabled(p)).toBe(false);
    expect(startPeriod(p,'2026-11-01').periods).toEqual([]);
  });
  it('Prefer not to say stays off unless opted in', () => {
    const p = withGender(blankProfile(), 'Prefer not to say');
    expect(cycleEnabled(p)).toBe(false);
    expect(cycleEnabled({...p, cycleTracking:true})).toBe(true);
  });
  it('restores old backups without losing logs when gender was absent', () => {
    const {gender, ...p} = blankProfile();
    const restored = parseBackup(JSON.stringify({version:1, active:p.id, profiles:[p]}));
    expect(restored.profiles[0]?.gender).toBe('Prefer not to say');
    expect(restored.profiles[0]?.id).toBe(p.id);
  });
  it('does not start a second overlapping period or end before its start', () => {
    const p = startPeriod(withGender(blankProfile(),'Female'),'2026-11-10');
    expect(startPeriod(p,'2026-11-12').periods).toHaveLength(1);
    expect(endPeriod(p,'2026-11-09').periods[0]?.end).toBe('');
  });
});
it('prepares an email to the placeholder support address preserving the exact message', () => {
  const message = 'Please add this & fix that\nThank you!';
  const url = suggestionEmail(message);
  expect(url.split('?')[0]).toBe('mailto:help@broncdaily.com');
  expect(new URLSearchParams(url.split('?')[1]).get('body')).toBe(message);
  expect(new URLSearchParams(url.split('?')[1]).get('subject')).toBe('Feature suggestion for BroncDaily');
});