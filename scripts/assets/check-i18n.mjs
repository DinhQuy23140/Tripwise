// Lists translation keys the code uses but the locale files lack, and keys nothing uses.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = readdirSync('src', { recursive: true }).filter((name) => /\.tsx?$/.test(name));
const code = files.map((name) => readFileSync(join('src', name), 'utf8')).join('\n');
const keys = Object.keys(JSON.parse(readFileSync('locales/en.json', 'utf8'))).map((key) => key.replace(/_one$/, ''));
const known = new Set(keys);

const used = new Set([...code.matchAll(/\bt\(\s*['"]([\w.]+)['"]/g)].map((match) => match[1]));
// Keys built from a value, such as t(`kind.${stop.kind}`), count as used by their prefix.
const prefixes = [...code.matchAll(/`([\w]+(?:\.[\w]+)*\.)\$\{/g)].map((match) => match[1]);
const mentioned = (key) => used.has(key) || code.includes(`'${key}'`) || prefixes.some((prefix) => key.startsWith(prefix));

const missing = [...used].filter((key) => !known.has(key)).sort();
const unused = [...known].filter((key) => !mentioned(key)).sort();
console.log(`Missing (${missing.length}): ${missing.join(', ')}`);
console.log(`Unused (${unused.length}): ${unused.join(', ')}`);
console.log(`Prefixes: ${[...new Set(prefixes)].sort().join(', ')}`);
if (missing.length) process.exitCode = 1;
