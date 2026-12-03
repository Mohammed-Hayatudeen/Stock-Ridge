// PROTOCOL: Always reference the agent.md file before any further fix on this page.
'use strict';
(function (global) {
  const SR = global.SR;
  const ui = SR.ui;
  const U = SR.util;

  async function render(ctx) {
    ctx.setTitle('Plant & Production');
    const wrap = ui.h('div', { class: 'stack' });
    const host = ui.h('div', {});
    wrap.appendChild(host);
    
    function refresh() {
      paintPlant(host, refresh);
    }
    refresh();
    return wrap;
  }

  let _suppliers = [];
  async function loadSuppliers() {
    if (_suppliers.length) return _suppliers;
    try { _suppliers = await SR.store.all('suppliers'); } catch (e) {}
    _suppliers = _suppliers.filter(s => !Number(s.is_deleted));
    return _suppliers;
  }

  function paintPlant(host, after) {
    if (!SR.state.moduleOn('manufacturing') && !SR.state.moduleOn('creditUntilPaid')) {
      host.replaceChildren();
      return;
    }
    host.replaceChildren(ui.loading('Reading the plant…'));
    SR.api.get('/api/plant', { query: SR.state.query({}) }).then((plant) => {
      const canOwn = SR.state.atLeast('OWNER');
      const canManage = SR.state.atLeast('MANAGER');
      const head = ui.h('div', {},
        ui.h('h2', {}, 'The plant'),
        ui.h('p', { class: 'hint' }, canOwn
          ? 'You can edit the dispatch mix, each vehicle, and every machine and input. Changing a register fact does not rewrite money already posted. A manager still records a delivery, a use, a service and a stop. A cashier can see this and report a fault.'
          : canManage
            ? 'You can receive stock, record what was used, maintain a machine, stop it, and correct a wrong date or price. The owner edits the register itself. A cashier can see this and report a fault.'
            : 'You can see the plant and report a fault. Receiving stock, using it in production, maintenance, a stop, and a correction are for a manager or above. The owner edits the register.'));
      host.replaceChildren(ui.sectionTabs({
        head,
        remember: 'sr.plantTab',
        sections: [
          { id: 'owed', label: 'Supplies owed', nodes: owedNodes(plant) },
          { id: 'machines', label: 'Machines', nodes: machineNodes(plant, canManage, canOwn, after) },
          { id: 'stock', label: 'Production stock', nodes: stockNodes(plant, canManage, canOwn, after) },
        ],
      }));
    }).catch((err) => {
      host.replaceChildren(ui.h('div', { class: 'alert alert-warn' }, (err && err.message) || 'The plant count could not be read.'));
    });
  }

  function owedNodes(plant) {
    const customers = plant.openCredit || [];
    const owedIn = (plant.receipts || []).filter((row) => row.stillOwed);
    const card = ui.h('div', { class: 'card' });
    card.appendChild(ui.h('div', { class: 'card-head' }, ui.h('h2', {}, 'Supplies owed')));
    const body = ui.h('div', { class: 'card-body stack' });
    body.appendChild(ui.h('div', { class: 'grid grid-3' },
      ui.kpi({
        label: 'Customers still owing',
        value: String(customers.length),
        foot: plant.creditUntilPaid ? 'Next batch held until paid' : 'Credit hold is off',
        tone: customers.length ? 'warn' : 'good',
        small: true,
      }),
      ui.kpi({
        label: 'Inputs not yet paid',
        value: String(owedIn.length),
        foot: 'A delivery recorded as still owed',
        tone: owedIn.length ? 'warn' : 'good',
        small: true,
      }),
      ui.kpi({
        label: 'Who can change this',
        value: SR.state.atLeast('MANAGER') ? 'Manager' : 'View',
        foot: 'A cashier sees the balance. A manager records the delivery.',
        small: true,
      })));
    body.appendChild(ui.h('p', { class: 'hint' }, plant.creditUntilPaid
      ? 'A shop supplied on credit does not collect the next batch until that supply is paid. A cash sale is not held. An owner can release one batch, and the reason stays on the sale.'
      : 'Credit hold is off for this business. Customer balances below are still owed, but the next batch is not blocked by them.'));
    if (customers.length) {
      body.appendChild(ui.h('h3', {}, 'Customers'));
      body.appendChild(ui.h('div', { class: 'stack' }, customers.slice(0, 12).map((row) => ui.h('div', {},
        ui.h('strong', {}, row.name),
        ` · ${U.money(row.balance)} unpaid`,
        row.phone ? ` · ${row.phone}` : ''))));
      if (customers.length > 12) body.appendChild(ui.h('p', { class: 'hint' }, `${customers.length - 12} more are on the customer list.`));
    } else {
      body.appendChild(ui.h('p', { class: 'hint' }, 'No customer is sitting on an unpaid supply.'));
    }
    body.appendChild(ui.h('h3', {}, 'Production stock still owed to a supplier'));
    if (owedIn.length) {
      body.appendChild(ui.h('div', { class: 'stack' }, owedIn.slice(0, 8).map((row) => ui.h('div', {},
        ui.h('strong', {}, row.name),
        ui.h('div', { class: 'hint' }, `${U.qty(row.quantity)} ${row.unit || ''} gotten ${String(row.receivedAt || '').slice(0, 10)} at ${U.money(row.price)} each. ${row.notes || 'Still owed.'}`)))));
    } else {
      body.appendChild(ui.h('p', { class: 'hint' }, 'No production delivery is waiting to be paid. A manager chooses Paid now or Still owed when the goods arrive.'));
    }
    card.appendChild(body);
    return [card];
  }

  function machineNodes(plant, canManage, canOwn, after) {
    const assets = (plant.assets || []).filter((row) => canOwn || !row.retired);
    const live = assets.filter((row) => !row.retired);
    const working = live.filter((row) => row.status !== 'STOPPED').length;
    const card = ui.h('div', { class: 'card' });
    const actions = ui.h('div', { class: 'actions' });
    if (canManage && plant.manufacturing) {
      actions.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => addAsset(after) }, 'Add a machine or tool'));
    }
    card.appendChild(ui.h('div', { class: 'card-head' }, ui.h('h2', {}, 'Machines and tools'), actions));
    const body = ui.h('div', { class: 'card-body stack' });
    body.appendChild(ui.h('div', { class: 'grid grid-3' },
      ui.kpi({ label: 'Working', value: String(working), foot: `${live.length - working} stopped${assets.length - live.length ? ` · ${assets.length - live.length} off the register` : ''}`, small: true, tone: live.length - working ? 'warn' : 'good' }),
      ui.kpi({
        label: 'Service, 30 days',
        value: U.money(plant.machinery && plant.machinery.days30),
        foot: plant.machinery && plant.machinery.allTime ? `${U.money(plant.machinery.allTime)} in all` : 'No service recorded yet',
        small: true,
      }),
      ui.kpi({
        label: 'A cashier can',
        value: 'Report',
        foot: 'A fault is a note. It does not stop the machine.',
        small: true,
      })));
    if (!plant.manufacturing) {
      body.appendChild(ui.h('p', { class: 'hint' }, 'This business is not set up to manufacture. Machines and tools stay off until it is.'));
      card.appendChild(body);
      return [card];
    }
    body.appendChild(ui.h('p', { class: 'hint' }, 'A filler, an oven, a UV lamp, a mixer, a generator, a sealing jaw, a scale. The day and the price are what was paid when it was gotten. A repair adds to the maintenance that machine has taken. Stopping it keeps the date. It is not deleted.'));
    if (!assets.length) {
      body.appendChild(ui.h('p', { class: 'hint' }, 'No machine or tool recorded yet. Add the ones this plant actually has. Do not invent a price.'));
    }
    for (const asset of assets) body.appendChild(assetBlock(asset, canManage, canOwn, after));
    card.appendChild(body);
    return [card];
  }

  function lastMarked(notes, marker) {
    const lines = String(notes || '').split('\n').map((line) => line.trim()).filter((line) => line.includes(marker));
    return lines.length ? lines[lines.length - 1] : null;
  }

  function assetBlock(asset, canManage, canOwn, after) {
    const stopped = asset.status === 'STOPPED';
    const retired = Boolean(asset.retired);
    const block = ui.h('div', { class: 'stack', style: { paddingTop: '8px', borderTop: '1px solid var(--line, rgba(0,0,0,0.08))' } });
    const line = ui.h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' } });
    line.appendChild(ui.h('div', {},
      ui.h('strong', {}, asset.name),
      ` · ${asset.kind === 'TOOL' ? 'Tool' : 'Machine'}`,
      retired ? ui.badge('off the register', 'badge-mute') : (stopped ? ui.badge('stopped', 'badge-bad') : ui.badge('working', 'badge-good')),
      ui.h('div', { class: 'hint' }, [
        `Gotten ${asset.acquiredAt} · ${U.money(asset.purchasePrice)}`,
        asset.supplierName ? `from ${asset.supplierName}` : null,
        asset.serialNo ? `serial ${asset.serialNo}` : null,
      ].filter(Boolean).join(' · ')),
      ui.h('div', { class: 'hint' }, `Maintenance ${U.money(asset.maintenanceTotal)}${asset.maintenanceCount ? ` across ${asset.maintenanceCount}` : ''}`),
      stopped ? ui.h('div', { class: 'hint' }, `Stopped ${asset.stoppedAt}${asset.stoppedReason ? ` — ${asset.stoppedReason}` : ''}`) : null));
    const buttons = ui.h('div', { class: 'btn-row' });
    if (!retired) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => reportAsset(asset, after) }, 'Report a fault'));
    if (canOwn) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => correctAsset(asset, after) }, 'Edit'));
    if (canOwn) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => setAssetRegister(asset, !retired, after) }, retired ? 'Put back' : 'Take off register'));
    if (canManage && !retired && !canOwn) {
      buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => correctAsset(asset, after) }, 'Correct'));
    }
    if (canManage && !retired) {
      buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => serviceAsset(asset, after) }, 'Maintenance'));
      buttons.appendChild(stopped
        ? ui.h('button', { class: 'btn btn-sm', onClick: () => restartAsset(asset, after) }, 'Back in use')
        : ui.h('button', { class: 'btn btn-sm', onClick: () => stopAsset(asset, after) }, 'Stopped working'));
    }
    line.appendChild(buttons);
    block.appendChild(line);
    const report = lastMarked(asset.notes, 'Reported by');
    if (report) block.appendChild(ui.h('div', { class: 'hint' }, report));
    const services = asset.services || [];
    if (services.length) {
      block.appendChild(ui.h('div', { class: 'hint' }, 'Last services'));
      block.appendChild(ui.h('div', { class: 'stack' }, services.map((item) => ui.h('div', { class: 'hint' },
        `${item.date || ''} · ${U.money(item.amount)} · ${item.description || 'Service'}`))));
    } else {
      block.appendChild(ui.h('div', { class: 'hint' }, 'No service recorded on this machine yet.'));
    }
    return block;
  }

  function stockNodes(plant, canManage, canOwn, after) {
    const inputs = (plant.inputs || []).filter((row) => canOwn || !row.retired);
    const low = inputs.filter((row) => row.low && !row.retired);
    const card = ui.h('div', { class: 'card' });
    const actions = ui.h('div', { class: 'actions' });
    if (canManage && plant.manufacturing && plant.missing && plant.missing.length) {
      actions.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => ensureInputs(after) }, 'Add the usual inputs'));
    }
    if (canManage && plant.manufacturing) {
      actions.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => addInput(after) }, 'Add an input'));
      actions.appendChild(ui.h('button', { class: 'btn btn-sm btn-primary', onClick: () => recordProductionRun(plant, after) }, 'Record a production run'));
    }
    card.appendChild(ui.h('div', { class: 'card-head' }, ui.h('h2', {}, 'Production stock'), actions));
    const body = ui.h('div', { class: 'card-body stack' });
    const branchName = plant.viewer && plant.viewer.branchName;
    body.appendChild(ui.h('div', { class: 'grid grid-3' },
      ui.kpi({
        label: 'On the plant',
        value: U.money(plant.inputValue || 0),
        foot: `${inputs.length} input${inputs.length === 1 ? '' : 's'}`,
        small: true,
      }),
      ui.kpi({
        label: 'Low',
        value: String(low.length),
        foot: branchName ? `At ${branchName}, against the line a manager set` : 'Set a line and this counts what is left',
        tone: low.length ? 'warn' : 'good',
        small: true,
      }),
      ui.kpi({
        label: 'Used lately',
        value: String((plant.uses || []).length),
        foot: 'Oldest stock first. Not a recipe.',
        small: true,
      })));
    if (!plant.manufacturing) {
      body.appendChild(ui.h('p', { class: 'hint' }, 'This business is not set up to manufacture. Production stock stays off until it is.'));
      card.appendChild(body);
      return [card];
    }
    body.appendChild(ui.h('p', { class: 'hint' }, 'Film rolls, flour, sugar, yeast, alum, chlorine, filter cartridges. Each delivery records the day, the price, and the amount on the same stock as the rest of the plant. Using it in a bake or a sachet run takes the oldest stock first. It is not a second list, and it is not a recipe.'));
    if (!inputs.length) {
      body.appendChild(ui.h('p', { class: 'hint' }, 'No manufacturing inputs yet. Add treatment chemical, film, flour, or whatever this plant uses. They stay off the till unless a manager also sells them.'));
    }
    for (const row of inputs) body.appendChild(inputBlock(row, plant, canManage, canOwn, after, branchName));
    const uses = plant.uses || [];
    if (uses.length) {
      body.appendChild(ui.h('h3', {}, 'Recently used in production'));
      body.appendChild(ui.h('div', { class: 'stack' }, uses.slice(0, 8).map((row) => {
        const named = inputs.find((item) => item.id === row.productId);
        return ui.h('div', { class: 'hint' }, `${String(row.at || '').slice(0, 16).replace('T', ' ')} · ${U.qty(row.quantity)} ${named ? named.name : 'input'} · ${row.reason || 'used'}`);
      })));
    }
    card.appendChild(body);
    return [card];
  }

  function inputBlock(row, plant, canManage, canOwn, after, branchName) {
    const last = (plant.receipts || []).find((receipt) => receipt.productId === row.id);
    const here = row.branchOnHand != null ? row.branchOnHand : row.onHand;
    const split = branchName && Number(here) !== Number(row.onHand);
    const block = ui.h('div', { class: 'stack', style: { paddingTop: '8px', borderTop: '1px solid var(--line, rgba(0,0,0,0.08))' } });
    const line = ui.h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' } });
    line.appendChild(ui.h('div', {},
      ui.h('strong', {}, row.name),
      row.retired ? ui.badge('off the plant', 'badge-mute') : null,
      row.low && !row.retired ? ui.badge('low', 'badge-warn') : null,
      row.offersSale ? ui.badge('also sold', 'badge-mute') : ui.badge('not on the till', 'badge-mute'),
      ui.h('div', { class: 'hint' }, split
        ? `${U.qty(here)} ${row.unit || ''} at ${branchName} · ${U.qty(row.onHand)} across the plant · ${U.money(row.value)}`
        : `${U.qty(row.onHand)} ${row.unit || ''} on hand · ${U.money(row.value)}`),
      ui.h('div', { class: 'hint' }, row.reorder > 0
        ? `Low when ${branchName || 'the branch'} has ${U.qty(row.reorder)} ${row.unit || ''} or less.`
        : 'No low-stock line yet. A manager can set one.'),
      ui.h('div', { class: 'hint' }, last
        ? `Last gotten ${String(last.receivedAt || '').slice(0, 10)} · ${U.qty(last.quantity)} at ${U.money(last.price)} each${last.stillOwed ? ' · still owed' : ''}${last.expiry ? ` · expires ${last.expiry}` : ''}`
        : 'Not received yet. Record the day, the price and the amount.')));
    const buttons = ui.h('div', { class: 'btn-row' });
    if (canOwn) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => editInput(row, after) }, 'Edit'));
    if (canManage && !row.retired) {
      buttons.appendChild(ui.h('button', { class: 'btn btn-sm btn-primary', onClick: () => receiveInput(row, after) }, 'Receive'));
      buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => useInput(row, after, branchName) }, 'Used'));
      if (!canOwn) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => setReorder(row, after) }, 'Low-stock line'));
      if (!canOwn) buttons.appendChild(ui.h('button', { class: 'btn btn-sm', onClick: () => toggleSale(row, after) }, row.offersSale ? 'Stop selling' : 'Also sell'));
    }
    if (buttons.childNodes.length) line.appendChild(buttons);
    block.appendChild(line);
    return block;
  }

  function setAssetRegister(asset, onRegister, after) {
    ui.confirmDialog({
      title: onRegister ? `Put ${asset.name} back` : `Take ${asset.name} off the register`,
      message: onRegister
        ? `${asset.name} goes back on the plant. Maintenance already posted is not changed.`
        : `${asset.name} leaves the working list. The price and any maintenance already posted stay on the books. It is not erased.`,
      confirmLabel: onRegister ? 'Put it back' : 'Take it off',
      danger: !onRegister,
    }).then((yes) => {
      if (!yes) return;
      SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/register`, { on_register: onRegister ? 1 : 0 }, { query: SR.state.query({}) }).then((res) => {
        ui.ok(res.message || 'Saved.');
        if (after) after();
      }).catch((err) => ui.apiError(err));
    });
  }

  function editInput(row, after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, 'This edits the register. It does not rewrite a delivery already saved, and it does not convert quantity already counted. Take it off the plant only when nothing is on hand.'));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Name', name: 'name', required: true, value: row.name }),
      ui.field({ label: 'Category', name: 'category_name', value: row.categoryName || '' }),
      ui.field({ label: 'Unit', name: 'unit', value: row.unit || '' }),
      ui.field({ label: 'Catalogue cost (₦)', name: 'cost', type: 'number', step: '0.01', min: '0', value: row.cost || 0, hint: 'The figure on the product. A delivery already saved keeps its own price.' }),
      ui.field({ label: `Low when at or under (${row.unit || 'units'})`, name: 'reorder_level', type: 'number', step: '0.001', min: '0', value: row.reorder || 0 }),
      ui.field({ label: 'Also sell this at the till', name: 'offers_sale', type: 'checkbox', value: row.offersSale ? 1 : 0, span: true }),
      ui.field({ label: 'Keep it on the plant', name: 'on_plant', type: 'checkbox', value: row.retired ? 0 : 1, span: true, hint: 'Off only when nothing is on hand. Stock that is still counted cannot be hidden.' })));
    const m = ui.openModal({
      title: `Edit ${row.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.name || String(v.name).trim().length < 2) { ui.warn('Name the input.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/inputs/${encodeURIComponent(row.id)}/correct`, {
                name: v.name,
                category_name: v.category_name || null,
                unit: v.unit || null,
                cost: v.cost == null ? 0 : Number(v.cost),
                reorder_level: v.reorder_level == null ? 0 : Number(v.reorder_level),
                offers_sale: Number(v.offers_sale) ? 1 : 0,
                on_plant: Number(v.on_plant) ? 1 : 0,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Updated.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Save'),
      ],
    });
  }

  function ensureInputs(after) {
    SR.api.post('/api/plant/inputs/ensure', {}, { query: SR.state.query({}) }).then((res) => {
      ui.ok(res.message || 'Inputs added.');
      if (after) after();
    }).catch((err) => ui.apiError(err));
  }

  function addInput(after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, 'Name what this plant actually uses. Chemicals, film, flour, yeast — the name is yours. It is counted as stock and is not sold at the till unless you tick that. Do not guess a market price. Leave the cost at 0 and set it when the goods arrive.'));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Name', name: 'name', required: true, placeholder: 'Alum, nylon, yeast' }),
      ui.field({ label: 'Category', name: 'category_name', placeholder: 'Treatment chemicals' }),
      ui.field({ label: 'Unit', name: 'unit', placeholder: 'bag' }),
      ui.field({ label: 'Cost (₦)', name: 'cost', type: 'number', step: '0.01', min: '0', hint: 'What you last paid. Leave 0 and set it when the goods are received.' }),
      ui.field({ label: 'Also sell this at the till', name: 'offers_sale', type: 'checkbox', value: 0, span: true })));
    const m = ui.openModal({
      title: 'Add a manufacturing input',
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.name || String(v.name).trim().length < 2) { ui.warn('Name the input.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post('/api/plant/inputs', {
                name: v.name,
                category_name: v.category_name || null,
                unit: v.unit || null,
                cost: v.cost == null ? 0 : Number(v.cost),
                offers_sale: Number(v.offers_sale) ? 1 : 0,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Added.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Add it'),
      ],
    });
  }

  async function addAsset(after) {
    const suppliers = await loadSuppliers();
    const supOpts = [{value: '', label: 'Select a supplier'}].concat(suppliers.map(s => ({value: s.name, label: s.name})));
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, 'Name the machine or tool. The date and the price are what was paid when it was gotten. Do not guess a market price. Tick the money only if it is leaving today — an old machine stays on the register and is not posted again into this month.'));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Name', name: 'name', required: true, placeholder: 'Sachet filler, oven, UV lamp' }),
      ui.field({ label: 'Kind', name: 'kind', value: 'MACHINE', options: [{ value: 'MACHINE', label: 'Machine' }, { value: 'TOOL', label: 'Tool' }] }),
      ui.field({ label: 'Date gotten', name: 'acquired_at', type: 'date', required: true }),
      ui.field({ label: 'Price paid (₦)', name: 'purchase_price', type: 'number', step: '0.01', min: '0', required: true }),
      ui.field({ label: 'Where it was gotten', name: 'supplier_name', type: 'select', options: supOpts }),
      ui.field({ label: 'Serial number', name: 'serial_no', placeholder: 'Optional' }),
      ui.field({ label: 'The money is leaving today', name: 'paid_now', type: 'checkbox', value: 0, hint: 'Posts the price to equipment on these books. Leave it off for a machine gotten earlier.' }),
      ui.field({ label: 'Paid from', name: 'payment_method', value: 'BANK_TRANSFER', options: [
        { value: 'BANK_TRANSFER', label: 'Bank' },
        { value: 'CASH', label: 'Cash' },
        { value: 'POS_TERMINAL', label: 'POS' },
        { value: 'MOBILE_MONEY', label: 'Mobile money' },
      ] })));
    const m = ui.openModal({
      title: 'Add a machine or tool',
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.name || String(v.name).trim().length < 2) { ui.warn('Name the machine or the tool.'); return; }
            if (!v.acquired_at) { ui.warn('Enter the day it was gotten.'); return; }
            if (!(Number(v.purchase_price) >= 0)) { ui.warn('Enter the price that was paid.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post('/api/plant/assets', {
                name: v.name,
                kind: v.kind,
                acquired_at: v.acquired_at,
                purchase_price: Number(v.purchase_price),
                supplier_name: v.supplier_name || null,
                serial_no: v.serial_no || null,
                paid_now: Number(v.paid_now) ? true : false,
                payment_method: v.payment_method || 'BANK_TRANSFER',
                branch_id: SR.state.activeBranchId,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Recorded.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Record it'),
      ],
    });
  }

  function serviceAsset(asset, after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `This adds to the maintenance ${asset.name} has taken. The money is an expense on the same books, pointed at this machine. It does not change the price paid when it was gotten.`));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'What was done', name: 'description', required: true, span: true, placeholder: 'New heating element, gearbox service, jaw replacement' }),
      ui.field({ label: 'Amount (₦)', name: 'amount', type: 'number', step: '0.01', min: '0', required: true }),
      ui.field({ label: 'Date', name: 'expense_date', type: 'date', value: U.todayWat() }),
      ui.field({ label: 'Paid by', name: 'payment_method', value: 'BANK_TRANSFER', options: ['CASH', 'BANK_TRANSFER', 'POS_TERMINAL', 'MOBILE_MONEY'] })));
    const m = ui.openModal({
      title: `Maintenance · ${asset.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.description || String(v.description).trim().length < 4) { ui.warn('Say what was done.'); return; }
            if (!(Number(v.amount) > 0)) { ui.warn('Enter the amount.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/service`, {
                description: v.description,
                amount: Number(v.amount),
                expense_date: v.expense_date || U.todayWat(),
                payment_method: v.payment_method || 'BANK_TRANSFER',
                branch_id: SR.state.activeBranchId,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Maintenance recorded.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Record it'),
      ],
    });
  }

  function stopAsset(asset, after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `${asset.name} stays on the register. Confirming the stop records the day and why. It does not remove the price or the maintenance already taken. A fault report is not a stop — this is.`));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Date it stopped', name: 'stopped_at', type: 'date', required: true, value: U.todayWat() }),
      ui.field({ label: 'Why it stopped', name: 'reason', required: true, span: true, placeholder: 'Burnt element, seized gearbox, cracked jaw' }),
      ui.field({ label: 'I confirm this has stopped', name: 'confirm_stop', type: 'checkbox', value: 0, span: true, hint: 'The date and the reason stay. Putting it back in use later does not erase them.' })));
    const m = ui.openModal({
      title: `Stopped working · ${asset.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.stopped_at) { ui.warn('Enter the day it stopped.'); return; }
            if (!v.reason || String(v.reason).trim().length < 4) { ui.warn('Say why it stopped.'); return; }
            if (!Number(v.confirm_stop)) { ui.warn('Confirm the stop before it is recorded.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/stop`, {
                stopped_at: v.stopped_at,
                reason: v.reason,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Recorded.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Confirm it stopped'),
      ],
    });
  }

  function restartAsset(asset, after) {
    ui.confirmDialog({
      title: `Back in use · ${asset.name}`,
      message: `${asset.name} goes back to working. The day it stopped stays in the notes. This does not spend money.`,
      confirmLabel: 'Put it back in use',
    }).then((yes) => {
      if (!yes) return;
      SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/stop`, { status: 'WORKING' }, { query: SR.state.query({}) }).then((res) => {
        ui.ok(res.message || `${asset.name} is back in use.`);
        if (after) after();
      }).catch((err) => ui.apiError(err));
    });
  }

  async function correctAsset(asset, after) {
    const suppliers = await loadSuppliers();
    const supOpts = [{value: '', label: 'Select a supplier'}].concat(suppliers.map(s => ({value: s.name, label: s.name})));
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, 'Use this when the name, the day, the price, the supplier, or the serial was written down wrong. Changing the price here does not post the purchase a second time.'));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Name', name: 'name', required: true, value: asset.name }),
      ui.field({ label: 'Kind', name: 'kind', value: asset.kind || 'MACHINE', options: [{ value: 'MACHINE', label: 'Machine' }, { value: 'TOOL', label: 'Tool' }] }),
      ui.field({ label: 'Date gotten', name: 'acquired_at', type: 'date', required: true, value: asset.acquiredAt }),
      ui.field({ label: 'Price paid (₦)', name: 'purchase_price', type: 'number', step: '0.01', min: '0', required: true, value: asset.purchasePrice }),
      ui.field({ label: 'Where it was gotten', name: 'supplier_name', type: 'select', value: asset.supplierName || '', options: supOpts }),
      ui.field({ label: 'Serial number', name: 'serial_no', value: asset.serialNo || '' })));
    const m = ui.openModal({
      title: `Correct · ${asset.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.name || String(v.name).trim().length < 2) { ui.warn('Name the machine or the tool.'); return; }
            if (!v.acquired_at) { ui.warn('Enter the day it was gotten.'); return; }
            if (!(Number(v.purchase_price) >= 0)) { ui.warn('Enter the price that was paid.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/correct`, {
                name: v.name,
                kind: v.kind,
                acquired_at: v.acquired_at,
                purchase_price: Number(v.purchase_price),
                supplier_name: v.supplier_name || null,
                serial_no: v.serial_no || null,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Corrected.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Save the correction'),
      ],
    });
  }

  function reportAsset(asset, after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `This notes what is wrong with ${asset.name}. It does not stop the machine, and it does not spend money. A manager records the stop and any repair.`));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'What is wrong', name: 'reason', required: true, span: true, placeholder: 'Heating element smoking, jaw not sealing, pump noisy' })));
    const m = ui.openModal({
      title: `Report a fault · ${asset.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.reason || String(v.reason).trim().length < 4) { ui.warn('Say what is wrong.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/assets/${encodeURIComponent(asset.id)}/report`, {
                reason: v.reason,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Noted.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Send the note'),
      ],
    });
  }

  async function receiveInput(row, after) {
    const suppliers = await loadSuppliers();
    const supOpts = [{value: '', label: 'Select a supplier'}].concat(suppliers.map(s => ({value: s.name, label: s.name})));
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `Record this delivery of ${row.name}. Paid now takes the money from the bank, the same way any other goods receipt does. Still owed needs the supplier’s name and does not take cash today. The price has to be what was paid. A zero is not a delivery. Receiving again adds more stock. It does not fix a delivery already saved.`));
    const totalLine = ui.h('p', { style: { fontWeight: '600' } }, 'Enter the amount and the price. The line total shows here before you save.');
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'Date gotten', name: 'received_on', type: 'date', required: true, value: U.todayWat() }),
      ui.field({ label: `Amount (${row.unit || 'units'})`, name: 'quantity', type: 'number', step: '0.001', min: '0', required: true }),
      ui.field({ label: 'Price each (₦)', name: 'price', type: 'number', step: '0.01', min: '0', required: true }),
      ui.field({ label: 'Supplier', name: 'supplier_name', type: 'select', options: supOpts }),
      ui.field({ label: 'Paid now', name: 'paid_now', type: 'checkbox', value: 1, span: true, hint: 'On: the bank pays today. Off: the amount stays owed to the supplier.' }),
      ui.field({ label: 'Expiry', name: 'expiry_date', type: 'date', hint: 'Optional. Leave it empty if this input is not dated.' }),
      ui.field({ label: 'Note', name: 'notes', placeholder: 'Optional', span: true })));
    wrapEl.appendChild(totalLine);
    function showTotal() {
      const v = ui.readForm(wrapEl);
      const quantity = Number(v.quantity);
      const price = Number(v.price);
      if (!(quantity > 0) || !(price > 0)) {
        totalLine.textContent = 'Enter the amount and the price. The line total shows here before you save.';
        return;
      }
      const gross = Math.round(quantity * price * 100) / 100;
      totalLine.textContent = Number(v.paid_now)
        ? `Line total ${U.money(gross)}. Paid now, from the bank.`
        : `Line total ${U.money(gross)}. Still owed. Name the supplier before you save.`;
    }
    wrapEl.addEventListener('input', showTotal);
    wrapEl.addEventListener('change', showTotal);
    const m = ui.openModal({
      title: `Receive ${row.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!v.received_on) { ui.warn('Enter the day it was gotten.'); return; }
            if (!(Number(v.quantity) > 0)) { ui.warn('Enter the amount gotten.'); return; }
            if (!(Number(v.price) > 0)) { ui.warn('Enter the price paid for each.'); return; }
            if (!Number(v.paid_now) && !v.supplier_name) { ui.warn('Name the supplier if this delivery is not paid yet.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/inputs/${encodeURIComponent(row.id)}/receive`, {
                received_on: v.received_on,
                quantity: Number(v.quantity),
                price: Number(v.price),
                supplier_name: v.supplier_name || null,
                paid_now: Number(v.paid_now) ? 1 : 0,
                expiry_date: v.expiry_date || null,
                notes: v.notes || null,
                branch_id: SR.state.activeBranchId,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Received.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Record the delivery'),
      ],
    });
  }

  function useInput(row, after, branchName) {
    const here = row.branchOnHand != null ? row.branchOnHand : row.onHand;
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `${U.qty(here)} ${row.unit || ''} of ${row.name} can be used${branchName ? ` at ${branchName}` : ''}. The oldest stock goes first, across more than one delivery if it has to. This is not a recipe, and it does not sell the goods.`));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: `Amount used (${row.unit || 'units'})`, name: 'quantity', type: 'number', step: '0.001', min: '0', required: true }),
      ui.field({ label: 'What it was used for', name: 'reason', required: true, span: true, placeholder: 'Morning bake, sachet run, filter change' })));
    const m = ui.openModal({
      title: `Used in production · ${row.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (!(Number(v.quantity) > 0)) { ui.warn('Enter the amount used.'); return; }
            if (!v.reason || String(v.reason).trim().length < 4) { ui.warn('Say what it was used for.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/inputs/${encodeURIComponent(row.id)}/use`, {
                quantity: Number(v.quantity),
                reason: v.reason,
                branch_id: SR.state.activeBranchId,
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Recorded.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Take it for production'),
      ],
    });
  }

  function setReorder(row, after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, `When ${row.name} at this branch is at or under this line, it shows as low. Leave 0 if you do not want a warning. This does not order anything.`));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: `Low when at or under (${row.unit || 'units'})`, name: 'reorder_level', type: 'number', step: '0.001', min: '0', value: row.reorder || 0 })));
    const m = ui.openModal({
      title: `Low-stock line · ${row.name}`,
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readForm(wrapEl);
            if (v.reorder_level == null || Number(v.reorder_level) < 0) { ui.warn('Enter the line, or 0 to clear it.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post(`/api/plant/inputs/${encodeURIComponent(row.id)}/reorder`, {
                reorder_level: Number(v.reorder_level),
              }, { query: SR.state.query({}) });
              ui.ok(res.message || 'Saved.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Save the line'),
      ],
    });
  }


  function recordService(after) {
    const wrapEl = ui.h('div', {});
    wrapEl.appendChild(ui.h('p', { class: 'hint' }, 'A filling line, an oven, a generator, a sealing machine. This is the cost of the service, not the stock of spare parts.'));
    wrapEl.appendChild(ui.h('div', { class: 'form-grid' },
      ui.field({ label: 'What was serviced', name: 'description', required: true, span: true, placeholder: 'Sachet filling machine service' }),
      ui.field({ label: 'Amount (₦)', name: 'amount', type: 'number', step: '0.01', min: '0', required: true }),
      ui.field({ label: 'Paid by', name: 'payment_method', value: 'BANK_TRANSFER', options: ['CASH', 'BANK_TRANSFER', 'POS_TERMINAL', 'MOBILE_MONEY'] })));
    const m = ui.openModal({
      title: 'Machinery service',
      body: wrapEl,
      footer: [
        ui.h('button', { class: 'btn', onClick: () => m.close() }, 'Cancel'),
        ui.h('button', {
          class: 'btn btn-primary',
          onClick: async (ev) => {
            const v = ui.readFormStrings(wrapEl);
            if (!v.description || String(v.description).trim().length < 4) { ui.warn('Say which machine was serviced.'); return; }
            if (!(Number(v.amount) > 0)) { ui.warn('Enter the amount.'); return; }
            ev.currentTarget.disabled = true;
            try {
              const res = await SR.api.post('/api/expenses', {
                branch_id: SR.state.activeBranchId,
                business_id: SR.state.activeBusinessId,
                category: 'MACHINERY_SERVICE',
                description: v.description,
                amount: Number(v.amount),
                payment_method: v.payment_method || 'BANK_TRANSFER',
                expense_date: U.todayWat(),
              }, { query: SR.state.query({}) });
              ui.ok((res && res.message) || 'Service cost recorded.');
              m.close();
              if (after) after();
            } catch (err) { ui.apiError(err); ev.currentTarget.disabled = false; }
          },
        }, 'Record it'),
      ],
    });
  }

  function toggleSale(row, after) {
    const turningOn = !row.offersSale;
    ui.confirmDialog({
      title: turningOn ? `Also sell ${row.name}` : `Stop selling ${row.name}`,
      message: turningOn
        ? `${row.name} stays an input, and the till can sell it too. Stock already counted is not changed.`
        : `${row.name} stays on the plant stock and comes off the till. Stock already counted is not removed.`,
      confirmLabel: turningOn ? 'Allow the till to sell it' : 'Take it off the till',
    }).then((yes) => {
      if (!yes) return;
      SR.api.put(`/api/products/${encodeURIComponent(row.id)}`, { offers_sale: turningOn ? 1 : 0 }).then(() => {
        ui.ok(turningOn ? `${row.name} is still counted as an input, and the till can sell it.` : `${row.name} stays on the plant stock and is off the till.`);
        if (after) after();
      }).catch((err) => ui.apiError(err));
    });
  }

  // -------------------------------------------------------------------


  function recordProductionRun(plant, after) {
    const inputs = (plant.inputs || []).filter((row) => !row.retired);
    const catalogInputs = inputs.map(i => ({ id: i.id, label: i.name, hint: i.qty + ' ' + (i.uom || 'units') + ' on hand' }));
    
    // We need the products catalog for finished goods
    SR.api.get('/api/catalog', { query: SR.state.query({}) }).then((catalog) => {
      const activeProducts = (catalog.products || []).filter(p => !p.retired);
      const productOptions = activeProducts.map(p => ({ id: p.id, label: p.name, hint: U.money(p.price) }));
      
      const form = ui.h('form', { class: 'stack' });
      form.appendChild(ui.h('p', { class: 'hint' }, 'Convert raw materials directly into finished goods.'));
      
      const inputsList = ui.h('div', { class: 'stack' });
      const productsList = ui.h('div', { class: 'stack' });
      
      let inputRows = [];
      let productRows = [];
      
      function renderInputs() {
        inputsList.replaceChildren();
        if (inputRows.length === 0) {
           inputsList.appendChild(ui.h('p', { class: 'hint' }, 'No inputs added yet.'));
        }
        inputRows.forEach((row, i) => {
          const select = ui.field({ type: 'select', label: 'Material', required: true, options: catalogInputs, value: row.id, onChange: (val) => { row.id = val; } });
          const qty = ui.field({ type: 'number', label: 'Qty used', required: true, min: '0.001', step: 'any', value: row.qty, onChange: (val) => { row.qty = val; } });
          const remove = ui.h('button', { type: 'button', class: 'btn btn-sm', onClick: () => { inputRows.splice(i, 1); renderInputs(); } }, 'Remove');
          inputsList.appendChild(ui.h('div', { class: 'grid grid-3' }, select, qty, ui.h('div', { style: 'padding-top: 1.5rem;' }, remove)));
        });
      }
      
      function renderProducts() {
        productsList.replaceChildren();
        if (productRows.length === 0) {
           productsList.appendChild(ui.h('p', { class: 'hint' }, 'No products added yet.'));
        }
        productRows.forEach((row, i) => {
          const select = ui.field({ type: 'select', label: 'Product made', required: true, options: productOptions, value: row.id, onChange: (val) => { row.id = val; } });
          const qty = ui.field({ type: 'number', label: 'Qty produced', required: true, min: '1', step: '1', value: row.qty, onChange: (val) => { row.qty = val; } });
          const remove = ui.h('button', { type: 'button', class: 'btn btn-sm', onClick: () => { productRows.splice(i, 1); renderProducts(); } }, 'Remove');
          productsList.appendChild(ui.h('div', { class: 'grid grid-3' }, select, qty, ui.h('div', { style: 'padding-top: 1.5rem;' }, remove)));
        });
      }
      
      form.appendChild(ui.h('h3', {}, 'Raw Materials Used'));
      form.appendChild(inputsList);
      form.appendChild(ui.h('button', { type: 'button', class: 'btn btn-sm', onClick: () => { inputRows.push({ id: '', qty: '' }); renderInputs(); } }, '+ Add material used'));
      
      form.appendChild(ui.h('h3', { style: 'margin-top: 1rem;' }, 'Finished Goods Produced'));
      form.appendChild(productsList);
      form.appendChild(ui.h('button', { type: 'button', class: 'btn btn-sm', onClick: () => { productRows.push({ id: '', qty: '' }); renderProducts(); } }, '+ Add product made'));
      
      renderInputs();
      renderProducts();
      
      ui.modal('Record a production run', form, () => {
        const payload = {
          inputs: inputRows.filter(r => r.id && r.qty).map(r => ({ id: r.id, qty: Number(r.qty) })),
          products: productRows.filter(r => r.id && r.qty).map(r => ({ id: r.id, qty: Number(r.qty) }))
        };
        if (payload.inputs.length === 0 || payload.products.length === 0) {
          ui.toast('Add at least one material and one product.');
          return false;
        }
        ui.lock();
        SR.api.post('/api/plant/production-run', { body: payload })
          .then(() => {
            ui.unlock();
            ui.unmodal();
            ui.toast('Production run recorded');
            after();
          })
          .catch((err) => {
            ui.unlock();
            ui.toast(err.message || 'Could not record production run');
          });
        return false;
      });
    }).catch(err => {
      ui.toast('Could not read catalog for products.');
    });
  }


  SR.views = SR.views || {};
  SR.views.plant = { render };
}(window));
