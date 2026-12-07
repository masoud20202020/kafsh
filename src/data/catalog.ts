export type DepartmentKey = 'women' | 'men' | 'kids' | 'beauty';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  author: string;
  date: string;
  rating: number;
  verifiedBuyer: boolean;
  fit: 'کوچک‌تر از استاندارد' | 'متناسب با سایز' | 'بزرگ‌تر از استاندارد';
  title: string;
  comment: string;
  helpfulCount: number;
}

export interface ProductQuestion {
  id: string;
  author: string;
  question: string;
  answer: string;
  answeredBy: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  brand: string;
  brandEn: string;
  department: DepartmentKey;
  category: string;
  price: number; // Toman
  originalPrice?: number; // Toman
  discountPercent?: number;
  image: string;
  gallery?: string[];
  imagePosition?: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  sizeChartType?: 'shoes' | 'apparel' | 'onesize';
  isShegeftAviz?: boolean;
  isNew?: boolean;
  isDesigner?: boolean;
  remainingStock?: number;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  fitMatchPercent?: number;
  description: string;
  material: string;
  specs?: ProductSpec[];
  careInstructions?: string[];
  reviews?: ProductReview[];
  questions?: ProductQuestion[];
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  filterDepartment?: DepartmentKey | 'all' | 'sale' | 'designer';
  theme: 'light' | 'warm';
}

export interface MegaMenuColumn {
  heading: string;
  items: { label: string; query: string }[];
}

export interface MegaMenuConfig {
  label: string;
  department: DepartmentKey | 'sale';
  columns: MegaMenuColumn[];
  featured: {
    title: string;
    subtitle: string;
    image: string;
    cta: string;
  };
}

export interface DepartmentShowcaseItem {
  department: DepartmentKey;
  label: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerImage: string;
  bannerPosition?: string;
  subcategories: {
    title: string;
    subtitle: string;
    image: string;
    imagePosition?: string;
    filterCategory: string;
  }[];
}

export const IMAGES = {
  heroWomen: '/src/assets/images/hero_autumn_editorial_1796599824145.jpg',
  heroMen: '/src/assets/images/hero_mens_collection_1796599826527.jpg',
  leatherBag: '/src/assets/images/product_leather_bag_1796599827558.jpg',
  trenchCoat: '/src/assets/images/product_trench_coat_1796599828272.jpg',
  sneakers: '/src/assets/images/product_minimal_sneakers_1796599829897.jpg',
  perfume: '/src/assets/images/product_luxury_perfume_1796599831118.jpg',
  ultraboostMain: '/src/assets/images/ultraboost_coldrdy_main_1796600589422.jpg',
  ultraboostDetail: '/src/assets/images/ultraboost_coldrdy_detail_1796600590566.jpg',
} as const;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatToman(amount: number): string {
  const formatted = amount.toLocaleString('en-US');
  return toPersianDigits(formatted);
}

export const DEPARTMENT_LABELS: Record<DepartmentKey, string> = {
  women: 'زنانه',
  men: 'مردانه',
  kids: 'بچه‌گانه',
  beauty: 'زیبایی و سلامت',
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'autumn-winter',
    eyebrow: 'کالکشن پاییز و زمستان ۱۴۰۵',
    title: 'مینیمالیسم در استایل روزمره',
    subtitle: 'پالتوهای پشمی، ترنچ‌کت‌های کلاسیک و چرم طبیعی از برترین برندهای ایرانی و بین‌المللی.',
    ctaLabel: 'مشاهده کالکشن زنانه',
    image: IMAGES.heroWomen,
    filterDepartment: 'women',
    theme: 'light',
  },
  {
    id: 'mens-tailoring',
    eyebrow: 'استایل رسمی و اسمارت کژوال',
    title: 'برش‌های دقیق، وقار ماندگار',
    subtitle: 'گزیده‌ای از پالتوها، بافت‌های مرینو و کفش‌های چرم و ورزشی با ضمانت اصالت کالا.',
    ctaLabel: 'خرید پوشاک مردانه',
    image: IMAGES.heroMen,
    filterDepartment: 'men',
    theme: 'warm',
  },
  {
    id: 'shegeft-sale',
    eyebrow: 'حراج استایل دیجی‌استایل',
    title: 'تا ۴۰ درصد تخفیف شگفت‌آویز',
    subtitle: 'فرصت محدود برای انتخاب کیف، کفش، پوشاک فصل و عطرهای منتخب با ارسال سریع.',
    ctaLabel: 'مشاهده پیشنهادهای شگفت‌آویز',
    image: IMAGES.heroWomen,
    filterDepartment: 'sale',
    theme: 'light',
  },
];

