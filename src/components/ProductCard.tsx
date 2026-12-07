import { Heart, Plus } from 'lucide-react';
import { Product, formatToman, toPersianDigits } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
}: ProductCardProps) {
  return (
    <article className="group flex flex-col bg-white transition-transform duration-200 hover:-translate-y-0.5">
      {/* 3:4 Studio Product Image Canvas */}
      <div className="relative aspect-[3/4] w-full bg-[#F5F5F5] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="block w-full h-full text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          aria-label={`مشاهده جزئیات ${product.title}`}
        >
          <SafeImage
            src={product.image}
            alt={product.title}
            fallbackTitle={product.title}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
              product.imagePosition || 'object-center'
            }`}
          />
        </button>

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
          className="absolute top-3 left-3 w-9 h-9 bg-white/90 hover:bg-white flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-[#F04D7D] text-[#F04D7D]' : 'stroke-[1.75]'
            }`}
          />
        </button>

        {/* Subtle Unboxed Discount Rate Text (No pill spam) */}
        {product.discountPercent && (
          <span className="absolute top-3 right-3 bg-[#111111] text-white px-2 py-0.5 text-[11px] font-semibold tabular-fa">
            {toPersianDigits(product.discountPercent)}٪
          </span>
        )}

        {/* Quick Add Overlay Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd(product);
          }}
          className="absolute bottom-3 inset-x-3 py-2.5 bg-white/95 hover:bg-[#111111] text-[#111111] hover:text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 focus:translate-y-0 transition-all duration-200 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>افزودن سریع به سبد</span>
        </button>
      </div>

      {/* Uniform Product Metadata Block */}
      <div className="pt-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#707070]">
            <span className="font-medium truncate">{product.brand}</span>
            <span className="font-latin text-[11px] tracking-wider uppercase text-[#8A8A8A] shrink-0">
              {product.brandEn}
            </span>
          </div>

          <h3 className="text-[14px] font-medium text-[#111111] leading-snug line-clamp-1">
            <button
              type="button"
              onClick={() => onOpenProduct(product)}
              className="hover:text-[#F04D7D] transition-colors text-right cursor-pointer"
            >
              {product.title}
            </button>
          </h3>
        </div>

        {/* Color Swatches & Price Baseline Alignment */}
        <div className="pt-1 flex items-end justify-between gap-2 border-t border-[#F2F2F2]">
          <div className="flex items-center gap-1.5 pb-0.5">
            {product.colors.slice(0, 3).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="w-3 h-3 rounded-full border border-black/15"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>

          <div className="text-left tabular-fa">
            {product.originalPrice && (
              <p className="text-[12px] text-[#9A9A9A] line-through leading-none mb-1">
                {formatToman(product.originalPrice)}
              </p>
            )}
            <p className="text-[14px] font-bold text-[#111111] leading-none">
              {formatToman(product.price)}{' '}
              <span className="text-[11px] font-normal text-[#555555]">تومان</span>
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
