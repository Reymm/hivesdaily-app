import { describe, it, expect } from 'vitest';
import { backupEnabled, turnBackupOff, turnBackupOn, recordBackup, lastBackup } from '@/lib/aerd-backup';
function mem(){const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);}};}
describe('automatic backup rules',()=>{
 it('is on by default for every new user',()=>{expect(backupEnabled(mem())).toBe(true);});
 it('stays off after deleting the account until turned back on',()=>{const s=mem();recordBackup(s);turnBackupOff(s);expect(backupEnabled(s)).toBe(false);expect(lastBackup(s)).toBeNull();turnBackupOn(s);expect(backupEnabled(s)).toBe(true);});
});

import { setResearch, parseBackup as parseResearchBackup, blankProfile as blankResearchProfile } from '@/lib/aerd-store';
describe('research consent',()=>{
 it('both switches are off when a backup has no research choices',()=>{const p=blankResearchProfile();expect(parseResearchBackup(JSON.stringify({version:1,active:p.id,profiles:[p]})).research).toBeUndefined();});
 it('records the first date a switch is turned on and keeps it',()=>{const a=setResearch(undefined,'share',true,'2026-11-26');const b=setResearch(setResearch(a,'share',false,'2026-11-27'),'share',true,'2026-12-01');expect(a.shareFirstOn).toBe('2026-11-26');expect(b.shareFirstOn).toBe('2026-11-26');});
 it('turning sharing off stops it immediately',()=>{expect(setResearch(setResearch(undefined,'invite',true,'2026-11-26'),'invite',false,'2026-11-27').invite).toBe(false);});
});
