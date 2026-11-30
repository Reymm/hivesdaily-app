import { describe, it, expect } from 'vitest';
import { addDays, addProfile, blankProfile, parseBackup, score, monthlyScore, type Store } from '@/lib/aerd-store';
import { PRESETS } from '@/lib/aerd-data';
describe('HivesDaily private profile rules',()=>{
 it('supports two profiles and refuses a third',()=>{const a=blankProfile();const b=blankProfile();const s:Store={version:1,active:a.id,profiles:[a]};const two=addProfile(s,b);expect(two.profiles.length).toBe(2);expect(()=>addProfile(two,blankProfile())).toThrow();});
 it("backs up and restores all health logs through a backup file",()=>{const a=blankProfile();a.checks=[{id:'check',date:'2026-11-21',values:[1,4,2,1,3,0,2,1,0,2],pills:{t1:1},triggers:['Missed clearance'],note:'Example'}];a.flares=[{id:'f',date:'2026-11-20',symptoms:['Cough worse'],antibiotic:'Doxycycline',care:['Contacted my care team'],note:''}];a.treatments=[{id:'t1',name:'Inhaled antibiotic',kind:'Nebuliser',days:1,next:'2026-11-21',dose:'',reminder:true,time:'08:00',started:'2026-11-01',cycle:{on:28,off:28,start:'2026-11-01'},notes:[{id:'n',date:'2026-11-21',text:'Note'}],history:[]}];const s:Store={version:1,active:a.id,profiles:[a]};expect(parseBackup(JSON.stringify(s))).toEqual(s);});
 it('rejects more than two profiles in imported backups',()=>{const a=blankProfile();expect(()=>parseBackup(JSON.stringify({version:1,active:a.id,profiles:[a,blankProfile(),blankProfile()]}))).toThrow();});
 it('rejects imported check-in values outside 0 to 10',()=>{const a=blankProfile();a.checks=[{id:'x',date:'2026-11-21',values:[11,0,0,0,0,0,0,0,0,0],pills:{},triggers:[],note:''}];expect(()=>parseBackup(JSON.stringify({version:1,active:a.id,profiles:[a]}))).toThrow();});
 it('calculates the personal symptom score on a 0 to 100 scale, higher is better, adherence fields excluded',()=>{expect(score([0,0,0,0,0,0,0,0,2,0])).toBe(100);expect(score([4,6,4,4,4,3,0,0,2,0])).toBe(0);expect(score([0,0,0,0,0,0,3,4,0,2])).toBe(100);expect(score([2,3,2,2,2,0,0,0,2,0])).toBe(58);expect(score([1,1,1])).toBe(0);});
 it('does not invent a monthly score without logs',()=>{expect(monthlyScore([],'2026-11')).toBeNull();});
 it('uses the once a day Brinsupri preset',()=>{expect(PRESETS.find(p=>p.name==='Brinsupri (brensocatib)')?.days).toBe(1);expect(addDays('2026-11-21',14)).toBe('2026-12-05');});
});

import { inPeriod as _inPeriod, profileSchema as _ps, blankProfile as _bp } from '@/lib/aerd-store';
describe('cycle tracking', () => {
  it('is off by default', () => { expect(_ps.parse(_bp()).cycleTracking).toBe(false); });
  it('shades days between period start and end', () => {
    const p = [{ start: '2026-11-01', end: '2026-11-05' }];
    expect(_inPeriod(p, '2026-11-03')).toBe(true);
    expect(_inPeriod(p, '2026-11-06')).toBe(false);
  });
});

import { flareWatch, usualLevels, courseDay, type Check } from '@/lib/aerd-store';
const ck=(date:string,watch:number[],antibiotics=0):Check=>({id:date,date,values:[...watch,0,1,0,2,antibiotics],pills:{},triggers:[],note:''});
describe('flare up watch (field 10)', () => {
  const usual=['2026-11-01','2026-11-02','2026-11-03','2026-11-04','2026-11-05'].map(d=>ck(d,[1,1,1,1,1]));
  it('needs some history before judging', () => {
    expect(usualLevels(usual.slice(0,2),'2026-11-10')).toBeNull();
    expect(usualLevels(usual,'2026-11-10')).toEqual([1,1,1,1,1]);
  });
  it('flags three or more symptoms worse than usual on two days in a row', () => {
    const checks=[...usual,ck('2026-11-06',[2,3,2,1,1]),ck('2026-11-07',[2,4,2,1,1])];
    expect(flareWatch(checks,'2026-11-07')).toEqual({flagged:true,days:['2026-11-06','2026-11-07']});
    expect(flareWatch(checks,'2026-11-08').flagged).toBe(true);
    expect(flareWatch(checks,'2026-11-09').flagged).toBe(false);
  });
  it('does not flag one bad day, or only two symptoms worse', () => {
    expect(flareWatch([...usual,ck('2026-11-06',[1,1,1,1,1]),ck('2026-11-07',[3,3,3,3,3])],'2026-11-07').flagged).toBe(false);
    expect(flareWatch([...usual,ck('2026-11-06',[2,2,1,1,1]),ck('2026-11-07',[2,2,1,1,1])],'2026-11-07').flagged).toBe(false);
    expect(flareWatch([...usual,ck('2026-11-05',[3,3,3,1,1]),ck('2026-11-07',[3,3,3,1,1])],'2026-11-07').flagged).toBe(false);
  });
  it('uses the first week as usual until a week of history exists, then the median of earlier checks', () => {
    const week=Array.from({length:7},(_,i)=>ck(`2026-11-0${i+1}`,[0,0,0,0,0]));
    const later=[ck('2026-11-08',[3,3,3,3,3]),ck('2026-11-09',[3,3,3,3,3]),ck('2026-11-10',[3,3,3,3,3]),ck('2026-11-11',[3,3,3,3,3]),ck('2026-11-12',[3,3,3,3,3]),ck('2026-11-13',[3,3,3,3,3]),ck('2026-11-14',[3,3,3,3,3]),ck('2026-11-15',[3,3,3,3,3])];
    expect(usualLevels([...week,...later],'2026-11-15')).toEqual([1.5,1.5,1.5,1.5,1.5]);
    expect(usualLevels(week.slice(0,4),'2026-11-10')).toEqual([0,0,0,0,0]);
  });
});
describe('antibiotic course day counter', () => {
  it('counts consecutive flare up course days, allowing one missed check', () => {
    const c=[ck('2026-11-01',[0,0,0,0,0],2),ck('2026-11-02',[0,0,0,0,0],2),ck('2026-11-04',[0,0,0,0,0],2)];
    expect(courseDay(c,'2026-11-04')).toBe(4);
    expect(courseDay(c,'2026-11-05',2)).toBe(5);
    expect(courseDay(c,'2026-11-05',0)).toBeNull();
    expect(courseDay([ck('2026-11-01',[0,0,0,0,0],2)],'2026-11-04',2)).toBe(1);
  });
});
