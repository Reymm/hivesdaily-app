import { z } from 'zod';
import { consentEventSchema, consentMetaSchema } from './aerd-consent-schema';
import { CHECK_FIELDS, CHECK_VALUE_COUNT, SYMPTOM_FIELDS, WATCH_FIELDS, IDX } from './aerd-data';
export { download } from './aerd-export';
export const today = () => new Date().toLocaleDateString('en-CA');
export function addDays(date: string, days: number) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate()+days); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function daysUntil(date:string, from=today()) { return Math.round((new Date(`${date}T12:00:00`).getTime()-new Date(`${from}T12:00:00`).getTime())/86400000); }
const doseSchema = z.object({id:z.string(),date:z.string(),site:z.string().default(''),effects:z.array(z.string()).default([])});
const noteSchema = z.object({id:z.string(),date:z.string(),text:z.string()});
/** A treatment may run in on and off cycles (for example 28 days on, 28 days off), counted from `start`. */
const cycleSchema = z.object({on:z.number().int().min(1).max(365),off:z.number().int().min(0).max(365),start:z.string()});
const treatmentSchema=z.object({id:z.string(),name:z.string(),kind:z.string(),days:z.number().min(0).max(365),next:z.string(),dose:z.string(),reminder:z.boolean(),time:z.string().default('09:00'),started:z.string().default(''),weekdays:z.array(z.number().int().min(0).max(6)).optional(),cycle:cycleSchema.optional(),notes:z.array(noteSchema).default([]),history:z.array(doseSchema)});
/** values: 10 picked option indexes, see CHECK_FIELDS in aerd-data. pills: status per daily pill treatment id. */
const checkSchema=z.object({id:z.string(),date:z.string(),values:z.array(z.number().int().min(0).max(10)).length(CHECK_VALUE_COUNT),pills:z.record(z.string(),z.number().int().min(0).max(2)).default({}),triggers:z.array(z.string()),note:z.string()});
const reactionSchema=z.object({id:z.string(),date:z.string(),type:z.string(),symptoms:z.array(z.string()),cause:z.string(),detail:z.string(),duration:z.string(),help:z.array(z.string()),note:z.string()});
const flareSchema=z.object({id:z.string(),date:z.string(),symptoms:z.array(z.string()),antibiotic:z.string().default(''),care:z.array(z.string()).default([]),note:z.string().default('')});
export const clearancePlanSchema=z.object({method:z.string().default(''),timesPerDay:z.number().int().min(0).max(6).default(2),minutes:z.number().int().min(0).max(120).default(20),times:z.array(z.string()).default(['08:00','20:00']),reminder:z.boolean().default(false),doneOn:z.record(z.string(),z.number().int().min(0).max(6)).default({})});
export type ClearancePlan=z.infer<typeof clearancePlanSchema>;
export const blankClearancePlan=():ClearancePlan=>({method:'',timesPerDay:2,minutes:20,times:['08:00','20:00'],reminder:false,doneOn:{}});
export const profileSchema=z.object({id:z.string(),name:z.string(),year:z.string(),contact:z.string(),specialist:z.string(),allergies:z.string().default(''),readingLanguage:z.enum(['en-CA','fr-CA']).optional(),country:z.enum(['','CA','US','GB','IE','AU','NZ','other']).optional(),researchAgeBand:z.enum(['under13','13to14','15','16to17','adult']).optional(),triggers:z.array(z.string()),clearance:clearancePlanSchema.default(blankClearancePlan),treatments:z.array(treatmentSchema),checks:z.array(checkSchema),reactions:z.array(reactionSchema).default([]),flares:z.array(flareSchema).default([]),moods:z.array(z.object({id:z.string(),date:z.string(),mood:z.number().min(1).max(5),feelings:z.array(z.string()),note:z.string()})).default([]),gender:z.enum(['Female','Male','Prefer not to say']).default('Prefer not to say'),cycleTracking:z.boolean().default(false),periods:z.array(z.object({id:z.string(),start:z.string(),end:z.string().default('')})).default([])});
export const researchSchema=z.object({share:z.boolean().default(false),invite:z.boolean().default(false),shareFirstOn:z.string().default(''),inviteFirstOn:z.string().default('')});
export type Research=z.infer<typeof researchSchema>;
export const NO_RESEARCH:Research={share:false,invite:false,shareFirstOn:'',inviteFirstOn:''};
/** Turns a research consent on or off; the first date it was turned on is kept. Off stops sharing from that moment. */
export function setResearch(r:Research|undefined,key:'share'|'invite',on:boolean,date:string):Research{const cur=r??NO_RESEARCH;const k=key==='share'?'shareFirstOn':'inviteFirstOn';return {...cur,[key]:on,[k]:on&&!cur[k]?date:cur[k]};}
export const backupSchema=z.object({version:z.literal(1),active:z.string(),profiles:z.array(profileSchema).min(1).max(2),research:researchSchema.optional(),consentEvents:z.array(consentEventSchema).optional(),consentMeta:consentMetaSchema.optional()}).refine(v=>v.profiles.some(p=>p.id===v.active),'Active profile is missing');
export type Profile=z.infer<typeof profileSchema>;
export type Treatment=z.infer<typeof treatmentSchema>;
export type Check=z.infer<typeof checkSchema>;
export type Reaction=z.infer<typeof reactionSchema>;
export type Flare=z.infer<typeof flareSchema>;
export type Store=z.infer<typeof backupSchema>;
export const STORAGE_KEY='bronc-private-v1';
export const id=()=>crypto.randomUUID();
export function blankProfile():Profile { return {id:id(),name:'',year:'',contact:'',specialist:'',allergies:'',triggers:[],clearance:blankClearancePlan(),treatments:[],checks:[],reactions:[],flares:[],moods:[],gender:'Prefer not to say',cycleTracking:false,periods:[]}; }
/** Personal symptom score, 0 to 100, higher is better. Equal weight across the six symptom fields, each scaled to its own option count. Our own score, not a clinical assessment. */
export function score(values:number[]) { if(values.length!==CHECK_VALUE_COUNT) return 0; const burden=SYMPTOM_FIELDS.reduce((sum:number,i)=>sum+(values[i]??0)/((CHECK_FIELDS[i]!.options.length-1)||1),0); return Math.round(100-burden/SYMPTOM_FIELDS.length*100); }
export function monthlyScore(checks:Check[],month:string) { const c=checks.filter(x=>x.date.startsWith(month)); return c.length?Math.round(c.reduce((sum,x)=>sum+score(x.values),0)/c.length):null; }
export function addProfile(store:Store,profile:Profile):Store { if(store.profiles.length>=2) throw new Error('This device supports two local profiles.'); return {...store,active:profile.id,profiles:[...store.profiles,profile]}; }
export function parseBackup(text:string) { return backupSchema.parse(JSON.parse(text)); }

