# HivesDaily app icon

**Canonical source: `assets/icon.png`** (1024 × 1024, HivesDaily's own mark: three welts on a line of skin). Approved by Muse on
5 December 2026 from the shipped builds. Never the AERDaily three circles, never a picture with another
app's name in it.

- CI copies `assets/icon.png` into the iOS AppIcon set and the Android launcher icons. Before that,
  `scripts/check-app-icon.mjs` fails the build unless the file's SHA-256 matches `assets/icon.sha256`.
- The mark is drawn in `fleet-sites/app-icons/` in Reymm/aerdaily-app (`marks.cjs`, `generate.cjs`),
  which renders every size, the splash mark and the share card. `src/components/aerd/app-mark.tsx` draws the
  same glyph in the app's header and loading screen.
- To change the icon on purpose: render it there, replace `assets/icon.png` (and the other renders), and
  update `assets/icon.sha256` in the same commit.
- Builds are made from the work branch, not `main`. `main` still holds the old icon until the work branch is
  merged into it.
