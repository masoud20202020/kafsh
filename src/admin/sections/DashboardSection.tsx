import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Users,
  Package,
  MessageSquareQuote,
  TicketPercent,
  Mail,
  Wallet,
  AlertTriangle,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { ApiOrder, ORDER_STATUS_LABELS, api } from '../../lib/api';
import { formatToman, toPersianDigits } from '../../data/catalog';
import { Badge, Button, Card, PageHeader, RevenueBarChart, cx } from '../ui';

interface DashboardData {
  range: { days: number; since: string };
  totals: {
    revenue: number;
    orders: number;
    awaitingPayment: number;
    openOrders: number;
    canceled: number;
    avgOrderValue: number;
  };
  period: { revenue: number; orders: number; revenueGrowth: number; ordersGrowth: number };
  revenueSeries: { day: string; revenue: number; orders: number }[];
  statusBreakdown: { status: string; count: number; amount: number }[];
  topProducts: { id: string; title: string; image: string; price: number; sold_count: number; revenue: number }[];
  lowStock: { id: string; title: string; image: string; sku: string; stock: number }[];
  recentOrders: ApiOrder[];
  counts: {
    products: number;
    activeProducts: number;
    customers: number;
    newCustomers: number;
    pendingReviews: number;
    pendingQuestions: number;
    newMessages: number;
    activeCoupons: number;
    subscribers: number;
  };
}

const RANGES = [
  { days: 7, label: '۷ روز' },
  { days: 30, label: '۳۰ روز' },
  { days: 90, label: '۹۰ روز' },
];

