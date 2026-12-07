import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, nowIso, rid } from '../db.js';
import {
  ROLE_LEVELS,
  publicAdmin,
  requireAdmin,
  requireOwner,
  signAdminToken,
} from '../auth.js';
import {
  PRODUCT_SELECT,
  mapAdmin,
  mapBanner,
  mapBrand,
  mapCategory,
  mapCoupon,
  mapCustomer,
  mapDepartment,
  mapOrder,
  mapProduct,
  mapProductDetail,
  mapQuestion,
  mapReview,
  mapSlide,
  productStockSummary,
} from '../mappers.js';
import {
  arr,
  badRequest,
  bool,
  conflict,
  email as parseEmail,
  forbidden,
  idList,
  notFound,
  num,
  oneOf,
  pagination,
  parseJsonColumn,
  phone as parsePhone,
  slugify,
  str,
  unauthorized,
} from '../validate.js';

export const adminRouter = Router();

const isProd = process.env.NODE_ENV === 'production';

function audit(req, action, entity, entityId, meta = {}) {
  db.prepare(
    `INSERT INTO audit_log (admin_id, admin_name, action, entity, entity_id, meta, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    req.admin ? req.admin.id : null,
    req.admin ? req.admin.name : '',
    action,
    entity,
    String(entityId ?? ''),
    JSON.stringify(meta),
    String(req.ip || ''),
    nowIso()
  );
}

function setAdminCookie(res, token) {
  res.cookie('kf_admin', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 12,
  });
}

/* ------------------------------- auth ---------------------------------- */

adminRouter.post('/auth/login', (req, res, next) => {
  try {
    const email = parseEmail(req.body.email);
    const password = str(req.body.password, 'password', { min: 6, max: 200 });
    const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
    if (!admin || !admin.is_active || !bcrypt.compareSync(password, admin.password_hash)) {
      throw unauthorized('ایمیل یا گذرواژه نادرست است.');
    }
    db.prepare('UPDATE admins SET last_login_at = ? WHERE id = ?').run(nowIso(), admin.id);
    const token = signAdminToken(admin);
    setAdminCookie(res, token);
    audit({ admin }, 'login', 'admin', admin.id);
    res.json({ data: { token, admin: publicAdmin(admin) } });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/auth/me', requireAdmin('viewer'), (req, res) => {
  res.json({ data: publicAdmin(req.admin) });
});

adminRouter.post('/auth/logout', (_req, res) => {
  res.clearCookie('kf_admin');
  res.json({ data: { loggedOut: true } });
});

adminRouter.post('/auth/change-password', requireAdmin('viewer'), (req, res, next) => {
  try {
    const current = str(req.body.currentPassword, 'currentPassword', { max: 200 });
    const next_ = str(req.body.newPassword, 'newPassword', { min: 8, max: 200 });
    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
    if (!bcrypt.compareSync(current, admin.password_hash)) throw badRequest('گذرواژه فعلی نادرست است.');
    db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next_, 10), admin.id);
    audit(req, 'change_password', 'admin', admin.id);
    res.json({ data: { changed: true } });
  } catch (err) {
    next(err);
  }
});

/* ----------------------------- dashboard ------------------------------- */

adminRouter.get('/dashboard', requireAdmin('viewer'), (req, res, next) => {
  try {
    const days = Math.min(365, Math.max(7, Number(req.query.days) || 30));
    const since = new Date(Date.now() - days * 86400000).toISOString();

    const totals = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS revenue,
           COUNT(*) AS orders_count,
           COALESCE(SUM(CASE WHEN status = 'pending_payment' THEN 1 ELSE 0 END), 0) AS awaiting_payment,
           COALESCE(SUM(CASE WHEN status IN ('processing','shipped') THEN 1 ELSE 0 END), 0) AS open_orders,
           COALESCE(SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END), 0) AS canceled
         FROM orders`
      )
      .get();
    const period = db
      .prepare(
        `SELECT COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS revenue,
                COUNT(*) AS orders_count
         FROM orders WHERE created_at >= ?`
      )
      .get(since);
    const prevPeriod = db
      .prepare(
        `SELECT COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS revenue,
                COUNT(*) AS orders_count
         FROM orders WHERE created_at >= ? AND created_at < ?`
      )
      .get(new Date(Date.now() - days * 2 * 86400000).toISOString(), since);

    const revenueSeries = db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS day,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS revenue,
                COUNT(*) AS orders
         FROM orders WHERE created_at >= ? GROUP BY day ORDER BY day`
      )
      .all(since);

    const statusBreakdown = db
      .prepare('SELECT status, COUNT(*) AS count, COALESCE(SUM(grand_total), 0) AS amount FROM orders GROUP BY status')
      .all();

    const topProducts = db
      .prepare(
        `SELECT p.id, p.title, p.image, p.price, p.sold_count,
                COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN oi.line_total ELSE 0 END), 0) AS revenue
         FROM products p LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id
         GROUP BY p.id ORDER BY revenue DESC, p.sold_count DESC LIMIT 6`
      )
      .all();

    const lowStock = db
      .prepare(
        `SELECT p.id, p.title, p.image, p.sku, COALESCE(SUM(v.stock), 0) AS stock
         FROM products p LEFT JOIN product_variants v ON v.product_id = p.id
         WHERE p.is_active = 1 GROUP BY p.id HAVING stock <= 5 ORDER BY stock ASC LIMIT 8`
      )
      .all();

    const recentOrders = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8')
      .all()
      .map((row) => mapOrder(row, { withItems: true, withCustomer: false }));

    const counts = {
      products: Number(db.prepare('SELECT COUNT(*) AS c FROM products').get().c),
      activeProducts: Number(db.prepare('SELECT COUNT(*) AS c FROM products WHERE is_active = 1').get().c),
      customers: Number(db.prepare('SELECT COUNT(*) AS c FROM customers').get().c),
      newCustomers: Number(db.prepare('SELECT COUNT(*) AS c FROM customers WHERE created_at >= ?').get(since).c),
      pendingReviews: Number(db.prepare("SELECT COUNT(*) AS c FROM reviews WHERE status = 'pending'").get().c),
      pendingQuestions: Number(db.prepare("SELECT COUNT(*) AS c FROM questions WHERE status = 'pending'").get().c),
      newMessages: Number(db.prepare("SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'new'").get().c),
      activeCoupons: Number(db.prepare('SELECT COUNT(*) AS c FROM coupons WHERE is_active = 1').get().c),
      subscribers: Number(db.prepare('SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE is_active = 1').get().c),
    };

    const growth = (current, previous) => {
      if (!previous) return current ? 100 : 0;
      return Math.round(((current - previous) / previous) * 1000) / 10;
    };

    res.json({
      data: {
        range: { days, since },
        totals: {
          revenue: Number(totals.revenue),
          orders: Number(totals.orders_count),
          awaitingPayment: Number(totals.awaiting_payment),
          openOrders: Number(totals.open_orders),
          canceled: Number(totals.canceled),
          avgOrderValue: totals.orders_count ? Math.round(Number(totals.revenue) / Number(totals.orders_count)) : 0,
        },
        period: {
          revenue: Number(period.revenue),
          orders: Number(period.orders_count),
          revenueGrowth: growth(Number(period.revenue), Number(prevPeriod.revenue)),
          ordersGrowth: growth(Number(period.orders_count), Number(prevPeriod.orders_count)),
        },
        revenueSeries,
        statusBreakdown,
        topProducts,
        lowStock,
        recentOrders,
        counts,
      },
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------ products ------------------------------- */

/**
 * Maps the API (camelCase) product payload to DB columns.
 * Each field declares its body key explicitly so partial (PATCH) updates only
 * touch the keys actually sent — and `false`/`0` are never treated as "missing".
 */
function productPayload(body, { partial = false } = {}) {
  const fields = {
    title: ['title', () => str(body.title, 'title', { min: 2, max: 300 })],
    sku: [
      'sku',
      () => str(body.sku, 'sku', { max: 80, required: false }) || `DS-${Date.now().toString(36).toUpperCase()}`,
    ],
    brand_id: ['brandId', () => (body.brandId ? str(body.brandId, 'brandId', { max: 80 }) : null)],
    department_id: ['departmentId', () => oneOf(body.departmentId ?? body.department, 'departmentId', ['women', 'men', 'kids', 'beauty'])],
    category_id: ['categoryId', () => (body.categoryId ? str(body.categoryId, 'categoryId', { max: 80 }) : null)],
    price: ['price', () => num(body.price, 'price', { min: 0, max: 10_000_000_000, integer: true })],
    original_price: [
      'originalPrice',
      () => num(body.originalPrice, 'originalPrice', { min: 0, max: 10_000_000_000, integer: true, required: false }) ?? null,
    ],
    discount_percent: [
      'discountPercent',
      () => {
        let discount = num(body.discountPercent, 'discountPercent', { min: 0, max: 90, integer: true, required: false }) ?? 0;
        if (!discount && body.originalPrice && body.price && Number(body.originalPrice) > Number(body.price)) {
          discount = Math.round(((Number(body.originalPrice) - Number(body.price)) / Number(body.originalPrice)) * 100);
        }
        return discount;
      },
    ],
    image: ['image', () => str(body.image, 'image', { required: false, max: 500 })],
    image_position: [
      'imagePosition',
      () => str(body.imagePosition, 'imagePosition', { max: 60, required: false }) || 'object-center',
    ],
    colors: [
      'colors',
      () =>
        JSON.stringify(
          arr(body.colors, 'colors', { max: 20 }).map((color) => ({
            name: str(color.name, 'colors.name', { max: 60 }),
            hex: str(color.hex || '#111111', 'colors.hex', { max: 20 }),
          }))
        ),
    ],
    sizes: ['sizes', () => JSON.stringify(arr(body.sizes, 'sizes', { max: 30, of: 'string' }))],
    size_chart_type: [
      'sizeChartType',
      () => oneOf(body.sizeChartType, 'sizeChartType', ['shoes', 'apparel', 'onesize'], { required: false }) || 'apparel',
    ],
    is_shegeft_aviz: ['isShegeftAviz', () => (bool(body.isShegeftAviz) ? 1 : 0)],
    is_new: ['isNew', () => (bool(body.isNew) ? 1 : 0)],
    is_designer: ['isDesigner', () => (bool(body.isDesigner) ? 1 : 0)],
    is_active: ['isActive', () => (body.isActive === undefined ? 1 : bool(body.isActive) ? 1 : 0)],
    seller: ['seller', () => str(body.seller, 'seller', { max: 120, required: false }) || 'دیجی‌استایل'],
    description: ['description', () => str(body.description, 'description', { max: 8000, required: false })],
    material: ['material', () => str(body.material, 'material', { max: 1000, required: false })],
    specs: [
      'specs',
      () =>
        JSON.stringify(
          arr(body.specs, 'specs', { max: 40 }).map((spec) => ({
            label: str(spec.label, 'specs.label', { max: 120 }),
            value: str(spec.value, 'specs.value', { max: 500 }),
          }))
        ),
    ],
    care_instructions: [
      'careInstructions',
      () => JSON.stringify(arr(body.careInstructions, 'careInstructions', { max: 20, of: 'string' })),
    ],
    meta_title: ['metaTitle', () => str(body.metaTitle, 'metaTitle', { max: 200, required: false })],
    meta_description: ['metaDescription', () => str(body.metaDescription, 'metaDescription', { max: 400, required: false })],
  };

  const out = {};
  Object.entries(fields).forEach(([column, [bodyKey, validator]]) => {
    if (partial && body[bodyKey] === undefined) return;
    out[column] = validator();
  });
  return out;
}

function replaceRelations(productId, body) {
  if (Array.isArray(body.gallery)) {
    db.prepare('DELETE FROM product_images WHERE product_id = ?').run(productId);
    const insert = db.prepare('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)');
    arr(body.gallery, 'gallery', { max: 12, of: 'string' }).forEach((url, idx) => insert.run(productId, url, idx));
  }
  if (Array.isArray(body.variants)) {
    // Preserve existing stock when the same size/color already exists
    const existing = db.prepare('SELECT * FROM product_variants WHERE product_id = ?').all(productId);
    db.prepare('DELETE FROM product_variants WHERE product_id = ?').run(productId);
    const insert = db.prepare(
      'INSERT INTO product_variants (product_id, size, color, stock, sku) VALUES (?, ?, ?, ?, ?)'
    );
    arr(body.variants, 'variants', { max: 200 }).forEach((v) => {
      const size = str(v.size, 'variants.size', { max: 40, required: false });
      const color = str(v.color, 'variants.color', { max: 60, required: false });
      const stock = num(v.stock, 'variants.stock', { min: 0, max: 100000, integer: true, required: false }) ?? 0;
      const match = existing.find((e) => e.size === size && e.color === color);
      insert.run(productId, size, color, stock, match ? match.sku : '');
    });
  }
}

adminRouter.get('/products', requireAdmin('viewer'), (req, res) => {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20 });
  const conditions = ['1 = 1'];
  const params = [];
  if (req.query.search) {
    conditions.push('(p.title LIKE ? OR p.sku LIKE ?)');
    params.push(`%${req.query.search}%`, `%${req.query.search}%`);
  }
  if (req.query.department && req.query.department !== 'all') {
    conditions.push('p.department_id = ?');
    params.push(req.query.department);
  }
  if (req.query.brandId) {
    conditions.push('p.brand_id = ?');
    params.push(req.query.brandId);
  }
  if (req.query.categoryId) {
    conditions.push('p.category_id = ?');
    params.push(req.query.categoryId);
  }
  if (req.query.status === 'active') conditions.push('p.is_active = 1');
  if (req.query.status === 'inactive') conditions.push('p.is_active = 0');
  if (req.query.stock === 'low') {
    conditions.push('(SELECT COALESCE(SUM(stock),0) FROM product_variants v WHERE v.product_id = p.id) <= 5');
  }
  if (req.query.stock === 'out') {
    conditions.push('(SELECT COALESCE(SUM(stock),0) FROM product_variants v WHERE v.product_id = p.id) = 0');
  }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const total = db
    .prepare(`SELECT COUNT(*) AS c FROM products p ${where}`)
    .get(...params);
  const rows = db
    .prepare(
      `${PRODUCT_SELECT} ${where} ORDER BY p.updated_at DESC, p.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const data = rows.map((row) => {
    const product = mapProduct(row);
    return {
      ...product,
      stockSummary: productStockSummary(row.id),
      galleryImages: gallery(row.id),
    };
  });
  res.json({ data, meta: { page, limit, total: Number(total.c), totalPages: Math.ceil(Number(total.c) / limit) } });
});

