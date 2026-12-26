import {evaluation} from '../test/phrases.mjs';
import {workshop} from '../test/followup.mjs';
import {training} from './corpus.mjs';
import {fold} from '../docs/network/vector.js';
import {interpret} from '../docs/network/intent.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const model=JSON.parse(await readFile(new URL('../docs/network/weft.json',import.meta.url)));
const seen=new Set(Object.values(training).flat().map(fold));
for(const [name,cases] of Object.entries({evaluation,workshop})){
  let total=0,nearest=0,routed=0,questions=0;
  for(const [topic,phrases] of Object.entries(cases)){
    for(const q of phrases){
      assert(!seen.has(fold(q)),q+' overlaps a reference phrase');
      seen.add(fold(q));total++;
      const r=interpret(q,model);
      if(r.guess.name===topic)nearest++;
      if(r.intent===topic)routed++;
      if(r.question)questions++;
      if(r.intent!==topic)console.log(topic,q,'→',r.intent);
    }
  }
  console.log('Weft regression',name,{total,nearest,routed,questions});
}
