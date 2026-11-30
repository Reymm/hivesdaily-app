# BroncDaily Content Pack

Built Nov 29, 2026. Content only. This is everything the clone job needs to swap AERD content out of the AERDaily frame and bronchiectasis content in. Organised under the seven headings from the brief so sections can lift straight in.

**Lines marked APP COPY are written for the app and follow Matt his no hyphen rule. Every other line is internal notes for the build. Facts that ship in the app carry a source. Anything not confirmed is marked TO VERIFY. Nothing is smoothed over.**

## What was reused from the Nov 28 research

From `~/workspace/research_notes/next-disease-community-no-app-20261129-0106/report.md` (researched Nov 28, 2026):

- US diagnosed population of about 500,000 (Insmed figure, widely cited).
- Community counts: the Facebook group called Bronchiectasis Lets Support N Share Awareness at about 14,000 members, and Lung Matters at about 6,700 members, about 20,700 across the two.
- The closest existing app is Care Central Bronchiectasis and NTM from the Bronchiectasis and NTM Association. It is an education and community app with downloadable tracker sheets. It is not a daily in app diary.
- Brinsupri list price of about 88,000 US dollars a year, with an ICER net price estimate of about 61,600 dollars a year.
- The rival shelf: Boehringer Ingelheim verducatib in Phase 3, Haisco and Chiesi florensocatib in Phase 3, Sanofi and Regeneron itepekimab past Phase 2.
- Trials use a daily electronic symptom diary. The Nov 28 report named the BEST tool delivered through Castor Connect in the ESCAPE trial. Section 3 below verifies what BEST actually tracks.
- Sanofi agreed in Nov 2026 to acquire Insmed for about 41 billion dollars, close expected first half of 2027.

Everything else in this pack was checked fresh on Nov 29, 2026 against drug maker, regulator, journal, and patient organisation sources, listed at the end.

---

## 1. The condition in plain words

Bronchiectasis means the airways in the lungs have become widened and damaged for good. Healthy airways clear mucus on their own. Damaged airways cannot, so mucus sits in the lungs, germs grow in it, and the person gets chest infection after chest infection. Each infection damages the airways a little more. Doctors call that loop the vicious cycle, and breaking it is the whole point of daily care.

The app covers bronchiectasis that is not caused by cystic fibrosis. Doctors shorten that to NCFB. Brinsupri is approved for that group, and it is the group the patient community is built around. People with cystic fibrosis have their own care world and their own apps. The clone should say plainly on its About screen that it is built for bronchiectasis outside cystic fibrosis. APP COPY candidate, see Section 7 for the headline set.

What a normal day looks like for someone living with it:

- A daily cough that brings up mucus, called sputum. For many people this is every day, not only when sick.
- Airway clearance sessions, often twice a day, using breathing techniques or a handheld device to loosen mucus and cough it out. Sessions run about 10 to 30 minutes each. Source: BMJ Best Practice summary of BTS guidance, airway clearance generally recommended 15 to 30 minutes, 2 or 3 times daily.
- Nebulised treatments for many people, such as salty water (hypertonic saline) to thin the mucus, and inhaled antibiotics for some.
- Tiredness that does not match how the day looked. Fatigue is one of the tracked symptoms in the trial diary for a reason.
- Flare ups, called exacerbations. More cough, more sputum, a change in sputum colour, more breathlessness, sometimes fever or coughing up blood. A flare up usually means a course of antibiotics, often 14 days, and a bad one means hospital. Source: BTS and ERS guidance as summarised in BMJ Best Practice and the BEST diary paper.
- Worry about the next infection. Coughing in public and carrying tissues or a spittoon cup is a normal part of life for this group, and it is one reason a private daily log matters to them.

Who gets it: it is more common in women and much more common with age. Average age in US, European, and Australian groups sits between 60 and 70. It can follow bad chest infections, immune problems, severe asthma, COPD, reflux with aspiration, and other causes. In many people no single cause is found. Sources: Henkle et al summary in CHEST; Expert Market Research epidemiology summary (women about 51.6 to 68 percent of cases across studies).

Counts, with sources:

