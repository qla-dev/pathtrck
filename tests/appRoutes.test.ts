import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canVisit, conversationPath, defaultView, pathFor, profilePaths, readRoute, trackingPath, viewPaths,
} from '../src/lib/appRoutes';

const route = (input: string) => {
  const url = new URL(input, 'https://example.test');
  return readRoute(url.pathname, url.search);
};

test('every menu id has a unique URL that reopens its page', () => {
  assert.equal(new Set(Object.values(viewPaths)).size, Object.keys(viewPaths).length);
  for (const [id, href] of Object.entries(viewPaths)) {
    assert.equal(pathFor(id), href);
    assert.equal(route(href).view, id === 'map' ? 'tracking' : id);
  }
  assert.equal(pathFor('feed'), '/freight-exchange');
  assert.equal(pathFor('frights'), '/freight-exchange');
  assert.equal(route('/not-a-page').view, undefined);
  assert.equal(route('/admin/not-a-page').view, undefined);
});

test('profile tabs, conversations and details work without in-memory state', () => {
  for (const [page, path] of Object.entries(profilePaths)) {
    assert.equal(route(path + '/').view, 'profile');
    assert.equal(route(path).profileTab, page);
  }
  assert.equal(route('/profile/verification').profileTab, 'country_verification');
  assert.equal(route(conversationPath('105')).conversationId, '105');
  assert.equal(route('/messages/105?shipment=11').shipmentId, '11');
  assert.equal(route('/tracking?load=FB-12').loadId, 'FB-12');
  assert.equal(route('/tracking?load=..%2F123').loadId, null);
  assert.equal(route('/login').auth, 'login');
  assert.equal(route('/register').auth, 'setup');
});

test('map, daily tours and tracking layouts round trip', () => {
  for (const mode of ['table','list','grid','map'] as const) {
    for (const tours of [true, false]) {
      const page = route(trackingPath(mode, tours));
      assert.equal(page.view, 'tracking');
      assert.equal(page.layout, mode);
      assert.equal(page.tours, tours);
    }
  }
  assert.equal(route('/tracking?layout=other').layout, 'table');
});

test('order invitations and role defaults remain reachable', () => {
  assert.equal(route('/?supply_order=17&lang=bs').view, 'ops');
  assert.equal(route('/operations?supply_order=17').view, 'ops');
  const access = { canManageTeam: false };
  assert.equal(defaultView('company', access), 'company');
  assert.equal(defaultView('manager', { ...access, warehouseCompany: true, hasWarehouse: true }), 'warehouse-overview');
  assert.equal(defaultView('driver', access), 'feed');
  assert.equal(defaultView('finance', access), 'finance');
  assert.equal(defaultView('master', access), 'admin');
  for (const id of ['admin','aircraft','vessels','company-team','fleet','legal-sources','lena-skills','ai-stats','company']) {
    assert.equal(canVisit('driver', id, access), false);
  }
  assert.equal(canVisit('finance', 'map', access), false);
  assert.equal(canVisit('manager', 'company-team', { canManageTeam: true }), true);
  assert.equal(canVisit('superadmin', 'admin', access), true);
});
