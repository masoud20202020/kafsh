import { useCallback, useEffect, useState } from 'react';
import { Save, RefreshCw, ShieldCheck, Trash2, Plus, Mail, PhoneCall, History } from 'lucide-react';
import { ApiAdmin, ROLE_LABELS, api } from '../../lib/api';
import { toPersianDigits } from '../../data/catalog';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  TabBar,
  Textarea,
  Toggle,
} from '../ui';
import { can, useAdminAuth } from '../AdminAuthContext';

/* ------------------------------- settings ------------------------------ */

interface SettingsForm {
  storeName: string;
  storeNameEn: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  currency: string;
  freeShippingThreshold: string;
  standardShippingCost: string;
  expressShippingCost: string;
  returnWindowDays: string;
  announcement: string;
  instagram: string;
  telegram: string;
  aboutText: string;
  codEnabled: boolean;
  onlinePaymentEnabled: boolean;
}

export function SettingsSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'admin');
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<
    { id: string; name: string; phone: string; email: string; subject: string; message: string; status: string; created_at: string }[]
  >([]);
  const [tab, setTab] = useState<'general' | 'messages' | 'audit'>('general');
  const [audit, setAudit] = useState<
    { id: number; admin_name: string; action: string; entity: string; entity_id: string; created_at: string }[]
  >([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<Record<string, string | boolean>>('/admin/settings', undefined, 'admin');
      const data = res.data;
      setForm({
        storeName: String(data.storeName || ''),
        storeNameEn: String(data.storeNameEn || ''),
        supportPhone: String(data.supportPhone || ''),
        supportEmail: String(data.supportEmail || ''),
        address: String(data.address || ''),
        currency: String(data.currency || 'تومان'),
        freeShippingThreshold: String(data.freeShippingThreshold || ''),
        standardShippingCost: String(data.standardShippingCost || ''),
        expressShippingCost: String(data.expressShippingCost || ''),
        returnWindowDays: String(data.returnWindowDays || ''),
        announcement: String(data.announcement || ''),
        instagram: String(data.instagram || ''),
        telegram: String(data.telegram || ''),
        aboutText: String(data.aboutText || ''),
        codEnabled: data.codEnabled === true || data.codEnabled === '1',
        onlinePaymentEnabled: data.onlinePaymentEnabled === true || data.onlinePaymentEnabled === '1',
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت تنظیمات ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab === 'messages') {
      api
        .get<typeof messages>('/admin/messages', undefined, 'admin')
        .then((res) => setMessages(res.data))
        .catch(() => undefined);
    }
    if (tab === 'audit') {
      api
        .get<typeof audit>('/admin/audit-log', { limit: 50 }, 'admin')
        .then((res) => setAudit(res.data))
        .catch(() => undefined);
    }
  }, [tab]);

  const save = async () => {
    if (!form) return;
    setSaving(true);
    setMessage(null);
    try {
      await api.put('/admin/settings', form, 'admin');
      setMessage('تنظیمات با موفقیت ذخیره شد');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره تنظیمات ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="تنظیمات"
        description="پیکربندی فروشگاه، پیام‌های تماس و گزارش فعالیت مدیران"
        actions={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" /> بازآوری
          </Button>
        }
      />

      <TabBar
        tabs={[
          { key: 'general', label: 'تنظیمات فروشگاه' },
          { key: 'messages', label: 'پیام‌های تماس', count: messages.filter((m) => m.status === 'new').length },
          { key: 'audit', label: 'گزارش فعالیت' },
        ]}
        active={tab}
        onChange={(key) => setTab(key as typeof tab)}
      />

      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}

      {tab === 'general' && (loading || !form ? (
        <p className="text-[12px] text-[#888888]">در حال بارگذاری…</p>
      ) : (
        <div className="space-y-4">
          <Card title="هویت فروشگاه">
            <div className="p-4 grid sm:grid-cols-2 gap-3">
              <Field label="نام فروشگاه">
                <Input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
              </Field>
              <Field label="نام لاتین">
                <Input dir="ltr" value={form.storeNameEn} onChange={(e) => setForm({ ...form, storeNameEn: e.target.value })} />
              </Field>
              <Field label="تلفن پشتیبانی">
                <Input dir="ltr" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
              </Field>
              <Field label="ایمیل پشتیبانی">
                <Input dir="ltr" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
              </Field>
              <Field label="نشانی" className="sm:col-span-2">
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </Field>
              <Field label="متن نوار اطلاعیه بالای سایت" className="sm:col-span-2" hint="خالی بگذارید تا نمایش داده نشود">
                <Input value={form.announcement} onChange={(e) => setForm({ ...form, announcement: e.target.value })} />
              </Field>
            </div>
          </Card>

          <Card title="ارسال و پرداخت">
            <div className="p-4 grid sm:grid-cols-3 gap-3">
              <Field label="سقف ارسال رایگان (تومان)">
                <Input
                  dir="ltr"
                  type="number"
                  value={form.freeShippingThreshold}
                  onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })}
                />
              </Field>
              <Field label="هزینه پست پیشتاز (تومان)">
                <Input
                  dir="ltr"
                  type="number"
                  value={form.standardShippingCost}
                  onChange={(e) => setForm({ ...form, standardShippingCost: e.target.value })}
                />
              </Field>
              <Field label="هزینه ارسال سریع (تومان)">
                <Input
                  dir="ltr"
                  type="number"
                  value={form.expressShippingCost}
                  onChange={(e) => setForm({ ...form, expressShippingCost: e.target.value })}
                />
              </Field>
              <Field label="مهلت بازگشت کالا (روز)">
                <Input
                  dir="ltr"
                  type="number"
                  value={form.returnWindowDays}
                  onChange={(e) => setForm({ ...form, returnWindowDays: e.target.value })}
                />
              </Field>
              <Field label="واحد پول">
                <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
              </Field>
              <div className="space-y-2 sm:pt-6">
                <Toggle checked={form.codEnabled} onChange={(value) => setForm({ ...form, codEnabled: value })} label="پرداخت در محل" />
                <Toggle
                  checked={form.onlinePaymentEnabled}
                  onChange={(value) => setForm({ ...form, onlinePaymentEnabled: value })}
                  label="پرداخت اینترنتی"
                />
              </div>
            </div>
          </Card>

          <Card title="شبکه‌های اجتماعی و درباره ما">
            <div className="p-4 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="اینستاگرام">
                  <Input dir="ltr" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
                </Field>
                <Field label="تلگرام">
                  <Input dir="ltr" value={form.telegram} onChange={(e) => setForm({ ...form, telegram: e.target.value })} />
                </Field>
              </div>
              <Field label="متن درباره ما (فوتر)">
                <Textarea rows={4} value={form.aboutText} onChange={(e) => setForm({ ...form, aboutText: e.target.value })} />
              </Field>
            </div>
          </Card>

          <div className="flex items-center gap-3">
            <Button onClick={save} loading={saving} disabled={!canEdit}>
              <Save className="w-3.5 h-3.5" /> ذخیره تنظیمات
            </Button>
            {message && <span className="text-[11px] text-[#1F6B3B]">{message}</span>}
            {!canEdit && <span className="text-[11px] text-[#888888]">برای ویرایش به سطح دسترسی «مدیر» نیاز دارید.</span>}
          </div>
        </div>
      ))}

      {tab === 'messages' && (
        <Card title="پیام‌های فرم تماس">
          <DataTable
            rows={messages}
            rowKey={(message) => message.id}
            loading={false}
            emptyTitle="پیامی دریافت نشده است"
            columns={[
              {
                key: 'from',
                header: 'فرستنده',
                render: (message) => (
                  <div>
                    <p className="font-medium text-[#111111] text-[11px]">{message.name}</p>
                    <p className="text-[10px] text-[#888888] tabular-fa" dir="ltr">
                      {message.phone} {message.email ? `· ${message.email}` : ''}
                    </p>
                  </div>
                ),
              },
              {
                key: 'subject',
                header: 'موضوع / متن',
                render: (message) => (
                  <div className="max-w-[360px]">
                    <p className="text-[11px] font-medium">{message.subject}</p>
                    <p className="text-[11px] text-[#666666] line-clamp-2">{message.message}</p>
                  </div>
                ),
              },
              {
                key: 'date',
                header: 'تاریخ',
                render: (message) => (
                  <span className="tabular-fa text-[10px] text-[#777777]">
                    {toPersianDigits(new Date(message.created_at).toLocaleString('fa-IR'))}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                render: (message) => (
                  <Badge tone={message.status === 'new' ? 'warn' : message.status === 'replied' ? 'success' : 'neutral'}>
                    {message.status === 'new' ? 'جدید' : message.status === 'replied' ? 'پاسخ داده‌شده' : 'خوانده‌شده'}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: '',
                render: (message) =>
                  can(admin?.role, 'operator') ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await api.patch(`/admin/messages/${message.id}`, { status: 'replied' }, 'admin').catch(() => undefined);
                        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, status: 'replied' } : m)));
                      }}
                    >
                      علامت‌گذاری پاسخ
                    </Button>
                  ) : null,
              },
            ]}
          />
        </Card>
      )}

      {tab === 'audit' && (
        <Card title="گزارش فعالیت مدیران" description="آخرین ۵۰ عملیات ثبت‌شده در سیستم">
          <DataTable
            rows={audit}
            rowKey={(row) => String(row.id)}
            loading={false}
            emptyTitle="فعالیتی ثبت نشده است"
            columns={[
              { key: 'admin', header: 'مدیر', render: (row) => <span className="text-[11px]">{row.admin_name || 'سیستم'}</span> },
              {
                key: 'action',
                header: 'عملیات',
                render: (row) => (
                  <span className="text-[11px] font-medium" dir="ltr">
                    {row.action}
                  </span>
                ),
              },
              { key: 'entity', header: 'موجودیت', render: (row) => <span className="text-[11px]">{row.entity}</span> },
              {
                key: 'date',
                header: 'زمان',
                render: (row) => (
                  <span className="tabular-fa text-[10px] text-[#777777]">
                    {toPersianDigits(new Date(row.created_at).toLocaleString('fa-IR'))}
                  </span>
                ),
              },
            ]}
          />
        </Card>
      )}
    </div>
  );
}

