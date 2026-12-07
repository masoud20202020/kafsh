import { api } from '../lib/api';
import { useStore } from '../store/StoreContext';
import { useState, FormEvent, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronDown,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Clock,
  Search,
  CheckCircle2,
  PackageSearch,
  Ruler,
  ShieldCheck,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { IMAGES, toPersianDigits } from '../data/catalog';
import { SafeImage } from './SafeImage';

export type InfoPageKey =
  | 'contact'
  | 'faq'
  | 'returns'
  | 'size-guide'
  | 'about'
  | 'terms';

interface InfoPagesProps {
  page: InfoPageKey;
  onNavigatePage: (page: InfoPageKey) => void;
  onBackHome: () => void;
  onExploreProducts: () => void;
  onExploreDesigners: () => void;
  onNotify: (msg: string) => void;
}

const SIDEBAR_LINKS: { key: InfoPageKey; label: string }[] = [
  { key: 'faq', label: 'پرسش‌های متداول' },
  { key: 'contact', label: 'تماس با دیجی‌استایل' },
  { key: 'returns', label: 'رویه‌های بازگرداندن کالا' },
  { key: 'size-guide', label: 'راهنمای انتخاب سایز' },
  { key: 'about', label: 'درباره دیجی‌استایل' },
  { key: 'terms', label: 'شرایط استفاده و حریم خصوصی' },
];

const PAGE_TITLES: Record<InfoPageKey, string> = {
  contact: 'تماس با دیجی‌استایل',
  faq: 'پاسخ به پرسش‌های متداول',
  returns: 'رویه‌های بازگرداندن کالا (۱۴ روز)',
  'size-guide': 'راهنمای انتخاب سایز و اندازه‌گیری',
  about: 'درباره دیجی‌استایل',
  terms: 'شرایط استفاده و حریم خصوصی',
};

interface FaqItem {
  id: string;
  category: 'order' | 'shipping' | 'returns' | 'sizing' | 'payment';
  categoryLabel: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'order',
    categoryLabel: 'ثبت و پیگیری سفارش',
    question: 'چگونه می‌توانم وضعیت سفارش خود را پیگیری کنم؟',
    answer:
      'پس از ثبت نهایی سفارش، کد پیگیری (مانند DS-140582) به شماره موبایل شما پیامک می‌شود. همچنین در صفحه «رویه‌های بازگرداندن کالا و پیگیری» می‌توانید با وارد کردن کد سفارش، وضعیت لحظه‌ای آماده‌سازی و ارسال بسته خود را مشاهده کنید.',
  },
  {
    id: 'faq-2',
    category: 'shipping',
    categoryLabel: 'ارسال و تحویل',
    question: 'هزینه ارسال چقدر است و چه سفارش‌هایی ارسال رایگان دارند؟',
    answer:
      'تمامی سفارش‌های بالای ۲,۰۰۰,۰۰۰ تومان در سراسر کشور مشمول ارسال رایگان دیجی‌استایل هستند. برای سفارش‌های کمتر از این مبلغ، هزینه ارسال استاندارد ۹۵,۰۰۰ تومان در سبد خرید محاسبه می‌شود.',
  },
  {
    id: 'faq-3',
    category: 'shipping',
    categoryLabel: 'ارسال و تحویل',
    question: 'مدت زمان تحویل سفارش در تهران و سایر شهرها چقدر است؟',
    answer:
      'سفارش‌های شهر تهران از طریق ارسال اکسپرس در بازه زمانی انتخابی شما (۱ تا ۲ روز کاری) تحویل داده می‌شوند. سفارش‌های سایر شهرهای ایران از طریق پست پیشتاز بین ۲ تا ۵ روز کاری به دست شما می‌رسند.',
  },
  {
    id: 'faq-4',
    category: 'returns',
    categoryLabel: 'بازگشت کالا',
    question: 'شرایط استفاده از ۱۴ روز ضمانت بازگشت کالا چیست؟',
    answer:
      'تمامی پوشاک، کیف و کفش‌های خریداری‌شده از دیجی‌استایل تا ۱۴ روز پس از تحویل امکان بازگشت دارند؛ به شرط آنکه کالا استفاده نشده باشد، تگ و برچسب برند جدا نشده باشد و در بسته‌بندی اولیه خود بازگردانده شود.',
  },
  {
    id: 'faq-5',
    category: 'returns',
    categoryLabel: 'بازگشت کالا',
    question: 'آیا لوازم آرایشی، عطر و لباس زیر نیز قابل بازگشت هستند؟',
    answer:
      'به دلایل بهداشتی، محصولات آرایشی، عطر و ادکلن و لباس زیر تنها در صورتی قابل بازگشت هستند که پلمپ و سلفون اولیه آن‌ها کاملاً دست‌نخورده و باز نشده باشد.',
  },
  {
    id: 'faq-6',
    category: 'sizing',
    categoryLabel: 'سایزبندی و اصالت',
    question: 'چطور مطمئن شوم سایز انتخابی دقیقاً اندازه من است؟',
    answer:
      'در صفحه هر محصول کنار گزینه‌های سایز، دکمه «جدول راهنمای سایز» قرار دارد که اندازه‌های دقیق به سانتی‌متر را نشان می‌دهد. همچنین شاخص «قالب بر اساس نظر خریداران» به شما کمک می‌کند بهترین سایز را انتخاب کنید.',
  },
  {
    id: 'faq-7',
    category: 'sizing',
    categoryLabel: 'سایزبندی و اصالت',
    question: 'اصالت برندهای ایرانی و بین‌المللی در دیجی‌استایل چگونه تضمین می‌شود؟',
    answer:
      'تمامی کالاها مستقیماً از نمایندگی‌های رسمی برندها، تولیدکنندگان معتبر ایرانی و تأمین‌کنندگان تأییدشده تهیه می‌شوند و پیش از ارسال توسط تیم کنترل کیفیت دیجی‌استایل بررسی می‌گردند.',
  },
  {
    id: 'faq-8',
    category: 'payment',
    categoryLabel: 'پرداخت',
    question: 'آیا امکان پرداخت در محل هنگام تحویل سفارش وجود دارد؟',
    answer:
      'بله، در مرحله تکمیل سفارش در سبد خرید می‌توانید بین «پرداخت اینترنتی» و «پرداخت در محل هنگام تحویل» گزینه دلخواه خود را انتخاب کنید.',
  },
];

