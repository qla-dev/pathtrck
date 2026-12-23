import assert from 'node:assert/strict';
import test from 'node:test';
import { fleetTrackingMode, rememberTrackingMode, trackingOptions } from '../src/lib/fleetTracking';

test('existing fleets keep both sections until a profile mode is selected', () => {
  const account = { id: 41, have_fleet: true };
  assert.deepEqual(trackingOptions(account, false), { visible: true, mode: 'both' });
  for (const mode of ['loads', 'tours', 'both'] as const) {
    assert.deepEqual(trackingOptions({ ...account, fleet_tracking_mode: mode }, false), { visible: true, mode });
  }
});

test('turning off the fleet hides Live tracking even if a tour preference is retained', () => {
  const account = { id: 41, have_fleet: false, fleet_tracking_mode: 'tours' as const, can_access_fleet: true };
  assert.equal(trackingOptions(account, false).visible, false);
  assert.equal(trackingOptions({ ...account, have_fleet: true }, false).mode, 'tours');
  assert.equal(trackingOptions(account, true).visible, true);
});

test('an older API keeps preferences separate per user and server preferences take priority', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const entries = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => entries.get(key),
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  } });
  try {
    rememberTrackingMode({ id: 41 }, 'tours');
    assert.equal(fleetTrackingMode({ id: 41 }), 'tours');
    assert.equal(fleetTrackingMode({ id: 42 }), 'both');
    assert.equal(fleetTrackingMode({ id: 41, fleet_tracking_mode: 'loads' }), 'loads');
    rememberTrackingMode({ id: 41, fleet_tracking_mode: 'loads' }, 'loads');
    assert.equal(entries.size, 0);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
