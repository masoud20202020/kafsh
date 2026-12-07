import { useEffect, useState, FormEvent } from 'react';
import { X, Loader2, ShieldCheck, KeyRound } from 'lucide-react';
import { toPersianDigits } from '../data/catalog';
import { useStore } from '../store/StoreContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToAccount?: () => void;
}

const toEnglishDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));

export function LoginModal({ isOpen, onClose, onGoToAccount }: LoginModalProps) {
  const { customer, requestOtp, verifyOtp, logout, notify } = useStore();
  const [phone, setPhone] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!secondsLeft) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (!isOpen) {
      setStep('phone');
      setOtp('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const sendCode = async () => {
    setError(null);
    setLoading(true);
    try {
      const normalized = toEnglishDigits(phone).replace(/[\s()-]/g, '');
      if (!/^09\d{9}$/.test(normalized)) {
        throw new Error('شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.');
      }
      const res = await requestOtp(normalized);
      setDevCode(res.devCode || null);
      setStep('otp');
      setSecondsLeft(120);
      notify('کد تأیید ارسال شد');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال کد با خطا مواجه شد.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendCode();
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await verifyOtp({
        phone: toEnglishDigits(phone).replace(/[\s()-]/g, ''),
        code: toEnglishDigits(otp),
        name: nameInput.trim() || undefined,
      });
      setStep('phone');
      setOtp('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'کد تأیید نادرست است.');
    } finally {
      setLoading(false);
    }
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
            {customer
              ? 'حساب کاربری شما'
              : step === 'phone'
              ? 'ورود یا ثبت‌نام'
              : 'تأیید شماره موبایل'}
          </h2>
        </div>

        {customer ? (
          <div className="space-y-5 text-center">
            <p className="text-[14px] text-[#444444]">
              خوش آمدید، <strong className="text-[#111111]">{customer.fullName || 'کاربر دیجی‌استایل'}</strong>
            </p>
            <p className="text-[13px] text-[#666666] leading-relaxed tabular-fa" dir="ltr">
              {toPersianDigits(customer.phone)}
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onGoToAccount?.();
                  onClose();
                }}
                className="w-full py-3 bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
              >
                مشاهده سفارش‌ها و حساب کاربری
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onClose();
                }}
                className="w-full py-3 border border-[#111111] text-[#111111] text-[13px] font-semibold hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                خروج از حساب کاربری
              </button>
            </div>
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
              <label className="block text-[12px] font-medium text-[#444444] mb-1.5">شماره موبایل</label>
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

            {error && (
              <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-2.5 leading-relaxed">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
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

            {devCode && (
              <div className="flex items-start gap-2 bg-[#F7F9FC] border border-[#DCE4EF] p-2.5 text-[11px] text-[#3F5876] leading-relaxed">
                <KeyRound className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  حالت توسعه: کد تأیید{' '}
                  <strong dir="ltr" className="tabular-fa">
                    {devCode}
                  </strong>{' '}
                  است (در محیط واقعی پیامک می‌شود).
                </span>
              </div>
            )}

            <input
              type="text"
              required
              dir="ltr"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="۱۲۳۴"
              className="w-full px-4 py-3 border border-[#DCDCDC] text-[18px] tracking-[0.5em] text-center focus:outline-none focus:border-[#111111]"
            />

            {error && (
              <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-2.5 leading-relaxed">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between text-[11px] text-[#777777]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> کد ۴ رقمی پیامک‌شده
              </span>
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft > 0) return;
                  void sendCode();
                }}
                disabled={secondsLeft > 0 || loading}
                className="text-[#111111] font-semibold disabled:text-[#AAAAAA] cursor-pointer disabled:cursor-not-allowed"
              >
                {secondsLeft > 0
                  ? `ارسال مجدد تا ${toPersianDigits(secondsLeft)} ثانیه`
                  : 'ارسال مجدد کد'}
              </button>
            </div>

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
                disabled={loading}
                className="flex-1 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                ورود به دیجی‌استایل
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
