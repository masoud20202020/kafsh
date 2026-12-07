import { useMemo, useState, ReactNode } from 'react';
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingBag,
  Layers,
  Users,
  TicketPercent,
  MessageSquareQuote,
  Image,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Store,
  Lock,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { ROLE_LABELS } from '../lib/api';
import { useAdminAuth, can } from './AdminAuthContext';
import { Button, Field, Input, cx } from './ui';
import { useStore } from '../store/StoreContext';
import { api } from '../lib/api';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'داشبورد', icon: LayoutDashboard, min: 'viewer' as const },
  { key: 'orders', label: 'سفارش‌ها', icon: ShoppingBag, min: 'viewer' as const },
  { key: 'products', label: 'محصولات', icon: Package, min: 'operator' as const },
  { key: 'categories', label: 'دسته‌بندی‌ها', icon: Layers, min: 'operator' as const },
  { key: 'brands', label: 'برندها', icon: Tags, min: 'operator' as const },
  { key: 'customers', label: 'مشتریان', icon: Users, min: 'viewer' as const },
  { key: 'coupons', label: 'کدهای تخفیف', icon: TicketPercent, min: 'admin' as const },
  { key: 'reviews', label: 'نظرات و پرسش‌ها', icon: MessageSquareQuote, min: 'operator' as const },
  { key: 'content', label: 'محتوا و بنرها', icon: Image, min: 'admin' as const },
  { key: 'settings', label: 'تنظیمات فروشگاه', icon: Settings, min: 'admin' as const },
  { key: 'admins', label: 'مدیران و دسترسی', icon: ShieldCheck, min: 'owner' as const },
];

