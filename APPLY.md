# AERDaily fix batch — apply pack (Nov 29, 2026)

Everything in this pack is prepared and staged. The only step that could not be
done from the prep machine is the work inside the signed-in browser: Codespace
edits, commits, the workflow run, and the artifact download. This VM has no
working GitHub auth (verified again Nov 29: `git ls-remote` fails on
credentials), so those steps belong to the browser session. Once the IPA is
downloaded to the path in step 8, the TestFlight upload runs from this VM with
the two prepared scripts in step 9.

**Hard rules: NO Lovable contact of any kind. TestFlight only — no App Review
submission, do not touch the build 21 submission, do not touch Google Play, do
not publish anything.**

Staged materials (all in `~/workspace/aerd-app/fix-batch-nov29/`):
- `public/omega-diet-salmon-plate.jpg` → goes to repo `public/`
- `public/family-photo-about-clean.jpg` → goes to repo `public/`
- `public/aerdaily-share-card-1200x630.png` → goes to repo `public/`
- `fr-ca-additions.json` → new dictionary entries (step 2.5)
- `scripts/check-assets.mjs` → goes to repo `scripts/`

Spec of record: `~/workspace/aerd-app/popup-fix-spec-nov29.md` (timing rule
already updated to Matt's settled rule — after a saved check-in, never at open).

## Step 0 — reconcile before touching anything

The code blocks below were written against the Nov 29 source snapshot
(`~/workspace/aerd-app/translations/aerd-src/`), which predates the French
wiring (commits ca17bada, 2a5f203) and the country pass. The live repo differs
in ways that matter:

1. **Translation lookup.** User-facing strings in components now pass through
   the fr-CA lookup with English fallback. When you replace a component, route
   every user-facing string through the same lookup the surrounding code uses.
   Reuse existing dictionary keys wherever the string already exists (headline,
   Yes / Not now, invite label and sub-line, thanks text, Close all exist —
   keys `ui.no_known_cause_no_cure`, `ui.yes_share_my_anonymous_logs`,
   `ui.not_now`, `ui.invite_me_to_research_studies`, `ui.if_you_turn_this_on`,
   `ui.thank_you_your_logs_now`, `ui.close`). Add only the genuinely new keys
   listed in step 2.5.
2. **Consent age gate.** Build 112's `popupEligible` also composes the
   per-country consent age gate added by the country pass. It is NOT in the
   snapshot code below. Find how it composes in the current code and keep that
   composition intact — the replacement in step 2.1 covers the non-gate
   conditions only.
3. **`src/lib/locales/fr-ca-map.json` already exists** with 2,831 entries.
   Merge the additions; never replace the file.
4. **Tests.** The repo suite (139 passing at last wiring) likely covers the old
   `popupEligible` rule and the old invite-on-decline behaviour. Update those
   tests to the new rule (step 2.1 / 2.3) and run the whole suite in the
   Codespace before committing. All tests must pass.

## Part 1 — Research card (replaces the popup)

### 2.1 `src/lib/aerd-consent-schema.ts`

- Change the version constant:
  `RESEARCH_WORDING_VERSION = 'research-v2-2026-11-28'` →
  `RESEARCH_WORDING_VERSION = 'research-v3-2026-11-29'`
- In `consentMetaSchema`, add the baseline field:
  `wordingVersion:z.string()});` → `wordingVersion:z.string(), cardBaselineDates:z.array(z.string()).nullable().default(null)});`
- In `emptyConsentMeta`, add the field:
  `reminderShownOn:'',wordingVersion:RESEARCH_WORDING_VERSION});` →
  `reminderShownOn:'',wordingVersion:RESEARCH_WORDING_VERSION,cardBaselineDates:null});`

Stored data from older versions must hydrate `cardBaselineDates` to null,
never to an empty array, so the baseline is stamped exactly once. Check how
consentMeta is loaded/merged in `aerd-store.ts` and make that true.

### 2.2 `src/lib/aerd-consent.ts`

Add the baseline stamper and replace `popupEligible`. Current snapshot body:

```ts
export function popupEligible(store:Store,profile:Profile,day=today(),setup=false){
 return !setup && profile.checks.some(c=>Boolean(c.date)&&c.date<=day) && !store.research?.share && !store.consentMeta?.popupShownOn;
}
```

Replacement (compose the repo's existing consent age gate back in — step 0.2):

```ts
export function stampCardBaseline(store:Store,profile:Profile):Store {
 const meta=store.consentMeta??emptyConsentMeta();
 if(meta.cardBaselineDates!=null)return store;
 const dates=[...new Set(profile.checks.map(c=>c.date).filter(Boolean))].sort();
 return {...store,consentMeta:{...meta,cardBaselineDates:dates}};
}
export function popupEligible(store:Store,profile:Profile,day=today(),setup=false){
 const baseline=store.consentMeta?.cardBaselineDates;
 if(setup||baseline==null)return false;
 return profile.checks.some(c=>Boolean(c.date)&&c.date<=day&&!baseline.includes(c.date)) && !store.research?.share && !store.consentMeta?.popupShownOn;
}
```

Why: the card may only become eligible after a check-in is saved under the new
version, and never at open on old logs. The baseline snapshots every check-in
date the app already knew at first run of the new version; a check-in for a
date outside the baseline is the trigger. A fresh install stamps an empty
baseline, so its first check-in counts.

In `answerPopup`, make the invite apply only on a Yes. Current lines:

```ts
 const withInvite=changeResearch(store,'invite',invite,'popup');
 const next=yes?changeResearch(withInvite,'share',true,'popup',new Date().toISOString(),true):appendConsent(withInvite,'popup_declined','popup');
```

become:

```ts
 const withInvite=yes?changeResearch(store,'invite',invite,'popup'):store;
 const next=yes?changeResearch(withInvite,'share',true,'popup',new Date().toISOString(),true):appendConsent(withInvite,'popup_declined','popup');
```

Nothing else in this file changes. `reminderEligible`, `markConsentShown`,
`changeResearch`, `deliverConsent` stay exactly as they are.

### 2.3 `src/components/aerd/extras.tsx`

Delete `ResearchConsentPopup` entirely. Replace `HomeResearchConsent` with the
card host below and add `ResearchConsentCard` beside it. (Route the strings
through the translation lookup per step 0.1; keys in step 2.5.)

```tsx
export function ResearchConsentCard(){
 const {store,saveStore}=useAerd();
 const [invite,setInvite]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [done,setDone]=useState<''|'thanks'|'gone'>('');
 if(!store||done==='gone')return null;
 if(done==='thanks')return <aside className="surface mb-6"><p>Thank you. Your logs now stand with everyone else who said yes, and that is how the cause and the cure get found.</p><Button className="mt-4" onClick={()=>setDone('gone')}>Close</Button></aside>;
 return <aside className="surface mb-6">
  <h2 className="text-lg">No known cause. No cure. Help change that.</h2>
  <p className="text-sm text-muted-foreground mt-3">Your daily logs could help researchers understand this condition and look for better treatments. They are shared without your name or anything that identifies you, and you can turn this off any time in Settings.</p>
  <button type="button" className="text-sm font-bold text-primary mt-3" aria-expanded={expanded} onClick={()=>setExpanded(e=>!e)}>How it works</button>
  {expanded&&<div className="stack mt-3">
   <p className="text-sm text-muted-foreground">If you say yes, your daily logs are shared with research teams and the companies working on treatments for this condition. They are shared without your name, your email, or anything that identifies you. Sharing stays on only while you leave it on, and you can turn it off any time in Settings. Turning it off stops future sharing.</p>
   <label className="flex items-center justify-between gap-3 text-sm"><span>Invite me to research studies<span className="block text-xs text-muted-foreground">If you turn this on, researchers may invite you to take part in studies. You can always say no.</span></span><Switch aria-label="Invite me to research studies" checked={invite} onCheckedChange={setInvite}/></label>
  </div>}
  <div className="flex gap-3 flex-wrap mt-4">
   <Button onClick={()=>{saveStore(answerPopup(store,true,invite));setDone('thanks');}}>Yes, share my anonymous logs</Button>
   <Button variant="outline" onClick={()=>{saveStore(answerPopup(store,false));setDone('gone');}}>Not now</Button>
  </div>
 </aside>;
}
export function HomeResearchConsent(){
 const {store,profile,modal,saveStore,ready}=useAerd();
 const baselineStamped=useRef(false);
 const [show,setShow]=useState<''|'card'|'reminder'>('');
 useEffect(()=>{
  if(!ready||!store||!profile||modal)return;
  if(store.consentMeta?.cardBaselineDates==null){
   if(!baselineStamped.current){baselineStamped.current=true;saveStore(stampCardBaseline(store,profile));}
   return;
  }
  if(show)return;
  if(popupEligible(store,profile)){saveStore(markConsentShown(store,'popup'));setShow('card');}
  else if(reminderEligible(store)){saveStore(markConsentShown(store,'reminder'));setShow('reminder');}
 },[ready,store,profile,modal,saveStore,show]);
 if(!show)return null;
 return <ResearchConsentCard key={show}/>;
}
```

Notes that matter:
- Add `stampCardBaseline` to this file's existing import from
  `@/lib/aerd-consent`.
- The host still bails while a modal is open, so the card appears when the
  person lands back on Home after saving a check-in (the check-in is a modal
  over Home) — never at open.
- There is no X and no dismiss. Ignoring the card leaves it in the flow. The
  reminder at +30 days is this same card (the old "Still no known cause"
  reminder aside is deleted with the old host).
- "Helping Groups" must not appear in the card or expander. The Settings
  `ResearchPanel` and the in-app Privacy Policy mentions are OUT of scope —
  leave them word for word.

### 2.4 `src/components/aerd/app-shell.tsx` — retire the modal keys

In `GlobalModal`:
- From the `names` map, remove `research:'No known cause. No cure. Help change that.',` and `'research-thanks':'Thank you.',`.
- In `onOpenChange`, remove the decline-on-close special case:
  `if(modal==='research'&&store)saveStore(answerPopup(store,false));`
- In the render chain, remove the branch
  `modal==='research'||modal==='research-thanks'?<ResearchConsentPopup/>:` so
  the chain goes from settings straight to reminders.
- The `DialogDescription` sr-only condition referencing the two research keys
  can go with them. `'research-settings'` stays untouched everywhere.

### 2.5 French — merge `fr-ca-additions.json`

Eight new keys (English + French in the staged file): `ui.how_it_works`,
`ui.if_you_say_yes_your_daily`, `ui.reminder_set_but_notifications`,
`ui.reminders_did_not_answer`, `ui.send_a_test_reminder`, `ui.test_reminder_set`,
`ui.this_is_your_test_reminder`, `ui.your_daily_logs_could_help`. Merge them
into `src/lib/locales/fr-ca-map.json` in that file's existing shape, and store
the English sources the same way the other research strings are stored, so the
card and the reminder lines are never half English in French mode.

## Part 2 — Reminder toggle fix

Diagnosis of record: spec section C. The plugin IS in the build; the handler
waits on the permission chain before saving, so a hung or denied answer leaves
the switch dead and nothing saved. Fix = timeout on the bridge, save first,
standing line instead of a vanishing toast, one proof button. Scheduling
(`planReminders`, `syncNativeReminders`) does not change.

### 3.1 `src/lib/aerd-reminders.ts`

Add a timeout helper and use it on every bridge call in
`askNativePermission`; add `nativePermissionState` and `sendTestReminder`:

```ts
const BRIDGE_TIMEOUT_MS = 4000;
function withTimeout<T>(p:Promise<T>,ms=BRIDGE_TIMEOUT_MS):Promise<T> {
 return Promise.race([p,new Promise<T>((_,reject)=>setTimeout(()=>reject(new Error('bridge-timeout')),ms))]);
}
```

Replace the body of `askNativePermission` with:

```ts
export async function askNativePermission(): Promise<boolean> {
 try {
  const LN = await withTimeout(native()); if (!LN) return false;
  if ((await withTimeout(LN.checkPermissions())).display === 'granted') return true;
  try { const { toast } = await import('sonner'); toast.info(PERMISSION_LINE); } catch { /* note only */ }
  return (await withTimeout(LN.requestPermissions())).display === 'granted';
 } catch { return false; }
}
```

Add after it:

```ts
export type NativePermissionState = 'granted' | 'denied' | 'unknown';
/** Current notification state for the app, without asking. Never hangs. */
export async function nativePermissionState(): Promise<NativePermissionState> {
 try {
  const LN = await withTimeout(native()); if (!LN) return 'unknown';
  const s = (await withTimeout(LN.checkPermissions())).display;
  return s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : 'unknown';
 } catch { return 'unknown'; }
}
/** One notification, one minute out, through the same native path as real reminders. */
export async function sendTestReminder(): Promise<boolean> {
 try {
  const LN = await withTimeout(native()); if (!LN) return false;
  if ((await withTimeout(LN.checkPermissions())).display !== 'granted') return false;
  const at = new Date(Date.now() + 60_000);
  await withTimeout(LN.schedule({ notifications: [{ id: 999001, title: 'AERDaily', body: 'This is your test reminder.', schedule: { at, allowWhileIdle: true } }] }));
  return true;
 } catch { return false; }
}
```

(`syncNativeReminders` keeps its current shape — it only runs after a
permission grant exists and is not the dead-tap path. Leave it, and
`planReminders`, untouched.)

### 3.2 `src/components/aerd/treatment-reminder.tsx` — replace the whole file

```tsx
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { askNativePermission, isNativeApp, nativePermissionState } from '@/lib/aerd-reminders';
import type { Treatment } from '@/lib/aerd-store';
import { useAerd } from './app-shell';

export function TreatmentReminder({ treatment: t }: { treatment: Treatment }) {
  const { update } = useAerd();
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    let live = true;
    if (t.reminder) { void nativePermissionState().then(s => { if (live) setDenied(s === 'denied'); }); }
    else setDenied(false);
    return () => { live = false; };
  }, [t.reminder]);
  async function toggle(on: boolean) {
    // Save first, ask second: the tap always lands, the switch can never freeze.
    update(p => ({...p, treatments: p.treatments.map(m => m.id === t.id ? {...m, reminder: on} : m)}));
    if (!on) { setDenied(false); return; }
    setBusy(true);
    try {
      if (await isNativeApp()) {
        const granted = await askNativePermission();
        if (granted) { setDenied(false); return; }
        const state = await nativePermissionState();
        if (state === 'denied') setDenied(true);
        else toast.error('Reminders did not answer. Try again, or check AERDaily under Notifications in your phone Settings.');
      }
    } catch { toast.error('Reminders did not answer. Try again, or check AERDaily under Notifications in your phone Settings.'); }
    finally { setBusy(false); }
  }
  return <div className="mt-4 border-t border-border pt-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-3 text-sm font-bold"><Switch aria-label={`Reminder for ${t.name}`} checked={t.reminder} disabled={t.days <= 0} onCheckedChange={on => void toggle(on)}/>Reminder</label>
      <label className="flex items-center gap-2 text-sm">Time<input aria-label={`Reminder time for ${t.name}`} type="time" className="field w-32" disabled={t.days <= 0} value={t.time} onChange={e => { const time = e.target.value; if(time) update(p => ({...p, treatments: p.treatments.map(m => m.id === t.id ? {...m, time} : m)})); }}/></label>
    </div>
    {t.reminder && denied && <p className="text-sm mt-3">Reminder set, but notifications are off for AERDaily in your phone Settings</p>}
  </div>;
}
```

Differences from the old file, so they are approved knowingly: the setting is
saved before permission is asked; the Switch is no longer disabled while busy
(it is still disabled for log-only treatments, `days <= 0`); a denial leaves
the standing line on the card instead of only a 3-second toast; a bridge
timeout shows the "did not answer" toast and the switch stays live.

### 3.3 `src/components/aerd/app-shell.tsx` — test button on the Reminders screen

In the `Reminders` component, after the intro paragraph, add (native only):

```tsx
{isNative&&<Button variant="soft" onClick={async()=>{const ok=await sendTestReminder();toast[ok?'success':'error'](ok?'Test reminder set. It will arrive in one minute.':'Reminders are off. You can allow notifications for AERDaily in your phone settings.');}}><Bell/>Send a test reminder</Button>}
```

Add `sendTestReminder` to this file's existing import from
`@/lib/aerd-reminders`. `Bell` and `toast` are already used in this component.

## Part 3 — Photos

Copy the three staged files from `fix-batch-nov29/public/` into the repo
`public/` folder, keeping these exact names:
`omega-diet-salmon-plate.jpg`, `family-photo-about-clean.jpg`,
`aerdaily-share-card-1200x630.png`.

Provenance, so nobody has to re-ask:
- Salmon: `~/workspace/aerd-app/branding/omega-diet-photo-pexels-18174808.jpg`,
  visually verified as the salmon plate — it matches both alt texts in the
  code ("Glazed salmon fillet with white rice, broccoli and edamame on a white
  plate" on Home; "Baked salmon meal with rice and broccoli" in Meal plans).
- Family photo: `family-photo-about-clean.jpg` from branding, the file the
  design names.
- Share card: REGENERATED. Both existing 1200x630 cards in
  `branding/share-cards/` carry the retired tagline "Built by a patient, for
  patients." (replaced Nov 27, 2026; it must not come back). The staged card
  is the same variant-A layout composed from the real icon asset with the
  current approved text from `__root.tsx`: "The free app for AERD" and "Daily
  tracking for symptoms, treatments, food and flares. Built by someone living
  with AERD, shaped by the community." It was eyeballed after generation.

### 4.1 `src/components/aerd/pages.tsx`

Remove the two stub imports (lines 12–13 in the snapshot):

```ts
import salmon from '@/assets/omega-diet-salmon-plate.jpg.asset.json';
import familyPhoto from '@/assets/family-photo-about-clean.jpg.asset.json';
```

Add plain path constants with the other module-level constants (this mirrors
`aerd-food-photos.ts`, where dish photos are `{ url: '/food/recipe-01.webp' }`):

```ts
const SALMON_URL = '/omega-diet-salmon-plate.jpg';
const FAMILY_PHOTO_URL = '/family-photo-about-clean.jpg';
```

Replace the three usages: `src={salmon.url}` (Home nourishment section and
Meal plans header) → `src={SALMON_URL}`; `src={familyPhoto.url}` (About) →
`src={FAMILY_PHOTO_URL}`. Alt texts unchanged.

### 4.2 `src/routes/__root.tsx`

Remove the stub import (line 79 in the snapshot):

```ts
import shareCard from "@/assets/aerdaily-share-card-1200x630.png.asset.json";
```

and change the SHARE_IMAGE line to the plain public path:

```ts
const SHARE_IMAGE = `https://aerdaily.com/aerdaily-share-card-1200x630.png`;
```

## Part 4 — Build check

Copy `fix-batch-nov29/scripts/check-assets.mjs` to repo `scripts/`. It fails
the build when: any source file imports a `.asset.json` stub; any `/...` image
path written in the source is missing from the build output; any of the three
photos above is missing; or any `/__l5e/assets-v1/...` address the built files
reference has no file behind it.

Wire it into `.github/workflows/ios.yml` as a step immediately AFTER the web
build step and BEFORE any Capacitor sync / packaging step:

```yaml
      - name: Check image assets are in the build
        run: node scripts/check-assets.mjs dist
```

Confirm the real web output directory name from the workflow's build step and
pass it as the argument if it is not `dist`. Add the identical step to the
Android workflow in the same position (it builds the same web output) — the
step is added for future runs only; do NOT run the Android workflow in this
job and do not touch Google Play.

## Part 5 — Delete my account: make it actually delete

Matt's exact sequence, on build 112: hit Delete my account, agreed, closed the
app, reopened — account and data all still there. Traced on the shipped code
(the build 112 bundle contains this same flow, same words):

**Diagnosis**
1. **The local store is never wiped.** `removeAccount` (AccountPanel,
   `src/components/aerd/extras.tsx`) contains no `removeItem(STORAGE_KEY)`
   and never resets the store. Its own confirm text admits it: "Logs on this
   phone stay unless you delete them too." On reopen, AppShell reads
   `aerd-private-v1` and re-renders the identical profile and logs. This alone
   fully explains his report, whatever happened server-side.
2. **No return to first open.** The success path ends with a toast in
   Settings. Nothing resets the app.
3. **The server result cannot be trusted as wired.** `deleteMyAccount` is a
   server function (`src/lib/account.functions.ts`, imported at the top of
   extras.tsx; the file is not in the local snapshot — read it first, step
   5.1). The bundle does contain a `deleteUser` call. If the function follows
   the common Supabase pattern of returning `{error}` that nobody checks, it
   resolves while deleting nothing, and the success toast still shows.
4. **A race can resurrect the backup.** `saveStore(next)` at the top of
   `removeAccount` arms AppShell's 2-second debounced backup. If
   `deleteMyAccount()` takes longer than that, `pushBackup` re-uploads the
   full store mid-delete, because backup is still on at that moment
   (`turnBackupOff` runs only after the delete returns).
5. **The button hides when backup is off.** It renders only under
   `{on && signedIn && ...}` — with backup off there is no way to delete the
   account from the app at all.

**Session storage, for the record (no behaviour change in this batch):** the
Supabase session is held by supabase-js in the WebView's localStorage, its
default storage (client at `src/integrations/supabase/client.ts`; confirm in
the Codespace that no custom storage adapter is set, and note what you find).
Nothing in the app writes auth material to the iOS Keychain, and WebView
localStorage is deleted with the app — so the account does not survive a
reinstall through the Keychain; a reinstall silently mints a NEW anonymous
account at first backup (`ensureSession` → `signInAnonymously`). Matt's case
was not a reinstall. RevenueCat keeps its own anonymous id for supporter
status; it is not the data account.

### 5.1 Server function first

Read `src/lib/account.functions.ts` before touching the client. Requirements:
it deletes the auth user and that user's rows (`user_backups`,
`consent_events`), and it THROWS on any failure — every Supabase result's
`error` checked and rethrown. If it swallows errors today, fixing that is part
of this commit.

### 5.2 Rewrite `removeAccount` — order of operations

1. New confirm text (the old one promised logs stay; they no longer do):
   "Permanently delete your account? This deletes your automatic account and
   its backup, and removes everything from this phone too. It cannot be
   undone."
2. `setBusy(true)`.
3. `turnBackupOff(localStorage)` FIRST. This closes the race in point 4:
   `ensureAutoBackup` and `pushBackup` both check `backupEnabled` at call
   time, so even if the debounced timer fires during the delete, it no-ops.
4. Record and flush the `account_deleted` consent event exactly as today
   (best effort; the `.catch(()=>{})` on the flush stays).
5. `await deleteMyAccount()`. If it throws: toast "Could not delete your
   account. Nothing was deleted. Check your connection and try again." and
   STOP — no sign-out, no wipe. Backup stays off, which is the safe state;
   Settings already offers "Turn backup back on."
6. On success: `await supabase.auth.signOut()`.
7. Wipe the device: remove every app-owned localStorage key — `STORAGE_KEY`
   (`aerd-private-v1`), `LAST_BACKUP_KEY` (`aerd-last-backup`), `aerd-notified`,
   and the reading-language and country keys the Nov 29 wiring persists
   choices under (find their exact names in the repo) — EXCEPT `BACKUP_OFF_KEY`
   (`aerd-backup-off`), which must remain set to `'1'`: backup stays off,
   settled design. (`turnBackupOff` in step 3 already set it and removed
   `LAST_BACKUP_KEY`; the wipe must not undo it.)
8. Success toast: "Your account is deleted, and this phone has been wiped.
   Backup is off." Then `window.location.assign('/')` — the pattern DeleteAll
   already uses. On load there is no store, so the app opens at true first
   open: flag picker, then setup.

Button visibility: render Delete my account whenever `signedIn` — drop the
`on &&` from its render condition.

### 5.3 Copy that must change with the behaviour

Route through the translation lookup like everything else (step 0.1); the
French for changed paragraphs gets built from the existing French text of the
same paragraphs.
- Privacy Policy, "Your automatic backup" paragraph — the Delete my account
  sentence becomes: "You can delete it at any time in Settings, using "Delete
  my account." That permanently deletes the server copy and the automatic
  account, removes everything from this phone too, and backup stays off until
  you turn it back on."
- Privacy Policy, "What the app stores on your phone" paragraph — the closing
  sentences become: "You can delete all of it at any time in Settings, using
  "Delete my account," which removes the phone copy and the backup together.
  "Delete everything on this phone" removes only the copy on your phone and
  leaves your backup alone."
- DeleteAll's text: change only its last line to "To remove it as well, use
  Delete my account." The rest of DeleteAll is out of scope.
- `public-pages.tsx` FAQ ("Either one works right away") stays true as
  written; no change.

### Acceptance test (Matt's exact sequence, on the new TestFlight build)

Delete my account → agree → close the app → reopen: no profile, no logs, flag
picker and setup show, backup shows off, and signing back in with a linked
email finds no backup to restore. This is a real-phone test; nothing in the
Codespace or the IPA can prove it.

## Step 5 — commits

Clear, separate commits, in this order:
1. `Research card replaces the popup (wording v3, after a saved check-in, never at open)`
2. `Reminder toggle: save first, timeout, standing line, test reminder button`
3. `Carry salmon, family and share photos as real files`
4. `Build check for missing image assets`
5. `Delete my account actually deletes (server, phone, first open)`
Run the repo test suite in the Codespace before the last commit; all green.

## Step 6 — build

Run the "iOS (wrapper IPA)" workflow manually on main (workflow_dispatch).
Next run is #13; the workflow's build-number step (run number + 100) must make
the IPA's CFBundleVersion read **113**. If the run fails, report the failing
step and its error text — do not improvise a second route.

## Step 7 — verify the IPA itself

Download the `aerdaily-ios` artifact and save the IPA to
`~/workspace/aerd-app/artifacts/run13/gh13/App.ipa` (create the folders; this
exact path is what the upload script reads). Then verify from the package,
not from reports:
- `CFBundleVersion` in the IPA's Info.plist reads **113** (and short version 1.0).
- The extracted AppIcon matches the locked art (three watercolour circles in a
  row over the AERDaily wordmark).
- Inside `Payload/App.app/public/` (the packaged web output) these three files
  physically exist: `omega-diet-salmon-plate.jpg`,
  `family-photo-about-clean.jpg`, `aerdaily-share-card-1200x630.png`.
- The compiled bundle contains `research-v3-2026-11-29` and the new card
  strings ("Your daily logs could help researchers", "How it works",
  "Send a test reminder"), and no longer contains the old popup body
  ("through Helping Groups, with research teams" — note the Settings and
  privacy texts keep their own Helping Groups mentions on purpose; the check
  is that the popup's sentence is gone).

## Step 8 — TestFlight upload (runs from this VM, no browser needed)

Prepared scripts (adapted from the run-112 pair, BUILD=113, IPA path above):
- `~/workspace/.kl-tools/venv/bin/python ~/workspace/.kl-tools/aerdaily-asc-upload-run113.py`
  — uploads and polls until processingState VALID.
- `~/workspace/.kl-tools/venv/bin/python ~/workspace/.kl-tools/aerdaily-testflight-run113.py`
  — attaches the build to the internal group and confirms Matt
  (matt@bountybay.co) as a tester.

Never print key or password values. Report: processing state, TestFlight
state, and the tester confirmation.
