import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {xdr} from '@stellar/stellar-sdk';

test('strict ESM and local installed official decoder match the seal', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.equal(process.version, 'v24.24.0');
  assert.equal(process.features.typescript, 'strip');
  const lock = read('../package-lock.json');
  assert.equal(createHash('sha256').update(lock).digest('hex'),
    '9676541d14184d3b805c1f62c235ca0d42a875aa635e442484fad597bf612b2f');
  assert.equal(JSON.parse(lock).packages['node_modules/@stellar/stellar-sdk'].version, '17.4.0');
  assert.equal(JSON.parse(read('../node_modules/@stellar/stellar-sdk/package.json')).version, '17.4.0');
  const pkg = JSON.parse(read('../package.json'));
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies['@stellar/stellar-sdk'], '17.4.0');
  assert.equal(JSON.parse(read('../tsconfig.json')).compilerOptions.strict, true);
  assert.equal(typeof xdr.TransactionEnvelope.fromXDR, 'function');
  assert.equal(typeof xdr.TransactionResult.fromXDR, 'function');
  assert.ok(read('../.gitignore').split('\n').includes('dist/'));
  assert.equal(read('../tools/offline-user.npmrc').trim(),'# No user npm settings');
  assert.equal(read('../tools/offline-global.npmrc').trim(),'# No global npm settings');
  const usage = spawnSync(process.execPath, ['tools/offline.mjs'], {encoding:'utf8'});
  assert.equal(usage.status, 2);
  assert.match(usage.stderr, /Supply the authorized offline cache directory/);
});
