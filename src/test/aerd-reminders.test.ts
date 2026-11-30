import { describe, it, expect } from 'vitest';
import { planReminders, reminderText } from '@/lib/aerd-reminders';
const t=(o:object)=>({id:'a',name:'Custom pill',kind:'Pill',days:14,next:'2030-01-01',dose:'',reminder:true,time:'09:00',started:'',notes:[],history:[],...o});
describe('phone reminders', () => {
  it('uses the exact wording', () => {
    expect(reminderText({name:'Xolair (omalizumab)',days:28})).toBe('Time for your Xolair');
    expect(reminderText({name:'Cetirizine',days:1})).toBe('Time for your Cetirizine');
    expect(reminderText({name:'Rhapsido (remibrutinib)',days:1})).toBe('Time for your Rhapsido');
  });
  it('schedules set weekday doses only on those days', () => {
    const p=planReminders([t({days:1,weekdays:[1,3,5]})],new Date('2026-11-30T00:00:00'));
    expect(p).toHaveLength(12);
    expect(p.every(r=>[1,3,5].includes(r.at!.getDay()))).toBe(true);
  });
  it('skips the off days of a cycle', () => {
    const p=planReminders([t({days:1,cycle:{on:2,off:3,start:'2026-11-30'}})],new Date('2026-11-30T00:00:00'));
    expect(p.slice(0,4).map(r=>r.at!.getDate())).toEqual([30,1,5,6]);
  });
  it('Xolair every 4 weeks and Dupixent every 2 weeks schedule 12 doses ahead on their own interval', () => {
    const x=planReminders([t({id:'x',name:'Xolair (omalizumab)',kind:'Injection',days:28,next:'2026-12-01'})],new Date('2026-11-30T00:00:00'));
    expect(x).toHaveLength(12);
    expect(x[1]!.at!.toISOString().slice(0,10)).toBe('2026-12-29');
    const d=planReminders([t({id:'d',name:'Dupixent (dupilumab)',kind:'Injection',days:14,next:'2026-12-01'})],new Date('2026-11-30T00:00:00'));
    expect(d[1]!.at!.getDate()).toBe(15);
  });
  it('schedules 12 doses ahead on the interval', () => {
    const p=planReminders([t({})],new Date('2029-12-01T00:00:00'));
    expect(p).toHaveLength(12);
    expect(p[1]!.at!.getDate()).toBe(15);
  });
  it('schedules one repeating daily reminder at the set time', () => {
    const p=planReminders([t({days:1,time:'20:30'})]);
    expect(p).toEqual([expect.objectContaining({daily:{hour:20,minute:30}})]);
  });
  it('skips reminders that are off', () => {
    expect(planReminders([t({reminder:false})])).toHaveLength(0);
  });
});

import { reminderStatusLine } from '@/lib/aerd-reminders';
describe('reminder status line', () => {
  const ok = { ok: true as const, scheduled: 3, at: '' };
  it('says what is actually true', () => {
    expect(reminderStatusLine(false, true, { native: true, permission: 'granted', last: ok }, '09:00')).toBe('Reminder is off.');
    expect(reminderStatusLine(true, true, { native: true, permission: 'granted', last: ok }, '09:00')).toBe('On and set for 09:00 on this phone.');
    expect(reminderStatusLine(true, true, { native: true, permission: 'denied', last: ok }, '09:00')).toMatch(/^Blocked by phone settings/);
    expect(reminderStatusLine(true, true, { native: true, permission: 'unknown', last: ok }, '09:00')).toMatch(/^Could not be checked/);
    expect(reminderStatusLine(true, true, { native: true, permission: 'granted', last: { ok: false, reason: 'error', message: 'x', at: '' } }, '09:00')).toMatch(/^Could not be set/);
    expect(reminderStatusLine(true, true, { native: false, permission: 'prompt', last: null }, '09:00')).toMatch(/^On while HivesDaily is open/);
  });
});
