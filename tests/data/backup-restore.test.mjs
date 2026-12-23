// Runs against the Firestore emulator: seed, back up, wipe, restore, compare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { openFirestore } from '../../scripts/lib/clients.mjs';

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Run through npm run test:data');
process.env.FIREBASE_ADMIN_PROJECT_ID = 'tripwise-data-test';
const work = await mkdtemp(path.join(os.tmpdir(), 'tripwise-data-'));

function run(script, args = [], env = {}) {
  const result = spawnSync(process.execPath, [`scripts/${script}/index.mjs`, ...args], {
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '', BACKUP_DIR: path.join(work, 'backups'), ...env },
  });
  return { code: result.status, output: result.stdout + result.stderr };
}

try {
  const db = await openFirestore();
  const destination = {
    id: 'hue', name: { vi: 'Huế' }, summary: { vi: 'Thử' }, lat: 16.46, lng: 107.59, region: 'central',
    goodMonths: [1], estimatedCost: 1, source: 'test', updatedAt: '2026-12-01',
  };
  const activity = { id: 'a1', destinationId: 'hue', name: { vi: 'Đại Nội' }, kind: 'visit', durationMin: 60, cost: 1, indoor: false };
  await writeFile(path.join(work, 'destinations.json'), JSON.stringify([destination]));
  await writeFile(path.join(work, 'activities.json'), JSON.stringify([activity]));
  const seeded = run('seed', ['--run', '--dir', work]);
  assert.equal(seeded.code, 0, seeded.output);

  await db.doc('trips/t1').set({ ownerId: 'a', title: 'Huế', roles: { a: 'owner' } });
  await db.doc('trips/t1/expenses/e1').set({ amount: 120000 });
  await db.doc('consents/a/events/c1').set({ purpose: 'analytics', granted: false });
  await db.doc('emailOtps/a').set({ hash: 'temporary' });

  const paths = ['destinations/hue', 'activities/a1', 'trips/t1', 'trips/t1/expenses/e1', 'consents/a/events/c1'];
  const read = async () => Object.fromEntries(await Promise.all(paths.map(async (item) => [item, (await db.doc(item).get()).data()])));
  const before = await read();

  const inside = run('backup', [], { BACKUP_DIR: path.join(process.cwd(), 'backups') });
  assert.notEqual(inside.code, 0, 'backup inside the repository must be refused');

  const backedUp = run('backup');
  assert.equal(backedUp.code, 0, backedUp.output);
  assert.match(backedUp.output, /Backed up 5 documents/);

  for (const item of [...paths, 'emailOtps/a']) await db.doc(item).delete();
  const dry = run('restore');
  assert.equal(dry.code, 0, dry.output);
  assert.equal((await db.doc('trips/t1').get()).exists, false, 'dry run must not write');

  const restored = run('restore', ['--run']);
  assert.equal(restored.code, 0, restored.output);
  assert.deepEqual(await read(), before);
  assert.equal((await db.doc('emailOtps/a').get()).exists, false);
  console.log('Seed, backup and restore checks passed');
} finally {
  await rm(work, { recursive: true, force: true });
}
process.exit(0);
