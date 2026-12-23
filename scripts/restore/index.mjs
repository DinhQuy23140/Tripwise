import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { backupRoot, openFirestore, openStorage } from '../lib/clients.mjs';

// Usage: npm run restore -- [backup folder] [--run]
// Without --run it only reports what would be written.
async function latestBackup() {
  const root = backupRoot();
  const folders = (await readdir(root).catch(() => [])).sort().reverse();
  for (const folder of folders) {
    const complete = await access(path.join(root, folder, 'backup.json')).then(() => true, () => false);
    if (complete) return path.join(root, folder);
  }
  throw new Error(`No backup found in ${root}`);
}

async function main() {
  const args = process.argv.slice(2);
  const execute = args.includes('--run');
  const given = args.find((arg) => !arg.startsWith('--'));
  const folder = given ? path.resolve(given) : await latestBackup();
  const backup = JSON.parse(await readFile(path.join(folder, 'backup.json'), 'utf8'));
  if (backup.format !== 2) throw new Error(`Unsupported backup format: ${backup.format}`);

  console.log(`${folder}: ${backup.documents.length} documents, ${backup.files.length} files`);
  if (!execute) {
    console.log('Dry run. Add --run to overwrite the matching documents and files.');
    return;
  }

  const storage = backup.files.length ? await openStorage() : null;
  if (backup.files.length && !storage) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to restore files.');

  const db = await openFirestore();
  for (let start = 0; start < backup.documents.length; start += 400) {
    const batch = db.batch();
    for (const item of backup.documents.slice(start, start + 400)) batch.set(db.doc(item.path), item.data);
    await batch.commit();
  }
  for (const file of backup.files) {
    const content = await readFile(path.join(folder, 'files', file.bucket, ...file.name.split('/')));
    const { error } = await storage.from(file.bucket).upload(file.name, content, { upsert: true, contentType: file.contentType });
    if (error) throw error;
  }
  console.log('Restore finished.');
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
