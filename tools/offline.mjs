import {spawnSync} from 'node:child_process';
import {readFileSync, statSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

if (process.argv.length !== 3 || !statSync(process.argv[2], {throwIfNoEntry:false})?.isDirectory()) {
  console.error('Supply the authorized offline cache directory as the only argument.');
  process.exit(2);
}
const lock = readFileSync(new URL('../package-lock.json', import.meta.url));
if (createHash('sha256').update(lock).digest('hex') !==
    '9676541d14184d3b805c1f62c235ca0d42a875aa635e442484fad597bf612b2f') {
  console.error('The project lock does not match the sealed offline copy.');
  process.exit(2);
}
const ran = spawnSync('npm', ['ci','--offline','--ignore-scripts','--no-audit','--no-fund',
  '--userconfig',fileURLToPath(new URL('./offline-user.npmrc',import.meta.url)),
  '--globalconfig',fileURLToPath(new URL('./offline-global.npmrc',import.meta.url)),
  '--update-notifier=false',
  '--cache',resolve(process.argv[2])], {
  cwd:new URL('../', import.meta.url),
  env:{PATH:process.env.PATH || '/usr/bin:/bin'},
  stdio:'inherit'
});
if (ran.error) console.error(ran.error.message);
process.exit(ran.status ?? 2);
