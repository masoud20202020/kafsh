import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  UserRound,
  LogOut,
  ChevronLeft,
  Plus,
  Trash2,
  Loader2,
  ShoppingBag,
  Wallet,
  CheckCircle2,
  Truck,
  Clock3,
} from 'lucide-react';
import {
  ApiAddress,
  ApiCustomer,
  ApiOrder,
  ApiProduct,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  api,
} from '../lib/api';
import { formatToman, toPersianDigits } from '../data/catalog';
import { useStore } from '../store/StoreContext';
import { SafeImage } from '../components/SafeImage';

type Section = 'dashboard' | 'orders' | 'wishlist' | 'addresses' | 'profile';

interface AccountAppProps {
  section: Section;
  orderId?: string;
  onNavigate: (section: Section, orderId?: string) => void;
  onBackHome: () => void;
  onOpenProduct: (product: ApiProduct) => void;
}

const STATUS_STYLES: Record<string, string> = {
  pending_payment: 'bg-[#FFF4E5] text-[#8A5300] border-[#F3DDBB]',
  processing: 'bg-[#EFF5FF] text-[#1B4C87] border-[#CFE0F5]',
  shipped: 'bg-[#F0F4FF] text-[#2A3E7A] border-[#D6DEF7]',
  delivered: 'bg-[#F1F8F3] text-[#1F6B3B] border-[#CFE6D6]',
  canceled: 'bg-[#FDF2F5] text-[#9B2347] border-[#F5D9E1]',
  returned: 'bg-[#F7F3FB] text-[#5B3A78] border-[#E4D7F0]',
};

const NAV: { key: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'پیشخوان', icon: LayoutDashboard },
  { key: 'orders', label: 'سفارش‌های من', icon: Package },
  { key: 'wishlist', label: 'علاقه‌مندی‌ها', icon: Heart },
  { key: 'addresses', label: 'آدرس‌ها', icon: MapPin },
  { key: 'profile', label: 'اطلاعات حساب', icon: UserRound },
];

