# BroncDaily clone pack — turn the FIXED AERDaily code into BroncDaily (Nov 29, 2026)

This pack turns the fixed AERDaily code into a separate app, BroncDaily, in its
own new repo, and ships it to TestFlight for Matt to test on his phone. Follow
it step by step. Do not improvise. Where this pack says stop, stop and report.

**Order of truth when sources disagree:** the live repo (after the fix batch)
first, this pack second, the content pack third, the local snapshot last. The
snapshot at `~/workspace/aerd-app/translations/aerd-src/` predates the French
wiring, the country pass, and the fix batch. Use it only to learn where things
live. Never copy code out of it.

**Inputs:**
- Content: `~/workspace/aerd-app/broncdaily-content-pack-nov29.md` — the
  condition content, check in fields, medicine shelf, country shape, headline,
  and what does not copy over. Called "the content pack" below.
- The fix batch: `~/workspace/aerd-app/fix-batch-nov29/APPLY.md` — the model
  for how this pack is written, and the description of the code being cloned.
- Country facts method model: `~/workspace/aerd-app/aerd-country-facts-nov28.md`.
- Research wording of record: `~/workspace/aerd-app/research-sharing-wording-canonical-nov28.md`.
- About shape model: `~/workspace/aerd-app/about-v4-final-nov27.md`.

**Hard rules: NO Lovable contact of any kind. TestFlight only — no App Review
submission, no store listing entry, no Google Play, nothing published, no
prices entered anywhere. Android is out of scope for this pack (TestFlight
first); do not run the Android workflow.**

**Copy rule: no hyphens in any line written as app copy. Every APP COPY line in
this pack and the content pack already follows it. Keep it that way in anything
you write new.**

## Step 0 — reconcile before touching anything

1. Confirm the fix batch has landed in Reymm/screenshot-to-sight-2955 before
   you clone anything. Proof, all four: `RESEARCH_WORDING_VERSION` reads
   `research-v3-2026-11-29` in `src/lib/aerd-consent-schema.ts`;
   `scripts/check-assets.mjs` exists; the reminder file
   `src/components/aerd/treatment-reminder.tsx` contains the save first fix;
   `removeAccount` in `src/components/aerd/extras.tsx` wipes the local store.
   If any one is missing, STOP. Cloning the unfixed code clones the bugs.
2. Work in a Codespace on the live repo, same as the fix batch. This VM has no
   working GitHub auth; repo work happens in the signed in browser session.
3. File names keep their `aerd-` prefixes (`aerd-store.ts`, `aerd-consent.ts`,
   and the rest). They are internal only. Renaming them is churn and risk, and
   the sisters kept theirs. What must be clean is everything a user can see,
   plus the identity values in Part 2.

## Part 1 — the new repo

1. Create a new GitHub repo under Reymm named **broncdaily-app**. One line on
   the name: it says what it is, matches the kindlight-app pattern, and leaves
   the door open for the Android side later.