export const MEGA_MENUS: Record<string, MegaMenuConfig> = {
  women: {
    label: 'زنانه',
    department: 'women',
    columns: [
      {
        heading: 'پوشاک زنانه',
        items: [
          { label: 'پالتو و بارانی', query: 'پالتو' },
          { label: 'مانتو و کفتان', query: 'ترنچ' },
          { label: 'بافت و پلیور', query: 'بافت' },
          { label: 'شلوار و دامن', query: 'شلوار' },
        ],
      },
      {
        heading: 'کیف و کفش زنانه',
        items: [
          { label: 'کیف دوشی و دستی چرم', query: 'کیف' },
          { label: 'کفش رانینگ و ورزشی', query: 'رانینگ' },
          { label: 'کتانی روزمره و مینیمال', query: 'کتانی' },
          { label: 'کفش لوفر و رسمی', query: 'کفش' },
        ],
      },
      {
        heading: 'برندهای منتخب زنانه',
        items: [
          { label: 'آدیداس', query: 'آدیداس' },
          { label: 'چرم مشهد', query: 'چرم مشهد' },
          { label: 'سارک', query: 'سارک' },
          { label: 'درسا', query: 'درسا' },
        ],
      },
    ],
    featured: {
      title: 'کالکشن بارانی و پالتو',
      subtitle: 'انتخاب طراحان ایرانی برای روزهای خنک',
      image: IMAGES.trenchCoat,
      cta: 'مشاهده همه',
    },
  },
  men: {
    label: 'مردانه',
    department: 'men',
    columns: [
      {
        heading: 'پوشاک مردانه',
        items: [
          { label: 'پالتو و کاپشن پشمی', query: 'پالتو' },
          { label: 'پلیور و یقه اسکی', query: 'پالتو' },
          { label: 'پیراهن رسمی و کژوال', query: 'مردانه' },
          { label: 'شلوار پارچه‌ای و کتان', query: 'مردانه' },
        ],
      },
      {
        heading: 'کفش و اکسسوری مردانه',
        items: [
          { label: 'کفش رانینگ آدیداس', query: 'آدیداس' },
          { label: 'کتانی چرم سفید', query: 'کتانی' },
          { label: 'کیف اداری و چرم', query: 'کیف' },
          { label: 'کمربند و کیف پول', query: 'چرم' },
        ],
      },
      {
        heading: 'برندهای محبوب مردانه',
        items: [
          { label: 'آدیداس', query: 'آدیداس' },
          { label: 'بادی اسپینر', query: 'بادی اسپینر' },
          { label: 'نوین چرم', query: 'نوین چرم' },
          { label: 'جوتی جینز', query: 'جوتی جینز' },
        ],
      },
    ],
    featured: {
      title: 'استایل رسمی پاییزی',
      subtitle: 'ترکیب کلاسیک پالتو ذغالی و بافت کرم',
      image: IMAGES.heroMen,
      cta: 'مشاهده کالکشن',
    },
  },
  kids: {
    label: 'بچه‌گانه',
    department: 'kids',
    columns: [
      {
        heading: 'دخترانه و پسرانه',
        items: [
          { label: 'کاپشن و بارانی کودک', query: 'کودک' },
          { label: 'کتانی راحت روزمره', query: 'کتانی' },
          { label: 'سویشرت و بافت نرم', query: 'کودک' },
          { label: 'کوله‌پشتی و اکسسوری', query: 'کیف' },
        ],
      },
      {
        heading: 'بر اساس رده سنی',
        items: [
          { label: 'نوزاد تا ۲ سال', query: 'کودک' },
          { label: '۳ تا ۸ سال', query: 'کودک' },
          { label: 'نوجوان ۹ تا ۱۴ سال', query: 'کودک' },
        ],
      },
    ],
    featured: {
      title: 'راحتی و کیفیت برای کودکان',
      subtitle: 'الیاف طبیعی ضدحساسیت برای فصل تازه',
      image: IMAGES.sneakers,
      cta: 'خرید بچه‌گانه',
    },
  },
  beauty: {
    label: 'زیبایی و سلامت',
    department: 'beauty',
    columns: [
      {
        heading: 'عطر و ادکلن',
        items: [
          { label: 'ادو پرفیوم زنانه', query: 'عطر' },
          { label: 'ادو پرفیوم مردانه', query: 'عطر' },
          { label: 'عطرهای نیش و چوبی', query: 'عطر' },
        ],
      },
      {
        heading: 'مراقبت از پوست',
        items: [
          { label: 'سرم‌های آبرسان و درخشان‌کننده', query: 'سرم' },
          { label: 'کرم ضدآفتاب و مرطوب‌کننده', query: 'پوست' },
          { label: 'پاک‌کننده و تونر صورت', query: 'پوست' },
        ],
      },
    ],
    featured: {
      title: 'روتین درخشش و رایحه‌های گرم',
      subtitle: 'منتخب برندهای اصیل آرایشی و عطرسازی',
      image: IMAGES.perfume,
      cta: 'مشاهده زیبایی و سلامت',
    },
  },
};

