const fs = require('fs');
let content = fs.readFileSync('server/routes/sync.js', 'utf8');

content = content.replace(
  "  variant_axes: { businessScoped: false, branchScoped: false, orderBy: 'sort_order', viaProduct: true },",
  "  variant_axes: { businessScoped: false, branchScoped: false, orderBy: 'sort_order', viaProduct: true },\n  product_registrations: { businessScoped: false, branchScoped: false, orderBy: 'authority', viaProduct: true, onStock: true },"
);
fs.writeFileSync('server/routes/sync.js', content, 'utf8');

let pubSync = fs.readFileSync('public/js/sync.js', 'utf8');
pubSync = pubSync.replace(
  "'product_variants', 'variant_axes', 'product_barcodes',",
  "'product_variants', 'variant_axes', 'product_barcodes', 'product_registrations',"
);
pubSync = pubSync.replace(
  "'product_variants', 'variant_axes', 'product_barcodes',",
  "'product_variants', 'variant_axes', 'product_barcodes', 'product_registrations',"
);
fs.writeFileSync('public/js/sync.js', pubSync, 'utf8');
