import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  RefreshCw,
  Trash2,
  Archive,
  Boxes,
  Pencil,
  ImagePlus,
  Star,
} from 'lucide-react';
import { ApiBrand, ApiCategory, ApiProduct, api } from '../../lib/api';
import { formatToman, toPersianDigits } from '../../data/catalog';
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
  Pagination,
  SearchInput,
  Select,
  TabBar,
  Textarea,
  Toggle,
  cx,
  useDebounced,
} from '../ui';
import { can, useAdminAuth } from '../AdminAuthContext';

const DEPARTMENTS = [
  { value: 'women', label: 'زنانه' },
  { value: 'men', label: 'مردانه' },
  { value: 'kids', label: 'بچه‌گانه' },
  { value: 'beauty', label: 'زیبایی و سلامت' },
];

interface ProductForm {
  id?: string;
  title: string;
  sku: string;
  brandId: string;
  departmentId: string;
  categoryId: string;
  price: string;
  originalPrice: string;
  discountPercent: string;
  image: string;
  gallery: string;
  colors: string;
  sizes: string;
  sizeChartType: string;
  seller: string;
  description: string;
  material: string;
  specs: string;
  careInstructions: string;
  isShegeftAviz: boolean;
  isNew: boolean;
  isDesigner: boolean;
  isActive: boolean;
  variants: { size: string; color: string; stock: number }[];
}

const EMPTY_FORM: ProductForm = {
  title: '',
  sku: '',
  brandId: '',
  departmentId: 'women',
  categoryId: '',
  price: '',
  originalPrice: '',
  discountPercent: '',
  image: '',
  gallery: '',
  colors: 'مشکی:#111111',
  sizes: 'S, M, L',
  sizeChartType: 'apparel',
  seller: 'دیجی‌استایل',
  description: '',
  material: '',
  specs: '',
  careInstructions: '',
  isShegeftAviz: false,
  isNew: true,
  isDesigner: false,
  isActive: true,
  variants: [],
};

function colorsToText(colors: { name: string; hex: string }[] = []) {
  return colors.map((color) => `${color.name}:${color.hex}`).join(', ');
}

function textToColors(text: string) {
  return text
    .split(',')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [name, hex] = chunk.split(':');
      return { name: (name || '').trim(), hex: (hex || '#111111').trim() };
    })
    .filter((color) => color.name);
}

function specsToText(specs: { label: string; value: string }[] = []) {
  return specs.map((spec) => `${spec.label}: ${spec.value}`).join('\n');
}

function textToSpecs(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split(':');
      return { label: (label || '').trim(), value: rest.join(':').trim() };
    })
    .filter((spec) => spec.label);
}

