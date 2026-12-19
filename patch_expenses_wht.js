const fs = require('fs');
let content = fs.readFileSync('public/js/views/expenses.js', 'utf8');

// We have `const WHT_CODES = [...]`
// We will replace it with a dynamic loader but keep the export for backward compatibility if needed.

content = content.replace(
  "  const WHT_CODES = [",
  "  const WHT_CODES = [ // Fallback\n"
);

// In recordExpense
const loadWht = `
    const rawRates = await SR.store.all('wht_rates').catch(()=>[]);
    const rates = rawRates.filter(r => !Number(r.is_deleted) && Number(r.is_active));
    const dynamicWhtOpts = [{ value: '', label: 'None' }].concat(
      rates.map(r => ({ value: r.code, label: \`\${r.rate_percent}% — \${r.name}\` }))
    );
`;

content = content.replace(
  "    const suppliers = await loadSuppliers();",
  loadWht + "\n    const suppliers = await loadSuppliers();"
);

content = content.replace(
  "ui.field({ label: 'Withholding', name: 'wht_code', value: '', options: WHT_CODES, hint: 'Rates come from the withholding table held on the server, so a change in the Regulations does not need a redeploy.' }),",
  "ui.field({ label: 'Withholding', name: 'wht_code', value: '', options: dynamicWhtOpts.length > 1 ? dynamicWhtOpts : WHT_CODES, hint: 'Rates come from the withholding table held on the server, so a change in the Regulations does not need a redeploy.' }),"
);

fs.writeFileSync('public/js/views/expenses.js', content, 'utf8');
