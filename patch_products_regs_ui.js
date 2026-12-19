const fs = require('fs');

let pubJs = fs.readFileSync('public/js/views/products.js', 'utf8');

const regUI = `
    function editRegistration(r = null) {
      const form = ui.h('form', { class: 'stack' });
      const authority = ui.field({ label: 'Authority (e.g. NAFDAC, SON)', type: 'text', required: true, value: r ? r.authority : '' });
      const regType = ui.field({ label: 'Type (e.g. NAFDAC_REG, SONCAP)', type: 'text', required: true, value: r ? r.reg_type : '' });
      const regNo = ui.field({ label: 'Registration Number', type: 'text', required: true, value: r ? r.reg_no : '' });
      const issued = ui.field({ label: 'Issued Date', type: 'date', value: r ? (r.issued_date||'').slice(0,10) : '' });
      const expiry = ui.field({ label: 'Expiry Date', type: 'date', value: r ? (r.expiry_date||'').slice(0,10) : '' });
      const notes = ui.field({ label: 'Notes', type: 'textarea', value: r ? r.notes : '' });

      form.append(authority, regType, regNo, issued, expiry, notes);

      if (r) {
        const delBtn = ui.h('button', { type: 'button', class: 'btn btn-sm text-bad', style: 'margin-top:1rem;', onClick: () => {
          if (!confirm('Delete this registration?')) return;
          ui.lock();
          SR.api.del('/api/catalog/products/' + p.id + '/registrations/' + r.id)
            .then(() => { ui.unlock(); ui.unmodal(); load(); })
            .catch(err => { ui.unlock(); ui.apiError(err); });
        }}, 'Delete registration');
        form.appendChild(delBtn);
      }

      ui.modal(r ? 'Edit Registration' : 'Add Registration', form, () => {
        const payload = {
          authority: authority.querySelector('input').value,
          reg_type: regType.querySelector('input').value,
          reg_no: regNo.querySelector('input').value,
          issued_date: issued.querySelector('input').value || null,
          expiry_date: expiry.querySelector('input').value || null,
          notes: notes.querySelector('textarea').value || null
        };
        ui.lock();
        const req = r 
          ? SR.api.put('/api/catalog/products/' + p.id + '/registrations/' + r.id, { body: payload })
          : SR.api.post('/api/catalog/products/' + p.id + '/registrations', { body: payload });
        req.then(() => { ui.unlock(); ui.unmodal(); load(); }).catch(err => { ui.unlock(); ui.apiError(err); });
        return false;
      });
    }
`;

pubJs = pubJs.replace(
  "    function paintDetail(data, offline) {",
  regUI + "\n    function paintDetail(data, offline) {"
);

const regsRender = `
      const regs = data.registrations || [];
      const regActions = ui.h('div', { class: 'actions' }, canEdit ? ui.h('button', { class: 'btn btn-sm', onClick: () => editRegistration() }, 'Add registration') : null);
      body.appendChild(ui.h('div', { class: 'card-head', style: 'margin-top:2rem;' }, ui.h('h3', {}, 'Compliance & Registrations'), regActions));
      if (regs.length) {
        const table = ui.table({
          columns: [
            { key: 'authority', label: 'Authority' },
            { key: 'reg_type', label: 'Type' },
            { key: 'reg_no', label: 'Number', render: (r) => ui.h('strong', {}, r.reg_no) },
            { key: 'expiry_date', label: 'Expires', render: (r) => (r.expiry_date||'').slice(0,10) || '—' }
          ],
          rows: regs,
          onRowClick: canEdit ? (r) => editRegistration(r) : null
        });
        body.appendChild(table);
      } else {
        body.appendChild(ui.h('p', { class: 'hint' }, 'No compliance registrations (e.g. NAFDAC, SONCAP) recorded for this product.'));
      }
`;

pubJs = pubJs.replace(
  "      if (variants.length || Number(p.tracks_variants)) {",
  regsRender + "\n      if (variants.length || Number(p.tracks_variants)) {"
);

fs.writeFileSync('public/js/views/products.js', pubJs, 'utf8');
