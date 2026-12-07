import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Truck, RefreshCw, Printer } from 'lucide-react';
import {
  ApiOrder,
  ORDER_STATUS_LABELS,
  OrderStatus,
  PAYMENT_STATUS_LABELS,
  api,
} from '../../lib/api';
import { formatToman, toPersianDigits } from '../../data/catalog';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TabBar,
  Textarea,
  useDebounced,
} from '../ui';
import { useAdminAuth, can } from '../AdminAuthContext';

const STATUS_TABS: { key: string; label: string }[] = [
  { key: 'all', label: 'همه' },
  { key: 'pending_payment', label: 'در انتظار پرداخت' },
  { key: 'processing', label: 'در حال پردازش' },
  { key: 'shipped', label: 'ارسال شده' },
  { key: 'delivered', label: 'تحویل شده' },
  { key: 'canceled', label: 'لغو شده' },
  { key: 'returned', label: 'مرجوع شده' },
];

const STATUS_TONE: Record<string, 'neutral' | 'success' | 'danger' | 'warn' | 'info' | 'purple'> = {
  pending_payment: 'warn',
  processing: 'info',
  shipped: 'info',
  delivered: 'success',
  canceled: 'danger',
  returned: 'purple',
};

export function OrdersSection({
  openOrderId,
  onOpenOrder,
  onCloseOrder,
}: {
  openOrderId?: string;
  onOpenOrder: (id: string) => void;
  onCloseOrder: () => void;
}) {
  const { admin } = useAdminAuth();
  const [rows, setRows] = useState<ApiOrder[]>([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<ApiOrder | null>(null);
  const [statusDraft, setStatusDraft] = useState<{ status: OrderStatus; note: string; trackingCode: string }>({
    status: 'processing',
    note: '',
    trackingCode: '',
  });
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiOrder[]>(
        '/admin/orders',
        { page, limit: 20, status, search: debouncedSearch || undefined },
        'admin'
      );
      setRows(res.data);
      setMeta({ page: res.meta?.page || 1, total: res.meta?.total || res.data.length, totalPages: res.meta?.totalPages || 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت سفارش‌ها ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!openOrderId) {
      setDetail(null);
      return;
    }
    api
      .get<ApiOrder>(`/admin/orders/${openOrderId}`, undefined, 'admin')
      .then((res) => {
        setDetail(res.data);
        setStatusDraft({ status: res.data.status, note: '', trackingCode: res.data.trackingCode || '' });
        setAdminNote(res.data.adminNote || '');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'دریافت سفارش ناموفق بود'));
  }, [openOrderId]);

  const applyStatus = async () => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.patch<ApiOrder>(
        `/admin/orders/${detail.id}/status`,
        { status: statusDraft.status, note: statusDraft.note, trackingCode: statusDraft.trackingCode },
        'admin'
      );
      setDetail(res.data);
      setStatusDraft({ status: res.data.status, note: '', trackingCode: res.data.trackingCode || '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const res = await api.patch<ApiOrder>(`/admin/orders/${detail.id}`, { adminNote }, 'admin');
      setDetail(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره یادداشت ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const token = window.localStorage.getItem('kf_admin_token');
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    fetch(`/api/admin/orders/export.csv?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'orders.csv';
        link.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => setError('خروجی CSV ناموفق بود'));
  };

  const columns = useMemo(
    () => [
      {
        key: 'no',
        header: 'شماره سفارش',
        render: (order: ApiOrder) => (
          <span className="tabular-fa font-semibold text-[#111111]" dir="ltr">
            {order.orderNo}
          </span>
        ),
      },
      {
        key: 'customer',
        header: 'مشتری',
        render: (order: ApiOrder) => (
          <div>
            <p className="text-[#111111]">{order.receiver}</p>
            <p className="text-[10px] text-[#888888] tabular-fa" dir="ltr">
              {order.phone}
            </p>
          </div>
        ),
      },
      {
        key: 'items',
        header: 'اقلام',
        render: (order: ApiOrder) => (
          <span className="tabular-fa text-[#555555]">{toPersianDigits(order.itemCount || 0)} کالا</span>
        ),
      },
      {
        key: 'status',
        header: 'وضعیت',
        render: (order: ApiOrder) => (
          <div className="flex flex-col gap-1">
            <Badge tone={STATUS_TONE[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>
            <span className="text-[10px] text-[#888888]">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</span>
          </div>
        ),
      },
      {
        key: 'total',
        header: 'مبلغ',
        render: (order: ApiOrder) => (
          <span className="tabular-fa font-semibold">{formatToman(order.grandTotal)} ت</span>
        ),
      },
      {
        key: 'date',
        header: 'تاریخ',
        render: (order: ApiOrder) => (
          <span className="tabular-fa text-[11px] text-[#777777]">
            {toPersianDigits(new Date(order.createdAt).toLocaleDateString('fa-IR'))}
          </span>
        ),
      },
      {
        key: 'actions',
        header: '',
        render: (order: ApiOrder) => (
          <Button size="sm" variant="outline" onClick={() => onOpenOrder(order.id)}>
            مشاهده
          </Button>
        ),
      },
    ],
    [onOpenOrder]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت سفارش‌ها"
        description="بررسی، تغییر وضعیت، ثبت کد رهگیری و خروجی گرفتن"
        actions={
          <>
            <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="شماره سفارش، نام یا موبایل…" />
            {can(admin?.role, 'admin') && (
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <Download className="w-3.5 h-3.5" /> خروجی CSV
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" /> بازآوری
            </Button>
          </>
        }
      />

      <TabBar tabs={STATUS_TABS} active={status} onChange={(key) => { setStatus(key); setPage(1); }} />

      {error && (
        <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>
      )}

      <Card>
        <DataTable
          rows={rows}
          columns={columns}
          loading={loading}
          rowKey={(order) => order.id}
          emptyTitle="سفارشی با این مشخصات یافت نشد"
          emptyHint="فیلتر وضعیت یا عبارت جستجو را تغییر دهید."
        />
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => {
          setDetail(null);
          onCloseOrder();
        }}
        title={detail ? `سفارش ${detail.orderNo}` : 'جزئیات سفارش'}
        width="max-w-[820px]"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> چاپ
            </Button>
            <Button
              size="sm"
              onClick={applyStatus}
              loading={saving}
              disabled={!detail || (detail.status === statusDraft.status && !statusDraft.note)}
            >
              <Truck className="w-3.5 h-3.5" /> ثبت تغییر وضعیت
            </Button>
          </>
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 text-[12px]">
              <div className="border border-[#EFEFEF] p-3">
                <p className="text-[10px] text-[#888888] mb-1">مشتری / گیرنده</p>
                <p className="font-semibold text-[#111111]">{detail.receiver}</p>
                <p className="text-[#555555] tabular-fa" dir="ltr">
                  {detail.phone}
                </p>
              </div>
              <div className="border border-[#EFEFEF] p-3">
                <p className="text-[10px] text-[#888888] mb-1">نشانی</p>
                <p className="text-[#333333] leading-relaxed">
                  {detail.province}، {detail.city}، {detail.address}
                </p>
                {detail.postalCode && <p className="text-[10px] text-[#777777] mt-1">کد پستی {detail.postalCode}</p>}
              </div>
              <div className="border border-[#EFEFEF] p-3 space-y-1">
                <p className="text-[10px] text-[#888888]">وضعیت و پرداخت</p>
                <Badge tone={STATUS_TONE[detail.status]}>{ORDER_STATUS_LABELS[detail.status]}</Badge>
                <p className="text-[11px] text-[#555555]">
                  {detail.paymentMethod === 'cod' ? 'پرداخت در محل' : 'پرداخت اینترنتی'} ·{' '}
                  {PAYMENT_STATUS_LABELS[detail.paymentStatus]}
                </p>
                {detail.trackingCode && (
                  <p className="text-[11px] text-[#1B4C87]">رهگیری: {detail.trackingCode}</p>
                )}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold mb-2">اقلام سفارش</p>
              <div className="border border-[#EFEFEF] divide-y divide-[#F5F5F5]">
                {(detail.items || []).map((item) => (
                  <div key={item.id} className="p-2.5 flex items-center gap-2.5">
                    <div className="w-9 h-11 bg-[#F4F4F4] overflow-hidden shrink-0">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] text-[#111111] truncate">{item.title}</p>
                      <p className="text-[10px] text-[#888888]">
                        {item.brand} · سایز {item.size} · {item.color} · {toPersianDigits(item.quantity)} عدد
                      </p>
                    </div>
                    <span className="text-[11px] tabular-fa">{formatToman(item.lineTotal)} ت</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 text-[12px] border border-[#EFEFEF] p-3">
                <p className="flex justify-between text-[#555555]">
                  <span>جمع کالاها</span>
                  <span className="tabular-fa">{formatToman(detail.subtotal)}</span>
                </p>
                <p className="flex justify-between text-[#555555]">
                  <span>تخفیف {detail.couponCode ? `(${detail.couponCode})` : ''}</span>
                  <span className="tabular-fa">{formatToman(detail.discountTotal)}</span>
                </p>
                <p className="flex justify-between text-[#555555]">
                  <span>ارسال</span>
                  <span className="tabular-fa">{detail.shippingCost === 0 ? 'رایگان' : formatToman(detail.shippingCost)}</span>
                </p>
                <p className="flex justify-between font-bold text-[#111111] border-t border-[#EFEFEF] pt-1.5">
                  <span>مبلغ نهایی</span>
                  <span className="tabular-fa">{formatToman(detail.grandTotal)} تومان</span>
                </p>
              </div>

              <div className="space-y-2.5">
                <Field label="تغییر وضعیت سفارش">
                  <Select
                    value={statusDraft.status}
                    onChange={(event) =>
                      setStatusDraft({ ...statusDraft, status: event.target.value as OrderStatus })
                    }
                    options={STATUS_TABS.filter((tab) => tab.key !== 'all').map((tab) => ({
                      value: tab.key,
                      label: tab.label,
                    }))}
                  />
                </Field>
                <Field label="کد رهگیری پستی">
                  <Input
                    dir="ltr"
                    value={statusDraft.trackingCode}
                    onChange={(event) => setStatusDraft({ ...statusDraft, trackingCode: event.target.value })}
                    placeholder="TRK-123456"
                  />
                </Field>
                <Field label="یادداشت تغییر وضعیت">
                  <Input
                    value={statusDraft.note}
                    onChange={(event) => setStatusDraft({ ...statusDraft, note: event.target.value })}
                    placeholder="مثال: تحویل به پست پیشتاز"
                  />
                </Field>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold mb-1.5">یادداشت داخلی</p>
              <Textarea rows={2} value={adminNote} onChange={(event) => setAdminNote(event.target.value)} />
              <Button size="sm" variant="outline" className="mt-2" onClick={saveNote} loading={saving}>
                ذخیره یادداشت
              </Button>
            </div>

            {detail.note && (
              <p className="text-[11px] text-[#555555] bg-[#FAFAFA] border border-[#EFEFEF] p-2.5">
                یادداشت مشتری: {detail.note}
              </p>
            )}

            <div>
              <p className="text-[12px] font-semibold mb-2">تاریخچه وضعیت</p>
              <ol className="space-y-1.5">
                {(detail.history || []).map((entry) => (
                  <li key={entry.id} className="text-[11px] flex items-start gap-2">
                    <ExternalLink className="w-3 h-3 mt-0.5 text-[#999999] shrink-0" />
                    <span className="text-[#333333]">
                      {ORDER_STATUS_LABELS[entry.toStatus as OrderStatus] || entry.toStatus}
                      {entry.note ? ` — ${entry.note}` : ''}
                      <span className="text-[#999999] tabular-fa mr-1.5">
                        ({toPersianDigits(new Date(entry.createdAt).toLocaleString('fa-IR'))} · {entry.actor})
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
