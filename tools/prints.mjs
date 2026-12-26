// Nine original screen prints. Rebuild with Node 22+ after npm ci.
// Artwork is wrapped over the tile boundary before weaving. In addition to the
// thread texture, a small second registration pass simulates block printing.
import {createCanvas} from '@napi-rs/canvas';
import {writeFile} from 'node:fs/promises';
const side=640, tau=2*Math.PI;
let seed=1579;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const noise=()=>rnd()-.5;
const base=['#173c5b','#d6481d','#faedce','#44366f','#496948','#9b263f','#305da4','#f1ad19','#e8a3a2'];
const c=createCanvas(side,side),g=c.getContext('2d');
function ellipse(x,y,w,h,fill,a=0){
  g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fill();
}
function line(points,color,width=2){
  g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.stroke();
}
function grid(nx,ny,draw,jitter=0,turn=0){
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const px=(x+(y%2)*.5)*side/nx+noise()*jitter,py=y*side/ny+noise()*jitter;
    const a=noise()*turn,k=1+.19*noise();
    const copySeed=seed;
    for (const dx of [-side,0,side])for(const dy of [-side,0,side]){
      if(px+dx<-140||py+dy<-140||px+dx>side+140||py+dy>side+140)continue;
      seed=copySeed;
      g.save();g.translate(px+dx,py+dy);g.rotate(a);g.scale(k,k);draw(x,y);g.restore();
    }
  }
}
function leaf(x,y,angle,size,fill,vein){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
  g.fillStyle=fill;g.beginPath();g.moveTo(-1,1);
  g.bezierCurveTo(-16,-3,-14,-19,0,-33);g.bezierCurveTo(13,-16,11,-5,-1,1);g.fill();
  if(vein)line([-.5,-1,-1,-7,0,-21],vein,1.5);
  g.restore();
}
function blossom(n,r,petals,heart){
  g.save();
  for(let i=0;i<n;i++){
    g.rotate(tau/n);
    ellipse(0,-r*.65,r*.25,r*.56*(1+noise()*.22),petals,noise()*.19);
  }
  ellipse(0,0,r*.32,r*.31,heart);
  g.restore();
}
function stamp(ink){
  g.fillStyle=base[ink];g.fillRect(0,0,side,side);
  if(ink===0){ // Moon leaves
    grid(5,8,(x,y)=>{
      g.rotate((x+y)%2?.48:-.57);
      line([-10,35,-3,16,0,-5,0,-22],'#d0dac7',2.8);
      leaf(-1,9,-1.1,1.06,'#769b9c','#2d5765');
      leaf(-6,20,.98,1,'#b6cfc3','#28536b');
      leaf(0,-11,.04,.88,'#8fb5b6','#2d5969');
      line([0,0,18,-18],'#aac2bb',2.3);
      ellipse(21,-21,5,5,'#f7e5bc');
      ellipse(-27,-20,3.8,3.8,'#f7e5bc');
      ellipse(42,6,3.5,3.5,'#e8d7b5');
    },8,.21);
  }
  if(ink===1){ // Bright marigold
    grid(5,6,(x,y)=>{
      g.rotate(noise()*2);
      blossom(9,34,(x+y)%3?'#ffad30':'#ffc957','#9b351d');
      ellipse(0,0,6.5,6,'#ffda68');
      for(let i=0;i<6;i++){g.rotate(tau/6);ellipse(0,-8,1.4,1.5,'#ffdf71');}
      g.rotate(.6);
      for(let i=0;i<3;i++){g.rotate(tau/3);ellipse(0,-49,4,3.2,'#ffdc88');}
    },16,.25);
  }
  if(ink===2){
    grid(9,10,()=>{
      g.rotate(.69);line([-13,0,0,0,13,0],'#c2a06d',2.8);line([0,-9,0,10],'#bf9564',2.5);
      ellipse(0,0,3,3,'#c69462');ellipse(27,-17,2.7,2.7,'#aa8b63');
    },15,.67);
  }
  if(ink===3){
    grid(6,8,()=>{
      for(let i=0;i<3;i++){g.rotate(tau/3);g.fillStyle='#aaa0d5';g.beginPath();g.moveTo(0,-5);g.lineTo(16,-28);g.lineTo(-10,-33);g.fill();}
      ellipse(0,0,4,4,'#f6dfaa');
    },7,6);
  }
  if(ink===4){
    grid(5,6,()=>{
      g.rotate(-.37);
      line([1,-45,1,50],'#d2dab5',2.4);
      for(let j=0;j<4;j++) for(const sign of [-1,1])leaf(0,(-30+j*22)+sign*4,sign*1.1,.62+j*.12,j%2?'#91b981':'#c5d58c');
    },8,.41);
  }
  if(ink===5){
    grid(7,8,()=>{
      for(let j=0;j<4;j++){
        g.rotate(Math.PI/2);ellipse(-6,-20,6.2,14,'#e68d72',.35);
      }
      ellipse(0,0,6,6,'#f5d892');ellipse(32,29,3,3,'#f5d892');
    },13,1.2);
  }
  if(ink===6){
    for(let y=-16;y<side+16;y+=32){
      line([-10,y,side+10,y],'#d0d9df',6.2);line([-10,y+10,side+10,y+10],'#98b1d5',2);
      line([y,-8,y,side+8],'#a8bdd744',11);
    }
  }
  if(ink===7){
    grid(10,12,(x,y)=>{ellipse(0,0,11,11,(x+y)%2?'#fff3c9':'#f9cf61');},4);
  }
  if(ink===8){
    grid(6,8,()=>{
      line([-6,-29,0,-8,2,23],'#923740');
      leaf(0,1,1,.7,'#923740');leaf(0,12,-1.1,.74,'#c75a4a');
      g.translate(-6,-29);blossom(5,13,'#fff3c9','#c75a4a');
    },8,5);
  }
}
for(let ink=0;ink<base.length;ink++){
  stamp(ink);
  const from=g.getImageData(0,0,side,side).data, to=g.createImageData(side,side), pixels=to.data;
  const threadX=Array.from({length:side},()=>noise()*12),threadY=Array.from({length:side},()=>noise()*12);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const k=(y*side+x)*4,fx=x*tau/side,fy=y*tau/side;
    const u=x+Math.round(Math.sin(5*fy+Math.cos(fx*3))*.72+1.28*noise());
    const v=y+Math.round(Math.sin(6*fx+Math.sin(8*fy))*.77+1.23*noise());
    const j=4*((v+side)%side*side+(u+side)%side);
    const lineX=Math.cos(160*fx+Math.sin(3*fy+7*fx)*.9),lineY=Math.cos(160*fy+Math.cos(4*fx+5*fy));
    const height=12*lineX*lineY+7*lineX+4*lineY+threadX[x]+threadY[y]+noise()*29+Math.cos(4*fx+Math.cos(6*fy))*2.2;
    for(let channel=0;channel<3;channel++) pixels[k+channel]=from[j+channel]*.95+from[k+channel]*.05+height*(.64+from[j+channel]/590);
    pixels[k+3]=255;
  }
  g.putImageData(to,0,0);
  await writeFile('docs/art/f'+ink+'.webp',c.toBuffer('image/webp',89));
}

