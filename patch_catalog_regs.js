const fs = require('fs');
let content = fs.readFileSync('server/routes/catalog.js', 'utf8');

const regRoutes = `
  // -------------------------------------------------------------------
  // PRODUCT REGISTRATIONS
  // -------------------------------------------------------------------

  app.post(\`\${base}/products/:id/registrations\`, idempotent(async (ctx) => {
    const db = ctx.env.DB || ctx.env.db;
    const user = ctx.get('user');
    if (!atLeast(user.role, 'MANAGER')) throw new HttpError('Managers configure products.', { status: 403, code: 'ROLE_REQUIRED' });
    const business = await loadBusiness(db, ctx);
    const productId = String(ctx.req.param('id'));
    const product = await db.first('SELECT id FROM products WHERE id = ? AND business_id = ? AND is_deleted = 0', [productId, String(business.id)]);
    if (!product) throw new HttpError('Product not found.', { status: 404 });
    const body = await ctx.req.json();
    
    const id = newId();
    const authority = strField(body.authority, { field: 'Authority', minLength: 1, maxLength: 40, required: true });
    const regType = strField(body.reg_type, { field: 'Registration type', minLength: 1, maxLength: 80, required: true });
    const regNo = strField(body.reg_no, { field: 'Registration number', minLength: 1, maxLength: 100, required: true });
    
    await db.run(\`INSERT INTO product_registrations (id, product_id, authority, reg_type, reg_no, issued_date, expiry_date, notes, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,datetime('now'),datetime('now'))\`, [id, productId, authority, regType, regNo, body.issued_date || null, body.expiry_date || null, strField(body.notes, {maxLength:300})]);
    ctx.json({ ok: true, id, message: 'Registration added.' }, 201);
  }));

  app.put(\`\${base}/products/:id/registrations/:regId\`, async (ctx) => {
    const db = ctx.env.DB || ctx.env.db;
    const user = ctx.get('user');
    if (!atLeast(user.role, 'MANAGER')) throw new HttpError('Managers configure products.', { status: 403, code: 'ROLE_REQUIRED' });
    const business = await loadBusiness(db, ctx);
    const productId = String(ctx.req.param('id'));
    const regId = String(ctx.req.param('regId'));
    const product = await db.first('SELECT id FROM products WHERE id = ? AND business_id = ? AND is_deleted = 0', [productId, String(business.id)]);
    if (!product) throw new HttpError('Product not found.', { status: 404 });
    const body = await ctx.req.json();
    
    const authority = strField(body.authority, { field: 'Authority', minLength: 1, maxLength: 40, required: true });
    const regType = strField(body.reg_type, { field: 'Registration type', minLength: 1, maxLength: 80, required: true });
    const regNo = strField(body.reg_no, { field: 'Registration number', minLength: 1, maxLength: 100, required: true });

    await db.run(\`UPDATE product_registrations SET authority = ?, reg_type = ?, reg_no = ?, issued_date = ?, expiry_date = ?, notes = ?, updated_at = datetime('now') WHERE id = ? AND product_id = ?\`, [authority, regType, regNo, body.issued_date || null, body.expiry_date || null, strField(body.notes, {maxLength:300}), regId, productId]);
    ctx.json({ ok: true, message: 'Registration updated.' });
  });

  app.delete(\`\${base}/products/:id/registrations/:regId\`, async (ctx) => {
    const db = ctx.env.DB || ctx.env.db;
    const user = ctx.get('user');
    if (!atLeast(user.role, 'MANAGER')) throw new HttpError('Managers configure products.', { status: 403, code: 'ROLE_REQUIRED' });
    const business = await loadBusiness(db, ctx);
    const productId = String(ctx.req.param('id'));
    const regId = String(ctx.req.param('regId'));
    const product = await db.first('SELECT id FROM products WHERE id = ? AND business_id = ? AND is_deleted = 0', [productId, String(business.id)]);
    if (!product) throw new HttpError('Product not found.', { status: 404 });
    
    await db.run("UPDATE product_registrations SET is_deleted = 1, updated_at = datetime('now') WHERE id = ? AND product_id = ?", [regId, productId]);
    ctx.json({ ok: true, message: 'Registration deleted.' });
  });
`;

content = content.replace(
  "  app.put(`${base}/products/:id`, async (ctx) => {",
  regRoutes + "\n  app.put(`${base}/products/:id`, async (ctx) => {"
);

fs.writeFileSync('server/routes/catalog.js', content, 'utf8');
