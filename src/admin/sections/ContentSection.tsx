import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Image as ImageIcon, Megaphone } from 'lucide-react';
import { ApiSlide, api } from '../../lib/api';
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

interface BannerRow {
  id: string;
  placement: string;
  title: string;
  subtitle: string;
  image: string;
  cta: string;
  departmentId: string | null;
  sortOrder: number;
  isActive: boolean;
}

const PLACEMENTS = [
  { value: 'home_top', label: 'بالای صفحه اصلی' },
  { value: 'home_middle', label: 'میانه صفحه اصلی' },
  { value: 'home_bottom', label: 'پایین صفحه اصلی' },
  { value: 'mega', label: 'منوی مگا (پیشنهاد سردبیر)' },
  { value: 'sidebar', label: 'ستون کنار' },
];

const FILTER_OPTIONS = [
  { value: 'all', label: 'همه محصولات' },
  { value: 'women', label: 'زنانه' },
  { value: 'men', label: 'مردانه' },
  { value: 'kids', label: 'بچه‌گانه' },
  { value: 'beauty', label: 'زیبایی' },
  { value: 'sale', label: 'حراج' },
  { value: 'designer', label: 'طراحان' },
];

export function ContentSection() {
  const { admin } = useAdminAuth();
  const canEdit = can(admin?.role, 'admin');
  const [tab, setTab] = useState<'slides' | 'banners'>('slides');
  const [slides, setSlides] = useState<ApiSlide[]>([]);
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideEditor, setSlideEditor] = useState<Record<string, string | boolean> | null>(null);
  const [bannerEditor, setBannerEditor] = useState<Record<string, string | boolean> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: 'slide' | 'banner'; id: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [slidesRes, bannersRes] = await Promise.all([
        api.get<ApiSlide[]>('/admin/content/hero', undefined, 'admin'),
        api.get<BannerRow[]>('/admin/content/banners', undefined, 'admin'),
      ]);
      setSlides(slidesRes.data);
      setBanners(bannersRes.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت محتوا ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSlide = async () => {
    if (!slideEditor) return;
    setSaving(true);
    try {
      const payload = {
        eyebrow: String(slideEditor.eyebrow || ''),
        title: String(slideEditor.title || ''),
        subtitle: String(slideEditor.subtitle || ''),
        ctaLabel: String(slideEditor.ctaLabel || ''),
        image: String(slideEditor.image || ''),
        filterDepartment: String(slideEditor.filterDepartment || 'all'),
        theme: String(slideEditor.theme || 'light'),
        sortOrder: Number(slideEditor.sortOrder || 0),
        isActive: Boolean(slideEditor.isActive),
      };
      if (slideEditor.id) await api.patch(`/admin/content/hero/${slideEditor.id}`, payload, 'admin');
      else await api.post('/admin/content/hero', payload, 'admin');
      setSlideEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره اسلاید ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  const saveBanner = async () => {
    if (!bannerEditor) return;
    setSaving(true);
    try {
      const payload = {
        placement: String(bannerEditor.placement || 'home_top'),
        title: String(bannerEditor.title || ''),
        subtitle: String(bannerEditor.subtitle || ''),
        image: String(bannerEditor.image || ''),
        cta: String(bannerEditor.cta || ''),
        departmentId: bannerEditor.departmentId ? String(bannerEditor.departmentId) : null,
        sortOrder: Number(bannerEditor.sortOrder || 0),
        isActive: Boolean(bannerEditor.isActive),
      };
      if (bannerEditor.id) await api.patch(`/admin/content/banners/${bannerEditor.id}`, payload, 'admin');
      else await api.post('/admin/content/banners', payload, 'admin');
      setBannerEditor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره بنر ناموفق بود');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="محتوا و بنرها"
        description="مدیریت اسلایدر صفحه اصلی، بنرهای تبلیغاتی و پیشنهاد سردبیر منو"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            {canEdit && tab === 'slides' && (
              <Button
                size="sm"
                onClick={() =>
                  setSlideEditor({
                    eyebrow: '',
                    title: '',
                    subtitle: '',
                    ctaLabel: 'مشاهده کالکشن',
                    image: '',
                    filterDepartment: 'all',
                    theme: 'light',
                    sortOrder: String(slides.length),
                    isActive: true,
                  })
                }
              >
                <Plus className="w-3.5 h-3.5" /> اسلاید جدید
              </Button>
            )}
            {canEdit && tab === 'banners' && (
              <Button
                size="sm"
                onClick={() =>
                  setBannerEditor({
                    placement: 'home_top',
                    title: '',
                    subtitle: '',
                    image: '',
                    cta: '',
                    departmentId: '',
                    sortOrder: '0',
                    isActive: true,
                  })
                }
              >
                <Plus className="w-3.5 h-3.5" /> بنر جدید
              </Button>
            )}
          </>
        }
      />

      <TabBar
        tabs={[
          { key: 'slides', label: 'اسلایدر صفحه اصلی', count: slides.length },
          { key: 'banners', label: 'بنرها', count: banners.length },
        ]}
        active={tab}
        onChange={(key) => setTab(key as 'slides' | 'banners')}
      />

      {error && <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3">{error}</p>}

      {tab === 'slides' ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {loading && <p className="text-[12px] text-[#888888]">در حال بارگذاری…</p>}
          {slides.map((slide) => (
            <Card key={slide.id} className="overflow-hidden">
              <div className="aspect-[16/9] bg-[#F2F2F2] overflow-hidden relative">
                {slide.image ? (
                  <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#999999]">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}
                <span className="absolute top-2 right-2 flex gap-1">
                  <Badge tone={slide.isActive ? 'success' : 'neutral'}>{slide.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                  <Badge tone="info">ترتیب {toPersianDigits(slide.sortOrder || 0)}</Badge>
                </span>
              </div>
              <div className="p-3 space-y-1.5">
                <p className="text-[10px] text-[#F04D7D]">{slide.eyebrow}</p>
                <p className="text-[13px] font-bold text-[#111111]">{slide.title}</p>
                <p className="text-[11px] text-[#777777] line-clamp-2">{slide.subtitle}</p>
                {canEdit && (
                  <div className="flex gap-1.5 pt-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSlideEditor({
                          id: slide.id,
                          eyebrow: slide.eyebrow,
                          title: slide.title,
                          subtitle: slide.subtitle,
                          ctaLabel: slide.ctaLabel,
                          image: slide.image,
                          filterDepartment: slide.filterDepartment,
                          theme: slide.theme,
                          sortOrder: String(slide.sortOrder ?? 0),
                          isActive: slide.isActive ?? true,
                        })
                      }
                    >
                      <Pencil className="w-3 h-3" /> ویرایش
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting({ kind: 'slide', id: slide.id })}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <DataTable
            rows={banners}
            loading={loading}
            rowKey={(banner) => banner.id}
            emptyTitle="بنری ثبت نشده است"
            columns={[
              {
                key: 'banner',
                header: 'بنر',
                render: (banner) => (
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-9 bg-[#F2F2F2] overflow-hidden shrink-0">
                      {banner.image ? <img src={banner.image} alt={banner.title} className="w-full h-full object-cover" /> : null}
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#111111]">{banner.title || '—'}</p>
                      <p className="text-[10px] text-[#888888]">{banner.subtitle}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'placement',
                header: 'محل نمایش',
                render: (banner) => (
                  <span className="text-[11px]">
                    {PLACEMENTS.find((p) => p.value === banner.placement)?.label || banner.placement}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                render: (banner) => (
                  <Badge tone={banner.isActive ? 'success' : 'neutral'}>{banner.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                ),
              },
              {
                key: 'actions',
                header: '',
                render: (banner) =>
                  canEdit ? (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setBannerEditor({
                            id: banner.id,
                            placement: banner.placement,
                            title: banner.title,
                            subtitle: banner.subtitle,
                            image: banner.image,
                            cta: banner.cta,
                            departmentId: banner.departmentId || '',
                            sortOrder: String(banner.sortOrder || 0),
                            isActive: banner.isActive,
                          })
                        }
                        className="p-1.5 hover:bg-[#F2F2F2] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting({ kind: 'banner', id: banner.id })}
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
      )}

      <p className="text-[11px] text-[#999999] flex items-center gap-1.5">
        <Megaphone className="w-3.5 h-3.5" />
        تغییرات پس از بازآوری صفحه فروشگاه بلافاصله اعمال می‌شود.
      </p>

      <Modal
        open={Boolean(slideEditor)}
        onClose={() => setSlideEditor(null)}
        title={slideEditor?.id ? 'ویرایش اسلاید' : 'اسلاید جدید'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSlideEditor(null)}>
              انصراف
            </Button>
            <Button size="sm" onClick={saveSlide} loading={saving}>
              ذخیره
            </Button>
          </>
        }
      >
        {slideEditor && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="خط بالای عنوان">
                <Input value={String(slideEditor.eyebrow || '')} onChange={(e) => setSlideEditor({ ...slideEditor, eyebrow: e.target.value })} />
              </Field>
              <Field label="عنوان" required>
                <Input value={String(slideEditor.title || '')} onChange={(e) => setSlideEditor({ ...slideEditor, title: e.target.value })} />
              </Field>
              <Field label="زیرعنوان" className="sm:col-span-2">
                <Textarea rows={2} value={String(slideEditor.subtitle || '')} onChange={(e) => setSlideEditor({ ...slideEditor, subtitle: e.target.value })} />
              </Field>
              <Field label="متن دکمه">
                <Input value={String(slideEditor.ctaLabel || '')} onChange={(e) => setSlideEditor({ ...slideEditor, ctaLabel: e.target.value })} />
              </Field>
              <Field label="آدرس تصویر" required>
                <Input dir="ltr" value={String(slideEditor.image || '')} onChange={(e) => setSlideEditor({ ...slideEditor, image: e.target.value })} />
              </Field>
              <Field label="دسته مقصد دکمه">
                <Select
                  value={String(slideEditor.filterDepartment || 'all')}
                  onChange={(e) => setSlideEditor({ ...slideEditor, filterDepartment: e.target.value })}
                  options={FILTER_OPTIONS}
                />
              </Field>
              <Field label="تم">
                <Select
                  value={String(slideEditor.theme || 'light')}
                  onChange={(e) => setSlideEditor({ ...slideEditor, theme: e.target.value })}
                  options={[
                    { value: 'light', label: 'روشن' },
                    { value: 'warm', label: 'گرم' },
                  ]}
                />
              </Field>
              <Field label="ترتیب">
                <Input
                  dir="ltr"
                  type="number"
                  value={String(slideEditor.sortOrder || 0)}
                  onChange={(e) => setSlideEditor({ ...slideEditor, sortOrder: e.target.value })}
                />
              </Field>
            </div>
            <Toggle checked={Boolean(slideEditor.isActive)} onChange={(value) => setSlideEditor({ ...slideEditor, isActive: value })} label="نمایش در اسلایدر" />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(bannerEditor)}
        onClose={() => setBannerEditor(null)}
        title={bannerEditor?.id ? 'ویرایش بنر' : 'بنر جدید'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setBannerEditor(null)}>
              انصراف
            </Button>
            <Button size="sm" onClick={saveBanner} loading={saving}>
              ذخیره
            </Button>
          </>
        }
      >
        {bannerEditor && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="محل نمایش">
                <Select
                  value={String(bannerEditor.placement || 'home_top')}
                  onChange={(e) => setBannerEditor({ ...bannerEditor, placement: e.target.value })}
                  options={PLACEMENTS}
                />
              </Field>
              <Field label="بخش مرتبط (اختیاری)">
                <Select
                  value={String(bannerEditor.departmentId || '')}
                  onChange={(e) => setBannerEditor({ ...bannerEditor, departmentId: e.target.value })}
                  options={[
                    { value: '', label: 'بدون بخش' },
                    { value: 'women', label: 'زنانه' },
                    { value: 'men', label: 'مردانه' },
                    { value: 'kids', label: 'بچه‌گانه' },
                    { value: 'beauty', label: 'زیبایی' },
                  ]}
                />
              </Field>
              <Field label="عنوان" className="sm:col-span-2">
                <Input value={String(bannerEditor.title || '')} onChange={(e) => setBannerEditor({ ...bannerEditor, title: e.target.value })} />
              </Field>
              <Field label="زیرعنوان" className="sm:col-span-2">
                <Textarea rows={2} value={String(bannerEditor.subtitle || '')} onChange={(e) => setBannerEditor({ ...bannerEditor, subtitle: e.target.value })} />
              </Field>
              <Field label="آدرس تصویر" required>
                <Input dir="ltr" value={String(bannerEditor.image || '')} onChange={(e) => setBannerEditor({ ...bannerEditor, image: e.target.value })} />
              </Field>
              <Field label="متن دکمه">
                <Input value={String(bannerEditor.cta || '')} onChange={(e) => setBannerEditor({ ...bannerEditor, cta: e.target.value })} />
              </Field>
            </div>
            <Toggle checked={Boolean(bannerEditor.isActive)} onChange={(value) => setBannerEditor({ ...bannerEditor, isActive: value })} label="فعال" />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.kind === 'slide' ? 'حذف اسلاید' : 'حذف بنر'}
        message="این مورد برای همیشه حذف می‌شود. ادامه می‌دهید؟"
        loading={saving}
        onConfirm={async () => {
          if (!deleting) return;
          setSaving(true);
          try {
            if (deleting.kind === 'slide') await api.del(`/admin/content/hero/${deleting.id}`, 'admin');
            else await api.del(`/admin/content/banners/${deleting.id}`, 'admin');
            setDeleting(null);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'حذف ناموفق بود');
          } finally {
            setSaving(false);
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
