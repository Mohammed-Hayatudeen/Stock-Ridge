const fs = require('fs');
let content = fs.readFileSync('server/routes/stock.js', 'utf8');

const replacement2 = `        const unitCost = Number(r.batch.cost_price_per_unit);
        const unitTransferPrice = intercompany ? round2(unitCost * (1 + markup / 100)) : unitCost;
        transferValue = round2(transferValue + r.quantityBase * unitTransferPrice);
        const itemId = newId();
        tx.queue(\`INSERT INTO stock_transfer_items (
            id, transfer_id, product_id, variant_id, from_batch_id, unit_code, quantity_sent, quantity_sent_base,
            quantity_received, unit_cost, unit_transfer_price, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,0,?,?, datetime('now'), datetime('now'))\`, [
          itemId, id, r.productId, r.variantId, String(r.batch.id), r.unitCode,
          r.quantitySent, r.quantityBase, unitCost, unitTransferPrice,
        ]);

        for (const s of (r.parsedSerials || [])) {
          const transSerialId = newId();
          tx.queue(\`INSERT INTO stock_transfer_serials (id, transfer_id, transfer_item_id, serial_id, serial_no, status, created_at, updated_at) VALUES (?,?,?,?,?,'IN_TRANSIT',datetime('now'),datetime('now'))\`, [
            transSerialId, id, itemId, s.snRow.id, s.snRow.serial_no
          ]);
          tx.queue("UPDATE serial_numbers SET status = 'IN_TRANSIT', updated_at = datetime('now') WHERE id = ?", [s.snRow.id]);
          tx.queue(\`INSERT INTO serial_events (id, serial_id, serial_no, event_type, from_status, to_status, branch_id, reference_type, reference_id, actor_id, created_at)
            VALUES (?,?,?, 'DISPATCHED', 'IN_STOCK', 'IN_TRANSIT', ?, 'STOCK_TRANSFER', ?, ?, datetime('now'))\`, [
            newId(), s.snRow.id, s.snRow.serial_no, String(from.id), id, String(user.id)
          ]);
        }`;

content = content.replace(
  "        const unitCost = Number(r.batch.cost_price_per_unit);\n        const unitTransferPrice = intercompany ? round2(unitCost * (1 + markup / 100)) : unitCost;\n        transferValue = round2(transferValue + r.quantityBase * unitTransferPrice);\n        tx.queue(`INSERT INTO stock_transfer_items (\n            id, transfer_id, product_id, variant_id, from_batch_id, unit_code, quantity_sent, quantity_sent_base,\n            quantity_received, unit_cost, unit_transfer_price, created_at, updated_at)\n          VALUES (?,?,?,?,?,?,?,?,0,?,?, datetime('now'), datetime('now'))`, [\n          newId(), id, r.productId, r.variantId, String(r.batch.id), r.unitCode,\n          r.quantitySent, r.quantityBase, unitCost, unitTransferPrice,\n        ]);",
  replacement2
);

fs.writeFileSync('server/routes/stock.js', content, 'utf8');
