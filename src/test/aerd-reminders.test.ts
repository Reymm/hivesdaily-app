import { describe, it, expect } from 'vitest';
import { clearanceReminders, planReminders, reminderText } from '@/lib/aerd-reminders';
import { blankClearancePlan } from '@/lib/aerd-store';
const t=(o:object)=>({id:'a',name:'Custom pill',kind:'Pill',days:14,next:'2030-01-01',dose:'',reminder:true,time:'09:00',started:'',notes:[],history:[],...o});
describe('phone reminders', () => {
  it('uses the exact wording', () => {
    expect(reminderText({name:'Brinsupri (brensocatib)',days:1})).toBe('Time for your Brinsupri');
    expect(reminderText({name:'Nebulised saline',days:1})).toBe('Time for your nebulised saline');
    expect(reminderText({name:'Azithromycin (long term)',days:1})).toBe('Time for your azithromycin');
    expect(reminderText({name:'airway clearance',days:1,kind:'Clearance'})).toBe('Time for your airway clearance');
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
  it('clearance reminders use the same plan, one per session time, only when on', () => {
    expect(clearanceReminders({...blankClearancePlan(),reminder:false})).toEqual([]);
    const c=clearanceReminders({...blankClearancePlan(),reminder:true,timesPerDay:2,times:['07:30','19:45']});
    expect(planReminders(c)).toEqual([expect.objectContaining({daily:{hour:7,minute:30},title:'Time for your airway clearance'}),expect.objectContaining({daily:{hour:19,minute:45}})]);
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