/* -------------------------------- admins ------------------------------- */

export function AdminsSection() {
  const { admin } = useAdminAuth();
  const [rows, setRows] = useState<ApiAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<Record<string, string | boolean> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ApiAdmin | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiAdmin[]>('/admin/admins', undefined, 'admin');
      setRows(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت مدیران ناموفق بود');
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
      const payload: Record<string, unknown> = {
        name: String(editor.name || ''),
        role: String(editor.role || 'operator'),
        isActive: Boolean(editor.isActive),
      };
      if (editor.email) payload.email = String(editor.email);
      if (editor.password) payload.password = String(editor.password);
      if (editor.id) await api.patch(`/admin/admins/${editor.id}`, payload, 'admin');
      else await api.post('/admin/admins', payload, 'admin');
      setEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره مدیر ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیران و سطوح دسترسی"
        description="مشاهده‌گر (فقط خواندن) · کارشناس (ویرایش) · مدیر (حذف و تنظیمات) · مالک (مدیریت مدیران)"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              onClick={() =>
                setEditor({ email: '', name: '', password: '', role: 'operator', isActive: true })
              }
            >
              <Plus className="w-3.5 h-3.5" /> مدیر جدید
            </Button>
          </>
        }
      />
      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}
      <Card>
        <DataTable
          rows={rows}
          loading={loading}
          rowKey={(row) => row.id}
          emptyTitle="مدیری ثبت نشده است"
          columns={[
            {
              key: 'name',
              header: 'مدیر',
              render: (row) => (
                <div>
                  <p className="font-medium text-[#111111] text-[11px]">
                    {row.name} {row.id === admin?.id && <span className="text-[10px] text-[#888888]">(شما)</span>}
                  </p>
                  <p className="text-[10px] text-[#888888]" dir="ltr">
                    {row.email}
                  </p>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'سطح دسترسی',
              render: (row) => (
                <Badge tone={row.role === 'owner' ? 'purple' : row.role === 'admin' ? 'info' : 'neutral'}>
                  {ROLE_LABELS[row.role]}
                </Badge>
              ),
            },
            {
              key: 'status',
              header: 'وضعیت',
              render: (row) => (
                <Badge tone={row.isActive ? 'success' : 'danger'}>{row.isActive ? 'فعال' : 'غیرفعال'}</Badge>
              ),
            },
            {
              key: 'last',
              header: 'آخرین ورود',
              render: (row) => (
                <span className="tabular-fa text-[10px] text-[#777777]">
                  {row.lastLoginAt ? toPersianDigits(new Date(row.lastLoginAt).toLocaleString('fa-IR')) : '—'}
                </span>
              ),
            },
            {
              key: 'actions',
              header: '',
              render: (row) => (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditor({
                        id: row.id,
                        email: row.email,
                        name: row.name,
                        password: '',
                        role: row.role,
                        isActive: row.isActive,
                      })
                    }
                    className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </button>
                  {row.role !== 'owner' && row.id !== admin?.id && (
                    <button
                      type="button"
                      onClick={() => setDeleting(row)}
                      className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(editor)}
        onClose={() => setEditor(null)}
        title={editor?.id ? 'ویرایش مدیر' : 'افزودن مدیر'}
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
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="نام" required>
              <Input value={String(editor.name || '')} onChange={(e) => setEditor({ ...editor, name: e.target.value })} />
            </Field>
            <Field label="ایمیل" required>
              <Input
                dir="ltr"
                type="email"
                disabled={Boolean(editor.id)}
                value={String(editor.email || '')}
                onChange={(e) => setEditor({ ...editor, email: e.target.value })}
              />
            </Field>
            <Field label={editor.id ? 'گذرواژه جدید (اختیاری)' : 'گذرواژه'} hint="حداقل ۸ کاراکتر">
              <Input
                dir="ltr"
                type="password"
                value={String(editor.password || '')}
                onChange={(e) => setEditor({ ...editor, password: e.target.value })}
              />
            </Field>
            <Field label="سطح دسترسی">
              <Select
                value={String(editor.role || 'operator')}
                onChange={(e) => setEditor({ ...editor, role: e.target.value })}
                options={[
                  { value: 'operator', label: 'کارشناس' },
                  { value: 'admin', label: 'مدیر' },
                  { value: 'viewer', label: 'مشاهده‌گر' },
                ]}
              />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={Boolean(editor.isActive)} onChange={(value) => setEditor({ ...editor, isActive: value })} label="فعال" />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="حذف مدیر"
        message={`دسترسی «${deleting?.name}» حذف شود؟`}
        loading={saving}
        onConfirm={async () => {
          if (!deleting) return;
          setSaving(true);
          try {
            await api.del(`/admin/admins/${deleting.id}`, 'admin');
            setDeleting(null);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'حذف مدیر ناموفق بود');
          } finally {
            setSaving(false);
          }
        }}
        onClose={() => setDeleting(null)}
      />

      <p className="text-[11px] text-[#999999] flex items-start gap-1.5 leading-relaxed">
        <Mail className="w-3.5 h-3.5 mt-0.5" />
        هر عملیات مدیران در «گزارش فعالیت» ثبت می‌شود. برای امنیت بیشتر، گذرواژه پیش‌فرض را از منوی بالای پنل تغییر دهید.
      </p>
    </div>
  );
}

export const AuditIcon = History;
export const PhoneIcon = PhoneCall;
