# Canadian French (fr-CA) reading language

## (a) Dictionary delivery
- Paste the JSON in follow-up messages, each under 100k characters, as plain flat objects: `{"key": "text", ...}`. Label each "Part 1 of N".
- I save each part as-is, then merge into one file and check: total = 2,836 keys, no duplicate keys, valid JSON, and every `{placeholder}` in French matches its English source.
- Locked fact entries (emergency numbers, crisis lines, brand names, consent ages) are compared byte-for-byte against English; any mismatch is reported, not silently fixed.
- Please also send (or confirm I should build) the matching English key file. Your keys must line up with strings in the app; if your keys were made outside the app, I need the English source alongside them to map them.

## (b) Where things live
- Dictionaries: `src/locales/en.json` and `src/locales/fr-CA.json`, loaded only when French is chosen so English users don't download it.
- Translator: small `src/lib/aerd-i18n.ts` with `t(key, values)` and a `useT()` hook; missing French key falls back to English.
- Language choice: optional `language: 'en' | 'fr-CA'` field on the profile, default `'en'`, so older backups still load and it travels with the profile like gender does. No change to the backup format otherwise.
- Settings: one "Reading language" row (English / Français (Canada)).
- Setup: a new optional "Where do you live?" choice; only Canada then shows the language choice. Country saved alongside language on the profile (default unknown).
- Dates/numbers: one shared formatter that reads the language (`en-CA` or `fr-CA`).

## (c) What will fight this plan
1. No string keys exist yet. Every piece of text is written directly inside the screens (often long single lines). Wiring 2,836 keys means rewriting most screen files — this is the biggest job and the main risk to existing tests, which look for English text (English output stays identical, so they should keep passing).
2. Some saved data IS English text: check-in triggers, symptom choices, gender, treatment kinds and names, shot reactions are stored as their English labels. To keep "display only", stored values stay English and are only translated on screen. Never write French into logs.
3. No country selector exists today (only one mention of Canada, in the privacy text). Requirement 3 needs a new setup choice.
4. `today()` uses `en-CA` to produce stored ISO dates. That must stay English or saved dates break — only display dates switch.
5. Daily lines, recipes, food dataset, research library and news are data files, not screens; they need per-item French versions keyed by ID.
6. Text made on the fly (PDF doctor report, CSV exports, reminders, calendar files, share text, toasts, page titles) must use the translator too. Suggest: PDF follows reading language; CSV/JSON column names stay English for import safety.
7. Native reminders already scheduled keep their old wording until next rescheduled; I'll reschedule on language change (display only, same times).
8. Size: French doubles text volume; must stay out of the first page load to avoid the preview slowness seen before.

## Build order (after "go")
1. Save and validate the dictionary.
2. Add translator, language field, Settings switch, setup country + language step.
3. Convert screens file by file, running tests after each.
4. Data files (daily lines, food, research), then reminders, PDF, toasts.
5. Verify in preview in both languages; report missing keys. Not published.

## Unchanged
Backup, consent events, purchases, data storage format, publishing.
