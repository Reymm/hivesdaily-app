import { describe, expect, it } from 'vitest';
import { contentById, researchEducation, researchResources, resourceLink } from '@/lib/aerd-research';
import { EAT_CARDS, MYTHS, SOURCES } from '@/lib/aerd-data';

describe('HivesDaily Learn library', () => {
  it('carries the fourteen chronic hives topics from the content pack, in order', () => {
    expect(researchEducation.map(r => r.title_plain)).toEqual([
      'What chronic hives are',
      'Chronic hives or hives that come and go?',
      'Why antihistamines, and why up to four times the dose',
      'The treatment ladder',
      'Xolair, Dupixent and Rhapsido explained',
      'Swelling (angioedema) and when it is an emergency',
      'Triggers: what provokes hives, and what is myth',
      'The low histamine diet question',
      'Itch and sleep',
      'Skin writing (dermographism) and pressure hives',
      'Hives and stress',
      'Will it go away?',
      'Pregnancy and hives: talk to your doctor',
      'Questions to ask your specialist',
    ]);
  });
  it('names a source on every topic and myth', () => {
    for (const r of researchEducation) { expect(r.source_name).toBeTruthy(); expect(r.source_url).toMatch(/^https:\/\//); }
    for (const m of MYTHS) { expect(m[3]).toBeTruthy(); expect(Object.values(SOURCES)).toContain(m[4]); }
  });
  it('carries an evidence note on every topic and no sister app content', () => {
    for (const r of researchEducation) { expect(r.limitations.length).toBeGreaterThan(20); expect(r.evidence_type).toBeTruthy(); }
    const text = JSON.stringify([researchEducation, researchResources, MYTHS]);
    expect(text).not.toMatch(/AERD|Samter|bronch|sputum|airway|polyp|Brinsupri|Fasenra/i);
  });
  it('explains the six week line, the autoimmune link and the honest outlook', () => {
    expect(contentById.education['edu-02']?.summary_patient_friendly).toMatch(/six weeks/);
    expect(contentById.education['edu-01']?.summary_patient_friendly).toMatch(/autoimmune/);
    expect(contentById.education['edu-01']?.summary_patient_friendly).toMatch(/not an allergy to one food/);
    expect(contentById.education['edu-12']?.summary_patient_friendly).toMatch(/Nobody can promise/);
    expect(contentById.education['edu-08']?.summary_patient_friendly).toMatch(/Do not cut out foods long term without a plan/);
  });
  it('the swelling topic names throat and tongue swelling as an emergency', () => {
    expect(contentById.education['edu-06']?.summary_patient_friendly).toMatch(/tongue or throat.*emergency/);
  });
  it('only links public resources with URLs', () => {
    expect(resourceLink({ access: 'private', url_or_null: 'https://example.org' })).toBeNull();
    expect(researchResources.every(r => resourceLink(r))).toBe(true);
  });
  it('uses no hyphens in Learn copy', () => {
    for (const r of researchEducation) for (const f of [r.title_plain, r.summary_patient_friendly]) expect(f).not.toMatch(/[A-Za-z]-[A-Za-z]/);
  });
});

describe('HivesDaily Eat and drink (shrunk)', () => {
  it('has exactly the four pack cards, each with a named source', () => {
    expect(EAT_CARDS.map(c => c.title)).toEqual(['Alcohol and hives', 'Painkillers and hives', 'The low histamine diet, honestly', 'Keeping a simple food and symptom note']);
    for (const c of EAT_CARDS) expect(Object.values(SOURCES)).toContain(c.source?.url);
  });
  it('never stamps a painkiller or food as safe, and points at the check in trigger chips', () => {
    const text = JSON.stringify(EAT_CARDS);
    expect(text).toMatch(/ask a pharmacist/i);
    expect(text).not.toMatch(/is safe|are safe|safe to take|recipe/i);
    expect(EAT_CARDS[3]?.body.join(' ')).toMatch(/tick the possible triggers/);
  });
});
