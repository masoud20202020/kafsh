import { useState, useMemo, useEffect } from 'react';
import {
  DepartmentKey,
  PRODUCTS,
  Product,
} from './data/catalog';
import { Header } from './components/Header';
import { HeroSlider } from './components/HeroSlider';
import { ShegeftAvizSection } from './components/ShegeftAvizSection';
import { DepartmentShowcase } from './components/DepartmentShowcase';
import { CatalogSection, CatalogSort } from './components/CatalogSection';
import { BrandsAndEditorial } from './components/BrandsAndEditorial';
import { Footer } from './components/Footer';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ProductsPage, ProductsFilterState } from './components/ProductsPage';
import { InfoPages, InfoPageKey } from './components/InfoPages';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { LoginModal } from './components/LoginModal';

const STORAGE_CART_KEY = 'digistyle_cart_v1';
const STORAGE_WISHLIST_KEY = 'digistyle_wishlist_v1';

const INFO_PAGE_KEYS: InfoPageKey[] = [
  'contact',
  'faq',
  'returns',
  'size-guide',
  'about',
  'terms',
];

type AppRoute =
  | { view: 'home' }
  | { view: 'products' }
  | { view: 'product'; productId: string }
  | { view: 'info'; page: InfoPageKey };

const DEFAULT_PLP_FILTERS: ProductsFilterState = {
  department: 'all',
  brands: [],
  categories: [],
  sizes: [],
  onlyDiscounted: false,
  maxPrice: 15000000,
  search: '',
};

