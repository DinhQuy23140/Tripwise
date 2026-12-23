import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { backupRoot, openFirestore, openStorage } from '../lib/clients.mjs';

// One-time codes and caches are temporary, so they are left out.
const skipped = new Set(['emailOtps', 'placeCache']);
const buckets = ['trip-files', 'destination-images'];

async function readCollection(collection, documents) {
  // listDocuments also returns parents that exist only through their subcollections.
  for (const ref of await collection.listDocuments()) {
    const snapshot = await ref.get();
    if (snapshot.exists) documents.push({ path: ref.path, data: snapshot.data() });
    for (const child of await ref.listCollections()) await readCollection(child, documents);
  }
}

async function listFiles(bucket, prefix = '') {
  const files = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket.list(prefix, { limit: 100, offset });
    if (error) throw error;
    for (const item of data) {
      const name = prefix ? `${prefix}/${item.name}` : item.name;
      // Folders have no id.
      if (item.id) files.push({ name, contentType: item.metadata?.mimetype });
      else files.push(...(await listFiles(bucket, name)));
    }
    if (data.length < 100) return files;
  }
}

async function main() {
  const db = await openFirestore();
  const documents = [];
  for (const collection of await db.listCollections()) {
    if (!skipped.has(collection.id)) await readCollection(collection, documents);
  }

  const outDir = path.join(backupRoot(), new Date().toISOString().replace(/[:.]/g, '-'));
  await mkdir(outDir, { recursive: true });

  const files = [];
  const storage = await openStorage();
  for (const name of storage ? buckets : []) {
    const bucket = storage.from(name);
    for (const file of await listFiles(bucket)) {
      const { data, error } = await bucket.download(file.name);
      if (error) throw error;
      const target = path.join(outDir, 'files', name, ...file.name.split('/'));
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, Buffer.from(await data.arrayBuffer()));
      files.push({ bucket: name, ...file });
    }
  }

  // Written last, so a folder with this file is a complete backup.
  await writeFile(
    path.join(outDir, 'backup.json'),
    JSON.stringify({ format: 2, exportedAt: new Date().toISOString(), documents, files }, null, 2),
  );
  console.log(`Backed up ${documents.length} documents and ${files.length} files to ${outDir}`);
  if (!storage) console.log('Supabase files skipped: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.');
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