- **United States:** about 500,000 diagnosed. Insmed puts diagnosed US patients at about 500,000 in its FDA approval release (SEC filing, Aug 12, 2025). The Bronchiectasis and NTM Association gives a range of 340,000 to 522,000 US adults (COPD Foundation release, Feb 18, 2025). Ship the round figure of about 500,000 or the range. Both are sourced.
- **Worldwide:** more than 1,000,000 diagnosed. Source: Bronchiectasis and NTM Association, via COPD Foundation release, Feb 18, 2025. The Nov 28 report flagged the worldwide figure as unverified at the time. It is now verified against the patient association own published estimate. It is an estimate, and the app should call it one if it uses it.
- **United Kingdom:** about 225,000 diagnosed in 2023 on the DelveInsight epidemiology model, and UK prevalence studies put the rate above 500 people per 100,000. Sources: DelveInsight Bronchiectasis Market report summary (about 224,976 UK diagnosed cases in 2023); Quint et al UK cohort as cited in CHEST and PLOS ONE (prevalence approaching 300 to 550 per 100,000 in 2004 to 2013, higher since). The two sources use different methods, so in app copy use words, not a hard count: hundreds of thousands of people in the UK live with it. TO VERIFY if a single exact UK count is ever needed for store copy.
- **Canada:** TO VERIFY. No solid national diagnosed count was found in public sources on Nov 29, 2026. Canadian research found is clinic level (for example a northern Alberta cohort study in PLOS ONE, 2023), not a national count. Do not ship a Canada number until one is sourced. The app does not need one to launch in Canada. The condition, the standard care, and the community are all present there. Only the drug approval differs, see Section 6.

---

## 2. The medicine shelf

### Brinsupri (brensocatib), made by Insmed

- **What it is:** a pill taken once a day. It is the first drug ever approved that treats bronchiectasis itself rather than only its infections. It blocks an enzyme called DPP1, which turns down the airway inflammation that drives the damage. Source: Insmed FDA approval release, Aug 12, 2025 (SEC filing).
- **Approval, United States:** FDA approved Aug 12, 2025, for adults and children 12 and older with non cystic fibrosis bronchiectasis. Doses are 10 mg or 25 mg, one tablet once a day, with or without food. If a dose is missed, take the next one at the normal time the next day. Sources: Insmed release; FDA label as reproduced on OpenRx and Drugs.com.
- **Approval, European Union:** European Commission approved Nov 18, 2025, 25 mg only, for patients 12 and older who had two or more flare ups in the prior 12 months. Reviewed under accelerated assessment. Sources: Insmed EU approval release, Nov 18, 2025; EMA medicine overview as summarised in trade coverage of NICE TA1188.
- **Approval, United Kingdom:** MHRA granted a UK licence on Feb 20, 2026, same shape as the EU: 25 mg, age 12 and up, two or more flare ups in the past year. BUT NICE has not recommended it for routine NHS use. Its appraisal (TA1188) was terminated in August 2026 because the company did not provide an evidence submission. So in the UK the drug is licensed but not routinely funded on the NHS. The app UK facts must say exactly that and nothing stronger. Sources: MHRA announcement Feb 23, 2026; NICE TA1188.
- **Approval, Japan:** approved by the time of the Sanofi acquisition announcement (Nov 24, 2026), which lists Brinsupri as approved in the US, EU, UK, and Japan. Source: Sanofi acquisition release via Life Sciences British Columbia and PharmTech, Nov 24, 2026.
- **Approval, Canada:** TO VERIFY, and treat as not approved until proven. No Health Canada approval or submission record was found in public sources on Nov 29, 2026, and the Nov 24, 2026 Sanofi release lists approvals as US, EU, UK, and Japan only. Canada app facts must not list Brinsupri as available. If that changes, it changes on a Health Canada source, not a news story.
- **Price:** US list price about 88,000 dollars a year. Source: Nov 28 research, from ICER and Managed Healthcare Executive coverage. ICER estimated the net price at about 61,600 dollars a year. In app copy, if price appears at all, it appears as a US figure with the word list beside it. Prices are never shown for countries where the drug is not sold.
- **How well it works, for the Learn section:** in the ASPEN trial, people on Brinsupri had about 21 percent fewer flare ups a year at 10 mg and about 19 percent fewer at 25 mg than people on placebo, and their first flare up came later. Source: Insmed release and Healio coverage of ASPEN, Aug 12, 2025.
- **Ownership note for internal planning only, never app copy:** Sanofi agreed on Nov 24, 2026 to buy Insmed for about 41 billion dollars, close expected first half of 2027. The drug maker name in the app stays Insmed until that deal closes and the label changes.

