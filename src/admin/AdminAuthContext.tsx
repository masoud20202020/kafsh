import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { ApiAdmin, api, tokenStore } from '../lib/api';

interface AdminAuthValue {
  admin: ApiAdmin | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<ApiAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!tokenStore.get('admin')) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<ApiAdmin>('/admin/auth/me', undefined, 'admin');
      setAdmin(res.data);
    } catch {
      tokenStore.clear('admin');
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const res = await api.post<{ token: string; admin: ApiAdmin }>(
        '/admin/auth/login',
        { email, password },
        'admin'
      );
      tokenStore.set('admin', res.data.token);
      setAdmin(res.data.admin);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ورود ناموفق بود.';
      setError(message);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/admin/auth/logout', undefined, 'admin');
    } catch {
      /* ignore */
    }
    tokenStore.clear('admin');
    setAdmin(null);
  }, []);

  return (
    <AdminAuthContext.Provider value={{ admin, loading, error, login, logout, refresh }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return ctx;
}

export const ROLE_LEVEL: Record<string, number> = { viewer: 1, operator: 2, admin: 3, owner: 4 };

export function can(role: string | undefined, minRole: keyof typeof ROLE_LEVEL) {
  if (!role) return false;
  return (ROLE_LEVEL[role] || 0) >= (ROLE_LEVEL[minRole] || 99);
}
