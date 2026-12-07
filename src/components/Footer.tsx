import { useState, FormEvent } from 'react';
import { DepartmentKey } from '../data/catalog';
import { api } from '../lib/api';
import { useStore } from '../store/StoreContext';
import { InfoPageKey } from './InfoPages';

interface FooterProps {
  onSelectDepartment: (dept: DepartmentKey | 'all' | 'sale' | 'designer') => void;
  onSelectInfoPage: (page: InfoPageKey) => void;
}

export function Footer({ onSelectDepartment, onSelectInfoPage }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const { settings, notify } = useStore();

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await api.post('/newsletter', { email });
      setSubscribed(true);
      setEmail('');
      notify('ایمیل شما در خبرنامه ثبت شد', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ثبت ایمیل با خطا مواجه شد', 'error');
    }
  };

  return (
    <footer className="bg-white border-t border-[#E6E6E6] pt-14 pb-10">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Iconic Digistyle Centered Divider Wordmark */}
        <div className="flex items-center gap-6 mb-12">
          <div className="h-px flex-1 bg-[#E5E5E5]" />
          <span
            className="font-latin text-[20px] font-bold tracking-[0.28em] text-[#111111] shrink-0"
            dir="ltr"
          >
            DIGISTYLE
          </span>
          <div className="h-px flex-1 bg-[#E5E5E5]" />
        </div>

        {/* 4-Column Authentic Digistyle Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#EFEFEF]">
          {/* Col 1: Shopping */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-[14px] font-bold text-[#111111]">خرید</h3>
            <ul className="space-y-2.5 text-[13px] text-[#555555]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectDepartment('women')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  زنانه
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectDepartment('men')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  مردانه
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectDepartment('kids')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  بچه‌گانه
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectDepartment('beauty')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  زیبایی و سلامت
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectDepartment('designer')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  خانه طراحان ایرانی
                </button>
              </li>
            </ul>
          </div>

          {/* Col 2: Customer Service */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[14px] font-bold text-[#111111]">خدمات مشتریان</h3>
            <ul className="space-y-2.5 text-[13px] text-[#555555]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('faq')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  پاسخ به پرسش‌های متداول
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('returns')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  رویه‌های بازگرداندن کالا (۱۴ روز)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('terms')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  شرایط استفاده و حریم خصوصی
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('size-guide')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  راهنمای انتخاب سایز و اندازه‌گیری
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: About Digistyle */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[14px] font-bold text-[#111111]">اطلاعات دیجی‌استایل</h3>
            <ul className="space-y-2.5 text-[13px] text-[#555555]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('about')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  درباره دیجی‌استایل
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('contact')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  تماس با دیجی‌استایل
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('contact')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  همکاری با طراحان و برندها
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectInfoPage('contact')}
                  className="hover:text-[#F04D7D] transition-colors cursor-pointer"
                >
                  تلفن پشتیبانی: {settings?.supportPhone || '۶۱۹۳۰۳۰۰ - ۰۲۱'}
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-[14px] font-bold text-[#111111]">
              ثبت‌نام در خبرنامه دیجی‌استایل
            </h3>
            <p className="text-[13px] text-[#666666] leading-relaxed">
              از جدیدترین کالکشن‌های فصل و پیشنهادهای شگفت‌آویز پیش از دیگران باخبر شوید.
            </p>
            {subscribed ? (
              <p className="py-3 px-4 bg-[#FDF7F9] border border-[#F3DCE4] text-[13px] font-medium text-[#111111]">
                ایمیل شما با موفقیت در خبرنامه دیجی‌استایل ثبت شد.
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="نشانی ایمیل خود را وارد کنید"
                  className="flex-1 min-w-0 px-3.5 py-2.5 border border-[#D8D8D8] border-l-0 text-[13px] focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ثبت
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Description & Copyright */}
        <div className="pt-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-[780px] space-y-2">
            <h4 className="text-[13px] font-bold text-[#333333]">
              فروشگاه اینترنتی مد و لباس دیجی‌استایل
            </h4>
            <p className="text-[12px] text-[#777777] leading-[1.9]">
              {settings?.aboutText ||
                'دیجی‌استایل مرجع تخصصی خرید آنلاین پوشاک زنانه، مردانه، بچه‌گانه، کیف و کفش چرم و محصولات اصیل زیبایی و سلامت از معتبرترین برندهای ایرانی و بین‌المللی است؛ همراه با ضمانت اصالت کالا و ۱۴ روز ضمانت بازگشت.'}
            </p>
          </div>

          <div className="shrink-0 text-right space-y-1.5">
            <p className="text-[12px] text-[#888888]">
              © ۱۴۰۵ فروشگاه آنلاین دیجی‌استایل — تمامی حقوق محفوظ است.
            </p>
            <a
              href="#/admin"
              className="inline-block text-[11px] text-[#555555] hover:text-[#111111] underline underline-offset-4"
            >
              ورود به پنل مدیریت
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