### The standard daily stack (this is what most people actually take)

Brinsupri sits on top of standard care. It does not replace it. The Meds and Learn sections need the full stack:

- **Airway clearance, the cornerstone.** Every patient should be taught a clearance method by a respiratory physiotherapist. Common methods: active cycle of breathing, autogenic drainage, postural drainage, and handheld oscillating PEP devices such as Acapella and Flutter, plus exercise. Usually 15 to 30 minutes, 2 or 3 times a day. Sources: BTS guideline as summarised by BMJ Best Practice; ERS 2025 guideline references.
- **Nebulised saline.** Salty water through a nebuliser, normal saline or hypertonic saline at 3 to 7 percent, to thin mucus when clearance alone is not enough. Often taken after a bronchodilator. Sources: BTS and ERS guidance summaries.
- **Inhalers.** Bronchodilator inhalers (such as salbutamol, called albuterol in the US) for people with airflow blockage, often used before clearance or saline. Inhaled steroids only where there is also asthma or another reason. Source: BMJ Best Practice management approach.
- **Long term macrolide antibiotics.** For people with frequent flare ups, commonly three or more a year, a low dose macrolide such as azithromycin (often 250 to 500 mg three times a week) or erythromycin, taken long term to cut flare ups. Before starting, doctors must rule out NTM infection and check the heart tracing and hearing, because macrolides can affect both. Sources: BTS guideline summaries; EMBRACE, BAT, and BLESS trial references.
- **Inhaled antibiotics.** For people with Pseudomonas living in their lungs long term and frequent flare ups: nebulised colistin, gentamicin, tobramycin, or aztreonam, often in on and off cycles. Mostly off label in bronchiectasis outside cystic fibrosis, and the app must say specialist led, not self started. Source: ERS and BTS guidance summaries.
- **Flare up antibiotics.** A course of about 14 days, chosen from past sputum culture results. Common oral choices include amoxicillin, co amoxiclav, and doxycycline, with ciprofloxacin when Pseudomonas is involved, and IV antibiotics in hospital for severe flare ups. Sources: BTS guidance summaries.
- **Vaccines.** Yearly flu, pneumococcal, and COVID vaccines are part of standard care. Source: standard care summaries in the guideline roundups above. TO VERIFY the exact vaccine list per launch country before it ships in country facts, because schedules differ.

### The rivals coming behind Brinsupri

All three named rivals are DPP1 blockers aiming at the same job. Internal planning value only. None of this goes in app copy as promotion, but the Learn section can honestly say more drugs are in trials.

- **Verducatib (BI 1291583), Boehringer Ingelheim.** Phase 3 trial called AIRTIVITY, about 1,755 patients. Source: Nov 28 research.
- **Florensocatib (HSK31858), Haisco, with Chiesi.** Phase 3 trial called HOPE BE, estimated completion Jan 2027. Source: Nov 28 research.
- **Itepekimab, Sanofi and Regeneron.** An antibody, not a DPP1 blocker. Phase 2 complete in bronchiectasis. Source: Nov 28 research. TO VERIFY its current phase before any claim ships anywhere, since Sanofi now also owns the Brinsupri maker and plans can change.

TO VERIFY before the Meds library is finalised: current status of all three rival programs, checked on ClinicalTrials.gov or maker releases within a month of launch. Pipeline facts go stale fast.

---

## 3. The daily check in

AERDaily its check in asks how the person is today and logs symptoms, treatments taken, and flare signs. BroncDaily keeps that shape and swaps the fields. The field set below is built from the BEST diary, because BEST is the diary the bronchiectasis trials themselves use, and matching it makes the app its logs line up with what researchers and doctors already recognise.

**About BEST, verified:** BEST stands for Bronchiectasis Exacerbation and Symptoms Tool. It is a daily symptom diary made at the University of Dundee and published in Respiratory Research in 2020. It scores six things each day: cough, sputum volume, sputum colour, breathlessness, fatigue, and cold and flu type symptoms. Total score runs 0 to 26. In its validation study the average score at a stable baseline was about 7, and at the peak of a flare up about 16, so the score moves when a flare up starts. The ESCAPE trial gives BEST to patients daily on an electronic app (Castor Connect). Sources: Artaraz et al, Respiratory Research 2020; University of Dundee ESCAPE trial BEST diary card.

