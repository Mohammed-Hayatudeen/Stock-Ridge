# M2 — Inventory & Supply Chain · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M2-20261109-01 — Variant & Axes Schema Utilization (2026-11-09)
- **What / how / why:** The schema audit revealed `variant_axes` and `product_variants` had no CRUD APIs or UI to allow users to create variants. Built `POST`/`PUT`/`DELETE` for both in `server/routes/catalog.js` and wired them to the frontend in `public/js/views/products.js` to ensure 100% schema utilization.
- **Affected (files, functions, data, UI):** `server/routes/catalog.js`, `public/js/views/products.js`
- **Verification evidence:** UI now renders a table for Axes and Variants when `tracks_variants` is true.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Fully wired variants & axes.
- Next:
- Risks:
