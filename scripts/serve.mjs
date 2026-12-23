// Build the page in memory and serve it on the loopback interface only.
import { createServer } from 'node:http';
import { renderHtml } from '../src/build.ts';

const html = renderHtml();
const port = Number(process.env.PORT ?? 4173);
const server = createServer((request, response) => {
  if (request.url !== '/') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  response.end(html);
});
server.on('error', error => {
  console.error('Could not start: ' + error.message + ' (set PORT to use another port)');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log('Torn Stubs: http://127.0.0.1:' + port));
