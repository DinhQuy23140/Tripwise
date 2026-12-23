// Serves the exported build through the Vercel function. Run `npm run export:web` first.
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';

const handler = createRequire(import.meta.url)('../../api/index.js');
const server = http.createServer((req, res) => {
  handler(req, res).catch((error) => {
    console.error(error);
    res.statusCode = 500;
    res.end();
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

try {
  for (const path of ['/', '/trips', '/trip/new', '/library', '/legal/privacy']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /_expo\/static\/js\/web\/entry-/, path);
  }
  for (const path of ['/api/otp/send', '/api/otp/verify', '/api/claims', '/api/invites', '/api/invites/accept', '/api/account/delete']) {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ uid: 'victim', email: 'victim@example.com', code: '000000' }),
    });
    const text = await response.text();
    assert.ok([401, 503].includes(response.status), `${path}: ${response.status}`);
    assert.ok(!text.includes('devCode'), path);
  }
  console.log('Vercel adapter checks passed');
} finally {
  server.closeAllConnections();
  server.close();
}
