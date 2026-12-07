/**
 * Typed API client for the Kafsh / Digistyle stack.
 * All requests go through `/api` (Vite proxies to Express in dev, same origin in prod).
 */

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, code = 'ERROR', status = 0, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const TOKEN_KEYS = {
  customer: 'kf_customer_token',
  admin: 'kf_admin_token',
} as const;

export type TokenScope = keyof typeof TOKEN_KEYS;

export const tokenStore = {
  get(scope: TokenScope): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEYS[scope]);
    } catch {
      return null;
    }
  },
  set(scope: TokenScope, token: string) {
    try {
      window.localStorage.setItem(TOKEN_KEYS[scope], token);
    } catch {
      /* ignore quota */
    }
  },
  clear(scope: TokenScope) {
    try {
      window.localStorage.removeItem(TOKEN_KEYS[scope]);
    } catch {
      /* ignore */
    }
  },
};

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.set(key, String(value));
  });
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ''}`;
}

interface ApiResponse<T> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    facets?: unknown;
  };
  message?: string;
}

export interface ListResult<T, M = unknown> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number } & M;
}

async function request<T>(
  path: string,
  options: RequestInit & { scope?: TokenScope; query?: Query } = {}
): Promise<ApiResponse<T>> {
  const { scope = 'customer', query, headers, ...rest } = options;
  const token = tokenStore.get(scope);
  const res = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const error = payload?.error;
    throw new ApiError(
      error?.message || `خطای شبکه (${res.status})`,
      error?.code || 'HTTP_ERROR',
      res.status,
      error?.details
    );
  }
  return (payload || { data: null }) as ApiResponse<T>;
}

export const api = {
  get: <T>(path: string, query?: Query, scope?: TokenScope) =>
    request<T>(path, { method: 'GET', query, scope }),
  post: <T>(path: string, body?: unknown, scope?: TokenScope) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body), scope }),
  patch: <T>(path: string, body?: unknown, scope?: TokenScope) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}), scope }),
  put: <T>(path: string, body?: unknown, scope?: TokenScope) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}), scope }),
  del: <T>(path: string, scope?: TokenScope) => request<T>(path, { method: 'DELETE', scope }),
};

/* -------------------------------------------------------------- */
/* Shared DTOs                                                    */
/* -------------------------------------------------------------- */

export interface ApiProduct {
  id: string;
  sku: string;
  title: string;
  brand: string;
  brandEn: string;
  brandId: string | null;
  department: string;
  category: string;
  categoryId: string | null;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  image: string;
  gallery: string[];
  imagePosition?: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  sizeChartType?: string;
  isShegeftAviz?: boolean;
  isNew?: boolean;
  isDesigner?: boolean;
  isActive?: boolean;
  remainingStock?: number;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  fitMatchPercent?: number;
  description: string;
  material: string;
  specs?: { label: string; value: string }[];
  careInstructions?: string[];
  soldCount?: number;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
  variants?: { id: number; size: string; color: string; stock: number; sku: string }[];
  reviews?: ApiReview[];
  questions?: ApiQuestion[];
  stockSummary?: { stock: number; inStock: boolean; variantCount: number };
}

export interface ApiReview {
  id: string;
  productId: string;
  author: string;
  date: string;
  rating: number;
  verifiedBuyer: boolean;
  fit: string;
  title: string;
  comment: string;
  helpfulCount: number;
  status?: string;
  adminReply?: string;
  productTitle?: string;
}

export interface ApiQuestion {
  id: string;
  productId: string;
  author: string;
  question: string;
  answer: string;
  answeredBy: string;
  status?: string;
  date?: string;
  productTitle?: string;
}

export interface ApiCategory {
  id: string;
  departmentId: string;
  title: string;
  subtitle: string;
  image: string;
  imagePosition: string;
  filterCategory: string;
  sortOrder?: number;
  isActive?: boolean;
  productCount?: number;
  departmentName?: string;
}

export interface ApiBrand {
  id: string;
  nameFa: string;
  nameEn: string;
  origin: string;
  logo: string;
  description: string;
  isFeatured: boolean;
  isActive?: boolean;
  productCount?: number;
}

export interface ApiDepartment {
  id: string;
  nameFa: string;
  nameEn: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerImage: string;
  categories: ApiCategory[];
  megaMenu: { heading: string; items: { label: string; query: string }[] }[];
  featured: { title: string; subtitle: string; image: string; cta: string } | null;
}

export interface ApiSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  filterDepartment: string;
  theme: 'light' | 'warm';
  sortOrder?: number;
  isActive?: boolean;
}

export interface ApiSettings {
  storeName: string;
  storeNameEn: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  currency: string;
  freeShippingThreshold: number;
  standardShippingCost: number;
  expressShippingCost: number;
  codEnabled: boolean;
  onlinePaymentEnabled: boolean;
  returnWindowDays: number;
  announcement: string;
  instagram: string;
  telegram: string;
  aboutText: string;
}

export interface ApiCustomer {
  id: string;
  phone: string;
  fullName: string;
  email: string;
}

export interface ApiAddress {
  id: string;
  title: string;
  receiver: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  isDefault: boolean;
}

export type OrderStatus =
  | 'pending_payment'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'canceled'
  | 'returned';

export interface ApiOrderItem {
  id?: number;
  productId: string | null;
  title: string;
  brand: string;
  image: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ApiOrder {
  id: string;
  orderNo: string;
  customerId: string | null;
  customerName?: string | null;
  status: OrderStatus;
  paymentStatus: 'unpaid' | 'paid' | 'refunded' | 'failed';
  paymentMethod: 'cod' | 'online';
  subtotal: number;
  discountTotal: number;
  shippingCost: number;
  grandTotal: number;
  couponCode: string;
  receiver: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  note: string;
  adminNote: string;
  trackingCode: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  items?: ApiOrderItem[];
  itemCount?: number;
  history?: { id: number; fromStatus: string; toStatus: string; note: string; actor: string; createdAt: string }[];
}

export interface ApiCoupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  maxDiscount: number;
  usageLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ApiAdmin {
  id: string;
  email: string;
  name: string;
  role: 'viewer' | 'operator' | 'admin' | 'owner';
  isActive: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'در انتظار پرداخت',
  processing: 'در حال پردازش',
  shipped: 'ارسال شده',
  delivered: 'تحویل شده',
  canceled: 'لغو شده',
  returned: 'مرجوع شده',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: 'پرداخت نشده',
  paid: 'پرداخت شده',
  refunded: 'بازگشت داده شده',
  failed: 'ناموفق',
};

export const ROLE_LABELS: Record<string, string> = {
  viewer: 'مشاهده‌گر',
  operator: 'کارشناس',
  admin: 'مدیر',
  owner: 'مالک',
};
