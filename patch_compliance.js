const fs = require('fs');
let content = fs.readFileSync('server/routes/compliance.js', 'utf8');

const whtRoutes = `
  app.get(\`\${base}/compliance/wht-rates\`, async (ctx) => {
    const db = ctx.env.DB || ctx.env.db;
    const rows = await db.all(\`SELECT * FROM wht_rates WHERE is_deleted = 0 ORDER BY code\`);
    ctx.json({ ok: true, data: rows });
  });

  app.put(\`\${base}/compliance/wht-rates\`, async (ctx) => {
    const db = ctx.env.DB || ctx.env.db;
    const user = ctx.get('user');
    if (!atLeast(user.role, 'OWNER')) throw new HttpError('Owners manage tax compliance tables.', { status: 403, code: 'ROLE_REQUIRED' });
    const body = await ctx.req.json();
    
    // Simplistic array update for UI
    if (Array.isArray(body.rates)) {
      await db.transaction(async (tx) => {
        // Soft delete all
        tx.queue("UPDATE wht_rates SET is_active = 0, is_deleted = 1, updated_at = datetime('now')");
        for (const r of body.rates) {
          tx.queue(\`INSERT INTO wht_rates (id, code, name, rate_percent, direction, is_active, is_system, created_at, updated_at, is_deleted)
            VALUES (?, ?, ?, ?, ?, 1, 0, datetime('now'), datetime('now'), 0)
            ON CONFLICT(code) DO UPDATE SET name=excluded.name, rate_percent=excluded.rate_percent, direction=excluded.direction, is_active=1, is_deleted=0, updated_at=datetime('now')\`,
            [newId(), String(r.code).toUpperCase().trim(), strField(r.name, {maxLength:80}) || r.code, Number(r.rate_percent) || 0, r.direction || 'BOTH']);
        }
      });
      ctx.json({ ok: true, message: 'Withholding rates updated.' });
    } else {
      ctx.json({ ok: false, message: 'Invalid payload.' }, 400);
    }
  });
`;

content = content.replace(
  "  app.get(`${base}/compliance/records`, async (ctx) => {",
  whtRoutes + "\n  app.get(`${base}/compliance/records`, async (ctx) => {"
);
fs.writeFileSync('server/routes/compliance.js', content, 'utf8');
