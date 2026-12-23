import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { openFirestore } from '../lib/clients.mjs';

// Usage: npm run seed -- --run [--dir folder]
// Loads destinations.json and activities.json. The data itself comes in the later data-generation phase.
const required = {
  destinations: ['id', 'name', 'summary', 'lat', 'lng', 'region', 'goodMonths', 'estimatedCost', 'source', 'updatedAt'],
  activities: ['id', 'destinationId', 'name', 'kind', 'durationMin', 'cost', 'indoor'],
};

function validate(name, items) {
  if (!Array.isArray(items)) throw new Error(`${name}.json must contain an array`);
  const ids = new Set();
  for (const item of items) {
    const missing = required[name].filter((field) => item[field] == null);
    if (missing.length) throw new Error(`${name}/${item.id ?? '?'} is missing ${missing.join(', ')}`);
    if (!item.name.vi) throw new Error(`${name}/${item.id} has no Vietnamese name`);
    if (ids.has(item.id)) throw new Error(`${name}/${item.id} is duplicated`);
    ids.add(item.id);
  }
  return ids;
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.includes('--run')) {
    console.log('Seeding belongs to the later data-generation phase. Add --run to load data/seed into Firestore.');
    return;
  }
  const dir = path.resolve(args.includes('--dir') ? args[args.indexOf('--dir') + 1] : path.join('data', 'seed'));
  const read = async (name) => JSON.parse(await readFile(path.join(dir, `${name}.json`), 'utf8'));
  const destinations = await read('destinations');
  const activities = await read('activities');
  const destinationIds = validate('destinations', destinations);
  validate('activities', activities);
  const orphan = activities.find((item) => !destinationIds.has(item.destinationId));
  if (orphan) throw new Error(`activities/${orphan.id} points to unknown destination ${orphan.destinationId}`);

  const db = await openFirestore();
  const writes = [...destinations.map((item) => ['destinations', item]), ...activities.map((item) => ['activities', item])];
  for (let start = 0; start < writes.length; start += 400) {
    const batch = db.batch();
    for (const [collection, item] of writes.slice(start, start + 400)) batch.set(db.collection(collection).doc(item.id), item);
    await batch.commit();
  }
  console.log(`Loaded ${destinations.length} destinations and ${activities.length} activities.`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
