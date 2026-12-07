import { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  SlidersHorizontal,
  X,
  Search,
  LayoutGrid,
  Grid3X3,
  ArrowRight,
} from 'lucide-react';
import {
  DEPARTMENT_LABELS,
  DepartmentKey,
  Product,
  formatToman,
  toPersianDigits,
} from '../data/catalog';
import { ProductCard } from './ProductCard';

export type ProductsSortKey =
  | 'featured'
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'discount';

export interface ProductsFilterState {
  department: DepartmentKey | 'all' | 'sale' | 'designer';
  brands: string[];
  categories: string[];
  sizes: string[];
  onlyDiscounted: boolean;
  maxPrice: number;
  search: string;
}

export interface ProductsFacets {
  brands: { id: string; name: string; count: number }[];
  categories: { id: string; name: string; count: number }[];
  sizes: { name: string; count: number }[];
  priceRange?: { min: number; max: number };
}

interface ProductsPageProps {
  products: Product[];
  facets?: ProductsFacets;
  loading?: boolean;
  totalCount?: number;
  couponsTip?: string;
  filters: ProductsFilterState;
  wishlist: string[];
  onChangeFilters: (next: ProductsFilterState) => void;
  onResetFilters: () => void;
  onBackHome: () => void;
  onOpenProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product) => void;
}

const MAX_CATALOG_PRICE = 15000000;

const DEPT_TABS: { key: DepartmentKey | 'all' | 'sale' | 'designer'; label: string }[] = [
  { key: 'all', label: 'همه محصولات' },
  { key: 'women', label: 'زنانه' },
  { key: 'men', label: 'مردانه' },
  { key: 'kids', label: 'بچه‌گانه' },
  { key: 'beauty', label: 'زیبایی و سلامت' },
  { key: 'sale', label: 'حراج استایل' },
  { key: 'designer', label: 'خانه طراحان ایرانی' },
];

const SORT_OPTIONS: { key: ProductsSortKey; label: string }[] = [
  { key: 'featured', label: 'پربازدیدترین' },
  { key: 'newest', label: 'جدیدترین' },
  { key: 'price-asc', label: 'ارزان‌ترین' },
  { key: 'price-desc', label: 'گران‌ترین' },
  { key: 'discount', label: 'بیشترین تخفیف' },
];

