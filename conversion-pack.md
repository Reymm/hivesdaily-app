# HivesDaily conversion pack — Nov 29, 2026 (the surprise build)

Built by Claude Code from the BroncDaily codebase (broncdaily-app, head 4268648 — the newest fleet code: setup Continue fix, language machinery with fr-CA, transparent-logo pattern). Same method and same hard gates as the BroncDaily conversion. Work in a COPY of the broncdaily-app folder named hivesdaily-app inside the same Codespace. Do NOT touch broncdaily-app itself, do NOT touch the aerdaily-audit folder, no iOS or Android workflow runs.

## 1. Identity
- App name: **HivesDaily**. Condition: chronic spontaneous urticaria (CSU). Patients call it **chronic hives** (older name: chronic idiopathic urticaria). Use "chronic hives" in user-facing copy; "chronic spontaneous urticaria (CSU)" appears in Learn and the store subtitle only.
- Headline: "Your Daily Chronic Hives Companion."
- Tagline (share surfaces): "Built with the chronic hives community."
- appId / bundle / package: **com.hivesdaily.app** everywhere (capacitor config, workflows, tests).
- Supporter product IDs (buying OFF, "opens soon", exactly the BroncDaily pattern): com.hivesdaily.app.supporter.monthly / .tier499 / .tier999. No Stripe links anywhere.
- Support email placeholder: help@hivesdaily.com (the domain hivesdaily.com is available but NOT bought yet — flag this in the report, do not buy anything).
- Artwork is granted with this pack: hivesdaily-logo-full.png (in-app lockup — it has a white background baked in; give it the same transparent-background treatment the BroncDaily logo got, artwork otherwise unchanged) and hivesdaily-icon-final.png (app icon / PWA icons source; icon-512 stays only in the PWA manifest, never the in-app logo).

## 2. Database
- Create a NEW Supabase project named "hivesdaily" in the BountyBay org, region ca-central-1, through the Supabase dashboard in the browser (same as broncdaily was). Apply the same seed schema as broncdaily (user_backups and consent_events tables with RLS). In Authentication settings, turn "Allow anonymous sign-ins" ON from the start, and note the project ref in the report.
- The app must reference ONLY the new hivesdaily project (URL + anon key in .env). Zero broncdaily or aerdaily Supabase references anywhere in src or .env.
- RESEARCH_WORDING_VERSION = 'research-v1-hives-2026-11-29'. Consent design identical to the fleet: switches off by default, card after the first completed check-in (never at open), "Not now" returns once at +30 days, consent events timestamped with the wording version.

## 3. The daily check-in (the heart of this app — it IS the UAS7 diary)
Replace the bronchiectasis check-in fields with:
- Hives (wheals) today: 0 = none, 1 = mild (fewer than 20), 2 = moderate (20 to 50), 3 = intense (more than 50). Labelled in plain words with the counts.
- Itch today: 0 = none, 1 = mild (there, but easy to ignore), 2 = moderate (hard to ignore, still able to do things), 3 = intense (hard to bear, disrupts sleep and the day).
- Swelling (angioedema) today: yes/no. If yes, where (lips / eyelids / tongue / throat / hands / feet / other). Throat or tongue swelling shows the emergency line for the chosen country on the spot.
- Sleep last night: how much did itch disturb your sleep, 0–3.
- Antihistamine doses taken today: 0–4+ (many patients are prescribed up to four times the standard dose — copy must treat that as normal, never as an error).
- Treatment taken today (from their treatment list).
- Possible triggers (multi-select chips): stress, heat, sweating or exercise, pressure on the skin, tight clothing, alcohol, painkillers (NSAIDs), infection or illness, not sure.
- Mood and energy (carry over from the fleet check-in), plus how was today overall 1–10.
Weekly score: the app computes the UAS7 automatically — for each day, hives (0–3) + itch (0–3); the weekly score is the sum of the last 7 days' daily scores, 0–42, shown with the standard bands in plain words: 0 "no hives activity", 1–6 "well controlled", 7–15 "mild", 16–27 "moderate", 28–42 "severe". Label it "Your weekly hive score (UAS7)" and explain in one plain sentence that this is the same score specialists use. Show it on Home (this week so far, marked as partial until 7 days exist) and chart it in patterns. Monthly: a 4-question control check in our own words (how much the hives bothered you, how much they affected your life, how well treatment worked, how well controlled overall — each 0–4, total 0–16), presented as "Your monthly control check", never named UCT.
Charts must follow the fleet rules: real timeline axis (a gap day is a gap, never compressed), honest empty days, values exactly as logged. Chart the daily hive activity (hives+itch, 0–6), the weekly UAS7, itch vs sleep, and trigger counts.

