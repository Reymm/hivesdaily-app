# BroncDaily country facts (Nov 29, 2026; built Nov 30, 2026)

Source file for `src/lib/aerd-countries.ts`. Six countries, English only, in picker
order: United States, Canada, United Kingdom, Ireland, Australia, New Zealand.
India is out of v1 (content pack Section 6).

Note on location: the clone pack names `~/workspace/aerd-app/broncdaily-country-facts-nov29.md`.
That folder does not exist in this Codespace, so the file lives in the repo. The
AERDaily model file (`aerd-country-facts-nov28.md`) was also not available; slots
carried from AERDaily are taken from the fixed AERDaily bundle in the seed code
(`efa3f0d:src/lib/aerd-countries.ts`), which the pack allows (Part 5.4), and are
marked **carried** below.

Slots per country: emergency, crisis line, poison line, Brinsupri status, medicine
names, find a doctor route, physiotherapy and sputum culture route, research consent age.

Regulator re-check done Nov 30, 2026 by web search (no direct database query):
no Health Canada, TGA or Medsafe approval record for brensocatib or Brinsupri
turned up. EMA (EU, Nov 18, 2025), MHRA (UK, Feb 20, 2026) and FDA (US, Aug 12,
2025) approvals were confirmed. **TO VERIFY** on the Health Canada Drug Product
Database, the TGA ARTG and the Medsafe product search before any store build.

## United States
- Emergency: 911. Source: 911.gov. **TO VERIFY** source not re-opened in session (standard fact).
- Crisis: 988 Suicide and Crisis Lifeline, call or text 988. Source: 988lifeline.org. Same as AERDaily's original US content (`CrisisNote`).
- Poison: Poison Help 1 800 222 1222. Source: poisonhelp.hrsa.gov. **TO VERIFY** source not re-opened in session.
- Brinsupri: FDA approved Aug 12, 2025, age 12 and up, 10 mg or 25 mg once a day. Source: Insmed release (content pack Section 2), reproduced at https://www.drugs.com/newdrugs/fda-approves-brinsupri-brensocatib-non-cystic-fibrosis-bronchiectasis-6592.html. No price shown in the app.
- Medicine names: salbutamol is called albuterol in the US. Source: content pack Section 2 (BMJ Best Practice).
- Find a doctor: primary care doctor, referral to a pulmonologist; Bronchiectasis and NTM Association care center network. Source: content pack Section 4 (bronchandntm.org).
- Physio and sputum route: careful version (ask GP or respiratory team). **TO VERIFY**.
- Consent: no age gate, unchanged from AERDaily's original US behaviour.

## Canada
- Emergency: 911. **TO VERIFY** source not re-opened in session (standard fact).
- Crisis: 988 Suicide Crisis Helpline, call or text 988. Source: 988.ca. Same as AERDaily's original Canada content.
- Poison: not shown (provincial centres differ). **TO VERIFY** if wanted.
- Brinsupri: APP COPY `Brinsupri is not approved in Canada yet. The rest of BroncDaily works the same here, because daily care is the core of it.` Source: content pack Section 2 (no Health Canada record; Sanofi release lists US, EU, UK, Japan only). Re-checked Nov 30, 2026 by web search: still no Health Canada record found. **TO VERIFY** on the Health Canada Drug Product Database.
- Find a doctor: family doctor, referral to a respirologist. **TO VERIFY** (careful general route).
- Physio and sputum route: careful version. **TO VERIFY**.
- Consent: no age gate, unchanged from AERDaily's original Canada behaviour.

## United Kingdom
- Emergency: 999; NHS 111 for health advice. **Carried** from the fixed AERDaily bundle.
- Crisis: Samaritans 116 123; Shout, text 85258. **Carried**.
- Brinsupri: MHRA licence Feb 20, 2026, 25 mg, 12 and up, two or more flare ups in the past year; NOT routinely funded on the NHS, NICE TA1188 terminated Aug 2026 with no recommendation. Sources: https://www.gov.uk/government/news/brensocatib-licensed-as-the-first-medicine-specifically-designed-to-treat-non-cystic-fibrosis-bronchiectasis-in-patients-12-years-and-older and https://www.nice.org.uk/guidance/ta1188 (content pack Section 2). Note: the TA1188 page itself was not opened in session; an INAHTA record lists TA1188 as a terminated evaluation.
- Find a doctor: GP, NHS referral to a respiratory physician; NHS Find a GP. **Carried** (ENT removed; respiratory only).
- Physio and sputum route: careful version. **TO VERIFY**.
- Consent: 13. **Carried**.

## Ireland
- Emergency: 999 or 112. **Carried**.
- Crisis: Samaritans 116 123; Pieta 1800 247 247 or text HELP to 51444. **Carried**.
- Poison: National Poisons Information Centre 01 809 2166, 8am to 10pm. **Carried**.
- Brinsupri: covered by the EU approval Nov 18, 2025, 25 mg, two or more flare ups in the prior 12 months. Source: https://www.ema.europa.eu/en/medicines/human/EPAR/brinsupri (content pack Section 2). HSE reimbursement status not sourced, so the bundle says ask your consultant. **TO VERIFY** HSE status.
- Find a doctor: GP, referral required for a first consultant visit; HSE Find a GP; Medical Council register. **Carried**.
- Physio and sputum route: careful version. **TO VERIFY**.
- Consent: 16. **Carried**.

## Australia
- Emergency: 000; 112 from a mobile. **Carried**.
- Crisis: Lifeline 13 11 14; Healthdirect 1800 022 222. **Carried**.
- Poison: 13 11 26. **Carried**.
- Brinsupri: not approved yet line (same shape as Canada). Content pack found no TGA approval as of Nov 29, 2026; web re-check Nov 30, 2026 found none. **TO VERIFY** on the TGA ARTG.
- Find a doctor: GP, referral to a respiratory physician; healthdirect Service Finder. **Carried** (ENT removed).
- Physio and sputum route: careful version. **TO VERIFY**.
- Consent: strictest handling under 18; under 15 needs a parent or guardian (verified parental consent not offered, so blocked). **Carried**.

## New Zealand
- Emergency: 111. **Carried**.
- Crisis: Need to Talk 1737; Healthline 0800 611 116; Lifeline 0800 543 354. **Carried** (Depression Helpline line dropped for length; it remains in the AERDaily file).
- Poison: National Poisons Centre 0800 764 766. **Carried**.
- Brinsupri: not approved yet line. Content pack found no Medsafe approval as of Nov 29, 2026; web re-check Nov 30, 2026 found none. **TO VERIFY** on Medsafe.
- Find a doctor: GP referral for public care; Healthpoint. **Carried** (ENT removed).
- Physio and sputum route: careful version. **TO VERIFY**.
- Consent: strictest handling under 18. **Carried**.

## Vaccines (all countries)
Per country schedules are **TO VERIFY**. The Learn vaccine card ships generic
(yearly flu, pneumococcal, COVID as standard care) and names no country schedule.