2. Seed it with the full contents of Reymm/screenshot-to-sight-2955 at the
   fixed commit from step 0 (the commit after the fix batch's fifth commit).
   Copy the tree, not the git history of the AERDaily repo: the new repo
   starts with one commit, `BroncDaily seeded from fixed AERDaily code`.
   Exception: keep `.github/workflows/` exactly as seeded, including the asset
   check step the fix batch added to `ios.yml`.
3. Run `node scripts/check-assets.mjs` against a fresh web build inside the
   new repo before any swap work. It must pass on the seed. If it fails on the
   seed, STOP and report; the seed is not the fixed code.
4. Everything below happens in broncdaily-app only. The AERDaily repo is read
   only reference from here on. Do not push anything back to it.

## Part 2 — identity swap

### 2.1 App identity

- `capacitor.config.ts`: appId `com.aerdaily.app` → `com.broncdaily.app`;
  appName `AERDaily` → `BroncDaily`.
- iOS export pairing in `.github/workflows/ios.yml` (the ExportOptions step):
  `com.aerdaily.app` → `com.broncdaily.app`, profile name `AERDaily App Store`
  → `BroncDaily App Store`. The workflow's artifact name `aerdaily-ios` →
  `broncdaily-ios`. The build number rule stays run number + 100, so the first
  run of this repo makes build 101.
- Every user facing `AERDaily` becomes `BroncDaily`: page titles, the setup
  intro, modal titles in `src/components/aerd/app-shell.tsx`, the Supporter
  screen heading in `src/components/aerd/extras.tsx`, the notification title
  in `src/lib/aerd-reminders.ts` (it is the string `AERDaily` in
  `sendTestReminder` and in `syncNativeReminders` — both become `BroncDaily`),
  the doctor report header, the share text in `src/lib/aerd-share.ts`, and
  the page head in `src/routes/__root.tsx`.
- The eyebrow line in setup, `Your daily AERD companion`, becomes the headline
  from Part 4.1.

### 2.2 Supporter products and purchases — the honest v1 position

BroncDaily has no App Store products, no RevenueCat app, and no Stripe
products of its own yet. Those are a later step and are NOT part of this
TestFlight build. So for v1:

- In `src/components/aerd/extras.tsx`, `SUPPORTER_TIERS` ids become the future
  BroncDaily ids, so nothing in the code names another app's products:
  `com.broncdaily.app.supporter.monthly`, `com.broncdaily.app.supporter.tier499`,
  `com.broncdaily.app.supporter.tier999`. Prices stay 1.99 / 4.99 / 9.99.
- In `src/lib/aerd-purchases.ts`, set both `RC_KEYS` values to empty strings.
  Reason: the seeded keys are AERDaily's RevenueCat keys. With empty keys the
  existing code fails safe — `initPurchases` catches, returns null, and every
  purchase function is a quiet no op. Never ship BroncDaily with AERDaily's
  keys in it.
- In `extras.tsx`, delete the `WEB_SUPPORT_LINKS` Stripe URLs. They are
  AERDaily's hub Stripe products; a BroncDaily user must never land on them.
  Replace the record's values with empty strings.
- Gate the purchase action on native: in `SupporterScreen`, the Become a
  supporter button does not call `buyTier` and does not open any link in v1.
  Tapping it shows this line in place of the form's submit result, APP COPY:
  `Supporter sign ups open soon. Every feature in BroncDaily is free either way.`
  The tier cards, the supporter copy (Part 4.9), the share line, and the
  Restore purchases button all stay hidden on native in v1: with no products
  there is nothing to restore, so remove the Restore button from the native
  branch. Keep the code paths intact behind the gate so the later RevenueCat
  step only has to fill in keys, ids, and links.

### 2.3 Backend identity — hard stop built in

The seeded code points at AERDaily's Supabase project
(`src/integrations/supabase/client.ts`). BroncDaily data, backups, and consent
events must never land in AERDaily's tables: the research pool is per disease
and a bronchiectasis consent row inside the AERD pool poisons both.

- Create a separate Supabase project for BroncDaily, named `broncdaily`,
  following the AERDaily project's shape: same tables (`user_backups`,
  `consent_events`, and the rest the code expects), same row level security,
  same server functions including `deleteMyAccount` from
  `src/lib/account.functions.ts` with the fix batch's error checking intact.
  The AERDaily repo's migrations and the live AERDaily project settings are
  the model; read them, do not guess table shapes.
- Point `client.ts` at the new project's URL and anon key. Anon keys are
  public client values and live in the code the same way AERDaily's do.
- If a separate Supabase project cannot be created in the session, STOP and
  report. Do not build or upload a BroncDaily build that writes to AERDaily's
  database, not even for internal testing.

### 2.4 On device storage keys

Rename the app owned localStorage keys so the clone carries its own names:
`aerd-private-v1` → `bronc-private-v1` (the `STORAGE_KEY` constant in
`src/lib/aerd-store.ts` and every direct use), `aerd-last-backup` →
`bronc-last-backup`, `aerd-backup-off` → `bronc-backup-off`, `aerd-notified` →
`bronc-notified`, plus the reading language and country keys the country pass
persists choices under (find their exact names in the live repo and swap the
`aerd` prefix for `bronc` the same way). Grep proof at Part 2.5.

### 2.5 Grep proofs for Part 2 (run all, report counts)

- `grep -rn "com.aerdaily.app" src capacitor.config.ts .github` → zero.
- `grep -rn "aerdaily\.com\|help@aerdaily\|matt@aerdaily" src` → zero. (The
  placeholder support address from Part 6 is `help@broncdaily.com`; it is
  flagged there and is the one deliberate exception to clean naming, because
  the domain is not bought yet.)
- `grep -rn "AERDaily" src` → every remaining hit must be inside the family of
  apps section on the About page (Part 4.10), where AERDaily is named as a
  sister app. List each remaining hit in your report with its file.
- `grep -rn "AERD" src` → same rule: sister app mentions on About only. Watch
  for `AERD` hiding inside words in the data files (Part 4 swaps most of
  them; this grep is the net).
- `grep -rn "aerd-private\|aerd-last-backup\|aerd-backup-off" src` → zero.
- `grep -rn "buy.stripe.com" src` → zero.
- File names with `aerd-` prefixes are expected and are not failures.

## Part 3 — branding

Branding files are being made in parallel and land at
`~/workspace/aerd-app/branding-broncdaily/`. Expected there: the app icon
(1024), the full lockup (three circles row over the BroncDaily wordmark), and
the share card (1200x630). **If that folder is missing or any of the three
files is absent, STOP and report. Do not draw substitute art and do not reuse
the AERDaily icon.**

1. Icon: replace the app icon everywhere the seeded code and the iOS project
   carry it, using the BroncDaily icon file, the same sizes and slots AERDaily
   uses. The wordmark treatment comes from the lockup: `Bronc` in the strong
   colour, `Daily` in the soft colour, same rounded letters as the family.
