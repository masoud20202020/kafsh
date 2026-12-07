import { useState, FormEvent } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { Product, formatToman, toPersianDigits } from '../data/catalog';
import { SafeImage } from './SafeImage';

export interface CartItem {
  key: string;
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const FREE_SHIPPING_THRESHOLD = 2000000;
const STANDARD_SHIPPING = 95000;

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [orderId, setOrderId] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0;
  const shippingCost = qualifiesFreeShipping ? 0 : STANDARD_SHIPPING;
  const grandTotal = subtotal + shippingCost;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
    }
    onClose();
  };

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    const generatedId = `DS-${Math.floor(140500 + Math.random() * 899)}`;
    setOrderId(generatedId);
    onClearCart();
    setStep('confirmed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="سبد خرید دیجی‌استایل"
    >
      <div
        className="w-full max-w-[440px] bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 h-[68px] border-b border-[#EAEAEA] flex items-center justify-between shrink-0">
          <h2 className="text-[16px] font-bold text-[#111111]">
            {step === 'cart' && `سبد خرید (${toPersianDigits(items.reduce((s, i) => s + i.quantity, 0))})`}
            {step === 'checkout' && 'تکمیل اطلاعات ارسال'}
            {step === 'confirmed' && 'رسید ثبت سفارش'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن سبد خرید"
            className="p-2 -ml-2 text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' ? (
            <div className="py-10 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-[#111111] stroke-[1.5] mx-auto" />
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#F04D7D]">
                  سفارش با موفقیت ثبت شد
                </p>
                <h3 className="text-[20px] font-extrabold text-[#111111] tabular-fa">
                  کد پیگیری: {toPersianDigits(orderId)}
                </h3>
                <p className="text-[13px] text-[#555555] leading-relaxed">
                  سفارش شما در مرحله آماده‌سازی است. پیامک زمان دقیق تحویل به شماره{' '}
                  <strong className="text-[#111111] tabular-fa" dir="ltr">
                    {toPersianDigits(phone || '۰۹۱۲۳۴۵۶۷۸۹')}
                  </strong>{' '}
                  ارسال خواهد شد.
                </p>
              </div>
              <div className="p-4 bg-[#FAFAFA] border border-[#EAEAEA] text-right text-[13px] space-y-1.5">
                <p>
                  <span className="text-[#777777]">تحویل‌گیرنده:</span>{' '}
                  <strong className="text-[#111111]">{fullName}</strong>
                </p>
                <p>
                  <span className="text-[#777777]">روش پرداخت:</span>{' '}
                  <strong className="text-[#111111]">
                    {paymentMethod === 'cod' ? 'پرداخت در محل هنگام تحویل' : 'پرداخت اینترنتی'}
                  </strong>
                </p>
                <p>
                  <span className="text-[#777777]">نشانی:</span>{' '}
                  <span className="text-[#111111]">{address}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep('cart');
                  onClose();
                }}
                className="w-full py-3.5 bg-[#111111] text-white text-[14px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
              >
                بازگشت به فروشگاه
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag className="w-11 h-11 text-[#C0C0C0] stroke-[1.4]" />
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-[#111111]">
                  سبد خرید شما خالی است
                </p>
                <p className="text-[13px] text-[#666666]">
                  محصولات منتخب پاییز و پیشنهادهای شگفت‌آویز را بررسی کنید.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
              >
                مشاهده محصولات
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <p className="text-[13px] text-[#555555] pb-2 border-b border-[#EFEFEF]">
                لطفاً مشخصات گیرنده را جهت ارسال سریع سفارش وارد کنید.
              </p>

              <div>
                <label className="block text-[12px] font-medium text-[#333333] mb-1.5">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: سارا رضایی"
                  className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">
                    شماره موبایل
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09123456789"
                    className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">
                    کد پستی ۱۰ رقمی
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="1968635111"
                    className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#333333] mb-1.5">
                  نشانی کامل پستی
                </label>
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="شهر، خیابان، کوچه، پلاک، واحد"
                  className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="space-y-2 pt-2">
                <span className="block text-[12px] font-medium text-[#333333]">
                  روش پرداخت
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    پرداخت در محل
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer ${
                      paymentMethod === 'online'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    پرداخت اینترنتی
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Free Shipping Progress */}
              <div className="p-3.5 bg-[#FAFAFA] border border-[#EFEFEF] text-[12px] text-[#444444]">
                {qualifiesFreeShipping ? (
                  <span className="font-semibold text-[#111111]">
                    سفارش شما مشمول ارسال رایگان دیجی‌استایل است.
                  </span>
                ) : (
                  <span className="tabular-fa">
                    با افزودن{' '}
                    <strong className="text-[#111111]">
                      {formatToman(remainingForFree)} تومان
                    </strong>{' '}
                    دیگر، ارسال شما رایگان می‌شود.
                  </span>
                )}
              </div>

              {/* Itemized List */}
              <ul className="divide-y divide-[#EFEFEF]">
                {items.map((item) => (
                  <li key={item.key} className="py-4 first:pt-0 flex gap-4">
                    <div className="w-20 aspect-[3/4] bg-[#F5F5F5] shrink-0 overflow-hidden">
                      <SafeImage
                        src={item.product.image}
                        alt={item.product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12px] text-[#777777]">
                            {item.product.brand}
                          </p>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label="حذف کالا"
                            className="text-[#999999] hover:text-[#F04D7D] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h3 className="text-[13px] font-semibold text-[#111111] line-clamp-1 mt-0.5">
                          {item.product.title}
                        </h3>
                        <p className="text-[12px] text-[#666666] mt-1">
                          سایز {item.size} · {item.color}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3">
                        <div className="inline-flex items-center border border-[#E0E0E0]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="افزایش تعداد"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-[13px] font-semibold tabular-fa">
                            {toPersianDigits(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="کاهش تعداد"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-[14px] font-bold text-[#111111] tabular-fa">
                          {formatToman(item.product.price * item.quantity)}{' '}
                          <span className="text-[11px] font-normal text-[#666666]">
                            تومان
                          </span>
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sticky Footer Summary */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-6 border-t border-[#EAEAEA] bg-[#FAFAFA] space-y-3 shrink-0">
            <div className="flex items-center justify-between text-[13px] text-[#555555] tabular-fa">
              <span>هزینه ارسال</span>
              <span>
                {shippingCost === 0
                  ? 'رایگان'
                  : `${formatToman(shippingCost)} تومان`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px] font-extrabold text-[#111111] tabular-fa">
              <span>مبلغ قابل پرداخت</span>
              <span>
                {formatToman(grandTotal)}{' '}
                <span className="text-[12px] font-normal text-[#555555]">تومان</span>
              </span>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                ادامه فرآیند خرید
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 border border-[#DCDCDC] bg-white text-[13px] font-semibold text-[#111111] hover:border-[#111111] cursor-pointer"
                >
                  بازگشت
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="flex-1 py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                >
                  ثبت نهایی سفارش
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
