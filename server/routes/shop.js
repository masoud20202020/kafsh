import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db, nowIso, rid } from '../db.js';
import { optionalCustomer, publicCustomer, requireCustomer, signCustomerToken } from '../auth.js';
import {
  PRODUCT_SELECT,
  mapAddress,
  mapCoupon,
  mapCustomer,
  mapOrder,
  mapProduct,
  mapProductDetail,
  mapQuestion,
  mapReview,
  productStockSummary,
} from '../mappers.js';
import { badRequest, forbidden, notFound, num, oneOf, phone as parsePhone, str, unauthorized } from '../validate.js';

export const authRouter = Router();
export const accountRouter = Router();
export const ordersRouter = Router();

const isProd = process.env.NODE_ENV === 'production';

function setCustomerCookie(res, token) {
  res.cookie('kf_customer', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 30,
  });
}

function issueOtp(phone) {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  db.prepare('DELETE FROM otp_codes WHERE phone = ? AND consumed = 0').run(phone);
  db.prepare(
    'INSERT INTO otp_codes (phone, code, expires_at, attempts, consumed, created_at) VALUES (?, ?, ?, 0, 0, ?)'
  ).run(phone, code, new Date(Date.now() + 1000 * 60 * 3).toISOString(), nowIso());
  return code;
}

/* ------------------------------ auth: OTP ------------------------------- */

authRouter.post('/otp/request', (req, res, next) => {
  try {
    const phone = parsePhone(req.body.phone);
    const customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
    if (customer && customer.is_blocked) throw forbidden('حساب شما مسدود شده است. با پشتیبانی تماس بگیرید.');

    const code = issueOtp(phone);
    // In production this would be handed to an SMS gateway (e.g. Kavenegar).
    // Outside production the code is returned so the flow is testable end-to-end.
    res.json({
      data: {
        sent: true,
        phone,
        devCode: isProd ? undefined : code,
        expiresInSeconds: 180,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/otp/verify', (req, res, next) => {
  try {
    const phone = parsePhone(req.body.phone);
    const code = str(req.body.code, 'code', { max: 8 });
    const record = db
      .prepare('SELECT * FROM otp_codes WHERE phone = ? AND consumed = 0 ORDER BY id DESC LIMIT 1')
      .get(phone);
    if (!record) throw badRequest('کدی برای این شماره ثبت نشده است. دوباره درخواست دهید.');
    if (new Date(record.expires_at).getTime() < Date.now()) {
      throw badRequest('کد تأیید منقضی شده است. کد جدید درخواست کنید.');
    }
    if (record.attempts >= 5) throw badRequest('تعداد تلاش‌های ناموفق زیاد است. کد جدید درخواست کنید.');
    if (record.code !== code) {
      db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(record.id);
      throw badRequest('کد تأیید اشتباه است.');
    }
    db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(record.id);

    let customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
    if (!customer) {
      const id = rid('cus');
      const name = str(req.body.name, 'name', { max: 120, required: false });
      db.prepare(
        'INSERT INTO customers (id, phone, full_name, email, is_blocked, marketing_opt_in, created_at, last_login_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?)'
      ).run(id, phone, name || '', '', req.body.marketingOptIn ? 1 : 0, nowIso(), nowIso());
      customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    } else {
      db.prepare('UPDATE customers SET last_login_at = ? WHERE id = ?').run(nowIso(), customer.id);
      const name = str(req.body.name, 'name', { max: 120, required: false });
      if (name) db.prepare('UPDATE customers SET full_name = ? WHERE id = ?').run(name, customer.id);
    }
    if (customer.is_blocked) throw forbidden('حساب شما مسدود شده است.');

    const token = signCustomerToken(customer);
    setCustomerCookie(res, token);
    res.json({ data: { token, customer: publicCustomer(customer) } });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', optionalCustomer, (req, res) => {
  res.json({ data: req.customer ? publicCustomer(req.customer) : null });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('kf_customer');
  res.json({ data: { loggedOut: true } });
});

/* ------------------------------ account -------------------------------- */

accountRouter.use(requireCustomer);

accountRouter.patch('/me', (req, res, next) => {
  try {
    const fullName = str(req.body.fullName, 'fullName', { max: 120, required: false });
    const email = str(req.body.email, 'email', { max: 190, required: false });
    db.prepare('UPDATE customers SET full_name = ?, email = ? WHERE id = ?').run(
      fullName || req.customer.full_name,
      email,
      req.customer.id
    );
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.customer.id);
    res.json({ data: publicCustomer(customer) });
  } catch (err) {
    next(err);
  }
});

accountRouter.get('/dashboard', (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 5')
    .all(req.customer.id)
    .map((row) => mapOrder(row, { withItems: true, withCustomer: false }));
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS orders_count,
              COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total ELSE 0 END), 0) AS total_spent
       FROM orders WHERE customer_id = ?`
    )
    .get(req.customer.id);
  res.json({
    data: {
      customer: publicCustomer({ ...req.customer, created_at: undefined }),
      orders,
      stats: { ordersCount: Number(stats.orders_count), totalSpent: Number(stats.total_spent) },
      wallet: { balance: 0 },
    },
  });
});

accountRouter.get('/orders', (req, res) => {
  const status = req.query.status ? String(req.query.status) : '';
  const params = [req.customer.id];
  let where = 'WHERE customer_id = ?';
  if (status && status !== 'all') {
    where += ' AND status = ?';
    params.push(status);
  }
  const rows = db.prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC`).all(...params);
  res.json({ data: rows.map((row) => mapOrder(row, { withItems: true, withCustomer: false })) });
});

accountRouter.get('/orders/:id', (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM orders WHERE id = ? OR order_no = ?').get(req.params.id, req.params.id);
    if (!row || row.customer_id !== req.customer.id) throw notFound('سفارش یافت نشد.');
    res.json({ data: mapOrder(row) });
  } catch (err) {
    next(err);
  }
});

