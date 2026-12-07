import { X, ChevronLeft } from 'lucide-react';
import {
  DepartmentKey,
  Product,
  toPersianDigits,
} from '../data/catalog';
import { ProductCard } from './ProductCard';

export type CatalogSort = 'featured' | 'newest' | 'price-asc' | 'discount';

interface CatalogSectionProps {
  products: Product[];
  activeFilter: DepartmentKey | 'all' | 'sale' | 'designer';
  activeBrand: string | null;
  activeCategoryLabel: string | null;
  searchQuery: string;
  sortBy: CatalogSort;
  wishlist: string[];
  onChangeFilter: (filter: DepartmentKey | 'all' | 'sale' | 'designer') => void;
  onChangeSort: (sort: CatalogSort) => void;
  onClearAllFilters: () => void;
  onToggleWishlist: (id: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onViewAllProducts: () => void;
}

const FILTER_TABS: { key: DepartmentKey | 'all' | 'sale' | 'designer'; label: string }[] = [
  { key: 'all', label: 'همه محصولات' },
  { key: 'women', label: 'زنانه' },
  { key: 'men', label: 'مردانه' },
  { key: 'kids', label: 'بچه‌گانه' },
  { key: 'beauty', label: 'زیبایی و سلامت' },
  { key: 'sale', label: 'حراج استایل' },
  { key: 'designer', label: 'خانه طراحان' },
];

export function CatalogSection({
  products,
  activeFilter,
  activeBrand,
  activeCategoryLabel,
  searchQuery,
  sortBy,
  wishlist,
  onChangeFilter,
  onChangeSort,
  onClearAllFilters,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
  onViewAllProducts,
}: CatalogSectionProps) {
  const hasSecondaryFilter = Boolean(activeBrand || activeCategoryLabel || searchQuery.trim());

  return (
    <section
      id="catalog"
      aria-labelledby="catalog-heading"
      className="py-14 lg:py-20 bg-white border-t border-[#EFEFEF]"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header & Sorting Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[12px] text-[#777777] mb-1">منتخب کارشناسان مد</p>
            <h2
              id="catalog-heading"
              className="text-[24px] sm:text-[28px] font-extrabold text-[#111111]"
            >
              تازه‌ترین‌های دیجی‌استایل
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-[13px] text-[#666666] tabular-fa">
              {toPersianDigits(products.length)} کالا
            </span>

            <label className="flex items-center gap-2 text-[13px] text-[#555555]">
              <span>مرتب‌سازی:</span>
              <select
                value={sortBy}
                onChange={(e) => onChangeSort(e.target.value as CatalogSort)}
                className="bg-white border border-[#DCDCDC] px-3 py-2 text-[13px] font-medium text-[#111111] focus:outline-none focus:border-[#111111] cursor-pointer"
              >
                <option value="featured">پیشنهاد دیجی‌استایل</option>
                <option value="newest">جدیدترین</option>
                <option value="price-asc">ارزان‌ترین</option>
                <option value="discount">بیشترین تخفیف</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onViewAllProducts}
              className="inline-flex items-center gap-1 px-4 py-2 border border-[#111111] text-[13px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>صفحه همه محصولات</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#EFEFEF]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.key && !activeBrand && !activeCategoryLabel;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onChangeFilter(tab.key)}
                  className={`px-4 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F5F5F5] text-[#444444] hover:bg-[#EAEAEA] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasSecondaryFilter && (
            <div className="flex items-center gap-3 text-[13px]">
              <span className="text-[#555555]">
                فیلتر فعال:{' '}
                <strong className="text-[#111111]">
                  {activeBrand || activeCategoryLabel || searchQuery}
                </strong>
              </span>
              <button
                type="button"
                onClick={onClearAllFilters}
                className="inline-flex items-center gap-1 text-[#F04D7D] hover:text-[#D83B6A] font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>حذف فیلتر</span>
              </button>
            </div>
          )}
        </div>

        {/* Uniform Product Grid or Clean Empty State */}
        {products.length === 0 ? (
          <div className="py-16 text-center bg-[#FAFAFA] border border-[#EEEEEE]">
            <p className="text-[16px] font-semibold text-[#111111] mb-2">
              محصولی با این مشخصات یافت نشد
            </p>
            <p className="text-[13px] text-[#666666] mb-6">
              فیلترها را پاک کنید تا کل مجموعه پاییز و زمستان دیجی‌استایل را ببینید.
            </p>
            <button
              type="button"
              onClick={onClearAllFilters}
              className="px-6 py-2.5 bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
            >
              نمایش همه محصولات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
