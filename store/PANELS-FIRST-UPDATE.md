# HivesDaily store panels: first update (recaptured 18 Dec 2026: WAITING FOR MATT'S APPROVAL)

**18 December 2026: new set, not yet approved.** Matt took the named clinical score out of HivesDaily, so every
panel was recaptured from `hives-integration-2026-12-18` (Track now shows hives and itch as logged; panel 3 reads
"See your own PATTERNS" / "Vois tes propres TENDANCES"). The 10 December approval covered the old set only. Do not
upload or fill any store page with these until Matt approves them.


Matt approved the rebuilt panel set on 10 December 2026 for the first update after launch. The files are copies of
`fleet-sites/store-hives/panels` in Reymm/aerdaily-app, made by `fleet-sites/store-panels/panels.cjs`.

Languages: en-CA, fr-CA. Five panels per size and language: 1 home, 2 check in, 3 track, 4 meds, 5 learn.

| Folder | Pixels | Where it goes | When |
|---|---|---|---|
| `iphone-6.9` | 1320 x 2868 | App Store, iPhone 6.9" | with the first update's App Store version, not before |
| `iphone-6.5` | 1242 x 2688 | App Store, iPhone 6.5" | same |
| `ipad-13` | 2064 x 2752 | App Store, iPad 13" | same |
| `play-phone` | 1080 x 2400 | Google Play, phone screenshots | Muse swaps them in the Play Console draft (managed publishing) |
| `play-tablet-10` | 1600 x 2560 | Google Play, 7" and 10" tablet | same |

Nothing here has been uploaded or submitted. The App Store version waiting for review is not touched: the panels go
in when the first update's version is made.

Do not run the iOS workflow with `store_listing` = `fill` while the current version is in review: `fill` replaces the
App Store screenshot sets with these panels.
