import { db } from './db.js';
import { parseJsonColumn } from './validate.js';

/* ---------------------------------------------------------------- */
/* Settings                                                          */
/* ---------------------------------------------------------------- */

export function getSettings() {
  const rows = db.prepare('SELECT key, value FROM store_settings').all();
  const map = {};
  rows.forEach((r) => {
    map[r.key] = r.value;
  });
  const numeric = (key, fallback) => {
    const n = Number(map[key]);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    storeName: map.store_name || 'دیجی‌استایل',
    storeNameEn: map.store_name_en || 'DIGISTYLE',
    supportPhone: map.support_phone || '',
    supportEmail: map.support_email || '',
    address: map.address || '',
    currency: map.currency || 'تومان',
    freeShippingThreshold: numeric('free_shipping_threshold', 2000000),
    standardShippingCost: numeric('standard_shipping_cost', 95000),
    expressShippingCost: numeric('express_shipping_cost', 185000),
    codEnabled: map.cod_enabled === '1',
    onlinePaymentEnabled: map.online_payment_enabled === '1',
    returnWindowDays: numeric('return_window_days', 14),
    announcement: map.announcement || '',
    instagram: map.instagram || '',
    telegram: map.telegram || '',
    aboutText: map.about_text || '',
  };
}

/* ---------------------------------------------------------------- */
/* Taxonomy                                                          */
/* ---------------------------------------------------------------- */

export function mapCategory(row) {
  if (!row) return null;
  return {
    id: row.id,
    departmentId: row.department_id,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image,
    imagePosition: row.image_position,
    filterCategory: row.filter_category,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
    productCount: row.product_count ?? undefined,
  };
}

export function mapBrand(row) {
  if (!row) return null;
  return {
    id: row.id,
    nameFa: row.name_fa,
    nameEn: row.name_en,
    origin: row.origin,
    logo: row.logo,
    description: row.description,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    productCount: row.product_count ?? undefined,
  };
}

export function mapDepartment(row, { categories = [], megaMenu = [], featured = null } = {}) {
  if (!row) return null;
  return {
    id: row.id,
    nameFa: row.name_fa,
    nameEn: row.name_en,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
    bannerTitle: row.banner_title,
    bannerSubtitle: row.banner_subtitle,
    bannerImage: row.banner_image,
    categories,
    megaMenu,
    featured,
  };
}

/* ---------------------------------------------------------------- */
/* Products                                                          */
/* ---------------------------------------------------------------- */

const variantStmt = () => db.prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY id');
const imageStmt = () => db.prepare('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order, id');

export function productStockSummary(productId) {
  const rows = db.prepare('SELECT stock FROM product_variants WHERE product_id = ?').all(productId);
  const stock = rows.reduce((sum, r) => sum + Number(r.stock || 0), 0);
  return { stock, inStock: stock > 0, variantCount: rows.length };
}

/**
 * Convert a joined product row to the exact `Product` shape the React
 * storefront already expects (camelCase, brand/category as strings).
 */
export function mapProduct(row) {
  if (!row) return null;
  const variants = variantStmt().all(row.id);
  const stock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
  const gallery = imageStmt()
    .all(row.id)
    .map((i) => i.url);
  const colors = parseJsonColumn(row.colors, []);
  const sizes = parseJsonColumn(row.sizes, []);
  return {
    id: row.id,
    sku: row.sku,
    title: row.title,
    brand: row.brand_name_fa || '',
    brandEn: row.brand_name_en || '',
    brandId: row.brand_id,
    department: row.department_id,
    category: row.category_title || '',
    categoryId: row.category_id,
    price: Number(row.price),
    originalPrice: row.original_price === null ? undefined : Number(row.original_price),
    discountPercent: Number(row.discount_percent) || undefined,
    image: row.image,
    gallery: gallery.length ? gallery : [row.image],
    imagePosition: row.image_position || 'object-center',
    colors,
    sizes,
    sizeChartType: row.size_chart_type || 'apparel',
    isShegeftAviz: Boolean(row.is_shegeft_aviz),
    isNew: Boolean(row.is_new),
    isDesigner: Boolean(row.is_designer),
    isActive: Boolean(row.is_active),
    remainingStock: stock,
    seller: row.seller,
    rating: Number(row.rating) || 0,
    reviewCount: Number(row.review_count) || 0,
    fitMatchPercent: Number(row.fit_match_percent) || 0,
    description: row.description,
    material: row.material,
    specs: parseJsonColumn(row.specs, []),
    careInstructions: parseJsonColumn(row.care_instructions, []),
    soldCount: Number(row.sold_count) || 0,
    viewCount: Number(row.view_count) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
  };
}

export const PRODUCT_SELECT = `
  SELECT p.*, b.name_fa AS brand_name_fa, b.name_en AS brand_name_en,
         c.title AS category_title, d.name_fa AS department_name
  FROM products p
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN departments d ON d.id = p.department_id
`;

export function mapProductDetail(row) {
  const product = mapProduct(row);
  if (!product) return null;
  const variants = variantStmt().all(row.id).map((v) => ({
    id: v.id,
    size: v.size,
    color: v.color,
    stock: Number(v.stock),
    sku: v.sku,
  }));
  const reviews = db
    .prepare("SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC")
    .all(row.id)
    .map(mapReview);
  const questions = db
    .prepare(
      "SELECT * FROM questions WHERE product_id = ? AND status = 'approved' AND answer <> '' ORDER BY created_at DESC"
    )
    .all(row.id)
    .map(mapQuestion);
  return { ...product, variants, reviews, questions };
}