2. In app logo: the `Logo` component (used in setup and headers) takes the
   BroncDaily lockup asset instead of the AERDaily one. If the seeded code
   draws the logo from an asset in `public/` (the fix batch put
   `aerdaily-logo-full.png` there as a packaged asset), put the BroncDaily
   lockup in `public/` under the name `broncdaily-logo-full.png`, point the
   code at it, and delete the AERDaily file from `public/`.
3. Colourway: read the two brand colours off the BroncDaily lockup (strong and
   soft). Swap them into the theme in the same places the sisters swapped
   theirs: the CSS custom properties for primary and accent (and their soft
   background partners, the `teal-soft` style utility classes) in the repo's
   stylesheet, the splash and status bar colours in the iOS project and
   `capacitor.config.ts` if present, and any hard coded AERDaily teal hex in
   components (grep for the AERDaily primary hex from the stylesheet and work
   the list). N ERD went deep blue and EREA went warm terracotta by this same
   route; BroncDaily follows its own logo the same way.
4. Share card: put the BroncDaily 1200x630 card in `public/` as
   `broncdaily-share-card-1200x630.png`. In `src/routes/__root.tsx`, the
   `SHARE_IMAGE` value becomes the local path `/broncdaily-share-card-1200x630.png`
   for the TestFlight build (there is no BroncDaily website yet, so no remote
   URL). Delete `aerdaily-share-card-1200x630.png` from `public/` after the
   swap. The asset check from the fix batch must still pass with the new
   files; extend its named photo list only if the script pins file names.

## Part 4 — content swap (all facts from the content pack)

### 4.1 Headline and Home

- Inside headline, APP COPY: `Your Daily Bronchiectasis Companion`. It goes
  where `Your Daily AERD Companion` sits today (Home header and the setup
  eyebrow from Part 2.1).
- Home keeps its shape and order: greeting, daily line, research card slot,
  check in panel, daily moment, treatments due, the nourishment section slot,
  news. Two swaps inside that shape:
  - The nourishment section (the Omega Diet card) is deleted. In its place,
    nothing on Home in v1; the Eat and drink content lives under Eat
    (Part 4.4).
  - The medicine checker slot on Home is replaced by the flare up card
    (Part 4.5). When no flare up is flagged, that slot shows a quiet status
    card, APP COPY title: `Your lungs today`, body from the latest check in:
    last sputum colour, clearance done or not yet, and the line
    `A flare up usually builds over two days. Your daily check in is what spots it.`

### 4.2 The daily check in — 10 fields

The store today (`src/lib/aerd-store.ts`) keeps a check as a `values` array of
7 numbers matching the 7 AERD metrics in `METRICS` in `src/lib/aerd-data.ts`.
Keep that mechanism exactly: a check stays an array of picked option indexes,
so charts, the monthly score, and the doctor report keep working untouched.
Reconciliation note, stated once: content pack fields 1 to 9 are stored
answers; field 10, the flare up flag, is computed from the stored answers and
is never a question in the form.

Replace `METRICS` and the check form (in `src/components/aerd/pages.tsx` and
the check in modal) with these nine stored fields. Labels and options are APP
COPY from the content pack, in our own words, no BEST wording, no BEST score,
no BEST name anywhere in the app:

1. Sputum amount today: `None`, `Less than a teaspoon`, `Teaspoon to egg cup`, `Egg cup to cup`, `More than a cup`
2. Sputum colour today: `None`, `Clear or white`, `Pale yellow`, `Yellow`, `Green`, `Dark green`, `Blood stained`
3. Cough today: `None`, `Mild`, `Moderate`, `Severe`, `Very severe`
4. Breathlessness today: `None`, `Only on hills or hurrying`, `Walk slower than others`, `Stop after a few minutes`, `Too breathless to wash or dress`
5. Energy today: `Not tired`, `A little tired`, `Tired but managing`, `Tiredness stops some things`, `Too tired for usual activities`
6. Cold or flu signs today: `None`, `Sore throat or runny nose`, `Fever`, `Feel like an infection is coming`
7. Airway clearance done today: `Not yet`, `Once`, `Twice`, `Three or more`; plus a method pick: `Breathing exercises`, `Device`, `Nebuliser first`, `Exercise`, `Other`
8. Daily pill taken today (shown per treatment the person has added in Meds, Brinsupri first): `Taken`, `Missed`, `Not on it`
9. Antibiotics today: `None`, `Daily prevention dose`, `Flare up course day` plus the course day counter the app keeps from the course start date

Store changes that follow, all in `aerd-store.ts` and its users:
- `checkSchema`: `values` length becomes the new field count (9, with field 7
  storing amount and method as two entries, so 10 stored numbers; pick one
  shape, state it in your report, and keep the schema, the form, and the
  score function in agreement).
