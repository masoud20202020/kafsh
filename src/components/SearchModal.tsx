import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Product, formatToman } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface SearchModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onApplySearch: (query: string) => void;
}

const POPULAR_TERMS = ['پالتو', 'ترنچ‌کت', 'کیف چرم', 'کتانی', 'عطر', 'چرم مشهد', 'سارک'];

export function SearchModal({
  isOpen,
  products,
  onClose,
  onSelectProduct,
  onApplySearch,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products.filter(
        (p) =>
          p.title.toLowerCase().includes(trimmed) ||
          p.brand.toLowerCase().includes(trimmed) ||
          p.brandEn.toLowerCase().includes(trimmed) ||
          p.category.toLowerCase().includes(trimmed)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="جستجو در دیجی‌استایل"
    >
      <div
        className="w-full max-w-[680px] bg-white shadow-2xl border border-[#EAEAEA] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#EAEAEA]">
          <Search className="w-5 h-5 text-[#666666] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && trimmed) {
                onApplySearch(query.trim());
                onClose();
              }
            }}
            placeholder="جستجو در میان برندها و محصولات دیجی‌استایل..."
            className="flex-1 text-[15px] text-[#111111] placeholder:text-[#999999] focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جستجو"
            className="p-1.5 text-[#666666] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Suggestions or Instant Results */}
        <div className="p-5 max-h-[60vh] overflow-y-auto">
          {!trimmed ? (
            <div className="space-y-3">
              <p className="text-[12px] font-semibold text-[#777777]">
                جستجوهای پرطرفدار
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3.5 py-1.5 bg-[#F5F5F5] hover:bg-[#111111] text-[#333333] hover:text-white text-[13px] transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : matches.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-[#666666]">
              نتیجه‌ای برای «{query}» یافت نشد.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] text-[#777777]">
                <span>نتایج فوری</span>
                <button
                  type="button"
                  onClick={() => {
                    onApplySearch(query.trim());
                    onClose();
                  }}
                  className="text-[#F04D7D] font-semibold hover:underline cursor-pointer"
                >
                  مشاهده همه در صفحه محصولات
                </button>
              </div>
              <ul className="divide-y divide-[#F0F0F0]">
                {matches.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProduct(product);
                        onClose();
                      }}
                      className="w-full py-3 flex items-center gap-4 hover:bg-[#FAFAFA] transition-colors text-right cursor-pointer"
                    >
                      <div className="w-12 aspect-[3/4] bg-[#F5F5F5] shrink-0 overflow-hidden">
                        <SafeImage
                          src={product.image}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] text-[#777777]">{product.brand}</p>
                        <p className="text-[14px] font-medium text-[#111111] truncate">
                          {product.title}
                        </p>
                      </div>
                      <span className="text-[13px] font-bold text-[#111111] tabular-fa shrink-0">
                        {formatToman(product.price)} تومان
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