export function mapReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    author: row.author,
    date: row.created_at,
    rating: Number(row.rating),
    verifiedBuyer: Boolean(row.verified_buyer),
    fit: row.fit,
    title: row.title,
    comment: row.comment,
    helpfulCount: Number(row.helpful_count),
    status: row.status,
    adminReply: row.admin_reply,
    productTitle: row.product_title ?? undefined,
  };
}

export function mapQuestion(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    author: row.author,
    question: row.question,
    answer: row.answer,
    answeredBy: row.answered_by,
    status: row.status,
    date: row.created_at,
    productTitle: row.product_title ?? undefined,
  };
}

/* ---------------------------------------------------------------- */
/* Orders                                                            */
/* ---------------------------------------------------------------- */

export function mapOrder(row, { withItems = true, withCustomer = true } = {}) {
  if (!row) return null;
  const order = {
    id: row.id,
    orderNo: row.order_no,
    customerId: row.customer_id,
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    subtotal: Number(row.subtotal),
    discountTotal: Number(row.discount_total),
    shippingCost: Number(row.shipping_cost),
    grandTotal: Number(row.grand_total),
    couponCode: row.coupon_code,
    receiver: row.receiver,
    phone: row.phone,
    province: row.province,
    city: row.city,
    address: row.address,
    postalCode: row.postal_code,
    note: row.note,
    adminNote: row.admin_note,
    trackingCode: row.tracking_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    paidAt: row.paid_at,
    shippedAt: row.shipped_at,
    deliveredAt: row.delivered_at,
    customerName: row.customer_name ?? undefined,
  };
  if (withItems) {
    order.items = db
      .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id')
      .all(row.id)
      .map((i) => ({
        id: i.id,
        productId: i.product_id,
        title: i.title,
        brand: i.brand,
        image: i.image,
        size: i.size,
        color: i.color,
        unitPrice: Number(i.unit_price),
        quantity: Number(i.quantity),
        lineTotal: Number(i.line_total),
      }));
    order.itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  }
  if (withCustomer) {
    order.history = db
      .prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id DESC')
      .all(row.id)
      .map((h) => ({
        id: h.id,
        fromStatus: h.from_status,
        toStatus: h.to_status,
        note: h.note,
        actor: h.actor,
        createdAt: h.created_at,
      }));
  }
  return order;
}

/* ---------------------------------------------------------------- */
/* Customers / coupons / content                                     */
/* ---------------------------------------------------------------- */

export function mapCustomer(row) {
  if (!row) return null;
  return {
    id: row.id,
    phone: row.phone,
    fullName: row.full_name,
    email: row.email,
    isBlocked: Boolean(row.is_blocked),
    marketingOptIn: Boolean(row.marketing_opt_in),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    ordersCount: row.orders_count ?? undefined,
    totalSpent: row.total_spent ?? undefined,
  };
}

export function mapCoupon(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: Number(row.value),
    minSubtotal: Number(row.min_subtotal),
    maxDiscount: Number(row.max_discount),
    usageLimit: Number(row.usage_limit),
    usedCount: Number(row.used_count),
    perCustomerLimit: Number(row.per_customer_limit),
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

export function mapSlide(row) {
  if (!row) return null;
  return {
    id: row.id,
    eyebrow: row.eyebrow,
    title: row.title,
    subtitle: row.subtitle,
    ctaLabel: row.cta_label,
    image: row.image,
    filterDepartment: row.filter_department,
    theme: row.theme,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
  };
}

export function mapBanner(row) {
  if (!row) return null;
  return {
    id: row.id,
    placement: row.placement,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image,
    cta: row.cta,
    departmentId: row.department_id,
    sortOrder: row.sort_order,
    isActive: Boolean(row.is_active),
  };
}

export function mapAdmin(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function mapAddress(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    receiver: row.receiver,
    phone: row.phone,
    province: row.province,
    city: row.city,
    address: row.address,
    postalCode: row.postal_code,
    isDefault: Boolean(row.is_default),
  };
}

export function computeDiscount(subtotal, coupon) {
  if (!coupon) return { discount: 0, error: null };
  if (!coupon.is_active) return { discount: 0, error: 'کد تخفیف فعال نیست.' };
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { discount: 0, error: 'زمان استفاده از این کد تخفیف هنوز فرا نرسیده است.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
    return { discount: 0, error: 'کد تخفیف منقضی شده است.' };
  }
  if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) {
    return { discount: 0, error: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.' };
  }
  if (subtotal < Number(coupon.min_subtotal)) {
    return {
      discount: 0,
      error: `حداقل مبلغ سفارش برای این کد ${Number(coupon.min_subtotal).toLocaleString('en-US')} تومان است.`,
    };
  }
  let discount =
    coupon.type === 'percent'
      ? Math.round((subtotal * Number(coupon.value)) / 100)
      : Number(coupon.value);
  if (Number(coupon.max_discount) > 0) {
    discount = Math.min(discount, Number(coupon.max_discount));
  }
  discount = Math.min(discount, subtotal);
  return { discount, error: null };
}

export function shippingFor(subtotal) {
  const settings = getSettings();
  return subtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingCost;
}
