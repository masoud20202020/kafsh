import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import { toPersianDigits } from '../data/catalog';

interface LoginModalProps {
  isOpen: boolean;
  isLoggedIn: boolean;
  userName?: string;
  onClose: () => void;
  onLoginSuccess: (name: string) => void;
  onLogout: () => void;
}

export function LoginModal({
  isOpen,
  isLoggedIn,
  userName,
  onClose,
  onLoginSuccess,
  onLogout,
}: LoginModalProps) {
  const [phone, setPhone] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');

  if (!isOpen) return null;

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setStep('otp');
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLoginSuccess(nameInput.trim() || 'کاربر دیجی‌استایل');
    setStep('phone');
    setOtp('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="حساب کاربری دیجی‌استایل"
    >
      <div
        className="w-full max-w-[420px] bg-white p-7 sm:p-8 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          className="absolute top-4 left-4 p-1.5 text-[#666666] hover:text-[#111111] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <p
            className="font-latin text-[18px] font-bold tracking-[0.26em] text-[#111111] mb-3"
            dir="ltr"
          >
            DIGISTYLE
          </p>
          <h2 className="text-[18px] font-bold text-[#111111]">
            {isLoggedIn
              ? 'حساب کاربری شما'
              : step === 'phone'
              ? 'ورود یا ثبت‌نام'
              : 'تأیید شماره موبایل'}
          </h2>
        </div>

        {isLoggedIn ? (
          <div className="space-y-5 text-center">
            <p className="text-[14px] text-[#444444]">
              خوش آمدید، <strong className="text-[#111111]">{userName}</strong>
            </p>
            <p className="text-[13px] text-[#666666] leading-relaxed">
              علاقه‌مندی‌ها و سبد خرید شما در این مرورگر ذخیره شده‌اند.
            </p>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full py-3 border border-[#111111] text-[#111111] text-[13px] font-semibold hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
            >
              خروج از حساب کاربری
            </button>
          </div>
        ) : step === 'phone' ? (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                نام شما (اختیاری)
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="مثال: نیما"
                className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[14px] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                شماره موبایل
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789"
                className="w-full px-3.5 py-2.5 border border-[#DCDCDC] text-[14px] text-left focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              ادامه
            </button>
            <p className="text-[11px] text-[#777777] text-center leading-relaxed">
              ورود شما به معنای پذیرش شرایط و قوانین دیجی‌استایل است.
            </p>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <p className="text-[13px] text-[#555555] text-center leading-relaxed">
              کد تأیید ۴ رقمی به شماره{' '}
              <strong className="text-[#111111] tabular-fa" dir="ltr">
                {toPersianDigits(phone)}
              </strong>{' '}
              ارسال شد.
            </p>
            <input
              type="text"
              required
              dir="ltr"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="1234"
              className="w-full px-4 py-3 border border-[#DCDCDC] text-[18px] tracking-[0.5em] text-center focus:outline-none focus:border-[#111111]"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="px-4 py-3 border border-[#DCDCDC] text-[13px] font-medium text-[#111111] cursor-pointer"
              >
                تغییر شماره
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                ورود به دیجی‌استایل
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