**Rights warning, internal:** BEST is a published research tool from the University of Dundee. The field list below uses the same symptom ideas in the app its own words and scales, the way any symptom diary would. Do not copy the BEST card its wording, its exact scoring, or its name into the app without permission from Dundee. If Matt wants the real BEST score in the app, that is a licence ask first, same as SNOT 22 was for AERDaily. TO VERIFY whether Matt wants to pursue that.

### Check in fields

Each field is one tap or one short pick, same as AERDaily. APP COPY labels carry no hyphens.

1. **Sputum amount today.** APP COPY options: `None`, `Less than a teaspoon`, `Teaspoon to egg cup`, `Egg cup to cup`, `More than a cup`. Why: BEST measures volume in kitchen measures because millilitres meant nothing to patients. Source: BEST paper.
2. **Sputum colour today.** APP COPY options: `None`, `Clear or white`, `Pale yellow`, `Yellow`, `Green`, `Dark green`, `Blood stained`. Why: colour is the single best at home sign of infection load, and the Murray sputum colour scale behind BEST runs clear to dark green with blood as its own flag. Source: BEST paper, Murray colour chart as cited there.
3. **Cough today.** APP COPY: `None`, `Mild`, `Moderate`, `Severe`, `Very severe`. Source: BEST cough domain.
4. **Breathlessness today.** APP COPY options mirror the standard MRC scale in plain words: `None`, `Only on hills or hurrying`, `Walk slower than others`, `Stop after a few minutes`, `Too breathless to wash or dress`. Source: BEST breathlessness domain, which uses the MRC dyspnoea score.
5. **Energy today.** APP COPY: `Not tired`, `A little tired`, `Tired but managing`, `Tiredness stops some things`, `Too tired for usual activities`. Source: BEST fatigue domain. This field does the job of the energy field in the brief.
6. **Cold or flu signs today.** APP COPY: `None`, `Sore throat or runny nose`, `Fever`, `Feel like an infection is coming`. Source: BEST systemic symptoms domain, which patients asked to have worded as cold and flu symptoms.
7. **Airway clearance done today.** APP COPY: `Not yet`, `Once`, `Twice`, `Three or more`. Then a method pick, APP COPY: `Breathing exercises`, `Device`, `Nebuliser first`, `Exercise`, `Other`. Why this field exists: clearance is the cornerstone treatment and the thing patients most often skip on bad days. It is not a BEST field. It comes from standard care. Source: BTS guidance via BMJ Best Practice.
8. **Brinsupri taken today**, shown only for people who add it in Meds. APP COPY: `Taken`, `Missed`, `Not on it`. Same pattern as every daily pill in the Meds section.
9. **Antibiotics today.** APP COPY: `None`, `Daily prevention dose`, `Flare up course day` plus a day counter the app keeps. Why: flare up courses run about 14 days and finishing them matters, and starting one is the event that confirms a flare up. Source: BTS flare up treatment guidance.
10. **Flare up flag.** The app watches the answers. When three or more of cough, sputum amount, sputum colour, breathlessness, and energy get worse than the person their usual level and stay worse into a second day, the app shows the flare up card. APP COPY for that card is in Section 5 notes. Why three or more: the international consensus definition of a bronchiectasis flare up is a worsening of at least three symptoms for at least 48 hours needing a change in treatment. Source: EMBARC and Bronchiectasis Research Registry consensus, as cited in the BEST paper.

### Which of these the drug trials track

- **Tracked by BEST, used in trials:** sputum amount, sputum colour, cough, breathlessness, fatigue (energy), and cold and flu symptoms. Six of the ten fields above.
- **Tracked as trial outcomes, not diary fields:** flare ups themselves. ASPEN its main measure was flare ups over 52 weeks, and time to first flare up. The app its flare up flag and antibiotic course log produce exactly that count. Source: Insmed ASPEN results, Aug 2025.
- **Not trial diary fields, kept for care reasons:** airway clearance done and method, daily pill taken, antibiotic day count. These are adherence fields. They matter to patients and doctors daily, and adherence is part of what any future research partner asks about, but no source says the ASPEN or ESCAPE diaries asked them. Stated plainly so nobody oversells the match.

