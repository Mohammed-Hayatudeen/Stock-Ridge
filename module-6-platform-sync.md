# M6 — Platform & Sync · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M6-20261109-01 — Added variant_axes to sync (2026-11-09)
- **What / how / why:** Wired `variant_axes` into `server/routes/sync.js` and `public/js/sync.js` to ensure they synchronize offline.
- **Affected (files, functions, data, UI):** `server/routes/sync.js`, `public/js/sync.js`
- **Verification evidence:** Source code successfully integrates the table into the sync arrays.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Added variant_axes to sync.
- Next:
- Risks:
