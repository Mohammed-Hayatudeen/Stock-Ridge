const fs = require('fs');
let content = fs.readFileSync('server/routes/sync.js', 'utf8');

// Add wht_rates to PULLABLE
content = content.replace(
  "  staff_attendance: { businessScoped: true, branchScoped: true, orderBy: 'clock_in_at DESC' },",
  "  staff_attendance: { businessScoped: true, branchScoped: true, orderBy: 'clock_in_at DESC' },\n  wht_rates: { businessScoped: false, branchScoped: false, orderBy: 'code' },"
);
fs.writeFileSync('server/routes/sync.js', content, 'utf8');

let pubSync = fs.readFileSync('public/js/sync.js', 'utf8');
pubSync = pubSync.replace(
  "'expenses', 'delivery_vehicles', 'delivery_zones', 'stock_transfers', 'stocktake_sessions', 'asset_agreements', 'asset_agreement_lines', 'warranty_claims', 'staff_attendance', 'stock_transfer_items', 'stocktake_lines'",
  "'expenses', 'delivery_vehicles', 'delivery_zones', 'stock_transfers', 'stocktake_sessions', 'asset_agreements', 'asset_agreement_lines', 'warranty_claims', 'staff_attendance', 'stock_transfer_items', 'stocktake_lines', 'wht_rates'"
);
pubSync = pubSync.replace(
  "      wrote += await saveRows('delivery_vehicles', rowsOf(fleet).map((row) => stamp(row, business.id)));",
  "      wrote += await saveRows('delivery_vehicles', rowsOf(fleet).map((row) => stamp(row, business.id)));\n      wrote += await saveRows('wht_rates', await copyPaged('/api/compliance/wht-rates', q, 1));"
);
fs.writeFileSync('public/js/sync.js', pubSync, 'utf8');
