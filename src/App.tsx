import { useState, useMemo, useEffect } from 'react';
import {
  DepartmentKey,
  PRODUCTS,
  Product,
} from './data/catalog';
import { Header } from './components/Header';
import { HeroSlider } from './components/HeroSlider';
import { ShegeftAvizSection } from './components/ShegeftAvizSection';
import { DepartmentShowcase, DepartmentShowcaseView } from './components/DepartmentShowcase';
import { CatalogSection, CatalogSort } from './components/CatalogSection';
import { BrandsAndEditorial } from './components/BrandsAndEditorial';
import { Footer } from './components/Footer';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ProductsFacets, ProductsPage, ProductsFilterState } from './components/ProductsPage';
import { InfoPages, InfoPageKey } from './components/InfoPages';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { LoginModal } from './components/LoginModal';
import { AccountApp } from './account/AccountApp';
import { AdminApp } from './admin/AdminApp';
import { StoreProvider, useStore } from './store/StoreContext';
import { ProductPageSkeleton } from './components/ProductPageSkeleton';
import { toProduct, toProducts } from './lib/adapters';
import { ApiProduct, api } from './lib/api';

const INFO_PAGE_KEYS: InfoPageKey[] = [
  'contact',
  'faq',
  'returns',
  'size-guide',
  'about',
  'terms',
];

type AccountSection = 'dashboard' | 'orders' | 'wishlist' | 'addresses' | 'profile';

type AppRoute =
  | { view: 'home' }
  | { view: 'products' }
  | { view: 'product'; productId: string }
  | { view: 'info'; page: InfoPageKey }
  | { view: 'account'; section: AccountSection; orderId?: string }
  | { view: 'admin'; section: string };

const DEFAULT_PLP_FILTERS: ProductsFilterState = {
  department: 'all',
  brands: [],
  categories: [],
  sizes: [],
  onlyDiscounted: false,
  maxPrice: 15000000,
  search: '',
};

const ACCOUNT_SECTIONS: AccountSection[] = ['dashboard', 'orders', 'wishlist', 'addresses', 'profile'];

const ADMIN_SECTIONS = [
  'dashboard',
  'orders',
  'products',
  'categories',
  'brands',
  'customers',
  'coupons',
  'reviews',
  'content',
  'settings',
  'admins',
];

