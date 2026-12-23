// Exercises the exported API with real ID tokens against the Auth and Firestore emulators.
// Run `npm run export:web` first, then `npm run test:api`.
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync } from 'node:crypto';
import http from 'node:http';
import { createRequire } from 'node:module';

const project = 'tripwise-api-test';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert.ok(authHost && process.env.FIRESTORE_EMULATOR_HOST, 'Run through npm run test:api');

// A throwaway key: the emulators accept any well-formed service account.
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
Object.assign(process.env, {
  FIREBASE_ADMIN_PROJECT_ID: project,
  FIREBASE_ADMIN_CLIENT_EMAIL: `test@${project}.iam.gserviceaccount.com`,
  FIREBASE_ADMIN_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  OTP_HMAC_SECRET: 'test-secret',
});

const require = createRequire(import.meta.url);
const handler = require('../../api/index.js');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const app = getApps().find((item) => item.name === 'test') ?? initializeApp({ projectId: project }, 'test');
const auth = getAuth(app);
const db = getFirestore(app);

const server = http.createServer((req, res) => {
  handler(req, res).catch((error) => {
    console.error(error);
    res.statusCode = 500;
    res.end();
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

async function post(path, token, body = {}) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

async function signIn(email) {
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'secret123', returnSecureToken: true }),
  });
  return (await response.json()).idToken;
}

try {
  const owner = await auth.createUser({ email: 'owner@example.com', password: 'secret123', emailVerified: true });
  const guest = await auth.createUser({ email: 'guest@example.com', password: 'secret123' });
  const ownerToken = await signIn('owner@example.com');
  let guestToken = await signIn('guest@example.com');
  await db.doc('trips/t1').set({ ownerId: owner.uid, memberIds: [owner.uid], roles: { [owner.uid]: 'owner' } });
  await db.doc('trips/t1/expenses/e1').set({ amount: 1 });
  await db.doc(`consents/${owner.uid}/events/c1`).set({ granted: true });

  assert.equal((await post('/api/invites', undefined, { tripId: 't1', email: 'x@example.com' })).status, 401);
  assert.equal((await post('/api/invites', 'forged', { tripId: 't1', email: 'x@example.com' })).status, 401);
  assert.equal((await post('/api/invites', guestToken, { tripId: 't1', email: 'x@example.com' })).status, 403);
  assert.equal((await post('/api/invites', ownerToken, { tripId: 't1', email: 'Guest@Example.com', role: 'editor' })).status, 200);

  assert.equal((await post('/api/invites/accept', guestToken)).data.joined, 0, 'unverified email must not join');

  const seedCode = (code) =>
    db.doc(`emailOtps/${guest.uid}`).set({
      hash: createHmac('sha256', 'test-secret').update(`${guest.uid}:${code}`).digest('hex'),
      expires: Date.now() + 60_000,
      tries: 0,
      sentAt: Date.now(),
      ip: 'test',
    });
  await seedCode('123456');
  const guesses = await Promise.all(Array.from({ length: 12 }, () => post('/api/otp/verify', guestToken, { code: '000000' })));
  assert.equal(guesses.filter((item) => item.data.error === 'invalid_code').length, 5);
  assert.equal((await post('/api/otp/verify', guestToken, { code: '123456' })).status, 429, 'locked after five wrong codes');
  await seedCode('654321');
  assert.equal((await post('/api/otp/verify', ownerToken, { code: '654321' })).status, 400, 'a code works only for its own account');
  assert.equal((await post('/api/otp/verify', guestToken, { code: '654321' })).status, 200);
  assert.equal((await auth.getUser(guest.uid)).emailVerified, true);

  guestToken = await signIn('guest@example.com');
  assert.equal((await post('/api/invites/accept', guestToken)).data.joined, 1);
  assert.equal((await db.doc('trips/t1').get()).data().roles[guest.uid], 'editor');

  assert.equal((await post('/api/account/delete', guestToken)).status, 200);
  assert.deepEqual((await db.doc('trips/t1').get()).data().memberIds, [owner.uid]);
  assert.equal((await post('/api/account/delete', ownerToken)).status, 200);
  for (const path of ['trips/t1', 'trips/t1/expenses/e1', `consents/${owner.uid}/events/c1`]) {
    assert.equal((await db.doc(path).get()).exists, false, path);
  }
  await assert.rejects(auth.getUser(owner.uid));
  console.log('Account API checks passed');
} catch (error) {
  console.error(error);
  process.exit(1);
}
process.exit(0);