export const PRODUCTS: Product[] = [
  {
    id: '23316217',
    sku: 'DS-23316217',
    title: 'کفش رانینگ زنانه و مردانه آدیداس مدل Ultraboost COLD.RDY Lab',
    brand: 'آدیداس',
    brandEn: 'ADIDAS',
    department: 'men',
    category: 'کفش و کتانی',
    price: 11850000,
    originalPrice: 14900000,
    discountPercent: 20,
    image: IMAGES.ultraboostMain,
    gallery: [IMAGES.ultraboostMain, IMAGES.ultraboostDetail],
    imagePosition: 'object-center',
    colors: [
      { name: 'مشکی گرافیتی', hex: '#232426' },
      { name: 'ذغالی دودی', hex: '#494C50' },
    ],
    sizes: ['۳۸', '۳۹', '۴۰', '۴۱', '۴۲', '۴۳', '۴۴'],
    sizeChartType: 'shoes',
    isShegeftAviz: true,
    isNew: true,
    remainingStock: 4,
    seller: 'دیجی‌استایل',
    rating: 4.8,
    reviewCount: 34,
    fitMatchPercent: 86,
    description:
      'کفش رانینگ تخصصی آدیداس مدل Ultraboost COLD.RDY Lab طراحی‌شده برای دویدن و پیاده‌روی در هوای سرد و بارانی. رویه عایق حرارتی COLD.RDY همراه با بافت متراکم آب‌گریز، پا را گرم و خشک نگه می‌دارد و لایه میانی Boost بازگشت انرژی فوق‌العاده‌ای در هر گام ایجاد می‌کند. زیره Continental WinterGrip نیز چسبندگی ایمن روی سطوح خیس و لغزنده را تضمین می‌کند.',
    material: 'رویه بافت فنی عایق COLD.RDY ضدآب، لایه میانی فوم Boost، زیره لاستیک Continental',
    specs: [
      { label: 'برند', value: 'آدیداس (adidas)' },
      { label: 'مدل', value: 'Ultraboost COLD.RDY Lab' },
      { label: 'جنسیت', value: 'زنانه و مردانه (Unisex)' },
      { label: 'تکنولوژی رویه', value: 'COLD.RDY عایق حرارتی و آب‌گریز' },
      { label: 'تکنولوژی لایه میانی', value: 'BOOST با بازگشت انرژی بالا' },
      { label: 'جنس زیره', value: 'لاستیک Continental™ WinterGrip ضدلغزش' },
      { label: 'نحوه بسته شدن', value: 'بندی با جزئیات بازتابنده نور (Reflective)' },
      { label: 'مناسب برای', value: 'دویدن، پیاده‌روی طولانی و استفاده روزمره پاییز و زمستان' },
      { label: 'کشور مبدأ برند', value: 'آلمان' },
    ],
    careInstructions: [
      'با دستمال مرطوب و شوینده ملایم تمیز شود؛ از شستشو در ماشین لباسشویی خودداری کنید.',
      'در دمای محیط و دور از تابش مستقیم آفتاب یا بخاری خشک شود.',
    ],
    reviews: [
      {
        id: 'rev-ub-1',
        author: 'آرش محمدی',
        date: '۱۲ آذر ۱۴۰۵',
        rating: 5,
        verifiedBuyer: true,
        fit: 'متناسب با سایز',
        title: 'راحتی بی‌نظیر در هوای سرد و بارانی',
        comment:
          'کفی بوست فوق‌العاده نرمه و اصلاً فشار به پاشنه نمیاره. توی روز بارانی امتحان کردم، نه آب نفوذ کرد نه روی سنگفرش لیز خورد. بسته‌بندی دیجی‌استایل و اصالت کالا هم کاملاً تأیید شد.',
        helpfulCount: 18,
      },
      {
        id: 'rev-ub-2',
        author: 'مهسا کریمی',
        date: '۴ آذر ۱۴۰۵',
        rating: 5,
        verifiedBuyer: true,
        fit: 'متناسب با سایز',
        title: 'دقیقاً مطابق عکس و بسیار سبک',
        comment:
          'سایز ۳۹ سفارش دادم و دقیقاً اندازه بود. نسبت به کفش‌های زمستانی خیلی سبک‌تره و فرم بسیار شیکی روی پا داره.',
        helpfulCount: 11,
      },
      {
        id: 'rev-ub-3',
        author: 'سهراب نادری',
        date: '۲۵ آبان ۱۴۰۵',
        rating: 4,
        verifiedBuyer: true,
        fit: 'کوچک‌تر از استاندارد',
        title: 'اگر جوراب ضخیم می‌پوشید نیم سایز بزرگ‌تر بگیرید',
        comment:
          'کیفیت دوخت و زیره کانتیننتال عالیه. چون بافت رویه کمی متراکم‌تر از مدل‌های تابستانیه، اگر با جوراب ورزشی ضخیم استفاده می‌کنید یک سایز آزادتر راحت‌تره.',
        helpfulCount: 9,
      },
    ],
    questions: [
      {
        id: 'q-ub-1',
        author: 'پویا شریفی',
        question: 'آیا این مدل کاملاً ضدآب است یا فقط در برابر نم باران مقاوم است؟',
        answer:
          'رویه این کفش دارای پوشش آب‌گریز (Water-Repellent) و فناوری عایق حرارتی COLD.RDY است که در برابر باران سبک، برف و رطوبت خیابان مقاومت بسیار خوبی دارد، اما برای غوطه‌وری کامل در آب طراحی نشده است.',
        answeredBy: 'کارشناس تخصصی دیجی‌استایل',
      },
      {
        id: 'q-ub-2',
        author: 'نگار تهرانی',
        question: 'قالب این مدل برای خانم‌ها هم مناسب است؟',
        answer:
          'بله، طراحی این مدل یونی‌سکس (زنانه و مردانه) است و بر اساس طول پا در جدول راهنمای سایز می‌توانید دقیق‌ترین اندازه را انتخاب کنید.',
        answeredBy: 'کارشناس تخصصی دیجی‌استایل',
      },
    ],
  },
  {
    id: 'ds-101',
    sku: 'DS-1014820',
    title: 'ترنچ‌کت کمربنددار کلاسیک زنانه مدل ساهارا',
    brand: 'سارک',
    brandEn: 'SARAK',
    department: 'women',
    category: 'پالتو و بارانی',
    price: 4680000,
    originalPrice: 6450000,
    discountPercent: 27,
    image: IMAGES.trenchCoat,
    gallery: [IMAGES.trenchCoat, IMAGES.heroWomen],
    imagePosition: 'object-top',
    colors: [
      { name: 'بژ شنی', hex: '#D6C6B2' },
      { name: 'خاکی روشن', hex: '#A99C8A' },
      { name: 'سرمه‌ای تیره', hex: '#1F2633' },
    ],
    sizes: ['۳۶', '۳۸', '۴۰', '۴۲'],
    sizeChartType: 'apparel',
    isShegeftAviz: true,
    isNew: true,
    isDesigner: true,
    remainingStock: 4,
    seller: 'فروشگاه رسمی سارک',
    rating: 4.7,
    reviewCount: 22,
    fitMatchPercent: 91,
    description:
      'ترنچ‌کت دو ردیفه دکمه با برش کلاسیک و پارچه گاباردین ضدآب سبک، مناسب برای استایل روزمره و رسمی در فصل پاییز و بهار.',
    material: '۶۸٪ پنبه گاباردین، ۳۲٪ پلی‌استر مقاوم در برابر باد',
  },
  {
    id: 'ds-102',
    sku: 'DS-1029301',
    title: 'کیف دستی و دوشی چرم طبیعی گاوی مدل میلان',
    brand: 'چرم مشهد',
    brandEn: 'MASHAD LEATHER',
    department: 'women',
    category: 'کیف زنانه',
    price: 5290000,
    originalPrice: 7550000,
    discountPercent: 30,
    image: IMAGES.leatherBag,
    gallery: [IMAGES.leatherBag],
    imagePosition: 'object-center',
    colors: [
      { name: 'عسلی کنیاکی', hex: '#9D5325' },
      { name: 'مشکی مات', hex: '#1C1C1C' },
      { name: 'قهوه‌ای اسپرسو', hex: '#4B3022' },
    ],
    sizes: ['تک سایز'],
    sizeChartType: 'onesize',
    isShegeftAviz: true,
    isDesigner: true,
    remainingStock: 3,
    seller: 'فروشگاه رسمی چرم مشهد',
    rating: 4.9,
    reviewCount: 41,
    fitMatchPercent: 95,
    description:
      'کیف ساختاریافته از چرم طبیعی فلوتر با یراق‌آلات برنجی برس‌خورده، دارای فضای داخلی مجزا برای لپ‌تاپ ۱۳ اینچ و لوازم روزمره.',
    material: '۱۰۰٪ چرم طبیعی گاوی درجه‌یک با آستر جیر',
  },
  {
    id: 'ds-103',
    sku: 'DS-1037742',
    title: 'کتانی چرم روزمره مینیمال کفی گام مدل ونیز',
    brand: 'جوتی جینز',
    brandEn: 'JOOOTY JEANS',
    department: 'men',
    category: 'کفش و کتانی',
    price: 3450000,
    originalPrice: 4950000,
    discountPercent: 30,
    image: IMAGES.sneakers,
    gallery: [IMAGES.sneakers],
    imagePosition: 'object-center',
    colors: [
      { name: 'شیری استخوانی', hex: '#EFECE6' },
      { name: 'سفید خالص', hex: '#F9F9F9' },
    ],
    sizes: ['۴۰', '۴۱', '۴۲', '۴۳', '۴۴'],
    sizeChartType: 'shoes',
    isShegeftAviz: true,
    isNew: true,
    remainingStock: 6,
    seller: 'دیجی‌استایل',
    rating: 4.6,
    reviewCount: 19,
    fitMatchPercent: 88,
    description:
      'کتانی روزمره با رویه چرم نرم و جزئیات جیر طبیعی روی پنجه و پاشنه، همراه با زیره لاستیکی مقاوم برای پیاده‌روی طولانی.',
    material: 'رویه چرم طبیعی و جیر، کفی طبی تنفس‌پذیر',
  },
  {
    id: 'ds-104',
    sku: 'DS-1045519',
    title: 'ست ادو پرفیوم تِرا و سرم درخشان‌کننده پوست اورا',
    brand: 'اورا کازمتیکس',
    brandEn: 'AURA COSMETICS',
    department: 'beauty',
    category: 'عطر و مراقبت پوست',
    price: 3890000,
    originalPrice: 5400000,
    discountPercent: 28,
    image: IMAGES.perfume,
    gallery: [IMAGES.perfume],
    imagePosition: 'object-center',
    colors: [{ name: 'پکیج ۹۰ و ۵۰ میل', hex: '#6E421F' }],
    sizes: ['ست کامل'],
    sizeChartType: 'onesize',
    isShegeftAviz: true,
    isNew: true,
    remainingStock: 5,
    seller: 'دیجی‌استایل',
    rating: 4.8,
    reviewCount: 27,
    fitMatchPercent: 94,
    description:
      'ترکیب ادو پرفیوم گرم و چوبی با نت‌های کهربا و چوب سدر در کنار سرم تخصصی آبرسان و روشن‌کننده حاوی نیاسینامید و هیالورونیک اسید.',
    material: 'فرمولاسیون وگان، بدون پارابن، مناسب انواع پوست',
  },
  {
    id: 'ds-105',
    sku: 'DS-1052210',
    title: 'پالتو بلند پشمی اورسایز زنانه مدل گالری',
    brand: 'درسا',
    brandEn: 'DORSA',
    department: 'women',
    category: 'پالتو و بارانی',
    price: 7850000,
    originalPrice: 9800000,
    discountPercent: 20,
    image: IMAGES.heroWomen,
    gallery: [IMAGES.heroWomen, IMAGES.trenchCoat],
    imagePosition: 'object-[26%_18%]',
    colors: [
      { name: 'شتری گرم', hex: '#B78A5B' },
      { name: 'مشکی کلاسیک', hex: '#171717' },
    ],
    sizes: ['۳۶', '۳۸', '۴۰', '۴۲'],
    sizeChartType: 'apparel',
    isShegeftAviz: true,
    isDesigner: true,
    remainingStock: 2,
    seller: 'خانه مد درسا',
    rating: 4.9,
    reviewCount: 16,
    fitMatchPercent: 92,
    description:
      'پالتو بلند با یقه انگلیسی پهن و ایستایی معماری از فوتر پشمی سبک، طراحی‌شده برای هماهنگی کامل با بافت‌های کرم و شلوارهای تیره.',
    material: '۷۵٪ پشم مرینو، ۲۵٪ کشمیر و پلی‌آمید',
  },
  {
    id: 'ds-106',
    sku: 'DS-1068831',
    title: 'پالتو رسمی فوتر مردانه مدل برلین',
    brand: 'بادی اسپینر',
    brandEn: 'BODY SPINNER',
    department: 'men',
    category: 'پالتو و کت مردانه',
    price: 6950000,
    originalPrice: 8900000,
    discountPercent: 22,
    image: IMAGES.heroMen,
    gallery: [IMAGES.heroMen],
    imagePosition: 'object-[24%_15%]',
    colors: [
      { name: 'ذغالی ملانژ', hex: '#3D3F43' },
      { name: 'سرمه‌ای', hex: '#1F2A3E' },
    ],
    sizes: ['M', 'L', 'XL', 'XXL'],
    sizeChartType: 'apparel',
    isShegeftAviz: true,
    isNew: true,
    remainingStock: 5,
    seller: 'فروشگاه رسمی بادی اسپینر',
    rating: 4.7,
    reviewCount: 29,
    fitMatchPercent: 89,
    description:
      'پالتو نیمه‌بلند مردانه با برش اسلیم‌فیت استاندارد، آسترکشی کامل و دکمه‌های شاخ طبیعی، ایده‌آل برای موقعیت‌های رسمی و نیمه‌رسمی.',
    material: '۷۰٪ پشم طبیعی، ۳۰٪ ویسکوز با آستر ساتن',
  },
  {
    id: 'ds-107',
    sku: 'DS-1071190',
    title: 'کتانی چرم کودک و نوجوان کفی ضدلغزش مدل کلاود',
    brand: 'مارال چرم',
    brandEn: 'MARAL LEATHER',
    department: 'kids',
    category: 'کفش بچه‌گانه',
    price: 1980000,
    originalPrice: 2450000,
    discountPercent: 19,
    image: IMAGES.sneakers,
    gallery: [IMAGES.sneakers],
    imagePosition: 'object-bottom',
    colors: [
      { name: 'سفید کرم', hex: '#F1EEE8' },
      { name: 'بژ روشن', hex: '#D8CBB8' },
    ],
    sizes: ['۳۲', '۳۴', '۳۵', '۳۶', '۳۷'],
    sizeChartType: 'shoes',
    isNew: true,
    seller: 'مارال چرم',
    rating: 4.6,
    reviewCount: 14,
    fitMatchPercent: 90,
    description:
      'طراحی ارگونومیک ویژه رشد پای کودک با وزن بسیار سبک، بندهای محکم و کفی نرم ضدلغزش برای استفاده روزمره و مدرسه.',
    material: 'چرم نرم ضدحساسیت با کفی انعطاف‌پذیر',
  },
  {
    id: 'ds-108',
    sku: 'DS-1084432',
    title: 'سرم تخصصی رِزیلیِنس آبرسان و شفاف‌کننده ۵۰ میل',
    brand: 'اورا کازمتیکس',
    brandEn: 'AURA SKINCARE',
    department: 'beauty',
    category: 'مراقبت پوست',
    price: 1640000,
    image: IMAGES.perfume,
    gallery: [IMAGES.perfume],
    imagePosition: 'object-[80%_55%]',
    colors: [{ name: '۵۰ میلی‌لیتر', hex: '#E5D3B8' }],
    sizes: ['۵۰ میل'],
    sizeChartType: 'onesize',
    isNew: true,
    seller: 'دیجی‌استایل',
    rating: 4.8,
    reviewCount: 31,
    fitMatchPercent: 96,
    description:
      'سرم سبک با جذب فوری جهت تقویت سد دفاعی پوست، کاهش کدری و ایجاد لطافت ماندگار در طول روز.',
    material: 'حاوی سرامید، هیالورونیک اسید و ویتامین E',
  },
  {
    id: 'ds-109',
    sku: 'DS-1093005',
    title: 'کیف اداری کلاسیک چرم طبیعی مدل سورن',
    brand: 'نوین چرم',
    brandEn: 'NOVIN LEATHER',
    department: 'men',
    category: 'کیف و اکسسوری مردانه',
    price: 5850000,
    image: IMAGES.leatherBag,
    gallery: [IMAGES.leatherBag],
    imagePosition: 'object-center',
    colors: [
      { name: 'عسلی تیره', hex: '#8A4820' },
      { name: 'مشکی', hex: '#151515' },
    ],
    sizes: ['تک سایز'],
    sizeChartType: 'onesize',
    isDesigner: true,
    seller: 'فروشگاه رسمی نوین چرم',
    rating: 4.8,
    reviewCount: 18,
    fitMatchPercent: 93,
    description:
      'کیف دستی رسمی و اداری دوخته‌شده با دست از چرم طبیعی، مقاوم در برابر خط و خش با طراحی کم‌حجم و کاربردی.',
    material: '۱۰۰٪ چرم طبیعی گاوی و قفل فلزی ضدزنگ',
  },
  {
    id: 'ds-110',
    sku: 'DS-1109921',
    title: 'بارانی میدی سبک بچه‌گانه ضدآب مدل بهار',
    brand: 'سارک',
    brandEn: 'SARAK KIDS',
    department: 'kids',
    category: 'پوشاک بچه‌گانه',
    price: 2390000,
    image: IMAGES.trenchCoat,
    gallery: [IMAGES.trenchCoat],
    imagePosition: 'object-[50%_28%]',
    colors: [{ name: 'بژ کلاسیک', hex: '#D8C7B1' }],
    sizes: ['۶ تا ۸ سال', '۸ تا ۱۰ سال', '۱۰ تا ۱۲ سال'],
    sizeChartType: 'apparel',
    isNew: true,
    seller: 'فروشگاه رسمی سارک',
    rating: 4.7,
    reviewCount: 12,
    fitMatchPercent: 87,
    description:
      'بارانی سبک و نرم برای روزهای بارانی پاییز، دارای آستر نخی ضدتعریق و دکمه‌های باکیفیت.',
    material: 'پنبه کتان نرم ضدآب با آستر ۱۰۰٪ نخ',
  },
];

