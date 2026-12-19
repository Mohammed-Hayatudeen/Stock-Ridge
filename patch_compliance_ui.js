const fs = require('fs');
let content = fs.readFileSync('public/js/views/compliance.js', 'utf8');

const whtTabLogic = `
    // ---- WHT RATES ----------------------------------------------------
    function whtPanel() {
      const box = ui.h('div', { class: 'stack' });
      box.appendChild(ui.h('p', { class: 'sub' }, 'Withholding tax rates applied to purchases, services, and bills.'));
      
      const actions = ui.h('div', { class: 'actions' },
        ui.h('button', { class: 'btn btn-sm btn-primary', onClick: () => editWhtRate() }, 'Add a rate')
      );
      
      box.appendChild(ui.dataCard({
        title: 'Withholding Rates',
        toolbar: actions,
        table: ui.renderTable({
          columns: [
            { key: 'code', label: 'Code', render: r => ui.h('strong', {}, r.code) },
            { key: 'name', label: 'Name', render: r => r.name },
            { key: 'rate_percent', label: 'Rate', render: r => r.rate_percent + '%' },
            { key: 'direction', label: 'Direction', render: r => r.direction },
            { key: '_act', label: '', render: r => ui.h('button', { class: 'btn btn-sm', onClick: () => editWhtRate(r) }, 'Edit') }
          ],
          rows: state.whtRates || [],
          emptyMessage: 'No withholding rates defined.'
        })
      }));
      return box;
    }

    function editWhtRate(r = null) {
      const form = ui.h('form', { class: 'stack' });
      const code = ui.field({ label: 'Code', type: 'text', required: true, value: r ? r.code : '', hint: 'e.g. SUPPLY_OF_GOODS' });
      const name = ui.field({ label: 'Name', type: 'text', required: true, value: r ? r.name : '', hint: 'e.g. 2% - Supply of goods' });
      const rate = ui.field({ label: 'Rate (%)', type: 'number', step: '0.1', min: '0', max: '100', required: true, value: r ? r.rate_percent : 0 });
      const dir = ui.field({ label: 'Direction', type: 'select', options: ['BOTH', 'PAYABLE', 'RECEIVABLE'].map(x => ({value: x, label: x})), value: r ? r.direction : 'BOTH' });
      
      form.append(code, name, rate, dir);

      if (r) {
        const delBtn = ui.h('button', { type: 'button', class: 'btn btn-sm text-bad', style: 'margin-top:1rem;', onClick: () => {
          if (!confirm('Remove this rate?')) return;
          const rates = (state.whtRates||[]).filter(x => x.code !== r.code);
          saveWhtRates(rates);
          ui.unmodal();
        }}, 'Delete rate');
        form.appendChild(delBtn);
      }

      ui.modal(r ? 'Edit WHT Rate' : 'Add WHT Rate', form, () => {
        const newRate = {
          code: code.querySelector('input').value.toUpperCase().trim(),
          name: name.querySelector('input').value,
          rate_percent: Number(rate.querySelector('input').value),
          direction: dir.querySelector('select').value
        };
        const rates = (state.whtRates||[]).filter(x => x.code !== (r ? r.code : newRate.code));
        rates.push(newRate);
        saveWhtRates(rates);
        ui.unmodal();
        return false;
      });
    }

    function saveWhtRates(rates) {
      ui.lock();
      SR.api.put('/api/compliance/wht-rates', { body: { rates } })
        .then(() => { ui.unlock(); load(); })
        .catch(err => { ui.unlock(); ui.apiError(err); });
    }
`;

content = content.replace(
  "    const state = { tab: ctx.query.tab || 'checklist', library: {}, alerts: null, checklist: [], records: [] };",
  "    const state = { tab: ctx.query.tab || 'checklist', library: {}, alerts: null, checklist: [], records: [], whtRates: [] };"
);

content = content.replace(
  "      try {",
  "      try {\n        const wht = await SR.api.get('/api/compliance/wht-rates', { query: SR.state.query({}) });\n        state.whtRates = wht.data || [];"
);

content = content.replace(
  "          { id: 'all', label: 'All records', action: () => { state.tab = 'all'; paintBody(); } },",
  "          { id: 'all', label: 'All records', action: () => { state.tab = 'all'; paintBody(); } },\n          { id: 'wht', label: 'Withholding Tax', action: () => { state.tab = 'wht'; paintBody(); } },"
);

content = content.replace(
  "      } else {",
  "      } else if (state.tab === 'wht') {\n        body.appendChild(whtPanel());\n      } else {"
);

content = content.replace(
  "  SR.views.compliance = { render };",
  whtTabLogic + "\n  SR.views.compliance = { render };"
);

fs.writeFileSync('public/js/views/compliance.js', content, 'utf8');
