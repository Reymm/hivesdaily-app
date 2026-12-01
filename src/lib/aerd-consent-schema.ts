import { z } from 'zod';

/** v2 (Dec 1, 2026): "no known cause" replaced; chronic hives has no cure yet and its causes are partly understood. */
export const RESEARCH_WORDING_VERSION = 'research-v2-hives-2026-12-01';
export const consentEventSchema = z.object({
 id: z.string().uuid(), type: z.enum(['popup_shown','popup_accepted','popup_declined','reminder_shown','share_enabled','share_disabled','invite_enabled','invite_disabled','account_deleted']),
 at: z.string().datetime(), appVersion: z.string(), wordingVersion: z.string(), country: z.string(), language: z.string(),
 shareAfter: z.boolean(), inviteAfter: z.boolean(), surface: z.enum(['popup','reminder','settings','system']),
});
export const consentMetaSchema = z.object({popupShownOn:z.string(), popupOutcome:z.enum(['accepted','declined','']), reminderShownOn:z.string(), wordingVersion:z.string(), cardBaselineDates:z.array(z.string()).nullable().default(null)});
export type ConsentEvent = z.infer<typeof consentEventSchema>;
export const emptyConsentMeta = () => ({popupShownOn:'',popupOutcome:'' as const,reminderShownOn:'',wordingVersion:RESEARCH_WORDING_VERSION,cardBaselineDates:null});