export function getResolvedSpecs(product: Product): ProductSpec[] {
  if (product.specs && product.specs.length > 0) return product.specs;
  return [
    { label: 'برند', value: `${product.brand} (${product.brandEn})` },
    { label: 'دسته‌بندی', value: product.category },
    { label: 'جنس و متریال', value: product.material },
    { label: 'رنگ‌بندی موجود', value: product.colors.map((c) => c.name).join('، ') },
    { label: 'سایزبندی', value: product.sizes.join(' / ') },
    { label: 'فصل مناسب', value: 'پاییز، زمستان و چهارفصل' },
    { label: 'تضمین اصالت', value: 'ضمانت اصالت و سلامت فیزیکی دیجی‌استایل' },
  ];
}

export function getResolvedReviews(product: Product): ProductReview[] {
  if (product.reviews && product.reviews.length > 0) return product.reviews;
  return [
    {
      id: `${product.id}-r1`,
      author: 'نیلوفر امینی',
      date: '۱۰ آذر ۱۴۰۵',
      rating: 5,
      verifiedBuyer: true,
      fit: 'متناسب با سایز',
      title: 'کیفیت دوخت و جنس بسیار عالی',
      comment: `بسته‌بندی بسیار تمیز و شیک بود. کیفیت ${product.brand} دقیقاً همان‌طور که انتظار داشتم عالی و مطابق تصاویر صفحه محصول است.`,
      helpfulCount: 8,
    },
    {
      id: `${product.id}-r2`,
      author: 'امیرحسین مرادی',
      date: '۲۸ آبان ۱۴۰۵',
      rating: 4,
      verifiedBuyer: true,
      fit: 'متناسب با سایز',
      title: 'ارزش خرید بالا نسبت به قیمت',
      comment:
        'تحویل خیلی سریع انجام شد و از نظر سایزبندی دقیقاً طبق جدول راهنمای سایز اندازه بود. خرید از دیجی‌استایل را پیشنهاد می‌کنم.',
      helpfulCount: 5,
    },
  ];
}

