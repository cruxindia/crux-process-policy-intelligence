# gq-apply (worker)

Source for the `gq-apply` edge function: applies approved answers and change requests to controlled documents.

- Live: v14. This folder is the next version (v15), **not yet deployed**.
- v15 changes: strips internal section/map codes from drafted text before it is saved (`unecho` in `patch.ts`); a "no change" result now says how many drafted edits could not be applied; settings moved to `config.ts`.
- No keys are stored here. The function reads its settings from Supabase Edge Function secrets.

Deploy from a clone with the Supabase CLI: `supabase functions deploy gq-apply --project-ref <project-ref>`.
