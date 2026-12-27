// Both read-only loopback origins share one lifetime. Stop with Ctrl+C.
import {run} from './serve.mjs';
await run({pair:true});