- The AERD only check fields go: `rescue` and `puffs` (rescue inhaler) and
  `rinse` do not carry over. Triggers list (`TRIGGERS` in `aerd-data.ts`) is
  replaced with bronchiectasis flare triggers, APP COPY: `Cold or flu going around`, `Missed clearance`, `Missed medication`, `Cold or dry air`, `Smoke or dust`, `Tired or run down`, `Unknown`.
- The monthly score keeps its shape (average of the day scores) with a plain
  label, APP COPY: `Monthly symptom score`. It is our own score. Never call it
  BEST.
- Field 10, the flare up watch: after each saved check in, compare fields 1
  to 5 against the person's own usual level (their median over their earlier
  checks, or the first week until enough history exists). When three or more
  are worse than usual on two days in a row, set the flare up flag that
  Part 4.5 shows. The rule is the EMBARC consensus shape from the content
  pack: three or more symptoms worse for at least 48 hours.

### 4.3 Meds — pills, clearance routines, nebuliser cycles

The Meds screen keeps its frame (treatment cards, the fixed reminder code from
the fix batch, the treatments library). The injection machinery does not copy:

- Delete: the injection site rotation (`SITES` in `aerd-data.ts` and its uses
  in setup and Meds), the shot countdown, the per shot reaction log
  (`shotReactions` in the store, the `shotreaction` extra form), and the
  Fasenra style interval switching in the presets.
- `PRESETS` in `aerd-data.ts` becomes the content pack Section 2 shelf:
  Brinsupri once a day (10 mg or 25 mg as prescribed); long term macrolide on
  its set days (azithromycin three times a week is the preset pattern);
  nebulised saline; bronchodilator inhaler; inhaled antibiotic with its cycle.
  Each preset carries its usual schedule as a tracking preset, with the same
  not a prescription note AERDaily uses, reworded for pills and routines.
- Airway clearance plan card on Meds, beside the pills: method, times per
  day, minutes per session, reminder times, and a done tick that feeds check
  in field 7. Clearance reminders use the same fixed reminder code as
  treatments (save first, ask second, test button works).
- Nebuliser and inhaled antibiotic cycles: a treatment can carry an on and
  off cycle (28 days on, 28 days off is the preset pattern from the content
  pack; mark the cycle wording TO VERIFY against the drug's own patient
  leaflet before any store build — for the internal TestFlight build the
  preset pattern ships with the not a prescription note). The card shows the
  current cycle day.
- Side effect notes: each treatment card gets the simple dated free text note
  field the content pack specifies, in place of the shot reaction log.
- `TREATMENT_INFO` and the treatments library content become the content pack
  Section 2 shelf written plain: what it is, how it is taken, what to watch
  for. Brinsupri's card carries its approval facts per country from Part 5,
  never a price outside the US, and the US price only as a list price if it
  appears at all.

### 4.4 Eat shrinks to Eat and drink

- The Eat tab stays in the tab bar with the label APP COPY: `Eat and drink`.
- Delete: the food checker (the Can I eat this lookup and the live USDA
  search wiring in `src/lib/aerd-live.ts` and `src/components/aerd/live-lookup.tsx`
  food half), the recipes library, the meal planner, and the 91 dish photos
  (`public/food/` and `src/lib/aerd-food-photos.ts`, `aerd-food.ts`,
  `aerd-recipes.ts`, `aerd-omega.ts`). The asset check must pass with them
  gone; remove their entries from any list the check reads.
- In their place, one short scroll of Learn style cards, content from the
  content pack Section 5: fluids and mucus; eating enough and keeping a
  healthy weight; eating on breathless days (small frequent meals, protein);
  reflux care and meal timing. The fluids and reflux cards carry the content
  pack's TO VERIFY flag in your report: their advice lines need a citable
  source before any store build. For the internal TestFlight build, write
  those two cards as general information in the same careful shape as the
  weight card, which is sourced (BMJ Best Practice, healthy BMI guidance).
- No food checker means the Home food slot is already handled in Part 4.1.

### 4.5 The checker slot becomes the flare up card

- Delete the medicine checker as a feature: the Can I take this lookup, the
  `AVOID` list in `aerd-data.ts`, the openFDA medicine search half of the live
  lookup, and every NSAID and aspirin danger text in the app, including the
  wallet card's aspirin warning (Part 4.11) and myth content about
  painkillers (Part 4.6). Grep proofs: `grep -rni "nsaid\|aspirin" src` →
  hits allowed only inside the family of apps About section if any, and in no
  BroncDaily feature copy. Report every hit.
- The flare up card (shown on Home when the Part 4.2 watch flags), APP COPY
  from the content pack, word for word:
  - Title: `Possible flare up`
  - Body: `Three or more of your symptoms have been worse for two days. That pattern can mean a chest infection starting. Follow your personal action plan, and contact your care team if you do not have one or you are getting worse.`
  - Urgent line: `Coughing up blood, severe breathlessness, or chest pain needs urgent care today.` — followed by the saved country's emergency number from the Part 5 bundle, the same way the family apps render country emergency facts.

