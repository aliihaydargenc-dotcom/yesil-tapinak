# Rollback and production safety
Starting main: `01e71e2d0fb3e8e20197df044670493bff835a77`. Only feature/v11-tower-defense-overhaul is pushed. No merge, production deployment, domain reassignment, Vercel project-setting change or production storage operation is authorized or performed.

To abandon this preview, close the draft PR and retain main. Original art remains at public/ in Git. For an alternate preview of V10, deploy the base commit to a separate Preview target; do not promote automatically.

Existing keys ytg_v4_meta and ytg_v7_run remain. V11 adds optional settings.damageText and rngState; old saves receive defaults. Wave-boundary save copies the previous run to ytg_v7_run_backup; corrupted primary can read valid backup without overwriting it. Explicit discard / game finish removes primary and backup to prevent resurrection. Preview origin storage is separate from production: no automatic transfer. Before any future production migration, export both keys using browser storage tools and keep the base deployment available. User approval is still required for production.
