import { useState, useRef, useEffect, FormEvent } from 'react';
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronLeft,
  ChevronDown,
  Phone,
} from 'lucide-react';
import { DepartmentKey, MEGA_MENUS, toPersianDigits } from '../data/catalog';
import { InfoPageKey } from './InfoPages';
import { SafeImage } from './SafeImage';

interface HeaderProps {
  /** Dynamic mega menus/categories coming from the API (falls back to the static config). */
  menus?: Record<string, { label: string; department: string; columns: { heading: string; items: { label: string; query: string }[] }[]; featured: { title: string; subtitle: string; image: string; cta: string } }>;
  announcement?: string;
  cartCount: number;
  isLoggedIn: boolean;
  userName?: string;
  activeNav: DepartmentKey | 'all' | 'sale' | 'designer';
  onSelectDepartment: (dept: DepartmentKey | 'all' | 'sale' | 'designer') => void;
  onSelectInfoPage: (page: InfoPageKey) => void;
  onOpenAllProducts: () => void;
  onSearchQuery: (query: string) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
}

const NAV_ITEMS: { key: DepartmentKey | 'sale'; label: string; isSale?: boolean }[] = [
  { key: 'women', label: 'زنانه' },
  { key: 'men', label: 'مردانه' },
  { key: 'kids', label: 'بچه‌گانه' },
  { key: 'beauty', label: 'زیبایی و سلامت' },
  { key: 'sale', label: 'حراج استایل', isSale: true },
];

const MOBILE_SUPPORT_LINKS: { key: InfoPageKey; label: string }[] = [
  { key: 'faq', label: 'پاسخ به پرسش‌های متداول' },
  { key: 'returns', label: 'پیگیری و بازگشت کالا (۱۴ روز)' },
  { key: 'size-guide', label: 'راهنمای انتخاب سایز' },
  { key: 'contact', label: 'تماس با دیجی‌استایل' },
  { key: 'about', label: 'درباره دیجی‌استایل' },
];

