import { countryResearchAllowed } from './aerd-countries';
import { addDays, format } from 'date-fns';
import { setResearch, today, type Store, type Profile } from './aerd-store';
import { emptyConsentMeta, RESEARCH_WORDING_VERSION, type ConsentEvent } from './aerd-consent-schema';

export function appendConsent(store:Store,type:ConsentEvent['type'],surface:ConsentEvent['surface'],at=new Date().toISOString()):Store {
 const event:ConsentEvent={id:crypto.randomUUID(),type,at,appVersion:'1.0',wordingVersion:RESEARCH_WORDING_VERSION,country:store.profiles.find(p=>p.id===store.active)?.country||'unknown',language:store.profiles.find(p=>p.id===store.active)?.readingLanguage??(typeof navigator==='undefined'?'unknown':navigator.language),shareAfter:Boolean(store.research?.share),inviteAfter:Boolean(store.research?.invite),surface};
 return {...store,consentEvents:[...(store.consentEvents??[]),event]};
}
export function changeResearch(store:Store,key:'share'|'invite',on:boolean,surface:ConsentEvent['surface']='settings',at=new Date().toISOString(),accepted=false):Store {
 if(on&&!countryResearchAllowed(store.profiles.find(p=>p.id===store.active)))return store;
 if(Boolean(store.research?.[key])===on)return store;
 const next={...store,research:setResearch(store.research,key,on,format(new Date(at),'yyyy-MM-dd'))};
 return appendConsent(next,accepted?'popup_accepted':`${key}_${on?'enabled':'disabled'}`,surface,at);
}
export function stampCardBaseline(store:Store,profile:Profile):Store {
 const meta=store.consentMeta??emptyConsentMeta();
 if(meta.cardBaselineDates!=null)return store;
 const dates=[...new Set(profile.checks.map(c=>c.date).filter(Boolean))].sort();
 return {...store,consentMeta:{...meta,cardBaselineDates:dates}};
}
export function popupEligible(store:Store,profile:Profile,day=today(),setup=false){
 if(!countryResearchAllowed(profile))return false;
 const baseline=store.consentMeta?.cardBaselineDates;
 if(setup||baseline==null)return false;
 return profile.checks.some(c=>Boolean(c.date)&&c.date<=day&&!baseline.includes(c.date)) && !store.research?.share && !store.consentMeta?.popupShownOn;
}
export function reminderEligible(store:Store,day=today()){
 const meta=store.consentMeta;
 if(!countryResearchAllowed(store.profiles.find(p=>p.id===store.active)))return false;
 if(!meta?.popupShownOn||meta.popupOutcome!=='declined'||meta.reminderShownOn||store.research?.share)return false;
 return day>=format(addDays(new Date(`${meta.popupShownOn}T12:00:00`),30),'yyyy-MM-dd');
}
export function markConsentShown(store:Store,kind:'popup'|'reminder',day=today()):Store {
 const meta=store.consentMeta??emptyConsentMeta();
 return appendConsent({...store,consentMeta:{...meta,[kind==='popup'?'popupShownOn':'reminderShownOn']:day,wordingVersion:RESEARCH_WORDING_VERSION}},kind==='popup'?'popup_shown':'reminder_shown',kind);
}
export function answerPopup(store:Store,yes:boolean,invite=Boolean(store.research?.invite)):Store {
 if((yes||invite)&&!countryResearchAllowed(store.profiles.find(p=>p.id===store.active)))return store;
 const meta=store.consentMeta??emptyConsentMeta();
 const withInvite=yes?changeResearch(store,'invite',invite,'popup'):store;
 const next=yes?changeResearch(withInvite,'share',true,'popup',new Date().toISOString(),true):appendConsent(withInvite,'popup_declined','popup');
 return {...next,consentMeta:{...meta,popupOutcome:yes?'accepted':'declined',wordingVersion:RESEARCH_WORDING_VERSION}};
}
export function consentRows(events:ConsentEvent[],userId:string){return events.map(e=>({id:e.id,user_id:userId,event_type:e.type,occurred_at:e.at,app:'BroncDaily',app_version:e.appVersion,wording_version:e.wordingVersion,country:e.country,language:e.language,share_after:e.shareAfter,invite_after:e.inviteAfter,surface:e.surface}));}
/** INSERT only. A primary-key conflict acknowledges an earlier successful delivery, without reading or editing it. */
export async function deliverConsent(events:ConsentEvent[],userId:string,insert:(row:ReturnType<typeof consentRows>[number])=>PromiseLike<{error:{code?:string}|null}>) {
 let delivered=0;
 for(const row of consentRows(events,userId)){
  try {const {error}=await insert(row);if(error&&error.code!=='23505')return {delivered,complete:false};delivered++;}catch{return {delivered,complete:false};}
 }
 return {delivered,complete:true};
}