import {mkdirSync,writeFileSync} from 'node:fs';
import {fixtureSnapshots} from '../src/fixture-source.ts';

const root = new URL('../fixtures/',import.meta.url);
mkdirSync(root,{recursive:true});
const {registry,presets} = fixtureSnapshots();
writeFileSync(new URL('registry.json',root),JSON.stringify(registry,null,2)+'\n');
writeFileSync(new URL('presets.json',root),JSON.stringify(presets,null,2)+'\n');
