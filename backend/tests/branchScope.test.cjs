const test = require('node:test');
const assert = require('node:assert/strict');
const { branchScope } = require('../dist/middleware/branchScope');

function invoke(user, branchId) {
  const req = { user, query: { branchId } };
  let error;
  try { branchScope(req, {}, err => { error = err; }); } catch (err) { error = err; }
  return { req, error };
}

test('anonymous requests are rejected', () => {
  assert.equal(invoke(undefined).error.statusCode, 401);
});
test('staff cannot override their assigned branch', () => {
  assert.equal(invoke({ role: 'STAFF', branchId: 'own' }, 'other').req.scopedBranchId, 'own');
});
test('staff without branch mapping are rejected', () => {
  assert.equal(invoke({ role: 'STAFF' }).error.statusCode, 401);
});
test('super admin can filter or access all branches', () => {
  assert.equal(invoke({ role: 'SUPER_ADMIN' }, 'branch').req.scopedBranchId, 'branch');
  assert.equal(invoke({ role: 'SUPER_ADMIN' }).req.scopedBranchId, undefined);
});
test('malformed branch filters are rejected', () => {
  for (const value of [['a', 'b'], {}, '   ']) {
    assert.equal(invoke({ role: 'SUPER_ADMIN' }, value).error.statusCode, 400);
  }
});