accountRouter.get('/addresses', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC')
    .all(req.customer.id);
  res.json({ data: rows.map(mapAddress) });
});

accountRouter.post('/addresses', (req, res, next) => {
  try {
    const id = rid('adr');
    const payload = {
      receiver: str(req.body.receiver, 'receiver', { max: 120 }),
      phone: parsePhone(req.body.phone),
      province: str(req.body.province, 'province', { max: 80 }),
      city: str(req.body.city, 'city', { max: 80 }),
      address: str(req.body.address, 'address', { min: 10, max: 500 }),
      postalCode: str(req.body.postalCode, 'postalCode', { max: 20, required: false }),
      title: str(req.body.title, 'title', { max: 60, required: false }) || 'آدرس',
    };
    if (req.body.isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.id);
    }
    db.prepare(
      `INSERT INTO addresses (id, customer_id, title, receiver, phone, province, city, address, postal_code, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.customer.id,
      payload.title,
      payload.receiver,
      payload.phone,
      payload.province,
      payload.city,
      payload.address,
      payload.postalCode,
      req.body.isDefault ? 1 : 0,
      nowIso()
    );
    res.status(201).json({ data: mapAddress(db.prepare('SELECT * FROM addresses WHERE id = ?').get(id)) });
  } catch (err) {
    next(err);
  }
});

accountRouter.delete('/addresses/:id', (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?').run(req.params.id, req.customer.id);
  res.json({ data: { deleted: true } });
});

accountRouter.get('/wishlist', (req, res) => {
  const rows = db
    .prepare(
      `${PRODUCT_SELECT} JOIN wishlists w ON w.product_id = p.id WHERE w.customer_id = ? AND p.is_active = 1 ORDER BY w.created_at DESC`
    )
    .all(req.customer.id);
  res.json({ data: rows.map(mapProduct) });
});

accountRouter.post('/wishlist/:productId', (req, res, next) => {
  try {
    const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.productId);
    if (!exists) throw notFound('محصول یافت نشد.');
    try {
      db.prepare('INSERT INTO wishlists (id, customer_id, product_id, created_at) VALUES (?, ?, ?, ?)').run(
        rid('wsh'),
        req.customer.id,
        req.params.productId,
        nowIso()
      );
    } catch {
      // already wishlisted – idempotent
    }
    res.status(201).json({ data: { added: true } });
  } catch (err) {
    next(err);
  }
});

accountRouter.delete('/wishlist/:productId', (req, res) => {
  db.prepare('DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?').run(
    req.customer.id,
    req.params.productId
  );
  res.json({ data: { removed: true } });
});

accountRouter.post('/reviews', (req, res, next) => {
  try {
    const productId = str(req.body.productId, 'productId', { max: 64 });
    const rating = num(req.body.rating, 'rating', { min: 1, max: 5, integer: true });
    const title = str(req.body.title, 'title', { max: 160, required: false });
    const comment = str(req.body.comment, 'comment', { min: 10, max: 3000 });
    const fit = oneOf(req.body.fit, 'fit', ['کوچک‌تر از استاندارد', 'متناسب با سایز', 'بزرگ‌تر از استاندارد'], {
      required: false,
    });
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) throw notFound('محصول یافت نشد.');
    const purchased = db
      .prepare(
        `SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE oi.product_id = ? AND o.customer_id = ? AND o.payment_status = 'paid' LIMIT 1`
      )
      .get(productId, req.customer.id);
    const id = rid('rev');
    db.prepare(
      `INSERT INTO reviews (id, product_id, customer_id, author, rating, title, comment, fit, verified_buyer, status, helpful_count, admin_reply, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, '', ?)`
    ).run(
      id,
      productId,
      req.customer.id,
      req.customer.full_name || 'کاربر دیجی‌استایل',
      rating,
      title,
      comment,
      fit || 'متناسب با سایز',
      purchased ? 1 : 0,
      nowIso()
    );
    res.status(201).json({
      data: { id, status: 'pending', verifiedBuyer: Boolean(purchased) },
      message: 'نظر شما ثبت شد و پس از تأیید کارشناسان نمایش داده می‌شود.',
    });
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/questions', (req, res, next) => {
  try {
    const productId = str(req.body.productId, 'productId', { max: 64 });
    const question = str(req.body.question, 'question', { min: 10, max: 1000 });
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) throw notFound('محصول یافت نشد.');
    const id = rid('qst');
    db.prepare(
      `INSERT INTO questions (id, product_id, customer_id, author, question, answer, answered_by, status, created_at)
       VALUES (?, ?, ?, ?, ?, '', '', 'pending', ?)`
    ).run(id, productId, req.customer.id, req.customer.full_name || 'کاربر دیجی‌استایل', question, nowIso());
    res.status(201).json({ data: { id, status: 'pending' }, message: 'پرسش شما ثبت شد و پس از پاسخ کارشناسان نمایش داده می‌شود.' });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------- orders -------------------------------- */

function buildOrderDraft(req) {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (!items.length) throw badRequest('سبد خرید خالی است.');

  const merged = [];
  items.forEach((raw) => {
    const productId = str(raw.productId ?? raw.id, 'productId', { max: 64 });
    const quantity = num(raw.quantity, 'quantity', { min: 1, max: 20, integer: true });
    const size = str(raw.size, 'size', { max: 40, required: false });
    const color = str(raw.color, 'color', { max: 60, required: false });
    const product = db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(productId);
    if (!product || !product.is_active) throw badRequest(`محصول «${productId}» در دسترس نیست.`);

    const key = `${productId}|${size}|${color}`;
    const existing = merged.find((m) => m.key === key);
    if (existing) {
      existing.quantity += quantity;
      return;
    }
    merged.push({
      key,
      productId,
      quantity,
      size,
      color,
      product,
    });
  });

  // Stock validation (per size/colour variant when defined)
  merged.forEach((line) => {
    const variantQuery = [];
    const params = [line.productId];
    let sql = 'SELECT stock, size, color FROM product_variants WHERE product_id = ?';
    if (line.size) {
      sql += ' AND size = ?';
      params.push(line.size);
    }
    if (line.color) {
      sql += ' AND color = ?';
      params.push(line.color);
    }
    const variants = db.prepare(sql).all(...params);
    const available = variants.reduce((sum, v) => sum + Number(v.stock), 0);
    if (!variants.length) {
      // Products without variant rows fall back to nothing sellable
      throw badRequest(`تنوع انتخاب‌شده برای «${line.product.title}» موجود نیست.`);
    }
    if (available < line.quantity) {
      throw badRequest(
        `موجودی «${line.product.title}» (${line.size || 'تک‌سایز'}) کافی نیست. حداکثر ${available} عدد قابل سفارش است.`
      );
    }
  });

  const subtotal = merged.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
  return { lines: merged, subtotal };
}

ordersRouter.post('/', optionalCustomer, (req, res, next) => {
  try {
    const { lines, subtotal } = buildOrderDraft(req);

    const receiver = str(req.body.receiver, 'receiver', { max: 120 });
    const phone = parsePhone(req.body.phone);
    const province = str(req.body.province, 'province', { max: 80, required: false });
    const city = str(req.body.city, 'city', { max: 80 });
    const address = str(req.body.address, 'address', { min: 10, max: 500 });
    const postalCode = str(req.body.postalCode, 'postalCode', { max: 20, required: false });
    const note = str(req.body.note, 'note', { max: 1000, required: false });
    const paymentMethod = oneOf(req.body.paymentMethod, 'paymentMethod', ['cod', 'online'], { required: false }) || 'cod';

    // Settings-driven shipping
    const settings = db
      .prepare('SELECT key, value FROM store_settings')
      .all()
      .reduce((acc, row) => ({ ...acc, [row.key]: row.value }), {});
    const freeThreshold = Number(settings.free_shipping_threshold || 2000000);
    const standardShipping = Number(settings.standard_shipping_cost || 95000);
    const shippingCost =
      req.body.shippingMethod === 'express'
        ? Number(settings.express_shipping_cost || 185000)
        : subtotal >= freeThreshold
        ? 0
        : standardShipping;

    // Coupon
    let discountTotal = 0;
    let couponCode = '';
    let couponId = null;
    if (req.body.couponCode) {
      const code = str(req.body.couponCode, 'couponCode', { max: 40 }).toUpperCase();
      const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);
      if (!coupon) throw badRequest('کد تخفیف معتبر نیست.');
      if (!coupon.is_active) throw badRequest('کد تخفیف فعال نیست.');
      const now = Date.now();
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) throw badRequest('کد تخفیف منقضی شده است.');
      if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) throw badRequest('زمان استفاده از کد تخفیف نرسیده است.');
      if (Number(coupon.usage_limit) > 0 && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
        throw badRequest('ظرفیت استفاده از کد تخفیف تکمیل شده است.');
      }
      if (subtotal < Number(coupon.min_subtotal)) {
        throw badRequest(
          `حداقل مبلغ سفارش برای این کد ${Number(coupon.min_subtotal).toLocaleString('en-US')} تومان است.`
        );
      }
      let computed =
        coupon.type === 'percent' ? Math.round((subtotal * Number(coupon.value)) / 100) : Number(coupon.value);
      if (Number(coupon.max_discount) > 0) computed = Math.min(computed, Number(coupon.max_discount));
      discountTotal = Math.min(computed, subtotal);
      couponCode = coupon.code;
      couponId = coupon.id;

      if (req.customer) {
        const used = db
          .prepare('SELECT COUNT(*) AS c FROM coupon_redemptions WHERE coupon_id = ? AND customer_id = ?')
          .get(coupon.id, req.customer.id);
        if (Number(used.c) >= Number(coupon.per_customer_limit)) {
          throw badRequest('شما قبلاً از این کد تخفیف استفاده کرده‌اید.');
        }
      }
    }

    const grandTotal = subtotal - discountTotal + shippingCost;
    const id = rid('ord');

    db.exec('BEGIN');
    try {
      let customerId = req.customer ? req.customer.id : null;
      if (!customerId) {
        const existing = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
        if (existing) {
          customerId = existing.id;
          db.prepare("UPDATE customers SET full_name = COALESCE(NULLIF(full_name, ''), ?) WHERE id = ?").run(receiver, customerId);
        } else {
          customerId = rid('cus');
          db.prepare(
            "INSERT INTO customers (id, phone, full_name, email, is_blocked, marketing_opt_in, created_at, last_login_at) VALUES (?, ?, ?, '', 0, 0, ?, NULL)"
          ).run(customerId, phone, receiver, nowIso());
        }
      }

      const seq = db
        .prepare("SELECT COUNT(*) AS c FROM orders WHERE order_no LIKE ?")
        .get(`DS-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-%`);
      const dateStamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
      const orderNo = `DS-${dateStamp}-${String(Number(seq.c) + 1).padStart(4, '0')}`;

      db.prepare(
        `INSERT INTO orders (id, order_no, customer_id, status, payment_status, payment_method, subtotal, discount_total,
          shipping_cost, grand_total, coupon_code, receiver, phone, province, city, address, postal_code, note, admin_note,
          created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
      ).run(
        id,
        orderNo,
        customerId,
        paymentMethod === 'online' ? 'pending_payment' : 'processing',
        'unpaid',
        paymentMethod,
        subtotal,
        discountTotal,
        shippingCost,
        grandTotal,
        couponCode,
        receiver,
        phone,
        province,
        city,
        address,
        postalCode,
        note,
        nowIso(),
        nowIso()
      );

      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, title, brand, image, size, color, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const updateVariant = db.prepare('UPDATE product_variants SET stock = stock - ? WHERE id = ?');
      const logMovement = db.prepare(
        `INSERT INTO inventory_movements (product_id, variant_id, size, color, delta, stock_after, reason, ref_type, ref_id, admin_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'order', 'order', ?, 'سیستم', ?)`
      );

      lines.forEach((line) => {
        insertItem.run(
          id,
          line.productId,
          line.product.title,
          line.product.brand_name_fa || '',
          line.product.image,
          line.size,
          line.color,
          Number(line.product.price),
          line.quantity,
          Number(line.product.price) * line.quantity
        );
        db.prepare('UPDATE products SET sold_count = sold_count + ? WHERE id = ?').run(line.quantity, line.productId);

        // decrement stock across matching variants
        const params = [line.productId];
        let sql = 'SELECT * FROM product_variants WHERE product_id = ?';
        if (line.size) {
          sql += ' AND size = ?';
          params.push(line.size);
        }
        if (line.color) {
          sql += ' AND color = ?';
          params.push(line.color);
        }
        const variants = db.prepare(`${sql} ORDER BY stock DESC`).all(...params);
        let remaining = line.quantity;
        variants.forEach((variant) => {
          if (remaining <= 0) return;
          const take = Math.min(Number(variant.stock), remaining);
          if (take <= 0) return;
          updateVariant.run(take, variant.id);
          logMovement.run(
            line.productId,
            variant.id,
            variant.size,
            variant.color,
            -take,
            Number(variant.stock) - take,
            id,
            nowIso()
          );
          remaining -= take;
        });
      });

      db.prepare(
        `INSERT INTO order_status_history (order_id, from_status, to_status, note, actor, created_at) VALUES (?, '', ?, ?, 'مشتری', ?)`
      ).run(id, paymentMethod === 'online' ? 'pending_payment' : 'processing', 'سفارش ثبت شد', nowIso());

      if (couponId) {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(couponId);
        db.prepare(
          'INSERT INTO coupon_redemptions (coupon_id, customer_id, order_id, amount, created_at) VALUES (?, ?, ?, ?, ?)'
        ).run(couponId, customerId, id, discountTotal, nowIso());
      }

      db.exec('COMMIT');
      const order = mapOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(id));
      res.status(201).json({ data: order, message: 'سفارش با موفقیت ثبت شد.' });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/:id', optionalCustomer, (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM orders WHERE id = ? OR order_no = ?').get(req.params.id, req.params.id);
    if (!row) throw notFound('سفارش یافت نشد.');
    if (row.customer_id && (!req.customer || req.customer.id !== row.customer_id)) {
      throw forbidden('دسترسی به این سفارش مجاز نیست.');
    }
    res.json({ data: mapOrder(row) });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/coupon/validate', (req, res, next) => {
  try {
    const code = str(req.body.code, 'code', { max: 40 }).toUpperCase();
    const subtotal = num(req.body.subtotal, 'subtotal', { min: 0 });
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);
    if (!coupon) throw badRequest('کد تخفیف معتبر نیست.');
    if (!coupon.is_active) throw badRequest('این کد تخفیف فعال نیست.');
    const now = Date.now();
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) throw badRequest('کد تخفیف منقضی شده است.');
    if (Number(coupon.usage_limit) > 0 && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
      throw badRequest('ظرفیت استفاده از این کد تکمیل شده است.');
    }
    if (subtotal < Number(coupon.min_subtotal)) {
      throw badRequest(`حداقل مبلغ سفارش برای این کد ${Number(coupon.min_subtotal).toLocaleString('en-US')} تومان است.`);
    }
    let discount =
      coupon.type === 'percent' ? Math.round((subtotal * Number(coupon.value)) / 100) : Number(coupon.value);
    if (Number(coupon.max_discount) > 0) discount = Math.min(discount, Number(coupon.max_discount));
    discount = Math.min(discount, subtotal);
    res.json({ data: { code: coupon.code, discount, coupon: mapCoupon(coupon) } });
  } catch (err) {
    next(err);
  }
});
