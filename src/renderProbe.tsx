import { renderToString } from 'react-dom/server';
import App from './App';

/**
 * Renders the app for several hash routes. Used by scripts/render-test.mjs.
 * Effects do not run, so this validates the render path of every screen
 * (storefront, product, PLP, info pages, account gate, admin login gate).
 */
export async function renderRoutes() {
  const routes = [
    ['home', ''],
    ['products', '#/products'],
    ['product detail', '#/product/23316217'],
    ['info (faq)', '#/faq'],
    ['account (guest gate)', '#/account/dashboard'],
    ['admin (login gate)', '#/admin/dashboard'],
  ];
  const results: Record<string, { ok: boolean; bytes?: number; error?: string }> = {};
  for (const [label, hash] of routes) {
    (window as unknown as { location: { hash: string } }).location.hash = hash;
    try {
      const html = renderToString(<App />);
      results[label] = { ok: html.length > 200, bytes: html.length };
    } catch (err) {
      results[label] = { ok: false, error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) };
    }
  }
  return results;
}