### 4.6 Learn library

`src/lib/aerd-research.json` and `src/components/aerd/research-library.tsx`
keep their shape. Replace the article set with bronchiectasis topics built
from the content pack, each with its source named the way AERDaily names
sources (`SOURCES` and `SOURCE_TITLES` in `aerd-data.ts` get the content
pack's source list: BTS and ERS guidance summaries, BMJ Best Practice, the
Bronchiectasis and NTM Association, Insmed approval releases, the BEST paper
for the diary background without copying its wording):

- What bronchiectasis is and the vicious cycle
- Airway clearance, the cornerstone (methods, devices, how long, how often)
- Sputum colour, what it tells you
- Flare ups: spotting one, the 14 day course, when hospital is the right call
- Brinsupri: what it is, how it works, the trial results in plain words
- Long term antibiotics and why the checks come first (NTM, heart, hearing)
- Nebulised saline and inhaled antibiotics
- Vaccines as part of standard care
- Tiredness, sleep, and broken nights
- Explaining bronchiectasis to people who have never heard of it
- One card only on sinus trouble as a companion condition, pointing people to
  their care team. No polyp content, no rinse instructions, no smell and
  taste content anywhere.

The myth library (`MYTHS`) is rewritten for bronchiectasis or removed if a
topic has no sourced answer; never carry an AERD myth across.

### 4.7 Low mood — copies

The low mood section copies unchanged in shape and behaviour, crisis lines
coming from the saved country bundle (Part 5). Portfolio rule, every app, no
exception. Only the app name inside its texts changes.

### 4.8 Research card — copies with a new wording version

The research card from the fix batch copies exactly in behaviour: in the Home
flow, only after a saved check in, never at open, baseline stamping and all.
Changes, and only these:

- In `src/lib/aerd-consent-schema.ts`, the version constant becomes
  `research-v1-bronc-2026-11-29`. Why this string: it follows the existing
  pattern (`research-v` + number + date) and adds `bronc` so a consent record
  from this app can never be confused with an AERDaily one when the pools sit
  side by side under Helping Groups.
- The card body and expander keep the fix batch's approved words. They do not
  name the condition today ("this condition" carries over as written) and
  they never name Helping Groups. Do not rewrite them.
- The consent events land in BroncDaily's own Supabase project (Part 2.3),
  pooled per disease under Helping Groups by design.

### 4.9 Supporter copy

The Supporter screen keeps its shape, tiers, and the Part 2.2 gate. Copy,
APP COPY, adapted from AERDaily's settled supporter words with the honesty
swap (Matt did not build this one from his own condition):

- Heading: `BroncDaily Supporter`
- `BroncDaily is free, and it will stay free. It was built with the bronchiectasis community, for people who manage airway clearance, nebulisers, and flare ups every day and had no daily app of their own.`
- `If the app helps you, you will be able to support it for $1.99, $4.99 or $9.99 a month. Support keeps BroncDaily running and growing, and it helps build the next free app for the next group that has been overlooked.`
- `And if you share it with someone who needs it, that is support enough.` — this line stays word for word, no changes, ever.
- `And if you never pay a cent, nothing changes. The app is yours either way.`
- Sign off: `Thank you. Matt`
- The subscription small print under the form keeps AERDaily's shape with
  BroncDaily and the Part 6 placeholder address swapped in.
- Flag in your report: this copy is new writing in AERDaily's shape. It is
  fine for the internal TestFlight build. Matt sees it before any store use,
  same as the About.

### 4.10 About page — draft in this pack, flagged for Matt

The About keeps the v4 shape: family photo slot is NOT used here (that photo
belongs to AERDaily's story, not this one — use the BroncDaily lockup at the
top instead), one short About, the support blurb separate and short, the
family of apps section, the open door email close. Draft, APP COPY, written
for this pack:

`BroncDaily is a daily companion for people living with bronchiectasis that is not caused by cystic fibrosis. Track your sputum, your cough, and your clearance routine. Spot flare ups early. See your patterns.`

`My name is Matt. I do not live with bronchiectasis. I live with a different lung condition, and I know what daily management takes. I built BroncDaily with the bronchiectasis community, and every suggestion gets read. Good days and bad days are both normal here, and it is okay to not be okay.`

`BroncDaily is always free.`

Support blurb, separate and short:

`I fund BroncDaily myself through Helping Groups, and I will keep building it either way. If you share it with someone who needs it, that is support enough.`

Family of apps section, same shape as the sisters: title APP COPY
`Part of a family of apps`, entries for AERDaily (aerdaily.com), N ERD
(nerdaily.com), EREA (ereadaily.com), Nasal Polyps Daily marked coming soon,
and BroncDaily as this app with no link. This section is the one place the
names AERDaily and AERD may appear (Part 2.5).