export function ProductsPage({
  products,
  facets,
  loading = false,
  totalCount,
  filters,
  wishlist,
  onChangeFilters,
  onResetFilters,
  onBackHome,
  onOpenProduct,
  onToggleWishlist,
  onQuickAdd,
}: ProductsPageProps) {
  const [sortBy, setSortBy] = useState<ProductsSortKey>('featured');
  const [gridCols, setGridCols] = useState<3 | 4>(3);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');

  // Accordion open sections in desktop sidebar
  const [openSections, setOpenSections] = useState({
    category: true,
    brand: true,
    size: true,
    price: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Derive available facet options from catalog
  const allBrands = useMemo(() => {
    const fromProducts = products.map((p) => p.brand).filter(Boolean);
    const fromFacets = (facets?.brands || []).map((b) => b.name).filter(Boolean);
    return Array.from(new Set([...fromProducts, ...fromFacets]));
  }, [products, facets]);

  const allCategories = useMemo(() => {
    const fromProducts = products.map((p) => p.category).filter(Boolean);
    const fromFacets = (facets?.categories || []).map((c) => c.name).filter(Boolean);
    return Array.from(new Set([...fromProducts, ...fromFacets]));
  }, [products, facets]);

  const allSizes = useMemo(() => {
    const fromProducts = products.flatMap((p) => p.sizes);
    const fromFacets = (facets?.sizes || []).map((s) => s.name);
    return Array.from(new Set([...fromProducts, ...fromFacets].filter(Boolean))).slice(0, 16);
  }, [products, facets]);

  const filteredBrandsList = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return allBrands;
    return allBrands.filter((b) => b.toLowerCase().includes(q));
  }, [allBrands, brandSearch]);

  // Apply all active filters & sorting
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (filters.department === 'sale') {
      list = list.filter((p) => Boolean(p.discountPercent));
    } else if (filters.department === 'designer') {
      list = list.filter((p) => Boolean(p.isDesigner));
    } else if (filters.department !== 'all') {
      list = list.filter((p) => p.department === filters.department);
    }

    if (filters.brands.length > 0) {
      list = list.filter((p) => filters.brands.includes(p.brand));
    }

    if (filters.categories.length > 0) {
      list = list.filter((p) => filters.categories.includes(p.category));
    }

    if (filters.sizes.length > 0) {
      list = list.filter((p) => p.sizes.some((s) => filters.sizes.includes(s)));
    }

    if (filters.onlyDiscounted) {
      list = list.filter((p) => Boolean(p.discountPercent));
    }

    if (filters.maxPrice < MAX_CATALOG_PRICE) {
      list = list.filter((p) => p.price <= filters.maxPrice);
    }

    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.brandEn.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'discount') {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    }

    return list;
  }, [products, filters, sortBy]);

  const toggleArrayItem = (arr: string[], value: string) =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const activeFilterCount =
    filters.brands.length +
    filters.categories.length +
    filters.sizes.length +
    (filters.onlyDiscounted ? 1 : 0) +
    (filters.maxPrice < MAX_CATALOG_PRICE ? 1 : 0) +
    (filters.search.trim() ? 1 : 0);

  const pageHeading = useMemo(() => {
    if (filters.brands.length === 1) return `محصولات برند ${filters.brands[0]}`;
    if (filters.categories.length === 1) return filters.categories[0];
    if (filters.search.trim()) return `نتایج جستجو برای «${filters.search.trim()}»`;
    if (filters.department === 'sale') return 'حراج استایل و شگفت‌آویز';
    if (filters.department === 'designer') return 'خانه طراحان ایرانی';
    if (filters.department !== 'all') {
      return `فروشگاه ${DEPARTMENT_LABELS[filters.department]}`;
    }
    return 'همه محصولات دیجی‌استایل';
  }, [filters]);

  const renderFiltersContent = () => (
    <div className="divide-y divide-[#EAEAEA]">
      {/* Search within results */}
      <div className="pb-5">
        <label className="block text-[13px] font-bold text-[#111111] mb-2.5">
          جستجو در نتایج
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#888888] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              onChangeFilters({ ...filters, search: e.target.value })
            }
            placeholder="نام کالا یا برند..."
            className="w-full pr-9 pl-3 py-2.5 bg-[#FAFAFA] border border-[#E2E2E2] text-[13px] text-[#111111] placeholder:text-[#999999] focus:outline-none focus:bg-white focus:border-[#111111]"
          />
        </div>
      </div>

      {/* Only Discounted Toggle */}
      <div className="py-4 flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-[#111111]">
          فقط کالاهای تخفیف‌دار
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={filters.onlyDiscounted}
          onClick={() =>
            onChangeFilters({
              ...filters,
              onlyDiscounted: !filters.onlyDiscounted,
            })
          }
          className={`w-10 h-5.5 rounded-full transition-colors relative cursor-pointer ${
            filters.onlyDiscounted ? 'bg-[#F04D7D]' : 'bg-[#D6D6D6]'
          }`}
        >
          <span
            className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white transition-transform ${
              filters.onlyDiscounted ? 'left-0.5' : 'right-0.5'
            }`}
          />
        </button>
      </div>

      {/* Category Filter */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between text-[13px] font-bold text-[#111111] cursor-pointer"
        >
          <span>دسته‌بندی</span>
          <ChevronDown
            className={`w-4 h-4 text-[#666666] transition-transform ${
              openSections.category ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.category && (
          <div className="pt-3.5 space-y-2.5">
            {allCategories.map((cat) => {
              const checked = filters.categories.includes(cat);
              return (
                <label
                  key={cat}
                  className="flex items-center gap-2.5 text-[13px] text-[#444444] hover:text-[#111111] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onChangeFilters({
                        ...filters,
                        categories: toggleArrayItem(filters.categories, cat),
                      })
                    }
                    className="w-4 h-4 accent-[#111111] cursor-pointer"
                  />
                  <span>{cat}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Brand Filter */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleSection('brand')}
          className="w-full flex items-center justify-between text-[13px] font-bold text-[#111111] cursor-pointer"
        >
          <span>برند</span>
          <ChevronDown
            className={`w-4 h-4 text-[#666666] transition-transform ${
              openSections.brand ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.brand && (
          <div className="pt-3.5 space-y-3">
            <input
              type="text"
              value={brandSearch}
              onChange={(e) => setBrandSearch(e.target.value)}
              placeholder="جستجوی برند..."
              className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] text-[12px] focus:outline-none focus:border-[#111111]"
            />
            <div className="space-y-2.5 max-h-[210px] overflow-y-auto pl-1">
              {filteredBrandsList.map((brand) => {
                const checked = filters.brands.includes(brand);
                return (
                  <label
                    key={brand}
                    className="flex items-center gap-2.5 text-[13px] text-[#444444] hover:text-[#111111] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChangeFilters({
                          ...filters,
                          brands: toggleArrayItem(filters.brands, brand),
                        })
                      }
                      className="w-4 h-4 accent-[#111111] cursor-pointer"
                    />
                    <span>{brand}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Size Filter */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleSection('size')}
          className="w-full flex items-center justify-between text-[13px] font-bold text-[#111111] cursor-pointer"
        >
          <span>سایز</span>
          <ChevronDown
            className={`w-4 h-4 text-[#666666] transition-transform ${
              openSections.size ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.size && (
          <div className="pt-3.5 grid grid-cols-3 gap-1.5">
            {allSizes.map((size) => {
              const active = filters.sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      sizes: toggleArrayItem(filters.sizes, size),
                    })
                  }
                  className={`py-2 px-1.5 text-[12px] font-medium border transition-colors truncate tabular-fa cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#333333] border-[#E0E0E0] hover:border-[#111111]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Price Range Filter */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-[13px] font-bold text-[#111111] cursor-pointer"
        >
          <span>محدوده قیمت</span>
          <ChevronDown
            className={`w-4 h-4 text-[#666666] transition-transform ${
              openSections.price ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openSections.price && (
          <div className="pt-4 space-y-3">
            <div className="flex items-center justify-between text-[12px] text-[#555555] tabular-fa">
              <span>حداکثر قیمت:</span>
              <strong className="text-[#111111]">
                {formatToman(filters.maxPrice)} تومان
              </strong>
            </div>
            <input
              type="range"
              min={1500000}
              max={MAX_CATALOG_PRICE}
              step={500000}
              value={filters.maxPrice}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  maxPrice: Number(e.target.value),
                })
              }
              className="w-full accent-[#111111] cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-[#888888] tabular-fa">
              <span>۱,۵۰۰,۰۰۰</span>
              <span>۱۵,۰۰۰,۰۰۰ تومان</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-white pb-20">
      {/* Breadcrumb Strip */}
      <div className="border-b border-[#EFEFEF] bg-[#FAFAFA]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="مسیر صفحه محصولات"
            className="flex items-center gap-1.5 text-[12px] text-[#666666]"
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
              onClick={onResetFilters}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              محصولات
            </button>
            <ChevronLeft className="w-3.5 h-3.5 text-[#AAAAAA]" />
            <span className="text-[#111111] font-medium">{pageHeading}</span>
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

      {/* Category Header & Department Switcher */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-6 border-b border-[#EFEFEF]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[26px] sm:text-[32px] font-extrabold text-[#111111]">
              {pageHeading}
            </h1>
            <p className="text-[13px] text-[#666666] mt-1 tabular-fa">
              نمایش {toPersianDigits(totalCount ?? filteredProducts.length)} کالا با ضمانت اصالت و ۱۴ روز بازگشت
            </p>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#F04D7D] hover:text-[#D83B6A] self-start sm:self-auto cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>حذف همه فیلترها ({toPersianDigits(activeFilterCount)})</span>
            </button>
          )}
        </div>

        {/* Clean Department Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {DEPT_TABS.map((tab) => {
            const active = filters.department === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    department: tab.key,
                  })
                }
                className={`px-4 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white'
                    : 'bg-[#F5F5F5] text-[#444444] hover:bg-[#EAEAEA] hover:text-[#111111]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Digistyle PLP Body */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
        <div className="flex flex-col lg:flex-row items-start gap-8 xl:gap-10">
          {/* Desktop Sidebar Filters */}
          <aside
            aria-label="فیلترهای محصولات"
            className="hidden lg:block w-[270px] xl:w-[285px] shrink-0 sticky top-[96px]"
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#111111]">
              <h2 className="text-[15px] font-bold text-[#111111]">فیلترها</h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-[12px] font-medium text-[#F04D7D] hover:underline cursor-pointer"
                >
                  پاک کردن
                </button>
              )}
            </div>
            {renderFiltersContent()}
          </aside>

          {/* Main Product Listing Area */}
          <div className="flex-1 min-w-0 w-full">
            {/* Mobile Filter Trigger + Sort Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#EFEFEF]">
              {/* Mobile Filter Button */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#111111] text-[13px] font-semibold text-[#111111] cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>
                  فیلترها
                  {activeFilterCount > 0
                    ? ` (${toPersianDigits(activeFilterCount)})`
                    : ''}
                </span>
              </button>

              {/* Digistyle Editorial Inline Sort Controls */}
              <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
                <span className="text-[13px] font-semibold text-[#666666] whitespace-nowrap hidden sm:inline">
                  مرتب‌سازی:
                </span>
                <div className="flex items-center gap-4">
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSortBy(opt.key)}
                        className={`text-[13px] whitespace-nowrap shrink-0 pb-1 transition-colors cursor-pointer ${
                          active
                            ? 'font-bold text-[#F04D7D] border-b-2 border-[#F04D7D]'
                            : 'text-[#555555] hover:text-[#111111]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop Grid Density Toggle */}
              <div className="hidden xl:flex items-center gap-1.5 border border-[#E5E5E5] p-1">
                <button
                  type="button"
                  onClick={() => setGridCols(3)}
                  aria-label="نمایش ۳ ستونه"
                  className={`p-1.5 transition-colors cursor-pointer ${
                    gridCols === 3
                      ? 'bg-[#111111] text-white'
                      : 'text-[#777777] hover:text-[#111111]'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setGridCols(4)}
                  aria-label="نمایش ۴ ستونه"
                  className={`p-1.5 transition-colors cursor-pointer ${
                    gridCols === 4
                      ? 'bg-[#111111] text-white'
                      : 'text-[#777777] hover:text-[#111111]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Product Grid or Clean Empty State */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="animate-pulse">
                    <div className="aspect-[3/4] bg-[#F2F2F2]" />
                    <div className="h-3 w-24 bg-[#EAEAEA] mt-4" />
                    <div className="h-4 w-full bg-[#F2F2F2] mt-2" />
                    <div className="h-4 w-2/3 bg-[#F2F2F2] mt-2" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-20 px-6 text-center bg-[#FAFAFA] border border-[#EAEAEA]">
                <p className="text-[17px] font-bold text-[#111111] mb-2">
                  کالایی با فیلترهای انتخاب‌شده پیدا نشد
                </p>
                <p className="text-[13px] text-[#666666] mb-6">
                  برخی فیلترها را تغییر دهید یا همه فیلترها را پاک کنید تا تمامی محصولات نمایش داده شوند.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-6 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  حذف همه فیلترها
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10 ${
                  gridCols === 4 ? 'lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-3'
                }`}
              >
                {filteredProducts.map((product) => (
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
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-start bg-black/45"
          onClick={() => setMobileFiltersOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="فیلتر محصولات"
        >
          <div
            className="w-[86%] max-w-[340px] bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 h-[64px] border-b border-[#EAEAEA] flex items-center justify-between shrink-0">
              <span className="text-[15px] font-bold text-[#111111]">فیلتر محصولات</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="بستن فیلترها"
                className="p-2 text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderFiltersContent()}</div>
            <div className="p-4 border-t border-[#EAEAEA] flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetFilters();
                  setMobileFiltersOpen(false);
                }}
                className="px-4 py-3 border border-[#DCDCDC] text-[13px] font-medium text-[#111111]"
              >
                پاک کردن
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-3 bg-[#111111] text-white text-[13px] font-bold tabular-fa"
              >
                مشاهده {toPersianDigits(filteredProducts.length)} کالا
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
