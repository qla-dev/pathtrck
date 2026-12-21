import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { mapLoadToPackage } from '../../lib/loadDetails';
import { TrackingLoadsTable } from './TrackingLoadsTable';

const pickup = { type: 'pickup', city: 'Shunde', country_code: 'cn' };
const delivery = { type: 'delivery', city: 'Rijeka', country_code: 'HR' };

function renderRow(stops: Record<string, string>[]) {
  const row = mapLoadToPackage({
    id: 1, stops, published_at: '2026-10-23T12:00:00.000000Z',
    price_insurance: 'EUR 1.245.950,00 + EUR 235,00',
  }, 'bs');
  return renderToStaticMarkup(<TrackingLoadsTable rows={[row]} lang="bs" loading={false} onOpen={() => {}} />);
}

test('tracking displays both countries and keeps the original price available on hover', () => {
  const html = renderRow([pickup, delivery]);
  assert.match(html, /src="https:\/\/flagcdn\.com\/w40\/cn\.png"/);
  assert.match(html, /src="https:\/\/flagcdn\.com\/w40\/hr\.png"/);
  assert.match(html, /Shunde, CN/);
  assert.match(html, /Rijeka, HR/);
  assert.match(html, /title="EUR 1\.245\.950,00 \+ EUR 235,00"/);
  assert.doesNotMatch(html, /T12:00:00/);
});

test('delivery alone does not appear in the pickup column', () => {
  const html = renderRow([delivery]);
  assert.match(html, /Nepoznato/);
  assert.match(html, /lucide-flag/);
  assert.equal(html.match(/>Rijeka, HR</g)?.length, 1);
});

test('an unknown country keeps the city and uses a white flag', () => {
  const html = renderRow([{ ...pickup, country_code: 'XX' }, delivery]);
  assert.match(html, />Shunde</);
  assert.match(html, /lucide-flag/);
  assert.doesNotMatch(html, /xx\.png/i);
});

test('untyped stops still use the first and last cities', () => {
  const row = mapLoadToPackage({ id: 2, stops: [{ city: 'Sarajevo' }, { city: 'Tuzla' }] }, 'bs');
  assert.equal(row.origin, 'Sarajevo');
  assert.equal(row.destination, 'Tuzla');
});
