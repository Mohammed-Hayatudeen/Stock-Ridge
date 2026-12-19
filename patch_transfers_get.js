const fs = require('fs');
let content = fs.readFileSync('server/routes/stock.js', 'utf8');

const replacement = `
    const items = await db.all(\`SELECT i.*, p.name AS product_name, p.sku, p.base_unit_name, v.name AS variant_name,
          fb.batch_no AS from_batch_no, fb.expiry_date AS from_batch_expiry,
          tb.batch_no AS to_batch_no
        FROM stock_transfer_items i
        LEFT JOIN products p ON p.id = i.product_id
        LEFT JOIN product_variants v ON v.id = i.variant_id
        LEFT JOIN stock_batches fb ON fb.id = i.from_batch_id
        LEFT JOIN stock_batches tb ON tb.id = i.to_batch_id
        WHERE i.transfer_id = ? AND i.is_deleted = 0 ORDER BY i.id\`, [id]);

    const serials = await db.all(\`SELECT s.* FROM stock_transfer_serials s WHERE s.transfer_id = ? AND s.is_deleted = 0\`, [id]);
    const serialsByItem = new Map();
    for (const s of serials) {
      if (!serialsByItem.has(String(s.transfer_item_id))) serialsByItem.set(String(s.transfer_item_id), []);
      serialsByItem.get(String(s.transfer_item_id)).push(s);
    }
    for (const i of items) {
      i.serials = serialsByItem.get(String(i.id)) || [];
    }

    ctx.json({ ok: true, transfer, items });
`;

// Replace the end of the route
content = content.replace(
  "    const items = await db.all(`SELECT i.*, p.name AS product_name, p.sku, p.base_unit_name, v.name AS variant_name,\n          fb.batch_no AS from_batch_no, fb.expiry_date AS from_batch_expiry,\n          tb.batch_no AS to_batch_no\n        FROM stock_transfer_items i\n        LEFT JOIN products p ON p.id = i.product_id\n        LEFT JOIN product_variants v ON v.id = i.variant_id\n        LEFT JOIN stock_batches fb ON fb.id = i.from_batch_id\n        LEFT JOIN stock_batches tb ON tb.id = i.to_batch_id\n        WHERE i.transfer_id = ? AND i.is_deleted = 0 ORDER BY i.id`, [id]);\n\n    ctx.json({ ok: true, transfer, items });",
  replacement
);

fs.writeFileSync('server/routes/stock.js', content, 'utf8');
