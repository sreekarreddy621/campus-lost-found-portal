import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { basename, join } from 'node:path';

const baseUrl = (process.env.SMOKE_TEST_BASE_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
const target = new URL(baseUrl);
if (!['127.0.0.1', 'localhost', '::1'].includes(target.hostname)) {
  throw new Error('This smoke test only runs against a local server; refusing a non-local URL.');
}
const adminEmail = process.env.SMOKE_ADMIN_EMAIL;
const adminPassword = process.env.SMOKE_ADMIN_PASSWORD;
if (!adminEmail || !adminPassword) throw new Error('Set SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD for the local seeded administrator.');

let passed = 0;
async function request(path, { method = 'GET', token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: form || (body === undefined ? undefined : JSON.stringify(body))
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}
function check(name, actual, expected) {
  assert.equal(actual, expected, `${name}: expected HTTP ${expected}, received ${actual}`);
  passed += 1;
  console.log(`PASS ${passed}: ${name}`);
}

const email = `smoke-${randomUUID()}@example.test`;
const password = 'SmokeTestPassword_2026!';
const itemIds = [];
const uploadedImages = [];
let itemId;
let lostItemId;
let rejectItemId;
let ownerToken;

try {
  let result = await request('/api/health');
  check('health check', result.response.status, 200);

  result = await request('/api/auth/register', { method: 'POST', body: { name: 'Smoke Test Owner', email, password } });
  check('student registration', result.response.status, 201);
  ownerToken = result.data.token;

  result = await request('/api/auth/register', { method: 'POST', body: { name: 'Duplicate', email, password } });
  check('duplicate registration is rejected', result.response.status, 409);

  result = await request('/api/auth/login', { method: 'POST', body: { email, password: 'WrongPassword_2026!' } });
  check('invalid login is rejected', result.response.status, 401);

  result = await request('/api/auth/login', { method: 'POST', body: { email, password } });
  check('valid login', result.response.status, 200);

  result = await request('/api/auth/me', { token: ownerToken });
  check('protected current-user route', result.response.status, 200);

  result = await request('/api/auth/me');
  check('missing token is rejected', result.response.status, 401);

  result = await request('/api/items');
  check('retrieve listings', result.response.status, 200);
  assert.ok(result.data.items.length >= 10, 'Expected the ten seeded sample listings.');

  result = await request('/api/items/duplicates', {
    method: 'POST', token: ownerToken,
    body: { title: 'Black wireless headphones', category: 'Electronics', location: 'Central Library' }
  });
  check('duplicate alert finds matching name/category/location', result.response.status, 200);
  assert.ok(result.data.matches.length > 0, 'Expected the seeded matching listing.');

  const form = new FormData();
  for (const [key, value] of Object.entries({
    title: 'Smoke test umbrella', type: 'found', category: 'Other',
    description: 'Temporary listing created by the local API smoke test.',
    location: 'Smoke Test Hall', date: new Date().toISOString().slice(0, 10)
  })) form.set(key, value);
  const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/yQAAAABJRU5ErkJggg==', 'base64');
  form.set('image', new Blob([tinyPng], { type: 'image/png' }), 'smoke-test.png');
  result = await request('/api/items', { method: 'POST', token: ownerToken, form });
  check('create found listing with uploaded image', result.response.status, 201);
  itemId = result.data.item._id;
  itemIds.push(itemId);
  uploadedImages.push(result.data.item.image);
  assert.match(result.data.item.image, /^\/(?:uploads|api\/images)\//, 'Expected the image to be stored and linked.');

  let imageResponse = await fetch(baseUrl + result.data.item.image);
  check('uploaded image is served by Express', imageResponse.status, 200);
  assert.match(imageResponse.headers.get('content-type') || '', /^image\/png/);

  const lostForm = new FormData();
  for (const [key, value] of Object.entries({
    title: 'Smoke test laptop', type: 'lost', category: 'Electronics',
    description: 'Temporary lost-item listing created by the local API smoke test.',
    location: 'Smoke Test Hall', date: new Date().toISOString().slice(0, 10)
  })) lostForm.set(key, value);
  result = await request('/api/items', { method: 'POST', token: ownerToken, form: lostForm });
  check('create lost listing', result.response.status, 201);
  lostItemId = result.data.item._id;
  itemIds.push(lostItemId);

  const rejectForm = new FormData();
  for (const [key, value] of Object.entries({
    title: 'Smoke test keychain', type: 'found', category: 'Keys',
    description: 'Temporary found-item listing for claim rejection test.',
    location: 'Smoke Test Hall', date: new Date().toISOString().slice(0, 10)
  })) rejectForm.set(key, value);
  result = await request('/api/items', { method: 'POST', token: ownerToken, form: rejectForm });
  check('create second found listing for rejection test', result.response.status, 201);
  rejectItemId = result.data.item._id;
  itemIds.push(rejectItemId);

  result = await request('/api/items?q=Smoke%20test%20umbrella');
  check('search listings by keyword', result.response.status, 200);
  assert.ok(result.data.items.some(item => item._id === itemId), 'Expected the new listing in search results.');

  const filters = new URLSearchParams({ type: 'lost', category: 'Electronics', location: 'Smoke Test Hall' });
  result = await request('/api/items?' + filters);
  check('filter by listing type, category and location', result.response.status, 200);
  assert.ok(result.data.items.some(item => item._id === lostItemId), 'Expected the lost laptop in combined filter results.');
  assert.ok(!result.data.items.some(item => item._id === itemId), 'Found listing should not appear in lost filter results.');

  result = await request(`/api/items/${itemId}`);
  check('retrieve created listing from database', result.response.status, 200);

  result = await request(`/api/items/${itemId}`, {
    method: 'PATCH', token: ownerToken, body: { description: 'Updated by local API smoke test.' }
  });
  check('owner updates listing', result.response.status, 200);

  result = await request(`/api/items/${itemId}`, {
    method: 'PATCH', token: ownerToken, body: { title: 'Smoke test umbrella' }
  });
  check('owner listing update remains available', result.response.status, 200);

  result = await request('/api/items', { method: 'POST', token: ownerToken, body: { title: '' } });
  check('invalid listing input is rejected', result.response.status, 400);

  const claimantEmail = `claimant-${randomUUID()}@example.test`;
  result = await request('/api/auth/register', { method: 'POST', body: { name: 'Smoke Test Claimant', email: claimantEmail, password } });
  check('claimant registration', result.response.status, 201);
  const claimantToken = result.data.token;

  result = await request('/api/claims', {
    method: 'POST', token: claimantToken,
    body: { itemId, message: 'I can identify a unique mark on the umbrella.' }
  });
  check('submit claim', result.response.status, 201);
  const claimId = result.data.claim._id;

  result = await request('/api/claims/received', { token: ownerToken });
  check('owner retrieves received claims', result.response.status, 200);

  result = await request('/api/claims/mine', { token: claimantToken });
  check('claimant retrieves own claims', result.response.status, 200);

  result = await request(`/api/items/${itemId}`, {
    method: 'PATCH', token: claimantToken, body: { title: 'Unauthorized edit attempt' }
  });
  check('non-owner cannot edit another student listing', result.response.status, 403);

  result = await request(`/api/claims/${claimId}/status`, {
    method: 'PATCH', token: ownerToken, body: { status: 'approved' }
  });
  check('owner approves claim', result.response.status, 200);

  result = await request(`/api/items/${itemId}`);
  check('approved claim updates item status in database', result.response.status, 200);
  assert.equal(result.data.item.status, 'claimed');

  result = await request('/api/claims', {
    method: 'POST', token: claimantToken,
    body: { itemId: rejectItemId, message: 'Submitting this second claim for rejection coverage.' }
  });
  check('submit second claim for rejection test', result.response.status, 201);
  const rejectClaimId = result.data.claim._id;

  result = await request(`/api/claims/${rejectClaimId}/status`, {
    method: 'PATCH', token: ownerToken, body: { status: 'rejected' }
  });
  check('owner rejects claim', result.response.status, 200);
  assert.equal(result.data.claim.status, 'rejected');
  result = await request(`/api/items/${rejectItemId}`);
  check('rejected claim leaves listing open', result.response.status, 200);
  assert.equal(result.data.item.status, 'open');

  result = await request('/api/admin/stats', { token: ownerToken });
  check('student is denied admin route', result.response.status, 403);

  result = await request('/api/auth/login', { method: 'POST', body: { email: adminEmail, password: adminPassword } });
  check('seeded administrator login', result.response.status, 200);
  const adminToken = result.data.token;

  result = await request('/api/admin/stats', { token: adminToken });
  check('administrator statistics route', result.response.status, 200);

  result = await request('/api/admin/items', { token: adminToken });
  check('administrator retrieves listings for moderation', result.response.status, 200);

  result = await request('/api/admin/claims', { token: adminToken });
  check('administrator retrieves claims for moderation', result.response.status, 200);

  result = await request(`/api/admin/items/${itemId}/status`, {
    method: 'PATCH', token: adminToken, body: { status: 'returned' }
  });
  check('administrator changes listing status', result.response.status, 200);

  for (const id of itemIds) {
    result = await request(`/api/items/${id}`, { method: 'DELETE', token: ownerToken });
    check(id === itemId ? 'owner deletes test listing and related claims' : 'owner deletes temporary test listing', result.response.status, 200);
  }

  console.log(`\n${passed} API checks passed against ${baseUrl}.`);
} finally {
  for (const id of itemIds) await request(`/api/items/${id}`, { method: 'DELETE', token: ownerToken }).catch(() => null);
  for (const image of uploadedImages) {
    if (typeof image === 'string' && image.startsWith('/uploads/')) rmSync(join(process.cwd(), 'uploads', basename(image)), { force: true });
  }
}
