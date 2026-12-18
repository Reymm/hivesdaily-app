import { z } from 'zod';
import { canonical } from './fleet-backup/join';
import { consentEventSchema, consentMetaSchema } from './aerd-consent-schema';
import { CHECK_VALUE_COUNT, CONTROL_QUESTIONS, EMERGENCY_SITES, IDX, UAS7_BANDS } from './aerd-data';
export { download } from './aerd-export';
export const today = () => new Date().toLocaleDateString('en-CA');
export function addDays(date: string, days: number) { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate()+days); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function daysUntil(date:string, from=today()) { return Math.round((new Date(`${date}T12:00:00`).getTime()-new Date(`${from}T12:00:00`).getTime())/86400000); }
/** slot: which of the day's doses this was (0 first), only for treatments taken more than once a day. */
const doseSchema = z.object({id:z.string(),date:z.string(),site:z.string().default(''),effects:z.array(z.string()).default([]),slot:z.number().int().min(0).max(5).optional()});
const noteSchema = z.object({id:z.string(),date:z.string(),text:z.string()});
/** A treatment may run in on and off cycles (for example 28 days on, 28 days off), counted from `start`. */
const cycleSchema = z.object({on:z.number().int().min(1).max(365),off:z.number().int().min(0).max(365),start:z.string()});
const treatmentSchema=z.object({id:z.string(),name:z.string(),kind:z.string(),days:z.number().min(0).max(365),next:z.string(),dose:z.string(),reminder:z.boolean(),time:z.string().default('09:00'),times:z.array(z.string()).max(6).optional(),started:z.string().default(''),weekdays:z.array(z.number().int().min(0).max(6)).optional(),perDay:z.number().int().min(1).max(6).optional(),cycle:cycleSchema.optional(),notes:z.array(noteSchema).default([]),history:z.array(doseSchema)});
/** values: 8 picked option indexes, see CHECK_FIELDS in aerd-data. swelling: where (only when values[2] is yes). taken: ids of treatments taken today. */
/** skipped: indexes of questions left unanswered (their `values` entry is a 0 placeholder and never counts). Older check-ins have none. */
const checkSchema=z.object({id:z.string(),date:z.string(),values:z.array(z.number().int().min(0).max(10)).length(CHECK_VALUE_COUNT),skipped:z.array(z.number().int().min(0).max(CHECK_VALUE_COUNT-1)).optional(),swelling:z.array(z.string()).default([]),taken:z.array(z.string()).default([]),pills:z.record(z.string(),z.number().int().min(0).max(2)).default({}),triggers:z.array(z.string()),note:z.string(),at:z.string().optional()});
/** Monthly control check: four answers, each 0 to 4, higher is better controlled. */
const controlSchema=z.object({id:z.string(),date:z.string(),answers:z.array(z.number().int().min(0).max(4)).length(CONTROL_QUESTIONS.length)});
/** sites: where the swelling was, for a swelling reaction (older reactions have none). */
const reactionSchema=z.object({id:z.string(),date:z.string(),type:z.string(),symptoms:z.array(z.string()),sites:z.array(z.string()).optional(),cause:z.string(),detail:z.string(),duration:z.string(),help:z.array(z.string()),note:z.string()});
const flareSchema=z.object({id:z.string(),date:z.string(),symptoms:z.array(z.string()),antibiotic:z.string().default(''),care:z.array(z.string()).default([]),note:z.string().default('')});
export const clearancePlanSchema=z.object({method:z.string().default(''),timesPerDay:z.number().int().min(0).max(6).default(2),minutes:z.number().int().min(0).max(120).default(20),times:z.array(z.string()).default(['08:00','20:00']),reminder:z.boolean().default(false),doneOn:z.record(z.string(),z.number().int().min(0).max(6)).default({})});
export type ClearancePlan=z.infer<typeof clearancePlanSchema>;
export const blankClearancePlan=():ClearancePlan=>({method:'',timesPerDay:2,minutes:20,times:['08:00','20:00'],reminder:false,doneOn:{}});
/** Optional adult age range, asked beside the diagnosis year (Matt, 18 Dec 2026). Same list in every app. */
export const ADULT_AGE_BANDS=['18-24','25-34','35-44','45-54','55-64','65-74','75+','prefer-not-to-say'] as const;
export const profileSchema=z.object({id:z.string(),name:z.string(),year:z.string(),adultAgeBand:z.enum(ADULT_AGE_BANDS).optional(),contact:z.string(),specialist:z.string(),allergies:z.string().default(''),epinephrine:z.boolean().default(false),readingLanguage:z.enum(['en-CA','fr-CA']).optional(),country:z.enum(['','CA','US','GB','IE','AU','NZ','other']).optional(),researchAgeBand:z.enum(['under13','13to14','15','16to17','adult']).optional(),triggers:z.array(z.string()),clearance:clearancePlanSchema.default(blankClearancePlan),treatments:z.array(treatmentSchema),checks:z.array(checkSchema),reactions:z.array(reactionSchema).default([]),flares:z.array(flareSchema).default([]),controls:z.array(controlSchema).default([]),moods:z.array(z.object({id:z.string(),date:z.string(),mood:z.number().min(1).max(5),feelings:z.array(z.string()),note:z.string()})).default([]),gender:z.enum(['Female','Male','Prefer not to say']).default('Prefer not to say'),cycleTracking:z.boolean().default(false),periods:z.array(z.object({id:z.string(),start:z.string(),end:z.string().default('')})).default([])});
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
export type ControlCheck=z.infer<typeof controlSchema>;
export type Store=z.infer<typeof backupSchema>;
export const STORAGE_KEY='hives-private-v1';
export const id=()=>crypto.randomUUID();
export function blankProfile():Profile { return {id:id(),name:'',year:'',contact:'',specialist:'',allergies:'',epinephrine:false,triggers:[],clearance:blankClearancePlan(),treatments:[],checks:[],reactions:[],flares:[],controls:[],moods:[],gender:'Prefer not to say',cycleTracking:false,periods:[]}; }
export function addProfile(store:Store,profile:Profile):Store { if(store.profiles.length>=2) throw new Error('This device supports two local profiles.'); return {...store,active:profile.id,profiles:[...store.profiles,profile]}; }
export function parseBackup(text:string) { return backupSchema.parse(JSON.parse(text)); }