---

## 4. Community

The feeler goes to the biggest groups first. Sizes below are the best public figures found, with their age stated. Facebook does not publish live counts to outsiders, so every group size here is a snapshot from a public source, not a live read.

**The two or three biggest groups, for the feeler:**

1. **Bronchiectasis Lets Support N Share Awareness** (Facebook group). About 14,000 members. Source: Mayo Clinic Connect post, May 9, 2025, as gathered in the Nov 28 research. This is the first feeler target.
2. **Lung Matters** (Facebook group). About 6,700 members. Source: same Mayo Clinic Connect post, via Nov 28 research.
3. **MAC and Bronchiectasis support group on Mayo Clinic Connect.** A large active forum group run by Mayo Clinic for people with NTM and bronchiectasis together. Public pages show active daily discussion. TO VERIFY its member count, Mayo does not show it on the public pages read on Nov 29, 2026. It is the best non Facebook feeler and listening post. Source: Mayo Clinic Connect group pages.

**Patient organisations:**

- **Bronchiectasis and NTM Association** (United States). The main patient organisation. A unit of the COPD Foundation. Runs the Bronchiectasis and NTM Research Registry, a care center network, and the Care Central app. Website bronchandntm.org. Source: COPD Foundation release, Feb 18, 2025.
- **EMBARC** (Europe). The European Multicentre Bronchiectasis Audit and Research Collaboration. Clinician and researcher led, runs the European registry, and co wrote the flare up definition the app uses. Not a patient group, but the name patients in Europe see on research. Source: BEST paper.
- **World Bronchiectasis Day, July 1 each year.** Run by the Association with about 25 to 30 global partner organisations. A natural date on this community its calendar, worth knowing for launch timing. Source: World Bronchiectasis Day releases, 2025 and 2026.
- TO VERIFY: the United Kingdom its main patient organisation route (Asthma and Lung UK covers bronchiectasis in its condition pages, but no bronchiectasis only UK patient charity was confirmed on Nov 29, 2026), and any Canadian bronchiectasis patient organisation. Do not name one in the app until confirmed.

**What members ask for, only where a public source shows it:**

No quotes are invented here. Publicly visible discussion topics, from the Mayo Clinic Connect public group pages read on Nov 29, 2026, show members actively discussing: living with airway clearance devices and daily clearance routines, nebulised saline strength (a thread on 7 percent sodium chloride), experiences in the first months on Brinsupri (a thread titled Brinsupri experience after 3 plus months), flare ups after other treatments, and how to explain the condition to people who have never heard of it. The pattern is practical daily management, the same shape as the AERD group its asks. The feeler still decides the feature list. Nothing above is a promise of what the app will add.

**The existing app to respect:** Care Central Bronchiectasis and NTM, from the Association, offers community access and downloadable symptom tracker and action plan sheets. BroncDaily its difference is a real daily in app log with charts, reminders, and a flare up watch. The feeler copy must never say this community has nothing. It has an association app. It does not have a daily tracker. Source: Nov 28 research, store description read.

---

## 5. What must NOT copy over from AERDaily

AERDaily is built around a condition driven by aspirin sensitivity and food fats. Bronchiectasis shares none of that. These parts get replaced, not renamed.

### The Eat section and the omega diet angle: does not copy

AERDaily its Eat section exists because omega 6 and omega 3 balance is a live self management lever in AERD, with a food checker, recipes, and a meal planner built on it. Bronchiectasis has no equivalent food lever. No guideline found on Nov 29, 2026 ties a specific diet pattern to bronchiectasis flare ups. Shipping the omega angle here would be inventing medicine.

**What replaces Eat:** a smaller section, working name APP COPY: `Eat and drink`. Contents:

