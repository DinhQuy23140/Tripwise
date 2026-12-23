import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const outDir = path.join(process.cwd(), 'data', 'raw');

async function main() {
  const execute = process.argv.includes('--run');
  if (!execute) {
    console.log('Collect pipeline source is ready. Running it to generate destination data is a later phase.');
    console.log('Use --run only when that phase starts.');
    return;
  }
  await mkdir(outDir, { recursive: true });
  const query = `
    [out:json][timeout:25];
    area["name"="Huế"]->.a;
    node(area.a)[tourism=attraction];
    out 5;
  `;
  const response = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: query });
  const payload = await response.json();
  const record = {
    source: 'https://overpass-api.de/api/interpreter',
    license: 'ODbL, OpenStreetMap contributors',
    fetchedAt: new Date().toISOString(),
    payload,
  };
  await writeFile(path.join(outDir, 'overpass-sample.json'), JSON.stringify(record, null, 2));
  console.log('Wrote data/raw/overpass-sample.json');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