## 4. Treatments (Meds tab)
Treatment routine with reminders, reusing the fleet machinery (injection schedules for Xolair every 4 weeks and Dupixent every 2 weeks; daily pills with dose counts for antihistamines). Starter treatment list:
- Antihistamines: cetirizine, levocetirizine, loratadine, desloratadine, fexofenadine, bilastine, rupatadine (dose and times per day; up-to-4x dosing supported without warnings).
- Famotidine (H2 blocker), montelukast.
- Xolair (omalizumab) injection, every 4 weeks. Dupixent (dupilumab) injection, every 2 weeks. Rhapsido (remibrutinib) tablets twice a day — US only for now: country facts mark it "approved in the United States; not yet approved in [country]" for the other five, verified wording, no guessing.
- Ciclosporin (cyclosporine), short steroid courses (prednisone/prednisolone bursts logged as dated events), epinephrine auto-injector carried (yes/no on the emergency card, not a schedule).
"HivesDaily does not prescribe" line stays, same as the fleet.

## 5. Learn library (write fresh, plain language, evidence note + source on each, same format as BroncDaily)
Topics: What chronic hives are (mast cells, why it is not an allergy to one thing, the autoimmune link in plain words); CSU vs hives that come and go (acute vs chronic, the 6-week line); Why antihistamines, and why up to four times the dose; The treatment ladder (what specialists try, in what order); Xolair, Dupixent and Rhapsido explained; Swelling (angioedema) and when it is an emergency; Triggers: what actually provokes hives and what is myth; The low histamine diet question (limited evidence, do not cut foods without a plan); Itch and sleep; Skin writing (dermographism) and pressure hives; Hives and stress; Will it go away? (honest: for many people it settles over a few years; nobody can promise when); Pregnancy and hives — talk to your doctor (short, careful); Questions to ask your specialist. Emergency card content per country (numbers below).

## 6. Eat and drink (shrunk, like BroncDaily)
No recipes library, no food checker. A short section only: Alcohol and hives; Painkillers and hives (NSAIDs can flare some people — check with a pharmacist, never stamp anything safe); The low histamine diet, honestly; Keeping a simple food and symptom note (points at the check-in trigger chips).

## 7. Countries and languages
- Six countries, same as BroncDaily: United States, Canada, United Kingdom, Ireland, Australia, New Zealand. Country picker first, same design. Store availability will be all countries (packaging phase, not this build).
- Country facts reuse the fleet's verified numbers for these six countries (emergency, crisis lines — carry from the BroncDaily/AERDaily country data exactly; do not retype from memory where the code already holds them). Consent ages and doctor routes carry over the same way. Drug shelves per country: Xolair approved for chronic hives in all six (phrase plainly); Dupixent for chronic hives: United States approved (April 2025); for the other five, phrase "ask your specialist — approval differs by country" unless verified in code sources; Rhapsido US only (see §4).
- Languages: English + Canadian French from the start, same machinery and same method as BroncDaily fr-CA (translate the full string set, locked strings exact, reading language separate from country facts).

## 8. Everything else carries over
Home structure (greeting, check-in card, this week at a glance with the weekly score, patterns, treatment routine, Learn, doctor report, share card, supporter card "opens soon"), low mood section with country crisis lines, doctor report (weekly scores list, treatments, swelling episodes count, trigger summary — in our own words), backup on by default with anonymous account, optional email linking (with the anonymous sign-in fix applied from the start), delete my account with the fleet behaviour, privacy page with the canonical research paragraph (HivesDaily names swapped in, hub pool named as Helping Groups in Settings/privacy only, never on the consent card), About page in the fleet pattern ("Built with the chronic hives community", no personal names — this app has no patient founder story; About says it is part of the Helping Groups family and was built by listening to the community), family-of-apps section listing AERDaily, N-ERD, EREA, BroncDaily and Nasal Polyps Daily (coming soon).

## 9. Hard gates for the report (same standard as BroncDaily)
Tests: full suite green, count stated, including new tests for the UAS7 math (hand-check: 7 days of hives 2 + itch 1 = daily 3, weekly 21, band "moderate"), partial-week handling, swelling emergency line per country, locked strings in fr-CA. Web build succeeds; the workflow asset check passes (report the leftover root script separately if it still fails, do not hide it). Zero references to broncdaily or aerdaily Supabase projects, zero Stripe links, supporter IDs exactly as §1, research version exactly as §2, in-app logo is the transparent hivesdaily lockup (icon-512 only in the manifest). Preview served on a public port (5175) and verified by screenshot: setup, Home with the weekly score card, check-in form, Meds, Learn list, Settings language switch in French. Stop before any store workflow. Report: head commit, test counts, the new Supabase project ref, every flag or shortcut taken, in plain language.