/** Daily hive activity: hives (0 to 3) plus itch (0 to 3), 0 to 6. */
export function dailyActivity(values:number[]){return Math.min(3,values[IDX.hives]??0)+Math.min(3,values[IDX.itch]??0);}
/** The answer to one check-in question, or null when it was left unanswered. */
export function answer(c:Pick<Check,'values'|'skipped'>,field:number):number|null{return c.skipped?.includes(field)?null:c.values[field]??null;}
/** The daily hive activity of a check-in, or null unless both hives and itch were answered. */
export function activityOf(c:Pick<Check,'values'|'skipped'>):number|null{return answer(c,IDX.hives)===null||answer(c,IDX.itch)===null?null:dailyActivity(c.values);}
export type Uas7={score:number;days:number;partial:boolean;band:string|null;from:string;to:string};
/** The band for a complete weekly score, in plain words. */
export function uas7Band(score:number){return UAS7_BANDS.find(b=>score>=b.min&&score<=b.max)?.label??null;}
/**
 * Weekly hive score (UAS7): the sum of the daily hive activity scores of the 7 days ending on `on`.
 * Only logged days with hives and itch answered count. Until all 7 days are logged the score is partial and gets no band,
 * because a missing day is unknown, not zero.
 */
export function uas7(checks:Check[],on=today()):Uas7{
 const from=addDays(on,-6);const byDate=new Map(checks.filter(c=>c.date>=from&&c.date<=on&&activityOf(c)!==null).map(c=>[c.date,c]));
 const score=[...byDate.values()].reduce((n,c)=>n+dailyActivity(c.values),0);const days=byDate.size;const partial=days<7;
 return {score,days,partial,band:partial?null:uas7Band(score),from,to:on};
}
/** Complete weekly scores for each day in a range (null where any of the 7 days is missing), for charts and reports. */
export function uas7Series(checks:Check[],from:string,to=today()){const out:{date:string;score:number|null}[]=[];for(let d=from;d<=to;d=addDays(d,1)){const w=uas7(checks,d);out.push({date:d,score:w.partial?null:w.score});}return out;}
/** True when the swelling answer includes the throat or tongue. */
export function emergencySwelling(sites:readonly string[]){return sites.some(s=>EMERGENCY_SITES.includes(s));}
/** Monthly control check total, 0 to 16, higher is better controlled. */
export function controlTotal(c:Pick<ControlCheck,'answers'>){return c.answers.reduce((n,a)=>n+a,0);}
/** A control check is due when none was done in the last 28 days. */
export function controlDue(controls:ControlCheck[],on=today()){return !controls.some(c=>c.date>addDays(on,-28)&&c.date<=on);}

