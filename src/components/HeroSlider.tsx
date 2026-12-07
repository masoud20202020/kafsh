import { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { DepartmentKey, HERO_SLIDES, toPersianDigits } from '../data/catalog';

export interface HeroSlideView {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  filterDepartment?: DepartmentKey | 'all' | 'sale' | 'designer';
  theme?: 'light' | 'warm';
}
import { SafeImage } from './SafeImage';

interface HeroSliderProps {
  onNavigateFilter: (dept: DepartmentKey | 'all' | 'sale' | 'designer') => void;
  slides?: HeroSlideView[];
}

export function HeroSlider({ onNavigateFilter, slides }: HeroSliderProps) {
  const list: HeroSlideView[] = slides && slides.length > 0 ? slides : HERO_SLIDES;
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % list.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [list.length]);

  const safeIndex = currentIndex % list.length;
  const current = list[safeIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + list.length) % list.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % list.length);
  };

  return (
    <section
      id="top"
      aria-label="کمپین‌های اصلی دیجی‌استایل"
      className="relative w-full bg-[#F5F4F2] overflow-hidden"
    >
      <div className="relative w-full min-h-[460px] sm:min-h-[540px] lg:h-[620px] xl:h-[660px]">
        {list.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-500 ease-out ${
              idx === safeIndex
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            <SafeImage
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover object-left sm:object-center"
            />
            {/* Measured gradient scrim on the right side (RTL reading side) for guaranteed 4.5:1+ contrast */}
            <div className="absolute inset-0 bg-gradient-to-l from-white/92 via-white/75 to-white/10 sm:from-white/88 sm:via-white/55 sm:to-transparent" />
          </div>
        ))}

        {/* Editorial RTL Hero Typography Overlay */}
        <div className="relative z-10 max-w-[1380px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center min-h-[460px] sm:min-h-[540px] lg:min-h-[620px] xl:min-h-[660px]">
          <div className="w-full max-w-[520px] py-12 space-y-5">
            <p className="text-[13px] font-semibold text-[#F04D7D] tracking-wide">
              {current.eyebrow}
            </p>
            <h1 className="text-[32px] sm:text-[42px] lg:text-[48px] font-extrabold text-[#111111] leading-[1.28] [text-wrap:balance]">
              {current.title}
            </h1>
            <p className="text-[15px] sm:text-[16px] text-[#3F3F3F] leading-[1.8] max-w-[440px]">
              {current.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  onNavigateFilter((current.filterDepartment as DepartmentKey | 'all' | 'sale' | 'designer') || 'all')
                }
                className="px-7 py-3.5 bg-[#111111] text-white text-[14px] font-semibold hover:bg-[#F04D7D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {current.ctaLabel}
              </button>
              <button
                type="button"
                onClick={() => onNavigateFilter('sale')}
                className="px-6 py-3.5 border border-[#111111] text-[#111111] text-[14px] font-semibold hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                شگفت‌آویز امروز
              </button>
            </div>
          </div>
        </div>

        {/* Minimal Slider Controls (Bottom Right/Left) */}
        <div className="absolute bottom-6 inset-x-0 z-20">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between">
            {/* Slide Progress Indicators */}
            <div className="flex items-center gap-3">
              <span className="tabular-fa text-[12px] font-semibold text-[#111111]">
                {toPersianDigits(safeIndex + 1)} / {toPersianDigits(list.length)}
              </span>
              <div className="flex items-center gap-2">
                {list.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`اسلاید ${toPersianDigits(idx + 1)}`}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-[3px] transition-all duration-300 cursor-pointer ${
                      idx === currentIndex
                        ? 'w-10 bg-[#111111]'
                        : 'w-5 bg-[#111111]/25 hover:bg-[#111111]/50'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Prev / Next Arrows */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="اسلاید قبلی"
                className="w-10 h-10 bg-white/90 hover:bg-[#111111] text-[#111111] hover:text-white border border-[#E2E2E2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="اسلاید بعدی"
                className="w-10 h-10 bg-white/90 hover:bg-[#111111] text-[#111111] hover:text-white border border-[#E2E2E2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