- **Fluids.** Staying hydrated helps keep mucus thinner and easier to clear. This is standard self care advice in bronchiectasis education. TO VERIFY the exact wording against a guideline or Association source before it ships as advice. It is widely repeated in patient education but the pack did not pin it to one citable line on Nov 29, 2026.
- **Eating enough.** Bronchiectasis burns energy through constant coughing and fighting infection, and guidelines include keeping a healthy body weight as part of care for everyone. Source: BMJ Best Practice, all patients should receive guidance on maintaining a healthy BMI. The section covers eating well on low energy days, small frequent meals when breathless, and protein for muscle. Framed as general nutrition, never as treatment.
- **Reflux care.** Reflux is a known aggravator and a listed cause and companion of bronchiectasis, and standard advice covers meal timing and not lying flat right after eating. TO VERIFY against a citable source before shipping as advice.
- **No food checker.** There is no Can I eat this question in this condition. The checker, the recipes library, the meal planner, and the 91 dish photos do not copy. In their place the section is a short set of Learn style cards plus a simple daily fluid tick inside the check in, if the feeler asks for it.

Reasoning in one line: the Eat tab shrinks because the honest content is thin, and a fat section built on nothing would break the trust the rest of the app earns.

### The NSAID danger content: does not copy

Aspirin and NSAID danger is the heart of AERD. It is not a bronchiectasis issue. The whole Can I take this medicine checker, the avoid lists, the wallet card warning about aspirin, and the myth content about painkillers do not copy. The wallet card itself does copy as a feature, with bronchiectasis content: diagnosis, clearance method, regular inhalers and nebulisers, long term antibiotics, allergies, and specialist contact. APP COPY for the card title stays `Emergency card` pattern from the family apps, wording to be set at build.

**What replaces the checker slot on Home:** the flare up card. APP COPY draft:

`Possible flare up`
`Three or more of your symptoms have been worse for two days. That pattern can mean a chest infection starting. Follow your personal action plan, and contact your care team if you do not have one or you are getting worse.`
`Coughing up blood, severe breathlessness, or chest pain needs urgent care today.`

That last line needs country emergency numbers from the country facts at build, same as the family apps do it. TO VERIFY the final wording with the consensus definition source at build (EMBARC definition, cited in Section 3).

### The injection tracker: does not copy

AERDaily its Meds centre is a shot tracker with site rotation. Bronchiectasis has no injections in standard care. Brinsupri is a pill. The Meds section becomes three things:

1. **Daily pill reminders.** Brinsupri once a day, plus long term macrolide on its set days (for example Monday Wednesday Friday), plus any other daily pills the person adds. Reminder behaviour copies the family pattern exactly.
2. **Clearance routine reminders.** The Meds screen carries the airway clearance plan beside the pills: method, times per day, minutes per session, and a done tick that feeds check in field 7. For this condition the routine is a treatment, and it belongs where treatments live.
3. **Nebuliser and inhaled antibiotic schedules.** Saline before or after clearance, inhaled antibiotics in their on and off cycles (for example 28 days on, 28 days off, a common pattern for nebulised antibiotics). TO VERIFY the cycle wording per drug at build from the drug its own patient leaflet. The app tracks the cycle day so the person always knows where they are in it.

The treatments library copies in shape: one card per treatment, what it is, how it is taken, what to watch for. The library content is the Section 2 shelf, written plain. The injection site map, the shot countdown, and the per shot reaction log do not copy. In their place, a simple side effect note field on each treatment card, free text with a date, same spirit, no body map.

### Other AERD only content that does not copy

- Smell and taste loss content. Not a bronchiectasis feature.
- Nasal rinse and budesonide soak instructions, polyp content, sinus surgery recovery content. Different anatomy problem. Chronic sinus trouble is common alongside bronchiectasis, but it is a companion, not the condition. At most one Learn card pointing people to ask their team. TO VERIFY if the feeler asks for more.
- The low mood section DOES copy. Portfolio rule, every app, no exception. Chronic cough, broken sleep, and isolation make it at least as needed here.
- The research sharing card and wording DO copy, with the condition name swapped. The consent design is settled fleet wide. The card its value here is high, because flare up diary data is the exact shape the drug trials collect (Section 3).
- The supporter setup, the flag picker, the backup and account system, and the About structure all copy unchanged in shape.

---

## 6. Country and language shape

AERDaily ships seven countries: US, Canada, UK, Ireland, Australia, New Zealand, India. BroncDaily should not mirror that list just because it exists. The right first list follows three things: where the patients are, where the drug is approved, and where the community already is.

