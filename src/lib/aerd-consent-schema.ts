import { z } from 'zod';

/** v2 (Dec 1, 2026): "no known cause" replaced; chronic hives has no cure yet and its causes are partly understood. */
/** v3 (10 Dec 2026, Matt): named a payment model (withdrawn in v4), that earlier logs are shared, that notes are never shared, and that shared logs cannot be taken back. People whose latest yes is older are asked again and are not shared or counted until they say yes. */
/** v4 (18 Dec 2026, Matt): no payment for data. Data is never sold and never shared for advertising; research sharing is de-identified, opt-in only, and has not started: nothing is shared until a separate de-identified research store is in place. Narrower than v3, so a yes under v3 stays current (RESEARCH_MIN_WORDING 3). */
export const RESEARCH_WORDING_VERSION = 'research-v4-hives-2026-12-18';
/** First wording version a yes must be given under to count as current consent. */
export const RESEARCH_MIN_WORDING = 3;
export const consentEventSchema = z.object({
 id: z.string().uuid(), type: z.enum(['popup_shown','popup_accepted','popup_declined','reminder_shown','share_enabled','share_disabled','invite_enabled','invite_disabled','account_deleted']),
 at: z.string().datetime(), appVersion: z.string(), wordingVersion: z.string(), country: z.string(), language: z.string(),
 shareAfter: z.boolean(), inviteAfter: z.boolean(), surface: z.enum(['popup','reminder','settings','system']),
});
export const consentMetaSchema = z.object({popupShownOn:z.string(), popupOutcome:z.enum(['accepted','declined','']), reminderShownOn:z.string(), wordingVersion:z.string(), cardBaselineDates:z.array(z.string()).nullable().default(null), reaskShownFor:z.string().default('')});
export type ConsentEvent = z.infer<typeof consentEventSchema>;
export const emptyConsentMeta = () => ({popupShownOn:'',popupOutcome:'' as const,reminderShownOn:'',wordingVersion:RESEARCH_WORDING_VERSION,cardBaselineDates:null,reaskShownFor:''});