function parseRouteFromHash(): AppRoute {
  const hash = window.location.hash;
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
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());

  // Homepage showcase state
  const [activeDepartmentTab, setActiveDepartmentTab] = useState<DepartmentKey>('women');
  const [homeCatalogFilter, setHomeCatalogFilter] = useState<
    DepartmentKey | 'all' | 'sale' | 'designer'
  >('all');
  const [homeSortBy, setHomeSortBy] = useState<CatalogSort>('featured');

  // Dedicated Products Listing Page (PLP) faceted filter state
  const [plpFilters, setPlpFilters] = useState<ProductsFilterState>(DEFAULT_PLP_FILTERS);

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Sync browser Back/Forward with hash routes
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const activeProduct = useMemo(
    () =>
      route.view === 'product'
        ? PRODUCTS.find((p) => p.id === route.productId) || null
        : null,
    [route]
  );

  const navigateHome = () => {
    setRoute({ view: 'home' });
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProductsPage = (partial?: Partial<ProductsFilterState>) => {
    setPlpFilters({ ...DEFAULT_PLP_FILTERS, ...partial });
    setRoute({ view: 'products' });
    window.location.hash = '/products';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProductPage = (product: Product) => {
    setRoute({ view: 'product', productId: product.id });
    window.location.hash = `/product/${encodeURIComponent(product.id)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInfoPage = (page: InfoPageKey) => {
    setRoute({ view: 'info', page });
    window.location.hash = `/${page}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDepartment = (
    dept: DepartmentKey | 'all' | 'sale' | 'designer'
  ) => {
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
    openProductsPage({
      department: 'all',
      brands: [brandName],
    });
  };

  const handleSearchQuery = (query: string) => {
    openProductsPage({
      department: 'all',
      search: query,
    });
  };

  const handleToggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(id);
      showToast(
        exists ? 'از لیست علاقه‌مندی‌ها حذف شد' : 'به لیست علاقه‌مندی‌ها اضافه شد'
      );
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const handleAddToCart = (product: Product, size: string, color: string) => {
    const key = `${product.id}-${size}-${color}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { key, product, size, color, quantity: 1 }];
    });
    showToast(`«${product.title}» به سبد خرید اضافه شد`);
  };

  const handleQuickAdd = (product: Product) => {
    handleAddToCart(
      product,
      product.sizes[0] || 'تک سایز',
      product.colors[0]?.name || ''
    );
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const shegeftProducts = useMemo(
    () => PRODUCTS.filter((p) => p.isShegeftAviz),
    []
  );

  const homeFilteredCatalog = useMemo(() => {
    let list = [...PRODUCTS];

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
  }, [homeCatalogFilter, homeSortBy]);

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const headerActiveNav: DepartmentKey | 'all' | 'sale' | 'designer' =
    route.view === 'products'
      ? plpFilters.department
      : route.view === 'product' && activeProduct
      ? activeProduct.department
      : 'all';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <Header
        cartCount={totalCartItems}
        isLoggedIn={Boolean(userName)}
        userName={userName || undefined}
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
        {route.view === 'product' && activeProduct ? (
          <ProductDetailPage
            product={activeProduct}
            allProducts={PRODUCTS}
            wishlist={wishlist}
            onBackHome={navigateHome}
            onSelectDepartment={(dept) => handleSelectDepartment(dept)}
            onSelectBrand={handleSelectBrand}
            onSelectProduct={openProductPage}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onQuickAdd={handleQuickAdd}
            onOpenCart={() => setCartOpen(true)}
            onNotify={showToast}
          />
        ) : route.view === 'info' ? (
          <InfoPages
            page={route.page}
            onNavigatePage={openInfoPage}
            onBackHome={navigateHome}
            onExploreProducts={() => openProductsPage()}
            onExploreDesigners={() => handleSelectDepartment('designer')}
            onNotify={showToast}
          />
        ) : route.view === 'products' ? (
          <ProductsPage
            products={PRODUCTS}
            filters={plpFilters}
            wishlist={wishlist}
            onChangeFilters={setPlpFilters}
            onResetFilters={() => setPlpFilters(DEFAULT_PLP_FILTERS)}
            onBackHome={navigateHome}
            onOpenProduct={openProductPage}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={handleQuickAdd}
          />
        ) : (
          <>
            <HeroSlider onNavigateFilter={handleSelectDepartment} />

            <ShegeftAvizSection
              products={shegeftProducts}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={openProductPage}
              onQuickAdd={handleQuickAdd}
              onViewAllSale={() => handleSelectDepartment('sale')}
            />

            <DepartmentShowcase
              activeTab={activeDepartmentTab}
              onChangeTab={setActiveDepartmentTab}
              onSelectCategory={handleSelectSubcategory}
            />

            <CatalogSection
              products={homeFilteredCatalog}
              activeFilter={homeCatalogFilter}
              activeBrand={null}
              activeCategoryLabel={null}
              searchQuery=""
              sortBy={homeSortBy}
              wishlist={wishlist}
              onChangeFilter={setHomeCatalogFilter}
              onChangeSort={setHomeSortBy}
              onClearAllFilters={() => setHomeCatalogFilter('all')}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={openProductPage}
              onQuickAdd={handleQuickAdd}
              onViewAllProducts={() => openProductsPage({ department: homeCatalogFilter })}
            />

            <BrandsAndEditorial
              activeBrand={null}
              onSelectBrand={handleSelectBrand}
              onExploreDesigners={() => handleSelectDepartment('designer')}
            />
          </>
        )}
      </main>

      <Footer
        onSelectDepartment={handleSelectDepartment}
        onSelectInfoPage={openInfoPage}
      />

      {/* Interactive Drawers & Modals */}
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
      />

      <SearchModal
        isOpen={searchOpen}
        products={PRODUCTS}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={openProductPage}
        onApplySearch={handleSearchQuery}
      />

      <LoginModal
        isOpen={loginOpen}
        isLoggedIn={Boolean(userName)}
        userName={userName || undefined}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(name) => {
          setUserName(name);
          showToast(`${name} عزیز، خوش آمدید`);
        }}
        onLogout={() => {
          setUserName(null);
          showToast('از حساب کاربری خارج شدید');
        }}
      />

      {/* Subtle Non-Intrusive Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#111111] text-white px-5 py-3 text-[13px] font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