// An approximately diffuse unbleached thread relief. Use as an alpha film
// over every dye, with independent puckering on four seam variants.
for(let n=0;n<4;n++){
  const w=320,b=createCanvas(w,w),ctx=b.getContext('2d'),img=ctx.createImageData(w,w);
  const ripple=(u,k)=>Math.sin((u+.1*n)*53.6+k)*.48+Math.sin(22*u+3*k)*.8+
     Math.cos((u-.07*n)*153+k*.2)*.19;
  function light(x,y){
    const dx=Math.min(x,w-x),dy=Math.min(y,w-y),a=x/w,h=y/w;
    const edge=(d,u,i)=>{
      const u2=Math.max(0,d+ripple(u,i)*Math.min(1,d/5)*1.21);
      const groove=-6.8*Math.exp(-u2/6)-3.5*Math.exp(-u2/2.2);
      const puckers=(2*ripple(u,n+i)+.6*Math.sin(u*61+u2*.24+i))*Math.exp(-u2/25);
      return groove+puckers;
    };
    const bulk=5.5*Math.sin(a*Math.PI)*Math.sin(h*Math.PI)+1.34*Math.cos(a*8.4+h*2.8+n)+1.01*Math.cos(h*12+a*4-n);
    return edge(dx,h,x>w/2?3:1)+edge(dy,a,y>w/2?6:4)+bulk;
  }
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    const gx=(light(x+1,y)-light(x-1,y))*.4,gy=(light(x,y+1)-light(x,y-1))*.4;
    const dot=(.7*gx+.85*gy+1)/Math.hypot(1,gx,gy);
    const d=Math.min(x,w-x,y,w-y);
    const delta=dot*.68+.32-.47*Math.exp(-d/2)-.08*Math.exp(-d/11)+noise()*.061-1;
    img.data[i]=delta>0?255:46;
    img.data[i+1]=delta>0?250:24;
    img.data[i+2]=delta>0?229:10;
    img.data[i+3]=Math.abs(delta)*(delta>0?149:209);
  }
  ctx.putImageData(img,0,0);
  ctx.strokeStyle='rgba(68,41,32,.53)';
  for(let d=0;d<4;d++){
    for(let i=11;i<w-16;i+=12){
      const yy=10+Math.sin(i*.055+d)*1+rnd();
      const wi=6.5+rnd()*1.9;
      ctx.lineCap='round';ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(i,yy+.7);ctx.lineTo(i+wi,yy+1.3);ctx.strokeStyle='#35170942';ctx.stroke();
      ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(i,yy);ctx.lineTo(i+wi,yy+.4);ctx.strokeStyle='#fffce48c';ctx.stroke();
    }
    ctx.translate(w,0);ctx.rotate(Math.PI/2);
  }
  await writeFile('docs/art/seam'+n+'.webp',b.toBuffer('image/webp',88));
}