function parseRouteFromHash(): AppRoute {
  const hash = window.location.hash;

  const adminMatch = hash.match(/^#\/admin\/?([^/?#]*)/);
  if (adminMatch) {
    const section = adminMatch[1] && ADMIN_SECTIONS.includes(adminMatch[1]) ? adminMatch[1] : 'dashboard';
    return { view: 'admin', section };
  }

  const accountMatch = hash.match(/^#\/account\/?([^/?#]*)/);
  if (accountMatch) {
    return { view: 'account', section: 'dashboard' };
  }

  const prodMatch = hash.match(/^#\/product\/([^/?#]+)/);
  if (prodMatch) {
    return { view: 'product', productId: decodeURIComponent(prodMatch[1]) };
  }
  if (hash.startsWith('#/products')) {
    return { view: 'products' };
  }
  const infoMatch = hash.match(/^#\/([^/?#]+)/);
  if (infoMatch && INFO_PAGE_KEYS.includes(infoMatch[1] as InfoPageKey)) {
    return { view: 'info', page: infoMatch[1] as InfoPageKey };
  }
  return { view: 'home' };
}

export default function App() {
  return (
    <StoreProvider>
      <Storefront />
    </StoreProvider>
  );
}

function Storefront() {
  const store = useStore();
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());

  const [activeDepartmentTab, setActiveDepartmentTab] = useState<DepartmentKey>('women');
  const [homeCatalogFilter, setHomeCatalogFilter] = useState<
    DepartmentKey | 'all' | 'sale' | 'designer'
  >('all');
  const [homeSortBy, setHomeSortBy] = useState<CatalogSort>('featured');

  const [plpFilters, setPlpFilters] = useState<ProductsFilterState>(DEFAULT_PLP_FILTERS);
  const [plpResults, setPlpResults] = useState<ApiProduct[]>([]);
  const [plpMeta, setPlpMeta] = useState<{
    total: number;
    facets?: ProductsFacets;
  }>({ total: 0 });
  const [plpLoading, setPlpLoading] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailApiProduct, setDetailApiProduct] = useState<ApiProduct | null>(null);

  /* ------------------------------ routing ------------------------------ */

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash();
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (hash: string) => {
    window.location.hash = hash;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = () => {
    setRoute({ view: 'home' });
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProductsPage = (partial?: Partial<ProductsFilterState>) => {
    setPlpFilters({ ...DEFAULT_PLP_FILTERS, ...partial });
    navigate('/products');
  };

  const openProductPage = (product: Product | ApiProduct) => {
    navigate(`/product/${encodeURIComponent(product.id)}`);
  };

  const openInfoPage = (page: InfoPageKey) => navigate(`/${page}`);

  const openAccount = (section: AccountSection = 'dashboard', orderId?: string) => {
    if (!store.customer) {
      setLoginOpen(true);
      return;
    }
    navigate(`/account/${section}`);
  };

  /* ---------------------------- PLP fetching --------------------------- */

  useEffect(() => {
    if (route.view !== 'products') return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPlpLoading(true);
      try {
        const res = await api.get<ApiProduct[]>('/products', {
          department: plpFilters.department,
          brands: plpFilters.brands.join(','),
          categories: plpFilters.categories.join(','),
          sizes: plpFilters.sizes.join(','),
          onlyDiscounted: plpFilters.onlyDiscounted,
          maxPrice: plpFilters.maxPrice < DEFAULT_PLP_FILTERS.maxPrice ? plpFilters.maxPrice : undefined,
          search: plpFilters.search,
          limit: 60,
        });
        if (cancelled) return;
        setPlpResults(res.data);
        setPlpMeta({ total: res.meta?.total ?? res.data.length, facets: res.meta?.facets as ProductsFacets });
      } catch {
        if (!cancelled) {
          setPlpResults([]);
          setPlpMeta({ total: 0 });
        }
      } finally {
        if (!cancelled) setPlpLoading(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    route.view,
    plpFilters.department,
    plpFilters.brands.join(','),
    plpFilters.categories.join(','),
    plpFilters.sizes.join(','),
    plpFilters.onlyDiscounted,
    plpFilters.maxPrice,
    plpFilters.search,
    store.products,
  ]);

  /* --------------------------- product detail -------------------------- */

  useEffect(() => {
    if (route.view !== 'product') {
      setDetailProduct(null);
      setDetailApiProduct(null);
      return;
    }
    let cancelled = false;
    const local = store.products.find((p) => p.id === route.productId);
    if (local) {
      setDetailProduct(toProduct(local));
      setDetailApiProduct(local);
    }
    api
      .get<ApiProduct>(`/products/${encodeURIComponent(route.productId)}`)
      .then((res) => {
        if (cancelled) return;
        setDetailProduct(toProduct(res.data));
        setDetailApiProduct(res.data);
      })
      .catch(() => {
        /* keep the cached copy */
      });
    return () => {
      cancelled = true;
    };
  }, [route, store.products]);

  /* --------------------------- cart mapping ---------------------------- */

  const cartItems: CartItem[] = useMemo(
    () =>
      store.cart.map((line) => ({
        key: line.key,
        product: toProduct(line.product),
        size: line.size,
        color: line.color,
        quantity: line.quantity,
      })),
    [store.cart]
  );

  /* ---------------------------- home sections -------------------------- */

  const catalogProducts: Product[] = useMemo(() => {
    if (!store.products.length) return PRODUCTS;
    return toProducts(store.products);
  }, [store.products]);

  const shegeftProducts = useMemo(
    () => catalogProducts.filter((p) => p.isShegeftAviz).slice(0, 8),
    [catalogProducts]
  );

  const homeFilteredCatalog = useMemo(() => {
    let list = [...catalogProducts];

    if (homeCatalogFilter === 'sale') {
      list = list.filter((p) => Boolean(p.discountPercent));
    } else if (homeCatalogFilter === 'designer') {
      list = list.filter((p) => Boolean(p.isDesigner));
    } else if (homeCatalogFilter !== 'all') {
      list = list.filter((p) => p.department === homeCatalogFilter);
    }

    if (homeSortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (homeSortBy === 'discount') {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (homeSortBy === 'newest') {
      list.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    }

    return list;
  }, [catalogProducts, homeCatalogFilter, homeSortBy]);

  const showcaseDepartments = useMemo<Partial<Record<DepartmentKey, DepartmentShowcaseView>>>(() => {
    const result: Partial<Record<DepartmentKey, DepartmentShowcaseView>> = {};
    (['women', 'men', 'kids', 'beauty'] as DepartmentKey[]).forEach((key) => {
      const categories = store.categories.filter((c) => c.departmentId === key);
      if (!categories.length) return;
      result[key] = {
        department: key,
        label: key === 'women' ? 'زنانه' : key === 'men' ? 'مردانه' : key === 'kids' ? 'بچه‌گانه' : 'زیبایی و سلامت',
        bannerTitle: categories[0]?.subtitle ? `کالکشن ${categories[0].title}` : 'کالکشن فصل جدید',
        bannerSubtitle: 'انتخاب‌شده از میان برندهای منتخب دیجی‌استایل',
        bannerImage: categories[0]?.image || '',
        subcategories: categories.slice(0, 4).map((c) => ({
          title: c.title,
          subtitle: c.subtitle,
          image: c.image,
          imagePosition: c.imagePosition,
          filterCategory: c.filterCategory,
        })),
      };
    });
    return result;
  }, [store.categories]);

  const headerMenus = useMemo(() => {
    const list = store.departments || [];
    if (!list.length) return undefined;
    const menus: Record<
      string,
      {
        label: string;
        department: string;
        columns: { heading: string; items: { label: string; query: string }[] }[];
        featured: { title: string; subtitle: string; image: string; cta: string };
      }
    > = {};
    list.forEach((dept) => {
      if (!dept.megaMenu?.length) return;
      menus[dept.id] = {
        label: dept.nameFa,
        department: dept.id,
        columns: dept.megaMenu,
        featured: dept.featured || { title: '', subtitle: '', image: '', cta: 'مشاهده همه' },
      };
    });
    return Object.keys(menus).length ? menus : undefined;
  }, [store.departments]);

  const handleSelectDepartment = (dept: DepartmentKey | 'all' | 'sale' | 'designer') => {
    if (dept === 'all') {
      navigateHome();
      return;
    }
    if (dept === 'women' || dept === 'men' || dept === 'kids' || dept === 'beauty') {
      setActiveDepartmentTab(dept);
    }
    openProductsPage({
      department: dept,
      onlyDiscounted: dept === 'sale',
    });
  };

  const handleSelectSubcategory = (dept: DepartmentKey, category?: string) => {
    setActiveDepartmentTab(dept);
    openProductsPage({
      department: dept,
      categories: category ? [category] : [],
    });
  };

  const handleSelectBrand = (brandName: string) => {
    openProductsPage({ department: 'all', brands: [brandName] });
  };

  const handleSearchQuery = (query: string) => {
    openProductsPage({ department: 'all', search: query });
  };

  const headerActiveNav: DepartmentKey | 'all' | 'sale' | 'designer' =
    route.view === 'products'
      ? plpFilters.department
      : route.view === 'product' && detailProduct
      ? detailProduct.department
      : 'all';

  const adminRoute = route.view === 'admin';

  /* ------------------------------ admin -------------------------------- */

  if (adminRoute) {
    return (
      <AdminApp
        section={route.section}
        onNavigate={(section) => navigate(`/admin/${section}`)}
        onExit={() => navigateHome()}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <Header
        menus={headerMenus}
        announcement={store.settings?.announcement}
        cartCount={store.cartCount}
        isLoggedIn={Boolean(store.customer)}
        userName={store.customer?.fullName}
        activeNav={headerActiveNav}
        onSelectDepartment={handleSelectDepartment}
        onSelectInfoPage={openInfoPage}
        onOpenAllProducts={() => openProductsPage()}
        onSearchQuery={handleSearchQuery}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <main className="flex-1">
        {route.view === 'account' ? (
          <AccountApp
            section={route.section}
            orderId={route.orderId}
            onNavigate={(section) => navigate(`/account/${section}`)}
            onBackHome={navigateHome}
            onOpenProduct={openProductPage}
          />
        ) : route.view === 'product' ? (
          detailProduct ? (
          <ProductDetailPage
            product={detailProduct}
            allProducts={catalogProducts}
            wishlist={store.wishlist}
            onBackHome={navigateHome}
            onSelectDepartment={(dept) => handleSelectDepartment(dept)}
            onSelectBrand={handleSelectBrand}
            onSelectProduct={openProductPage}
            onToggleWishlist={store.toggleWishlist}
            onAddToCart={(product, size, color) => {
              const apiProduct = store.productsById.get(product.id) || detailApiProduct;
              if (apiProduct) store.addToCart(apiProduct, size, color);
              else store.notify('اطلاعات این محصول در حال به‌روزرسانی است', 'error');
            }}
            onQuickAdd={(product) => {
              const apiProduct = store.productsById.get(product.id) || detailApiProduct;
              if (apiProduct)
                store.addToCart(apiProduct, apiProduct.sizes[0] || 'تک‌سایز', apiProduct.colors[0]?.name || '');
            }}
            onOpenCart={() => setCartOpen(true)}
            onNotify={store.notify}
          />
          ) : (
            <ProductPageSkeleton />
          )
        ) : route.view === 'info' ? (
          <InfoPages
            page={route.page}
            onNavigatePage={openInfoPage}
            onBackHome={navigateHome}
            onExploreProducts={() => openProductsPage()}
            onExploreDesigners={() => handleSelectDepartment('designer')}
            onNotify={store.notify}
          />
        ) : route.view === 'products' ? (
          <ProductsPage
            products={toProducts(plpResults)}
            facets={plpMeta.facets}
            loading={plpLoading}
            totalCount={plpMeta.total}
            filters={plpFilters}
            wishlist={store.wishlist}
            onChangeFilters={setPlpFilters}
            onResetFilters={() => setPlpFilters(DEFAULT_PLP_FILTERS)}
            onBackHome={navigateHome}
            onOpenProduct={openProductPage}
            onToggleWishlist={store.toggleWishlist}
            onQuickAdd={(product) => {
              const apiProduct = store.productsById.get(product.id);
              if (apiProduct)
                store.addToCart(apiProduct, apiProduct.sizes[0] || 'تک‌سایز', apiProduct.colors[0]?.name || '');
            }}
          />
        ) : (
          <>
            <HeroSlider
              onNavigateFilter={handleSelectDepartment}
              slides={store.slides.map((slide) => ({
                ...slide,
                filterDepartment: slide.filterDepartment as DepartmentKey | 'all' | 'sale' | 'designer',
              }))}
            />

            {store.catalogLoading && store.products.length === 0 ? (
              <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center text-[13px] text-[#777777]">
                در حال دریافت محصولات از سرور…
              </div>
            ) : (
              <>
                <ShegeftAvizSection
                  products={shegeftProducts}
                  wishlist={store.wishlist}
                  onToggleWishlist={store.toggleWishlist}
                  onOpenProduct={openProductPage}
                  onQuickAdd={(product) => {
                    const apiProduct = store.productsById.get(product.id);
                    if (apiProduct)
                      store.addToCart(
                        apiProduct,
                        apiProduct.sizes[0] || 'تک‌سایز',
                        apiProduct.colors[0]?.name || ''
                      );
                  }}
                  onViewAllSale={() => handleSelectDepartment('sale')}
                />

                <DepartmentShowcase
                  activeTab={activeDepartmentTab}
                  onChangeTab={setActiveDepartmentTab}
                  onSelectCategory={handleSelectSubcategory}
                  departments={showcaseDepartments}
                />

                <CatalogSection
                  products={homeFilteredCatalog}
                  activeFilter={homeCatalogFilter}
                  activeBrand={null}
                  activeCategoryLabel={null}
                  searchQuery=""
                  sortBy={homeSortBy}
                  wishlist={store.wishlist}
                  onChangeFilter={setHomeCatalogFilter}
                  onChangeSort={setHomeSortBy}
                  onClearAllFilters={() => setHomeCatalogFilter('all')}
                  onToggleWishlist={store.toggleWishlist}
                  onOpenProduct={openProductPage}
                  onQuickAdd={(product) => {
                    const apiProduct = store.productsById.get(product.id);
                    if (apiProduct)
                      store.addToCart(
                        apiProduct,
                        apiProduct.sizes[0] || 'تک‌سایز',
                        apiProduct.colors[0]?.name || ''
                      );
                  }}
                  onViewAllProducts={() => openProductsPage({ department: homeCatalogFilter })}
                />

                <BrandsAndEditorial
                  activeBrand={null}
                  onSelectBrand={handleSelectBrand}
                  onExploreDesigners={() => handleSelectDepartment('designer')}
                  brands={store.brands}
                />
              </>
            )}
          </>
        )}
      </main>

      <Footer onSelectDepartment={handleSelectDepartment} onSelectInfoPage={openInfoPage} />

      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={store.updateQuantity}
        onRemoveItem={store.removeFromCart}
        onClearCart={store.clearCart}
        onOrderPlaced={() => navigate('/account/orders')}
      />

      <SearchModal
        isOpen={searchOpen}
        products={catalogProducts}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={openProductPage}
        onApplySearch={handleSearchQuery}
      />

      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onGoToAccount={() => navigate('/account/dashboard')}
      />

      {/* Toast stack */}
      <div className="fixed bottom-20 lg:bottom-6 right-6 z-[60] flex flex-col gap-2 max-w-[320px]">
        {store.toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => store.dismissToast(toast.id)}
            role="status"
            aria-live="polite"
            className={`text-right px-5 py-3 text-[13px] font-medium shadow-lg text-white ${
              toast.tone === 'error'
                ? 'bg-[#C0264E]'
                : toast.tone === 'success'
                ? 'bg-[#1F6B3B]'
                : 'bg-[#111111]'
            }`}
          >
            {toast.message}
          </button>
        ))}
      </div>
    </div>
  );
}

