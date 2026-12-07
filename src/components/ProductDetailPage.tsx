import { useState, useEffect, FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Share2,
  Ruler,
  ShieldCheck,
  RotateCcw,
  Truck,
  Store,
  Check,
  Star,
  ThumbsUp,
  ZoomIn,
  X,
  ArrowRight,
} from 'lucide-react';
import {
  DEPARTMENT_LABELS,
  DepartmentKey,
  Product,
  ProductQuestion,
  ProductReview,
  formatToman,
  getResolvedQuestions,
  getResolvedReviews,
  getResolvedSpecs,
  toPersianDigits,
} from '../data/catalog';
import { SafeImage } from './SafeImage';
import { api } from '../lib/api';
import { useStore } from '../store/StoreContext';
import { ProductCard } from './ProductCard';
import { SizeGuideModal } from './SizeGuideModal';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  wishlist: string[];
  onBackHome: () => void;
  onSelectDepartment: (dept: DepartmentKey) => void;
  onSelectBrand: (brand: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenCart: () => void;
  onNotify: (msg: string) => void;
}

type DetailTab = 'specs' | 'reviews' | 'qa';

export function ProductDetailPage({
  product,
  allProducts,
  wishlist,
  onBackHome,
  onSelectDepartment,
  onSelectBrand,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart,
  onQuickAdd,
  onOpenCart,
  onNotify,
}: ProductDetailPageProps) {
  const gallery =
    product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'تک سایز');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>('specs');
  const [justAdded, setJustAdded] = useState(false);

  // Interactive reviews & Q&A state per product
  const [reviews, setReviews] = useState<ProductReview[]>(() => getResolvedReviews(product));
  const [helpfulVotes, setHelpfulVotes] = useState<string[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewFit, setNewReviewFit] = useState<ProductReview['fit']>('متناسب با سایز');
  const [newReviewTitle, setNewReviewTitle] = useState('');
  const [newReviewComment, setNewReviewComment] = useState('');

  const [questions, setQuestions] = useState<ProductQuestion[]>(() =>
    getResolvedQuestions(product)
  );
  const [newQuestionText, setNewQuestionText] = useState('');

  // Reset local state whenever product changes
  useEffect(() => {
    setActiveImgIdx(0);
    setLightboxOpen(false);
    setSelectedColor(product.colors[0]?.name || '');
    setSelectedSize(product.sizes[0] || 'تک سایز');
    setActiveTab('specs');
    setJustAdded(false);
    setReviews(getResolvedReviews(product));
    setQuestions(getResolvedQuestions(product));
    setShowReviewForm(false);
  }, [product]);

  const { customer, notify, settings } = useStore();
  const specs = getResolvedSpecs(product);
  const isWishlisted = wishlist.includes(product.id);
  const ratingValue = product.rating ?? 4.7;
  const totalReviews = (product.reviewCount ?? reviews.length) + (reviews.length - getResolvedReviews(product).length);
  const fitMatch = product.fitMatchPercent ?? 88;

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const aScore = (a.category === product.category ? 2 : 0) + (a.department === product.department ? 1 : 0);
      const bScore = (b.category === product.category ? 2 : 0) + (b.department === product.department ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  const returnDays = settings?.returnWindowDays ?? 14;
  const shippingCostLabel =
    product.price >= (settings?.freeShippingThreshold ?? 2000000)
      ? 'ارسال رایگان'
      : `${formatToman(settings?.standardShippingCost ?? 95000)} تومان`;

  const handlePrimaryAdd = () => {
    onAddToCart(product, selectedSize, selectedColor);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 3000);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    onNotify('لینک صفحه محصول کپی شد');
  };

  const handleVoteHelpful = (revId: string) => {
    if (helpfulVotes.includes(revId)) return;
    setHelpfulVotes((prev) => [...prev, revId]);
    setReviews((prev) =>
      prev.map((r) => (r.id === revId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!newReviewComment.trim()) return;
    if (!customer) {
      onNotify('برای ثبت دیدگاه ابتدا وارد حساب کاربری شوید.');
      return;
    }
    try {
      await api.post('/account/reviews', {
        productId: product.id,
        rating: newReviewRating,
        title: newReviewTitle.trim() || 'تجربه خرید من',
        comment: newReviewComment.trim(),
        fit: newReviewFit,
      });
      setNewReviewAuthor('');
      setNewReviewTitle('');
      setNewReviewComment('');
      setShowReviewForm(false);
      notify('دیدگاه شما ثبت شد و پس از تأیید نمایش داده می‌شود.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ثبت دیدگاه با خطا مواجه شد.', 'error');
    }
  };

  const handleSubmitQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    if (!customer) {
      onNotify('برای ثبت پرسش ابتدا وارد حساب کاربری شوید.');
      return;
    }
    try {
      await api.post('/account/questions', {
        productId: product.id,
        question: newQuestionText.trim(),
      });
      setNewQuestionText('');
      notify('پرسش شما ثبت شد؛ پس از پاسخ کارشناسان نمایش داده می‌شود.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ثبت پرسش با خطا مواجه شد.', 'error');
    }
  };

  return (
    <div className="bg-white pb-24 lg:pb-16">
      {/* Breadcrumb Bar (Authentic Digistyle Top Path) */}
      <div className="border-b border-[#EFEFEF] bg-[#FAFAFA]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="مسیر صفحه"
            className="flex items-center flex-wrap gap-1.5 text-[12px] text-[#666666]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              خانه
            </button>
            <ChevronLeft className="w-3.5 h-3.5 text-[#AAAAAA]" />
            <button
              type="button"
              onClick={() => onSelectDepartment(product.department)}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              {DEPARTMENT_LABELS[product.department]}
            </button>
            <ChevronLeft className="w-3.5 h-3.5 text-[#AAAAAA]" />
            <button
              type="button"
              onClick={() => onSelectBrand(product.brand)}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              {product.brand}
            </button>
            <ChevronLeft className="w-3.5 h-3.5 text-[#AAAAAA]" />
            <span className="text-[#111111] font-medium line-clamp-1 max-w-[260px] sm:max-w-[420px]">
              {product.title}
            </span>
          </nav>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#333333] hover:text-[#F04D7D] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Sticky Editorial PDP */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Column 1 (RTL Right): Sticky Studio Media Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-[96px]">
            <div className="flex flex-col-reverse sm:flex-row gap-4">
              {/* Vertical Thumbnail Strip */}
              {gallery.length > 1 && (
                <div className="flex sm:flex-col gap-3 sm:w-[88px] shrink-0 overflow-x-auto sm:overflow-visible no-scrollbar">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setActiveImgIdx(idx)}
                      aria-label={`تصویر ${toPersianDigits(idx + 1)}`}
                      className={`w-[72px] sm:w-full aspect-[3/4] bg-[#F5F5F5] overflow-hidden border transition-colors shrink-0 cursor-pointer ${
                        activeImgIdx === idx
                          ? 'border-[#111111]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={imgUrl}
                        alt={`${product.title} - نما ${toPersianDigits(idx + 1)}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Primary Studio Photo Frame */}
              <div className="relative flex-1 aspect-[3/4] max-h-[680px] bg-[#F5F5F5] overflow-hidden group">
                <SafeImage
                  src={gallery[activeImgIdx] || product.image}
                  alt={product.title}
                  className={`w-full h-full object-cover transition-transform duration-500 ${
                    product.imagePosition || 'object-center'
                  }`}
                />

                {/* Top Action Icons on Gallery */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                    className="w-10 h-10 bg-white/95 hover:bg-white flex items-center justify-center border border-[#EAEAEA] text-[#111111] transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isWishlisted ? 'fill-[#F04D7D] text-[#F04D7D]' : 'stroke-[1.75]'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="اشتراک‌گذاری لینک محصول"
                    className="w-10 h-10 bg-white/95 hover:bg-white flex items-center justify-center border border-[#EAEAEA] text-[#111111] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 stroke-[1.75]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="بزرگنمایی تصویر"
                    className="w-10 h-10 bg-white/95 hover:bg-white flex items-center justify-center border border-[#EAEAEA] text-[#111111] transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4 stroke-[1.75]" />
                  </button>
                </div>

                {/* Discount tag */}
                {product.discountPercent && (
                  <span className="absolute top-4 right-4 bg-[#111111] text-white px-2.5 py-1 text-[12px] font-bold tabular-fa">
                    {toPersianDigits(product.discountPercent)}٪ تخفیف
                  </span>
                )}

                {/* Gallery Prev / Next Controls */}
                {gallery.length > 1 && (
                  <div className="absolute bottom-4 inset-x-4 flex items-center justify-between">
                    <span className="bg-white/90 px-2.5 py-1 text-[12px] font-medium text-[#111111] tabular-fa">
                      {toPersianDigits(activeImgIdx + 1)} / {toPersianDigits(gallery.length)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImgIdx((prev) => (prev - 1 + gallery.length) % gallery.length)
                        }
                        aria-label="تصویر قبلی"
                        className="w-9 h-9 bg-white/95 hover:bg-[#111111] text-[#111111] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveImgIdx((prev) => (prev + 1) % gallery.length)}
                        aria-label="تصویر بعدی"
                        className="w-9 h-9 bg-white/95 hover:bg-[#111111] text-[#111111] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Column 2 (RTL Left): Contiguous Sticky Purchase Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-[96px] space-y-6">
            {/* Brand, Title, Clean Unboxed Metadata */}
            <div className="space-y-3 pb-6 border-b border-[#EFEFEF]">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onSelectBrand(product.brand)}
                  className="text-[13px] font-semibold text-[#F04D7D] hover:underline cursor-pointer"
                >
                  {product.brand}
                </button>
                <span
                  className="font-latin text-[12px] font-semibold tracking-[0.18em] text-[#777777] uppercase"
                  dir="ltr"
                >
                  {product.brandEn}
                </span>
              </div>

              <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#111111] leading-[1.45] [text-wrap:balance]">
                {product.title}
              </h1>

              {/* Clean Unboxed Inline Rating & SKU Metadata */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#666666] tabular-fa">
                <span className="inline-flex items-center gap-1 text-[#111111] font-semibold">
                  <Star className="w-3.5 h-3.5 fill-[#111111] text-[#111111]" />
                  {toPersianDigits(ratingValue.toFixed(1))}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('reviews');
                    document
                      .getElementById('product-tabs')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                >
                  {toPersianDigits(totalReviews)} دیدگاه کاربران
                </button>
                <span aria-hidden="true">·</span>
                <span>کد کالا: {toPersianDigits(product.sku)}</span>
              </div>
            </div>

            {/* Price Summary */}
            <div className="space-y-1.5 tabular-fa">
              {product.originalPrice && (
                <div className="flex items-center gap-3 text-[14px]">
                  <span className="text-[#9A9A9A] line-through">
                    {formatToman(product.originalPrice)} تومان
                  </span>
                  {product.discountPercent && (
                    <span className="font-bold text-[#F04D7D]">
                      {toPersianDigits(product.discountPercent)}٪ تخفیف شگفت‌آویز
                    </span>
                  )}
                </div>
              )}
              <p className="text-[26px] font-extrabold text-[#111111]">
                {formatToman(product.price)}{' '}
                <span className="text-[14px] font-normal text-[#555555]">تومان</span>
              </p>
            </div>

            {/* Color Selector */}
            <div className="space-y-3">
              <p className="text-[13px] text-[#555555]">
                رنگ انتخابی: <strong className="text-[#111111]">{selectedColor}</strong>
              </p>
              <div className="flex items-center gap-3">
                {product.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                      aria-label={c.name}
                      className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-offset-2 ring-[#111111] border-black/20'
                          : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {active && (
                        <Check
                          className={`w-4 h-4 ${
                            c.hex.toLowerCase().startsWith('#f') ||
                            c.hex.toLowerCase().startsWith('#e') ||
                            c.hex.toLowerCase().startsWith('#d')
                              ? 'text-[#111111]'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector + Size Guide Modal Link */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[13px] text-[#555555]">
                  سایز: <strong className="text-[#111111]">{selectedSize}</strong>
                </p>
                {product.sizeChartType !== 'onesize' && (
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#111111] hover:text-[#F04D7D] underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>جدول راهنمای سایز</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`h-11 px-2 text-[13px] font-semibold border transition-colors tabular-fa cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-[#DCDCDC] hover:border-[#111111]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {/* Digistyle Buyer Fit Feedback Bar */}
              {product.sizeChartType !== 'onesize' && (
                <div className="pt-1 flex items-center justify-between text-[12px] text-[#666666] tabular-fa">
                  <span>قالب بر اساس نظر خریداران:</span>
                  <span className="font-semibold text-[#111111]">
                    {toPersianDigits(fitMatch)}٪ متناسب با سایز استاندارد
                  </span>
                </div>
              )}
            </div>

            {/* Primary Buy CTA Block */}
            <div className="space-y-3 pt-2">
              {product.remainingStock && product.remainingStock <= 5 && (
                <p className="text-[12px] font-medium text-[#F04D7D] tabular-fa">
                  تنها {toPersianDigits(product.remainingStock)} عدد در انبار دیجی‌استایل باقی مانده است
                </p>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrimaryAdd}
                  className="flex-1 h-[50px] bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-bold transition-colors cursor-pointer"
                >
                  {justAdded ? 'به سبد خرید اضافه شد' : 'افزودن به سبد خرید'}
                </button>
                {justAdded && (
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="h-[50px] px-5 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    مشاهده سبد
                  </button>
                )}
              </div>
            </div>

            {/* Seller, Availability & Guarantees (Clean Hairline Structure) */}
            <div className="border border-[#EAEAEA] bg-[#FAFAFA] divide-y divide-[#ECECEC] text-[13px]">
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[#111111]">
                  <Store className="w-4 h-4 stroke-[1.7] shrink-0" />
                  <span>
                    فروشنده: <strong>{product.seller || 'دیجی‌استایل'}</strong>
                  </span>
                </div>
                <span className="text-[12px] font-medium text-[#444444]">
                  عملکرد: عالی
                </span>
              </div>

              <div className="p-4 flex items-center gap-2.5 text-[#333333]">
                <Truck className="w-4 h-4 stroke-[1.7] text-[#111111] shrink-0" />
                <span className="tabular-fa">
                  {(product.remainingStock ?? 0) > 0
                    ? `موجود در انبار · ارسال سریع · ${shippingCostLabel}`
                    : 'ناموجود — برای اطلاع از شارژ موجودی وارد حساب کاربری شوید'}
                </span>
              </div>

              <div className="p-4 flex items-center gap-2.5 text-[#333333]">
                <ShieldCheck className="w-4 h-4 stroke-[1.7] text-[#111111] shrink-0" />
                <span>ضمانت اصالت و سلامت فیزیکی کالا</span>
              </div>

              <div className="p-4 flex items-center gap-2.5 text-[#333333]">
                <RotateCcw className="w-4 h-4 stroke-[1.7] text-[#111111] shrink-0" />
                <span className="tabular-fa">
                  {toPersianDigits(returnDays)} روز مهلت تعویض سایز و بازگشت کالا
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Digistyle Tabbed Details: Specifications, Reviews, Q&A */}
      <section
        id="product-tabs"
        className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 mt-16 lg:mt-24"
      >
        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="جزئیات محصول"
          className="flex items-center gap-8 border-b border-[#E6E6E6] overflow-x-auto no-scrollbar"
        >
          {(
            [
              { key: 'specs', label: 'مشخصات محصول' },
              {
                key: 'reviews',
                label: `دیدگاه کاربران (${toPersianDigits(reviews.length)})`,
              },
              {
                key: 'qa',
                label: `پرسش و پاسخ (${toPersianDigits(questions.length)})`,
              },
            ] as { key: DetailTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`relative pb-4 text-[15px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'font-bold text-[#111111]'
                    : 'font-normal text-[#707070] hover:text-[#111111]'
                }`}
              >
                {tab.label}
                <span
                  className={`absolute bottom-0 inset-x-0 h-[2px] bg-[#111111] transition-transform duration-200 ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Tab 1: Specifications */}
        {activeTab === 'specs' && (
          <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-[18px] font-bold text-[#111111]">
                درباره این محصول
              </h2>
              <p className="text-[14px] text-[#444444] leading-[1.95]">
                {product.description}
              </p>

              {product.careInstructions && product.careInstructions.length > 0 && (
                <div className="pt-4 border-t border-[#EFEFEF] space-y-2.5">
                  <h3 className="text-[14px] font-bold text-[#111111]">
                    راهنمای نگهداری و شستشو
                  </h3>
                  <ul className="space-y-2 text-[13px] text-[#555555] list-disc pr-4 leading-relaxed">
                    {product.careInstructions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-[18px] font-bold text-[#111111] mb-4">
                مشخصات فنی
              </h2>
              <dl className="divide-y divide-[#EFEFEF] border-y border-[#EFEFEF]">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 text-[14px]"
                  >
                    <dt className="sm:col-span-4 text-[#707070] font-medium">
                      {spec.label}
                    </dt>
                    <dd className="sm:col-span-8 text-[#111111]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}

        {/* Tab 2: User Reviews */}
        {activeTab === 'reviews' && (
          <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Rating Summary Column */}
            <div className="lg:col-span-4 space-y-5">
              <div className="p-6 bg-[#FAFAFA] border border-[#EAEAEA] space-y-4">
                <div className="flex items-baseline gap-2 tabular-fa">
                  <span className="text-[36px] font-extrabold text-[#111111]">
                    {toPersianDigits(ratingValue.toFixed(1))}
                  </span>
                  <span className="text-[13px] text-[#707070]">از ۵</span>
                </div>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(ratingValue)
                          ? 'fill-[#111111] text-[#111111]'
                          : 'text-[#D4D4D4]'
                      }`}
                    />
                  ))}
                  <span className="text-[12px] text-[#666666] mr-2 tabular-fa">
                    بر اساس {toPersianDigits(totalReviews)} نظر ثبت‌شده
                  </span>
                </div>

                <p className="text-[13px] text-[#555555] pt-2 border-t border-[#EAEAEA]">
                  تجربه خرید خود را با دیگر کاربران دیجی‌استایل به اشتراک بگذارید.
                </p>

                <button
                  type="button"
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="w-full py-3 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  {showReviewForm ? 'انصراف از ثبت دیدگاه' : 'ثبت دیدگاه جدید'}
                </button>
              </div>
            </div>

            {/* Reviews List & Interactive Form */}
            <div className="lg:col-span-8 space-y-6">
              {showReviewForm && (
                <form
                  onSubmit={handleSubmitReview}
                  className="p-6 border border-[#DCDCDC] bg-[#FAFAFA] space-y-4"
                >
                  <h3 className="text-[15px] font-bold text-[#111111]">
                    ثبت دیدگاه شما درباره این کالا
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] text-[#555555] mb-1">
                        نام شما
                      </label>
                      <input
                        type="text"
                        value={newReviewAuthor}
                        onChange={(e) => setNewReviewAuthor(e.target.value)}
                        placeholder="مثال: کیانوش"
                        className="w-full px-3 py-2 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] text-[#555555] mb-1">
                        عنوان دیدگاه
                      </label>
                      <input
                        type="text"
                        value={newReviewTitle}
                        onChange={(e) => setNewReviewTitle(e.target.value)}
                        placeholder="خلاصه تجربه خرید شما"
                        className="w-full px-3 py-2 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <div className="space-y-1">
                      <span className="block text-[12px] text-[#555555]">امتیاز شما</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setNewReviewRating(star)}
                            aria-label={`امتیاز ${toPersianDigits(star)}`}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= newReviewRating
                                  ? 'fill-[#111111] text-[#111111]'
                                  : 'text-[#CCCCCC]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[12px] text-[#555555]">تناسب سایز</span>
                      <select
                        value={newReviewFit}
                        onChange={(e) =>
                          setNewReviewFit(e.target.value as ProductReview['fit'])
                        }
                        className="px-3 py-2 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                      >
                        <option value="متناسب با سایز">متناسب با سایز</option>
                        <option value="کوچک‌تر از استاندارد">کوچک‌تر از استاندارد</option>
                        <option value="بزرگ‌تر از استاندارد">بزرگ‌تر از استاندارد</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] text-[#555555] mb-1">
                      متن دیدگاه
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={newReviewComment}
                      onChange={(e) => setNewReviewComment(e.target.value)}
                      placeholder="درباره کیفیت، راحتی و سایز این محصول بنویسید..."
                      className="w-full px-3 py-2 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    ارسال دیدگاه
                  </button>
                </form>
              )}

              <div className="divide-y divide-[#EFEFEF]">
                {reviews.map((rev) => {
                  const voted = helpfulVotes.includes(rev.id);
                  return (
                    <article key={rev.id} className="py-6 first:pt-0 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[12px] text-[#666666]">
                          <strong className="text-[#111111] text-[13px]">{rev.author}</strong>
                          {rev.verifiedBuyer && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#444444]">خریدار تأییدشده</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{rev.date}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-[#111111] text-[#111111]'
                                  : 'text-[#DDDDDD]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <h3 className="text-[15px] font-bold text-[#111111]">{rev.title}</h3>
                      <p className="text-[14px] text-[#444444] leading-[1.85]">{rev.comment}</p>

                      <div className="flex items-center justify-between pt-1 text-[12px] text-[#666666]">
                        <span>تناسب سایز: {rev.fit}</span>
                        <button
                          type="button"
                          onClick={() => handleVoteHelpful(rev.id)}
                          className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-fa ${
                            voted ? 'text-[#F04D7D] font-semibold' : 'hover:text-[#111111]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>مفید بود ({toPersianDigits(rev.helpfulCount)})</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Questions & Answers */}
        {activeTab === 'qa' && (
          <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <form
                onSubmit={handleSubmitQuestion}
                className="p-6 bg-[#FAFAFA] border border-[#EAEAEA] space-y-4"
              >
                <h3 className="text-[15px] font-bold text-[#111111]">
                  پرسشی درباره این محصول دارید؟
                </h3>
                <textarea
                  required
                  rows={3}
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="سؤال خود را درباره سایز، جنس یا نحوه ارسال بنویسید..."
                  className="w-full px-3 py-2.5 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  className="w-full py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  ثبت پرسش
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#EFEFEF]">
              {questions.map((item) => (
                <div key={item.id} className="py-6 first:pt-0 space-y-3">
                  <p className="text-[15px] font-bold text-[#111111]">
                    پرسش: {item.question}
                  </p>
                  <p className="text-[14px] text-[#444444] leading-[1.85] pr-4 border-r border-[#DCDCDC]">
                    {item.answer}
                  </p>
                  <p className="text-[12px] text-[#777777]">
                    پاسخ از {item.answeredBy} · پرسشگر: {item.author}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Related Products Section */}
      <section
        aria-labelledby="related-heading"
        className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 mt-14 pt-14 border-t border-[#EFEFEF]"
      >
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-[12px] text-[#777777] mb-1">پیشنهاد برای تکمیل استایل</p>
            <h2
              id="related-heading"
              className="text-[22px] sm:text-[26px] font-extrabold text-[#111111]"
            >
              محصولات مشابه و مکمل
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {relatedProducts.map((rel) => (
            <ProductCard
              key={rel.id}
              product={rel}
              isWishlisted={wishlist.includes(rel.id)}
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* Mobile Sticky Bottom Buy Bar (<= 68px height) */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#E5E5E5] px-4 py-3 flex items-center justify-between gap-4">
        <div className="tabular-fa">
          <p className="text-[11px] text-[#777777]">قیمت نهایی</p>
          <p className="text-[16px] font-extrabold text-[#111111]">
            {formatToman(product.price)}{' '}
            <span className="text-[11px] font-normal text-[#555555]">تومان</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrimaryAdd}
          className="px-6 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          افزودن به سبد خرید
        </button>
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={sizeGuideOpen}
        type={product.sizeChartType || 'apparel'}
        brandName={product.brand}
        onClose={() => setSizeGuideOpen(false)}
      />

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="بزرگنمایی تصویر محصول"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="بستن بزرگنمایی"
            className="absolute top-5 left-5 w-10 h-10 bg-white/95 text-[#111111] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-[780px] max-h-[88vh] bg-[#F5F5F5] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={gallery[activeImgIdx] || product.image}
              alt={product.title}
              className="w-full h-full max-h-[88vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
