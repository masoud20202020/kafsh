import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import {
  ApiAddress,
  ApiBrand,
  ApiCategory,
  ApiCustomer,
  ApiDepartment,
  ApiProduct,
  ApiSettings,
  ApiSlide,
  api,
  tokenStore,
} from '../lib/api';

export interface CartLine {
  key: string;
  product: ApiProduct;
  size: string;
  color: string;
  quantity: number;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  // catalog
  products: ApiProduct[];
  brands: ApiBrand[];
  categories: ApiCategory[];
  departments: ApiDepartment[];
  slides: ApiSlide[];
  settings: ApiSettings | null;
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  productsById: Map<string, ApiProduct>;
  // cart
  cart: CartLine[];
  cartCount: number;
  addToCart: (product: ApiProduct, size: string, color: string, quantity?: number) => void;
  updateQuantity: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  // wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  // auth
  customer: ApiCustomer | null;
  authLoading: boolean;
  requestOtp: (phone: string) => Promise<{ devCode?: string }>;
  verifyOtp: (payload: { phone: string; code: string; name?: string }) => Promise<ApiCustomer>;
  logout: () => Promise<void>;
  refreshCustomer: () => Promise<void>;
  addresses: ApiAddress[];
  refreshAddresses: () => Promise<void>;
  // ui
  toasts: ToastState[];
  notify: (message: string, tone?: ToastState['tone']) => void;
  dismissToast: (id: number) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'kf_cart_v2';
const GUEST_WISHLIST_KEY = 'kf_wishlist_v2';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [brands, setBrands] = useState<ApiBrand[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [slides, setSlides] = useState<ApiSlide[]>([]);
  const [settings, setSettings] = useState<ApiSettings | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartLine[]>(() => readJson<CartLine[]>(GUEST_CART_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readJson<string[]>(GUEST_WISHLIST_KEY, []));

  const [customer, setCustomer] = useState<ApiCustomer | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [addresses, setAddresses] = useState<ApiAddress[]>([]);

  const [toasts, setToasts] = useState<ToastState[]>([]);
  const toastId = useRef(0);

  const notify = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!toasts.length) return;
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  /* ----------------------------- catalog ----------------------------- */

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [home, brandList, categoryList, departmentList] = await Promise.all([
        api.get<{
          slides: ApiSlide[];
          shegeftAviz: ApiProduct[];
          newest: ApiProduct[];
          designer: ApiProduct[];
          brands: ApiBrand[];
          banners: unknown[];
          settings: ApiSettings;
        }>('/content/home'),
        api.get<ApiBrand[]>('/brands'),
        api.get<ApiCategory[]>('/categories'),
        api.get<ApiDepartment[]>('/departments'),
      ]);
      const productList = await api.get<ApiProduct[]>('/products', { limit: 100, sortBy: 'featured' });
      setProducts(productList.data);
      setSlides(home.data.slides || []);
      setBrands(brandList.data.length ? brandList.data : home.data.brands || []);
      setCategories(categoryList.data);
      setDepartments(departmentList.data);
      setSettings(home.data.settings);
      setCatalogError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'خطا در دریافت اطلاعات فروشگاه';
      setCatalogError(message);
      notify(message, 'error');
    } finally {
      setCatalogLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const productsById = useMemo(() => {
    const map = new Map<string, ApiProduct>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  /* ------------------------------ auth ------------------------------- */

  const refreshCustomer = useCallback(async () => {
    if (!tokenStore.get('customer')) {
      setCustomer(null);
      setAuthLoading(false);
      return;
    }
    try {
      const res = await api.get<ApiCustomer | null>('/auth/me');
      setCustomer(res.data);
      if (!res.data) tokenStore.clear('customer');
    } catch {
      setCustomer(null);
      tokenStore.clear('customer');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCustomer();
  }, [refreshCustomer]);

  const refreshAddresses = useCallback(async () => {
    if (!tokenStore.get('customer')) {
      setAddresses([]);
      return;
    }
    try {
      const res = await api.get<ApiAddress[]>('/account/addresses');
      setAddresses(res.data);
    } catch {
      setAddresses([]);
    }
  }, []);

  useEffect(() => {
    if (customer) void refreshAddresses();
    else setAddresses([]);
  }, [customer, refreshAddresses]);

  // Sync server-side wishlist whenever a customer logs in
  useEffect(() => {
    if (!customer) return;
    api
      .get<ApiProduct[]>('/account/wishlist')
      .then((res) => {
        const serverIds = res.data.map((p) => p.id);
        setWishlist((local) => Array.from(new Set([...serverIds, ...local])));
      })
      .catch(() => undefined);
  }, [customer]);

  const requestOtp = useCallback(async (phone: string) => {
    const res = await api.post<{ sent: boolean; devCode?: string }>('/auth/otp/request', { phone });
    return { devCode: res.data.devCode };
  }, []);

  const verifyOtp = useCallback<StoreContextValue['verifyOtp']>(
    async ({ phone, code, name }) => {
      const res = await api.post<{ token: string; customer: ApiCustomer }>('/auth/otp/verify', {
        phone,
        code,
        name,
      });
      tokenStore.set('customer', res.data.token);
      setCustomer(res.data.customer);
      notify(`${res.data.customer.fullName || 'کاربر'} عزیز، خوش آمدید`, 'success');
      return res.data.customer;
    },
    [notify]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    tokenStore.clear('customer');
    setCustomer(null);
    setAddresses([]);
    notify('از حساب کاربری خارج شدید');
  }, [notify]);

  /* ------------------------------ cart ------------------------------- */

  useEffect(() => {
    writeJson(GUEST_CART_KEY, cart);
  }, [cart]);

  useEffect(() => {
    writeJson(GUEST_WISHLIST_KEY, wishlist);
  }, [wishlist]);

  const addToCart = useCallback<StoreContextValue['addToCart']>(
    (product, size, color, quantity = 1) => {
      const key = `${product.id}-${size}-${color}`;
      setCart((prev) => {
        const existing = prev.find((line) => line.key === key);
        if (existing) {
          return prev.map((line) =>
            line.key === key ? { ...line, quantity: Math.min(20, line.quantity + quantity) } : line
          );
        }
        return [...prev, { key, product, size, color, quantity }];
      });
      notify(`«${product.title}» به سبد خرید اضافه شد`, 'success');
    },
    [notify]
  );

  const updateQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) => (line.key === key ? { ...line, quantity: line.quantity + delta } : line))
        .filter((line) => line.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((line) => line.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (tokenStore.get('customer')) {
          const call = exists
            ? api.del(`/account/wishlist/${productId}`)
            : api.post(`/account/wishlist/${productId}`);
          call.catch(() => undefined);
        }
        notify(exists ? 'از لیست علاقه‌مندی‌ها حذف شد' : 'به لیست علاقه‌مندی‌ها اضافه شد');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [notify]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, line) => sum + line.quantity, 0), [cart]);

  const value: StoreContextValue = {
    products,
    brands,
    categories,
    departments,
    slides,
    settings,
    catalogLoading,
    catalogError,
    refreshCatalog,
    productsById,
    cart,
    cartCount,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    isWishlisted,
    customer,
    authLoading,
    requestOtp,
    verifyOtp,
    logout,
    refreshCustomer,
    addresses,
    refreshAddresses,
    toasts,
    notify,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