Close, APP COPY: `Questions or ideas, write any time.` followed by the Part 6
placeholder address, marked as placeholder in your report.

**Flag: this About draft and the Part 4.9 supporter copy are for Matt's eyes
before any store use. They are honest that he does not have bronchiectasis
and that the app was built with the community. Do not add a personal story,
a photo of Matt or his family, or any line that implies he lives with this
condition.**

### 4.11 Wallet card, doctor report, forms, news, daily lines

- Wallet (emergency) card copies as a feature with bronchiectasis content:
  diagnosis, clearance method, regular inhalers and nebulisers, long term
  antibiotics, allergies, specialist contact, emergency contact. No aspirin
  warning. Title stays the family pattern, APP COPY: `Emergency card`.
- Doctor report (`src/components/aerd/doctor-report.tsx`) copies in shape:
  check in summary over the new fields, clearance record, treatment list with
  cycle days, antibiotic courses, flare up count. The flare up count is the
  number researchers and doctors ask for first; make sure it is on the report.
- Extra forms (`EXTRA_TITLES` in `extras.tsx`): `mood` copies. `peak` (peak
  flow) and `flare` (asthma flare) and `shotreaction` and `burst` (steroid
  burst) do not copy. In their place one form, APP COPY title: `Log a flare up`,
  fields: date, symptoms worse (the five watch fields as picks), antibiotic
  started and which, care taken (action plan, care team contacted, hospital),
  note. It writes to the same flare store the Part 4.2 watch reads, replacing
  the asthma flare shape.
- The profile's `surgeries` list and the alcohol log do not copy (sinus
  surgery and alcohol reaction content are AERD). Remove both from the
  profile schema, setup, and the export. The cycle tracker
  (`cycle-tracker.tsx`) is generic and copies untouched.
- News (`src/lib/aerd-news.ts`): the hand filled AERD items do not copy.
  Replace with two sourced BroncDaily items (Brinsupri's US approval,
  Aug 2025, Insmed; World Bronchiectasis Day, July 1, Bronchiectasis and NTM
  Association) or an empty state if dates cannot be confirmed at build time.
  Never ship AERD news in this app.
- Daily lines (`src/lib/aerd-daily.ts`): the 400 AERD lines do not copy. The
  content pack is explicit that this app gets its own pass, not a find and
  replace. For the internal TestFlight build, ship a starter set of 30 lines
  written from the content pack's themes (clearance done is a win, tired days
  count too, mucus is information not failure), no hyphens, no AERD content,
  and flag the full set as a named follow up in your report.
- Setup flow (`Setup` in `app-shell.tsx`): step 1 presets become the
  Part 4.3 shelf. Step 2 loses the injection site select and gains the
  clearance plan (method, times per day). The intro eyebrow takes the
  Part 4.1 headline. Everything else about setup (no password, email
  optional, backup on) copies word for word in behaviour.

## Part 5 — countries: six, English only

BroncDaily v1 ships the United States, the United Kingdom, Ireland, Canada,
Australia, and New Zealand. English only. India is deliberately out (content
pack Section 6: no drug approval, no community source, all facts new work).

1. The flag picker shows only these six countries, on first open and in
   Settings, in this order: United States, Canada, United Kingdom, Ireland,
   Australia, New Zealand. Remove the India bundle and every India reference
   from the picker. Language choices: English only — the French dictionary
   wiring stays in the code (it is fleet machinery) but no French choice is
   offered in this app in v1.
2. Build the BroncDaily country facts file first, before wiring any bundle:
   `~/workspace/aerd-app/broncdaily-country-facts-nov29.md`, following the
   AERDaily file (`aerd-country-facts-nov28.md`) slot for slot: emergency
   number, crisis line, consent age, medicine names and availability,
   pharmacy facts, find a doctor route, and the care route wording that
   differs (respiratory physiotherapy and sputum culture routes here).
   Every fact carries its source in the file, exactly like the model. Facts
   you cannot source get marked TO VERIFY in the file and the bundle ships
   the careful version (route through a GP or care team, no named service).
3. The drug status lines are the content pack's, per country, and they are
   the whole point of the bundles:
   - United States: Brinsupri approved Aug 12, 2025, age 12 and up, 10 mg or
     25 mg once a day (Insmed FDA release).
   - United Kingdom: licensed by MHRA Feb 20, 2026, but NOT routinely funded
     on the NHS — NICE appraisal TA1188 terminated Aug 2026 with no
     recommendation. The UK bundle must say licensed and not routinely NHS
     funded, in those plain terms, and nothing stronger.
   - Ireland: covered by the EU approval, Nov 18, 2025, 25 mg, two or more
     flare ups in the prior 12 months.
   - Canada: Brinsupri is NOT approved. The Canada bundle's Brinsupri card
     reads, APP COPY: `Brinsupri is not approved in Canada yet. The rest of BroncDaily works the same here, because daily care is the core of it.` TO VERIFY Health Canada status again during this step, on a Health Canada source, and update the facts file if it changed.
   - Australia and New Zealand: approval status TO VERIFY on the regulator
     (TGA, Medsafe) during this step. The content pack found no approval
     announcement for either as of Nov 29, 2026. Until sourced, both bundles
     carry the same not approved yet line shape as Canada.
