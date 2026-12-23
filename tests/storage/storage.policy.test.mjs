// Needs a Supabase project with the migrations applied and ID tokens of two Firebase test accounts.
import assert from 'node:assert/strict';

const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'FIREBASE_TOKEN_A', 'FIREBASE_TOKEN_B'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.log(`Storage policy test SKIPPED. Missing ${missing.join(', ')}.`);
  process.exit(0);
}

const { createClient } = await import('@supabase/supabase-js');
const uidOf = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub;
const bucketFor = (token) =>
  createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { accessToken: async () => token }).storage.from('trip-files');

const tokenA = process.env.FIREBASE_TOKEN_A;
const tokenB = process.env.FIREBASE_TOKEN_B;
const a = bucketFor(tokenA);
const b = bucketFor(tokenB);
const file = Buffer.from('%PDF-1.4 test');
const options = { contentType: 'application/pdf' };
const path = `${uidOf(tokenB)}/policy-${Date.now()}.pdf`;

const own = await b.upload(path, file, options);
assert.equal(own.error, null, 'B must write to their own folder');
try {
  assert.ok((await a.upload(`${uidOf(tokenB)}/intruder-${Date.now()}.pdf`, file, options)).error, 'A must not write to B');
  assert.ok((await a.download(path)).error, 'A must not read from B');
  assert.ok((await a.createSignedUrl(path, 60)).error, 'A must not sign a link for B');
  await a.remove([path]);
  assert.equal((await b.download(path)).error, null, 'A must not delete from B');
  assert.ok((await b.upload(`${uidOf(tokenB)}/bad.html`, file, { contentType: 'text/html' })).error, 'type limit');
} finally {
  assert.equal((await b.remove([path])).error, null, 'B must delete their own file');
}
console.log('Storage policy checks passed');
