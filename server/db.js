import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
const DB_FILE = process.env.DATABASE_FILE || path.join(DATA_DIR, 'kafsh.sqlite');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_FILE);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`);

export const nowIso = () => new Date().toISOString();

export function rid(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function orderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear().toString().slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const seq = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE order_no LIKE ?").get(`DS-${stamp}-%`);
  return `DS-${stamp}-${String(Number(seq?.c || 0) + 1).padStart(4, '0')}`;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name_fa TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  banner_title TEXT NOT NULL DEFAULT '',
  banner_subtitle TEXT NOT NULL DEFAULT '',
  banner_image TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  image_position TEXT NOT NULL DEFAULT '',
  filter_category TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS brands (
  id TEXT PRIMARY KEY,
  name_fa TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT '',
  logo TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL DEFAULT '',
  brand_id TEXT REFERENCES brands(id) ON DELETE SET NULL,
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  price INTEGER NOT NULL DEFAULT 0,
  original_price INTEGER,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  image TEXT NOT NULL DEFAULT '',
  image_position TEXT NOT NULL DEFAULT 'object-center',
  colors TEXT NOT NULL DEFAULT '[]',
  sizes TEXT NOT NULL DEFAULT '[]',
  size_chart_type TEXT NOT NULL DEFAULT 'apparel',
  is_shegeft_aviz INTEGER NOT NULL DEFAULT 0,
  is_new INTEGER NOT NULL DEFAULT 0,
  is_designer INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  seller TEXT NOT NULL DEFAULT 'دیجی‌استایل',
  rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  fit_match_percent INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  material TEXT NOT NULL DEFAULT '',
  specs TEXT NOT NULL DEFAULT '[]',
  care_instructions TEXT NOT NULL DEFAULT '[]',
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  sold_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_dept ON products(department_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);

CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_product_images ON product_images(product_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0,
  sku TEXT NOT NULL DEFAULT '',
  UNIQUE (product_id, size, color)
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER,
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  delta INTEGER NOT NULL,
  stock_after INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT 'manual',
  ref_type TEXT NOT NULL DEFAULT '',
  ref_id TEXT NOT NULL DEFAULT '',
  admin_id TEXT,
  admin_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  is_blocked INTEGER NOT NULL DEFAULT 0,
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  receiver TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_codes(phone);

CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'operator',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'percent',
  value INTEGER NOT NULL DEFAULT 0,
  min_subtotal INTEGER NOT NULL DEFAULT 0,
  max_discount INTEGER NOT NULL DEFAULT 0,
  usage_limit INTEGER NOT NULL DEFAULT 0,
  used_count INTEGER NOT NULL DEFAULT 0,
  per_customer_limit INTEGER NOT NULL DEFAULT 1,
  starts_at TEXT,
  expires_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_no TEXT NOT NULL UNIQUE,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  payment_method TEXT NOT NULL DEFAULT 'cod',
  subtotal INTEGER NOT NULL DEFAULT 0,
  discount_total INTEGER NOT NULL DEFAULT 0,
  shipping_cost INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT NOT NULL DEFAULT '',
  receiver TEXT NOT NULL,
  phone TEXT NOT NULL,
  province TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  tracking_code TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  paid_at TEXT,
  shipped_at TEXT,
  delivered_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,
  title TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  unit_price INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  line_total INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT NOT NULL DEFAULT '',
  to_status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  coupon_id TEXT NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  customer_id TEXT,
  order_id TEXT,
  amount INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id TEXT,
  author TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  title TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  fit TEXT NOT NULL DEFAULT 'متناسب با سایز',
  verified_buyer INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  helpful_count INTEGER NOT NULL DEFAULT 0,
  admin_reply TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, status);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id TEXT,
  author TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT '',
  answered_by TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_questions_product ON questions(product_id, status);

CREATE TABLE IF NOT EXISTS wishlists (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  UNIQUE (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS hero_slides (
  id TEXT PRIMARY KEY,
  eyebrow TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  filter_department TEXT NOT NULL DEFAULT 'all',
  theme TEXT NOT NULL DEFAULT 'light',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS banners (
  id TEXT PRIMARY KEY,
  placement TEXT NOT NULL DEFAULT 'mega',
  title TEXT NOT NULL DEFAULT '',
  subtitle TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  cta TEXT NOT NULL DEFAULT '',
  department_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS mega_menu_items (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  column_heading TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL,
  query TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id TEXT,
  admin_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  meta TEXT NOT NULL DEFAULT '{}',
  ip TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
`;

export function migrate() {
  db.exec(SCHEMA);
}

/* ------------------------------------------------------------------ */
/* Seed                                                                */
/* ------------------------------------------------------------------ */

