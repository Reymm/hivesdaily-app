// An address with no page shows the not-found message in the public shell, never the app's setup.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
describe('404 handling', () => {
  it('the root treats a not-found match as a public page', () => {
    const root = readFileSync('src/routes/__root.tsx', 'utf8');
    expect(root).toContain("m.status === 'notFound' || m._notFound === true");
    expect(root).toContain('const isPublic = notFound || PUBLIC_PATHS.includes(pathname);');
    expect(root).toContain('notFoundComponent: NotFoundComponent');
  });
});
