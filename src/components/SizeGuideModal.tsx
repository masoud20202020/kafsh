import { useEffect } from 'react';
import { X, Ruler } from 'lucide-react';
import { toPersianDigits } from '../data/catalog';

interface SizeGuideModalProps {
  isOpen: boolean;
  type: 'shoes' | 'apparel' | 'onesize';
  brandName: string;
  onClose: () => void;
}

const SHOE_ROWS = [
  { eu: '38', uk: '5', us: '6.5', cm: '23.8' },
  { eu: '39', uk: '6', us: '7', cm: '24.5' },
  { eu: '40', uk: '6.5', us: '7.5', cm: '25.0' },
  { eu: '41', uk: '7.5', us: '8.5', cm: '25.9' },
  { eu: '42', uk: '8', us: '9', cm: '26.5' },
  { eu: '43', uk: '9', us: '9.5', cm: '27.3' },
  { eu: '44', uk: '9.5', us: '10', cm: '28.0' },
];

const APPAREL_ROWS = [
  { size: '36 / S', chest: '84 - 88', waist: '66 - 70', hip: '92 - 96' },
  { size: '38 / M', chest: '89 - 93', waist: '71 - 75', hip: '97 - 101' },
  { size: '40 / L', chest: '94 - 98', waist: '76 - 80', hip: '102 - 106' },
  { size: '42 / XL', chest: '99 - 104', waist: '81 - 86', hip: '107 - 112' },
  { size: '44 / XXL', chest: '105 - 110', waist: '87 - 92', hip: '113 - 118' },
];

export function SizeGuideModal({
  isOpen,
  type,
  brandName,
  onClose,
}: SizeGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
    >
      <div
        className="w-full max-w-[600px] bg-white shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-4 h-4 text-[#111111]" />
            <h2 id="size-guide-title" className="text-[16px] font-bold text-[#111111]">
              جدول راهنمای سایز · {brandName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنمای سایز"
            className="p-1.5 text-[#555555] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {type === 'shoes' ? (
            <>
              <p className="text-[13px] text-[#555555] leading-relaxed">
                پاشنه پای خود را روی کاغذ قرار دهید، فاصله بلندترین انگشت تا انتهای پاشنه را با خط‌کش اندازه بگیرید و بر اساس ستون «طول پا (سانتی‌متر)» سایز دقیق خود را انتخاب کنید.
              </p>
              <div className="overflow-x-auto border border-[#EAEAEA]">
                <table className="w-full text-[13px] text-center tabular-fa">
                  <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#555555]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">سایز اروپایی (EU)</th>
                      <th className="py-3 px-4 font-semibold">سایز UK</th>
                      <th className="py-3 px-4 font-semibold">سایز US</th>
                      <th className="py-3 px-4 font-semibold">طول پا (سانتی‌متر)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {SHOE_ROWS.map((row) => (
                      <tr key={row.eu} className="hover:bg-[#FAFAFA]">
                        <td className="py-2.5 px-4 font-bold text-[#111111]">
                          {toPersianDigits(row.eu)}
                        </td>
                        <td className="py-2.5 px-4 text-[#444444]">
                          {toPersianDigits(row.uk)}
                        </td>
                        <td className="py-2.5 px-4 text-[#444444]">
                          {toPersianDigits(row.us)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-[#111111]">
                          {toPersianDigits(row.cm)} سانتی‌متر
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <p className="text-[13px] text-[#555555] leading-relaxed">
                اندازه‌های جدول زیر بر حسب سانتی‌متر و استاندارد سایزبندی پوشاک است. اگر بین دو سایز قرار دارید، برای تن‌خور آزادتر سایز بزرگ‌تر را انتخاب کنید.
              </p>
              <div className="overflow-x-auto border border-[#EAEAEA]">
                <table className="w-full text-[13px] text-center tabular-fa">
                  <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#555555]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">سایز</th>
                      <th className="py-3 px-4 font-semibold">دور سینه (cm)</th>
                      <th className="py-3 px-4 font-semibold">دور کمر (cm)</th>
                      <th className="py-3 px-4 font-semibold">دور باسن (cm)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {APPAREL_ROWS.map((row) => (
                      <tr key={row.size} className="hover:bg-[#FAFAFA]">
                        <td className="py-2.5 px-4 font-bold text-[#111111]" dir="ltr">
                          {row.size}
                        </td>
                        <td className="py-2.5 px-4 text-[#444444]">
                          {toPersianDigits(row.chest)}
                        </td>
                        <td className="py-2.5 px-4 text-[#444444]">
                          {toPersianDigits(row.waist)}
                        </td>
                        <td className="py-2.5 px-4 text-[#444444]">
                          {toPersianDigits(row.hip)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
