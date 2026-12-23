import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPresets} from './evidence.ts';
import {HORIZON_TESTNET} from './horizon.mjs';

const read = (name:string) => readFileSync(new URL(name,import.meta.url),'utf8');
const json = (value:unknown) => JSON.stringify(value).replace(/</g,'\\u003c');

/** The whole product is one HTML file: matcher, Horizon reader and view are inlined. */
export function renderHtml(): string {
  const order = JSON.parse(read('../testnet/order.json'));
  const modules = ['./match.mjs','./horizon.mjs'].map(name => {
    const source = read(name);
    if (/^import /m.test(source)) throw new Error(name+' must stay import-free to be inlined');
    return source.replace(/^export (?=(async )?(function|const) )/gm,'');
  });
  const script = [...modules,read('./controller.js')].join('\n');
  if (/<\/script|<script/i.test(script)) throw new Error('Unsafe inline script boundary');
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;unsafe-inline&#39;; style-src &#39;unsafe-inline&#39;; connect-src '+HORIZON_TESTNET+'; base-uri &#39;none&#39;; form-action &#39;none&#39;">',
    '<title>Torn Stubs</title><style>',
    'body{font:1rem/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:62rem;color:#18212c;background:#f7f6f2}',
    '.grid,#alts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}',
    'section{border:1px solid #c8c9bf;border-radius:.5rem;padding:.65rem 1rem}',
    '.clear-seat{background:#d5f3df;font-weight:700} button,select,input{font:inherit}',
    '.amount{width:7rem} #hash{width:100%;box-sizing:border-box;font-family:ui-monospace,monospace;font-size:.85rem}',
    '#summary{font-weight:700} li{margin:.35rem 0;overflow-wrap:anywhere}',
    '@media(max-width:44rem){.grid,#alts{grid-template-columns:1fr}}',
    '</style></head><body><main><h1>Torn Stubs</h1>',
    '<p>Three receipts lost their operation numbers. Which seats can you still be sure about?</p>',
    '<p><strong>Demo: Stellar Testnet and synthetic data. Not proof of payment or permission to enter.</strong></p>',
    '<label for="preset">Payments from</label> <select id="preset">',
    '<option value="testnet">Stellar Testnet transaction</option>',
    '<option value="held">Offline synthetic: held</option>',
    '<option value="resolved">Offline synthetic: fully resolved</option>',
    '<option value="invalid">Offline synthetic: swapped result</option></select> ',
    '<button id="check" type="button">Check matches</button>',
    '<div id="testnet-controls"><p><label for="hash">Transaction hash (2 to 6 payment operations)</label>',
    '<input id="hash" type="text" spellcheck="false" autocomplete="off"></p>',
    '<p><button id="load" type="button">Load payments</button> ',
    '<a href="https://stellar.expert/explorer/testnet/tx/'+String(order.transactionHash)+'" target="_blank" rel="noreferrer">',
    'View the project booking on Stellar Expert</a></p></div>',
    '<p id="summary" role="status"></p><div class="grid">',
    '<section><h2>Torn receipts</h2><ul id="receipt"></ul></section>',
    '<section><h2>Seat-linked payments</h2><ul id="payment"></ul></section></div>',
    '<h2>Alternative assignments</h2><div id="alts"></div>',
    '<script id="fixture-payload" type="application/json">'+json(loadPresets())+'</script>',
    '<script id="testnet-order" type="application/json">'+json(order)+'</script>',
    '<script id="demo-script">'+script+'</script></main></body></html>'
  ].join('\n')+'\n';
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(renderHtml());
}
