// AERDaily QA 11, carried to this app: Add to calendar always shows a result.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
describe('QA 11: Add to calendar always shows a result', () => {
  it('the export says what happened, and every calendar button says where the file went', () => {
    const exp = readFileSync('src/lib/aerd-export.ts', 'utf8');
    for (const r of ["return 'shared'", "return 'saved'", "return 'cancelled'", "if (r === 'saved') toast.success("]) expect(exp).toContain(r);
    const meds = readFileSync('src/components/aerd/pages.tsx', 'utf8');
    expect(meds).not.toContain('download(calendarFile');
    expect(meds).toContain('saveCalendar(calendarFile');
  });
});
