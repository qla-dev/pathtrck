import assert from 'node:assert/strict';
import test from 'node:test';
import type { ApiUser, BusinessWorkspace } from '../src/services/api';
import { accountWorkspaces, resolveWorkspace, userInWorkspace, workspaceCompanyId, workspaceKey } from '../src/components/workspace/workspace';

const first = { id: 12, name: 'Transport', owner_user_id: 3, can_manage_team: true };
const second = { id: 27, name: 'Warehouse', owner_user_id: 4, can_manage_team: false };
const personal = { id: 2 ** 48 + 3, name: 'User', owner_user_id: 3, personal: true };
const items: BusinessWorkspace[] = [first, second, personal];
const user: ApiUser = {
  id: 3, role_id: 2, name: 'User', username: 'user', email: 'user@example.test', language: 'bs',
  is_active: true, can_manage_company_team: true, companies: [first, { ...second, warehouse_first: true }],
};

test('business accounts choose among firms even when the API or storage prefers personal', () => {
  for (const role of ['company', 'warehouse', 'manager', 'finance', 'dispatcher', 'customs_officer'] as const) {
    const options = accountWorkspaces([personal, first, second], role);
    assert.deepEqual(options, [first, second]);
    assert.equal(resolveWorkspace(options, personal.id), first);
    assert.equal(resolveWorkspace(options, second.id), second);
    assert.deepEqual(accountWorkspaces([personal], role), [personal]);
  }
});

test('an external accountant can switch between clients without gaining team administration', () => {
  const clients = [first, second].map(c => ({ ...c, membership_role: 'finance', can_manage_team: false }));
  assert.deepEqual(accountWorkspaces([personal, ...clients], 'user'), clients);
  for (const client of clients) {
    const account = userInWorkspace(user, client);
    assert.equal(account?.can_manage_company_team, false);
    assert.equal(account?.companies?.[0]?.id, client.id);
    assert.equal(account?.companies?.length, 1);
  }
  assert.deepEqual(accountWorkspaces(items, 'driver'), items);
});

test('selection is per user and comes only from the current server response', () => {
  assert.notEqual(workspaceKey(3), workspaceKey(4));
  assert.equal(resolveWorkspace(items, second.id), second);
  assert.equal(resolveWorkspace([personal, first], second.id), personal);
  assert.equal(resolveWorkspace([], first.id), undefined);
});

test('a personal workspace never supplies a company id or company privileges', () => {
  assert.equal(resolveWorkspace(items, personal.id), personal);
  assert.equal(workspaceCompanyId(personal), undefined);
  const account = userInWorkspace(user, personal);
  assert.deepEqual(account?.companies, []);
  assert.equal(account?.can_manage_company_team, false);
});

test('switching preserves company details, scopes permissions and leaves the account intact', () => {
  assert.equal(workspaceCompanyId(second), 27);
  const account = userInWorkspace(user, second);
  assert.equal(account?.can_manage_company_team, false);
  assert.deepEqual(account?.companies, [{ ...second, warehouse_first: true }]);
  assert.equal(user.companies?.length, 2);
  assert.equal(userInWorkspace(user, first)?.can_manage_company_team, true);
  assert.equal(userInWorkspace(null, first), null);
});