function median(xs:number[]){const s=[...xs].sort((a,b)=>a-b);const m=Math.floor(s.length/2);return s.length%2?s[m]!:((s[m-1]!+s[m]!)/2);}
export const WATCH_MIN_HISTORY=3;
export const WATCH_BASELINE_DAYS=7;
/** Usual level per watched symptom: the median of earlier checks (before `before`), or the first week of checks until a week of history exists. */
export function usualLevels(checks:Check[],before:string):number[]|null{
 const earlier=checks.filter(c=>c.date<before).sort((a,b)=>a.date.localeCompare(b.date));
 if(earlier.length<WATCH_MIN_HISTORY)return null;
 const base=earlier.length>=WATCH_BASELINE_DAYS?earlier:earlier.slice(0,WATCH_BASELINE_DAYS);
 return WATCH_FIELDS.map(i=>median(base.map(c=>c.values[i]??0)));
}
/** How many of the five watched symptoms are worse than usual on one check. */
export function worseCount(check:Check,usual:number[]){return WATCH_FIELDS.reduce((n:number,i,k)=>n+((check.values[i]??0)>usual[k]!?1:0),0);}
/**
 * Flare up watch (field 10), computed from stored answers. Flags when three or more of sputum amount,
 * sputum colour, cough, breathlessness and energy are worse than your usual level on two days in a row
 * (the EMBARC consensus shape: three or more symptoms worse for at least 48 hours).
 * Looks at the latest check day, which must be today or yesterday.
 */
