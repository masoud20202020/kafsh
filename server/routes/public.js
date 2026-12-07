import { Router } from 'express';
import { db } from '../db.js';
import {
  PRODUCT_SELECT,
  getSettings,
  mapBanner,
  mapBrand,
  mapCategory,
  mapDepartment,
  mapProduct,
  mapProductDetail,
  mapSlide,
  productStockSummary,
} from '../mappers.js';
import { num, oneOf, pagination, str, notFound, parseJsonColumn } from '../validate.js';

export const publicRouter = Router();

/* ------------------------------- settings ------------------------------- */

publicRouter.get('/settings', (_req, res) => {
  res.json({ data: getSettings() });
});

/* ------------------------------ departments ----------------------------- */

publicRouter.get('/departments', (_req, res) => {
  const rows = db.prepare('SELECT * FROM departments WHERE is_active = 1 ORDER BY sort_order').all();
  const categories = db.prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order').all();
  const mega = db
    .prepare('SELECT * FROM mega_menu_items WHERE is_active = 1 ORDER BY sort_order')
    .all();
  const banners = db.prepare("SELECT * FROM banners WHERE is_active = 1 AND placement = 'mega'").all();

  const data = rows.map((row) => {
    const deptCategories = categories.filter((c) => c.department_id === row.id).map(mapCategory);
    const items = mega.filter((m) => m.department_id === row.id);
    const grouped = [];
    items.forEach((item) => {
      let col = grouped.find((g) => g.heading === item.column_heading);
      if (!col) {
        col = { heading: item.column_heading, items: [] };
        grouped.push(col);
      }
      col.items.push({ label: item.label, query: item.query });
    });
    const banner = banners.find((b) => b.department_id === row.id);
    return mapDepartment(
      { ...row, categories: deptCategories },
      {
        categories: deptCategories,
        megaMenu: grouped,
        featured: banner
          ? { title: banner.title, subtitle: banner.subtitle, image: banner.image, cta: banner.cta }
          : null,
      }
    );
  });
  res.json({ data });
});

/* --------------------------------- brands -------------------------------- */

publicRouter.get('/brands', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.is_active = 1) AS product_count
       FROM brands b WHERE b.is_active = 1 ORDER BY b.is_featured DESC, b.name_fa`
    )
    .all();
  res.json({ data: rows.map(mapBrand) });
});

/* ------------------------------- categories ------------------------------ */

publicRouter.get('/categories', (req, res) => {
  const params = [];
  let where = 'WHERE c.is_active = 1';
  if (req.query.department) {
    where += ' AND c.department_id = ?';
    params.push(req.query.department);
  }
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c ${where} ORDER BY c.sort_order`
    )
    .all(...params);
  res.json({ data: rows.map(mapCategory) });
});

/* -------------------------------- products ------------------------------- */

const SORT_MAP = {
  featured: 'p.sold_count DESC, p.rating DESC',
  newest: 'p.created_at DESC',
  'price-asc': 'p.price ASC',
  'price-desc': 'p.price DESC',
  discount: 'p.discount_percent DESC',
  popular: 'p.view_count DESC',
  rating: 'p.rating DESC',
};

const LOW_STOCK_THRESHOLD = 5;