export function AccountApp({ section, orderId, onNavigate, onBackHome, onOpenProduct }: AccountAppProps) {
  const { customer, authLoading, logout, notify, refreshCustomer } = useStore();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [addresses, setAddresses] = useState<ApiAddress[]>([]);
  const [wishlist, setWishlist] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeOrder, setActiveOrder] = useState<ApiOrder | null>(null);

  const loadAll = useCallback(async () => {
    if (!customer) return;
    setLoading(true);
    try {
      const [ordersRes, addressesRes, wishlistRes] = await Promise.all([
        api.get<ApiOrder[]>('/account/orders'),
        api.get<ApiAddress[]>('/account/addresses'),
        api.get<ApiProduct[]>('/account/wishlist'),
      ]);
      setOrders(ordersRes.data);
      setAddresses(addressesRes.data);
      setWishlist(wishlistRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'دریافت اطلاعات حساب با خطا مواجه شد', 'error');
    } finally {
      setLoading(false);
    }
  }, [customer, notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!orderId || !customer) {
      setActiveOrder(null);
      return;
    }
    api
      .get<ApiOrder>(`/account/orders/${orderId}`)
      .then((res) => setActiveOrder(res.data))
      .catch(() => setActiveOrder(null));
  }, [orderId, customer]);

  const totals = useMemo(() => {
    const paid = orders.filter((o) => o.paymentStatus === 'paid');
    return {
      orders: orders.length,
      spent: paid.reduce((sum, o) => sum + o.grandTotal, 0),
      open: orders.filter((o) => ['processing', 'shipped', 'pending_payment'].includes(o.status)).length,
      delivered: orders.filter((o) => o.status === 'delivered').length,
    };
  }, [orders]);

  if (authLoading) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-24 flex items-center justify-center gap-2 text-[#666666]">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری حساب کاربری…
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center space-y-4">
        <UserRound className="w-12 h-12 mx-auto text-[#BBBBBB] stroke-[1.3]" />
        <h1 className="text-[22px] font-extrabold text-[#111111]">برای مشاهده حساب کاربری وارد شوید</h1>
        <p className="text-[13px] text-[#666666]">
          با شماره موبایل خود وارد شوید تا سبد خرید، علاقه‌مندی‌ها و سفارش‌هایتان را ببینید.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="px-6 py-3 bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-[250px] shrink-0">
          <div className="border border-[#EAEAEA] p-5 bg-[#FAFAFA]">
            <p className="text-[12px] text-[#777777]">خوش آمدید</p>
            <p className="text-[15px] font-bold text-[#111111] mt-1">{customer.fullName || 'کاربر دیجی‌استایل'}</p>
            <p className="text-[12px] text-[#555555] tabular-fa mt-1" dir="ltr">
              {toPersianDigits(customer.phone)}
            </p>
          </div>
          <nav className="mt-4 border border-[#EAEAEA] divide-y divide-[#F0F0F0]">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#111111] text-white' : 'text-[#333333] hover:bg-[#F7F7F7]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={async () => {
                await logout();
                onBackHome();
              }}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium text-[#C0264E] hover:bg-[#FDF2F5] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> خروج از حساب
            </button>
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          {section === 'dashboard' && (
            <div className="space-y-6">
              <h1 className="text-[22px] font-extrabold text-[#111111]">پیشخوان حساب کاربری</h1>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'تعداد سفارش‌ها', value: toPersianDigits(totals.orders), icon: ShoppingBag },
                  { label: 'مبلغ خرید', value: `${formatToman(totals.spent)} ت`, icon: Wallet },
                  { label: 'سفارش‌های در جریان', value: toPersianDigits(totals.open), icon: Clock3 },
                  { label: 'تحویل‌شده', value: toPersianDigits(totals.delivered), icon: CheckCircle2 },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div key={card.label} className="border border-[#EAEAEA] p-4">
                      <Icon className="w-4 h-4 text-[#777777] mb-2" />
                      <p className="text-[11px] text-[#777777]">{card.label}</p>
                      <p className="text-[16px] font-extrabold text-[#111111] mt-1 tabular-fa">{card.value}</p>
                    </div>
                  );
                })}
              </div>

              <div className="border border-[#EAEAEA]">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EFEFEF]">
                  <h2 className="text-[14px] font-bold text-[#111111]">آخرین سفارش‌ها</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('orders')}
                    className="text-[12px] font-semibold text-[#F04D7D] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    همه سفارش‌ها <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
                {loading ? (
                  <div className="p-6 text-center text-[13px] text-[#777777] flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری…
                  </div>
                ) : orders.length === 0 ? (
                  <div className="p-8 text-center text-[13px] text-[#777777]">هنوز سفارشی ثبت نکرده‌اید.</div>
                ) : (
                  <ul className="divide-y divide-[#F2F2F2]">
                    {orders.slice(0, 3).map((order) => (
                      <li key={order.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[13px] font-bold text-[#111111] tabular-fa" dir="ltr">
                            {order.orderNo}
                          </p>
                          <p className="text-[11px] text-[#777777] mt-1 tabular-fa">
                            {toPersianDigits(new Date(order.createdAt).toLocaleDateString('fa-IR'))} ·{' '}
                            {toPersianDigits(order.itemCount || 0)} کالا
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-[11px] px-2 py-1 border ${
                              STATUS_STYLES[order.status] || 'bg-[#F5F5F5] text-[#333333] border-[#EAEAEA]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                          <span className="text-[13px] font-bold text-[#111111] tabular-fa">
                            {formatToman(order.grandTotal)} ت
                          </span>
                          <button
                            type="button"
                            onClick={() => onNavigate('orders', order.id)}
                            className="text-[12px] text-[#111111] underline cursor-pointer"
                          >
                            جزئیات
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="border border-[#EAEAEA] p-5">
                  <h3 className="text-[13px] font-bold text-[#111111] mb-2 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> آدرس اصلی
                  </h3>
                  {addresses[0] ? (
                    <p className="text-[12px] text-[#555555] leading-relaxed">
                      {addresses[0].receiver} — {addresses[0].province}، {addresses[0].city}،{' '}
                      {addresses[0].address}
                    </p>
                  ) : (
                    <p className="text-[12px] text-[#777777]">آدرسی ثبت نشده است.</p>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('addresses')}
                    className="mt-3 text-[12px] font-semibold text-[#F04D7D] hover:underline cursor-pointer"
                  >
                    مدیریت آدرس‌ها
                  </button>
                </div>
                <div className="border border-[#EAEAEA] p-5">
                  <h3 className="text-[13px] font-bold text-[#111111] mb-2 flex items-center gap-1.5">
                    <Heart className="w-4 h-4" /> علاقه‌مندی‌ها
                  </h3>
                  <p className="text-[12px] text-[#555555]">
                    {toPersianDigits(wishlist.length)} کالا در لیست علاقه‌مندی‌های شما
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('wishlist')}
                    className="mt-3 text-[12px] font-semibold text-[#F04D7D] hover:underline cursor-pointer"
                  >
                    مشاهده لیست
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'orders' && (
            <div className="space-y-5">
              <h1 className="text-[22px] font-extrabold text-[#111111]">سفارش‌های من</h1>
              {loading ? (
                <div className="p-8 text-center text-[13px] text-[#777777] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری…
                </div>
              ) : orders.length === 0 ? (
                <div className="border border-[#EAEAEA] p-10 text-center space-y-3">
                  <Package className="w-10 h-10 mx-auto text-[#C0C0C0]" />
                  <p className="text-[14px] font-bold text-[#111111]">هنوز سفارشی ثبت نکرده‌اید</p>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="px-5 py-2.5 bg-[#111111] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    شروع خرید
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div key={order.id} className="border border-[#EAEAEA]">
                      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#FAFAFA] border-b border-[#EFEFEF]">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <span className="font-bold text-[#111111] tabular-fa" dir="ltr">
                            {order.orderNo}
                          </span>
                          <span className="text-[#777777]">·</span>
                          <span className="text-[#555555] tabular-fa">
                            {toPersianDigits(new Date(order.createdAt).toLocaleDateString('fa-IR'))}
                          </span>
                          <span
                            className={`px-2 py-0.5 border text-[11px] ${
                              STATUS_STYLES[order.status] || 'bg-white border-[#EAEAEA]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                          <span className="text-[11px] text-[#666666]">
                            پرداخت: {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[13px] font-bold tabular-fa">{formatToman(order.grandTotal)} ت</span>
                          <button
                            type="button"
                            onClick={() => onNavigate('orders', order.id)}
                            className="text-[12px] font-semibold text-[#111111] border border-[#111111] px-3 py-1.5 hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                          >
                            جزئیات سفارش
                          </button>
                        </div>
                      </div>
                      <div className="px-4 py-3 flex gap-3 overflow-x-auto no-scrollbar">
                        {(order.items || []).map((item) => (
                          <div key={item.id} className="flex items-center gap-2.5 shrink-0 w-[220px]">
                            <div className="w-12 h-14 bg-[#F5F5F5] overflow-hidden shrink-0">
                              <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[12px] font-medium text-[#111111] line-clamp-1">{item.title}</p>
                              <p className="text-[11px] text-[#777777] mt-0.5">
                                {item.size} · {item.color} · {toPersianDigits(item.quantity)} عدد
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {orderId && activeOrder && (
                <div className="border border-[#111111] p-5 space-y-4 mt-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-bold text-[#111111] tabular-fa">
                      جزئیات سفارش {activeOrder.orderNo}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('orders')}
                      className="text-[12px] text-[#777777] hover:text-[#111111] cursor-pointer"
                    >
                      بستن
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4 text-[12px] leading-relaxed">
                    <div className="space-y-1.5">
                      <p className="text-[#777777]">تحویل‌گیرنده</p>
                      <p className="text-[#111111] font-semibold">{activeOrder.receiver}</p>
                      <p className="text-[#555555] tabular-fa" dir="ltr">
                        {toPersianDigits(activeOrder.phone)}
                      </p>
                      <p className="text-[#555555]">
                        {activeOrder.province}، {activeOrder.city}، {activeOrder.address}
                        {activeOrder.postalCode ? ` — کد پستی ${activeOrder.postalCode}` : ''}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[#777777]">خلاصه مالی</p>
                      <p className="flex justify-between text-[#555555]">
                        <span>جمع کالاها</span> <span className="tabular-fa">{formatToman(activeOrder.subtotal)}</span>
                      </p>
                      <p className="flex justify-between text-[#555555]">
                        <span>تخفیف</span>{' '}
                        <span className="tabular-fa">{formatToman(activeOrder.discountTotal)}</span>
                      </p>
                      <p className="flex justify-between text-[#555555]">
                        <span>ارسال</span>{' '}
                        <span className="tabular-fa">
                          {activeOrder.shippingCost === 0 ? 'رایگان' : formatToman(activeOrder.shippingCost)}
                        </span>
                      </p>
                      <p className="flex justify-between font-bold text-[#111111] border-t border-[#EAEAEA] pt-1.5">
                        <span>مبلغ نهایی</span>{' '}
                        <span className="tabular-fa">{formatToman(activeOrder.grandTotal)} تومان</span>
                      </p>
                      {activeOrder.trackingCode && (
                        <p className="flex items-center gap-1.5 text-[#1B4C87]">
                          <Truck className="w-3.5 h-3.5" /> کد رهگیری: {activeOrder.trackingCode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[12px] font-semibold text-[#333333] mb-2">روند سفارش</p>
                    <ol className="space-y-2">
                      {(activeOrder.history || []).map((entry) => (
                        <li key={entry.id} className="flex items-start gap-2 text-[12px]">
                          <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 text-[#1F6B3B] shrink-0" />
                          <div>
                            <p className="text-[#111111] font-medium">
                              {ORDER_STATUS_LABELS[entry.toStatus as keyof typeof ORDER_STATUS_LABELS] ||
                                entry.toStatus}
                              {entry.note ? ` — ${entry.note}` : ''}
                            </p>
                            <p className="text-[11px] text-[#888888] tabular-fa">
                              {toPersianDigits(new Date(entry.createdAt).toLocaleString('fa-IR'))} · {entry.actor}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'wishlist' && (
            <div className="space-y-5">
              <h1 className="text-[22px] font-extrabold text-[#111111]">علاقه‌مندی‌های من</h1>
              {wishlist.length === 0 ? (
                <div className="border border-[#EAEAEA] p-10 text-center space-y-3">
                  <Heart className="w-10 h-10 mx-auto text-[#C0C0C0]" />
                  <p className="text-[14px] font-bold text-[#111111]">لیست علاقه‌مندی‌ها خالی است</p>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="px-5 py-2.5 bg-[#111111] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    مشاهده محصولات
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {wishlist.map((product) => (
                    <div key={product.id} className="border border-[#EAEAEA] group">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="block w-full aspect-[3/4] bg-[#F5F5F5] overflow-hidden cursor-pointer"
                      >
                        <SafeImage
                          src={product.image}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                      </button>
                      <div className="p-3 space-y-1.5">
                        <p className="text-[11px] text-[#777777]">{product.brand}</p>
                        <p className="text-[12px] font-semibold text-[#111111] line-clamp-2">{product.title}</p>
                        <p className="text-[13px] font-bold text-[#111111] tabular-fa">
                          {formatToman(product.price)} ت
                        </p>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="flex-1 py-1.5 bg-[#111111] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            مشاهده
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.del(`/account/wishlist/${product.id}`).catch(() => undefined);
                              setWishlist((prev) => prev.filter((p) => p.id !== product.id));
                              notify('از علاقه‌مندی‌ها حذف شد');
                            }}
                            className="px-2 py-1.5 border border-[#EAEAEA] text-[#C0264E] cursor-pointer"
                            aria-label="حذف از علاقه‌مندی‌ها"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'addresses' && (
            <AddressSection
              addresses={addresses}
              onChange={setAddresses}
              notify={notify}
            />
          )}

          {section === 'profile' && (
            <ProfileSection customer={customer} onSaved={() => void refreshCustomer()} notify={notify} />
          )}
        </main>
      </div>
    </div>
  );
}

function AddressSection({
  addresses,
  onChange,
  notify,
}: {
  addresses: ApiAddress[];
  onChange: (next: ApiAddress[]) => void;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [form, setForm] = useState({
    title: 'خانه',
    receiver: '',
    phone: '',
    province: 'تهران',
    city: 'تهران',
    address: '',
    postalCode: '',
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post<ApiAddress>('/account/addresses', { ...form, isDefault: addresses.length === 0 });
      onChange([...addresses, res.data]);
      setForm({ ...form, address: '', postalCode: '', receiver: '', phone: '' });
      notify('آدرس جدید ذخیره شد', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ذخیره آدرس با خطا مواجه شد', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-[22px] font-extrabold text-[#111111]">آدرس‌های من</h1>
      <div className="space-y-3">
        {addresses.length === 0 && (
          <p className="text-[13px] text-[#777777] border border-dashed border-[#E4E4E4] p-5 text-center">
            هنوز آدرسی ثبت نکرده‌اید. اولین آدرس را در فرم زیر اضافه کنید.
          </p>
        )}
        {addresses.map((entry) => (
          <div key={entry.id} className="border border-[#EAEAEA] p-4 flex items-start justify-between gap-3">
            <div className="text-[12px] leading-relaxed">
              <p className="font-bold text-[#111111]">
                {entry.title} {entry.isDefault && <span className="text-[10px] text-[#1F6B3B]">(پیش‌فرض)</span>}
              </p>
              <p className="text-[#555555] mt-1">
                {entry.receiver} — {entry.province}، {entry.city}، {entry.address}
              </p>
              <p className="text-[#777777] mt-0.5 tabular-fa" dir="ltr">
                {entry.phone} {entry.postalCode ? `· ${entry.postalCode}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await api.del(`/account/addresses/${entry.id}`).catch(() => undefined);
                onChange(addresses.filter((a) => a.id !== entry.id));
                notify('آدرس حذف شد');
              }}
              className="text-[#C0264E] hover:bg-[#FDF2F5] p-1.5 cursor-pointer"
              aria-label="حذف آدرس"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="border border-[#EAEAEA] p-5 space-y-3">
        <h2 className="text-[14px] font-bold text-[#111111] flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> افزودن آدرس جدید
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="عنوان (خانه، محل کار)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
          />
          <input
            required
            placeholder="نام تحویل‌گیرنده"
            value={form.receiver}
            onChange={(e) => setForm({ ...form, receiver: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
          />
          <input
            required
            dir="ltr"
            placeholder="09123456789"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] text-left focus:outline-none focus:border-[#111111]"
          />
          <input
            placeholder="کد پستی"
            dir="ltr"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] text-left focus:outline-none focus:border-[#111111]"
          />
          <input
            required
            placeholder="استان"
            value={form.province}
            onChange={(e) => setForm({ ...form, province: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
          />
          <input
            required
            placeholder="شهر"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
          />
        </div>
        <textarea
          required
          rows={2}
          placeholder="نشانی کامل پستی"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#111111] text-white text-[12px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          ذخیره آدرس
        </button>
      </form>
    </div>
  );
}

function ProfileSection({
  customer,
  onSaved,
  notify,
}: {
  customer: ApiCustomer;
  onSaved: () => void;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [fullName, setFullName] = useState(customer.fullName);
  const [email, setEmail] = useState(customer.email);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/account/me', { fullName, email });
      notify('اطلاعات حساب به‌روزرسانی شد', 'success');
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'به‌روزرسانی با خطا مواجه شد', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-[520px]">
      <h1 className="text-[22px] font-extrabold text-[#111111]">اطلاعات حساب</h1>
      <form onSubmit={submit} className="border border-[#EAEAEA] p-5 space-y-3">
        <div>
          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">شماره موبایل</label>
          <input
            disabled
            dir="ltr"
            value={customer.phone}
            className="w-full px-3 py-2.5 border border-[#EFEFEF] bg-[#FAFAFA] text-[12px] text-left text-[#777777] tabular-fa"
          />
        </div>
        <div>
          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">نام و نام خانوادگی</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2.5 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">ایمیل</label>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 border border-[#DCDCDC] text-[12px] text-left focus:outline-none focus:border-[#111111]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#111111] text-white text-[12px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          ذخیره تغییرات
        </button>
      </form>
    </div>
  );
}
