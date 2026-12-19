const fs = require('fs');
let content = fs.readFileSync('server/routes/stock.js', 'utf8');

const cancelReplacement = `
        tx.queue('UPDATE stock_batches SET quantity = quantity + ?, updated_at = datetime("now") WHERE id = ? AND is_deleted = 0', [comingBack, String(item.from_batch_id)]);
        tx.queue("UPDATE stock_batches SET status = CASE WHEN status = 'DEPLETED' THEN 'ACTIVE' ELSE status END, updated_at = datetime('now') WHERE id = ? AND is_deleted = 0", [String(item.from_batch_id)]);
        
        const transSerials = await db.all("SELECT * FROM stock_transfer_serials WHERE transfer_item_id = ? AND status = 'IN_TRANSIT' AND is_deleted = 0", [String(item.id)]);
        for (const ts of transSerials) {
           tx.queue("UPDATE stock_transfer_serials SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ?", [ts.id]);
           tx.queue("UPDATE serial_numbers SET status = 'IN_STOCK', updated_at = datetime('now') WHERE id = ?", [ts.serial_id]);
           tx.queue(\`INSERT INTO serial_events (id, serial_id, serial_no, event_type, from_status, to_status, branch_id, reference_type, reference_id, actor_id, created_at)
             VALUES (?,?,?, 'CANCELLED', 'IN_TRANSIT', 'IN_STOCK', ?, 'STOCK_TRANSFER', ?, ?, datetime('now'))\`, [
             newId(), ts.serial_id, ts.serial_no, transfer.from_branch_id, transfer.id, String(user.id)
           ]);
        }
`;

content = content.replace(
  "        tx.queue('UPDATE stock_batches SET quantity = quantity + ?, updated_at = datetime(\"now\") WHERE id = ? AND is_deleted = 0', [comingBack, String(item.from_batch_id)]);\n        tx.queue(\"UPDATE stock_batches SET status = CASE WHEN status = 'DEPLETED' THEN 'ACTIVE' ELSE status END, updated_at = datetime('now') WHERE id = ? AND is_deleted = 0\", [String(item.from_batch_id)]);",
  cancelReplacement
);

fs.writeFileSync('server/routes/stock.js', content, 'utf8');