export function Header({
  menus,
  announcement,
  cartCount,
  isLoggedIn,
  userName,
  activeNav,
  onSelectDepartment,
  onSelectInfoPage,
  onOpenAllProducts,
  onSearchQuery,
  onOpenSearch,
  onOpenCart,
  onOpenLogin,
}: HeaderProps) {
  const [hoveredMenu, setHoveredMenu] = useState<DepartmentKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileDept, setExpandedMobileDept] = useState<DepartmentKey | null>('women');
  const [drawerSearch, setDrawerSearch] = useState('');
  const closeTimeoutRef = useRef<number | null>(null);

  const openMenu = (key: DepartmentKey) => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setHoveredMenu(key);
  };

  const scheduleClose = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setHoveredMenu(null);
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) window.clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Lock body scroll & support Escape key when responsive drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  // Close desktop mega menu on Escape
  useEffect(() => {
    if (!hoveredMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHoveredMenu(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hoveredMenu]);

  const handleDrawerSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = drawerSearch.trim();
    if (!q) return;
    onSearchQuery(q);
    setDrawerSearch('');
    setMobileMenuOpen(false);
  };

  const menuConfig = menus && Object.keys(menus).length ? menus : MEGA_MENUS;
  const currentMega = hoveredMenu ? menuConfig[hoveredMenu] : null;

  return (
    <>
      {announcement ? (
        <div className="bg-[#111111] text-white text-center text-[11px] sm:text-[12px] py-2 px-4 tracking-wide">
          {announcement}
        </div>
      ) : null}
      <header
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EAEAEA]"
        onMouseLeave={scheduleClose}
      >
        {/* Crisp single-row 3-zone Digistyle editorial header */}
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10 h-[60px] lg:h-[74px] flex items-center justify-between gap-3 lg:gap-8">
          {/* Zone 1: Brand Wordmark + Mobile/Tablet Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منوی دسته‌بندی‌ها"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-11 h-11 -mr-1.5 flex items-center justify-center text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5 stroke-[1.75]" />
            </button>

            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onSelectDepartment('all');
              }}
              className="font-latin text-[16px] sm:text-[19px] lg:text-[20px] font-bold tracking-[0.24em] sm:tracking-[0.26em] text-[#111111] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
              dir="ltr"
            >
              DIGISTYLE
            </a>
          </div>

          {/* Zone 2: Desktop Single-Line Editorial Navigation */}
          <nav
            aria-label="دسته‌بندی‌های اصلی"
            className="hidden lg:flex items-center gap-7 xl:gap-9"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => {
                    if (item.key !== 'sale') openMenu(item.key);
                    else setHoveredMenu(null);
                  }}
                  onClick={() => {
                    onSelectDepartment(item.key);
                    setHoveredMenu(null);
                  }}
                  className={`relative py-6 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    item.isSale
                      ? 'text-[#F04D7D] hover:text-[#D83B6A]'
                      : isActive
                      ? 'text-[#111111]'
                      : 'text-[#3F3F3F] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-0 inset-x-0 h-[2px] transition-transform duration-200 origin-center ${
                      item.isSale ? 'bg-[#F04D7D]' : 'bg-[#111111]'
                    } ${
                      isActive || hoveredMenu === item.key
                        ? 'scale-x-100'
                        : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Responsive Storefront Utility Actions (>= 44px touch targets on mobile) */}
          <div className="flex items-center gap-1 sm:gap-3 lg:gap-5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="جستجو در محصولات"
              className="min-w-[44px] h-[44px] lg:h-auto lg:min-w-0 flex items-center justify-center gap-2 px-2.5 lg:py-2 text-[13px] text-[#444444] hover:text-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-[18px] h-[18px] stroke-[1.75]" />
              <span className="hidden md:inline">جستجو</span>
            </button>

            <button
              type="button"
              onClick={onOpenLogin}
              aria-label={isLoggedIn ? 'حساب کاربری' : 'ورود به حساب کاربری'}
              className="min-w-[44px] h-[44px] lg:h-auto lg:min-w-0 flex items-center justify-center gap-2 px-2.5 lg:py-2 text-[13px] font-medium text-[#222222] hover:text-[#F04D7D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-[18px] h-[18px] stroke-[1.75]" />
              <span className="hidden sm:inline">
                {isLoggedIn ? userName || 'حساب کاربری' : 'وارد شوید'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="سبد خرید"
              className="relative min-h-[40px] flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 text-[13px] font-medium bg-[#111111] text-white hover:bg-[#2A2A2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-[17px] h-[17px] stroke-[1.75]" />
              <span className="hidden sm:inline">سبد خرید</span>
              <span className="tabular-fa text-[12px] font-semibold">
                ({toPersianDigits(cartCount)})
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Digistyle Mega Menu */}
        {currentMega && (
          <div
            onMouseEnter={() => {
              if (closeTimeoutRef.current) {
                window.clearTimeout(closeTimeoutRef.current);
                closeTimeoutRef.current = null;
              }
            }}
            onMouseLeave={scheduleClose}
            className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#E5E5E5] shadow-[0_18px_40px_rgba(0,0,0,0.06)]"
          >
            <div className="max-w-[1380px] mx-auto px-10 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-8 grid grid-cols-3 gap-8">
                {currentMega.columns.map((col) => (
                  <div key={col.heading}>
                    <h3 className="text-[13px] font-bold text-[#111111] pb-3 mb-3 border-b border-[#EFEFEF]">
                      {col.heading}
                    </h3>
                    <ul className="space-y-2.5">
                      {col.items.map((sub) => (
                        <li key={sub.label}>
                          <button
                            type="button"
                            onClick={() => {
                              onSearchQuery(sub.query);
                              setHoveredMenu(null);
                            }}
                            className="text-[13px] text-[#555555] hover:text-[#F04D7D] transition-colors cursor-pointer text-right"
                          >
                            {sub.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="col-span-4 border-r border-[#EFEFEF] pr-8 flex gap-5 items-center">
                <div className="w-32 aspect-[3/4] bg-[#F5F5F5] overflow-hidden shrink-0">
                  <SafeImage
                    src={currentMega.featured.image}
                    alt={currentMega.featured.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[12px] text-[#777777]">پیشنهاد سردبیر</p>
                  <h4 className="text-[16px] font-bold text-[#111111] leading-snug">
                    {currentMega.featured.title}
                  </h4>
                  <p className="text-[13px] text-[#555555] leading-relaxed">
                    {currentMega.featured.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDepartment(currentMega.department as DepartmentKey | 'sale');
                      setHoveredMenu(null);
                    }}
                    className="inline-flex items-center gap-1 pt-2 text-[13px] font-semibold text-[#111111] hover:text-[#F04D7D] transition-colors cursor-pointer"
                  >
                    <span>{currentMega.featured.cta}</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Responsive Mobile & Tablet Slide-In RTL Accordion Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileMenuOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileMenuOpen}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* Slide-In Panel from Right (RTL start) */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="منوی اصلی دیجی‌استایل"
          className={`fixed top-0 right-0 bottom-0 z-10 w-[88%] max-w-[360px] bg-white flex flex-col shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Top Bar */}
          <div className="flex items-center justify-between px-5 h-[60px] border-b border-[#EAEAEA] shrink-0">
            <span
              className="font-latin text-[16px] font-bold tracking-[0.24em] text-[#111111]"
              dir="ltr"
            >
              DIGISTYLE
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="بستن منو"
              className="w-11 h-11 -ml-2 flex items-center justify-center text-[#111111] hover:bg-[#F5F5F5] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Instant Search Inside Mobile Menu */}
          <div className="px-5 py-3.5 border-b border-[#EFEFEF] bg-[#FAFAFA] shrink-0">
            <form onSubmit={handleDrawerSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#888888] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={drawerSearch}
                onChange={(e) => setDrawerSearch(e.target.value)}
                placeholder="جستجوی لباس، کفش یا برند..."
                className="w-full h-11 pr-9 pl-3 bg-white border border-[#E0E0E0] text-[13px] text-[#111111] placeholder:text-[#999999] focus:outline-none focus:border-[#111111]"
              />
            </form>
          </div>

          {/* Scrollable Multi-Level Category & Support Navigation */}
          <div className="flex-1 overflow-y-auto px-5 py-2">
            {/* Primary Expandable Department Accordions */}
            <div className="divide-y divide-[#F0F0F0]">
              {(['women', 'men', 'kids', 'beauty'] as DepartmentKey[]).map((deptKey) => {
                const config = menuConfig[deptKey];
                const isExpanded = expandedMobileDept === deptKey;
                return (
                  <div key={deptKey} className="py-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileDept(isExpanded ? null : deptKey)
                      }
                      aria-expanded={isExpanded}
                      className="w-full min-h-[48px] flex items-center justify-between text-[15px] font-semibold text-[#111111] cursor-pointer"
                    >
                      <span>{config.label}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#666666] transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-[#111111]' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="pb-4 pr-3 space-y-4">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDepartment(deptKey);
                            setMobileMenuOpen(false);
                          }}
                          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#F04D7D] py-1 cursor-pointer"
                        >
                          <span>مشاهده همه محصولات {config.label}</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>

                        {config.columns.map((col) => (
                          <div key={col.heading} className="space-y-2">
                            <p className="text-[12px] font-bold text-[#777777]">
                              {col.heading}
                            </p>
                            <div className="flex flex-col gap-1 pr-2 border-r border-[#EAEAEA]">
                              {col.items.map((sub) => (
                                <button
                                  key={sub.label}
                                  type="button"
                                  onClick={() => {
                                    onSearchQuery(sub.query);
                                    setMobileMenuOpen(false);
                                  }}
                                  className="py-1.5 text-right text-[13px] text-[#444444] hover:text-[#111111] cursor-pointer"
                                >
                                  {sub.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Direct Storefront Highlights */}
              <button
                type="button"
                onClick={() => {
                  onSelectDepartment('sale');
                  setMobileMenuOpen(false);
                }}
                className="w-full min-h-[48px] flex items-center justify-between text-[15px] font-bold text-[#F04D7D] cursor-pointer"
              >
                <span>حراج استایل و شگفت‌آویز</span>
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenAllProducts();
                  setMobileMenuOpen(false);
                }}
                className="w-full min-h-[48px] flex items-center justify-between text-[15px] font-medium text-[#111111] cursor-pointer"
              >
                <span>همه محصولات فروشگاه</span>
                <ChevronLeft className="w-4 h-4 text-[#888888]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectDepartment('designer');
                  setMobileMenuOpen(false);
                }}
                className="w-full min-h-[48px] flex items-center justify-between text-[15px] font-medium text-[#111111] cursor-pointer"
              >
                <span>خانه طراحان ایرانی</span>
                <ChevronLeft className="w-4 h-4 text-[#888888]" />
              </button>
            </div>

            {/* Customer Care & Help Center Links */}
            <div className="mt-6 pt-5 border-t border-[#E6E6E6] pb-4 space-y-2">
              <p className="text-[12px] font-bold text-[#888888] mb-2">
                خدمات مشتریان و راهنما
              </p>
              {MOBILE_SUPPORT_LINKS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelectInfoPage(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 flex items-center justify-between text-[13px] text-[#444444] hover:text-[#111111] cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ChevronLeft className="w-3.5 h-3.5 text-[#999999]" />
                </button>
              ))}
            </div>
          </div>

          {/* Drawer Footer: Account & 24/7 Support Phone */}
          <div className="p-4 border-t border-[#EAEAEA] bg-[#FAFAFA] space-y-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLogin();
              }}
              className="w-full h-11 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>
                {isLoggedIn ? `حساب کاربری (${userName})` : 'ورود یا ثبت‌نام در دیجی‌استایل'}
              </span>
            </button>

            <div className="flex items-center justify-between text-[12px] text-[#666666] px-1">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#111111]" />
                پشتیبانی ۲۴ ساعته
              </span>
              <span className="tabular-fa font-semibold text-[#111111]" dir="ltr">
                ۰۲۱ - ۶۱۹۳۰۳۰۰
              </span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
