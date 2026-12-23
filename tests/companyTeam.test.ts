import assert from 'node:assert/strict';
import test from 'node:test';
import { licenceCount, licencesFromOwner, teamMembers, teamRoles } from '../src/components/views/companyTeam/team';
import { roleTasks, teamText } from '../src/components/views/companyTeam/copy';
import type { UserSubscription } from '../src/types';

const now = Date.parse('2026-12-21T12:00:00Z');
const rows = [
  { id: 1, company_id: 2, user_id: 13, status: 'active', membership_role: 'manager' },
  { id: 2, company_id: 1, user_id: 13, status: 'active', membership_role: 'finance', can_manage: true },
  { id: 3, company_id: 1, user_id: 12, status: 'active', can_manage: true },
  { id: 4, company_id: 1, user_id: 14, status: 'inactive', user: { role: { name: 'manager' } } },
];

test('company roles stay scoped to the workspace and the owner role stays locked', () => {
  const members = teamMembers(1, 12, rows, [], now);
  assert.deepEqual(members.map(row => [row.role, row.canManage]), [
    ['company', false], ['finance', true], ['user', false],
  ]);
  assert.equal(teamMembers(2, 10, rows, [], now)[0].role, 'manager');
});

test('team rows use the company joining date and contact fields from the linked account', () => {
  const [member] = teamMembers(1, 12, [{
    ...rows[1], joined_at: '2026-11-02',
    user: { username: 'demo', phone: '+387 60 000 001', country_code: 'ba', created_at: '2026-01-15' },
  }], [], now);
  assert.equal(member.username, 'demo');
  assert.equal(member.phone, '+387 60 000 001');
  assert.equal(member.countryCode, 'BA');
  assert.equal(member.joinedAt, '2026-11-02');
  for (const lang of ['bs', 'hr'] as const) assert.equal(teamText(lang)('activeLicences'), 'Aktivne licence');
});

test('only pending invitations for this company appear and expired codes cannot be copied', () => {
  const invite = { id: 5, company_id: 1, status: 'pending', token: 'code', expires_at: '2099-01-01' };
  const invites = [invite, { ...invite, id: 6, expires_at: '2024-01-01' }, { ...invite, company_id: 2 }, { ...invite, status: 'accepted' }];
  assert.deepEqual(teamMembers(1, 12, [], invites, now).map(row => [row.status, row.token]), [
    ['invited', 'code'], ['expired', undefined],
  ]);
});

test('all eight role cards have predefined responsibilities in each active locale', () => {
  assert.equal(teamRoles.length, 8);
  for (const language of ['en', 'de', 'bs', 'hr', 'sr'] as const) {
    for (const role of teamRoles) {
      assert.ok(roleTasks(role, language).length >= 2);
      assert.ok(teamText(language)(role));
    }
  }
});

test('owner plan fallback counts distinct members once, even with no owner membership', () => {
  const subscription = { active: true, subscription_package: {
    slug: 'business', name: 'Business', features: [{ key: 'licences_7' }],
  } } as UserSubscription;
  const plan = { subscription, unlimited: false };
  const t = teamText('bs');
  const summary = licencesFromOwner(1, 12, plan, [...rows, rows[1]], now);
  assert.equal(summary.used, 2);
  assert.equal(licenceCount(summary, t), '5 / 7');
  assert.equal(licencesFromOwner(1, 12, plan, rows.slice(0, 2), now).used, 2);
  assert.equal(licenceCount(licencesFromOwner(1, 12, { ...plan, subscription: null, plan: 'starter' }, rows, now), t), '0 / 1');
  assert.equal(licenceCount(licencesFromOwner(1, 12, { ...plan, subscription: null }, rows, now), t), '—');
  assert.equal(licenceCount(licencesFromOwner(1, 12, { ...plan, unlimited: true }, rows, now), t), 'Neograničeno');
  assert.equal(licenceCount(licencesFromOwner(1, 12, { ...plan, subscription: { ...subscription, active: false } }, rows, now), t), '0');
});
