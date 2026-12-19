const fs = require('fs');
let content = fs.readFileSync('server/routes/sales.js', 'utf8');

const eventsQuery = `
    const events = await db.all(\`SELECT e.*, b.name AS branch_name, u.full_name AS actor_name
        FROM serial_events e
        LEFT JOIN branches b ON b.id = e.branch_id
        LEFT JOIN users u ON u.id = e.actor_id
        WHERE e.serial_no = ? AND e.is_deleted = 0 ORDER BY e.created_at DESC, e.id DESC\`, [serialNo]);
    
    ctx.json({
      ok: true, serial: latest, history: rows, events: events,
`;

content = content.replace(
  "    ctx.json({\n      ok: true, serial: latest, history: rows,",
  eventsQuery
);

fs.writeFileSync('server/routes/sales.js', content, 'utf8');
