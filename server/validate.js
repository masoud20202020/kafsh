/**
 * Small, dependency-free validation helpers.
 * Every admin/user write path runs through these so malformed payloads never
 * reach SQLite (and never leak raw SQL errors to the client).
 */

export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) =>
  new HttpError(400, 'VALIDATION_ERROR', message, details);

export const notFound = (message = 'موردی با این شناسه یافت نشد.') =>
  new HttpError(404, 'NOT_FOUND', message);

export const conflict = (message) => new HttpError(409, 'CONFLICT', message);

export const unauthorized = (message = 'برای انجام این عملیات باید وارد شوید.') =>
  new HttpError(401, 'UNAUTHORIZED', message);

export const forbidden = (message = 'شما اجازه انجام این عملیات را ندارید.') =>
  new HttpError(403, 'FORBIDDEN', message);

export function str(value, field, { min = 0, max = 5000, required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) throw badRequest(`فیلد «${field}» الزامی است.`, { field });
    return '';
  }
  if (typeof value !== 'string') {
    throw badRequest(`فیلد «${field}» باید متن باشد.`, { field });
  }
  const trimmed = value.trim();
  if (required && trimmed.length < Math.max(1, min)) {
    throw badRequest(`فیلد «${field}» باید حداقل ${Math.max(1, min)} کاراکتر باشد.`, { field });
  }
  if (trimmed.length > max) {
    throw badRequest(`فیلد «${field}» نباید بیشتر از ${max} کاراکتر باشد.`, { field });
  }
  return trimmed;
}

export function num(value, field, { min = -Infinity, max = Infinity, integer = false, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest(`فیلد «${field}» الزامی است.`, { field });
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw badRequest(`فیلد «${field}» باید عدد باشد.`, { field });
  }
  if (integer && !Number.isInteger(parsed)) {
    throw badRequest(`فیلد «${field}» باید عدد صحیح باشد.`, { field });
  }
  if (parsed < min || parsed > max) {
    throw badRequest(`مقدار «${field}» باید بین ${min} و ${max} باشد.`, { field });
  }
  return parsed;
}

export function bool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return value === 1 || value === '1' || value === 'true' || value === 'on';
}

export function oneOf(value, field, allowed, { required = true } = {}) {
  if ((value === undefined || value === null || value === '') && !required) return null;
  if (!allowed.includes(value)) {
    throw badRequest(`مقدار «${field}» معتبر نیست.`, { field, allowed });
  }
  return value;
}

export function arr(value, field, { max = 100, of = 'any' } = {}) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw badRequest(`فیلد «${field}» باید آرایه باشد.`, { field });
  if (value.length > max) throw badRequest(`تعداد آیتم‌های «${field}» نباید بیشتر از ${max} باشد.`, { field });
  if (of === 'string') {
    return value.map((item) => str(item, field, { max: 200 })).filter(Boolean);
  }
  return value;
}

export function phone(value) {
  const normalized = String(value || '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s()-]/g, '');
  if (!/^09\d{9}$/.test(normalized)) {
    throw badRequest('شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.', { field: 'phone' });
  }
  return normalized;
}

export function email(value) {
  const normalized = str(value, 'email', { max: 190, required: false });
  if (!normalized) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    throw badRequest('قالب ایمیل معتبر نیست.', { field: 'email' });
  }
  return normalized.toLowerCase();
}

export function slugify(value, fallback = 'item') {
  const base = String(value || '')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `${fallback}-${Date.now().toString(36)}`;
}

export function idList(value, field = 'ids') {
  const list = arr(value, field, { max: 200 });
  return list.map((id) => str(id, field, { max: 64 }));
}

/**
 * Conditionally validate without throwing (used for partial updates where a
 * boolean `false` must be accepted rather than treated as "missing").
 */
export function valueOr(value, validator, fallback) {
  if (value === undefined) return fallback;
  return validator(value);
}

export function json(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function parseJsonColumn(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function pagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, num(query.page, 'page', { min: 1, integer: true, required: false }) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, num(query.limit, 'limit', { min: 1, integer: true, required: false }) || defaultLimit)
  );
  return { page, limit, offset: (page - 1) * limit };
}
