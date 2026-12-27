import { readFile,stat } from 'node:fs/promises';
import { verify,compareRemnants } from '../docs/parcel-check.mjs';
import { mismatchText,squareCm } from '../docs/loom/remnant-text.js';

async function read(file,maxBytes){
  const entry=await stat(file);
  if(!entry.isFile()||entry.size>maxBytes)throw Error('File missing or too large');
  return readFile(file,'utf8');
}
const [packetPath,csvPath,...extra]=process.argv.slice(2);
let phase='packet';
try{
  if(!packetPath||extra.length)throw Error('Usage: node tools/verify.mjs packet.json [offcuts.csv]');
  let packet;
  const text=await read(packetPath,1_000_000);
  try{packet=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('Invalid JSON')}
  const output=verify(packet);
  if(csvPath!==undefined){
    phase='offcut CSV';
    const csv=await read(csvPath,96000);
    const match=compareRemnants(packet,csv);
    output.offcuts={matched:true,rectangles:match.records.length,groups:match.groups,
      area:squareCm(match.areaTicks2),allBagsRecorded:match.finished};
  }
  console.log(JSON.stringify(output,null,2));
}catch(e){
  // Never echo CSV fields, file paths or JSON parse excerpts from private workshop files.
  const why=e.reason?mismatchText(e,en=>en):e.syscall?'File not readable':String(e.message).slice(0,140);
  console.error('Could not verify '+phase+'. '+why);
  process.exitCode=1;
}