const DEFAULT_SETTINGS = {
  store_name: 'دیجی‌استایل',
  store_name_en: 'DIGISTYLE',
  support_phone: '۰۲۱-۶۱۹۳۰۳۰۰',
  support_email: 'support@digistyle.ir',
  address: 'تهران، خیابان ولیعصر، برج تجاری دیجی‌استایل، طبقه ۱۲',
  currency: 'تومان',
  free_shipping_threshold: '2000000',
  standard_shipping_cost: '95000',
  express_shipping_cost: '185000',
  cod_enabled: '1',
  online_payment_enabled: '1',
  return_window_days: '14',
  announcement: 'ارسال رایگان سفارش‌های بالای ۲ میلیون تومان — بازگشت کالا تا ۱۴ روز',
  instagram: 'https://instagram.com/digistyle',
  telegram: 'https://t.me/digistyle',
  about_text:
    'دیجی‌استایل فروشگاه آنلاین مد، پوشاک، کیف، کفش و اکسسوری است که با تکیه بر برندهای ایرانی و بین‌المللی منتخب، تجربه خریدی ساده، مطمئن و شیک را برای شما فراهم می‌کند.',
}

function seedCatalog() {
  const seedPath = path.resolve(process.cwd(), 'server/seed/catalog-seed.json');
  if (!fs.existsSync(seedPath)) {
    console.warn('[db] catalog seed file missing, skipping product seed');
    return;
  }
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const now = nowIso();

  const insertDept = db.prepare(
    `INSERT INTO departments (id, name_fa, name_en, sort_order, is_active, banner_title, banner_subtitle, banner_image, created_at)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`
  );
  seed.departments.forEach((d, i) => {
    insertDept.run(d.id, d.nameFa, d.nameEn || '', i, d.bannerTitle || '', d.bannerSubtitle || '', d.bannerImage || '', now);
  });

  const insertCategory = db.prepare(
    `INSERT INTO categories (id, department_id, title, subtitle, image, image_position, filter_category, sort_order, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  );
  seed.categories.forEach((c, i) => {
    insertCategory.run(c.id, c.departmentId, c.title, c.subtitle || '', c.image || '', c.imagePosition || '', c.filterCategory || c.title, i, now);
  });

  const insertBrand = db.prepare(
    `INSERT INTO brands (id, name_fa, name_en, origin, logo, description, is_featured, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
  );
  seed.brands.forEach((b) => {
    insertBrand.run(b.id, b.nameFa, b.nameEn || '', b.origin || '', b.logo || '', b.description || '', b.isFeatured ? 1 : 0, now);
  });

  const insertProduct = db.prepare(
    `INSERT INTO products (id, sku, title, slug, brand_id, department_id, category_id, price, original_price, discount_percent,
      image, image_position, colors, sizes, size_chart_type, is_shegeft_aviz, is_new, is_designer, is_active, seller,
      rating, review_count, fit_match_percent, description, material, specs, care_instructions, meta_title, meta_description,
      sold_count, view_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertVariant = db.prepare(
    `INSERT INTO product_variants (product_id, size, color, stock, sku) VALUES (?, ?, ?, ?, ?)`
  );
  const insertImage = db.prepare(
    `INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)`
  );
  const insertReview = db.prepare(
    `INSERT INTO reviews (id, product_id, customer_id, author, rating, title, comment, fit, verified_buyer, status, helpful_count, admin_reply, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 'approved', ?, '', ?)`
  );
  const insertQuestion = db.prepare(
    `INSERT INTO questions (id, product_id, customer_id, author, question, answer, answered_by, status, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, ?, 'approved', ?)`
  );

  for (const p of seed.products) {
    insertProduct.run(
      p.id,
      p.sku,
      p.title,
      p.slug || p.id,
      p.brandId,
      p.departmentId,
      p.categoryId,
      p.price,
      p.originalPrice ?? null,
      p.discountPercent ?? 0,
      p.image,
      p.imagePosition || 'object-center',
      JSON.stringify(p.colors || []),
      JSON.stringify(p.sizes || []),
      p.sizeChartType || 'apparel',
      p.isShegeftAviz ? 1 : 0,
      p.isNew ? 1 : 0,
      p.isDesigner ? 1 : 0,
      p.seller || 'دیجی‌استایل',
      p.rating || 0,
      (p.reviews || []).length,
      p.fitMatchPercent || 0,
      p.description || '',
      p.material || '',
      JSON.stringify(p.specs || []),
      JSON.stringify(p.careInstructions || []),
      p.metaTitle || p.title,
      p.metaDescription || (p.description || '').slice(0, 160),
      p.soldCount || 0,
      p.viewCount || 0,
      now,
      now
    );

    (p.gallery && p.gallery.length ? p.gallery : [p.image]).forEach((url, idx) => {
      insertImage.run(p.id, url, idx);
    });

    const totalStock = Number(p.remainingStock || 12);
    const sizes = p.sizes && p.sizes.length ? p.sizes : [''];
    const colors = p.colors && p.colors.length ? p.colors.map((c) => c.name) : [''];
    const perVariant = Math.max(1, Math.round(totalStock / Math.max(1, sizes.length)));
    sizes.forEach((size) => {
      colors.forEach((color) => {
        insertVariant.run(p.id, size, color, perVariant, `${p.sku}-${size}-${color.slice(0, 6)}`);
      });
    });

    (p.reviews || []).forEach((r) => {
      insertReview.run(
        r.id,
        p.id,
        r.author,
        r.rating,
        r.title || '',
        r.comment || '',
        r.fit || 'متناسب با سایز',
        r.verifiedBuyer ? 1 : 0,
        r.helpfulCount || 0,
        r.date ? new Date().toISOString() : now
      );
    });
    (p.questions || []).forEach((q) => {
      insertQuestion.run(q.id, p.id, q.author, q.question, q.answer || '', q.answeredBy || '', now);
    });
  }

  // Hero slides
  const insertSlide = db.prepare(
    `INSERT INTO hero_slides (id, eyebrow, title, subtitle, cta_label, image, filter_department, theme, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  (seed.heroSlides || []).forEach((s, i) => {
    insertSlide.run(s.id, s.eyebrow || '', s.title, s.subtitle || '', s.ctaLabel || '', s.image || '', s.filterDepartment || 'all', s.theme || 'light', i);
  });

  // Mega menu items
  const insertMega = db.prepare(
    `INSERT INTO mega_menu_items (id, department_id, column_heading, label, query, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  );
  Object.values(seed.megaMenus || {}).forEach((menu) => {
    let order = 0;
    (menu.columns || []).forEach((col) => {
      (col.items || []).forEach((item) => {
        insertMega.run(rid('mm'), menu.department, col.heading, item.label, item.query || '', order++);
      });
    });
  });

  // Mega featured banners
  const insertBanner = db.prepare(
    `INSERT INTO banners (id, placement, title, subtitle, image, cta, department_id, sort_order, is_active)
     VALUES (?, 'mega', ?, ?, ?, ?, ?, 0, 1)`
  );
  Object.values(seed.megaMenus || {}).forEach((menu) => {
    if (menu.featured) {
      insertBanner.run(
        rid('bn'),
        menu.featured.title || '',
        menu.featured.subtitle || '',
        menu.featured.image || '',
        menu.featured.cta || 'مشاهده همه',
        menu.department
      );
    }
  });
}

function seedDemoOrders(customers) {
  const products = db.prepare('SELECT * FROM products ORDER BY created_at LIMIT 6').all();
  if (!products.length) return;
  const statuses = [
    ['delivered', 'paid'],
    ['shipped', 'paid'],
    ['processing', 'paid'],
    ['pending_payment', 'unpaid'],
    ['canceled', 'refunded'],
    ['delivered', 'paid'],
    ['processing', 'paid'],
    ['delivered', 'paid'],
  ];
  const insertOrder = db.prepare(
    `INSERT INTO orders (id, order_no, customer_id, status, payment_status, payment_method, subtotal, discount_total,
      shipping_cost, grand_total, coupon_code, receiver, phone, province, city, address, postal_code, note, admin_note,
      created_at, updated_at, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?)`
  );
  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, title, brand, image, size, color, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertHistory = db.prepare(
    `INSERT INTO order_status_history (order_id, from_status, to_status, note, actor, created_at) VALUES (?, '', ?, ?, ?, ?)`
  );

  statuses.forEach(([status, payment], idx) => {
    const customer = customers[idx % customers.length];
    const product = products[idx % products.length];
    const qty = 1 + (idx % 2);
    const subtotal = product.price * qty;
    const shipping = subtotal >= 2000000 ? 0 : 95000;
    const discount = idx % 3 === 0 ? Math.round(subtotal * 0.1) : 0;
    const createdAt = new Date(Date.now() - (idx + 2) * 86400000 * 2).toISOString();
    const id = rid('ord');
    insertOrder.run(
      id,
      orderNumber(),
      customer.id,
      status,
      payment,
      idx % 2 === 0 ? 'online' : 'cod',
      subtotal,
      discount,
      shipping,
      subtotal - discount + shipping,
      customer.full_name,
      customer.phone,
      'تهران',
      'تهران',
      'خیابان ولیعصر، کوچه بهار، پلاک ۱۲، واحد ۳',
      '1968635111',
      createdAt,
      createdAt,
      payment === 'paid' ? createdAt : null
    );
    let brandName = '';
    const brand = db.prepare('SELECT name_fa FROM brands WHERE id = ?').get(product.brand_id);
    if (brand) brandName = brand.name_fa;
    insertItem.run(id, product.id, product.title, brandName, product.image, '۴۰', 'مشکی', product.price, qty, subtotal);
    insertHistory.run(id, status, 'سفارش ایجاد شد', 'سامانه', createdAt);
  });
}

export function seedIfEmpty() {
  const deptCount = db.prepare('SELECT COUNT(*) AS c FROM departments').get();
  const productCount = db.prepare('SELECT COUNT(*) AS c FROM products').get();

  if (Number(deptCount.c) === 0) {
    seedCatalog();
  }

  const settingsCount = db.prepare('SELECT COUNT(*) AS c FROM store_settings').get();
  if (Number(settingsCount.c) === 0) {
    const insert = db.prepare('INSERT INTO store_settings (key, value) VALUES (?, ?)');
    Object.entries(DEFAULT_SETTINGS).forEach(([k, v]) => insert.run(k, String(v)));
  }

  const adminCount = db.prepare('SELECT COUNT(*) AS c FROM admins').get();
  if (Number(adminCount.c) === 0) {
    const email = process.env.ADMIN_EMAIL || 'admin@digistyle.ir';
    const password = process.env.ADMIN_PASSWORD || 'Admin@1234';
    db.prepare(
      `INSERT INTO admins (id, email, name, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, 'owner', 1, ?)`
    ).run(rid('adm'), email.toLowerCase(), 'مدیر ارشد دیجی‌استایل', bcrypt.hashSync(password, 10), nowIso());
    console.log(`[db] default admin created → ${email} / ${password}`);
  }

  const customerCount = db.prepare('SELECT COUNT(*) AS c FROM customers').get();
  if (Number(customerCount.c) === 0) {
    const names = [
      ['۰۹۱۲۳۴۵۶۷۸۹', 'سارا رضایی'],
      ['۰۹۳۵۱۱۱۲۲۳۳', 'نیما کاظمی'],
      ['۰۹۱۹۸۸۷۷۶۶۵', 'مریم صابری'],
      ['۰۹۰۱۲۳۴۵۶۷۸', 'آرش محمدی'],
      ['۰۹۳۷۲۲۲۳۳۴۴', 'الهام نوری'],
    ];
    const insertCustomer = db.prepare(
      `INSERT INTO customers (id, phone, full_name, email, is_blocked, marketing_opt_in, created_at, last_login_at)
       VALUES (?, ?, ?, ?, 0, ?, ?, ?)`
    );
    const customers = names.map(([phone, name], idx) => {
      const id = rid('cus');
      const createdAt = new Date(Date.now() - (idx + 1) * 86400000 * 9).toISOString();
      insertCustomer.run(id, phone, name, `${['sara', 'nima', 'maryam', 'arash', 'elham'][idx]}@example.com`, idx % 2, createdAt, createdAt);
      return { id, phone, full_name: name };
    });

    const insertAddress = db.prepare(
      `INSERT INTO addresses (id, customer_id, title, receiver, phone, province, city, address, postal_code, is_default, created_at)
       VALUES (?, ?, 'خانه', ?, ?, 'تهران', 'تهران', ?, ?, 1, ?)`
    );
    customers.forEach((c) => {
      insertAddress.run(rid('adr'), c.id, c.full_name, c.phone, 'خیابان ولیعصر، کوچه بهار، پلاک ۱۲، واحد ۳', '1968635111', nowIso());
    });

    seedDemoOrders(customers);

    const coupon = db.prepare(
      `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, used_count, per_customer_limit, starts_at, expires_at, is_active, created_at)
       VALUES (?, ?, 'percent', 10, 1000000, 500000, 500, 12, 1, ?, ?, 1, ?)`
    );
    coupon.run(rid('cpn'), 'DIGI10', new Date(Date.now() - 86400000 * 10).toISOString(), new Date(Date.now() + 86400000 * 60).toISOString(), nowIso());
    db.prepare(
      `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, used_count, per_customer_limit, starts_at, expires_at, is_active, created_at)
       VALUES (?, ?, 'fixed', 300000, 3000000, 0, 200, 4, 1, ?, ?, 1, ?)`
    ).run(rid('cpn'), 'WELCOME300', null, new Date(Date.now() + 86400000 * 30).toISOString(), nowIso());
  }

  const slideCount = db.prepare('SELECT COUNT(*) AS c FROM hero_slides').get();
  if (Number(slideCount.c) === 0) {
    seedCatalog();
  }
}
