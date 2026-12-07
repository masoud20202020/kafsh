import { useEffect, useState, FormEvent } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  Tag,
  Truck,
  CreditCard,
  Banknote,
  ArrowRight,
  MapPin,
  Loader2,
} from 'lucide-react';
import { Product, formatToman, toPersianDigits } from '../data/catalog';
import { ApiAddress, ApiOrder, api } from '../lib/api';
import { useStore } from '../store/StoreContext';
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
  onOrderPlaced?: (order: ApiOrder) => void;
}

type Step = 'cart' | 'checkout' | 'confirmed';

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderPlaced,
}: CartDrawerProps) {
  const { settings, customer, notify, addresses, refreshAddresses } = useStore();
  const freeThreshold = settings?.freeShippingThreshold ?? 2000000;
  const standardShipping = settings?.standardShippingCost ?? 95000;
  const expressShipping = settings?.expressShippingCost ?? 185000;

  const [step, setStep] = useState<Step>('cart');
  const [placedOrder, setPlacedOrder] = useState<ApiOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // checkout fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('تهران');
  const [city, setCity] = useState('تهران');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');

  // coupon
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (customer) {
      setFullName((prev) => prev || customer.fullName || '');
      setPhone((prev) => prev || customer.phone || '');
    }
  }, [isOpen, customer]);

  useEffect(() => {
    if (step !== 'checkout' || !addresses.length) return;
    if (selectedAddressId) return;
    const preferred = addresses.find((a) => a.isDefault) || addresses[0];
    if (preferred) applyAddress(preferred);
  }, [addresses, step, selectedAddressId]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const qualifiesFreeShipping = subtotal >= freeThreshold || subtotal === 0;
  const shippingCost =
    shippingMethod === 'express' ? expressShipping : qualifiesFreeShipping ? 0 : standardShipping;
  const discount = coupon?.discount || 0;
  const grandTotal = Math.max(0, subtotal - discount) + shippingCost;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  const applyAddress = (entry: ApiAddress) => {
    setSelectedAddressId(entry.id);
    setFullName(entry.receiver || entry.title);
    setPhone(entry.phone || phone);
    setProvince(entry.province || 'تهران');
    setCity(entry.city || 'تهران');
    setAddress(entry.address);
    setPostalCode(entry.postalCode);
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setPlacedOrder(null);
    }
    onClose();
  };

  const validateCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await api.post<{ code: string; discount: number }>('/orders/coupon/validate', {
        code,
        subtotal,
      });
      setCoupon({ code: res.data.code, discount: res.data.discount });
      notify(`کد تخفیف «${res.data.code}» اعمال شد`, 'success');
      setCouponInput('');
    } catch (err) {
      setCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'کد تخفیف معتبر نیست.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<ApiOrder>('/orders', {
        items: items.map((item) => ({
          productId: item.product.id,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
        receiver: fullName,
        phone,
        province,
        city,
        address,
        postalCode,
        note,
        paymentMethod,
        shippingMethod,
        couponCode: coupon?.code,
      });
      setPlacedOrder(res.data);
      setStep('confirmed');
      onClearCart();
      setCoupon(null);
      void refreshAddresses();
      onOrderPlaced?.(res.data);
      notify(res.message || 'سفارش با موفقیت ثبت شد', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ثبت سفارش با خطا مواجه شد.';
      setError(message);
      notify(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    step === 'cart'
      ? `سبد خرید (${toPersianDigits(items.reduce((s, i) => s + i.quantity, 0))})`
      : step === 'checkout'
      ? 'تکمیل اطلاعات ارسال'
      : 'رسید ثبت سفارش';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="سبد خرید دیجی‌استایل"
    >
      <div
        className="w-full max-w-[460px] bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 h-[68px] border-b border-[#EAEAEA] flex items-center justify-between shrink-0">
          <h2 className="text-[16px] font-bold text-[#111111]">{title}</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="بستن سبد خرید"
            className="p-2 -ml-2 text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' && placedOrder ? (
            <div className="py-8 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-[#111111] stroke-[1.5] mx-auto" />
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#F04D7D]">سفارش با موفقیت ثبت شد</p>
                <h3 className="text-[20px] font-extrabold text-[#111111] tabular-fa">
                  کد پیگیری: {toPersianDigits(placedOrder.orderNo.replace('DS-', ''))}
                </h3>
                <p className="text-[13px] text-[#555555] leading-relaxed">
                  سفارش شما در مرحله{' '}
                  <strong className="text-[#111111]">
                    {placedOrder.status === 'pending_payment' ? 'در انتظار پرداخت' : 'آماده‌سازی'}
                  </strong>{' '}
                  است. پیامک زمان دقیق تحویل به شماره{' '}
                  <strong className="text-[#111111] tabular-fa" dir="ltr">
                    {toPersianDigits(placedOrder.phone)}
                  </strong>{' '}
                  ارسال خواهد شد.
                </p>
              </div>
              <div className="p-4 bg-[#FAFAFA] border border-[#EAEAEA] text-right text-[13px] space-y-1.5">
                <p className="flex justify-between gap-2">
                  <span className="text-[#777777]">تحویل‌گیرنده:</span>
                  <strong className="text-[#111111]">{placedOrder.receiver}</strong>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-[#777777]">روش پرداخت:</span>
                  <strong className="text-[#111111]">
                    {placedOrder.paymentMethod === 'cod' ? 'پرداخت در محل هنگام تحویل' : 'پرداخت اینترنتی'}
                  </strong>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-[#777777]">مبلغ نهایی:</span>
                  <strong className="text-[#111111] tabular-fa">
                    {formatToman(placedOrder.grandTotal)} تومان
                  </strong>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-[#777777]">نشانی:</span>
                  <span className="text-[#111111] text-left">{placedOrder.address}</span>
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('cart');
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="w-full py-3.5 bg-[#111111] text-white text-[14px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
                >
                  بازگشت به فروشگاه
                </button>
                <a
                  href="#/account"
                  onClick={() => {
                    setStep('cart');
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="block w-full py-3 border border-[#111111] text-[#111111] text-[13px] font-semibold text-center hover:bg-[#111111] hover:text-white transition-colors"
                >
                  پیگیری در حساب کاربری
                </a>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag className="w-11 h-11 text-[#C0C0C0] stroke-[1.4]" />
              <div className="space-y-1">
                <p className="text-[16px] font-bold text-[#111111]">سبد خرید شما خالی است</p>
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
              {addresses.length > 0 && (
                <div className="space-y-2 pb-4 border-b border-[#EFEFEF]">
                  <p className="text-[12px] font-semibold text-[#333333] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> آدرس‌های ذخیره‌شده من
                  </p>
                  <div className="grid gap-2">
                    {addresses.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => applyAddress(entry)}
                        className={`text-right p-3 border text-[12px] transition-colors cursor-pointer ${
                          selectedAddressId === entry.id
                            ? 'border-[#111111] bg-[#FAFAFA]'
                            : 'border-[#E4E4E4] hover:border-[#111111]'
                        }`}
                      >
                        <span className="font-semibold text-[#111111]">
                          {entry.title} — {entry.receiver}
                        </span>
                        <span className="block text-[#666666] mt-1 leading-relaxed">
                          {entry.province}، {entry.city}، {entry.address}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">شماره موبایل</label>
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
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">کد پستی ۱۰ رقمی</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="1968635111"
                    className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">استان</label>
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#333333] mb-1.5">شهر</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#333333] mb-1.5">نشانی کامل پستی</label>
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="شهر، خیابان، کوچه، پلاک، واحد"
                  className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#333333] mb-1.5">
                  توضیحات سفارش (اختیاری)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="مثال: بعد از ساعت ۱۷ تماس بگیرید"
                  className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="space-y-2 pt-1">
                <span className="block text-[12px] font-medium text-[#333333] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" /> روش ارسال
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('standard')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer ${
                      shippingMethod === 'standard'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    پست پیشتاز
                    <span className="block text-[11px] font-normal mt-0.5">
                      {qualifiesFreeShipping ? 'رایگان' : `${formatToman(standardShipping)} تومان`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShippingMethod('express')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer ${
                      shippingMethod === 'express'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    ارسال سریع تهران
                    <span className="block text-[11px] font-normal mt-0.5">
                      {formatToman(expressShipping)} تومان
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <span className="block text-[12px] font-medium text-[#333333]">روش پرداخت</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={settings ? !settings.codEnabled : false}
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'cod'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    <Banknote className="w-3.5 h-3.5" /> پرداخت در محل
                  </button>
                  <button
                    type="button"
                    disabled={settings ? !settings.onlinePaymentEnabled : false}
                    onClick={() => setPaymentMethod('online')}
                    className={`py-2.5 px-3 border text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'online'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCDC] text-[#333333] hover:border-[#111111]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" /> پرداخت اینترنتی
                  </button>
                </div>
                {paymentMethod === 'online' && (
                  <p className="text-[11px] text-[#666666] leading-relaxed bg-[#FAFAFA] border border-[#EFEFEF] p-2.5">
                    پس از ثبت سفارش، صفحه پرداخت امن درگاه بانکی باز می‌شود. سفارش شما تا تکمیل پرداخت
                    در وضعیت «در انتظار پرداخت» باقی می‌ماند.
                  </p>
                )}
              </div>

              {error && (
                <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3 leading-relaxed">
                  {error}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-5">
              <div className="p-3.5 bg-[#FAFAFA] border border-[#EFEFEF] text-[12px] text-[#444444]">
                {qualifiesFreeShipping ? (
                  <span className="font-semibold text-[#111111]">
                    سفارش شما مشمول ارسال رایگان دیجی‌استایل است.
                  </span>
                ) : (
                  <span className="tabular-fa">
                    با افزودن{' '}
                    <strong className="text-[#111111]">{formatToman(remainingForFree)} تومان</strong> دیگر،
                    ارسال شما رایگان می‌شود.
                  </span>
                )}
              </div>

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
                          <p className="text-[12px] text-[#777777]">{item.product.brand}</p>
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
                          <span className="text-[11px] font-normal text-[#666666]">تومان</span>
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="border-t border-[#EFEFEF] pt-4 space-y-2">
                <p className="text-[12px] font-semibold text-[#333333] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> کد تخفیف
                </p>
                {coupon ? (
                  <div className="flex items-center justify-between bg-[#F2F8F4] border border-[#CFE6D6] px-3 py-2.5 text-[12px]">
                    <span className="font-semibold text-[#1F6B3B]" dir="ltr">
                      {coupon.code} · −{formatToman(coupon.discount)} تومان
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCoupon(null);
                        setCouponError(null);
                      }}
                      className="text-[#777777] hover:text-[#C0264E] cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="مثال: DIGI10"
                      dir="ltr"
                      className="flex-1 min-w-0 px-3 py-2.5 border border-[#DCDCDC] text-[12px] text-left focus:outline-none focus:border-[#111111]"
                    />
                    <button
                      type="button"
                      onClick={validateCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="px-4 py-2.5 bg-[#F5F5F5] hover:bg-[#111111] hover:text-white text-[12px] font-semibold transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                    >
                      {couponLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      اعمال
                    </button>
                  </div>
                )}
                {couponError && <p className="text-[11px] text-[#C0264E] leading-relaxed">{couponError}</p>}
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-6 border-t border-[#EAEAEA] bg-[#FAFAFA] space-y-3 shrink-0">
            <div className="flex items-center justify-between text-[13px] text-[#555555] tabular-fa">
              <span>جمع کالاها</span>
              <span>{formatToman(subtotal)} تومان</span>
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between text-[13px] text-[#1F6B3B] tabular-fa">
                <span>تخفیف کد تخفیف</span>
                <span>−{formatToman(discount)} تومان</span>
              </div>
            )}
            <div className="flex items-center justify-between text-[13px] text-[#555555] tabular-fa">
              <span>هزینه ارسال</span>
              <span>{shippingCost === 0 ? 'رایگان' : `${formatToman(shippingCost)} تومان`}</span>
            </div>
            <div className="flex items-center justify-between text-[15px] font-extrabold text-[#111111] tabular-fa pt-2 border-t border-[#EAEAEA]">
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
                className="w-full py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                ادامه فرآیند خرید
                <ArrowRight className="w-4 h-4 rotate-180" />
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
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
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
