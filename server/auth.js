import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { forbidden, unauthorized } from './validate.js';

const SECRET = process.env.JWT_SECRET || 'kafsh-dev-secret-change-me';
const CUSTOMER_TTL = process.env.CUSTOMER_TOKEN_TTL || '30d';
const ADMIN_TTL = process.env.ADMIN_TOKEN_TTL || '12h';

export const ROLE_LEVELS = { viewer: 1, operator: 2, admin: 3, owner: 4 };

export function signCustomerToken(customer) {
  return jwt.sign({ sub: customer.id, kind: 'customer', phone: customer.phone }, SECRET, {
    expiresIn: CUSTOMER_TTL,
  });
}

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin.id, kind: 'admin', role: admin.role, email: admin.email },
    SECRET,
    { expiresIn: ADMIN_TTL }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/(?:^|;\s*)(?:kf_customer|kf_admin)=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function decode(req) {
  const token = readToken(req);
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

export function optionalCustomer(req, _res, next) {
  const payload = decode(req);
  if (payload && payload.kind === 'customer') {
    const customer = db
      .prepare('SELECT id, phone, full_name, email, is_blocked FROM customers WHERE id = ?')
      .get(payload.sub);
    if (customer && !customer.is_blocked) {
      req.customer = customer;
    }
  }
  next();
}

export function requireCustomer(req, res, next) {
  optionalCustomer(req, res, () => {
    if (!req.customer) return next(unauthorized('برای مشاهده این بخش وارد حساب کاربری شوید.'));
    next();
  });
}

export function requireAdmin(minRole = 'operator') {
  return (req, _res, next) => {
    const payload = decode(req);
    if (!payload || payload.kind !== 'admin') {
      return next(unauthorized('وارد پنل مدیریت شوید.'));
    }
    const admin = db
      .prepare('SELECT id, email, name, role, is_active FROM admins WHERE id = ?')
      .get(payload.sub);
    if (!admin || !admin.is_active) {
      return next(unauthorized('حساب مدیر غیرفعال یا حذف شده است.'));
    }
    if (ROLE_LEVELS[admin.role] < ROLE_LEVELS[minRole]) {
      return next(
        forbidden(
          `این عملیات به سطح دسترسی «${minRole}» نیاز دارد. سطح دسترسی فعلی شما «${admin.role}» است.`
        )
      );
    }
    req.admin = admin;
    next();
  };
}

export const requireOwner = requireAdmin('owner');
export const requireManager = requireAdmin('admin');

export function publicAdmin(admin) {
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    isActive: Boolean(admin.is_active),
    lastLoginAt: admin.last_login_at || null,
  };
}

export function publicCustomer(customer) {
  return {
    id: customer.id,
    phone: customer.phone,
    fullName: customer.full_name,
    email: customer.email,
    createdAt: customer.created_at,
  };
}