const SHOE_CHART = [
  { eu: '38', uk: '5', us: '6.5', cm: '23.8' },
  { eu: '39', uk: '6', us: '7', cm: '24.5' },
  { eu: '40', uk: '6.5', us: '7.5', cm: '25.0' },
  { eu: '41', uk: '7.5', us: '8.5', cm: '25.9' },
  { eu: '42', uk: '8', us: '9', cm: '26.5' },
  { eu: '43', uk: '9', us: '9.5', cm: '27.3' },
  { eu: '44', uk: '9.5', us: '10', cm: '28.0' },
];

const WOMEN_APPAREL_CHART = [
  { size: '36 / S', chest: '84 - 88', waist: '66 - 70', hip: '92 - 96' },
  { size: '38 / M', chest: '89 - 93', waist: '71 - 75', hip: '97 - 101' },
  { size: '40 / L', chest: '94 - 98', waist: '76 - 80', hip: '102 - 106' },
  { size: '42 / XL', chest: '99 - 104', waist: '81 - 86', hip: '107 - 112' },
];

const MEN_APPAREL_CHART = [
  { size: 'S', chest: '90 - 95', waist: '76 - 81', shoulder: '43' },
  { size: 'M', chest: '96 - 101', waist: '82 - 87', shoulder: '45' },
  { size: 'L', chest: '102 - 107', waist: '88 - 93', shoulder: '47' },
  { size: 'XL', chest: '108 - 114', waist: '94 - 100', shoulder: '49' },
  { size: 'XXL', chest: '115 - 121', waist: '101 - 108', shoulder: '51' },
];

