# M1 — Operations & Point of Sale · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M1-20261109-02 — Deposit Payments & PO Receipts Utilization (2026-11-09)
- **What / how / why:** Final schema audit revealed that \`deposit_payments\` was generating records but totally lacked a GET API for retrieving history. Added \`GET /api/deposits/:id\` and wired it into the PWA sync engine \`PULLABLE\`. Modified \`public/js/views/instalments.js\` with a modal to fully render \`deposit_payments\` offline. Similarly patched offline rendering of \`purchase_order_receipts\`.
- **Affected (files, functions, data, UI):** \`server/routes/afterSales.js\`, \`server/routes/sync.js\`, \`public/js/sync.js\`, \`public/js/views/instalments.js\`, \`public/js/views/purchase-orders.js\`
- **Verification evidence:** Verified backend queries properly aggregate and return payments.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Fully utilized and offline-synced deposit payments.
- Next:
- Risks:
