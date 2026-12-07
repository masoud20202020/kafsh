import { ChevronLeft, Truck, ShieldCheck, RotateCcw } from 'lucide-react';
import { IMAGES, POPULAR_BRANDS } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface BrandsAndEditorialProps {
  activeBrand: string | null;
  onSelectBrand: (brandName: string) => void;
  onExploreDesigners: () => void;
  brands?: { nameFa: string; nameEn: string; origin: string }[];
}

const SERVICE_PILLARS = [
  {
    icon: Truck,
    title: 'تحویل سریع و آسان',
    subtitle: 'ارسال اکسپرس در تهران و ارسال پیشتاز به سراسر ایران',
  },
  {
    icon: ShieldCheck,
    title: 'ضمانت اصل بودن کالا',
    subtitle: 'تضمین اصالت تمامی برندهای ایرانی و بین‌المللی',
  },
  {
    icon: RotateCcw,
    title: '۱۴ روز ضمانت بازگشت کالا',
    subtitle: 'امکان تعویض سایز و بازگشت آسان بدون دغدغه',
  },
];

export function BrandsAndEditorial({
  activeBrand,
  onSelectBrand,
  onExploreDesigners,
  brands,
}: BrandsAndEditorialProps) {
  const brandList = brands && brands.length > 0 ? brands : POPULAR_BRANDS;
  return (
    <>
      {/* Popular Partner Brands Strip */}
      <section
        aria-labelledby="brands-heading"
        className="py-14 lg:py-16 bg-[#FAFAFA] border-t border-[#EFEFEF]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-[12px] text-[#777777] mb-1">همکاران رسمی دیجی‌استایل</p>
              <h2
                id="brands-heading"
                className="text-[22px] sm:text-[26px] font-extrabold text-[#111111]"
              >
                محبوب‌ترین برندها
              </h2>
            </div>
            <span className="text-[12px] text-[#666666] hidden sm:inline">
              برای مشاهده محصولات هر برند روی آن کلیک کنید
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {brandList.map((brand) => {
              const isSelected = activeBrand === brand.nameFa;
              return (
                <button
                  key={brand.nameEn || brand.nameFa}
                  type="button"
                  onClick={() => onSelectBrand(brand.nameFa)}
                  className={`p-5 sm:p-6 bg-white border text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#EAEAEA] hover:border-[#111111] text-[#111111]'
                  }`}
                >
                  <p
                    className={`font-latin text-[13px] sm:text-[14px] font-bold tracking-[0.16em] uppercase ${
                      isSelected ? 'text-white' : 'text-[#111111]'
                    }`}
                    dir="ltr"
                  >
                    {brand.nameEn}
                  </p>
                  <p
                    className={`text-[12px] mt-1.5 ${
                      isSelected ? 'text-white/80' : 'text-[#707070]'
                    }`}
                  >
                    {brand.nameFa} · {brand.origin}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Iranian Designers House — Editorial Asymmetric Spotlight */}
      <section
        aria-labelledby="designers-heading"
        className="py-14 lg:py-20 bg-white border-t border-[#EFEFEF]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#EAEAEA] bg-[#FAFAFA]">
            <div className="lg:col-span-5 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
              <p className="text-[12px] font-semibold text-[#F04D7D]">
                ویژه دیجی‌استایل
              </p>
              <h2
                id="designers-heading"
                className="text-[26px] sm:text-[34px] font-extrabold text-[#111111] leading-[1.3] [text-wrap:balance]"
              >
                خانه طراحان ایرانی
              </h2>
              <p className="text-[15px] text-[#4A4A4A] leading-[1.85]">
                مجموعه‌ای دست‌چین‌شده از آثار طراحان مستقل و خانه‌های مد معاصر ایران؛ با تمرکز بر دوخت دقیق، چرم طبیعی و الیاف ماندگار برای استایل شخصی شما.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onExploreDesigners}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#F04D7D] transition-colors cursor-pointer"
                >
                  <span>مشاهده کالکشن طراحان</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 min-h-[300px] lg:min-h-[420px]">
              <div className="h-full overflow-hidden bg-[#F1F0EE]">
                <SafeImage
                  src={IMAGES.trenchCoat}
                  alt="کالکشن پالتو و بارانی طراحان ایرانی"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="h-full overflow-hidden bg-[#ECEBE8]">
                <SafeImage
                  src={IMAGES.leatherBag}
                  alt="کیف چرم دست‌دوز ایرانی"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic Digistyle 3-Pillar Service Guarantees */}
      <section
        aria-label="مزیت‌های خرید از دیجی‌استایل"
        className="py-12 bg-white border-t border-[#EAEAEA]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#EFEFEF]">
            {SERVICE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col items-center text-center pt-6 first:pt-0 md:pt-0 md:px-6"
                >
                  <Icon className="w-9 h-9 text-[#111111] stroke-[1.35] mb-3.5" />
                  <h3 className="text-[15px] font-bold text-[#111111] mb-1">
                    {pillar.title}
                  </h3>
                  <p className="text-[13px] text-[#666666] leading-relaxed">
                    {pillar.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
