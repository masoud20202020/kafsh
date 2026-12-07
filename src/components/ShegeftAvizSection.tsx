import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Product, toPersianDigits } from '../data/catalog';
import { ProductCard } from './ProductCard';

interface ShegeftAvizSectionProps {
  products: Product[];
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onViewAllSale: () => void;
}

export function ShegeftAvizSection({
  products,
  wishlist,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
  onViewAllSale,
}: ShegeftAvizSectionProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Start timer at 05:42:18 remaining for authentic Digistyle Shegeft-Aviz urgency
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const scrollCarousel = (direction: 'next' | 'prev') => {
    if (!scrollRef.current) return;
    const distance = 320;
    // In RTL, scrolling left (negative X) advances toward the next items
    scrollRef.current.scrollBy({
      left: direction === 'next' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-labelledby="shegeft-heading"
      className="py-12 lg:py-16 bg-[#FDF7F9] border-y border-[#F3E2E8]"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#EED9E0] mb-8">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h2
              id="shegeft-heading"
              className="text-[24px] sm:text-[28px] font-extrabold text-[#111111] tracking-tight"
            >
              شگفت‌آویز
            </h2>
            <div className="flex items-center gap-2 text-[13px] text-[#555555]">
              <span>زمان باقی‌مانده تا پایان پیشنهاد:</span>
              <span
                className="tabular-fa font-bold text-[#F04D7D] tracking-wider"
                dir="ltr"
              >
                {toPersianDigits(hours)} : {toPersianDigits(minutes)} :{' '}
                {toPersianDigits(seconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-auto">
            <button
              type="button"
              onClick={onViewAllSale}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#111111] hover:text-[#F04D7D] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>مشاهده همه تخفیف‌ها</span>
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollCarousel('prev')}
                aria-label="محصول قبلی"
                className="w-9 h-9 bg-white border border-[#E5D5DB] hover:border-[#111111] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('next')}
                aria-label="محصول بعدی"
                className="w-9 h-9 bg-white border border-[#E5D5DB] hover:border-[#111111] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Carousel */}
        <div
          ref={scrollRef}
          className="flex gap-6 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[248px] sm:w-[272px] lg:w-[285px] shrink-0 snap-start bg-white p-3.5 border border-[#F0E2E7]"
            >
              <ProductCard
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