export function InfoPages({
  page,
  onNavigatePage,
  onBackHome,
  onExploreProducts,
  onExploreDesigners,
  onNotify,
}: InfoPagesProps) {
  // FAQ state
  const [faqQuery, setFaqQuery] = useState('');
  const [faqCat, setFaqCat] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [faqFeedback, setFaqFeedback] = useState<Record<string, 'yes' | 'no'>>({});

  // Contact form state
  const [contactTopic, setContactTopic] = useState('پیگیری سفارش');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrderCode, setContactOrderCode] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  // Returns / Order lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    code: string;
    status: string;
    eligibleDays: number;
  } | null>(null);

  // Size guide tab
  const [sizeTab, setSizeTab] = useState<'shoes' | 'women' | 'men'>('shoes');

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const catOk = faqCat === 'all' || item.category === faqCat;
      const queryOk =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [faqQuery, faqCat]);

  const { settings } = useStore();

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ticket = `DS-${Math.floor(40000 + Math.random() * 59999)}`;
    try {
      await api.post('/contact', {
        name: contactName,
        phone: contactPhone,
        email: contactEmail,
        subject: `${contactTopic}${contactOrderCode ? ` — سفارش ${contactOrderCode}` : ''}`,
        message: contactMessage,
      });
      setSubmittedTicket(ticket);
      setContactName('');
      setContactPhone('');
      setContactEmail('');
      setContactOrderCode('');
      setContactMessage('');
      onNotify(`پیام شما با کد پیگیری ${toPersianDigits(ticket)} ثبت شد`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ارسال پیام با خطا مواجه شد.');
    }
  };

  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await api.get<{
        orderNo: string;
        status: string;
        deliveredAt?: string | null;
        paymentStatus: string;
      }>(`/orders/${encodeURIComponent(lookupCode.trim())}`);
      const delivered = res.data.status === 'delivered';
      const daysSince = res.data.deliveredAt
        ? Math.floor((Date.now() - new Date(res.data.deliveredAt).getTime()) / 86400000)
        : 0;
      const window = settings?.returnWindowDays ?? 14;
      const eligibleDays = Math.max(0, window - daysSince);
      setLookupResult({
        code: res.data.orderNo,
        status: delivered
          ? `تحویل داده‌شده — ${eligibleDays > 0 ? 'واجد شرایط ثبت درخواست تعویض یا بازگشت' : 'مهلت بازگشت به پایان رسیده است'}`
          : `وضعیت فعلی سفارش: ${res.data.status}`,
        eligibleDays,
      });
    } catch (err) {
      setLookupResult(null);
      setLookupError(err instanceof Error ? err.message : 'سفارش با این کد پیدا نشد.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="bg-white pb-20">
      {/* Breadcrumb Strip */}
      <div className="border-b border-[#EFEFEF] bg-[#FAFAFA]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="مسیر صفحه"
            className="flex items-center gap-1.5 text-[12px] text-[#666666]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              خانه
            </button>
            <ChevronLeft className="w-3.5 h-3.5 text-[#AAAAAA]" />
            <span className="text-[#111111] font-medium">{PAGE_TITLES[page]}</span>
          </nav>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#333333] hover:text-[#F04D7D] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Editorial Help & Info Shell */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Sidebar Navigation across all essential Digistyle Customer Care & Info pages */}
          <aside className="lg:col-span-3 lg:sticky lg:top-[96px]">
            <div className="border border-[#EAEAEA] bg-[#FAFAFA] p-5">
              <p className="text-[12px] font-bold text-[#777777] pb-3 mb-3 border-b border-[#E6E6E6]">
                مرکز راهنما و خدمات مشتریان
              </p>
              <nav aria-label="صفحات راهنما" className="flex flex-col gap-1">
                {SIDEBAR_LINKS.map((link) => {
                  const active = page === link.key;
                  return (
                    <button
                      key={link.key}
                      type="button"
                      onClick={() => onNavigatePage(link.key)}
                      className={`w-full text-right px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold'
                          : 'text-[#444444] hover:bg-[#EFEFEF] hover:text-[#111111]'
                      }`}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 pt-5 border-t border-[#E6E6E6] space-y-2 text-[12px] text-[#555555]">
                <p className="font-bold text-[#111111]">پشتیبانی ۲۴ ساعته</p>
                <p className="tabular-fa font-semibold text-[#111111]" dir="ltr">
                  {settings?.supportPhone || '۰۲۱ - ۶۱۹۳۰۳۰۰'}
                </p>
                <p>هفت روز هفته پاسخ‌گوی شما هستیم.</p>
              </div>
            </div>
          </aside>

          {/* Main Page Content Column */}
          <div className="lg:col-span-9 space-y-10">
            {/* ==================== CONTACT PAGE ==================== */}
            {page === 'contact' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-2">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    پاسخ‌گویی به مشتریان
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    تماس با دیجی‌استایل
                  </h1>
                  <p className="text-[14px] text-[#555555] leading-relaxed max-w-[680px]">
                    برای پیگیری سفارش، مشاوره خرید، ثبت نظر یا همکاری با دیجی‌استایل می‌توانید از طریق فرم زیر پیام بفرستید یا با مرکز امور مشتریان تماس بگیرید.
                  </p>
                </header>

                {/* Contact Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <Phone className="w-5 h-5 text-[#111111] stroke-[1.6]" />
                    <h2 className="text-[13px] font-bold text-[#111111]">تلفن پشتیبانی</h2>
                    <p className="text-[14px] font-semibold text-[#111111] tabular-fa" dir="ltr">
                      {settings?.supportPhone || '۰۲۱ - ۶۱۹۳۰۳۰۰'}
                    </p>
                  </div>
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <Clock className="w-5 h-5 text-[#111111] stroke-[1.6]" />
                    <h2 className="text-[13px] font-bold text-[#111111]">ساعات پاسخ‌گویی</h2>
                    <p className="text-[13px] text-[#555555]">۷ روز هفته، ۲۴ ساعته</p>
                  </div>
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <Mail className="w-5 h-5 text-[#111111] stroke-[1.6]" />
                    <h2 className="text-[13px] font-bold text-[#111111]">پست الکترونیک</h2>
                    <p className="font-latin text-[13px] text-[#444444]" dir="ltr">
                      {settings?.supportEmail || 'info@digistyle.com'}
                    </p>
                  </div>
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <MapPin className="w-5 h-5 text-[#111111] stroke-[1.6]" />
                    <h2 className="text-[13px] font-bold text-[#111111]">دفتر مرکزی</h2>
                    <p className="text-[13px] text-[#555555]">
                      {settings?.address || 'تهران، خیابان گاندی جنوبی، نبش خیابان ۲۱'}
                    </p>
                  </div>
                </div>

                {/* Contact Form */}
                <div className="border border-[#EAEAEA] p-6 sm:p-8 bg-[#FAFAFA]">
                  <h2 className="text-[18px] font-bold text-[#111111] mb-2">
                    ارسال پیام به تیم پشتیبانی
                  </h2>
                  <p className="text-[13px] text-[#666666] mb-6">
                    لطفاً پیش از ارسال پیام، بخش{' '}
                    <button
                      type="button"
                      onClick={() => onNavigatePage('faq')}
                      className="text-[#F04D7D] font-semibold hover:underline cursor-pointer"
                    >
                      پرسش‌های متداول
                    </button>{' '}
                    را بررسی کنید؛ پاسخ اغلب سؤالات همان‌جا آماده است.
                  </p>

                  {submittedTicket ? (
                    <div className="p-6 bg-white border border-[#E5E5E5] space-y-3">
                      <div className="flex items-center gap-2 text-[#111111] font-bold text-[15px]">
                        <CheckCircle2 className="w-5 h-5 text-[#F04D7D]" />
                        <span>پیام شما با موفقیت ثبت شد</span>
                      </div>
                      <p className="text-[13px] text-[#555555] leading-relaxed tabular-fa">
                        شماره پیگیری تیکت شما{' '}
                        <strong className="text-[#111111]">{toPersianDigits(submittedTicket)}</strong>{' '}
                        است. کارشناسان امور مشتریان دیجی‌استایل حداکثر ظرف ۲ ساعت کاری با شما تماس می‌گیرند.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubmittedTicket(null)}
                        className="px-5 py-2.5 border border-[#111111] text-[13px] font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                      >
                        ارسال پیام جدید
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                            موضوع پیام
                          </label>
                          <select
                            value={contactTopic}
                            onChange={(e) => setContactTopic(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                          >
                            <option value="پیگیری سفارش">پیگیری سفارش</option>
                            <option value="بازگرداندن یا تعویض سایز">
                              بازگرداندن یا تعویض سایز
                            </option>
                            <option value="پیشنهاد یا انتقاد">پیشنهاد یا انتقاد</option>
                            <option value="همکاری برندها و طراحان">
                              همکاری برندها و طراحان
                            </option>
                            <option value="سایر موارد">سایر موارد</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                            نام و نام خانوادگی
                          </label>
                          <input
                            type="text"
                            required
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="نام کامل شما"
                            className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                          />
                        </div>

                        <div>
                          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                            شماره تماس
                          </label>
                          <input
                            type="tel"
                            required
                            dir="ltr"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            placeholder="09123456789"
                            className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                          />
                        </div>

                        <div>
                          <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                            ایمیل
                          </label>
                          <input
                            type="email"
                            required
                            dir="ltr"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                          شماره سفارش (در صورت وجود)
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={contactOrderCode}
                          onChange={(e) => setContactOrderCode(e.target.value)}
                          placeholder="DS-140582"
                          className="w-full sm:w-1/2 px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] text-left focus:outline-none focus:border-[#111111]"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#444444] mb-1.5">
                          متن پیام
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          placeholder="توضیحات خود را با جزئیات بنویسید تا سریع‌تر راهنمایی‌تان کنیم..."
                          className="w-full px-3.5 py-2.5 bg-white border border-[#DCDCDC] text-[13px] focus:outline-none focus:border-[#111111]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="px-8 py-3.5 bg-[#111111] hover:bg-[#F04D7D] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        ثبت و ارسال پیام
                      </button>
                    </form>
                  )}
                </div>
              </>
            )}

            {/* ==================== FAQ PAGE ==================== */}
            {page === 'faq' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-3">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    مرکز پاسخ به مشتریان
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    پاسخ به پرسش‌های متداول
                  </h1>
                  <p className="text-[14px] text-[#555555] leading-relaxed">
                    موضوع مورد نظر خود را جستجو کنید یا از دسته‌بندی‌های زیر انتخاب کنید.
                  </p>

                  {/* FAQ Live Search */}
                  <div className="pt-2 max-w-[520px] relative">
                    <Search className="w-4 h-4 text-[#888888] absolute right-3.5 top-1/2 translate-y-[-35%] pointer-events-none" />
                    <input
                      type="text"
                      value={faqQuery}
                      onChange={(e) => setFaqQuery(e.target.value)}
                      placeholder="جستجو در پرسش‌ها (مثلاً: بازگشت کالا، ارسال رایگان، سایز)..."
                      className="w-full pr-10 pl-4 py-3 bg-[#FAFAFA] border border-[#DCDCDC] text-[14px] focus:outline-none focus:bg-white focus:border-[#111111]"
                    />
                  </div>
                </header>

                {/* Category Filter Buttons */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'all', label: 'همه موضوعات' },
                    { key: 'order', label: 'ثبت و پیگیری سفارش' },
                    { key: 'shipping', label: 'ارسال و تحویل' },
                    { key: 'returns', label: 'بازگشت کالا' },
                    { key: 'sizing', label: 'سایزبندی و اصالت' },
                    { key: 'payment', label: 'پرداخت' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFaqCat(tab.key)}
                      className={`px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                        faqCat === tab.key
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#F5F5F5] text-[#444444] hover:bg-[#EAEAEA]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Accordion List */}
                <div className="divide-y divide-[#EAEAEA] border-y border-[#EAEAEA]">
                  {filteredFaqs.length === 0 ? (
                    <p className="py-10 text-center text-[14px] text-[#666666]">
                      پرسشی مطابق جستجوی شما یافت نشد.
                    </p>
                  ) : (
                    filteredFaqs.map((item) => {
                      const isOpen = openFaqId === item.id;
                      const vote = faqFeedback[item.id];
                      return (
                        <div key={item.id} className="py-5">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                            className="w-full flex items-center justify-between gap-4 text-right cursor-pointer"
                          >
                            <div className="space-y-1">
                              <span className="text-[11px] text-[#888888] block">
                                {item.categoryLabel}
                              </span>
                              <span className="text-[15px] font-bold text-[#111111]">
                                {item.question}
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-5 h-5 text-[#555555] shrink-0 transition-transform ${
                                isOpen ? 'rotate-180 text-[#111111]' : ''
                              }`}
                            />
                          </button>

                          {isOpen && (
                            <div className="pt-4 space-y-4">
                              <p className="text-[14px] text-[#444444] leading-[1.9]">
                                {item.answer}
                              </p>
                              <div className="flex items-center gap-4 text-[12px] text-[#777777]">
                                <span>آیا این پاسخ برای شما مفید بود؟</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFaqFeedback((prev) => ({ ...prev, [item.id]: 'yes' }))
                                  }
                                  className={`px-3 py-1 border transition-colors cursor-pointer ${
                                    vote === 'yes'
                                      ? 'border-[#111111] bg-[#111111] text-white'
                                      : 'border-[#DCDCDC] hover:border-[#111111]'
                                  }`}
                                >
                                  بله
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFaqFeedback((prev) => ({ ...prev, [item.id]: 'no' }))
                                  }
                                  className={`px-3 py-1 border transition-colors cursor-pointer ${
                                    vote === 'no'
                                      ? 'border-[#F04D7D] bg-[#F04D7D] text-white'
                                      : 'border-[#DCDCDC] hover:border-[#111111]'
                                  }`}
                                >
                                  خیر
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Still need help callout */}
                <div className="p-6 bg-[#FDF7F9] border border-[#F3DCE4] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[15px] font-bold text-[#111111]">
                      پاسخ سؤال خود را پیدا نکردید؟
                    </h2>
                    <p className="text-[13px] text-[#555555] mt-1">
                      تیم پشتیبانی دیجی‌استایل ۲۴ ساعته آماده پاسخ‌گویی به شماست.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('contact')}
                    className="px-6 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    تماس با پشتیبانی
                  </button>
                </div>
              </>
            )}

            {/* ==================== RETURNS & ORDER TRACKING PAGE ==================== */}
            {page === 'returns' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-2">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    خرید مطمئن در دیجی‌استایل
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    رویه‌های بازگرداندن کالا و پیگیری سفارش
                  </h1>
                  <p className="text-[14px] text-[#555555] leading-relaxed max-w-[680px]">
                    در دیجی‌استایل می‌توانید تا ۱۴ روز پس از تحویل سفارش، در صورت عدم تناسب سایز یا انصراف از خرید، کالا را به‌راحتی و بدون دغدغه بازگردانید.
                  </p>
                </header>

                {/* 4-Step Return Process */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      step: '۰۱',
                      title: 'ثبت درخواست',
                      desc: 'کد سفارش خود را در فرم زیر یا حساب کاربری ثبت کنید.',
                    },
                    {
                      step: '۰۲',
                      title: 'آماده‌سازی بسته',
                      desc: 'کالا را با تگ و بسته‌بندی اولیه درون پاکت قرار دهید.',
                    },
                    {
                      step: '۰۳',
                      title: 'تحویل به پیک یا پست',
                      desc: 'در تهران پیک رایگان دیجی‌استایل بسته را تحویل می‌گیرد.',
                    },
                    {
                      step: '۰۴',
                      title: 'بازگشت وجه یا تعویض',
                      desc: 'حداکثر ظرف ۴۸ ساعت پس از تأیید، مبلغ به حساب شما واریز می‌شود.',
                    },
                  ].map((s) => (
                    <div key={s.step} className="p-5 border border-[#EAEAEA] space-y-2">
                      <span className="text-[20px] font-extrabold text-[#F04D7D] tabular-fa">
                        {s.step}
                      </span>
                      <h2 className="text-[15px] font-bold text-[#111111]">{s.title}</h2>
                      <p className="text-[13px] text-[#555555] leading-relaxed">{s.desc}</p>
                    </div>
                  ))}
                </div>

                {/* Interactive Order & Return Eligibility Checker */}
                <div className="p-6 sm:p-8 bg-[#FAFAFA] border border-[#EAEAEA] space-y-4">
                  <div className="flex items-center gap-2.5">
                    <PackageSearch className="w-5 h-5 text-[#111111]" />
                    <h2 className="text-[17px] font-bold text-[#111111]">
                      استعلام وضعیت سفارش و ثبت مرجوعی
                    </h2>
                  </div>
                  <p className="text-[13px] text-[#666666]">
                    کد پیگیری سفارش خود را وارد کنید (مثال: DS-140582) تا وضعیت ارسال و مهلت بازگشت آن را بررسی کنید.
                  </p>
                  <form
                    onSubmit={handleLookupSubmit}
                    className="flex flex-col sm:flex-row gap-3 max-w-[520px]"
                  >
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="DS-140582"
                      className="flex-1 px-4 py-3 bg-white border border-[#DCDCDC] text-[14px] text-left focus:outline-none focus:border-[#111111]"
                    />
                    <button
                      type="submit"
                      className="px-6 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                    >
                      بررسی وضعیت
                    </button>
                  </form>

                  {lookupError && (
                    <p className="text-[12px] text-[#C0264E] bg-[#FDF2F5] border border-[#F5D9E1] p-3 leading-relaxed">
                      {lookupError}
                    </p>
                  )}
                  {lookupResult && (
                    <div className="p-5 bg-white border border-[#E2E2E2] space-y-2 text-[13px] tabular-fa">
                      <p className="font-bold text-[#111111]">
                        سفارش {toPersianDigits(lookupResult.code)}
                      </p>
                      <p className="text-[#444444]">{lookupResult.status}</p>
                      <p className="text-[#F04D7D] font-medium">
                        مهلت باقی‌مانده برای بازگشت رایگان: {toPersianDigits(lookupResult.eligibleDays)} روز
                      </p>
                    </div>
                  )}
                </div>

                {/* Conditions List */}
                <div className="space-y-4">
                  <h2 className="text-[18px] font-bold text-[#111111]">
                    شرایط پذیرش کالای مرجوعی
                  </h2>
                  <ul className="space-y-3 text-[14px] text-[#444444] list-disc pr-5 leading-relaxed">
                    <li>
                      پوشاک و کفش نباید استفاده، شسته یا اتو شده باشند و برچسب (تگ) برند باید به کالا متصل باشد.
                    </li>
                    <li>
                      در مورد کفش، جعبه اصلی باید سالم بوده و روی آن برچسب یا نوشته اضافی درج نشده باشد.
                    </li>
                    <li>
                      لوازم آرایشی، عطر، ادکلن و محصولات مراقبت پوست تنها در صورت پلمپ بودن کامل بسته‌بندی قابل بازگشت هستند.
                    </li>
                    <li>
                      در صورت وجود ایراد فنی یا مغایرت با سفارش، تمامی هزینه‌های ارسال و بازگشت بر عهده دیجی‌استایل خواهد بود.
                    </li>
                  </ul>
                </div>
              </>
            )}

            {/* ==================== SIZE GUIDE PAGE ==================== */}
            {page === 'size-guide' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-2">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    راهنمای اندازه‌گیری دقیق
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    راهنمای انتخاب سایز دیجی‌استایل
                  </h1>
                  <p className="text-[14px] text-[#555555] leading-relaxed">
                    برای انتخاب دقیق‌ترین سایز کفش و پوشاک، اندازه‌های خود را با جداول استاندارد زیر مقایسه کنید.
                  </p>
                </header>

                <div className="flex items-center gap-2">
                  {[
                    { key: 'shoes', label: 'کفش و کتانی' },
                    { key: 'women', label: 'پوشاک زنانه' },
                    { key: 'men', label: 'پوشاک مردانه' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSizeTab(tab.key as 'shoes' | 'women' | 'men')}
                      className={`px-5 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                        sizeTab === tab.key
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#F5F5F5] text-[#444444] hover:bg-[#EAEAEA]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto border border-[#EAEAEA]">
                  {sizeTab === 'shoes' && (
                    <table className="w-full text-[13px] text-center tabular-fa">
                      <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#555555]">
                        <tr>
                          <th className="py-3.5 px-4 font-semibold">سایز اروپایی (EU)</th>
                          <th className="py-3.5 px-4 font-semibold">سایز UK</th>
                          <th className="py-3.5 px-4 font-semibold">سایز US</th>
                          <th className="py-3.5 px-4 font-semibold">طول پا (سانتی‌متر)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F0]">
                        {SHOE_CHART.map((row) => (
                          <tr key={row.eu} className="hover:bg-[#FAFAFA]">
                            <td className="py-3 px-4 font-bold text-[#111111]">
                              {toPersianDigits(row.eu)}
                            </td>
                            <td className="py-3 px-4">{toPersianDigits(row.uk)}</td>
                            <td className="py-3 px-4">{toPersianDigits(row.us)}</td>
                            <td className="py-3 px-4 font-medium">
                              {toPersianDigits(row.cm)} سانتی‌متر
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {sizeTab === 'women' && (
                    <table className="w-full text-[13px] text-center tabular-fa">
                      <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#555555]">
                        <tr>
                          <th className="py-3.5 px-4 font-semibold">سایز</th>
                          <th className="py-3.5 px-4 font-semibold">دور سینه (cm)</th>
                          <th className="py-3.5 px-4 font-semibold">دور کمر (cm)</th>
                          <th className="py-3.5 px-4 font-semibold">دور باسن (cm)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F0]">
                        {WOMEN_APPAREL_CHART.map((row) => (
                          <tr key={row.size} className="hover:bg-[#FAFAFA]">
                            <td className="py-3 px-4 font-bold text-[#111111]" dir="ltr">
                              {row.size}
                            </td>
                            <td className="py-3 px-4">{toPersianDigits(row.chest)}</td>
                            <td className="py-3 px-4">{toPersianDigits(row.waist)}</td>
                            <td className="py-3 px-4">{toPersianDigits(row.hip)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {sizeTab === 'men' && (
                    <table className="w-full text-[13px] text-center tabular-fa">
                      <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#555555]">
                        <tr>
                          <th className="py-3.5 px-4 font-semibold">سایز</th>
                          <th className="py-3.5 px-4 font-semibold">دور سینه (cm)</th>
                          <th className="py-3.5 px-4 font-semibold">دور کمر (cm)</th>
                          <th className="py-3.5 px-4 font-semibold">عرض شانه (cm)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F0]">
                        {MEN_APPAREL_CHART.map((row) => (
                          <tr key={row.size} className="hover:bg-[#FAFAFA]">
                            <td className="py-3 px-4 font-bold text-[#111111]" dir="ltr">
                              {row.size}
                            </td>
                            <td className="py-3 px-4">{toPersianDigits(row.chest)}</td>
                            <td className="py-3 px-4">{toPersianDigits(row.waist)}</td>
                            <td className="py-3 px-4">{toPersianDigits(row.shoulder)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="p-6 bg-[#FAFAFA] border border-[#EAEAEA] flex items-start gap-3">
                  <Ruler className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
                  <p className="text-[13px] text-[#555555] leading-relaxed">
                    توصیه دیجی‌استایل: اندازه‌گیری کفش را در ساعات پایانی روز انجام دهید و اگر بین دو سایز قرار گرفتید، برای راحتی بیشتر سایز بزرگ‌تر را انتخاب کنید.
                  </p>
                </div>
              </>
            )}

            {/* ==================== ABOUT DIGISTYLE PAGE ==================== */}
            {page === 'about' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-2">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    استایل خودت را بساز
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    درباره دیجی‌استایل
                  </h1>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
                  <div className="md:col-span-6 space-y-4 text-[14px] text-[#444444] leading-[1.95]">
                    <p>
                      فروشگاه آنلاین دیجی‌استایل به‌عنوان مرجع تخصصی مد، پوشاک و سبک زندگی در ایران فعالیت خود را با هدف ارائه تجربه‌ای مطمئن، الهام‌بخش و آسان از خرید آنلاین آغاز کرد.
                    </p>
                    <p>
                      در دیجی‌استایل مجموعه‌ای دست‌چین‌شده از پوشاک زنانه، مردانه، بچه‌گانه، کیف و کفش چرم طبیعی، کفش‌های ورزشی تخصصی و محصولات اصیل زیبایی و سلامت در کنار آثار برگزیده «خانه طراحان ایرانی» گرد هم آمده است.
                    </p>
                    <div className="pt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={onExploreProducts}
                        className="px-6 py-3 bg-[#111111] hover:bg-[#F04D7D] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                      >
                        مشاهده فروشگاه
                      </button>
                      <button
                        type="button"
                        onClick={onExploreDesigners}
                        className="px-6 py-3 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-[13px] font-semibold transition-colors cursor-pointer"
                      >
                        خانه طراحان ایرانی
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-6 min-h-[280px] bg-[#F5F5F5] overflow-hidden">
                    <SafeImage
                      src={IMAGES.heroWomen}
                      alt="استایل پاییزی دیجی‌استایل"
                      className="w-full h-full object-cover object-[28%_20%]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <ShieldCheck className="w-6 h-6 text-[#111111] stroke-[1.5]" />
                    <h2 className="text-[14px] font-bold text-[#111111]">ضمانت اصالت</h2>
                    <p className="text-[13px] text-[#555555]">
                      همکاری مستقیم با برندهای رسمی و کنترل کیفیت پیش از ارسال.
                    </p>
                  </div>
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <Truck className="w-6 h-6 text-[#111111] stroke-[1.5]" />
                    <h2 className="text-[14px] font-bold text-[#111111]">ارسال سریع سراسری</h2>
                    <p className="text-[13px] text-[#555555]">
                      تحویل اکسپرس در تهران و ارسال ایمن به تمامی شهرهای ایران.
                    </p>
                  </div>
                  <div className="p-5 border border-[#EAEAEA] space-y-2">
                    <RotateCcw className="w-6 h-6 text-[#111111] stroke-[1.5]" />
                    <h2 className="text-[14px] font-bold text-[#111111]">۱۴ روز بازگشت</h2>
                    <p className="text-[13px] text-[#555555]">
                      تجربه خرید آنلاین لباس بدون نگرانی از سایز و تن‌خور.
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TERMS & PRIVACY PAGE ==================== */}
            {page === 'terms' && (
              <>
                <header className="pb-6 border-b border-[#EFEFEF] space-y-2">
                  <p className="text-[12px] font-semibold text-[#F04D7D]">
                    قوانین و مقررات
                  </p>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#111111]">
                    شرایط استفاده و حریم خصوصی
                  </h1>
                </header>

                <div className="space-y-8 text-[14px] text-[#444444] leading-[1.95]">
                  <section className="space-y-2">
                    <h2 className="text-[16px] font-bold text-[#111111]">
                      ۱. ثبت سفارش و پرداخت
                    </h2>
                    <p>
                      کاربران می‌توانند در تمامی ساعات شبانه‌روز سفارش خود را ثبت کنند. قیمت تمامی کالاها با احتساب مالیات بر ارزش افزوده به تومان نمایش داده می‌شود و پس از نهایی شدن خرید، تغییر نخواهد کرد.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-[16px] font-bold text-[#111111]">
                      ۲. حفاظت از حریم خصوصی کاربران
                    </h2>
                    <p>
                      دیجی‌استایل متعهد به حفظ اطلاعات شخصی کاربران شامل نام، شماره تماس، نشانی پستی و سوابق سفارش است و از این اطلاعات صرفاً جهت پردازش، ارسال سفارش و پشتیبانی مشتریان استفاده می‌کند.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h2 className="text-[16px] font-bold text-[#111111]">
                      ۳. ضمانت اصالت و حقوق مصرف‌کننده
                    </h2>
                    <p>
                      کلیه کالاهای عرضه‌شده دارای ضمانت اصالت و سلامت فیزیکی هستند و در صورت هرگونه مغایرت یا ایراد، مشتری می‌تواند مطابق رویه‌های بازگرداندن کالا اقدام به بازگشت رایگان نماید.
                    </p>
                  </section>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
