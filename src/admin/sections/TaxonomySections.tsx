import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, RefreshCw, Star } from 'lucide-react';
import { ApiBrand, ApiCategory, api } from '../../lib/api';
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
  Textarea,
  Toggle,
} from '../ui';
import { can, useAdminAuth } from '../AdminAuthContext';

const DEPARTMENTS = [
  { value: 'women', label: 'زنانه' },
  { value: 'men', label: 'مردانه' },
  { value: 'kids', label: 'بچه‌گانه' },
  { value: 'beauty', label: 'زیبایی و سلامت' },
];

/* ------------------------------ categories ----------------------------- */

interface CategoryForm {
  id?: string;
  departmentId: string;
  title: string;
  subtitle: string;
  image: string;
  imagePosition: string;
  filterCategory: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY_CATEGORY: CategoryForm = {
  departmentId: 'women',
  title: '',
  subtitle: '',
  image: '',
  imagePosition: '',
  filterCategory: '',
  sortOrder: '0',
  isActive: true,
};

export function CategoriesSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'operator');
  const [rows, setRows] = useState<(ApiCategory & { departmentName?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<CategoryForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ApiCategory | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<(ApiCategory & { departmentName?: string })[]>('/admin/categories', undefined, 'admin');
      setRows(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت دسته‌بندی‌ها ناموفق بود');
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
        departmentId: editor.departmentId,
        title: editor.title,
        subtitle: editor.subtitle,
        image: editor.image,
        imagePosition: editor.imagePosition,
        filterCategory: editor.filterCategory || editor.title,
        sortOrder: Number(editor.sortOrder) || 0,
        isActive: editor.isActive,
      };
      if (editor.id) await api.patch(`/admin/categories/${editor.id}`, payload, 'admin');
      else await api.post('/admin/categories', payload, 'admin');
      setEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره دسته‌بندی ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await api.del(`/admin/categories/${deleting.id}`, 'admin');
      setDeleting(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف دسته‌بندی ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const filtered = departmentFilter === 'all' ? rows : rows.filter((row) => row.departmentId === departmentFilter);

  return (
    <div className="space-y-4">
      <PageHeader
        title="دسته‌بندی‌ها"
        description="ساختار دسته‌بندی هر بخش فروشگاه (منو، ویترین صفحه اصلی و فیلترها)"
        actions={
          <>
            <Select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              options={[{ value: 'all', label: 'همه بخش‌ها' }, ...DEPARTMENTS]}
              className="w-[150px]"
            />
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            {canEdit && (
              <Button size="sm" onClick={() => setEditor(EMPTY_CATEGORY)}>
                <Plus className="w-3.5 h-3.5" /> دسته‌بندی جدید
              </Button>
            )}
          </>
        }
      />
      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}
      <Card>
        <DataTable
          rows={filtered}
          loading={loading}
          rowKey={(row) => row.id}
          emptyTitle="دسته‌بندی‌ای ثبت نشده است"
          columns={[
            {
              key: 'title',
              header: 'عنوان',
              render: (row) => (
                <div>
                  <p className="font-medium text-[#111111]">{row.title}</p>
                  <p className="text-[10px] text-[#888888]">{row.subtitle || '—'}</p>
                </div>
              ),
            },
            {
              key: 'dept',
              header: 'بخش',
              render: (row) => (
                <span className="text-[11px]">
                  {DEPARTMENTS.find((d) => d.value === row.departmentId)?.label || row.departmentId}
                </span>
              ),
            },
            { key: 'filter', header: 'فیلتر کاتالوگ', render: (row) => <span className="text-[11px]">{row.filterCategory}</span> },
            {
              key: 'products',
              header: 'تعداد محصول',
              render: (row) => <span className="tabular-fa">{toPersianDigits(row.productCount || 0)}</span>,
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
                          departmentId: row.departmentId,
                          title: row.title,
                          subtitle: row.subtitle,
                          image: row.image,
                          imagePosition: row.imagePosition,
                          filterCategory: row.filterCategory,
                          sortOrder: String(row.sortOrder ?? 0),
                          isActive: row.isActive !== false,
                        })
                      }
                      className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                      title="ویرایش"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(row)}
                      className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                      title="حذف"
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
        title={editor?.id ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید'}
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
              <Field label="بخش" required>
                <Select
                  value={editor.departmentId}
                  onChange={(event) => setEditor({ ...editor, departmentId: event.target.value })}
                  options={DEPARTMENTS}
                />
              </Field>
              <Field label="عنوان" required>
                <Input value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} />
              </Field>
              <Field label="زیرعنوان">
                <Input value={editor.subtitle} onChange={(event) => setEditor({ ...editor, subtitle: event.target.value })} />
              </Field>
              <Field label="کلید فیلتر کاتالوگ" hint="مقداری که در فیلتر صفحه محصولات استفاده می‌شود">
                <Input
                  value={editor.filterCategory}
                  onChange={(event) => setEditor({ ...editor, filterCategory: event.target.value })}
                  placeholder={editor.title}
                />
              </Field>
              <Field label="آدرس تصویر">
                <Input dir="ltr" value={editor.image} onChange={(event) => setEditor({ ...editor, image: event.target.value })} />
              </Field>
              <Field label="موقعیت تصویر" hint="مثال: object-top">
                <Input
                  dir="ltr"
                  value={editor.imagePosition}
                  onChange={(event) => setEditor({ ...editor, imagePosition: event.target.value })}
                />
              </Field>
              <Field label="ترتیب نمایش">
                <Input
                  dir="ltr"
                  type="number"
                  value={editor.sortOrder}
                  onChange={(event) => setEditor({ ...editor, sortOrder: event.target.value })}
                />
              </Field>
            </div>
            <Toggle checked={editor.isActive} onChange={(value) => setEditor({ ...editor, isActive: value })} label="فعال" />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="حذف دسته‌بندی"
        message={`دسته‌بندی «${deleting?.title}» حذف شود؟ اگر محصولی به آن متصل باشد حذف انجام نمی‌شود.`}
        loading={saving}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

/* -------------------------------- brands ------------------------------- */

interface BrandForm {
  id?: string;
  nameFa: string;
  nameEn: string;
  origin: string;
  logo: string;
  description: string;
  isFeatured: boolean;
  isActive: boolean;
}

const EMPTY_BRAND: BrandForm = {
  nameFa: '',
  nameEn: '',
  origin: '',
  logo: '',
  description: '',
  isFeatured: true,
  isActive: true,
};

export function BrandsSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'operator');
  const [rows, setRows] = useState<ApiBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<BrandForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ApiBrand | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiBrand[]>('/admin/brands', undefined, 'admin');
      setRows(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت برندها ناموفق بود');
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
      if (editor.id) await api.patch(`/admin/brands/${editor.id}`, editor, 'admin');
      else await api.post('/admin/brands', editor, 'admin');
      setEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره برند ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="برندها"
        description="مدیریت برندهای فروشگاه، برندهای منتخب و اطلاعات نمایش"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            {canEdit && (
              <Button size="sm" onClick={() => setEditor(EMPTY_BRAND)}>
                <Plus className="w-3.5 h-3.5" /> برند جدید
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
          emptyTitle="برندی ثبت نشده است"
          columns={[
            {
              key: 'name',
              header: 'برند',
              render: (row) => (
                <div>
                  <p className="font-medium text-[#111111]">{row.nameFa}</p>
                  <p className="text-[10px] text-[#888888]" dir="ltr">
                    {row.nameEn}
                  </p>
                </div>
              ),
            },
            { key: 'origin', header: 'خاستگاه', render: (row) => <span className="text-[11px]">{row.origin || '—'}</span> },
            {
              key: 'products',
              header: 'تعداد محصول',
              render: (row) => <span className="tabular-fa">{toPersianDigits(row.productCount || 0)}</span>,
            },
            {
              key: 'featured',
              header: 'منتخب',
              render: (row) =>
                row.isFeatured ? (
                  <span className="inline-flex items-center gap-1 text-[#B7791F] text-[11px]">
                    <Star className="w-3 h-3" /> منتخب
                  </span>
                ) : (
                  <span className="text-[11px] text-[#999999]">—</span>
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
                          nameFa: row.nameFa,
                          nameEn: row.nameEn,
                          origin: row.origin,
                          logo: row.logo,
                          description: row.description,
                          isFeatured: row.isFeatured,
                          isActive: row.isActive !== false,
                        })
                      }
                      className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                      title="ویرایش"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(row)}
                      className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                      title="حذف"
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
        title={editor?.id ? 'ویرایش برند' : 'برند جدید'}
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
              <Field label="نام فارسی" required>
                <Input value={editor.nameFa} onChange={(event) => setEditor({ ...editor, nameFa: event.target.value })} />
              </Field>
              <Field label="نام لاتین">
                <Input
                  dir="ltr"
                  value={editor.nameEn}
                  onChange={(event) => setEditor({ ...editor, nameEn: event.target.value })}
                />
              </Field>
              <Field label="خاستگاه">
                <Input value={editor.origin} onChange={(event) => setEditor({ ...editor, origin: event.target.value })} />
              </Field>
              <Field label="آدرس لوگو">
                <Input dir="ltr" value={editor.logo} onChange={(event) => setEditor({ ...editor, logo: event.target.value })} />
              </Field>
            </div>
            <Field label="توضیحات">
              <Textarea rows={3} value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-2">
              <Toggle checked={editor.isFeatured} onChange={(value) => setEditor({ ...editor, isFeatured: value })} label="برند منتخب" />
              <Toggle checked={editor.isActive} onChange={(value) => setEditor({ ...editor, isActive: value })} label="فعال" />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="حذف برند"
        message={`برند «${deleting?.nameFa}» حذف شود؟ برندهای دارای محصول قابل حذف نیستند.`}
        loading={saving}
        onConfirm={async () => {
          if (!deleting) return;
          setSaving(true);
          try {
            await api.del(`/admin/brands/${deleting.id}`, 'admin');
            setDeleting(null);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'حذف برند ناموفق بود');
          } finally {
            setSaving(false);
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