export function DashboardSection({
  onNavigate,
  onOpenOrder,
}: {
  onNavigate: (section: string) => void;
  onOpenOrder: (orderId: string) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<DashboardData>('/admin/dashboard', { days }, 'admin')
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'دریافت آمار ناموفق بود');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-[12px] text-[#888888] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال محاسبه آمار…
      </div>
    );
  }
  if (error) return <p className="text-[12px] text-[#C0264E] p-4 border border-[#F5D9E1] bg-[#FDF2F5]">{error}</p>;
  if (!data) return null;

  const kpis = [
    {
      label: 'درآمد دوره',
      value: `${formatToman(data.period.revenue)} ت`,
      icon: Wallet,
      growth: data.period.revenueGrowth,
    },
    {
      label: 'سفارش‌های دوره',
      value: toPersianDigits(data.period.orders),
      icon: ShoppingBag,
      growth: data.period.ordersGrowth,
    },
    {
      label: 'میانگین ارزش سفارش',
      value: `${formatToman(data.totals.avgOrderValue)} ت`,
      icon: TrendingUp,
    },
    {
      label: 'مشتریان جدید',
      value: toPersianDigits(data.counts.newCustomers),
      icon: Users,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="داشبورد فروش"
        description="نمای کلی عملکرد فروشگاه، سفارش‌ها و موجودی"
        actions={
          <div className="flex gap-1">
            {RANGES.map((range) => (
              <button
                key={range.days}
                type="button"
                onClick={() => setDays(range.days)}
                className={cx(
                  'px-3 py-1.5 text-[11px] font-medium cursor-pointer transition-colors',
                  days === range.days ? 'bg-[#111111] text-white' : 'bg-white border border-[#E2E2E2] text-[#444444]'
                )}
              >
                {range.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white border border-[#EAEAEA] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-[#888888]">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[#BBBBBB]" />
              </div>
              <p className="text-[17px] font-extrabold text-[#111111] tabular-fa">{kpi.value}</p>
              {typeof kpi.growth === 'number' && (
                <p
                  className={cx(
                    'text-[10px] mt-1 flex items-center gap-1 tabular-fa',
                    kpi.growth >= 0 ? 'text-[#1F6B3B]' : 'text-[#C0264E]'
                  )}
                >
                  {kpi.growth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {toPersianDigits(Math.abs(kpi.growth))}% نسبت به دوره قبل
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="فروش روزانه" description={`${toPersianDigits(days)} روز گذشته`} className="lg:col-span-2">
          <div className="p-4">
            <RevenueBarChart data={data.revenueSeries} />
            <div className="flex items-center justify-between mt-3 text-[11px] text-[#888888] tabular-fa">
              <span>مجموع دوره: {formatToman(data.period.revenue)} تومان</span>
              <span>{toPersianDigits(data.period.orders)} سفارش</span>
            </div>
          </div>
        </Card>

        <Card title="وضعیت سفارش‌ها">
          <ul className="divide-y divide-[#F3F3F3]">
            {data.statusBreakdown.map((row) => (
              <li key={row.status} className="px-4 py-2.5 flex items-center justify-between text-[12px]">
                <span className="text-[#444444]">{ORDER_STATUS_LABELS[row.status as keyof typeof ORDER_STATUS_LABELS] || row.status}</span>
                <span className="tabular-fa text-[#111111] font-semibold">{toPersianDigits(row.count)}</span>
              </li>
            ))}
          </ul>
          <div className="p-3 border-t border-[#F0F0F0] grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-[#C0264E] hover:underline cursor-pointer text-right"
            >
              {toPersianDigits(data.totals.awaitingPayment)} سفارش در انتظار پرداخت
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-[#1B4C87] hover:underline cursor-pointer text-right"
            >
              {toPersianDigits(data.totals.openOrders)} سفارش در جریان
            </button>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card
          title="پرفروش‌ترین محصولات"
          actions={
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-[11px] text-[#111111] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              همه محصولات <ArrowLeft className="w-3 h-3" />
            </button>
          }
        >
          <ul className="divide-y divide-[#F3F3F3]">
            {data.topProducts.map((product, index) => (
              <li key={product.id} className="px-4 py-2.5 flex items-center gap-3">
                <span className="text-[11px] text-[#AAAAAA] w-4 tabular-fa">{toPersianDigits(index + 1)}</span>
                <div className="w-8 h-10 bg-[#F4F4F4] overflow-hidden shrink-0">
                  <img src={product.image} alt={product.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium text-[#111111] truncate">{product.title}</p>
                  <p className="text-[10px] text-[#888888] tabular-fa">
                    {toPersianDigits(product.sold_count)} فروش · {formatToman(product.price)} ت
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#1F6B3B] tabular-fa whitespace-nowrap">
                  {formatToman(product.revenue)} ت
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="هشدار موجودی"
          description="محصولات با موجودی کمتر از ۵ عدد"
          actions={
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-[11px] text-[#111111] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              مدیریت انبار <ArrowLeft className="w-3 h-3" />
            </button>
          }
        >
          {data.lowStock.length === 0 ? (
            <p className="p-4 text-[12px] text-[#888888]">همه محصولات موجودی کافی دارند.</p>
          ) : (
            <ul className="divide-y divide-[#F3F3F3]">
              {data.lowStock.map((product) => (
                <li key={product.id} className="px-4 py-2.5 flex items-center gap-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B7791F] shrink-0" />
                  <span className="text-[12px] text-[#333333] flex-1 truncate">{product.title}</span>
                  <Badge tone={product.stock === 0 ? 'danger' : 'warn'}>
                    {product.stock === 0 ? 'ناموجود' : `${toPersianDigits(product.stock)} عدد`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="سفارش‌های اخیر"
        actions={
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="text-[11px] text-[#111111] inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            مدیریت سفارش‌ها <ArrowLeft className="w-3 h-3" />
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-[#FAFAFA] border-b border-[#EFEFEF] text-[11px] text-[#777777]">
                <th className="px-3 py-2 font-semibold">شماره سفارش</th>
                <th className="px-3 py-2 font-semibold">مشتری</th>
                <th className="px-3 py-2 font-semibold">وضعیت</th>
                <th className="px-3 py-2 font-semibold">مبلغ</th>
                <th className="px-3 py-2 font-semibold">تاریخ</th>
                <th className="px-3 py-2 font-semibold" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3]">
              {data.recentOrders.map((order) => (
                <tr key={order.id} className="text-[12px]">
                  <td className="px-3 py-2.5 tabular-fa font-medium" dir="ltr">
                    {order.orderNo}
                  </td>
                  <td className="px-3 py-2.5">
                    {order.receiver}
                    <span className="block text-[10px] text-[#888888] tabular-fa" dir="ltr">
                      {order.phone}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      tone={
                        order.status === 'delivered'
                          ? 'success'
                          : order.status === 'canceled'
                          ? 'danger'
                          : order.status === 'pending_payment'
                          ? 'warn'
                          : 'info'
                      }
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 tabular-fa">{formatToman(order.grandTotal)} ت</td>
                  <td className="px-3 py-2.5 tabular-fa text-[11px] text-[#777777]">
                    {toPersianDigits(new Date(order.createdAt).toLocaleDateString('fa-IR'))}
                  </td>
                  <td className="px-3 py-2.5">
                    <Button size="sm" variant="outline" onClick={() => onOpenOrder(order.id)}>
                      جزئیات
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'در انتظار تأیید نظر',
            value: data.counts.pendingReviews,
            icon: MessageSquareQuote,
            section: 'reviews',
          },
          {
            label: 'پرسش بی‌پاسخ',
            value: data.counts.pendingQuestions,
            icon: MessageSquareQuote,
            section: 'reviews',
          },
          { label: 'محصولات فعال', value: data.counts.activeProducts, icon: Package, section: 'products' },
          { label: 'کد تخفیف فعال', value: data.counts.activeCoupons, icon: TicketPercent, section: 'coupons' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.section)}
              className="bg-white border border-[#EAEAEA] p-4 text-right hover:border-[#111111] transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-[#BBBBBB] mb-2" />
              <p className="text-[11px] text-[#888888]">{item.label}</p>
              <p className="text-[16px] font-bold tabular-fa mt-0.5">{toPersianDigits(item.value)}</p>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-[#999999] flex items-center gap-1.5">
        <Mail className="w-3.5 h-3.5" />
        {toPersianDigits(data.counts.newMessages)} پیام جدید از فرم تماس ·{' '}
        {toPersianDigits(data.counts.subscribers)} عضو خبرنامه
      </p>
    </div>
  );
}