export function ProductsSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'operator');
  const canDelete = can(admin?.role, 'admin');

  const [rows, setRows] = useState<ApiProduct[]>([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState('all');
  const [department, setDepartment] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brands, setBrands] = useState<ApiBrand[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ action: 'archive' | 'delete'; id: string; title: string } | null>(null);

  const [stockTarget, setStockTarget] = useState<ApiProduct | null>(null);
  const [stockForm, setStockForm] = useState({ size: '', color: '', mode: 'set', value: '0', reason: 'ورود انبار' });
  const [stockVariants, setStockVariants] = useState<{ size: string; color: string; stock: number }[]>([]);
  const [stockSaving, setStockSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiProduct[]>(
        '/admin/products',
        {
          page,
          limit: 20,
          search: debouncedSearch || undefined,
          status: status !== 'all' ? status : undefined,
          department: department !== 'all' ? department : undefined,
        },
        'admin'
      );
      setRows(res.data);
      setMeta({ page: res.meta?.page || 1, total: res.meta?.total || res.data.length, totalPages: res.meta?.totalPages || 1 });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت محصولات ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, department]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api
      .get<ApiBrand[]>('/admin/brands', undefined, 'admin')
      .then((res) => setBrands(res.data))
      .catch(() => undefined);
    api
      .get<ApiCategory[]>('/admin/categories', undefined, 'admin')
      .then((res) => setCategories(res.data))
      .catch(() => undefined);
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = async (product: ApiProduct) => {
    setFormError(null);
    try {
      const res = await api.get<
        ApiProduct & { galleryImages: string[]; variants: { size: string; color: string; stock: number }[] }
      >(`/admin/products/${product.id}`, undefined, 'admin');
      const detail = res.data;
      setForm({
        id: detail.id,
        title: detail.title,
        sku: detail.sku,
        brandId: detail.brandId || '',
        departmentId: detail.department,
        categoryId: detail.categoryId || '',
        price: String(detail.price),
        originalPrice: detail.originalPrice ? String(detail.originalPrice) : '',
        discountPercent: detail.discountPercent ? String(detail.discountPercent) : '',
        image: detail.image,
        gallery: (detail.galleryImages || detail.gallery || []).join('\n'),
        colors: colorsToText(detail.colors),
        sizes: (detail.sizes || []).join(', '),
        sizeChartType: detail.sizeChartType || 'apparel',
        seller: detail.seller || 'دیجی‌استایل',
        description: detail.description,
        material: detail.material,
        specs: specsToText(detail.specs),
        careInstructions: (detail.careInstructions || []).join('\n'),
        isShegeftAviz: Boolean(detail.isShegeftAviz),
        isNew: Boolean(detail.isNew),
        isDesigner: Boolean(detail.isDesigner),
        isActive: detail.isActive !== false,
        variants: (detail.variants || []).map((variant) => ({
          size: variant.size,
          color: variant.color,
          stock: variant.stock,
        })),
      });
      setEditorOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت جزئیات محصول ناموفق بود');
    }
  };

  const save = async () => {
    setSaving(true);
    setFormError(null);
    const sizes = form.sizes
      .split(',')
      .map((size) => size.trim())
      .filter(Boolean);
    const colors = textToColors(form.colors);
    const variants =
      form.variants.length > 0
        ? form.variants
        : sizes.flatMap((size) =>
            (colors.length ? colors : [{ name: '', hex: '' }]).map((color) => ({ size, color: color.name, stock: 5 }))
          );

    const payload = {
      title: form.title,
      sku: form.sku || undefined,
      brandId: form.brandId || null,
      departmentId: form.departmentId,
      categoryId: form.categoryId || null,
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
      discountPercent: form.discountPercent ? Number(form.discountPercent) : 0,
      image: form.image,
      gallery: form.gallery
        .split('\n')
        .map((url) => url.trim())
        .filter(Boolean),
      colors,
      sizes,
      sizeChartType: form.sizeChartType,
      seller: form.seller,
      description: form.description,
      material: form.material,
      specs: textToSpecs(form.specs),
      careInstructions: form.careInstructions
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      isShegeftAviz: form.isShegeftAviz,
      isNew: form.isNew,
      isDesigner: form.isDesigner,
      isActive: form.isActive,
      variants,
    };

    try {
      if (form.id) {
        await api.patch(`/admin/products/${form.id}`, payload, 'admin');
      } else {
        await api.post('/admin/products', payload, 'admin');
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ذخیره محصول ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    setSaving(true);
    try {
      if (confirm.action === 'archive') {
        await api.del(`/admin/products/${confirm.id}`, 'admin');
      } else {
        await api.del(`/admin/products/${confirm.id}/hard`, 'admin');
      }
      setConfirm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'عملیات ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const bulkAction = async (action: string) => {
    if (!selected.length) return;
    try {
      await api.post('/admin/products/bulk', { ids: selected, action }, 'admin');
      setSelected([]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'عملیات گروهی ناموفق بود');
    }
  };

  const openStock = async (product: ApiProduct) => {
    setStockTarget(product);
    setStockSaving(true);
    try {
      const res = await api.get<{ variants: { size: string; color: string; stock: number }[] }>(
        `/products/${product.id}/stock`
      );
      setStockVariants(res.data.variants);
      const first = res.data.variants[0];
      setStockForm({
        size: first?.size || '',
        color: first?.color || '',
        mode: 'set',
        value: String(first?.stock ?? 0),
        reason: 'ورود انبار',
      });
    } catch {
      setStockVariants([]);
    } finally {
      setStockSaving(false);
    }
  };

  const saveStock = async () => {
    if (!stockTarget) return;
    setStockSaving(true);
    try {
      await api.patch(
        `/admin/products/${stockTarget.id}/stock`,
        {
          size: stockForm.size,
          color: stockForm.color,
          mode: stockForm.mode,
          value: Number(stockForm.value),
          reason: stockForm.reason,
        },
        'admin'
      );
      await openStock(stockTarget);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'به‌روزرسانی موجودی ناموفق بود');
    } finally {
      setStockSaving(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: 'product',
        header: 'محصول',
        render: (product: ApiProduct) => (
          <div className="flex items-center gap-2.5 min-w-[220px]">
            <div className="w-9 h-11 bg-[#F4F4F4] overflow-hidden shrink-0">
              <img src={product.image} alt={product.title} className="w-full h-full object-cover" loading="lazy" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#111111] truncate max-w-[240px]">{product.title}</p>
              <p className="text-[10px] text-[#888888]" dir="ltr">
                {product.sku}
              </p>
            </div>
          </div>
        ),
      },
      { key: 'brand', header: 'برند', render: (product: ApiProduct) => <span className="text-[11px]">{product.brand}</span> },
      {
        key: 'dept',
        header: 'بخش',
        render: (product: ApiProduct) => (
          <span className="text-[11px]">
            {DEPARTMENTS.find((d) => d.value === product.department)?.label || product.department}
            <span className="block text-[10px] text-[#999999]">{product.category}</span>
          </span>
        ),
      },
      {
        key: 'price',
        header: 'قیمت',
        render: (product: ApiProduct) => (
          <div className="tabular-fa text-[11px]">
            <p className="font-semibold">{formatToman(product.price)}</p>
            {product.discountPercent ? (
              <p className="text-[10px] text-[#C0264E]">{toPersianDigits(product.discountPercent)}% تخفیف</p>
            ) : null}
          </div>
        ),
      },
      {
        key: 'stock',
        header: 'موجودی',
        render: (product: ApiProduct) => {
          const stock = product.stockSummary?.stock ?? product.remainingStock ?? 0;
          return (
            <Badge tone={stock === 0 ? 'danger' : stock <= 5 ? 'warn' : 'success'}>
              {stock === 0 ? 'ناموجود' : `${toPersianDigits(stock)} عدد`}
            </Badge>
          );
        },
      },
      {
        key: 'flags',
        header: 'برچسب‌ها',
        render: (product: ApiProduct) => (
          <div className="flex flex-wrap gap-1 max-w-[150px]">
            {product.isShegeftAviz && <Badge tone="danger">شگفت‌آویز</Badge>}
            {product.isNew && <Badge tone="info">جدید</Badge>}
            {product.isDesigner && <Badge tone="purple">طراح</Badge>}
            {product.isActive === false && <Badge tone="neutral">غیرفعال</Badge>}
          </div>
        ),
      },
      {
        key: 'actions',
        header: '',
        render: (product: ApiProduct) => (
          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={() => openEdit(product)}
                className="p-1.5 text-[#555555] hover:bg-[#F2F2F2] cursor-pointer"
                title="ویرایش"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => openStock(product)}
                className="p-1.5 text-[#555555] hover:bg-[#F2F2F2] cursor-pointer"
                title="موجودی"
              >
                <Boxes className="w-3.5 h-3.5" />
              </button>
            )}
            {canDelete && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirm({ action: 'archive', id: product.id, title: product.title })}
                  className="p-1.5 text-[#B7791F] hover:bg-[#FFF7EA] cursor-pointer"
                  title="غیرفعال کردن"
                >
                  <Archive className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm({ action: 'delete', id: product.id, title: product.title })}
                  className="p-1.5 text-[#C0264E] hover:bg-[#FDF2F5] cursor-pointer"
                  title="حذف کامل"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canEdit, canDelete]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت محصولات"
        description="افزودن، ویرایش، مدیریت موجودی و برچسب‌گذاری کالاها"
        actions={
          <>
            <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="نام یا SKU محصول…" />
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            {canEdit && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> محصول جدید
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <TabBar
          tabs={[
            { key: 'all', label: 'همه' },
            { key: 'active', label: 'فعال' },
            { key: 'inactive', label: 'غیرفعال' },
          ]}
          active={status}
          onChange={(key) => {
            setStatus(key);
            setPage(1);
          }}
        />
        <div className="flex-1" />
        <Select
          value={department}
          onChange={(event) => {
            setDepartment(event.target.value);
            setPage(1);
          }}
          options={[{ value: 'all', label: 'همه بخش‌ها' }, ...DEPARTMENTS]}
          className="w-[140px]"
        />
      </div>

      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-[#111111] text-white px-3 py-2">
          <span className="text-[12px] tabular-fa">{toPersianDigits(selected.length)} مورد انتخاب شده</span>
          <div className="flex-1" />
          <Button size="sm" variant="outline" onClick={() => bulkAction('activate')}>
            فعال‌سازی
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulkAction('deactivate')}>
            غیرفعال‌سازی
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulkAction('feature')}>
            شگفت‌آویز
          </Button>
          <Button size="sm" variant="danger" onClick={() => bulkAction('delete')} disabled={!canDelete}>
            حذف
          </Button>
        </div>
      )}

      <Card>
        <div className="flex items-center gap-2 px-3 pt-2">
          <input
            type="checkbox"
            checked={rows.length > 0 && selected.length === rows.length}
            onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.id) : [])}
            aria-label="انتخاب همه"
          />
          <span className="text-[11px] text-[#888888]">انتخاب همه در این صفحه</span>
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          loading={loading}
          rowKey={(product) => product.id}
          emptyTitle="محصولی یافت نشد"
          emptyHint="عبارت جستجو یا فیلترها را تغییر دهید."
        />
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />
      </Card>

      {/* Product editor */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? 'ویرایش محصول' : 'افزودن محصول جدید'}
        width="max-w-[900px]"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditorOpen(false)}>
              انصراف
            </Button>
            <Button size="sm" onClick={save} loading={saving}>
              ذخیره محصول
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <p className="text-[11px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-2.5">{formError}</p>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="عنوان محصول" required className="sm:col-span-2">
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label="کد SKU" hint="خالی بگذارید تا خودکار ساخته شود">
              <Input dir="ltr" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} />
            </Field>
            <Field label="برند">
              <Select
                value={form.brandId}
                onChange={(event) => setForm({ ...form, brandId: event.target.value })}
                options={[{ value: '', label: 'بدون برند' }, ...brands.map((brand) => ({ value: brand.id, label: brand.nameFa }))]}
              />
            </Field>
            <Field label="بخش" required>
              <Select
                value={form.departmentId}
                onChange={(event) => setForm({ ...form, departmentId: event.target.value })}
                options={DEPARTMENTS}
              />
            </Field>
            <Field label="دسته‌بندی">
              <Select
                value={form.categoryId}
                onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                options={[
                  { value: '', label: 'بدون دسته‌بندی' },
                  ...categories
                    .filter((category) => category.departmentId === form.departmentId)
                    .map((category) => ({ value: category.id, label: category.title })),
                ]}
              />
            </Field>
            <Field label="قیمت (تومان)" required>
              <Input
                dir="ltr"
                type="number"
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
              />
            </Field>
            <Field label="قیمت قبل از تخفیف">
              <Input
                dir="ltr"
                type="number"
                value={form.originalPrice}
                onChange={(event) => setForm({ ...form, originalPrice: event.target.value })}
              />
            </Field>
            <Field label="درصد تخفیف" hint="در صورت خالی بودن از قیمت‌ها محاسبه می‌شود">
              <Input
                dir="ltr"
                type="number"
                value={form.discountPercent}
                onChange={(event) => setForm({ ...form, discountPercent: event.target.value })}
              />
            </Field>
            <Field label="فروشنده">
              <Input value={form.seller} onChange={(event) => setForm({ ...form, seller: event.target.value })} />
            </Field>
            <Field label="آدرس تصویر اصلی" required>
              <Input
                dir="ltr"
                value={form.image}
                onChange={(event) => setForm({ ...form, image: event.target.value })}
                placeholder="/src/assets/images/…"
              />
            </Field>
            <Field label="تصاویر گالری" className="sm:col-span-2" hint="هر آدرس در یک خط">
              <Textarea rows={2} dir="ltr" value={form.gallery} onChange={(event) => setForm({ ...form, gallery: event.target.value })} />
            </Field>
            <Field label="رنگ‌ها" hint="به شکل نام:کد رنگ و با کاما جدا کنید — مثال: مشکی:#111111, کرم:#EFE7DA">
              <Input value={form.colors} onChange={(event) => setForm({ ...form, colors: event.target.value })} />
            </Field>
            <Field label="سایزها" hint="با کاما جدا کنید">
              <Input value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} />
            </Field>
            <Field label="نوع جدول سایز">
              <Select
                value={form.sizeChartType}
                onChange={(event) => setForm({ ...form, sizeChartType: event.target.value })}
                options={[
                  { value: 'apparel', label: 'پوشاک' },
                  { value: 'shoes', label: 'کفش' },
                  { value: 'onesize', label: 'تک‌سایز' },
                ]}
              />
            </Field>
            <Field label="متریال">
              <Input value={form.material} onChange={(event) => setForm({ ...form, material: event.target.value })} />
            </Field>
          </div>

          <Field label="توضیحات">
            <Textarea rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="مشخصات" hint="هر خط: عنوان: مقدار">
              <Textarea rows={4} value={form.specs} onChange={(event) => setForm({ ...form, specs: event.target.value })} />
            </Field>
            <Field label="راهنمای نگهداری" hint="هر خط یک مورد">
              <Textarea
                rows={4}
                value={form.careInstructions}
                onChange={(event) => setForm({ ...form, careInstructions: event.target.value })}
              />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 border border-[#EFEFEF] p-3">
            <Toggle checked={form.isActive} onChange={(value) => setForm({ ...form, isActive: value })} label="نمایش در فروشگاه" />
            <Toggle checked={form.isNew} onChange={(value) => setForm({ ...form, isNew: value })} label="محصول جدید" />
            <Toggle
              checked={form.isShegeftAviz}
              onChange={(value) => setForm({ ...form, isShegeftAviz: value })}
              label="شگفت‌آویز"
            />
            <Toggle
              checked={form.isDesigner}
              onChange={(value) => setForm({ ...form, isDesigner: value })}
              label="خانه طراحان"
            />
          </div>

          {form.id && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[12px] font-semibold flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5" /> تنوع‌های موجودی (سایز/رنگ)
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm({
                      ...form,
                      variants: [...form.variants, { size: form.sizes.split(',')[0]?.trim() || '', color: textToColors(form.colors)[0]?.name || '', stock: 0 }],
                    })
                  }
                >
                  <Plus className="w-3 h-3" /> افزودن تنوع
                </Button>
              </div>
              <div className="space-y-1.5 max-h-[180px] overflow-y-auto border border-[#EFEFEF] p-2">
                {form.variants.length === 0 && (
                  <p className="text-[11px] text-[#888888]">تنوعی ثبت نشده؛ با ذخیره، ترکیب سایز و رنگ با موجودی پیش‌فرض ساخته می‌شود.</p>
                )}
                {form.variants.map((variant, index) => (
                  <div key={`${variant.size}-${variant.color}-${index}`} className="flex items-center gap-2">
                    <Input
                      value={variant.size}
                      placeholder="سایز"
                      onChange={(event) => {
                        const next = [...form.variants];
                        next[index] = { ...variant, size: event.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="w-[90px]"
                    />
                    <Input
                      value={variant.color}
                      placeholder="رنگ"
                      onChange={(event) => {
                        const next = [...form.variants];
                        next[index] = { ...variant, color: event.target.value };
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      dir="ltr"
                      type="number"
                      value={variant.stock}
                      onChange={(event) => {
                        const next = [...form.variants];
                        next[index] = { ...variant, stock: Number(event.target.value) };
                        setForm({ ...form, variants: next });
                      }}
                      className="w-[90px] text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, variants: form.variants.filter((_, idx) => idx !== index) })}
                      className="p-1.5 text-[#C0264E] cursor-pointer"
                      aria-label="حذف تنوع"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Stock editor */}
      <Modal
        open={Boolean(stockTarget)}
        onClose={() => setStockTarget(null)}
        title={stockTarget ? `مدیریت موجودی — ${stockTarget.title}` : 'مدیریت موجودی'}
        width="max-w-[520px]"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setStockTarget(null)}>
              بستن
            </Button>
            <Button size="sm" onClick={saveStock} loading={stockSaving}>
              ثبت موجودی
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {stockVariants.length === 0 ? (
            <p className="text-[12px] text-[#888888]">
              برای این محصول تنوعی ثبت نشده است. ابتدا از ویرایش محصول، سایز/رنگ را اضافه کنید.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {stockVariants.map((variant) => (
                  <button
                    key={`${variant.size}-${variant.color}`}
                    type="button"
                    onClick={() => setStockForm({ ...stockForm, size: variant.size, color: variant.color, value: String(variant.stock) })}
                    className={cx(
                      'border p-2 text-right text-[11px] cursor-pointer',
                      stockForm.size === variant.size && stockForm.color === variant.color
                        ? 'border-[#111111] bg-[#FAFAFA]'
                        : 'border-[#EAEAEA]'
                    )}
                  >
                    <span className="block font-medium">
                      {variant.size} · {variant.color}
                    </span>
                    <span className="block text-[10px] text-[#777777] tabular-fa">
                      موجودی: {toPersianDigits(variant.stock)}
                    </span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="نوع عملیات">
                  <Select
                    value={stockForm.mode}
                    onChange={(event) => setStockForm({ ...stockForm, mode: event.target.value })}
                    options={[
                      { value: 'set', label: 'تنظیم مقدار قطعی' },
                      { value: 'adjust', label: 'افزایش / کاهش' },
                    ]}
                  />
                </Field>
                <Field label={stockForm.mode === 'set' ? 'موجودی جدید' : 'مقدار تغییر (+/-)'}>
                  <Input
                    dir="ltr"
                    type="number"
                    value={stockForm.value}
                    onChange={(event) => setStockForm({ ...stockForm, value: event.target.value })}
                  />
                </Field>
              </div>
              <Field label="دلیل تغییر" hint="در تاریخچه انبار ثبت می‌شود">
                <Input value={stockForm.reason} onChange={(event) => setStockForm({ ...stockForm, reason: event.target.value })} />
              </Field>
            </>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.action === 'delete' ? 'حذف کامل محصول' : 'غیرفعال کردن محصول'}
        message={
          confirm?.action === 'delete'
            ? `محصول «${confirm?.title}» و تمام تنوع‌ها و تصاویر آن برای همیشه حذف می‌شود. این عملیات بازگشت‌پذیر نیست.`
            : `محصول «${confirm?.title}» از فروشگاه پنهان می‌شود اما اطلاعات آن حفظ می‌شود.`
        }
        confirmLabel={confirm?.action === 'delete' ? 'حذف کامل' : 'غیرفعال کن'}
        loading={saving}
        onConfirm={runConfirm}
        onClose={() => setConfirm(null)}
      />

      <div className="flex items-center gap-1.5 text-[11px] text-[#999999]">
        <Star className="w-3.5 h-3.5" />
        مجموع {toPersianDigits(meta.total)} محصول در کاتالوگ
      </div>
    </div>
  );
}
