import {checkMask,plain,use} from '../loom/patterns.js';
import {loadPattern,makePattern} from '../loom/files.js';
import {fail,integer} from '../loom/units.js';

export const wheelNumber=s=>{
  const match=/^Draft wheel ([1-6])\.$/.exec(s);
  return match?+match[1]:0;
};
export function getRecipe(instruction){
  const text=instruction.match(/^QUARTER_TURN_V1=(\{[^\n]+\})$/m)?.[1];
  if(!text||text.length>500)fail('mask');
  const obj=plain(JSON.parse(text),['size','center','roles','orbitStarts'],'mask');
  if(obj.size!==5||obj.center!=='A'||typeof obj.roles!=='string'||!/^[ABC]{6}$/.test(obj.roles)||
    !Array.isArray(obj.orbitStarts)||obj.orbitStarts.length!==6)fail('mask');
  return obj;
}
export function quarterTurns(pair){
  if(!Array.isArray(pair)||pair.length!==2)fail('mask');
  let [r,c]=pair.map(n=>integer(n,0,4,'mask'));
  const result=[];
  for(let turn=0;turn<4;turn++){result.push(r*5+c);[r,c]=[c,4-r];}
  return result;
}
export function wheel(recipe,number){
  integer(number,1,6,'mask');
  const {center,roles,orbitStarts}=recipe;
  const a=Array.from({length:5},()=>Array(5).fill(''));
  a[2][2]=center;
  for(const [i,pair] of orbitStarts.entries()){
    const role=roles[(i+number-1)%6];
    for(const index of quarterTurns(pair)){
      const r=Math.floor(index/5),c=index%5;
      if(a[r][c])fail('mask');
      a[r][c]=role;
    }
  }
  const mask=checkMask(a.map(r=>r.join('')));
  const per=use(mask);
  if(per.A!==9||per.B!==4||per.C!==12)fail('mask');
  return makePattern(mask);
}
export function validateWheel(text,recipe,n){
  if(typeof text!=='string'||text.length>340)fail('mask');
  const received=JSON.parse(text.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  const rows=loadPattern(received);
  if(wheel(recipe,n).rows.join('/')!==rows.join('/'))fail('mask');
  return makePattern(rows);
}
