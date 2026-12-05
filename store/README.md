# HivesDaily App Store page

`listing.json` (copy) and `panels/` (the approved store panels, App Store sizes, JPEG) are copies from
`fleet-sites/store-hives` in Reymm/aerdaily-app, where they are made and checked. Matt approved the panels.

The iOS workflow, run with `store_listing` set (it then builds nothing), runs `scripts/asc-listing.py` with the App Store Connect key:
- `readback` (default): read only. Prints the page field by field against `listing.json` (MATCH / DIFF / MISSING)
  and the screenshot sets, in the run's summary.
- `fill`: writes the copy (en-US, en-CA, fr-CA), the panels (iPhone 6.9", 6.5", iPad 13") and the subscription
  names, descriptions and review note, then prints the same read-back.

It never selects a build, creates products or prices, or submits for review: Muse does that after the read-back.