4. Emergency and crisis facts per country come from the verified facts file
   in step 2, never from memory and never copied from AERDaily's bundles
   without rechecking them against the file's sources. Where AERDaily's file
   already verified a slot for the same country (for example UK 999 and
   Samaritans 116 123), the BroncDaily file may cite the same source — the
   verification is the file, not the copying.
5. The research consent age gate the country pass built into the eligibility
   helpers carries over per country with the BroncDaily bundles. Do not weaken
   it. Where a bundle requires verified parental consent and the app has no
   parental verification, the research card stays blocked for minors in that
   country, same as the fixed AERDaily behaviour.
6. Vaccine facts per country are TO VERIFY in the facts file (schedules
   differ) before the Learn vaccine card names any country's schedule; the
   card ships generic (yearly flu, pneumococcal, COVID as standard care)
   until then.

## Part 6 — contact and legal

**OPEN ITEM FOR MATT, flagged, not solved here:** broncdaily.com is NOT
bought and no BroncDaily mailbox exists. The app needs a support address in
Settings, the About close, the privacy page, and the supporter small print.

- Placeholder for the internal TestFlight build, used in all four places:
  `help@broncdaily.com`, written in code as a single constant named
  `SUPPORT_EMAIL` with this comment above it, word for word:
  `// PLACEHOLDER: broncdaily.com is not bought and this mailbox does not exist yet. Replace before any store submission.`
- Every other AERDaily address (`help@aerdaily.com`, `matt@aerdaily.com`)
  comes out (Part 2.5 grep proves it). Matt's own contact inside the app is
  the placeholder only; do not put a personal Gmail anywhere.
- **This placeholder cannot ship to a store.** It is acceptable only because
  this build is internal TestFlight for Matt. The fix is Matt's call later:
  buy the domain and make the mailbox, or point the app at a Helping Groups
  address. Your report lists this as open item number one.
- Privacy page (`PrivacyPolicy` in `extras.tsx`, `src/routes/privacy.tsx`,
  and the public page in `public-pages.tsx`): copy the fixed AERDaily page
  with these swaps and no others: AERDaily → BroncDaily throughout; the
  research paragraph takes the canonical wording from
  `research-sharing-wording-canonical-nov28.md` with the condition swapped to
  bronchiectasis and the Part 4.8 version string; the support address becomes
  the placeholder; the delete and backup paragraphs keep the fix batch's new
  wording exactly (delete removes the phone copy and the backup together,
  backup stays off after delete). The stored data description must name the
  new check in fields honestly (symptom and routine logs), not AERD's.
- Terms and FAQ public pages: same name and address swaps, and the FAQ loses
  every AERD specific answer. When in doubt, cut the answer rather than
  reword it into a guess.

## Part 7 — build and ship to TestFlight

1. Commits, clear and separate, in this order, after the seed commit:
   1. `BroncDaily identity: name, bundle id, storage keys, backend, purchase gate`
   2. `BroncDaily branding: icon, lockup, colourway, share card`
   3. `BroncDaily check in: nine fields, flare up watch, triggers`
   4. `BroncDaily Meds: pills, clearance routines, nebuliser cycles; injections removed`
   5. `BroncDaily Eat and drink, flare up card, Learn library`
   6. `BroncDaily About, supporter copy, privacy, placeholder support email`
   7. `BroncDaily countries: six bundles, facts wired, India removed`
   Run the repo test suite in the Codespace before the last commit. Update
   the tests that pin AERD content (check field count, presets, consent
   version) to the BroncDaily values; all tests green. The asset check runs
   as part of the workflow; also run it once by hand after Part 4.4's
   deletions.
2. Apple side setup, following the established ASC API pattern (the scripts
   under `~/workspace/.kl-tools/` from the AERDaily, N ERD, and EREA work are
   the model; the BountyBay distribution certificate and the p12 in the
   Kindlight credentials folder are the signing set; never print key or
   password values):
   - Register the bundle ID `com.broncdaily.app` in the Apple account.
   - Create the provisioning profile `BroncDaily App Store` on the existing
     BountyBay distribution certificate and save it beside the sister apps'
     credentials, in `~/workspace/aerd-app/credentials-broncdaily/`.
   - Create the App Store Connect app record: name BroncDaily, bundle
     `com.broncdaily.app`, SKU `broncdaily-ios`, all countries, manual
     release. No listing copy, no prices, no subscriptions are entered in
     this job — the record exists so TestFlight can receive the build.
   - Add the new repo's GitHub secrets the iOS workflow needs, same names as
     the AERDaily repo uses (`IOS_P12_B64`, `IOS_PROFILE_B64` from the new
     profile).
