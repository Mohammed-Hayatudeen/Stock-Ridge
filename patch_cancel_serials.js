const fs = require('fs');
let content = fs.readFileSync('server/routes/stock.js', 'utf8');

const replacement = `
        tx.queue(\`UPDATE stock_transfer_items SET from_batch_id = ?, discrepancy_note = ?, updated_at = datetime('now') WHERE id = ?\`,
          [backBatchId, \`Cancelled: \${comingBack} of \${item.quantity_sent_base} returned to \${from.name}\${reason ? \` — \${reason}\` : ''}\`, String(item.id)]);
        
        const transSerials = await tx.all("SELECT * FROM stock_transfer_serials WHERE transfer_item_id = ? AND status = 'IN_TRANSIT' AND is_deleted = 0", [String(item.id)]);
        for (const ts of transSerials) {
           tx.queue("UPDATE stock_transfer_serials SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ?", [ts.id]);
           tx.queue("UPDATE serial_numbers SET status = 'IN_STOCK', batch_id = ?, branch_id = ?, updated_at = datetime('now') WHERE id = ?", [backBatchId, String(from.id), ts.serial_id]);
           tx.queue(\`INSERT INTO serial_events (id, serial_id, serial_no, event_type, from_status, to_status, branch_id, reference_type, reference_id, actor_id, created_at)
             VALUES (?,?,?, 'CANCELLED', 'IN_TRANSIT', 'IN_STOCK', ?, 'STOCK_TRANSFER', ?, ?, datetime('now'))\`, [
             newId(), ts.serial_id, ts.serial_no, String(from.id), transfer.id, String(user.id)
           ]);
        }
`;

content = content.replace(
  "        tx.queue(`UPDATE stock_transfer_items SET from_batch_id = ?, discrepancy_note = ?, updated_at = datetime('now') WHERE id = ?`,\n          [backBatchId, `Cancelled: ${comingBack} of ${item.quantity_sent_base} returned to ${from.name}${reason ? ` — ${reason}` : ''}`, String(item.id)]);",
  replacement
);

fs.writeFileSync('server/routes/stock.js', content, 'utf8');