export function exportCsv(store:Store) { const rows=[['profile','record_type','date','details'],...store.profiles.flatMap(p=>[
 [p.name,'profile','',JSON.stringify(p)],...p.checks.map(c=>[p.name,'check-in',c.date,JSON.stringify(c)]),...p.reactions.map(r=>[p.name,'reaction',r.date,JSON.stringify(r)]),...p.treatments.flatMap(t=>t.history.map(d=>[p.name,'dose',d.date,JSON.stringify({treatment:t.name,...d})])),...p.treatments.flatMap(t=>t.notes.map(n=>[p.name,'treatment note',n.date,JSON.stringify({treatment:t.name,...n})])),...p.flares.map(x=>[p.name,'flare up',x.date,JSON.stringify(x)]),...p.controls.map(x=>[p.name,'monthly control check',x.date,JSON.stringify(x)]),...p.moods.map(x=>[p.name,'mood',x.date,JSON.stringify(x)])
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

export type EntryKind='check'|'reaction'|'flare'|'mood'|'control'|'dose';
/** Removes one logged entry by id. Doses are found inside their treatment's history. Nothing else changes. */
export function deleteEntry(p:Profile,kind:EntryKind,entryId:string):Profile{
 switch(kind){
  case 'check':return {...p,checks:p.checks.filter(x=>x.id!==entryId)};
  case 'reaction':return {...p,reactions:p.reactions.filter(x=>x.id!==entryId)};
  case 'flare':return {...p,flares:p.flares.filter(x=>x.id!==entryId)};
  case 'mood':return {...p,moods:p.moods.filter(x=>x.id!==entryId)};
  case 'control':return {...p,controls:p.controls.filter(x=>x.id!==entryId)};
  case 'dose':return {...p,treatments:p.treatments.map(t=>t.history.some(h=>h.id===entryId)?{...t,history:t.history.filter(h=>h.id!==entryId)}:t)};
 }
}
/** Corrects the date of one logged dose. */
export function redateDose(p:Profile,doseId:string,date:string):Profile{return {...p,treatments:p.treatments.map(t=>({...t,history:t.history.map(h=>h.id===doseId?{...h,date}:h)}))};}
/** Removes a treatment and its own logs and notes; check-ins and other records are untouched. */
export function deleteTreatment(p:Profile,treatmentId:string):Profile{return {...p,treatments:p.treatments.filter(t=>t.id!==treatmentId)};}

/** One check-in per day (sync rule, as in AERDaily): when two devices logged the same date, the entry edited last is kept (`at`); with no time on either, the first one stays. Values are never altered. */
export function onePerDay<S extends {profiles:{checks:{date:string;at?:string|undefined}[]}[]}>(s:S):S{let changed=false;const profiles=s.profiles.map(p=>{const best=new Map<string,{date:string;at?:string|undefined}>();for(const c of p.checks){const b=best.get(c.date);if(!b||(c.at??'')>(b.at??''))best.set(c.date,c);}if(best.size===p.checks.length)return p;changed=true;return {...p,checks:p.checks.filter(c=>best.get(c.date)===c)};});return changed?{...s,profiles}:s;}
/** Saving a check-in (as in AERDaily): null when nothing in it changed (the saved entry and its edit time stay as they are); otherwise the entry with a fresh edit time. */
export function stampCheck(before:Check|undefined,draft:Omit<Check,'at'>,now:string):Check|null{if(before){const {at:_at,...old}=before;if(canonical(old)===canonical(draft))return null;}return {...draft,at:now};}
