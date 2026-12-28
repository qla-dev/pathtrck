// Run against local Vite. All application data comes from fixtures.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const schema = require('../../backend/resources/lena/schema.json');
const containers = require('../../backend/resources/lena/container-types.json');
const base = 'http://localhost:3000';
const locale = {
  welcome: { general: 'Hello', load: 'Load', load_named: 'Load' }, draft_created: 'Draft',
  ui: {}, actions: {}, labels: {}, steps: {}, form_fields: {}, location: {}, option_descriptions: {},
};
const catalog = {
  ...schema, welcome_actions: [], revision: 'test',
  option_groups: { ...schema.option_groups, CONTAINER_TYPE_OPTIONS: Object.keys(containers.types) },
  container_categories: Object.fromEntries(Object.entries(containers.types).map(([code, item]) => [code, item.category])),
  locales: Object.fromEntries(['en', 'de', 'bs', 'hr', 'sr'].map(lang => [lang, locale])),
};
const customer = { id: 23, name: 'Test Kupac', role: { name: 'user', label: 'Kupac' }, language: 'bs', companies: [] };
const offer = {
  id: 12, status: 'posted', customer_user_id: customer.id, shipment: { tracking_number: 'TEST-012' }, transport_type: 'road',
  published_at: '2026-12-20T10:00:00Z', budget: 300, weight_kg: 400,
  stops: [{ type: 'pickup', city: 'Sarajevo', country_code: 'BA' }, { type: 'delivery', city: 'Zagreb', country_code: 'HR' }],
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    let loads = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error.stack); });
    await page.addInitScript(() => localStorage.setItem('freightbook_api_token', 'test-only'));
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (!url.pathname.includes('/api/')) {
        return url.origin === base && request.method() === 'GET' ? route.continue() : route.abort();
      }
      const resource = url.pathname.split('/api/').pop();
      const data = {
        'lena/catalog': catalog,
        'auth/me': customer,
        'accounting/workspaces': [{ id: 2 ** 48 + customer.id, personal: true, name: customer.name }],
        'form-drafts/current': null,
        loads,
      }[resource];
      return route.fulfill({ json: { data: data === undefined ? [] : data, meta: { total: loads.length } } });
    });
    const screenshot = async name => {
      if (process.env.EXCHANGE_SCREENSHOTS) {
        await page.screenshot({ path: path.join(process.env.EXCHANGE_SCREENSHOTS, name + '.png') });
      }
    };
    const open = async (query = '') => {
      const response = page.waitForResponse(res => {
        const url = new URL(res.url());
        return url.pathname.endsWith('/loads') && url.searchParams.get('status') === 'posted';
      });
      await page.goto(base + '/freight-exchange' + query);
      const params = new URL((await response).url()).searchParams;
      assert.equal(params.get('owner_only'), 'true');
      assert.equal(params.get('for_storage'), String(!!query));
      await page.getByText('Ponude na čekanju', { exact: true }).first().waitFor({ timeout: 5000 });
    };
    await page.setViewportSize({ width: 1920, height: 960 });
    await open();
    const empty = page.locator('[data-list-empty]').filter({ hasText: 'Nema ponuda na čekanju' });
    await empty.waitFor({ timeout: 5000 });
    for (const [width, height] of [[1920, 960], [1280, 800], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await empty.isVisible());
      await screenshot('empty-' + width);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await open('?mode=storage');
    await empty.waitFor();
    loads = [offer];
    await open();
    await page.getByText(offer.shipment.tracking_number, { exact: true }).waitFor();
    await screenshot('populated');
    assert.deepEqual(errors, []);
    console.log('Customer exchange passed: empty transport and storage, populated transport, owner scope.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
