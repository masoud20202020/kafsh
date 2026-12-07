/**
 * Renders the SPA tree server-side with minimal browser globals to catch
 * import-time / render-time crashes across every route (no effects run).
 *
 *   node scripts/render-test.mjs
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outfile = path.resolve('.tmp-render.mjs');
// Temporary probe entry (kept out of the repo).
const probePath = path.resolve('.tmp-render-probe.tsx');
fs.writeFileSync(
  probePath,
  `import { renderToString } from 'react-dom/server';
import App from './src/App';

export async function renderRoutes() {
  const routes: [string, string][] = [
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
      results[label] = { ok: false, error: err instanceof Error ? \`\${err.name}: \${err.message}\` : String(err) };
    }
  }
  return results;
}
`,
  'utf8'
);

await build({
  entryPoints: [probePath],
  bundle: true,
  format: 'esm',
  platform: 'node',
  external: ['react-dom/server', 'util', 'stream'],
  mainFields: ['module', 'main'],
  conditions: ['import', 'module', 'browser', 'default'],
  outfile,
  jsx: 'automatic',
  alias: { 'react-dom/server': 'react-dom/server.browser' },
  loader: { '.css': 'empty' },
  logLevel: 'silent',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
const listeners = new Set();
globalThis.window = {
  location: { hash: '', pathname: '/', search: '' },
  history: { pushState: () => {} },
  localStorage: globalThis.localStorage,
  addEventListener: (type, handler) => listeners.add(type, handler),
  removeEventListener: () => {},
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  setInterval: setInterval,
  clearInterval: clearInterval,
  scrollTo: () => {},
  print: () => {},
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
};
globalThis.document = {
  body: { style: {} },
  getElementById: () => null,
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.fetch = async () => ({
  ok: true,
  status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ data: null }),
});
try { Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async () => {} } }, configurable: true }); } catch {}

const { renderRoutes } = await import(`${outfile}?t=${Date.now()}`);
const results = await renderRoutes();

fs.rmSync(outfile, { force: true });
fs.rmSync(probePath, { force: true });

let failed = 0;
for (const [route, outcome] of Object.entries(results)) {
  if (outcome.ok) {
    console.log(`  ✓ ${route} — ${outcome.bytes} bytes of markup`);
  } else {
    failed += 1;
    console.log(`  ✗ ${route} — ${outcome.error}`);
  }
}
console.log(
  failed ? `\nFAILED: ${failed} route(s) crashed` : `\nPASSED: ${Object.keys(results).length} routes rendered`
);
process.exit(failed ? 1 : 0);
