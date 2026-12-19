const fs = require('fs');
let content = fs.readFileSync('public/js/views/transfers.js', 'utf8');

const replacement = `
            { key: 'product_name', label: 'Product', className: 'wrap', render: (i) => {
              const el = ui.h('div', {},
                ui.h('div', { style: { fontWeight: '600' } }, i.product_name || '—'),
                ui.h('div', { class: 'hint' }, [i.variant_name, i.sku, i.batch_no ? \`batch \${i.batch_no}\` : null].filter(Boolean).join(' · ')));
              if (i.serials && i.serials.length) {
                el.appendChild(ui.h('div', { class: 'hint' }, 'Serials: ' + i.serials.map(s => s.serial_no).join(', ')));
              }
              return el;
            } },
`;

content = content.replace(
  "            { key: 'product_name', label: 'Product', className: 'wrap', render: (i) => ui.h('div', {},\n              ui.h('div', { style: { fontWeight: '600' } }, i.product_name || '—'),\n              ui.h('div', { class: 'hint' }, [i.variant_name, i.sku, i.batch_no ? `batch ${i.batch_no}` : null].filter(Boolean).join(' · '))) },",
  replacement
);

fs.writeFileSync('public/js/views/transfers.js', content, 'utf8');