export function getResolvedQuestions(product: Product): ProductQuestion[] {
  if (product.questions && product.questions.length > 0) return product.questions;
  return [
    {
      id: `${product.id}-q1`,
      author: 'مریم صابری',
      question: 'در صورت نامناسب بودن سایز، امکان تعویض یا مرجوعی وجود دارد؟',
      answer:
        'بله، تمامی پوشاک و کفش‌های دیجی‌استایل تا ۱۴ روز پس از تحویل (با حفظ تگ و شرایط اولیه) امکان بازگشت رایگان دارند.',
      answeredBy: 'پشتیبانی دیجی‌استایل',
    },
  ];
}

export const DEPARTMENT_SHOWCASE: Record<DepartmentKey, DepartmentShowcaseItem> = {
  women: {
    department: 'women',
    label: 'زنانه',
    bannerTitle: 'استایل زنانه فصل جدید',
    bannerSubtitle: 'پالتوهای فوتر، ترنچ‌کت‌های کلاسیک و کیف‌های چرم دست‌دوز',
    bannerImage: IMAGES.heroWomen,
    bannerPosition: 'object-[30%_20%]',
    subcategories: [
      {
        title: 'لباس و پالتو زنانه',
        subtitle: 'ترنچ‌کت و فوتر پاییزی',
        image: IMAGES.trenchCoat,
        imagePosition: 'object-top',
        filterCategory: 'پالتو و بارانی',
      },
      {
        title: 'کیف چرم زنانه',
        subtitle: 'دستی، دوشی و روزمره',
        image: IMAGES.leatherBag,
        imagePosition: 'object-center',
        filterCategory: 'کیف زنانه',
      },
      {
        title: 'کفش و کتانی زنانه',
        subtitle: 'رانینگ آدیداس و روزمره',
        image: IMAGES.ultraboostMain,
        imagePosition: 'object-center',
        filterCategory: 'کفش و کتانی',
      },
      {
        title: 'عطر و زیبایی زنانه',
        subtitle: 'رایحه‌های گرم و مراقبت پوست',
        image: IMAGES.perfume,
        imagePosition: 'object-center',
        filterCategory: 'عطر و مراقبت پوست',
      },
    ],
  },
  men: {
    department: 'men',
    label: 'مردانه',
    bannerTitle: 'کالکشن رسمی و اسمارت کژوال مردانه',
    bannerSubtitle: 'پالتوهای پشمی، کفش‌های رانینگ آدیداس و اکسسوری‌های ماندگار',
    bannerImage: IMAGES.heroMen,
    bannerPosition: 'object-[25%_18%]',
    subcategories: [
      {
        title: 'پالتو و کت مردانه',
        subtitle: 'برش‌های استاندارد رسمی',
        image: IMAGES.heroMen,
        imagePosition: 'object-[24%_15%]',
        filterCategory: 'پالتو و کت مردانه',
      },
      {
        title: 'کفش و کتانی مردانه',
        subtitle: 'آدیداس Ultraboost و چرم',
        image: IMAGES.ultraboostMain,
        imagePosition: 'object-center',
        filterCategory: 'کفش و کتانی',
      },
      {
        title: 'کیف اداری و چرم',
        subtitle: 'چرم مشهد و نوین چرم',
        image: IMAGES.leatherBag,
        imagePosition: 'object-center',
        filterCategory: 'کیف و اکسسوری مردانه',
      },
      {
        title: 'عطر و مراقبت مردانه',
        subtitle: 'نت‌های چوبی و کهربا',
        image: IMAGES.perfume,
        imagePosition: 'object-[30%_50%]',
        filterCategory: 'عطر و مراقبت پوست',
      },
    ],
  },
  kids: {
    department: 'kids',
    label: 'بچه‌گانه',
    bannerTitle: 'پوشاک و کفش راحت بچه‌گانه',
    bannerSubtitle: 'پارچه‌های نخی لطیف و کفش‌های ارگونومیک برای کودک و نوجوان',
    bannerImage: IMAGES.sneakers,
    bannerPosition: 'object-center',
    subcategories: [
      {
        title: 'بارانی و لباس فصل',
        subtitle: 'الیاف طبیعی و سبک',
        image: IMAGES.trenchCoat,
        imagePosition: 'object-[50%_28%]',
        filterCategory: 'پوشاک بچه‌گانه',
      },
      {
        title: 'کفش و کتانی کودک',
        subtitle: 'ضدلغزش و تنفس‌پذیر',
        image: IMAGES.sneakers,
        imagePosition: 'object-center',
        filterCategory: 'کفش بچه‌گانه',
      },
      {
        title: 'کیف و کوله مدرسه',
        subtitle: 'سبک و بادوام',
        image: IMAGES.leatherBag,
        imagePosition: 'object-center',
        filterCategory: 'کیف زنانه',
      },
      {
        title: 'مراقبت لطیف پوست',
        subtitle: 'محصولات ملایم و ضدحساسیت',
        image: IMAGES.perfume,
        imagePosition: 'object-right',
        filterCategory: 'مراقبت پوست',
      },
    ],
  },
  beauty: {
    department: 'beauty',
    label: 'زیبایی و سلامت',
    bannerTitle: 'دنیای اصیل عطر و مراقبت از پوست',
    bannerSubtitle: 'سرم‌های تخصصی و ادو پرفیوم‌های منتخب با ضمانت اصالت دیجی‌استایل',
    bannerImage: IMAGES.perfume,
    bannerPosition: 'object-center',
    subcategories: [
      {
        title: 'عطر و ادو پرفیوم',
        subtitle: 'رایحه‌های گرم و پاییزی',
        image: IMAGES.perfume,
        imagePosition: 'object-[25%_55%]',
        filterCategory: 'عطر و مراقبت پوست',
      },
      {
        title: 'سرم و مراقبت پوست',
        subtitle: 'آبرسان و شفاف‌کننده',
        image: IMAGES.perfume,
        imagePosition: 'object-[78%_55%]',
        filterCategory: 'مراقبت پوست',
      },
      {
        title: 'کیف لوازم آرایشی',
        subtitle: 'چرم طبیعی و نظم‌دهنده',
        image: IMAGES.leatherBag,
        imagePosition: 'object-center',
        filterCategory: 'کیف زنانه',
      },
      {
        title: 'ست‌های هدیه ویژه',
        subtitle: 'بسته‌بندی شیک و آماده هدیه',
        image: IMAGES.heroWomen,
        imagePosition: 'object-[28%_22%]',
        filterCategory: 'پالتو و بارانی',
      },
    ],
  },
};

export const POPULAR_BRANDS = [
  { nameFa: 'آدیداس', nameEn: 'ADIDAS', origin: 'آلمان' },
  { nameFa: 'چرم مشهد', nameEn: 'MASHAD LEATHER', origin: 'ایرانی' },
  { nameFa: 'سارک', nameEn: 'SARAK', origin: 'ایرانی' },
  { nameFa: 'درسا', nameEn: 'DORSA', origin: 'ایرانی' },
  { nameFa: 'جوتی جینز', nameEn: 'JOOOTY JEANS', origin: 'بین‌المللی' },
  { nameFa: 'بادی اسپینر', nameEn: 'BODY SPINNER', origin: 'ایرانی' },
  { nameFa: 'نوین چرم', nameEn: 'NOVIN LEATHER', origin: 'ایرانی' },
  { nameFa: 'اورا کازمتیکس', nameEn: 'AURA COSMETICS', origin: 'بین‌المللی' },
];