**Recommended first version: United States, United Kingdom, Ireland, Canada, Australia, New Zealand. English only.**

- **United States first.** Biggest diagnosed pool (about 500,000), the drug approved since Aug 2025, the main patient association, and the two biggest Facebook groups are US led. Sources: Sections 1, 2, 4.
- **United Kingdom and Ireland.** About 225,000 diagnosed in the UK on the DelveInsight model, strong research culture (BEST and EMBARC are UK and European born), and the drug licensed in the UK as of Feb 2026. The UK facts must carry the NICE position honestly: licensed, not routinely NHS funded (Section 2). Ireland rides the EU approval (Nov 2025) and English language. Sources: Sections 1, 2.
- **Canada.** Large English speaking patient pool and active clinics, but Brinsupri is not confirmed approved there. The app still works fully in Canada, because standard care is the daily core and Brinsupri is one card in Meds, shown with a not available in Canada line in the Canada facts. TO VERIFY Health Canada status again right before launch and right before any store copy is finalised. Do not hold the Canada launch for the drug.
- **Australia and New Zealand.** English, strong bronchiectasis research and guideline presence (the Australia and New Zealand guideline is one of the named regional guidelines). TO VERIFY Brinsupri its Australia and New Zealand approval status before launch. The pack found no approval announcement for either on Nov 29, 2026. Same handling as Canada until sourced: app yes, drug card marked by local status.
- **India: leave out of version one.** AERDaily includes India, but for BroncDaily the fit is weaker. No Brinsupri approval found for India, no community source found there in this research, and the emergency and doctor route facts would all be new work. Add it when there is a reason, not for symmetry. TO VERIFY if Matt wants India in anyway, the country facts would need building from scratch.

**Languages:** English only at launch. The EU approval makes German, French, and Spanish the obvious wave two, and the fleet already owns that machinery through N ERD, including the rule that a language lives inside an app rather than becoming its own app. Bronchiectasis has no separate name in those countries the way N ERD does, so there is no sibling app argument here. One app, more languages later, in the order the feeler and download numbers support.

**Country facts the build must source per country, same slots as AERDaily:** emergency number, crisis line, drug brand names and availability (Brinsupri status per Section 2 is the big one), pharmacy facts, find a doctor route, consent age, and the sputum culture and physiotherapy route wording where it differs. None of those facts are in this pack. They get their own verified pass per country before the picker ships, exactly like the AERDaily country facts file was built.

---

## 7. Name and headline

**App name: BroncDaily.** Set by Matt, Nov 29, 2026. Domain is his to grab another time, his words. The name check on the stores was done by the parent task. This pack only covers the words inside the app and the listing.

**Inside headline.** The family pattern is Your Daily, condition, Companion. The mirror writes itself, and it is the right one. APP COPY:

`Your Daily Bronchiectasis Companion`

Confirmed, not improved. It matches AERDaily and Nasal Polyps Daily word for word in shape, it uses the full condition name where a new user needs to see it, and it leaves the short name to the logo and the store title where space is tight.

**What patients actually call it, for the store subtitle:**

- **Bronc.** Real patient shorthand, seen in patient writing on Mayo Clinic Connect, where a member describes a relatively mild case of Bronc. It is the word behind the app name and it reads friendly, not clinical. Source: Mayo Clinic Connect discussion, member post.
- **BE.** The clinical short form, used by doctors, researchers, and awareness campaigns. Patients meet it in clinic letters and in campaign names such as Suspect Bronchiectasis, which writes the condition as bronchiectasis (BE). It is recognised but cold. Good for keywords, weaker for a subtitle. Source: Suspect Bronchiectasis campaign material, 2026.
- **NCFB.** The drug label short form. Patients on Brinsupri will meet it. Too cold for a subtitle. Keywords only.

**Store subtitle recommendation.** APP COPY candidate:

`Daily help for life with bronchiectasis`

It mirrors AERDaily its subtitle shape (Daily help for life with AERD) with the full condition name swapped in, because store search runs on the full name, not on bronc. The word bronc does its work in the app name itself. A subtitle built on bronc alone, APP COPY example `Your daily bronc companion`, is friendlier but spends the subtitle on a word search does not use. Recommendation stands with the full name version. Final pick is Matt his, with the listing, same as the other apps.

