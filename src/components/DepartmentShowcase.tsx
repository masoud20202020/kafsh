import { ChevronLeft } from 'lucide-react';
import {
  DEPARTMENT_SHOWCASE,
  DepartmentKey,
} from '../data/catalog';
import { SafeImage } from './SafeImage';

export interface DepartmentShowcaseView {
  department: DepartmentKey;
  label: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerImage: string;
  bannerPosition?: string;
  subcategories: {
    title: string;
    subtitle: string;
    image: string;
    imagePosition?: string;
    filterCategory: string;
  }[];
}

interface DepartmentShowcaseProps {
  activeTab: DepartmentKey;
  onChangeTab: (dept: DepartmentKey) => void;
  onSelectCategory: (dept: DepartmentKey, category?: string) => void;
  departments?: Partial<Record<DepartmentKey, DepartmentShowcaseView>>;
}

const TABS: { key: DepartmentKey; label: string }[] = [
  { key: 'women', label: 'زنانه' },
  { key: 'men', label: 'مردانه' },
  { key: 'kids', label: 'بچه‌گانه' },
  { key: 'beauty', label: 'زیبایی و سلامت' },
];

export function DepartmentShowcase({
  activeTab,
  onChangeTab,
  onSelectCategory,
  departments,
}: DepartmentShowcaseProps) {
  const current = departments?.[activeTab] || DEPARTMENT_SHOWCASE[activeTab];

  return (
    <section
      aria-labelledby="department-tabs-heading"
      className="py-14 lg:py-20 bg-white"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Digistyle Signature Centered Department Tabs */}
        <div className="flex flex-col items-center mb-10">
          <h2 id="department-tabs-heading" className="sr-only">
            دسته‌بندی محصولات بر اساس بخش
          </h2>
          <div
            role="tablist"
            aria-label="بخش‌های فروشگاه"
            className="flex items-center justify-center gap-6 sm:gap-12 border-b border-[#E8E8E8] w-full overflow-x-auto no-scrollbar"
          >
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => onChangeTab(tab.key)}
                  className={`relative pb-4 text-[15px] sm:text-[17px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'font-bold text-[#111111]'
                      : 'font-normal text-[#777777] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`absolute bottom-0 inset-x-0 h-[2px] bg-[#111111] transition-transform duration-200 ${
                      isSelected ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Wide Editorial Department Banner */}
        <div
          onClick={() => onSelectCategory(current.department)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectCategory(current.department);
            }
          }}
          className="group relative w-full h-[260px] sm:h-[320px] lg:h-[360px] bg-[#F4F3F1] overflow-hidden mb-6 cursor-pointer"
        >
          <SafeImage
            src={current.bannerImage}
            alt={current.bannerTitle}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02] ${
              current.bannerPosition || 'object-center'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-l from-black/65 via-black/35 to-transparent" />
          <div className="absolute inset-y-0 right-0 flex flex-col justify-center p-7 sm:p-12 max-w-[520px] text-white">
            <p className="text-[12px] font-medium text-white/80 mb-2">
              ویترین اختصاصی {current.label}
            </p>
            <h3 className="text-[24px] sm:text-[32px] font-bold leading-snug mb-3 [text-wrap:balance]">
              {current.bannerTitle}
            </h3>
            <p className="text-[14px] text-white/85 leading-relaxed mb-5">
              {current.bannerSubtitle}
            </p>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold border-b border-white/80 pb-1 self-start group-hover:border-[#F04D7D] group-hover:text-[#FFD6E2] transition-colors">
              <span>مشاهده همه محصولات {current.label}</span>
              <ChevronLeft className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* 4-Column Subcategory Visual Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {current.subcategories.map((sub) => (
            <button
              key={sub.title}
              type="button"
              onClick={() => onSelectCategory(current.department, sub.filterCategory)}
              className="group text-right bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-[#F5F5F5] overflow-hidden mb-3">
                <SafeImage
                  src={sub.image}
                  alt={sub.title}
                  className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                    sub.imagePosition || 'object-center'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-[14px] sm:text-[15px] font-semibold text-[#111111] group-hover:text-[#F04D7D] transition-colors">
                    {sub.title}
                  </h4>
                  <p className="text-[12px] text-[#777777] mt-0.5">{sub.subtitle}</p>
                </div>
                <ChevronLeft className="w-4 h-4 text-[#999999] group-hover:text-[#111111] transition-colors shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
