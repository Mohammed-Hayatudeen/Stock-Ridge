const fs = require('fs');
let content = fs.readFileSync('public/js/views/purchase-orders.js', 'utf8');

const loadWht = `
    const rawRates = await SR.store.all('wht_rates').catch(()=>[]);
    const rates = rawRates.filter(r => !Number(r.is_deleted) && Number(r.is_active));
    const dynamicWhtOpts = [{ value: '', label: 'None' }].concat(
      rates.map(r => ({ value: r.code, label: \`\${r.rate_percent}% — \${r.name}\` }))
    );
`;

content = content.replace(
  "  async function openCreate() {\n    const suppliers = await loadSuppliers();",
  "  async function openCreate() {\n    const suppliers = await loadSuppliers();\n" + loadWht
);

content = content.replace(
  "        ui.field({\n          label: 'Withholding on this order', name: 'wht_code', value: 'SUPPLY_OF_GOODS',\n          options: [\n            { value: 'SUPPLY_OF_GOODS', label: '2% — Supply of goods' },\n            { value: '', label: 'None' },\n          ],",
  "        ui.field({\n          label: 'Withholding on this order', name: 'wht_code', value: 'SUPPLY_OF_GOODS',\n          options: dynamicWhtOpts.length > 1 ? dynamicWhtOpts : [\n            { value: 'SUPPLY_OF_GOODS', label: '2% — Supply of goods' },\n            { value: '', label: 'None' },\n          ],"
);

fs.writeFileSync('public/js/views/purchase-orders.js', content, 'utf8');