export function flareWatch(checks:Check[],on=today()):{flagged:boolean;days:[string,string]|null}{
 const byDate=new Map(checks.map(c=>[c.date,c]));
 const latest=[...byDate.keys()].filter(d=>d<=on).sort().pop();
 if(!latest||daysUntil(on,latest)>1)return {flagged:false,days:null};
 const prev=addDays(latest,-1);const a=byDate.get(prev);const b=byDate.get(latest);
 if(!a||!b)return {flagged:false,days:null};
 const usual=usualLevels(checks,prev);if(!usual)return {flagged:false,days:null};
 const flagged=worseCount(a,usual)>=3&&worseCount(b,usual)>=3;
 return {flagged,days:flagged?[prev,latest]:null};
}
/** Every date the watch would have flagged, for reports: second days of each two day run. */
export function flareWatchDates(checks:Check[],from:string,to=today()){const dates=[...new Set(checks.map(c=>c.date))].filter(d=>d>=from&&d<=to).sort();return dates.filter(d=>flareWatch(checks,d).flagged&&flareWatch(checks,d).days?.[1]===d);}
/** Day number of the current flare up antibiotic course: consecutive check days answered "Flare up course day", allowing one missed check day. */
export function courseDay(checks:Check[],on=today(),todayValue?:number):number|null{
 const val=(d:string)=>d===on&&todayValue!==undefined?todayValue:checks.find(c=>c.date===d)?.values[IDX.antibiotics];
 if(val(on)!==2)return null;
 let start=on;let cursor=addDays(on,-1);let gap=0;
 for(let guard=0;guard<120;guard++){const v=val(cursor);if(v===2){start=cursor;gap=0;}else if(v===undefined&&gap<1){gap++;}else break;cursor=addDays(cursor,-1);}
 return daysUntil(on,start)+1;
}

export function exportCsv(store:Store) { const rows=[['profile','record_type','date','details'],...store.profiles.flatMap(p=>[
 [p.name,'profile','',JSON.stringify(p)],...p.checks.map(c=>[p.name,'check-in',c.date,JSON.stringify(c)]),...p.reactions.map(r=>[p.name,'reaction',r.date,JSON.stringify(r)]),...p.treatments.flatMap(t=>t.history.map(d=>[p.name,'dose',d.date,JSON.stringify({treatment:t.name,...d})])),...p.treatments.flatMap(t=>t.notes.map(n=>[p.name,'treatment note',n.date,JSON.stringify({treatment:t.name,...n})])),...p.flares.map(x=>[p.name,'flare up',x.date,JSON.stringify(x)]),...p.moods.map(x=>[p.name,'mood',x.date,JSON.stringify(x)])
 ])]; return rows.map(row=>row.map(s=>`"${s.replaceAll('"','""')}"`).join(',')).join('\r\n'); }

/** Whether a date falls inside a logged period (open periods run to today). */
export function inPeriod(periods:{start:string;end:string}[],date:string){return periods.some(p=>date>=p.start&&date<=(p.end||today()));}

export function withGender(p: Profile, gender: Profile['gender']): Profile {
 return {...p, gender, cycleTracking: gender === 'Female'};
}
export function cycleEnabled(p: Profile | null) { return Boolean(p && p.gender !== 'Male' && p.cycleTracking); }
export function startPeriod(p: Profile, date: string): Profile {
 if (!cycleEnabled(p) || p.periods.some(x => !x.end) || p.periods.some(x => x.start === date)) return p;
 return {...p, periods: [...p.periods, {id: id(), start: date, end: ''}]};
}
export function endPeriod(p: Profile, date: string): Profile {
 if (!cycleEnabled(p)) return p;
 const open = [...p.periods].filter(x => !x.end && x.start <= date).sort((a,b) => a.start.localeCompare(b.start)).pop();
 return open ? {...p, periods: p.periods.map(x => x.id === open.id ? {...x, end: date} : x)} : p;
}
