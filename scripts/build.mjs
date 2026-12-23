// Write the standalone page to dist/torn-stubs.html (works in any shell).
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderHtml } from '../src/build.ts';

const out = new URL('../dist/torn-stubs.html', import.meta.url);
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(out, renderHtml());
console.log('Wrote ' + fileURLToPath(out));
