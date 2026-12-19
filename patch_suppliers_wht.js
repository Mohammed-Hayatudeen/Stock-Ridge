const fs = require('fs');
let content = fs.readFileSync('public/js/views/suppliers.js', 'utf8');

const loadWht = `
    const rawRates = await SR.store.all('wht_rates').catch(()=>[]);
    const rates = rawRates.filter(r => !Number(r.is_deleted) && Number(r.is_active));
    const dynamicWhtOpts = [{ value: '', label: 'None' }].concat(
      rates.map(r => ({ value: r.code, label: \`\${r.rate_percent}% — \${r.name}\` }))
    );
`;

content = content.replace(
  "  function form(supplier) {",
  "  async function form(supplier) {\n" + loadWht
);

content = content.replace(
  "          options: [\n            { value: 'SUPPLY_OF_GOODS', label: '2% — Supply of goods' },\n            { value: 'SERVICES', label: '5% — Services' },\n            { value: '', label: 'None' },\n          ],",
  "          options: dynamicWhtOpts.length > 1 ? dynamicWhtOpts : [\n            { value: 'SUPPLY_OF_GOODS', label: '2% — Supply of goods' },\n            { value: 'SERVICES', label: '5% — Services' },\n            { value: '', label: 'None' },\n          ],"
);

fs.writeFileSync('public/js/views/suppliers.js', content, 'utf8');
