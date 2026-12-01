// Modal scroll areas never show a chunky permanent scrollbar and keep right edge content clear of it.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const app = readFileSync(join(process.cwd(), 'src/components/aerd/app-shell.tsx'), 'utf8');

describe('modal scroll areas (owner, real phone)', () => {
  it('every modal body leaves at least 12px on the right', () => {
    const rule = css.match(/\.modal-body \{[^}]*overflow-y:auto[^}]*\}/)![0];
    const pad = rule.match(/padding:(\d+)px (\d+)px/)!;
    expect(Number(pad[2])).toBeGreaterThanOrEqual(12);
  });
  it('the web gets a thin scrollbar and the phone apps draw none', () => {
    expect(css).toMatch(/\.modal-body \{ scrollbar-width:thin;/);
    expect(css).toMatch(/\.modal-body::-webkit-scrollbar \{ width:4px;/);
    expect(css).toMatch(/html\.native-app \.modal-body \{ scrollbar-width:none; \}/);
    expect(css).toMatch(/html\.native-app \.modal-body::-webkit-scrollbar \{ display:none;/);
    expect(app).toContain("document.documentElement.classList.toggle('native-app',n)");
  });
  it('all app modals scroll in the one shared modal body', () => {
    expect(app.match(/className="modal-body"/g)).toHaveLength(1);
    const dir = join(process.cwd(), 'src/components/aerd');
    for (const f of ['extras.tsx', 'health-forms.tsx', 'pages.tsx', 'doctor-report.tsx']) expect(readFileSync(join(dir, f), 'utf8')).not.toMatch(/overflow-y-auto|overflow-auto|ui\/sheet|ui\/drawer|ui\/scroll-area/);
  });
});
