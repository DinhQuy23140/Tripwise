// Usage: node scripts/lib/with-emulators.mjs <emulators> <project> <test file>
// Runs a test inside the Firebase emulators and removes the Java process that Windows leaves behind.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const [only, project, file] = process.argv.slice(2);
const { port } = JSON.parse(readFileSync('firebase.json', 'utf8')).emulators.firestore;

function cleanUp() {
  if (process.platform !== 'win32') return;
  // Only this repository's emulator on this port, whichever test started it.
  const parts = ['cloud-firestore-emulator', `--port ${port} `, path.join(process.cwd(), 'firestore.rules')];
  const filter = parts.map((part) => `$_.CommandLine.ToLower().Contains('${part.toLowerCase().replaceAll("'", "''")}')`).join(' -and ');
  spawnSync('powershell', [
    '-NoProfile',
    '-Command',
    `Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { ${filter} } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`,
  ]);
}

cleanUp();
const result = spawnSync(`npx firebase emulators:exec --only ${only} --project ${project} "node ${file}"`, { shell: true, stdio: 'inherit' });
cleanUp();
process.exit(result.status ?? 1);
