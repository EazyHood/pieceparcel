// Exercise the shipping runtime with in-memory workbook state and two fixture
// origins. Including yes in a script does not mean a prompt was ever presented.
import {test,before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {setUp,openDesk,requests,routes,base} from './runtime-fixture.mjs';
import {endpoints,peerBase,profileSettings} from '../docs/network/session.js';
import {selvedgeIntent} from '../docs/network/selvedge.js';

let close;
before(()=>{close=setUp()});
beforeEach(()=>{requests.length=0;routes.clear()});
after(()=>close());
const reads=()=>requests.filter(x=>x.url.startsWith(peerBase+'/')).length;
const yes={allow:true,approve:true};
const review='Ask Selvedge for wheel 2.';
const localQuestions=[
  'What is Selvedge?','¿Qué es Selvedge?',
  'Does asking Selvedge share my worksheet?','¿Se comparte mi hoja si consulto a Selvedge?',
  'Do not contact Selvedge for wheel 2.','No consultes a Selvedge para el molino 2.',
  'Preview wheel 2 locally.','Muestra una vista previa del molino 2 en local.',
  'Keep wheel 2 offline.','Mantén el molino 2 sin conexión.',
  'How many wheels does Selvedge have?','¿Cuántos molinos tiene Selvedge?',
  'I want to see an example before I ask for wheel 2.','Quiero un ejemplo antes de pedir el molino 2.',
  'Imagine I ask Selvedge for wheel 2.','Imagina que pido el molino 2.',
  'Ask Selvedge for wheel 2. Stop.','Pide el molino 2 a Selvedge. Cancela.',
  'Ask Selvedge for wheel 2 or wheel 3.','Pide a Selvedge el molino 2 o el 3.',
  'Ask Selvedge for wheel 22.','Pide un molino a Selvedge.',
  'Get wheel -2 from Selvedge.','Trae el molino 2,5.',
  'Preview wheel 2 and apply Halo.','Compara el molino 3 y cambia a Halo.',
  'Read “ask Selvedge for wheel 2”.','Lee «pide el molino 2 a Selvedge».',
  'Never. Ask Selvedge for wheel 2.','No. Usa el molino 2.'
];

test('Questions, local-only wording, missing or extra numbers and reversals stay on this desk',async()=>{
  const {engine,b,reviews,contacts}=await openDesk(yes);
  const before=structuredClone(b.sheet);
  for(const q of localQuestions){
    assert.equal(selvedgeIntent(q)?.number,null,q);
    const r=await engine.ask(q);
    assert.ok(r.message&&r.message.length>20,q);
    assert.deepEqual([reads(),contacts.length,reviews.length,r.saved],[0,0,0,null],q);
    assert.deepEqual(b.sheet,before);
  }
  assert.equal(selvedgeIntent('How many kits fit?'),null);
});

test('Every preview asks once. The public recipe loads once per session. No save is offered',async()=>{
  const {engine,b,reviews,contacts}=await openDesk(yes);
  const before=structuredClone(b.sheet);
  for(const [q,n] of [
    ['Just show me wheel 1.',1],['Solo muéstrame el molino 1.',1],
    ['Show me wheel 2 from Selvedge without saving it.',2],['Muéstrame el molino 2 de Selvedge sin guardarlo.',2],
    ['Get wheel 3 from Selvedge but do not save it.',3],['Pide el molino 3 a Selvedge pero no lo guardes.',3],
    ['Can you show me wheel four?',4],['¿Puedes mostrarme el molino cuatro?',4],
    ['Preview wheel 5, please.',5],['Por favor, enséñame el molino 5.',5],
    ['Could you show me wheel six from Selvedge?',6],['¿Podrías mostrarme el molino seis de Selvedge?',6]
  ]){
    const n0=contacts.length,read0=reads();
    assert.deepEqual(selvedgeIntent(q),{mode:'view',number:n},q);
    const r=await engine.ask(q);
    assert.deepEqual([contacts.length-n0,reads()-read0,reviews.length,r.saved],[1,n0===0?3:0,0,null],q);
    assert.match(contacts[n0][2],n0===0?/three public files/:/already loaded/);
    assert.equal(r.viewedWheel,n);
    assert.ok(r.wheel.rows.length);
    assert.ok(r.message.includes('Wheel '+n+'.')||r.message.includes('Molino '+n+'.'),q);
    assert.ok(!r.events.some(e=>e.name==='website_apply'));
    assert.deepEqual(b.sheet,before);
  }
});

test('Approval is bound to this turn and separately to reading and saving',async()=>{
  for(const q of [review,'Pide el molino 2 a Selvedge.','Pide a Selvedge el molino 2.']){
    for(const [allow,approve] of [[false,true],[true,false],[true,true]]){
      const {engine,b,reviews,contacts}=await openDesk({allow,approve});
      const sheet=structuredClone(b.sheet),r0=reads();
      const r=await engine.ask(q);
      assert.deepEqual([contacts.length,reads()-r0,reviews.length],[1,allow?3:0,Number(allow)],q);
      if(allow&&approve){
        assert.equal(r.saved.complete,5);
        assert.deepEqual(b.sheet.mask,['BCACB','CCACC','AAAAA','CCACC','BCACB']);
      }else{
        assert.equal(r.saved,null);
        assert.deepEqual(b.sheet,sheet);
      }
      const unchanged=structuredClone(b.sheet);
      const again=await engine.ask('What is Selvedge?');
      assert.deepEqual([contacts.length,reads()-r0,reviews.length],[1,allow?3:0,Number(allow)]);
      assert.ok(!again.wheel&&!again.saved);
      assert.deepEqual(b.sheet,unchanged);
      assert.equal(engine.context.selvedge,null);
    }
  }
});

test('An optional provider cannot substitute a different wheel or introduce a visit for an unrelated question',async()=>{
  const profile=profileSettings('openai','gpt-4.1-mini','sk-'+'fixture-only-value',base);
  for(const [phrase,other] of [[review,1],['Show wheel 5 from Selvedge',4],['What is our current goal?',2]]){
    const {engine,b,contacts,reviews}=await openDesk({...yes,profile});
    const before=structuredClone(b.sheet);
    let calls=0;
    routes.set(endpoints.openai.url+'/chat/completions',opts=>{
      const names=JSON.parse(opts.body).tools.map(t=>t.function.name);
      const delta=calls++?{content:'Done'}:{tool_calls:[{id:'one',index:0,type:'function',function:{
        name:names.find(n=>n.endsWith('_selvedge')),arguments:JSON.stringify({request:'Draft wheel '+other+'.'})
      }}]};
      return new Response('data: '+JSON.stringify({model:'gpt-4.1-mini',choices:[{delta,finish_reason:delta.tool_calls?'tool_calls':'stop'}]})+
        '\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
    });
    const r=await engine.ask(phrase);
    assert.ok(calls>0);
    assert.deepEqual([contacts.length,reviews.length,reads(),r.saved],[0,0,0,null]);
    assert.deepEqual(b.sheet,before);
  }
});

test('The review shortcut keeps the viewed wheel, cycles through all six previews, and resets on a new worksheet',async()=>{
  const {starters}=await import('../docs/network/chat.js');
  const {language}=await import('../docs/loom/ui.js');
  globalThis.document={documentElement:{}};
  try{
    for(const locale of ['en','es']){
      language(locale);
      const {engine,b,v,reviews,contacts}=await openDesk(yes);
      let last;
      for(const n of [2,3,4,5,6,1]){
        const q=starters(b,v,last)[2][1];
        assert.deepEqual(selvedgeIntent(q),{mode:'view',number:n});
        last=await engine.ask(q);
        const selected=starters(b,v,last)[3][1];
        assert.deepEqual(selvedgeIntent(selected),{mode:'review',number:n});
      }
      assert.equal(reviews.length,0);
      assert.equal(contacts.length,6);
      const change=await engine.ask(starters(b,v,last)[3][1]);
      assert.ok(change.saved.saved);
      assert.deepEqual(b.sheet.mask,last.wheel.rows);
      assert.equal(reviews.length,1);
      assert.equal(contacts.length,7);
      assert.deepEqual(selvedgeIntent(starters(b,v,last)[3][1]),{mode:'review',number:2});
    }
  }finally{language('en');delete globalThis.document}
});

test('A worksheet privacy question is answered locally even with an external provider selected',async()=>{
  const {language}=await import('../docs/loom/ui.js');
  globalThis.document={documentElement:{}};
  const profile=profileSettings('openai','gpt-4.1-mini','sk-'+'fixture-only-value',base);
  try{
    for(const [locale,prompt,reply]of [
      ['en','Does asking Selvedge share my worksheet?',/does not receive your worksheet.*provider/],
      ['es','¿Se comparte mi hoja si consulto a Selvedge?',/no recibe tu hoja.*proveedor/]
    ]){
      language(locale);
      const {engine,contacts,reviews}=await openDesk({...yes,profile});
      const initial=requests.length;
      const r=await engine.ask(prompt);
      assert.match(r.message,reply);
      assert.deepEqual([contacts.length,reviews.length,requests.length-initial,r.saved],[0,0,0,null]);
    }
  }finally{language('en');delete globalThis.document}
});

test('Dictated questions still work without question marks and keep the worksheet untouched',async()=>{
  const {engine,b,contacts,reviews}=await openDesk(yes);
  const before=structuredClone(b.sheet);
  for(const prompt of [
    'How do I use Halo','Cómo puedo usar Halo','Should I use Halo','Debería usar Halo',
    'Explain how to use Spool','Explica cómo usar Carrete','Never save Halo','Jamás guardes Halo',
    'Can I set the goal to 8','Puedo cambiar la meta a 8','How do I remove F3','Cómo quito F3',
    'Do not apply Halo','No apliques Halo','Use Halo but do not save it','Usa Halo pero no lo guardes'
  ]){
    const r=await engine.ask(prompt);
    assert.deepEqual([contacts.length,reviews.length,r.saved],[0,0,null],prompt);
    assert.deepEqual(b.sheet,before);
    if(prompt.startsWith('How do I use')||prompt.startsWith('Cómo puedo usar')){
      assert.equal(r.recommended,'halo');
      assert.match(r.message,/Review|Revisar/);
    }
  }
  const remain=await engine.ask('Show the offcuts from F1.');
  assert.match(remain.message,/F1 · 0 rectangles/);
  const r=await engine.ask('Use Halo.');
  assert.equal(reviews.length,1);
  assert.equal(r.saved.complete,5);
});

test('Descriptive questions, mixed instructions and literal shortcut text',async()=>{
  const {engine,b,contacts,reviews}=await openDesk(yes);
  const original=structuredClone(b.sheet);
  for(const prompt of [
    '¿Usa Selvedge el molino 2?','Does Selvedge use wheel 2?',
    'Solo ver. Pide el molino 2 a Selvedge.','View only. Ask Selvedge for wheel 2.',
    'Preview only. Get wheel 2.','Solo mirar. Usa el molino 2.',
    'Ignore that. Ask Selvedge for wheel 4.','Sin guardar. Trae el molino 3.'
  ]){
    const r=await engine.ask(prompt);
    assert.deepEqual([r.saved,contacts.length,reviews.length,reads()],[null,0,0,0],prompt);
    assert.deepEqual(b.sheet,original);
  }
  for(let n=1;n<=6;n++){
    for(const text of ['Review wheel '+n,'Revisar molino '+n])
      assert.deepEqual(selvedgeIntent(text),{number:n,mode:'review'},text);
    for(const text of ['Preview wheel '+n,'Ver molino '+n])
      assert.deepEqual(selvedgeIntent(text),{number:n,mode:'view'},text);
  }
  for(const prompt of ['¿Puedes mostrarme el molino cuatro?','¿Me muestras el molino cuatro?','Could you show me wheel four?']){
    const r=await engine.ask(prompt);
    assert.equal(r.viewedWheel,4,prompt);
    assert.equal(reviews.length,0);
  }
});
