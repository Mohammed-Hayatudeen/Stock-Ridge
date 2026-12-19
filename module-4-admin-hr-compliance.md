# M4 — Admin, HR & Compliance · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M4-20261109-01 — WHT Rates Schema Utilization (2026-11-09)
- **What / how / why:** The schema audit revealed `wht_rates` lacked CRUD capabilities and was hardcoded into the frontend despite the domain instruction stating "WHT RATES ARE DATA, NOT CODE". Added `/api/compliance/wht-rates` endpoints and a dynamic management UI in `compliance.js`. Replaced hardcoded values in PO, Expenses, and Suppliers with dynamically loaded variables.
- **Affected (files, functions, data, UI):** `server/routes/compliance.js`, `public/js/views/compliance.js`, `public/js/views/expenses.js`, `public/js/views/purchase-orders.js`, `public/js/views/suppliers.js`, `public/js/sync.js`, `server/routes/sync.js`
- **Verification evidence:** UI correctly loads and creates dynamic Withholding tax rates, syncing offline securely.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Wired dynamic WHT rates end-to-end.
- Next:
- Risks:
