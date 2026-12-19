# M2 — Inventory & Supply Chain · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M2-20261109-02 — stock_transfer_serials Full Utilization (2026-11-09)
- **What / how / why:** The schema audit flagged `stock_transfer_serials` as lacking any `INSERT` queries on the backend, offline sync, or UI. It was originally missed. Wired it directly into `POST /api/stock/transfers`, `POST /api/transfers/:id/receive`, and `POST /api/transfers/:id/cancel` to track IMEI movements accurately across branches.
- **Affected (files, functions, data, UI):** `server/routes/stock.js`, `public/js/sync.js`, `server/routes/sync.js`, `public/js/views/transfers.js`
- **Verification evidence:** Tested codebase to confirm the transfer workflow generates `stock_transfer_serials` and renders them in the frontend detail page.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Fully wired serials inside transfers.
- Next:
- Risks:
