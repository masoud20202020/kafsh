import { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, RefreshCw, UserRound, Plus, Pencil, Trash2 } from 'lucide-react';
import { ApiCustomer, ApiOrder, ORDER_STATUS_LABELS, api } from '../../lib/api';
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
  Toggle,
  useDebounced,
} from '../ui';
import { can, useAdminAuth } from '../AdminAuthContext';

type CustomerRow = ApiCustomer & {
  isBlocked: boolean;
  marketingOptIn: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
  ordersCount?: number;
  totalSpent?: number;
};

interface CustomerDetail extends CustomerRow {
  orders: ApiOrder[];
  addresses: { id: string; title: string; receiver: string; province: string; city: string; address: string; postalCode: string }[];
  wishlist: { id: string; title: string; image: string; price: number }[];
}

export function CustomersSection({
  openOrder,
}: {
  openOrder: (orderId: string) => void;
}) {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'operator');
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<CustomerRow[]>(
        '/admin/customers',
        { page, limit: 20, search: debounced || undefined, status: status === 'blocked' ? 'blocked' : undefined },
        'admin'
      );
      setRows(res.data);
      setMeta({ page: res.meta?.page || 1, total: res.meta?.total || res.data.length, totalPages: res.meta?.totalPages || 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت مشتریان ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, [page, debounced, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const openDetail = async (customer: CustomerRow) => {
    try {
      const res = await api.get<CustomerDetail>(`/admin/customers/${customer.id}`, undefined, 'admin');
      setDetail(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت اطلاعات مشتری ناموفق بود');
    }
  };

  const toggleBlock = async (blocked: boolean) => {
    if (!detail || !canEdit) return;
    setSaving(true);
    try {
      const res = await api.patch<CustomerRow>(`/admin/customers/${detail.id}`, { isBlocked: blocked }, 'admin');
      setDetail({ ...detail, isBlocked: res.data.isBlocked });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تغییر وضعیت مشتری ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="مشتریان"
        description="پرونده مشتری، سفارش‌ها، آدرس‌ها و وضعیت دسترسی"
        actions={
          <>
            <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="نام، موبایل یا ایمیل…" />
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </>
        }
      />

      <TabBar
        tabs={[
          { key: 'all', label: 'همه مشتریان' },
          { key: 'blocked', label: 'مسدود' },
        ]}
        active={status}
        onChange={(key) => {
          setStatus(key);
          setPage(1);
        }}
      />

      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}

      <Card>
        <DataTable
          rows={rows}
          loading={loading}
          rowKey={(row) => row.id}
          onRowClick={openDetail}
          emptyTitle="مشتری‌ای پیدا نشد"
          columns={[
            {
              key: 'name',
              header: 'مشتری',
              render: (row) => (
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 bg-[#F2F2F2] flex items-center justify-center">
                    <UserRound className="w-3.5 h-3.5 text-[#888888]" />
                  </span>
                  <div>
                    <p className="font-medium text-[#111111]">{row.fullName || 'بدون نام'}</p>
                    <p className="text-[10px] text-[#888888] tabular-fa" dir="ltr">
                      {row.phone}
                    </p>
                  </div>
                </div>
              ),
            },
            { key: 'email', header: 'ایمیل', render: (row) => <span className="text-[11px] text-[#555555]" dir="ltr">{row.email || '—'}</span> },
            {
              key: 'orders',
              header: 'سفارش‌ها',
              render: (row) => <span className="tabular-fa text-[11px]">{toPersianDigits(row.ordersCount || 0)}</span>,
            },
            {
              key: 'spent',
              header: 'مجموع خرید',
              render: (row) => <span className="tabular-fa text-[11px]">{formatToman(row.totalSpent || 0)} ت</span>,
            },
            {
              key: 'joined',
              header: 'عضویت',
              render: (row) => (
                <span className="tabular-fa text-[10px] text-[#777777]">
                  {toPersianDigits(new Date(row.createdAt).toLocaleDateString('fa-IR'))}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'وضعیت',
              render: (row) =>
                row.isBlocked ? <Badge tone="danger">مسدود</Badge> : <Badge tone="success">فعال</Badge>,
            },
          ]}
        />
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `پرونده مشتری — ${detail.fullName || detail.phone}` : ''}
        width="max-w-[760px]"
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3 text-[12px]">
              <div className="border border-[#EFEFEF] p-3">
                <p className="text-[10px] text-[#888888]">موبایل</p>
                <p className="tabular-fa" dir="ltr">
                  {detail.phone}
                </p>
                <p className="text-[10px] text-[#888888] mt-1.5">ایمیل</p>
                <p dir="ltr">{detail.email || '—'}</p>
              </div>
              <div className="border border-[#EFEFEF] p-3">
                <p className="text-[10px] text-[#888888]">سفارش‌ها</p>
                <p className="tabular-fa">{toPersianDigits(detail.ordersCount || 0)} سفارش</p>
                <p className="text-[10px] text-[#888888] mt-1.5">مجموع خرید</p>
                <p className="tabular-fa">{formatToman(detail.totalSpent || 0)} ت</p>
              </div>
              <div className="border border-[#EFEFEF] p-3">
                <p className="text-[10px] text-[#888888]">وضعیت دسترسی</p>
                <div className="mt-1 flex items-center gap-2">
                  {detail.isBlocked ? (
                    <Badge tone="danger">
                      <Ban className="w-3 h-3 ml-1" /> مسدود
                    </Badge>
                  ) : (
                    <Badge tone="success">
                      <CheckCircle2 className="w-3 h-3 ml-1" /> فعال
                    </Badge>
                  )}
                </div>
                {canEdit && (
                  <Button
                    size="sm"
                    variant={detail.isBlocked ? 'success' : 'danger'}
                    className="mt-2"
                    loading={saving}
                    onClick={() => toggleBlock(!detail.isBlocked)}
                  >
                    {detail.isBlocked ? 'رفع مسدودی' : 'مسدود کردن'}
                  </Button>
                )}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold mb-2">سفارش‌های مشتری</p>
              <div className="border border-[#EFEFEF] divide-y divide-[#F5F5F5] max-h-[200px] overflow-y-auto">
                {detail.orders.length === 0 && <p className="p-3 text-[11px] text-[#888888]">سفارشی ندارد.</p>}
                {detail.orders.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => {
                      setDetail(null);
                      openOrder(order.id);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-[11px] hover:bg-[#FAFAFA] cursor-pointer text-right"
                  >
                    <span className="tabular-fa font-medium" dir="ltr">
                      {order.orderNo}
                    </span>
                    <span className="text-[#666666]">{ORDER_STATUS_LABELS[order.status]}</span>
                    <span className="tabular-fa">{formatToman(order.grandTotal)} ت</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold mb-2">آدرس‌ها</p>
              {detail.addresses.length === 0 ? (
                <p className="text-[11px] text-[#888888]">آدرسی ثبت نشده است.</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.addresses.map((address) => (
                    <li key={address.id} className="text-[11px] text-[#444444] border border-[#F0F0F0] p-2.5">
                      <strong className="text-[#111111]">{address.title}</strong> — {address.receiver} ·{' '}
                      {address.province}، {address.city}، {address.address}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-[#F0F0F0] pt-3">
              <Toggle
                checked={detail.marketingOptIn}
                onChange={async (value) => {
                  if (!canEdit) return;
                  try {
                    await api.patch(`/admin/customers/${detail.id}`, { marketingOptIn: value }, 'admin');
                    setDetail({ ...detail, marketingOptIn: value });
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'به‌روزرسانی ناموفق بود');
                  }
                }}
                label="عضویت در خبرنامه / دریافت پیشنهادها"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function CouponsSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'admin');
  const [rows, setRows] = useState<
    {
      id: string;
      code: string;
      type: string;
      value: number;
      minSubtotal: number;
      maxDiscount: number;
      usageLimit: number;
      usedCount: number;
      perCustomerLimit: number;
      startsAt?: string | null;
      expiresAt?: string | null;
      isActive: boolean;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<Record<string, string | boolean> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<typeof rows>('/admin/coupons', undefined, 'admin');
      setRows(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت کدهای تخفیف ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!editor) return;
    setSaving(true);
    try {
      const payload = {
        code: String(editor.code || ''),
        type: String(editor.type || 'percent'),
        value: Number(editor.value || 0),
        minSubtotal: Number(editor.minSubtotal || 0),
        maxDiscount: Number(editor.maxDiscount || 0),
        usageLimit: Number(editor.usageLimit || 0),
        perCustomerLimit: Number(editor.perCustomerLimit || 1),
        startsAt: editor.startsAt ? String(editor.startsAt) : null,
        expiresAt: editor.expiresAt ? String(editor.expiresAt) : null,
        isActive: Boolean(editor.isActive),
      };
      if (editor.id) await api.patch(`/admin/coupons/${editor.id}`, payload, 'admin');
      else await api.post('/admin/coupons', payload, 'admin');
      setEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره کد تخفیف ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="کدهای تخفیف"
        description="ساخت کمپین تخفیف درصدی یا مبلغی با محدودیت استفاده"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            {canEdit && (
              <Button
                size="sm"
                onClick={() =>
                  setEditor({
                    code: '',
                    type: 'percent',
                    value: '10',
                    minSubtotal: '0',
                    maxDiscount: '0',
                    usageLimit: '0',
                    perCustomerLimit: '1',
                    startsAt: '',
                    expiresAt: '',
                    isActive: true,
                  })
                }
              >
                <PlusIcon /> کد جدید
              </Button>
            )}
          </>
        }
      />
      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}
      <Card>
        <DataTable
          rows={rows}
          loading={loading}
          rowKey={(row) => row.id}
          emptyTitle="کد تخفیفی ثبت نشده است"
          columns={[
            { key: 'code', header: 'کد', render: (row) => <span className="font-bold tabular-fa" dir="ltr">{row.code}</span> },
            {
              key: 'value',
              header: 'مقدار',
              render: (row) => (
                <span className="tabular-fa text-[11px]">
                  {row.type === 'percent' ? `${toPersianDigits(row.value)}%` : `${formatToman(row.value)} ت`}
                </span>
              ),
            },
            {
              key: 'min',
              header: 'حداقل سفارش',
              render: (row) => <span className="tabular-fa text-[11px]">{formatToman(row.minSubtotal)}</span>,
            },
            {
              key: 'usage',
              header: 'استفاده',
              render: (row) => (
                <span className="tabular-fa text-[11px]">
                  {toPersianDigits(row.usedCount)} / {row.usageLimit ? toPersianDigits(row.usageLimit) : '∞'}
                </span>
              ),
            },
            {
              key: 'expires',
              header: 'انقضا',
              render: (row) => (
                <span className="tabular-fa text-[10px] text-[#777777]">
                  {row.expiresAt ? toPersianDigits(new Date(row.expiresAt).toLocaleDateString('fa-IR')) : 'بدون انقضا'}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'وضعیت',
              render: (row) => <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'فعال' : 'غیرفعال'}</Badge>,
            },
            {
              key: 'actions',
              header: '',
              render: (row) =>
                canEdit ? (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setEditor({
                          id: row.id,
                          code: row.code,
                          type: row.type,
                          value: String(row.value),
                          minSubtotal: String(row.minSubtotal),
                          maxDiscount: String(row.maxDiscount),
                          usageLimit: String(row.usageLimit),
                          perCustomerLimit: String(row.perCustomerLimit),
                          startsAt: row.startsAt ? row.startsAt.slice(0, 10) : '',
                          expiresAt: row.expiresAt ? row.expiresAt.slice(0, 10) : '',
                          isActive: row.isActive,
                        })
                      }
                      className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.del(`/admin/coupons/${row.id}`, 'admin').catch(() => undefined);
                        await load();
                      }}
                      className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(editor)}
        onClose={() => setEditor(null)}
        title={editor?.id ? 'ویرایش کد تخفیف' : 'کد تخفیف جدید'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditor(null)}>
              انصراف
            </Button>
            <Button size="sm" onClick={save} loading={saving}>
              ذخیره
            </Button>
          </>
        }
      >
        {editor && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="کد تخفیف" required>
                <Input
                  dir="ltr"
                  value={String(editor.code || '')}
                  onChange={(event) => setEditor({ ...editor, code: event.target.value.toUpperCase() })}
                  placeholder="DIGI20"
                />
              </Field>
              <Field label="نوع تخفیف">
                <Select
                  value={String(editor.type)}
                  onChange={(event) => setEditor({ ...editor, type: event.target.value })}
                  options={[
                    { value: 'percent', label: 'درصدی' },
                    { value: 'fixed', label: 'مبلغ ثابت' },
                  ]}
                />
              </Field>
              <Field label="مقدار" required>
                <Input
                  dir="ltr"
                  type="number"
                  value={String(editor.value || '')}
                  onChange={(event) => setEditor({ ...editor, value: event.target.value })}
                />
              </Field>
              <Field label="حداقل مبلغ سفارش">
                <Input
                  dir="ltr"
                  type="number"
                  value={String(editor.minSubtotal || '')}
                  onChange={(event) => setEditor({ ...editor, minSubtotal: event.target.value })}
                />
              </Field>
              <Field label="سقف تخفیف (۰ = بی‌سقف)">
                <Input
                  dir="ltr"
                  type="number"
                  value={String(editor.maxDiscount || '')}
                  onChange={(event) => setEditor({ ...editor, maxDiscount: event.target.value })}
                />
              </Field>
              <Field label="ظرفیت کل استفاده (۰ = نامحدود)">
                <Input
                  dir="ltr"
                  type="number"
                  value={String(editor.usageLimit || '')}
                  onChange={(event) => setEditor({ ...editor, usageLimit: event.target.value })}
                />
              </Field>
              <Field label="سقف استفاده هر مشتری">
                <Input
                  dir="ltr"
                  type="number"
                  value={String(editor.perCustomerLimit || '')}
                  onChange={(event) => setEditor({ ...editor, perCustomerLimit: event.target.value })}
                />
              </Field>
              <Field label="تاریخ شروع">
                <Input
                  dir="ltr"
                  type="date"
                  value={String(editor.startsAt || '')}
                  onChange={(event) => setEditor({ ...editor, startsAt: event.target.value })}
                />
              </Field>
              <Field label="تاریخ انقضا">
                <Input
                  dir="ltr"
                  type="date"
                  value={String(editor.expiresAt || '')}
                  onChange={(event) => setEditor({ ...editor, expiresAt: event.target.value })}
                />
              </Field>
            </div>
            <Toggle checked={Boolean(editor.isActive)} onChange={(value) => setEditor({ ...editor, isActive: value })} label="فعال" />
          </div>
        )}
      </Modal>
    </div>
  );
}

const PlusIcon = () => <Plus className="w-3.5 h-3.5" />;
const PencilIcon = () => <Pencil className="w-3.5 h-3.5" />;

