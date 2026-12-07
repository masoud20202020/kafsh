#!/usr/bin/env node
/**
 * End-to-end smoke test for the Kafsh/Digistyle stack.
 * Requires the API to be running (npm run start or npm run dev).
 *
 *   node scripts/smoke-test.mjs [baseUrl]
 */
const BASE = process.argv[2] || process.env.SMOKE_BASE || 'http://127.0.0.1:4000';

let passed = 0;
const failures = [];

function ok(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(method, path, { body, token, expect = 200 } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const isJson = (res.headers.get('content-type') || '').includes('json');
  const payload = isJson ? await res.json() : await res.text();
  if (expect !== null && res.status !== expect) {
    const message = payload && payload.error ? payload.error.message : JSON.stringify(payload).slice(0, 160);
    throw new Error(`${method} ${path} → ${res.status} (expected ${expect}): ${message}`);
  }
  return { status: res.status, payload };
}

const section = (title) => console.log(`\n${title}`);

async function main() {
  section('Health & public catalog');
  const health = await call('GET', '/health');
  ok('health endpoint', health.payload.data.ok === true);

  const products = await call('GET', '/products?limit=5');
  ok('product list returns rows', products.payload.data.length > 0, `got ${products.payload.data.length}`);
  ok('product list has pagination meta', typeof products.payload.meta.total === 'number');
  ok('product list has facets', Boolean(products.payload.meta.facets?.brands?.length));
  const firstProduct = products.payload.data[0];

  const detail = await call('GET', `/products/${firstProduct.id}`);
  ok('product detail returns variants', Array.isArray(detail.payload.data.variants));
  ok('product detail has gallery', (detail.payload.data.gallery || []).length > 0);

  const search = await call('GET', `/search?q=${encodeURIComponent('کفش')}`);
  ok('search returns results', search.payload.data.length > 0);

  const departments = await call('GET', '/departments');
  ok('departments expose mega menu', departments.payload.data.every((d) => Array.isArray(d.megaMenu)));

  const home = await call('GET', '/content/home');
  ok('home content has slides', home.payload.data.slides.length >= 1);
  ok('home settings present', Boolean(home.payload.data.settings.storeName));

  section('Customer auth (OTP)');
  const phone = `0912${String(Math.floor(1000000 + Math.random() * 8999999))}`;
  const otp = await call('POST', '/auth/otp/request', { body: { phone } });
  ok('otp requested', otp.payload.data.sent === true);
  const code = otp.payload.data.devCode;
  ok('dev otp code exposed outside production', /^\d{4}$/.test(String(code)));

  const wrong = await call('POST', '/auth/otp/verify', { body: { phone, code: '0000' }, expect: 400 });
  ok('wrong otp rejected', wrong.payload.error.code === 'VALIDATION_ERROR');

  const verified = await call('POST', '/auth/otp/verify', { body: { phone, code, name: 'تست اسموک' } });
  const customerToken = verified.payload.data.token;
  ok('otp verified and token issued', Boolean(customerToken));
  ok('customer profile returned', verified.payload.data.customer.phone === phone);

  const me = await call('GET', '/auth/me', { token: customerToken });
  ok('me endpoint returns customer', me.payload.data?.phone === phone);

  section('Cart pricing & order placement');
  const coupon = await call('POST', '/orders/coupon/validate', { body: { code: 'DIGI10', subtotal: 5000000 } });
  ok('coupon validated with capped discount', coupon.payload.data.discount === 500000);

  const badCoupon = await call('POST', '/orders/coupon/validate', { body: { code: 'NOPE404', subtotal: 1000 }, expect: 400 });
  ok('unknown coupon rejected', badCoupon.payload.error.code === 'VALIDATION_ERROR');

  const variant = detail.payload.data.variants.find((v) => v.stock > 0);
  ok('sellable variant found', Boolean(variant));

  const orderRes = await call('POST', '/orders', {
    expect: 201,
    body: {
      items: [{ productId: firstProduct.id, size: variant.size, color: variant.color, quantity: 1 }],
      receiver: 'خریدار آزمایشی',
      phone,
      province: 'تهران',
      city: 'تهران',
      address: 'خیابان آزمایشی، پلاک ۱۲، واحد ۳',
      postalCode: '1234567890',
      paymentMethod: 'cod',
    },
  });
  const order = orderRes.payload.data;
  ok('order created with tracking number', /^DS-\d{6}-\d{4}$/.test(order.orderNo), order.orderNo);
  ok('order total computed', order.grandTotal > 0);
  ok('order appears in customer orders', (await call('GET', '/account/orders', { token: customerToken })).payload.data.length >= 1);

  const oversell = await call('POST', '/orders', {
    expect: 400,
    body: {
      items: [{ productId: firstProduct.id, size: variant.size, color: variant.color, quantity: 50 }],
      receiver: 'خریدار آزمایشی',
      phone,
      city: 'تهران',
      address: 'خیابان آزمایشی، پلاک ۱۲، واحد ۳',
    },
  });
  ok('oversell blocked', oversell.payload.error.code === 'VALIDATION_ERROR');

  const invalidPhone = await call('POST', '/orders', {
    expect: 400,
    body: {
      items: [{ productId: firstProduct.id, size: variant.size, color: variant.color, quantity: 1 }],
      receiver: 'x',
      phone: '12345',
      city: 'تهران',
      address: 'خیابان آزمایشی، پلاک ۱۲',
    },
  });
  ok('invalid phone rejected', invalidPhone.payload.error.code === 'VALIDATION_ERROR');

  section('Account area');
  const address = await call('POST', '/account/addresses', {
    token: customerToken,
    body: {
      title: 'خانه',
      receiver: 'تست اسموک',
      phone,
      province: 'تهران',
      city: 'تهران',
      address: 'خیابان آزمایشی، پلاک ۱۲، واحد ۳',
      postalCode: '1234567890',
      isDefault: true,
    },
    expect: 201,
  });
  ok('address created', Boolean(address.payload.data.id));
  ok('addresses listed', (await call('GET', '/account/addresses', { token: customerToken })).payload.data.length === 1);

  const wish = await call('POST', `/account/wishlist/${firstProduct.id}`, { token: customerToken, expect: 201 });
  ok('wishlist add', wish.payload.data.added === true);
  ok('wishlist has product', (await call('GET', '/account/wishlist', { token: customerToken })).payload.data.length === 1);
  await call('DELETE', `/account/wishlist/${firstProduct.id}`, { token: customerToken });
  ok('wishlist remove', (await call('GET', '/account/wishlist', { token: customerToken })).payload.data.length === 0);

  const review = await call('POST', '/account/reviews', {
    token: customerToken,
    body: { productId: firstProduct.id, rating: 5, title: 'عالی', comment: 'کیفیت واقعا خوب بود و سریع رسید.' },
    expect: 201,
  });
  ok('review submitted as pending', review.payload.data.status === 'pending');

  const unauth = await call('GET', '/account/orders', { expect: 401 });
  ok('account requires auth', unauth.payload.error.code === 'UNAUTHORIZED');

  section('Admin auth & RBAC');
  const badLogin = await call('POST', '/admin/auth/login', {
    body: { email: 'admin@digistyle.ir', password: 'wrong-password' },
    expect: 401,
  });
  ok('bad admin credentials rejected', badLogin.payload.error.code === 'UNAUTHORIZED');

  const login = await call('POST', '/admin/auth/login', {
    body: { email: process.env.ADMIN_EMAIL || 'admin@digistyle.ir', password: process.env.ADMIN_PASSWORD || 'Admin@1234' },
  });
  const adminToken = login.payload.data.token;
  ok('admin login works', Boolean(adminToken));
  ok('admin role is owner/manager', ['owner', 'admin'].includes(login.payload.data.admin.role));

  const noToken = await call('GET', '/admin/dashboard', { expect: 401 });
  ok('admin dashboard protected', noToken.payload.error.code === 'UNAUTHORIZED');

  const dashboard = await call('GET', '/admin/dashboard', { token: adminToken });
  ok('dashboard totals present', typeof dashboard.payload.data.totals.revenue === 'number');
  ok('dashboard revenue series present', Array.isArray(dashboard.payload.data.revenueSeries));

  // create a viewer to prove RBAC denies writes for it
  const viewerEmail = `viewer_${Date.now()}@digistyle.ir`;
  const viewer = await call('POST', '/admin/admins', {
    token: adminToken,
    body: { email: viewerEmail, name: 'ناظر تست', password: 'Viewer@1234', role: 'viewer' },
    expect: 201,
  });
  ok('admin created', Boolean(viewer.payload.data.id));
  const viewerLogin = await call('POST', '/admin/auth/login', { body: { email: viewerEmail, password: 'Viewer@1234' } });
  const viewerToken = viewerLogin.payload.data.token;
  const viewerWrite = await call('POST', '/admin/brands', {
    token: viewerToken,
    body: { nameFa: 'برند غیرمجاز' },
    expect: 403,
  });
  ok('viewer cannot create brands', viewerWrite.payload.error.code === 'FORBIDDEN');
  const viewerAdminList = await call('GET', '/admin/admins', { token: viewerToken, expect: 403 });
  ok('viewer cannot list admins', viewerAdminList.payload.error.code === 'FORBIDDEN');
  await call('DELETE', `/admin/admins/${viewer.payload.data.id}`, { token: adminToken });

  section('Admin catalog management');
  const sku = `SMOKE-${Date.now().toString(36).toUpperCase()}`;
  const created = await call('POST', '/admin/products', {
    token: adminToken,
    body: {
      title: 'محصول تست اسموک',
      sku,
      departmentId: 'men',
      price: 1200000,
      originalPrice: 1500000,
      image: '/src/assets/images/product_minimal_sneakers_1796599829897.jpg',
      colors: [{ name: 'سفید', hex: '#ffffff' }],
      sizes: ['۴۰', '۴۱'],
      variants: [
        { size: '۴۰', color: 'سفید', stock: 4 },
        { size: '۴۱', color: 'سفید', stock: 6 },
      ],
      description: 'توضیح تست',
      isActive: true,
    },
    expect: 201,
  });
  const productId = created.payload.data.id;
  ok('product created', Boolean(productId));
  ok('discount auto-calculated', created.payload.data.discountPercent === 20, String(created.payload.data.discountPercent));
  ok('stock derived from variants', created.payload.data.remainingStock === 10);

  const duplicateSku = await call('POST', '/admin/products', {
    token: adminToken,
    body: { title: 'تکراری', sku, departmentId: 'men', price: 1, image: '/x.jpg' },
    expect: 409,
  });
  ok('duplicate sku rejected', duplicateSku.payload.error.code === 'CONFLICT');

  const badProduct = await call('POST', '/admin/products', {
    token: adminToken,
    body: { title: '', price: -5, departmentId: 'unknown' },
    expect: 400,
  });
  ok('invalid product payload rejected', badProduct.payload.error.code === 'VALIDATION_ERROR');

  const patched = await call('PATCH', `/admin/products/${productId}`, {
    token: adminToken,
    body: { title: 'محصول تست اسموک — ویرایش‌شده', isShegeftAviz: true },
  });
  ok('product patched', patched.payload.data.title.includes('ویرایش'));
  ok('product flagged shegeft', patched.payload.data.isShegeftAviz === true);

  const stockUpdate = await call('PATCH', `/admin/products/${productId}/stock`, {
    token: adminToken,
    body: { size: '۴۰', color: 'سفید', mode: 'adjust', value: 10, reason: 'ورود انبار تست' },
  });
  ok('stock adjusted', stockUpdate.payload.data.stock === 14, String(stockUpdate.payload.data.stock));
  const history = await call('GET', `/admin/products/${productId}/stock-history`, { token: adminToken });
  ok('stock movement logged', history.payload.data.length >= 1);

  const bulk = await call('POST', '/admin/products/bulk', {
    token: adminToken,
    body: { ids: [productId], action: 'deactivate' },
  });
  ok('bulk deactivate', bulk.payload.data.affected === 1);

  section('Admin orders & fulfilment');
  const orders = await call('GET', '/admin/orders', { token: adminToken });
  const target = orders.payload.data.find((row) => row.id === order.id);
  ok('new order visible to admin', Boolean(target));

  const shipped = await call('PATCH', `/admin/orders/${target.id}/status`, {
    token: adminToken,
    body: { status: 'shipped', trackingCode: 'TRK-SMOKE-1', note: 'تحویل به پست' },
  });
  ok('order marked shipped', shipped.payload.data.status === 'shipped');
  ok('tracking code stored', shipped.payload.data.trackingCode === 'TRK-SMOKE-1');
  ok('status history appended', shipped.payload.data.history.length >= 2);

  const badStatus = await call('PATCH', `/admin/orders/${target.id}/status`, {
    token: adminToken,
    body: { status: 'teleported' },
    expect: 400,
  });
  ok('invalid order status rejected', badStatus.payload.error.code === 'VALIDATION_ERROR');

  // Mark it paid first, exactly like a settled gateway callback would.
  await call('PATCH', `/admin/orders/${target.id}`, { token: adminToken, body: { paymentStatus: 'paid' } });
  const canceled = await call('PATCH', `/admin/orders/${target.id}/status`, {
    token: adminToken,
    body: { status: 'canceled', note: 'تست لغو' },
  });
  ok('order canceled', canceled.payload.data.status === 'canceled');
  ok('paid order refunded after cancel', canceled.payload.data.paymentStatus === 'refunded');

  // An unpaid cash-on-delivery order must NOT be marked refunded when canceled.
  const unpaidOrder = await call('POST', '/orders', {
    expect: 201,
    body: {
      items: [{ productId: firstProduct.id, size: variant.size, color: variant.color, quantity: 1 }],
      receiver: 'خریدار تستی دوم',
      phone: '09120000001',
      city: 'تهران',
      address: 'خیابان آزمایشی، پلاک ۱۲، واحد ۳',
      paymentMethod: 'cod',
    },
  });
  const unpaidCanceled = await call('PATCH', `/admin/orders/${unpaidOrder.payload.data.id}/status`, {
    token: adminToken,
    body: { status: 'canceled' },
  });
  ok(
    'unpaid order stays unpaid after cancel',
    unpaidCanceled.payload.data.paymentStatus === 'unpaid',
    unpaidCanceled.payload.data.paymentStatus
  );

  const csv = await fetch(`${BASE}/api/admin/orders/export.csv`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  ok('csv export', csv.status === 200 && (csv.headers.get('content-type') || '').includes('csv'));

  section('Admin taxonomy, coupons & content');
  const brand = await call('POST', '/admin/brands', {
    token: adminToken,
    body: { nameFa: 'برند تستی', nameEn: 'TEST BRAND', origin: 'ایرانی', isFeatured: true },
    expect: 201,
  });
  ok('brand created', Boolean(brand.payload.data.id));

  const category = await call('POST', '/admin/categories', {
    token: adminToken,
    body: { departmentId: 'men', title: 'دسته تستی', filterCategory: 'دسته تستی' },
    expect: 201,
  });
  ok('category created', Boolean(category.payload.data.id));
  const categoryInUse = await call('DELETE', `/admin/categories/${category.payload.data.id}`, { token: adminToken });
  ok('unused category deleted', categoryInUse.payload.data.deleted === true);

  const couponCode = `SMOKE${Date.now() % 10000}`;
  const newCoupon = await call('POST', '/admin/coupons', {
    token: adminToken,
    body: { code: couponCode, type: 'percent', value: 15, minSubtotal: 100000, usageLimit: 10 },
    expect: 201,
  });
  ok('coupon created', newCoupon.payload.data.code === couponCode);
  const duplicateCoupon = await call('POST', '/admin/coupons', {
    token: adminToken,
    body: { code: couponCode, type: 'percent', value: 5 },
    expect: 409,
  });
  ok('duplicate coupon rejected', duplicateCoupon.payload.error.code === 'CONFLICT');

  const slide = await call('POST', '/admin/content/hero', {
    token: adminToken,
    body: {
      eyebrow: 'تست',
      title: 'اسلاید تستی',
      subtitle: 'زیرعنوان',
      ctaLabel: 'مشاهده',
      image: '/src/assets/images/hero_autumn_editorial_1796599824145.jpg',
    },
    expect: 201,
  });
  ok('hero slide created', Boolean(slide.payload.data.id));
  await call('DELETE', `/admin/content/hero/${slide.payload.data.id}`, { token: adminToken });
  ok('hero slide deleted', true);

  const settingsUpdate = await call('PUT', '/admin/settings', {
    token: adminToken,
    body: { announcement: 'تست پیام اطلاعیه' },
  });
  ok('settings updated', Array.isArray(settingsUpdate.payload.data.updated));
  const settingsRead = await call('GET', '/settings');
  ok('settings applied publicly', settingsRead.payload.data.announcement === 'تست پیام اطلاعیه');

  section('Review moderation');
  const pendingReviews = await call('GET', '/admin/reviews?status=pending', { token: adminToken });
  const targetReview = pendingReviews.payload.data.find((row) => row.id === review.payload.data.id);
  ok('pending review visible to admin', Boolean(targetReview));
  const approved = await call('PATCH', `/admin/reviews/${targetReview.id}`, {
    token: adminToken,
    body: { status: 'approved', adminReply: 'ممنون از نظر شما' },
  });
  ok('review approved', approved.payload.data.status === 'approved');
  const publicDetail = await call('GET', `/products/${firstProduct.id}`);
  ok('approved review is public', publicDetail.payload.data.reviews.some((r) => r.id === targetReview.id));

  section('Misc');
  const newsletter = await call('POST', '/newsletter', { body: { email: `smoke_${Date.now()}@example.com` }, expect: 201 });
  ok('newsletter subscribe', newsletter.payload.data.subscribed === true);
  const contact = await call('POST', '/contact', {
    body: { name: 'تست', phone: '09120000000', subject: 'پرسش', message: 'این یک پیام تستی است.' },
    expect: 201,
  });
  ok('contact message stored', contact.payload.data.received === true);
  const auditLog = await call('GET', '/admin/audit-log', { token: adminToken });
  ok('audit log records actions', auditLog.payload.data.length > 0);

  // cleanup smoke product
  await call('DELETE', `/admin/products/${productId}/hard`, { token: adminToken });

  console.log(`\n${'─'.repeat(48)}`);
  if (failures.length) {
    console.log(`FAILED: ${failures.length} / ${passed + failures.length} checks`);
    failures.forEach((failure) => console.log(`  • ${failure}`));
    process.exit(1);
  }
  console.log(`PASSED: ${passed} checks`);
}

main().catch((err) => {
  console.error(`\nSmoke test aborted: ${err.message}`);
  process.exit(1);
});