3. Run the `iOS (wrapper IPA)` workflow manually on broncdaily-app main. The
   first run is run #1, so the IPA's CFBundleVersion must read **101**. If
   the run fails, report the failing step and its error text. Do not
   improvise a second route.
4. Download the `broncdaily-ios` artifact and save the IPA to
   `~/workspace/aerd-app/artifacts/broncdaily-run1/App.ipa`. Verify from the
   package itself, not from reports:
   - `CFBundleVersion` reads **101**, bundle id reads `com.broncdaily.app`.
   - Extract the AppIcon and eyeball it large: it is the BroncDaily icon from
     Part 3, not the AERDaily one.
   - The three packaged photos the code references are physically inside
     `Payload/App.app/public/` (the lockup and share card from Part 3, plus
     any other referenced image), and the asset check passed in the run log.
   - The compiled bundle contains `research-v1-bronc-2026-11-29`,
     `Your Daily Bronchiectasis Companion`, and `Send a test reminder`; and
     contains zero `com.aerdaily.app`, zero `help@aerdaily.com`, and zero
     `AERDaily` outside the family of apps section (grep the bundle text and
     account for every hit).
   - The bundle contains no `omega` diet content and no `Dupixent` (two quick
     greps that prove the biggest AERD leftovers are gone).
5. Upload with the prepared ASC pattern: adapt
   `~/workspace/.kl-tools/aerdaily-asc-upload-run113.py` into
   `~/workspace/.kl-tools/broncdaily-asc-upload-run101.py` (IPA path and build
   101), run it, and poll until processingState reads VALID. Then adapt the
   TestFlight attach script the same way: create or use the internal group
   `Internal Testers` on the BroncDaily record, attach build 101, and confirm
   Matt (matt@bountybay.co) is a tester on it.
6. Report: processing state, TestFlight state, tester confirmation, the grep
   counts from Part 2.5 and step 4, and every open item below that is still
   open.

## Part 8 — acceptance tests on a real phone (Matt's checklist)

Nothing in the Codespace or the IPA can prove these. They are written for
Matt, in order, on the TestFlight build:

- [ ] First open shows the flag picker with exactly six countries: United
      States, Canada, United Kingdom, Ireland, Australia, New Zealand. No
      India. Picking Canada shows the Canada facts, including the Brinsupri
      not approved line.
- [ ] Setup has no injection site question. It asks for treatments and a
      clearance plan instead.
- [ ] Nothing appears at open. Do the first check in: all nine fields are
      there, sputum colour and clearance included, and the research card is
      sitting in the Home flow after it, not over it.
- [ ] Add Brinsupri in Meds, turn its reminder on, tap Send a test reminder
      on the Reminders screen: a BroncDaily notification arrives one minute
      later.
- [ ] Home shows the salmon free, omega free layout: no food checker, no
      medicine checker, Eat tab reads Eat and drink.
- [ ] About reads as written for this community, names Matt honestly as the
      builder who does not have bronchiectasis, and the family of apps
      section lists the sisters.
- [ ] Delete my account, agree, close the app, reopen: account gone, no
      logs, flag picker and setup show, backup shows off. (Same test that
      caught build 112.)
- [ ] Supporter screen shows the tiers and the share line, and the sign up
      button gives the opens soon line instead of a purchase sheet.

## Open items this pack flags for Matt (also list them in your report)

1. **Support email.** `help@broncdaily.com` is a placeholder. The domain is
   not bought and the mailbox does not exist. Must be fixed before any store
   submission: buy broncdaily.com and create the mailbox, or choose a Helping
   Groups address. TestFlight internal only until then.
2. **Branding files.** The pack stops if `~/workspace/aerd-app/branding-broncdaily/`
   is missing the icon, lockup, or share card. No substitute art.
3. **About and supporter copy.** New writing in this pack (Parts 4.9, 4.10).
   Fine for internal TestFlight. Matt reads both before any store use.
4. **Money wiring, later step, not this build:** App Store subscription
   products for `com.broncdaily.app.supporter.*`, a RevenueCat app for
   BroncDaily with its own keys, and BroncDaily Stripe products in the hub
   account. Until then the supporter gate in Part 2.2 is the honest state.
5. **BEST licence.** The check in tracks the same symptom ideas as the BEST
   diary in our own words, with our own score, and never uses its name or
   scoring. If Matt wants the real BEST score in the app, that is a
   University of Dundee permission ask first, same shape as SNOT 22.
6. **Country facts TO VERIFY list** in the facts file (Part 5): Australia and
   New Zealand drug status, Canada recheck at build time, per country
   vaccine schedules, and the fluids and reflux advice sources from
   Part 4.4.
