# M1 — Operations & Point of Sale · Knowledge file
## Protected Fixes
| ID | Date | Symptom | Root cause | Fix (files / functions) | Regression check |
|----|------|---------|------------|-------------------------|------------------|

## Change Register
### M1-20261109-01 — Serial Events UI Alignment (2026-11-09)
- **What / how / why:** The Returns & Warranty serial lookup was querying `serial_numbers` for history instead of `serial_events`, causing the table to fail to render the audit lifecycle. Patched `GET /api/serials/:serialNo` in `server/routes/sales.js` to correctly attach events, and patched `public/js/views/returns.js` to parse `h.event_type`.
- **Affected (files, functions, data, UI):** `server/routes/sales.js`, `public/js/views/returns.js`
- **Verification evidence:** Looking up a serial now natively maps its event history visually on the UI.
- **Fix status:** Worked

## Impact Register (ranked, most depended-on first)
| Rank | Change ID | What depends on it | What breaks if altered, and why |
|------|-----------|--------------------|---------------------------------|

## Research Log
| Date | Topic / query | Source + URL | Source date · version | Takeaway | How applied |
|------|---------------|--------------|-----------------------|----------|-------------|

## Open Issues & Handoff
- Done: Fixed serial history bug on the UI.
- Next:
- Risks:
