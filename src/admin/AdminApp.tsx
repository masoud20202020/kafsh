import { useState } from 'react';
import { AdminAuthProvider, can, useAdminAuth } from './AdminAuthContext';
import { AdminShell } from './AdminShell';
import { DashboardSection } from './sections/DashboardSection';
import { OrdersSection } from './sections/OrdersSection';
import { ProductsSection } from './sections/ProductsSection';
import { BrandsSection, CategoriesSection } from './sections/TaxonomySections';
import { CouponsSection, CustomersSection } from './sections/CustomersSection';
import { ReviewsSection } from './sections/ReviewsSection';
import { ContentSection } from './sections/ContentSection';
import { AdminsSection, SettingsSection } from './sections/SettingsSections';
import { Card } from './ui';

export interface AdminAppProps {
  section: string;
  onNavigate: (section: string) => void;
  onExit: () => void;
}

const SECTION_TITLES: Record<string, string> = {
  dashboard: 'داشبورد',
  orders: 'سفارش‌ها',
  products: 'محصولات',
  categories: 'دسته‌بندی‌ها',
  brands: 'برندها',
  customers: 'مشتریان',
  coupons: 'کدهای تخفیف',
  reviews: 'نظرات و پرسش‌ها',
  content: 'محتوا و بنرها',
  settings: 'تنظیمات',
  admins: 'مدیران',
};

export function AdminApp(props: AdminAppProps) {
  return (
    <AdminAuthProvider>
      <AdminInner {...props} />
    </AdminAuthProvider>
  );
}

function AdminInner({ section, onNavigate, onExit }: AdminAppProps) {
  const { admin } = useAdminAuth();
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);

  const openOrder = (id: string) => {
    setOpenOrderId(id);
    onNavigate('orders');
  };

  const render = () => {
    switch (section) {
      case 'orders':
        return (
          <OrdersSection
            openOrderId={openOrderId || undefined}
            onOpenOrder={setOpenOrderId}
            onCloseOrder={() => setOpenOrderId(null)}
          />
        );
      case 'products':
        return <ProductsSection />;
      case 'categories':
        return <CategoriesSection />;
      case 'brands':
        return <BrandsSection />;
      case 'customers':
        return <CustomersSection openOrder={openOrder} />;
      case 'coupons':
        return can(admin?.role, 'admin') ? <CouponsSection /> : <NoAccess required="مدیر" />;
      case 'reviews':
        return <ReviewsSection />;
      case 'content':
        return can(admin?.role, 'admin') ? <ContentSection /> : <NoAccess required="مدیر" />;
      case 'settings':
        return can(admin?.role, 'admin') ? <SettingsSection /> : <NoAccess required="مدیر" />;
      case 'admins':
        return can(admin?.role, 'owner') ? <AdminsSection /> : <NoAccess required="مالک" />;
      case 'dashboard':
      default:
        return <DashboardSection onNavigate={onNavigate} onOpenOrder={openOrder} />;
    }
  };

  return (
    <AdminShell section={section} onNavigate={onNavigate} onExit={onExit} title={SECTION_TITLES[section] || 'پنل مدیریت'}>
      {render()}
    </AdminShell>
  );
}

function NoAccess({ required }: { required: string }) {
  return (
    <Card>
      <div className="p-10 text-center space-y-2">
        <p className="text-[14px] font-bold text-[#111111]">دسترسی محدود</p>
        <p className="text-[12px] text-[#777777]">
          برای مشاهده این بخش به سطح دسترسی «{required}» نیاز دارید. با مالک سیستم تماس بگیرید.
        </p>
      </div>
    </Card>
  );
}
