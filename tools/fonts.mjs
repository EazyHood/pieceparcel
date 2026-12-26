import {copyFile} from 'node:fs/promises';
for(const [name,variant,variable] of [['fraunces','full',true],['dm-sans','standard',true],['ibm-plex-mono','500',false]]){
  const pkg='node_modules/@fontsource'+(variable?'-variable':'')+'/'+name;
  await copyFile(pkg+'/files/'+name+'-latin-'+variant+'-normal.woff2','docs/art/'+name+'.woff2');
  await copyFile(pkg+'/LICENSE','docs/art/'+name+'-license.txt');
}
