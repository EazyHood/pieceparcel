// A caller can only measure its own rectangle. No access to the workshop,
// a visitor's files, a cart, a persistent identifier or a writing tool.
import { measurement } from '../network/facts.js';
export function registerActions(actions){
  actions.register({...measurement,availability:'bridge',
    callerOrigins:['https://eazyhood.github.io','http://127.0.0.1:5486']});
}
