import { readFile, stat } from 'node:fs/promises';
import { verify } from '../docs/parcel-check.mjs';
try {
  const path=process.argv[2];
  if(!path) throw new Error('Usage: node tools/verify.mjs packet.json');
  if((await stat(path)).size>1_000_000) throw new Error('Too large');
  console.log(JSON.stringify(verify(JSON.parse(await readFile(path,'utf8'))),null,2));
} catch(e) {
  console.error('Invalid packet. '+e.message.slice(0,140));process.exitCode=1;
}
