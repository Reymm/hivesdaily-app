import { describe, expect, it } from 'vitest';
import { DAILY_LINES, dailyLine } from '@/lib/aerd-daily';

describe('daily supportive line (HivesDaily starter set)', () => {
  it('has a starter set of 30 lines with no hyphens and no AERD content', () => {
    expect(DAILY_LINES).toHaveLength(30);
    expect(DAILY_LINES.some(l => l.includes('-'))).toBe(false);
    expect(DAILY_LINES.some(l => /AERD|aspirin|polyp|smell|omega|clearance|lung|cough|mucus|chest/i.test(l))).toBe(false);
  });
  it('shows line 1 on January 1 and line 2 on January 2', () => {
    expect(dailyLine(new Date(2026, 0, 1)).text).toBe('Logging a hard day still counts.');
    expect(dailyLine(new Date(2026, 0, 2)).text).toBe('Your skin is not your worth.');
  });
  it('wraps back to line 1 after line 30', () => {
    expect(dailyLine(new Date(2026, 0, 30)).text).toBe('Same time tomorrow. We will be here.');
    expect(dailyLine(new Date(2026, 0, 31)).text).toBe('Logging a hard day still counts.');
  });
  it('stays the same all day and has no author on starter lines', () => {
    expect(dailyLine(new Date(2026, 5, 15, 8, 0)).text).toBe(dailyLine(new Date(2026, 5, 15, 23, 59)).text);
    expect(dailyLine(new Date(2026, 0, 1)).author).toBeNull();
  });
});