**About screen opening line.** APP COPY candidate, family pattern:

`BroncDaily is a daily companion for people living with bronchiectasis. Track your sputum, your cough, and your clearance routine. Spot flare ups early. See your patterns.`

**Daily line card and empty state words** get written at build from the AERDaily set as the pattern, with cough, mucus, and tired day content swapped in. No lines are drafted here, because the AERDaily set was built as a set of 400 and this app deserves its own pass rather than a find and replace.

---

## Sources

Reused research:

- Next condition ranked research report, Nov 28, 2026: `~/workspace/research_notes/next-disease-community-no-app-20261129-0106/report.md`

Checked fresh Nov 29, 2026:

- Insmed, FDA approves BRINSUPRI as the first and only treatment for non cystic fibrosis bronchiectasis, Aug 12, 2025. SEC filing of the Insmed release. Dose, indication, ASPEN flare up reductions, US diagnosed estimate of about 500,000, EU5 estimate of about 600,000.
- Insmed, European Commission approves BRINSUPRI, Nov 18, 2025. EU indication, 25 mg, two or more exacerbations in the prior 12 months, accelerated assessment, UK and Japan applications under review at that date.
- MHRA brensocatib licence, announced Feb 23, 2026, granted Feb 20, 2026. UK marketing authorisation, same indication shape as EU.
- NICE TA1188, terminated appraisal, Aug 2026. No recommendation, company did not submit evidence.
- Sanofi to acquire Insmed, Nov 24, 2026. Approvals listed as US, EU, UK, and Japan. Deal value about 41 billion dollars, close expected first half of 2027.
- Artaraz et al, Development and initial validation of the bronchiectasis exacerbation and symptom tool (BEST), Respiratory Research, 2020. Diary fields, scoring 0 to 26, baseline about 7, flare up peak about 16, kitchen measure volumes, Murray colour scale, MRC breathlessness, cold and flu wording, EMBARC flare up definition of three or more symptoms for 48 hours.
- University of Dundee, ESCAPE trial BEST diary card. The exact daily questions and answer options, and monthly antibiotic question.
- COPD Foundation, Bronchiectasis and NTM 360 rebrands as the Bronchiectasis and NTM Association, Feb 18, 2025. More than 1 million diagnosed worldwide, 340,000 to 522,000 US adults.
- BMJ Best Practice, Bronchiectasis management approach. Airway clearance for all, 15 to 30 minutes 2 or 3 times daily, BMI guidance, mucoactives, bronchodilators, macrolide prophylaxis.
- BTS guideline summaries (BTS 2019, ERS 2025) via clinical roundups. Macrolide criteria and safety checks, hypertonic saline 3 to 7 percent, 14 day flare up courses, inhaled antibiotics for chronic Pseudomonas.
- DelveInsight, Bronchiectasis market and epidemiology summary. About 1,028,651 diagnosed cases across the 7 major markets in 2023, US about 380,711, UK about 224,976. Note: this model its US figure sits below the Insmed and Association figures. The pack ships the Insmed and Association range for the US and flags the difference here rather than hiding it.
- CHEST, New Insights Into the Epidemiology of Bronchiectasis. Age pattern, UK Quint cohort rates.
- Mayo Clinic Connect, MAC and Bronchiectasis group public pages and member posts. The word bronc in patient writing, live discussion topics including saline strength and Brinsupri experience.

## Open TO VERIFY list, all in one place

1. Canada: any Health Canada step for brensocatib, and a national diagnosed count if one exists.
2. Australia and New Zealand: Brinsupri approval status in each.
3. UK patient organisation route and any Canadian patient organisation, before either is named in the app.
4. Mayo Clinic Connect group member count.
5. BEST diary: whether Matt wants the real BEST score in the app, which needs a University of Dundee permission first.
6. Rival pipeline status for verducatib, florensocatib, and itepekimab, refreshed within a month of launch.
7. Hydration and reflux advice lines in the Eat and drink section, each pinned to a citable source before shipping as advice.
8. Nebulised antibiotic cycle wording per drug, from patient leaflets, at build.
9. Flare up card final wording, checked against the EMBARC consensus definition at build.
10. A single exact UK diagnosed count, only if store copy ever needs one.
