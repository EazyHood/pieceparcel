// Start the workshop and its read-only partner on separate loopback ports.
// No npm install or cloud account is needed.
import {fork} from 'node:child_process';
const peer=fork(new URL('./serve.mjs',import.meta.url),['--peer']);
const site=fork(new URL('./serve.mjs',import.meta.url),['--local']);
const close=()=>{for(const task of [peer,site])if(!task.killed)task.kill();};
for(const task of [peer,site]){
  task.once('exit',code=>{if(code)process.exitCode=code;close();});
}
process.on('SIGINT',close);
process.on('SIGTERM',close);
