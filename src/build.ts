import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPresets} from './evidence.ts';

export function renderHtml(): string {
  const data = JSON.stringify(loadPresets()).replace(/</g,'\\u003c');
  const read = (name:string) => readFileSync(new URL(name,import.meta.url),'utf8');
  const source = read('./match.mjs');
  if (!/^export function match\(/m.test(source)) throw new Error('Unexpected matcher export');
  const script = source.replace(/^export function match\(/m,'function match(')+'\n'+read('./controller.js');
  if (/<\/script|<script/i.test(script)) throw new Error('Unsafe inline script boundary');
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;unsafe-inline&#39;; style-src &#39;unsafe-inline&#39;; connect-src &#39;none&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">',
    '<title>Torn Stubs</title><style>',
    'body{font:1rem/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:62rem;color:#18212c;background:#f7f6f2}',
    '.grid,#alts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}',
    'section{border:1px solid #c8c9bf;border-radius:.5rem;padding:.65rem 1rem}',
    '.clear-seat{background:#d5f3df;font-weight:700} button,select{font:inherit}',
    '@media(max-width:44rem){.grid,#alts{grid-template-columns:1fr}}',
    '</style></head><body><main><h1>Torn Stubs</h1>',
    '<p><strong>Synthetic rehearsal only. Not proof of payment or permission to enter.</strong></p>',
    '<label for="preset">Bundled preset</label> <select id="preset">',
    '<option value="held">Held</option><option value="resolved">Fully resolved</option>',
    '<option value="invalid">Invalid</option></select> <button id="check" type="button">Check matches</button>',
    '<p id="summary" role="status"></p><div class="grid">',
    '<section><h2>Torn receipts</h2><ul id="receipt"></ul></section>',
    '<section><h2>Fictional seat-linked payments</h2><ul id="payment"></ul></section></div>',
    '<h2>Alternative assignments</h2><div id="alts"></div>',
    '<script id="fixture-payload" type="application/json">'+data+'</script>',
    '<script id="demo-script">'+script+'</script></main></body></html>'
  ].join('\n')+'\n';
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(renderHtml());
}
