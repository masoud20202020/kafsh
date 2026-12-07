/**
 * One-off generator: converts the existing static frontend catalog
 * (src/data/catalog.ts) into a JSON seed for the SQLite backend so the
 * storefront keeps its exact original content.
 *
 * Usage: node scripts/generate-catalog-seed.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const tmp = path.resolve('.tmp-catalog.mjs');
await build({
  entryPoints: ['src/data/catalog.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmp,
  logLevel: 'silent',
});

const catalog = await import(`${tmp}?t=${Date.now()}`);
fs.rmSync(tmp, { force: true });

const buildBrand = (nameFa, nameEn, origin) => ({
  id: nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  nameFa,
  nameEn,
  origin,
});

const brands = [];
const brandByName = new Map();
const ensureBrand = (nameFa, nameEn, origin = 'ایرانی', isFeatured = false) => {
  const key = nameFa.trim();
  if (brandByName.has(key)) return brandByName.get(key).id;
  const brand = buildBrand(key, nameEn || key, origin);
  brand.isFeatured = isFeatured;
  brands.push(brand);
  brandByName.set(key, brand);
  return brand.id;
};

// Brands already referenced across the catalog
const BRAND_META = {
  'آدیداس': ['ADIDAS', 'آلمان'],
  'چرم مشهد': ['MASHAD LEATHER', 'ایرانی'],
  'سارک': ['SARAK', 'ایرانی'],
  'درسا': ['DORSA', 'ایرانی'],
  'جوتی جینز': ['JOOOTY JEANS', 'بین‌المللی'],
  'بادی اسپینر': ['BODY SPINNER', 'ایرانی'],
  'نوین چرم': ['NOVIN LEATHER', 'ایرانی'],
  'اورا کازمتیکس': ['AURA COSMETICS', 'بین‌المللی'],
  'کفی گام': ['KAFI GAM', 'ایرانی'],
  'مارال چرم': ['MARAL LEATHER', 'ایرانی'],
  'رِزیلیِنس': ['RESILIENCE', 'بین‌المللی'],
  'تِرا': ['TERRA', 'بین‌المللی'],
  'اورا': ['AURA', 'بین‌المللی'],
};

catalog.POPULAR_BRANDS.forEach((b) => ensureBrand(b.nameFa, b.nameEn, b.origin, true));

const deptOrder = ['women', 'men', 'kids', 'beauty'];
const deptNames = { women: 'زنانه', men: 'مردانه', kids: 'بچه‌گانه', beauty: 'زیبایی و سلامت' };
const deptNamesEn = { women: 'WOMEN', men: 'MEN', kids: 'KIDS', beauty: 'BEAUTY' };

const departments = deptOrder.map((id) => {
  const showcase = catalog.DEPARTMENT_SHOWCASE[id];
  return {
    id,
    nameFa: deptNames[id],
    nameEn: deptNamesEn[id],
    bannerTitle: showcase?.bannerTitle || '',
    bannerSubtitle: showcase?.bannerSubtitle || '',
    bannerImage: showcase?.bannerImage || '',
  };
});

const categories = [];
const categoryKey = new Set();
deptOrder.forEach((deptId) => {
  const showcase = catalog.DEPARTMENT_SHOWCASE[deptId];
  (showcase?.subcategories || []).forEach((sub) => {
    const filterCategory = sub.filterCategory || sub.title;
    const key = `${deptId}::${filterCategory}`;
    if (categoryKey.has(key)) return;
    categoryKey.add(key);
    categories.push({
      id: `cat_${deptId}_${categories.length + 1}`,
      departmentId: deptId,
      title: filterCategory,
      subtitle: sub.subtitle || '',
      image: sub.image || '',
      imagePosition: sub.imagePosition || '',
      filterCategory,
    });
  });
});

const findCategoryId = (deptId, productCategory) => {
  const exact = categories.find((c) => c.departmentId === deptId && c.filterCategory === productCategory);
  if (exact) return exact.id;
  const partial = categories.find(
    (c) => c.departmentId === deptId && (productCategory.includes(c.filterCategory) || c.filterCategory.includes(productCategory))
  );
  if (partial) return partial.id;
  // Create a category on the fly so no product loses its taxonomy
  const id = `cat_${deptId}_extra_${categories.length + 1}`;
  categories.push({
    id,
    departmentId: deptId,
    title: productCategory,
    subtitle: '',
    image: '',
    imagePosition: '',
    filterCategory: productCategory,
  });
  categoryKey.add(`${deptId}::${productCategory}`);
  return id;
};

const products = catalog.PRODUCTS.map((p) => {
  const meta = BRAND_META[p.brand];
  const brandId = ensureBrand(p.brand, p.brandEn, meta ? meta[1] : 'ایرانی');
  return {
    id: p.id,
    sku: p.sku,
    slug: p.id,
    title: p.title,
    brandId,
    departmentId: p.department,
    categoryId: findCategoryId(p.department, p.category),
    price: p.price,
    originalPrice: p.originalPrice ?? null,
    discountPercent: p.discountPercent ?? 0,
    image: p.image,
    imagePosition: p.imagePosition || 'object-center',
    gallery: p.gallery && p.gallery.length ? p.gallery : [p.image],
    colors: p.colors,
    sizes: p.sizes,
    sizeChartType: p.sizeChartType || 'apparel',
    isShegeftAviz: Boolean(p.isShegeftAviz),
    isNew: Boolean(p.isNew),
    isDesigner: Boolean(p.isDesigner),
    remainingStock: p.remainingStock ?? 12,
    seller: p.seller || 'دیجی‌استایل',
    rating: p.rating ?? 0,
    fitMatchPercent: p.fitMatchPercent ?? 0,
    description: p.description,
    material: p.material,
    specs: p.specs || catalog.getResolvedSpecs(p),
    careInstructions: p.careInstructions || [],
    reviews: (p.reviews || []).map((r) => ({
      id: r.id,
      author: r.author,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      fit: r.fit,
      verifiedBuyer: r.verifiedBuyer,
      helpfulCount: r.helpfulCount,
      date: r.date,
    })),
    questions: p.questions || [],
    soldCount: 20 + (p.id.length * 7) % 180,
    viewCount: 300 + (Number(p.price) % 900),
  };
});

const seed = {
  departments,
  categories,
  brands: brands.map((b, i) => ({
    ...b,
    description: `${b.nameFa} — برند منتخب دیجی‌استایل`,
    isFeatured: Boolean(b.isFeatured),
    logo: '',
  })),
  products,
  heroSlides: catalog.HERO_SLIDES.map((s) => ({
    id: s.id,
    eyebrow: s.eyebrow,
    title: s.title,
    subtitle: s.subtitle,
    ctaLabel: s.ctaLabel,
    image: s.image,
    filterDepartment: s.filterDepartment || 'all',
    theme: s.theme,
  })),
  megaMenus: catalog.MEGA_MENUS,
};

const outDir = path.resolve('server/seed');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'catalog-seed.json');
fs.writeFileSync(outFile, JSON.stringify(seed, null, 2), 'utf8');
console.log(`seed written → ${outFile}`);
console.log({
  departments: departments.length,
  categories: categories.length,
  brands: seed.brands.length,
  products: products.length,
  slides: seed.heroSlides.length,
});
