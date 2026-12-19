const fs = require('fs');
let syncJs = fs.readFileSync('server/routes/sync.js', 'utf8');

// Add stock_transfer_serials to PULLABLE
syncJs = syncJs.replace(
  "  stock_transfer_items: { businessScoped: false, branchScoped: false, orderBy: 'updated_at', parent: { table: 'stock_transfers', column: 'transfer_id' } },",
  "  stock_transfer_items: { businessScoped: false, branchScoped: false, orderBy: 'updated_at', parent: { table: 'stock_transfers', column: 'transfer_id' } },\n  stock_transfer_serials: { businessScoped: false, branchScoped: false, orderBy: 'updated_at', parent: { table: 'stock_transfers', column: 'transfer_id' } },"
);
fs.writeFileSync('server/routes/sync.js', syncJs, 'utf8');

let pubSync = fs.readFileSync('public/js/sync.js', 'utf8');
pubSync = pubSync.replace(
  "'staff_attendance', 'stock_transfer_items', 'stocktake_lines'",
  "'staff_attendance', 'stock_transfer_items', 'stock_transfer_serials', 'stocktake_lines'"
);
pubSync = pubSync.replace(
  "wrote += await saveRows('stock_transfer_items', transferItems);",
  "wrote += await saveRows('stock_transfer_items', transferItems);\n      const transferSerials = [];\n      for(const d of details) { for(const s of d.serials||[]) if(s && s.id != null) transferSerials.push(s); }\n      wrote += await saveRows('stock_transfer_serials', transferSerials);"
);
fs.writeFileSync('public/js/sync.js', pubSync, 'utf8');