// helper referenced above
function gallery(productId) {
  return db.prepare('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order').all(productId).map((i) => i.url);
}

adminRouter.get('/products/:id', requireAdmin('viewer'), (req, res, next) => {
  try {
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(req.params.id);
    if (!row) throw notFound('محصول یافت نشد.');
    const detail = mapProductDetail(row);
    res.json({
      data: {
        ...detail,
        galleryImages: gallery(row.id),
        variants: db.prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY id').all(row.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products', requireAdmin('operator'), (req, res, next) => {
  try {
    const payload = productPayload(req.body);
    if (!payload.title) throw badRequest('عنوان محصول الزامی است.');
    if (!payload.image) throw badRequest('تصویر اصلی محصول الزامی است.');
    const existingSku = db.prepare('SELECT id FROM products WHERE sku = ?').get(payload.sku);
    if (existingSku) throw conflict('این SKU قبلاً ثبت شده است.');
    const id = rid('prd');
    const now = nowIso();
    db.prepare(
      `INSERT INTO products (id, sku, title, slug, brand_id, department_id, category_id, price, original_price, discount_percent,
        image, image_position, colors, sizes, size_chart_type, is_shegeft_aviz, is_new, is_designer, is_active, seller,
        rating, review_count, fit_match_percent, description, material, specs, care_instructions, meta_title, meta_description,
        sold_count, view_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
    ).run(
      id,
      payload.sku,
      payload.title,
      slugify(payload.title, 'product'),
      payload.brand_id ?? null,
      payload.department_id ?? null,
      payload.category_id ?? null,
      payload.price ?? 0,
      payload.original_price ?? null,
      payload.discount_percent ?? 0,
      payload.image,
      payload.image_position,
      payload.colors,
      payload.sizes,
      payload.size_chart_type,
      payload.is_shegeft_aviz,
      payload.is_new,
      payload.is_designer,
      payload.is_active,
      payload.seller,
      payload.description,
      payload.material,
      payload.specs,
      payload.care_instructions,
      payload.meta_title,
      payload.meta_description,
      now,
      now
    );
    replaceRelations(id, { ...req.body, gallery: req.body.gallery || [payload.image] });
    audit(req, 'create', 'product', id, { title: payload.title });
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id);
    res.status(201).json({ data: mapProductDetail(row) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/products/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const current = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!current) throw notFound('محصول یافت نشد.');
    const payload = productPayload(req.body, { partial: true });
    if (payload.sku && payload.sku !== current.sku) {
      const taken = db.prepare('SELECT id FROM products WHERE sku = ? AND id <> ?').get(payload.sku, current.id);
      if (taken) throw conflict('این SKU قبلاً ثبت شده است.');
    }
    const keys = Object.keys(payload);
    if (keys.length) {
      const assignments = keys.map((k) => `${k} = ?`).join(', ');
      db.prepare(`UPDATE products SET ${assignments}, updated_at = ? WHERE id = ?`).run(
        ...keys.map((k) => payload[k]),
        nowIso(),
        current.id
      );
    }
    replaceRelations(current.id, req.body);
    audit(req, 'update', 'product', current.id, { fields: keys });
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(current.id);
    res.json({ data: mapProductDetail(row) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/products/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) throw notFound('محصول یافت نشد.');
    db.prepare('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?').run(nowIso(), product.id);
    audit(req, 'archive', 'product', product.id, { title: product.title });
    res.json({ data: { archived: true } });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/products/:id/hard', requireOwner, (req, res, next) => {
  try {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) throw notFound('محصول یافت نشد.');
    db.prepare('DELETE FROM products WHERE id = ?').run(product.id);
    audit(req, 'delete', 'product', product.id, { title: product.title });
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products/bulk', requireAdmin('admin'), (req, res, next) => {
  try {
    const ids = idList(req.body.ids, 'ids');
    const action = oneOf(req.body.action, 'action', ['activate', 'deactivate', 'delete', 'feature', 'unfeature', 'sale']);
    if (!ids.length) throw badRequest('هیچ محصولی انتخاب نشده است.');
    const placeholders = ids.map(() => '?').join(',');
    const map = {
      activate: 'UPDATE products SET is_active = 1, updated_at = ?',
      deactivate: 'UPDATE products SET is_active = 0, updated_at = ?',
      feature: 'UPDATE products SET is_shegeft_aviz = 1, updated_at = ?',
      unfeature: 'UPDATE products SET is_shegeft_aviz = 0, updated_at = ?',
      sale: 'UPDATE products SET is_designer = 1, updated_at = ?',
    };
    if (action === 'delete') {
      db.prepare(`DELETE FROM products WHERE id IN (${placeholders})`).run(...ids);
    } else {
      db.prepare(`${map[action]} WHERE id IN (${placeholders})`).run(nowIso(), ...ids);
    }
    audit(req, `bulk_${action}`, 'product', ids.join(','), { count: ids.length });
    res.json({ data: { affected: ids.length } });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/products/:id/stock', requireAdmin('operator'), (req, res, next) => {
  try {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) throw notFound('محصول یافت نشد.');
    const size = str(req.body.size, 'size', { max: 40, required: false });
    const color = str(req.body.color, 'color', { max: 60, required: false });
    const mode = oneOf(req.body.mode, 'mode', ['set', 'adjust'], { required: false }) || 'set';
    const value = num(req.body.value, 'value', { min: -100000, max: 100000, integer: true });
    const reason = str(req.body.reason, 'reason', { max: 200, required: false }) || 'manual';

    const variant = db
      .prepare(
        `SELECT * FROM product_variants WHERE product_id = ?
         ${size ? 'AND size = ?' : ''} ${color ? 'AND color = ?' : ''} ORDER BY id LIMIT 1`
      )
      .get(product.id, ...[size, color].filter(Boolean));
    if (!variant) throw notFound('تنوع (سایز/رنگ) یافت نشد. ابتدا تنوع را در فرم محصول ثبت کنید.');

    const stockAfter = mode === 'set' ? value : Number(variant.stock) + value;
    if (stockAfter < 0) throw badRequest('موجودی نمی‌تواند منفی باشد.');
    db.prepare('UPDATE product_variants SET stock = ? WHERE id = ?').run(stockAfter, variant.id);
    db.prepare(
      `INSERT INTO inventory_movements (product_id, variant_id, size, color, delta, stock_after, reason, ref_type, ref_id, admin_id, admin_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', '', ?, ?, ?)`
    ).run(
      product.id,
      variant.id,
      variant.size,
      variant.color,
      stockAfter - Number(variant.stock),
      stockAfter,
      reason,
      req.admin.id,
      req.admin.name,
      nowIso()
    );
    audit(req, 'stock_update', 'product', product.id, { size, color, stockAfter, reason });
    res.json({ data: { variantId: variant.id, stock: stockAfter } });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/products/:id/stock-history', requireAdmin('viewer'), (req, res) => {
  const rows = db
    .prepare('SELECT * FROM inventory_movements WHERE product_id = ? ORDER BY id DESC LIMIT 100')
    .all(req.params.id);
  res.json({ data: rows });
});

/* ------------------------------ taxonomy ------------------------------- */

adminRouter.get('/categories', requireAdmin('viewer'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, d.name_fa AS department_name,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
       FROM categories c LEFT JOIN departments d ON d.id = c.department_id
       ORDER BY c.department_id, c.sort_order`
    )
    .all();
  res.json({ data: rows.map((r) => ({ ...mapCategory(r), departmentName: r.department_name })) });
});

adminRouter.post('/categories', requireAdmin('operator'), (req, res, next) => {
  try {
    const id = rid('cat');
    db.prepare(
      `INSERT INTO categories (id, department_id, title, subtitle, image, image_position, filter_category, sort_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      oneOf(req.body.departmentId, 'departmentId', ['women', 'men', 'kids', 'beauty']),
      str(req.body.title, 'title', { max: 120 }),
      str(req.body.subtitle, 'subtitle', { max: 300, required: false }),
      str(req.body.image, 'image', { max: 500, required: false }),
      str(req.body.imagePosition, 'imagePosition', { max: 60, required: false }),
      str(req.body.filterCategory, 'filterCategory', { max: 120, required: false }) ||
        str(req.body.title, 'title', { max: 120 }),
      num(req.body.sortOrder, 'sortOrder', { min: 0, max: 999, integer: true, required: false }) ?? 0,
      req.body.isActive === undefined ? 1 : bool(req.body.isActive) ? 1 : 0,
      nowIso()
    );
    audit(req, 'create', 'category', id);
    res.status(201).json({ data: mapCategory(db.prepare('SELECT * FROM categories WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/categories/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const current = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!current) throw notFound('دسته‌بندی یافت نشد.');
    db.prepare(
      `UPDATE categories SET department_id = ?, title = ?, subtitle = ?, image = ?, image_position = ?,
        filter_category = ?, sort_order = ?, is_active = ? WHERE id = ?`
    ).run(
      req.body.departmentId ? oneOf(req.body.departmentId, 'departmentId', ['women', 'men', 'kids', 'beauty']) : current.department_id,
      req.body.title !== undefined ? str(req.body.title, 'title', { max: 120 }) : current.title,
      req.body.subtitle !== undefined ? str(req.body.subtitle, 'subtitle', { max: 300, required: false }) : current.subtitle,
      req.body.image !== undefined ? str(req.body.image, 'image', { max: 500, required: false }) : current.image,
      req.body.imagePosition !== undefined ? str(req.body.imagePosition, 'imagePosition', { max: 60, required: false }) : current.image_position,
      req.body.filterCategory !== undefined ? str(req.body.filterCategory, 'filterCategory', { max: 120, required: false }) : current.filter_category,
      req.body.sortOrder !== undefined ? num(req.body.sortOrder, 'sortOrder', { min: 0, max: 999, integer: true }) : current.sort_order,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : current.is_active,
      current.id
    );
    audit(req, 'update', 'category', current.id);
    res.json({ data: mapCategory(db.prepare('SELECT * FROM categories WHERE id = ?').get(current.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/categories/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const used = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(req.params.id);
    if (Number(used.c) > 0) throw conflict('این دسته‌بندی دارای محصول است و قابل حذف نیست.');
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    audit(req, 'delete', 'category', req.params.id);
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/brands', requireAdmin('viewer'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
       FROM brands b ORDER BY b.is_featured DESC, b.name_fa`
    )
    .all();
  res.json({ data: rows.map(mapBrand) });
});

adminRouter.post('/brands', requireAdmin('operator'), (req, res, next) => {
  try {
    const id = rid('brd');
    db.prepare(
      `INSERT INTO brands (id, name_fa, name_en, origin, logo, description, is_featured, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      str(req.body.nameFa, 'nameFa', { max: 120 }),
      str(req.body.nameEn, 'nameEn', { max: 120, required: false }),
      str(req.body.origin, 'origin', { max: 80, required: false }),
      str(req.body.logo, 'logo', { max: 500, required: false }),
      str(req.body.description, 'description', { max: 1000, required: false }),
      bool(req.body.isFeatured) ? 1 : 0,
      req.body.isActive === undefined ? 1 : bool(req.body.isActive) ? 1 : 0,
      nowIso()
    );
    audit(req, 'create', 'brand', id);
    res.status(201).json({ data: mapBrand(db.prepare('SELECT * FROM brands WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/brands/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const current = db.prepare('SELECT * FROM brands WHERE id = ?').get(req.params.id);
    if (!current) throw notFound('برند یافت نشد.');
    db.prepare(
      'UPDATE brands SET name_fa = ?, name_en = ?, origin = ?, logo = ?, description = ?, is_featured = ?, is_active = ? WHERE id = ?'
    ).run(
      req.body.nameFa !== undefined ? str(req.body.nameFa, 'nameFa', { max: 120 }) : current.name_fa,
      req.body.nameEn !== undefined ? str(req.body.nameEn, 'nameEn', { max: 120, required: false }) : current.name_en,
      req.body.origin !== undefined ? str(req.body.origin, 'origin', { max: 80, required: false }) : current.origin,
      req.body.logo !== undefined ? str(req.body.logo, 'logo', { max: 500, required: false }) : current.logo,
      req.body.description !== undefined ? str(req.body.description, 'description', { max: 1000, required: false }) : current.description,
      req.body.isFeatured !== undefined ? (bool(req.body.isFeatured) ? 1 : 0) : current.is_featured,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : current.is_active,
      current.id
    );
    audit(req, 'update', 'brand', current.id);
    res.json({ data: mapBrand(db.prepare('SELECT * FROM brands WHERE id = ?').get(current.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/brands/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const used = db.prepare('SELECT COUNT(*) AS c FROM products WHERE brand_id = ?').get(req.params.id);
    if (Number(used.c) > 0) throw conflict('این برند دارای محصول است و قابل حذف نیست.');
    db.prepare('DELETE FROM brands WHERE id = ?').run(req.params.id);
    audit(req, 'delete', 'brand', req.params.id);
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------- orders -------------------------------- */

const ORDER_STATUSES = [
  'pending_payment',
  'processing',
  'shipped',
  'delivered',
  'canceled',
  'returned',
];
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded', 'failed'];

adminRouter.get('/orders', requireAdmin('viewer'), (req, res) => {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20 });
  const conditions = ['1 = 1'];
  const params = [];
  if (req.query.status && req.query.status !== 'all') {
    conditions.push('o.status = ?');
    params.push(req.query.status);
  }
  if (req.query.paymentStatus) {
    conditions.push('o.payment_status = ?');
    params.push(req.query.paymentStatus);
  }
  if (req.query.search) {
    conditions.push('(o.order_no LIKE ? OR o.receiver LIKE ? OR o.phone LIKE ?)');
    const like = `%${req.query.search}%`;
    params.push(like, like, like);
  }
  if (req.query.from) {
    conditions.push('o.created_at >= ?');
    params.push(String(req.query.from));
  }
  if (req.query.to) {
    conditions.push('o.created_at <= ?');
    params.push(String(req.query.to));
  }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) AS c FROM orders o ${where}`).get(...params);
  const rows = db
    .prepare(
      `SELECT o.*, c.full_name AS customer_name FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id ${where}
       ORDER BY o.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);
  res.json({
    data: rows.map((r) => mapOrder(r, { withItems: true, withCustomer: false })),
    meta: { page, limit, total: Number(total.c), totalPages: Math.ceil(Number(total.c) / limit) },
  });
});

adminRouter.get('/orders/export.csv', requireAdmin('admin'), (req, res, next) => {
  try {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    const header = ['order_no', 'status', 'payment_status', 'receiver', 'phone', 'grand_total', 'created_at'];
    const lines = [header.join(',')];
    rows.forEach((o) => {
      lines.push(
        [o.order_no, o.status, o.payment_status, `"${o.receiver}"`, o.phone, o.grand_total, o.created_at].join(',')
      );
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.send('\uFEFF' + lines.join('\n'));
    audit(req, 'export', 'order', 'csv', { count: rows.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/orders/:id', requireAdmin('viewer'), (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM orders WHERE id = ? OR order_no = ?').get(req.params.id, req.params.id);
    if (!row) throw notFound('سفارش یافت نشد.');
    res.json({ data: mapOrder(row) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/orders/:id/status', requireAdmin('operator'), (req, res, next) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR order_no = ?').get(req.params.id, req.params.id);
    if (!order) throw notFound('سفارش یافت نشد.');
    const status = oneOf(req.body.status, 'status', ORDER_STATUSES);
    const note = str(req.body.note, 'note', { max: 500, required: false });
    const trackingCode = str(req.body.trackingCode, 'trackingCode', { max: 80, required: false });
    if (status === order.status && !note) throw badRequest('وضعیت جدید با وضعیت فعلی یکسان است.');

    const now = nowIso();
    let paidAt = order.paid_at;
    let shippedAt = order.shipped_at;
    let deliveredAt = order.delivered_at;
    let paymentStatus = order.payment_status;

    if (status === 'shipped') shippedAt = now;
    if (status === 'delivered') {
      deliveredAt = now;
      if (paymentStatus !== 'paid') paymentStatus = 'paid';
      paidAt = paidAt || now;
    }
    if (status === 'canceled' && ['paid', 'refunded'].includes(order.payment_status)) paymentStatus = 'refunded';

    db.prepare(
      `UPDATE orders SET status = ?, payment_status = ?, tracking_code = ?, updated_at = ?, shipped_at = ?, delivered_at = ?, paid_at = ?
       WHERE id = ?`
    ).run(status, paymentStatus, trackingCode || order.tracking_code, now, shippedAt, deliveredAt, paidAt, order.id);

    db.prepare(
      `INSERT INTO order_status_history (order_id, from_status, to_status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(order.id, order.status, status, note, req.admin.name, now);

    audit(req, 'order_status', 'order', order.id, { from: order.status, to: status, note });

    // Restock items when an order is canceled/returned
    if ((status === 'canceled' || status === 'returned') && order.status !== status) {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      items.forEach((item) => {
        const variants = db
          .prepare('SELECT * FROM product_variants WHERE product_id = ? AND size = ? AND color = ?')
          .all(item.product_id, item.size, item.color);
        let remaining = item.quantity;
        variants.forEach((variant) => {
          if (remaining <= 0) return;
          db.prepare('UPDATE product_variants SET stock = stock + ? WHERE id = ?').run(remaining, variant.id);
          db.prepare(
            `INSERT INTO inventory_movements (product_id, variant_id, size, color, delta, stock_after, reason, ref_type, ref_id, admin_id, admin_name, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'order', ?, ?, ?, ?)`
          ).run(
            item.product_id,
            variant.id,
            variant.size,
            variant.color,
            remaining,
            Number(variant.stock) + remaining,
            status === 'canceled' ? 'cancel_restock' : 'return_restock',
            order.id,
            req.admin.id,
            req.admin.name,
            now
          );
          remaining = 0;
        });
        if (item.product_id) {
          db.prepare('UPDATE products SET sold_count = MAX(0, sold_count - ?) WHERE id = ?').run(
            item.quantity,
            item.product_id
          );
        }
      });
    }

    res.json({ data: mapOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/orders/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR order_no = ?').get(req.params.id, req.params.id);
    if (!order) throw notFound('سفارش یافت نشد.');
    db.prepare('UPDATE orders SET admin_note = ?, payment_status = ?, tracking_code = ?, updated_at = ? WHERE id = ?').run(
      req.body.adminNote !== undefined ? str(req.body.adminNote, 'adminNote', { max: 2000, required: false }) : order.admin_note,
      req.body.paymentStatus !== undefined ? oneOf(req.body.paymentStatus, 'paymentStatus', PAYMENT_STATUSES) : order.payment_status,
      req.body.trackingCode !== undefined ? str(req.body.trackingCode, 'trackingCode', { max: 80, required: false }) : order.tracking_code,
      nowIso(),
      order.id
    );
    audit(req, 'order_update', 'order', order.id, req.body);
    res.json({ data: mapOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id)) });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------ customers ------------------------------ */

adminRouter.get('/customers', requireAdmin('viewer'), (req, res) => {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20 });
  const conditions = ['1 = 1'];
  const params = [];
  if (req.query.search) {
    conditions.push('(c.full_name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)');
    const like = `%${req.query.search}%`;
    params.push(like, like, like);
  }
  if (req.query.status === 'blocked') conditions.push('c.is_blocked = 1');
  const where = `WHERE ${conditions.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) AS c FROM customers c ${where}`).get(...params);
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders_count,
        (SELECT COALESCE(SUM(o.grand_total),0) FROM orders o WHERE o.customer_id = c.id AND o.payment_status = 'paid') AS total_spent
       FROM customers c ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);
  res.json({
    data: rows.map(mapCustomer),
    meta: { page, limit, total: Number(total.c), totalPages: Math.ceil(Number(total.c) / limit) },
  });
});

adminRouter.get('/customers/:id', requireAdmin('viewer'), (req, res, next) => {
  try {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!customer) throw notFound('مشتری یافت نشد.');
    const orders = db
      .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
      .all(customer.id)
      .map((r) => mapOrder(r, { withItems: true, withCustomer: false }));
    const addresses = db.prepare('SELECT * FROM addresses WHERE customer_id = ?').all(customer.id);
    const totals = db
      .prepare(
        `SELECT COUNT(*) AS orders_count, COALESCE(SUM(CASE WHEN payment_status='paid' THEN grand_total END),0) AS total_spent
         FROM orders WHERE customer_id = ?`
      )
      .get(customer.id);
    res.json({
      data: {
        ...mapCustomer(customer),
        ordersCount: Number(totals.orders_count),
        totalSpent: Number(totals.total_spent),
        orders,
        addresses,
        wishlist: db
          .prepare(`${PRODUCT_SELECT} JOIN wishlists w ON w.product_id = p.id WHERE w.customer_id = ?`)
          .all(customer.id)
          .map(mapProduct),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/customers/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!customer) throw notFound('مشتری یافت نشد.');
    db.prepare('UPDATE customers SET full_name = ?, email = ?, is_blocked = ?, marketing_opt_in = ? WHERE id = ?').run(
      req.body.fullName !== undefined ? str(req.body.fullName, 'fullName', { max: 120, required: false }) : customer.full_name,
      req.body.email !== undefined ? parseEmail(req.body.email) : customer.email,
      req.body.isBlocked !== undefined ? (bool(req.body.isBlocked) ? 1 : 0) : customer.is_blocked,
      req.body.marketingOptIn !== undefined ? (bool(req.body.marketingOptIn) ? 1 : 0) : customer.marketing_opt_in,
      customer.id
    );
    audit(req, 'update', 'customer', customer.id);
    res.json({ data: mapCustomer(db.prepare('SELECT * FROM customers WHERE id = ?').get(customer.id)) });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------- coupons ------------------------------- */

adminRouter.get('/coupons', requireAdmin('viewer'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();
  res.json({ data: rows.map(mapCoupon) });
});

function couponPayload(body) {
  return {
    code: str(body.code, 'code', { min: 3, max: 40 }).toUpperCase(),
    type: oneOf(body.type, 'type', ['percent', 'fixed']),
    value: num(body.value, 'value', { min: 1, max: 10_000_000, integer: true }),
    minSubtotal: num(body.minSubtotal, 'minSubtotal', { min: 0, integer: true, required: false }) ?? 0,
    maxDiscount: num(body.maxDiscount, 'maxDiscount', { min: 0, integer: true, required: false }) ?? 0,
    usageLimit: num(body.usageLimit, 'usageLimit', { min: 0, integer: true, required: false }) ?? 0,
    perCustomerLimit: num(body.perCustomerLimit, 'perCustomerLimit', { min: 1, max: 100, integer: true, required: false }) ?? 1,
    startsAt: body.startsAt ? String(body.startsAt) : null,
    expiresAt: body.expiresAt ? String(body.expiresAt) : null,
    isActive: body.isActive === undefined ? 1 : bool(body.isActive) ? 1 : 0,
  };
}

adminRouter.post('/coupons', requireAdmin('admin'), (req, res, next) => {
  try {
    const p = couponPayload(req.body);
    if (p.type === 'percent' && p.value > 90) throw badRequest('درصد تخفیف نباید بیشتر از ۹۰ باشد.');
    const exists = db.prepare('SELECT id FROM coupons WHERE code = ?').get(p.code);
    if (exists) throw conflict('این کد تخفیف قبلاً ثبت شده است.');
    const id = rid('cpn');
    db.prepare(
      `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, used_count, per_customer_limit, starts_at, expires_at, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
    ).run(id, p.code, p.type, p.value, p.minSubtotal, p.maxDiscount, p.usageLimit, p.perCustomerLimit, p.startsAt, p.expiresAt, p.isActive, nowIso());
    audit(req, 'create', 'coupon', id, { code: p.code });
    res.status(201).json({ data: mapCoupon(db.prepare('SELECT * FROM coupons WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/coupons/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const current = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id);
    if (!current) throw notFound('کد تخفیف یافت نشد.');
    const p = couponPayload({ ...current, ...req.body, code: req.body.code ?? current.code, type: req.body.type ?? current.type, value: req.body.value ?? current.value });
    const clash = db.prepare('SELECT id FROM coupons WHERE code = ? AND id <> ?').get(p.code, current.id);
    if (clash) throw conflict('این کد تخفیف قبلاً ثبت شده است.');
    db.prepare(
      `UPDATE coupons SET code = ?, type = ?, value = ?, min_subtotal = ?, max_discount = ?, usage_limit = ?,
        per_customer_limit = ?, starts_at = ?, expires_at = ?, is_active = ? WHERE id = ?`
    ).run(p.code, p.type, p.value, p.minSubtotal, p.maxDiscount, p.usageLimit, p.perCustomerLimit, p.startsAt, p.expiresAt, p.isActive, current.id);
    audit(req, 'update', 'coupon', current.id);
    res.json({ data: mapCoupon(db.prepare('SELECT * FROM coupons WHERE id = ?').get(current.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/coupons/:id', requireAdmin('admin'), (req, res) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
  audit(req, 'delete', 'coupon', req.params.id);
  res.json({ data: { deleted: true } });
});

/* -------------------------- reviews & questions ------------------------ */

adminRouter.get('/reviews', requireAdmin('viewer'), (req, res) => {
  const status = req.query.status && req.query.status !== 'all' ? String(req.query.status) : null;
  const rows = db
    .prepare(
      `SELECT r.*, p.title AS product_title FROM reviews r JOIN products p ON p.id = r.product_id
       ${status ? 'WHERE r.status = ?' : ''} ORDER BY r.created_at DESC LIMIT 200`
    )
    .all(...(status ? [status] : []));
  res.json({ data: rows.map(mapReview) });
});

adminRouter.patch('/reviews/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
    if (!review) throw notFound('نظر یافت نشد.');
    const status = req.body.status
      ? oneOf(req.body.status, 'status', ['pending', 'approved', 'rejected'])
      : review.status;
    db.prepare('UPDATE reviews SET status = ?, admin_reply = ? WHERE id = ?').run(
      status,
      req.body.adminReply !== undefined ? str(req.body.adminReply, 'adminReply', { max: 2000, required: false }) : review.admin_reply,
      review.id
    );
    if (status === 'approved' && review.status !== 'approved') {
      const agg = db
        .prepare("SELECT AVG(rating) AS avg, COUNT(*) AS c FROM reviews WHERE product_id = ? AND status = 'approved'")
        .get(review.product_id);
      db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
        Math.round(Number(agg.avg || 0) * 10) / 10,
        Number(agg.c),
        review.product_id
      );
    }
    audit(req, 'review_moderate', 'review', review.id, { status });
    res.json({ data: mapReview(db.prepare('SELECT * FROM reviews WHERE id = ?').get(review.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/reviews/:id', requireAdmin('admin'), (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  audit(req, 'delete', 'review', req.params.id);
  res.json({ data: { deleted: true } });
});

adminRouter.get('/questions', requireAdmin('viewer'), (req, res) => {
  const status = req.query.status && req.query.status !== 'all' ? String(req.query.status) : null;
  const rows = db
    .prepare(
      `SELECT q.*, p.title AS product_title FROM questions q JOIN products p ON p.id = q.product_id
       ${status ? 'WHERE q.status = ?' : ''} ORDER BY q.created_at DESC LIMIT 200`
    )
    .all(...(status ? [status] : []));
  res.json({ data: rows.map(mapQuestion) });
});

adminRouter.patch('/questions/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id);
    if (!question) throw notFound('پرسش یافت نشد.');
    const answer = req.body.answer !== undefined ? str(req.body.answer, 'answer', { min: 2, max: 2000 }) : question.answer;
    const status = req.body.status
      ? oneOf(req.body.status, 'status', ['pending', 'approved', 'rejected'])
      : answer
      ? 'approved'
      : question.status;
    db.prepare('UPDATE questions SET answer = ?, answered_by = ?, status = ? WHERE id = ?').run(
      answer,
      req.admin.name,
      status,
      question.id
    );
    audit(req, 'question_answer', 'question', question.id);
    res.json({ data: mapQuestion(db.prepare('SELECT * FROM questions WHERE id = ?').get(question.id)) });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------ content -------------------------------- */

adminRouter.get('/content/hero', requireAdmin('viewer'), (_req, res) => {
  res.json({ data: db.prepare('SELECT * FROM hero_slides ORDER BY sort_order').all().map(mapSlide) });
});

adminRouter.post('/content/hero', requireAdmin('admin'), (req, res, next) => {
  try {
    const id = rid('hro');
    db.prepare(
      `INSERT INTO hero_slides (id, eyebrow, title, subtitle, cta_label, image, filter_department, theme, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      str(req.body.eyebrow, 'eyebrow', { max: 160, required: false }),
      str(req.body.title, 'title', { max: 200 }),
      str(req.body.subtitle, 'subtitle', { max: 400, required: false }),
      str(req.body.ctaLabel, 'ctaLabel', { max: 80, required: false }),
      str(req.body.image, 'image', { max: 500 }),
      str(req.body.filterDepartment, 'filterDepartment', { max: 40, required: false }) || 'all',
      oneOf(req.body.theme, 'theme', ['light', 'warm'], { required: false }) || 'light',
      num(req.body.sortOrder, 'sortOrder', { min: 0, max: 99, integer: true, required: false }) ?? 0,
      req.body.isActive === undefined ? 1 : bool(req.body.isActive) ? 1 : 0
    );
    audit(req, 'create', 'hero_slide', id);
    res.status(201).json({ data: mapSlide(db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/content/hero/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const s = db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(req.params.id);
    if (!s) throw notFound('اسلاید یافت نشد.');
    db.prepare(
      `UPDATE hero_slides SET eyebrow = ?, title = ?, subtitle = ?, cta_label = ?, image = ?,
        filter_department = ?, theme = ?, sort_order = ?, is_active = ? WHERE id = ?`
    ).run(
      req.body.eyebrow !== undefined ? str(req.body.eyebrow, 'eyebrow', { max: 160, required: false }) : s.eyebrow,
      req.body.title !== undefined ? str(req.body.title, 'title', { max: 200 }) : s.title,
      req.body.subtitle !== undefined ? str(req.body.subtitle, 'subtitle', { max: 400, required: false }) : s.subtitle,
      req.body.ctaLabel !== undefined ? str(req.body.ctaLabel, 'ctaLabel', { max: 80, required: false }) : s.cta_label,
      req.body.image !== undefined ? str(req.body.image, 'image', { max: 500 }) : s.image,
      req.body.filterDepartment !== undefined ? str(req.body.filterDepartment, 'filterDepartment', { max: 40 }) : s.filter_department,
      req.body.theme !== undefined ? oneOf(req.body.theme, 'theme', ['light', 'warm']) : s.theme,
      req.body.sortOrder !== undefined ? num(req.body.sortOrder, 'sortOrder', { min: 0, max: 99, integer: true }) : s.sort_order,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : s.is_active,
      s.id
    );
    audit(req, 'update', 'hero_slide', s.id);
    res.json({ data: mapSlide(db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(s.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/content/hero/:id', requireAdmin('admin'), (req, res) => {
  db.prepare('DELETE FROM hero_slides WHERE id = ?').run(req.params.id);
  audit(req, 'delete', 'hero_slide', req.params.id);
  res.json({ data: { deleted: true } });
});

adminRouter.get('/content/banners', requireAdmin('viewer'), (_req, res) => {
  res.json({ data: db.prepare('SELECT * FROM banners ORDER BY placement, sort_order').all().map(mapBanner) });
});

adminRouter.post('/content/banners', requireAdmin('admin'), (req, res, next) => {
  try {
    const id = rid('bn');
    db.prepare(
      `INSERT INTO banners (id, placement, title, subtitle, image, cta, department_id, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      oneOf(req.body.placement, 'placement', ['mega', 'home_top', 'home_middle', 'home_bottom', 'sidebar'], { required: false }) || 'home_top',
      str(req.body.title, 'title', { max: 200, required: false }),
      str(req.body.subtitle, 'subtitle', { max: 400, required: false }),
      str(req.body.image, 'image', { max: 500 }),
      str(req.body.cta, 'cta', { max: 80, required: false }),
      req.body.departmentId ? str(req.body.departmentId, 'departmentId', { max: 40 }) : null,
      num(req.body.sortOrder, 'sortOrder', { min: 0, max: 99, integer: true, required: false }) ?? 0,
      req.body.isActive === undefined ? 1 : bool(req.body.isActive) ? 1 : 0
    );
    audit(req, 'create', 'banner', id);
    res.status(201).json({ data: mapBanner(db.prepare('SELECT * FROM banners WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/content/banners/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const b = db.prepare('SELECT * FROM banners WHERE id = ?').get(req.params.id);
    if (!b) throw notFound('بنر یافت نشد.');
    db.prepare(
      `UPDATE banners SET placement = ?, title = ?, subtitle = ?, image = ?, cta = ?, department_id = ?, sort_order = ?, is_active = ? WHERE id = ?`
    ).run(
      req.body.placement !== undefined ? oneOf(req.body.placement, 'placement', ['mega', 'home_top', 'home_middle', 'home_bottom', 'sidebar']) : b.placement,
      req.body.title !== undefined ? str(req.body.title, 'title', { max: 200, required: false }) : b.title,
      req.body.subtitle !== undefined ? str(req.body.subtitle, 'subtitle', { max: 400, required: false }) : b.subtitle,
      req.body.image !== undefined ? str(req.body.image, 'image', { max: 500 }) : b.image,
      req.body.cta !== undefined ? str(req.body.cta, 'cta', { max: 80, required: false }) : b.cta,
      req.body.departmentId !== undefined ? (req.body.departmentId ? String(req.body.departmentId).slice(0, 40) : null) : b.department_id,
      req.body.sortOrder !== undefined ? num(req.body.sortOrder, 'sortOrder', { min: 0, max: 99, integer: true }) : b.sort_order,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : b.is_active,
      b.id
    );
    audit(req, 'update', 'banner', b.id);
    res.json({ data: mapBanner(db.prepare('SELECT * FROM banners WHERE id = ?').get(b.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/content/banners/:id', requireAdmin('admin'), (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(req.params.id);
  audit(req, 'delete', 'banner', req.params.id);
  res.json({ data: { deleted: true } });
});

/* ----------------------------- departments ----------------------------- */

adminRouter.get('/departments', requireAdmin('viewer'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM departments ORDER BY sort_order').all();
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order').all();
  const mega = db.prepare('SELECT * FROM mega_menu_items ORDER BY sort_order').all();
  res.json({
    data: rows.map((row) => ({
      ...mapDepartment(row),
      categories: categories.filter((c) => c.department_id === row.id).map(mapCategory),
      megaMenuItems: mega.filter((m) => m.department_id === row.id),
    })),
  });
});

adminRouter.patch('/departments/:id', requireAdmin('admin'), (req, res, next) => {
  try {
    const d = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
    if (!d) throw notFound('دپارتمان یافت نشد.');
    db.prepare(
      'UPDATE departments SET name_fa = ?, name_en = ?, sort_order = ?, is_active = ?, banner_title = ?, banner_subtitle = ?, banner_image = ? WHERE id = ?'
    ).run(
      req.body.nameFa !== undefined ? str(req.body.nameFa, 'nameFa', { max: 80 }) : d.name_fa,
      req.body.nameEn !== undefined ? str(req.body.nameEn, 'nameEn', { max: 80, required: false }) : d.name_en,
      req.body.sortOrder !== undefined ? num(req.body.sortOrder, 'sortOrder', { min: 0, max: 99, integer: true }) : d.sort_order,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : d.is_active,
      req.body.bannerTitle !== undefined ? str(req.body.bannerTitle, 'bannerTitle', { max: 200, required: false }) : d.banner_title,
      req.body.bannerSubtitle !== undefined ? str(req.body.bannerSubtitle, 'bannerSubtitle', { max: 400, required: false }) : d.banner_subtitle,
      req.body.bannerImage !== undefined ? str(req.body.bannerImage, 'bannerImage', { max: 500, required: false }) : d.banner_image,
      d.id
    );
    audit(req, 'update', 'department', d.id);
    res.json({ data: mapDepartment(db.prepare('SELECT * FROM departments WHERE id = ?').get(d.id)) });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------ settings ------------------------------- */

const SETTING_KEYS = {
  storeName: 'store_name',
  storeNameEn: 'store_name_en',
  supportPhone: 'support_phone',
  supportEmail: 'support_email',
  address: 'address',
  currency: 'currency',
  freeShippingThreshold: 'free_shipping_threshold',
  standardShippingCost: 'standard_shipping_cost',
  expressShippingCost: 'express_shipping_cost',
  codEnabled: 'cod_enabled',
  onlinePaymentEnabled: 'online_payment_enabled',
  returnWindowDays: 'return_window_days',
  announcement: 'announcement',
  instagram: 'instagram',
  telegram: 'telegram',
  aboutText: 'about_text',
};

adminRouter.get('/settings', requireAdmin('viewer'), (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM store_settings').all();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const data = {};
  Object.entries(SETTING_KEYS).forEach(([apiKey, dbKey]) => {
    data[apiKey] = map[dbKey] ?? '';
  });
  res.json({ data, raw: map });
});

adminRouter.put('/settings', requireAdmin('admin'), (req, res, next) => {
  try {
    const stmt = db.prepare(
      'INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    const changed = [];
    Object.entries(SETTING_KEYS).forEach(([apiKey, dbKey]) => {
      if (req.body[apiKey] === undefined) return;
      const value = typeof req.body[apiKey] === 'boolean' ? (req.body[apiKey] ? '1' : '0') : String(req.body[apiKey]).slice(0, 4000);
      stmt.run(dbKey, value);
      changed.push(apiKey);
    });
    audit(req, 'update', 'settings', 'store', { fields: changed });
    res.json({ data: { updated: changed } });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- admins ------------------------------- */

adminRouter.get('/admins', requireAdmin('admin'), (_req, res) => {
  res.json({ data: db.prepare('SELECT * FROM admins ORDER BY created_at').all().map(mapAdmin) });
});

adminRouter.post('/admins', requireOwner, (req, res, next) => {
  try {
    const email = parseEmail(req.body.email);
    const name = str(req.body.name, 'name', { max: 120 });
    const password = str(req.body.password, 'password', { min: 8, max: 200 });
    const role = oneOf(req.body.role, 'role', ['viewer', 'operator', 'admin'], { required: false }) || 'operator';
    const exists = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
    if (exists) throw conflict('مدیری با این ایمیل وجود دارد.');
    const id = rid('adm');
    db.prepare(
      'INSERT INTO admins (id, email, name, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
    ).run(id, email, name, bcrypt.hashSync(password, 10), role, nowIso());
    audit(req, 'create', 'admin', id, { email, role });
    res.status(201).json({ data: mapAdmin(db.prepare('SELECT * FROM admins WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admins/:id', requireOwner, (req, res, next) => {
  try {
    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
    if (!admin) throw notFound('مدیر یافت نشد.');
    if (admin.role === 'owner' && req.body.role && req.body.role !== 'owner') {
      throw forbidden('نقش مالک سیستم قابل تغییر نیست.');
    }
    const role = req.body.role ? oneOf(req.body.role, 'role', ['viewer', 'operator', 'admin', 'owner']) : admin.role;
    db.prepare('UPDATE admins SET name = ?, role = ?, is_active = ? WHERE id = ?').run(
      req.body.name !== undefined ? str(req.body.name, 'name', { max: 120 }) : admin.name,
      role,
      req.body.isActive !== undefined ? (bool(req.body.isActive) ? 1 : 0) : admin.is_active,
      admin.id
    );
    if (req.body.password) {
      db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(
        bcrypt.hashSync(str(req.body.password, 'password', { min: 8, max: 200 }), 10),
        admin.id
      );
    }
    audit(req, 'update', 'admin', admin.id, { role });
    res.json({ data: mapAdmin(db.prepare('SELECT * FROM admins WHERE id = ?').get(admin.id)) });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admins/:id', requireOwner, (req, res, next) => {
  try {
    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
    if (!admin) throw notFound('مدیر یافت نشد.');
    if (admin.role === 'owner') throw forbidden('مالک سیستم قابل حذف نیست.');
    if (admin.id === req.admin.id) throw forbidden('حذف حساب خودتان امکان‌پذیر نیست.');
    db.prepare('DELETE FROM admins WHERE id = ?').run(admin.id);
    audit(req, 'delete', 'admin', admin.id);
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

/* ---------------------------- misc / ops ------------------------------- */

adminRouter.get('/messages', requireAdmin('viewer'), (_req, res) => {
  res.json({ data: db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200').all() });
});

adminRouter.patch('/messages/:id', requireAdmin('operator'), (req, res, next) => {
  try {
    const status = oneOf(req.body.status, 'status', ['new', 'read', 'replied', 'archived']);
    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, req.params.id);
    audit(req, 'message_status', 'message', req.params.id, { status });
    res.json({ data: { updated: true } });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/subscribers', requireAdmin('viewer'), (_req, res) => {
  res.json({ data: db.prepare('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500').all() });
});

adminRouter.get('/audit-log', requireAdmin('admin'), (req, res) => {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 50 });
  const rows = db.prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT ? OFFSET ?').all(limit, offset);
  const total = db.prepare('SELECT COUNT(*) AS c FROM audit_log').get();
  res.json({
    data: rows.map((r) => ({ ...r, meta: parseJsonColumn(r.meta, {}) })),
    meta: { page, limit, total: Number(total.c), totalPages: Math.ceil(Number(total.c) / limit) },
  });
});

adminRouter.get('/inventory/low-stock', requireAdmin('viewer'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT p.id, p.title, p.sku, p.image, COALESCE(SUM(v.stock), 0) AS stock
       FROM products p LEFT JOIN product_variants v ON v.product_id = p.id
       WHERE p.is_active = 1 GROUP BY p.id HAVING stock <= 5 ORDER BY stock ASC LIMIT 100`
    )
    .all();
  res.json({ data: rows });
});

adminRouter.get('/health', requireAdmin('viewer'), (_req, res) => {
  const counts = {};
  ['products', 'orders', 'customers', 'reviews', 'coupons'].forEach((t) => {
    counts[t] = Number(db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c);
  });
  res.json({ data: { ok: true, counts, time: nowIso() } });
});