publicRouter.get('/products', (req, res) => {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 24, maxLimit: 100 });
  const conditions = ['p.is_active = 1'];
  const params = [];

  const department = req.query.department;
  if (department && department !== 'all') {
    if (department === 'sale') {
      conditions.push('p.discount_percent > 0');
    } else if (department === 'designer') {
      conditions.push('p.is_designer = 1');
    } else {
      conditions.push('p.department_id = ?');
      params.push(str(department, 'department', { max: 40 }));
    }
  }

  const brands = req.query.brands ? String(req.query.brands).split(',').filter(Boolean) : [];
  const brandIds = req.query.brandIds ? String(req.query.brandIds).split(',').filter(Boolean) : [];
  if (brands.length) {
    conditions.push(`b.name_fa IN (${brands.map(() => '?').join(',')})`);
    params.push(...brands);
  }
  if (brandIds.length) {
    conditions.push(`p.brand_id IN (${brandIds.map(() => '?').join(',')})`);
    params.push(...brandIds);
  }

  const categories = req.query.categories ? String(req.query.categories).split(',').filter(Boolean) : [];
  const categoryIds = req.query.categoryIds ? String(req.query.categoryIds).split(',').filter(Boolean) : [];
  if (categories.length) {
    conditions.push(`c.title IN (${categories.map(() => '?').join(',')})`);
    params.push(...categories);
  }
  if (categoryIds.length) {
    conditions.push(`p.category_id IN (${categoryIds.map(() => '?').join(',')})`);
    params.push(...categoryIds);
  }

  if (req.query.onlyDiscounted === 'true' || req.query.onlyDiscounted === '1') {
    conditions.push('p.discount_percent > 0');
  }
  if (req.query.shegeft === 'true') conditions.push('p.is_shegeft_aviz = 1');
  if (req.query.new === 'true') conditions.push('p.is_new = 1');
  if (req.query.designer === 'true') conditions.push('p.is_designer = 1');

  if (req.query.minPrice) {
    conditions.push('p.price >= ?');
    params.push(num(req.query.minPrice, 'minPrice', { min: 0 }));
  }
  if (req.query.maxPrice) {
    conditions.push('p.price <= ?');
    params.push(num(req.query.maxPrice, 'maxPrice', { min: 0 }));
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    conditions.push(
      '(p.title LIKE ? OR p.sku LIKE ? OR p.description LIKE ? OR b.name_fa LIKE ? OR b.name_en LIKE ? OR c.title LIKE ?)'
    );
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }

  if (req.query.sizes) {
    const sizes = String(req.query.sizes).split(',').filter(Boolean);
    if (sizes.length) {
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock > 0 AND v.size IN (${sizes
          .map(() => '?')
          .join(',')}))`
      );
      params.push(...sizes);
    }
  }

  if (req.query.inStock === 'true') {
    conditions.push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock > 0)');
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const sortKey = SORT_MAP[String(req.query.sortBy || 'featured')] || SORT_MAP.featured;

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS c FROM products p
       LEFT JOIN brands b ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}`
    )
    .get(...params);

  const rows = db
    .prepare(`${PRODUCT_SELECT} ${where} ORDER BY ${sortKey} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const facets = {
    brands: db
      .prepare(
        `SELECT b.id, b.name_fa AS name, COUNT(*) AS count FROM products p
         JOIN brands b ON b.id = p.brand_id WHERE p.is_active = 1 GROUP BY b.id ORDER BY count DESC`
      )
      .all(),
    categories: db
      .prepare(
        `SELECT c.id, c.title AS name, COUNT(*) AS count FROM products p
         JOIN categories c ON c.id = p.category_id WHERE p.is_active = 1 GROUP BY c.id ORDER BY count DESC`
      )
      .all(),
    sizes: db
      .prepare(
        `SELECT v.size AS name, COUNT(DISTINCT v.product_id) AS count FROM product_variants v
         JOIN products p ON p.id = v.product_id WHERE p.is_active = 1 AND v.stock > 0 AND v.size <> ''
         GROUP BY v.size ORDER BY count DESC`
      )
      .all(),
    priceRange: db
      .prepare('SELECT MIN(price) AS min, MAX(price) AS max FROM products WHERE is_active = 1')
      .get(),
  };

  res.json({
    data: rows.map(mapProduct),
    meta: { page, limit, total: Number(totalRow.c), totalPages: Math.ceil(Number(totalRow.c) / limit), facets },
  });
});

publicRouter.get('/products/:idOrSku', (req, res, next) => {
  try {
    const key = req.params.idOrSku;
    const row = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ? OR p.sku = ?`).get(key, key);
    if (!row) throw notFound('محصول مورد نظر یافت نشد.');
    db.prepare('UPDATE products SET view_count = view_count + 1 WHERE id = ?').run(row.id);
    res.json({ data: mapProductDetail(row) });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/products/:id/related', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.json({ data: [] });
  const rows = db
    .prepare(
      `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.id <> ?
       ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, p.sold_count DESC LIMIT 8`
    )
    .all(product.id, product.category_id);
  res.json({ data: rows.map(mapProduct) });
});

