<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep new country facts and consent eligibility in a browser-safe country module, with US/Canada using their unchanged original content; country switching updates only the profile country and cannot rewrite health data or schedules. Country-specific research ages gate new opt-ins; never treat a checkbox as verified parental consent.
- Keep reading language in the backward-compatible profile and translate only rendered text through the separate reading context; never localize stored identifiers, form values, user notes or ISO dates, so language changes cannot alter health data.
- Keep shared app navigation and profile context in the root shell, with each main tab as a real leaf route, so navigation and page metadata remain consistent.
- Keep health data local-first in browser storage, validated through the versioned backup schema; every user gets an automatic anonymous account after setup so the whole store syncs to user_backups under owner-only RLS, and backup stays off after account deletion until the user turns it back on (flag in src/lib/aerd-backup.ts).
- Use the original equal-weight, direction-adjusted symptom score only for personal tracking, never as a clinical assessment.
- Generate offline support through vite-plugin-pwa and register only through the preview-guarded wrapper, so editor previews never cache an app shell.
- Share card og:/twitter: tags live once in __root.tsx by owner request, using src/assets/aerdaily-share-card-1200x630.png (rendered from the unchanged full header logo, never redrawn); routes set only title/description. Sharing goes through src/lib/aerd-share.ts (native sheet, web share, copy fallback).
- Generate PDF reports and wallet images in the browser; JSON is the lossless import format, while CSV and PDF are human-readable exports.

- Bound app dialogs to the visual viewport with a minmax scroll body and shared focus scrolling; reset wizard scrolling on step changes, so keyboards cannot cover fields or strand save controls.
- Label original recipe instructions separately from scientific evidence; cite primary research for findings and NIH for omega-3 forms, without claiming calculated nutrients.
- Render date-dependent app pages only after the shared profile context is hydrated, so server timezone differences cannot mismatch the initial page.
- Bundle the owner-supplied dataset as immutable browser-safe records indexed by ID; render only named nutrient values on their recorded serving basis, preserve nulls, keep recipes link-only and restrict resource links to public records with URLs.
- Keep new trackers (peak flow, flares, mood, shot reactions), account sync, privacy policy and reminders in extras.tsx, opened through the shared dialog, so app-shell stays the single modal host.
- Schedule treatment reminders as on-device local notifications in the native apps (src/lib/aerd-reminders.ts), never through a push server, because doses are known in advance and must fire with the app closed; web falls back to calendar files.

- Route all generated files through aerd-export: browsers download, native apps share cache files using Capacitor Share/Filesystem, so binary exports work on both platforms.
- Persist gender in the backward-compatible profile schema and gate every cycle surface through cycleEnabled; preserve logged history when disabled.
- Reuse TreatmentReminder on cards and in reminder settings, so permission refusal never enables a reminder.
- Keep the Filesystem required-reason privacy manifest in iOS App resources through the CI configuration script, so cap sync regeneration cannot drop the export declaration.
- Supporter purchases go through RevenueCat in src/lib/aerd-purchases.ts, initialised at app start and a no-op on web, so store logic stays in one module.
- Map owner food photos by explicit archive dish-name-to-item-ID records with unique asset URLs; serving-description variants stay traceable without fuzzy matching or changing food content.
- Pre-bundle TanStack router packages in vite.config.ts optimizeDeps.include, because discovering them mid-session made Vite reload and hang the preview.
- Keep per-treatment content (sites, warm up, missed dose, warnings, adjunct rules) and schedule rules (due list, Fasenra switch, aspirin gap, burst count) in src/lib/aerd-treatments.ts, matched by treatment name, so no screen ever shows one drug's guidance to people on another.

- Keep daily quote data and date selection in src/lib/aerd-daily.ts, not exported from screen components, so React refresh boundaries stay component-only.
- Keep Learn topics in TopicNavigation as wrapping pills (PillRow); no pill strip anywhere scrolls sideways, so every topic is visible without changing the topic content.
- Keep consent schemas/version in aerd-consent-schema and transitions/eligibility in aerd-consent; reevaluate Home eligibility after saved check-ins and commit the popup's independent invite choice before its answer event so event snapshots match Settings; deliver immutable events with INSERT-only primary-key dedupe alongside backup triggers, retaining the local record and never sending health logs to consent_events.