function LoginScreen() {
  const { login, error } = useAdminAuth();
  const [email, setEmail] = useState('admin@digistyle.ir');
  const [password, setPassword] = useState('Admin@1234');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setLocalError(null);
    try {
      await login(email, password);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-[400px] bg-white border border-[#EAEAEA] shadow-sm p-7">
        <div className="text-center mb-6">
          <p className="font-latin text-[16px] font-bold tracking-[0.26em] mb-1" dir="ltr">
            DIGISTYLE
          </p>
          <p className="text-[12px] text-[#777777]">ورود به پنل مدیریت فروشگاه</p>
        </div>
        <form onSubmit={submit} className="space-y-3.5">
          <Field label="ایمیل مدیر" required>
            <Input
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="text-left"
            />
          </Field>
          <Field label="گذرواژه" required>
            <Input
              type="password"
              dir="ltr"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="text-left"
            />
          </Field>
          {(localError || error) && (
            <p className="text-[11px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-2.5 leading-relaxed">
              {localError || error}
            </p>
          )}
          <Button type="submit" loading={loading} className="w-full">
            ورود به پنل
          </Button>
        </form>
        <div className="mt-5 pt-4 border-t border-[#F0F0F0] text-[11px] text-[#888888] leading-relaxed flex items-start gap-1.5">
          <KeyRound className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            حساب پیش‌فرض توسعه: <strong dir="ltr">admin@digistyle.ir</strong> / <strong dir="ltr">Admin@1234</strong>
            <br />
            پس از اولین ورود، گذرواژه را از بخش «مدیران» تغییر دهید.
          </span>
        </div>
      </div>
    </div>
  );
}

function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const { refresh } = useAdminAuth();
  const { notify } = useStore();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/admin/auth/change-password', { currentPassword: current, newPassword: next }, 'admin');
      notify('گذرواژه با موفقیت تغییر کرد', 'success');
      setCurrent('');
      setNext('');
      onClose();
      await refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تغییر گذرواژه ناموفق بود', 'error');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[80] bg-black/45 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[380px] bg-white p-5 space-y-3"
      >
        <h3 className="text-[14px] font-bold text-[#111111] flex items-center gap-1.5">
          <Lock className="w-4 h-4" /> تغییر گذرواژه
        </h3>
        <Field label="گذرواژه فعلی" required>
          <Input type="password" dir="ltr" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </Field>
        <Field label="گذرواژه جدید (حداقل ۸ کاراکتر)" required>
          <Input type="password" dir="ltr" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            انصراف
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            ذخیره
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AdminShell({
  section,
  onNavigate,
  onExit,
  children,
  title,
  unread,
}: {
  section: string;
  onNavigate: (section: string) => void;
  onExit: () => void;
  children: ReactNode;
  title: string;
  unread?: number;
}) {
  const { admin, loading, logout } = useAdminAuth();
  const { settings } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const items = useMemo(() => NAV_ITEMS.filter((item) => can(admin?.role, item.min)), [admin?.role]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F6F4] flex items-center justify-center text-[12px] text-[#666666] gap-2" dir="rtl">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال بررسی دسترسی…
      </div>
    );
  }

  if (!admin) return <LoginScreen />;

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111111]" dir="rtl">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#EAEAEA] h-[56px] flex items-center justify-between px-3 sm:px-5 gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="lg:hidden p-2 hover:bg-[#F4F4F4] cursor-pointer"
            onClick={() => setSidebarOpen(true)}
            aria-label="منو"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-latin text-[14px] font-bold tracking-[0.22em]" dir="ltr">
            DIGISTYLE
          </span>
          <span className="hidden sm:inline text-[11px] text-[#888888] border-r border-[#EAEAEA] pr-2.5 mr-0.5">
            {settings?.storeName || 'پنل مدیریت'}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#666666]">
            <KeyRound className="w-3.5 h-3.5" />
            {admin.name}
            <span className="text-[10px] bg-[#F2F2F2] px-1.5 py-0.5 rounded-sm">{ROLE_LABELS[admin.role]}</span>
          </span>
          <button
            type="button"
            onClick={onExit}
            className="p-2 text-[#666666] hover:text-[#111111] hover:bg-[#F4F4F4] cursor-pointer"
            title="مشاهده فروشگاه"
          >
            <Store className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPasswordOpen(true)}
            className="p-2 text-[#666666] hover:text-[#111111] hover:bg-[#F4F4F4] cursor-pointer"
            title="تغییر گذرواژه"
          >
            <Lock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onExit();
            }}
            className="p-2 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
            title="خروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cx(
            'fixed lg:sticky top-0 lg:top-[56px] right-0 z-50 h-screen lg:h-[calc(100vh-56px)] w-[240px] shrink-0 bg-white border-l border-[#EAEAEA] flex flex-col transition-transform lg:translate-x-0',
            sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
          )}
        >
          <div className="flex items-center justify-between px-4 h-[52px] lg:hidden border-b border-[#F0F0F0]">
            <span className="text-[13px] font-bold">پنل مدیریت</span>
            <button type="button" onClick={() => setSidebarOpen(false)} className="p-1.5 cursor-pointer" aria-label="بستن">
              <X className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-2">
            {items.map((item) => {
              const Icon = item.icon;
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onNavigate(item.key);
                    setSidebarOpen(false);
                  }}
                  className={cx(
                    'w-full flex items-center gap-2.5 px-4 py-2.5 text-[12.5px] font-medium transition-colors cursor-pointer border-r-2',
                    active
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'text-[#444444] hover:bg-[#F7F7F7] border-transparent'
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-right">{item.label}</span>
                  {item.key === 'orders' && unread ? (
                    <span className="text-[10px] bg-[#F04D7D] text-white px-1.5 py-0.5 tabular-fa">{unread}</span>
                  ) : null}
                </button>
              );
            })}
          </nav>
          <div className="p-3 border-t border-[#F0F0F0]">
            <Button variant="outline" size="sm" className="w-full" onClick={onExit}>
              <Store className="w-3.5 h-3.5" /> رفتن به فروشگاه
            </Button>
          </div>
        </aside>
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6">
          <div className="max-w-[1200px] mx-auto">{children}</div>
        </main>
      </div>

      {passwordOpen && <ChangePasswordDialog onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