publicRouter.get('/products/:id/stock', (req, res, next) => {
  try {
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
    if (!product) throw notFound('محصول مورد نظر یافت نشد.');
    const variants = db
      .prepare('SELECT id, size, color, stock FROM product_variants WHERE product_id = ?')
      .all(product.id);
    res.json({ data: { variants, ...productStockSummary(product.id) } });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- content -------------------------------- */

export function getHeroSlides() {
  return db.prepare('SELECT * FROM hero_slides WHERE is_active = 1 ORDER BY sort_order').all().map(mapSlide);
}

publicRouter.get('/content/hero', (_req, res) => {
  res.json({ data: getHeroSlides() });
});

publicRouter.get('/content/home', (_req, res) => {
  const settings = getSettings();
  const shegeft = db
    .prepare(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_shegeft_aviz = 1 ORDER BY p.discount_percent DESC LIMIT 8`)
    .all();
  const newest = db
    .prepare(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_new = 1 ORDER BY p.created_at DESC LIMIT 8`)
    .all();
  const designers = db
    .prepare(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_designer = 1 ORDER BY p.rating DESC LIMIT 8`)
    .all();
  const banners = db
    .prepare("SELECT * FROM banners WHERE is_active = 1 AND placement <> 'mega' ORDER BY sort_order")
    .all()
    .map(mapBanner);
  res.json({
    data: {
      slides: getHeroSlides(),
      shegeftAviz: shegeft.map(mapProduct),
      newest: newest.map(mapProduct),
      designer: designers.map(mapProduct),
      brands: db
        .prepare('SELECT * FROM brands WHERE is_active = 1 AND is_featured = 1 ORDER BY name_fa')
        .all()
        .map(mapBrand),
      banners,
      settings,
    },
  });
});

publicRouter.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ data: [] });
  const like = `%${q}%`;
  const rows = db
    .prepare(
      `${PRODUCT_SELECT} WHERE p.is_active = 1 AND (p.title LIKE ? OR b.name_fa LIKE ? OR b.name_en LIKE ? OR c.title LIKE ?)
       ORDER BY p.sold_count DESC LIMIT 12`
    )
    .all(like, like, like, like);
  res.json({ data: rows.map(mapProduct) });
});

publicRouter.post('/newsletter', (req, res, next) => {
  try {
    const email = str(req.body.email, 'email', { max: 190 });
    const existing = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      db.prepare('UPDATE newsletter_subscribers SET is_active = 1 WHERE id = ?').run(existing.id);
      return res.json({ data: { subscribed: true } });
    }
    db.prepare('INSERT INTO newsletter_subscribers (id, email, is_active, created_at) VALUES (?, ?, 1, ?)').run(
      `nws_${Math.random().toString(36).slice(2, 12)}`,
      email.toLowerCase(),
      new Date().toISOString()
    );
    res.status(201).json({ data: { subscribed: true } });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/contact', (req, res, next) => {
  try {
    const name = str(req.body.name, 'name', { max: 120 });
    const message = str(req.body.message, 'message', { min: 5, max: 4000 });
    const phone = req.body.phone ? String(req.body.phone).slice(0, 30) : '';
    const email = req.body.email ? String(req.body.email).slice(0, 190) : '';
    const subject = req.body.subject ? String(req.body.subject).slice(0, 200) : '';
    db.prepare(
      `INSERT INTO contact_messages (id, name, phone, email, subject, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'new', ?)`
    ).run(`cmsg_${Math.random().toString(36).slice(2, 12)}`, name, phone, email, subject, message, new Date().toISOString());
    res.status(201).json({ data: { received: true } });
  } catch (err) {
    next(err);
  }
});
