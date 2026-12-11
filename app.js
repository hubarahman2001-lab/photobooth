/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
(()=>{
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const live=$('#live'),lctx=live.getContext('2d',{willReadFrequently:true}),vid=document.createElement('video');
vid.playsInline=true;vid.muted=true;
let fxKind='none',mode='strip',filter='normal',frame=0,busy=false,camOk=false,sel=-1;
const stickers=[];            // {t,x,y,s,r} with x,y,s as fractions of the picture width
const FILTERS=[['normal','Normal'],['film','Film'],['noir','Noir'],['pop','Pop'],['dreamy','Dreamy'],['sunset','Sunset'],['pixel','Pixel']];
const FRAMES=[['#f7f0e1','Cream'],['#e5483a','Tomato'],['#14213d','Navy'],['#f4b942','Mustard'],['#2a9d8f','Teal']];
const P={normal:null,film:{sat:.85,con:.95,br:6,t:[14,6,-8],grain:11,vig:.35},noir:{sat:0,con:1.35,br:-4,t:[0,0,0],vig:.4},pop:{sat:1.6,con:1.15,br:0,t:[0,0,0]},dreamy:{sat:1.1,con:.85,br:22,t:[14,0,10]},sunset:{sat:1.2,con:1.05,br:0,t:[30,6,-14],tint:['rgba(255,120,80,.28)','rgba(150,60,160,.30)']},pixel:{sat:1.4,con:1.1,br:0,t:[0,0,0],pix:56}};

// ---------- stickers, drawn in code ----------
function path(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}
const ART={
  star(c){const p=[];for(let i=0;i<10;i++){const r=i%2?22:50,a=-Math.PI/2+i*Math.PI/5;p.push([Math.cos(a)*r,Math.sin(a)*r]);}path(c,p);c.fillStyle='#f4b942';c.fill();c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#14213d';c.stroke();},
  heart(c){c.beginPath();c.moveTo(0,40);c.bezierCurveTo(-60,0,-44,-46,0,-18);c.bezierCurveTo(44,-46,60,0,0,40);c.fillStyle='#e5483a';c.fill();c.lineWidth=6;c.strokeStyle='#14213d';c.stroke();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(-24,-20,9,5,-.6,0,7);c.fill();},
  sparkle(c){c.fillStyle='#fff';c.strokeStyle='#14213d';c.lineWidth=5;c.lineJoin='round';path(c,[[0,-54],[11,-11],[54,0],[11,11],[0,54],[-11,11],[-54,0],[-11,-11]]);c.fill();c.stroke();},
  crown(c){path(c,[[-46,24],[-52,-26],[-24,-4],[0,-36],[24,-4],[52,-26],[46,24]]);c.fillStyle='#f4b942';c.fill();c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#14213d';c.stroke();[[-26,10,'#e5483a'],[0,10,'#2a9d8f'],[26,10,'#e5483a']].forEach(([x,y,f])=>{c.fillStyle=f;c.beginPath();c.arc(x,y,6,0,7);c.fill();});},
  shades(c){c.fillStyle='#14213d';c.beginPath();c.roundRect(-58,-18,52,38,[8,8,22,22]);c.fill();c.beginPath();c.roundRect(6,-18,52,38,[8,8,22,22]);c.fill();c.fillRect(-8,-12,16,7);c.strokeStyle='#14213d';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(-58,-10);c.lineTo(-66,-16);c.moveTo(58,-10);c.lineTo(66,-16);c.stroke();c.fillStyle='rgba(255,255,255,.4)';c.fillRect(-48,-10,14,5);c.fillRect(16,-10,14,5);},
  bow(c){[[-1],[1]].forEach(([d])=>{path(c,[[0,0],[d*54,-30],[d*54,30]]);c.fillStyle='#ff7aa8';c.fill();c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#14213d';c.stroke();});c.fillStyle='#e5487f';c.beginPath();c.arc(0,0,12,0,7);c.fill();c.stroke();},
  flower(c){for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);c.fillStyle=i%2?'#ff9ec4':'#ffc2dc';c.strokeStyle='#14213d';c.lineWidth=4;c.beginPath();c.ellipse(0,-30,16,24,0,0,7);c.fill();c.stroke();c.restore();}c.fillStyle='#f4b942';c.beginPath();c.arc(0,0,15,0,7);c.fill();c.lineWidth=4;c.strokeStyle='#14213d';c.stroke();},
  mustache(c){c.fillStyle='#14213d';c.beginPath();c.moveTo(0,-8);c.bezierCurveTo(-20,-24,-50,-14,-58,6);c.bezierCurveTo(-40,0,-26,10,-10,12);c.bezierCurveTo(-6,14,-2,10,0,8);c.bezierCurveTo(2,10,6,14,10,12);c.bezierCurveTo(26,10,40,0,58,6);c.bezierCurveTo(50,-14,20,-24,0,-8);c.fill();}
};
const KEYS=Object.keys(ART);
function drawSticker(c,s,W,live){const bob=live?Math.sin(tNow*2.4+s.x*9)*.012:0,wob=live?Math.sin(tNow*3+s.y*7)*.06:0,pop=s.born?clamp((tNow-s.born)/.45,0,1):1,ov=1+(pop<1?Math.sin(pop*Math.PI)*.35-(1-pop)*.9:0);c.save();c.translate(s.x*W,(s.y+bob)*W);c.rotate(s.r+wob);const k=s.s*W/130*Math.max(.01,ov);c.scale(k,k);ART[s.t](c);c.restore();}

// ---------- live effects: animated overlays that also end up in the photo ----------
const EFFECTS=[['none','None'],['confetti','Confetti'],['hearts','Hearts'],['snow','Snow'],['stars','Stars'],['bubbles','Bubbles']];
const PT=[];let tNow=0;
const COL=['#e5483a','#f4b942','#2a9d8f','#ff7aa8','#ffffff','#7cc6ff'];
function spawn(n,from){for(let i=0;i<n;i++){const k=fxKind,top=from!=='burst';
  const p={k,x:Math.random(),y:top?-.06:.5,vx:(Math.random()-.5)*.05,vy:.1+Math.random()*.16,r:.016+Math.random()*.022,a:Math.random()*6.3,va:(Math.random()-.5)*6,ph:Math.random()*6.3,c:COL[i%COL.length],l:1};
  if(k==='hearts'){p.vy=-.1-Math.random()*.12;p.y=1.06;p.r*=1.5;p.c=['#e5483a','#ff7aa8','#ff9ec4'][i%3];}
  if(k==='bubbles'){p.vy=-.07-Math.random()*.1;p.y=1.06;p.r*=2;}
  if(k==='snow'){p.vy=.05+Math.random()*.08;p.r*=.75;p.c='#ffffff';}
  if(k==='stars'){p.y=Math.random();p.vy=0;p.vx=0;p.r*=1.5;p.l=0;p.c=i%2?'#fff4c2':'#ffffff';}
  if(from==='burst'){const a=Math.random()*6.3,v=.25+Math.random()*.5;p.k='confetti';p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v-.2;p.l=1.4;p.g=1;p.x=.5;}
  PT.push(p);}}
function stepFx(dt){
  if(fxKind!=='none'&&PT.filter(p=>!p.g).length<(fxKind==='stars'?18:fxKind==='snow'?55:34)&&Math.random()<dt*(fxKind==='stars'?10:fxKind==='snow'?26:14))spawn(1);
  for(let i=PT.length-1;i>=0;i--){const p=PT[i];
    if(p.k==='stars'){p.l+=dt*(p.up===false?-1.2:1.2);if(p.l>1.4)p.up=false;if(p.l<=0&&p.up===false){PT.splice(i,1);}continue;}
    p.ph+=dt*2;p.x+=(p.vx+(p.k==='snow'||p.k==='hearts'||p.k==='bubbles'?Math.sin(p.ph)*.04:0))*dt;p.y+=p.vy*dt;p.a+=p.va*dt;
    if(p.g){p.vy+=.7*dt;p.l-=dt*.55;}
    if(p.y>1.1||p.y<-.1&&p.vy<0||p.x<-.1||p.x>1.1||p.l<=0)PT.splice(i,1);}}
function drawFx(c,w){
  c.save();c.globalCompositeOperation='source-over';
  PT.forEach(p=>{const x=p.x*w,y=p.y*w,r=p.r*w;c.save();c.translate(x,y);c.rotate(p.a);c.globalAlpha=clamp(p.l,0,1);
    if(p.k==='confetti'){c.fillStyle=p.c;c.scale(1,Math.abs(Math.cos(p.ph*1.5))*.8+.2);c.fillRect(-r,-r*.5,r*2,r);}
    else if(p.k==='hearts'){c.rotate(-p.a+Math.sin(p.ph)*.4);c.fillStyle=p.c;c.strokeStyle='#14213d';c.lineWidth=r*.28;c.beginPath();const u=r/22;c.moveTo(0,18*u);c.bezierCurveTo(-30*u,0,-22*u,-24*u,0,-9*u);c.bezierCurveTo(22*u,-24*u,30*u,0,0,18*u);c.fill();c.stroke();}
    else if(p.k==='snow'){const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#fff');g.addColorStop(.5,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,r*1.2,0,7);c.fill();}
    else if(p.k==='stars'){const k=Math.sin(clamp(p.l,0,1.4)/1.4*Math.PI),q=r*(.3+k);c.globalAlpha=k;c.fillStyle=p.c;c.shadowColor='#fff4c2';c.shadowBlur=q*.8;c.rotate(-p.a+.78);c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?q*.22:q;c.lineTo(Math.cos(a)*d,Math.sin(a)*d);}c.closePath();c.fill();}
    else if(p.k==='bubbles'){const g=c.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.8,'rgba(160,220,255,.14)');g.addColorStop(1,'rgba(255,255,255,.5)');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=Math.max(1,r*.06);c.stroke();}
    c.restore();});
  c.restore();}

// ---------- filters ----------
function applyFilter(c,w){
  const f=P[filter];if(!f)return;
  if(f.pix){const t=applyFilter.t||(applyFilter.t=document.createElement('canvas'));t.width=t.height=f.pix;const tc=t.getContext('2d');tc.drawImage(c.canvas,0,0,f.pix,f.pix);c.imageSmoothingEnabled=false;c.drawImage(t,0,0,w,w);c.imageSmoothingEnabled=true;}
  const id=c.getImageData(0,0,w,w),d=id.data,n=d.length,[tr,tg,tb]=f.t;
  for(let i=0;i<n;i+=4){
    let r=d[i],g=d[i+1],b=d[i+2];const y=.299*r+.587*g+.114*b;
    r=y+(r-y)*f.sat;g=y+(g-y)*f.sat;b=y+(b-y)*f.sat;
    r=(r-128)*f.con+128+f.br+tr;g=(g-128)*f.con+128+f.br+tg;b=(b-128)*f.con+128+f.br+tb;
    if(f.grain){const nz=(Math.random()-.5)*f.grain*2;r+=nz;g+=nz;b+=nz;}
    d[i]=r<0?0:r>255?255:r;d[i+1]=g<0?0:g>255?255:g;d[i+2]=b<0?0:b>255?255:b;
  }
  c.putImageData(id,0,0);
  if(f.tint){const g=c.createLinearGradient(0,0,0,w);g.addColorStop(0,f.tint[0]);g.addColorStop(1,f.tint[1]);c.globalCompositeOperation='soft-light';c.fillStyle=g;c.fillRect(0,0,w,w);c.globalCompositeOperation='source-over';}
  if(f.vig){const g=c.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+f.vig+')');c.fillStyle=g;c.fillRect(0,0,w,w);}
}
// one square picture: camera (mirrored, centre-cropped), filter, stickers
function render(c,w,withStickers){
  const vw=vid.videoWidth,vh=vid.videoHeight;
  if(vw){const s=Math.min(vw,vh);c.save();c.translate(w,0);c.scale(-1,1);c.drawImage(vid,(vw-s)/2,(vh-s)/2,s,s,0,0,w,w);c.restore();}
  else{c.fillStyle='#0d1426';c.fillRect(0,0,w,w);}
  applyFilter(c,w);
  if(withStickers)stickers.forEach((s,i)=>{drawSticker(c,s,w,c===lctx);if(i===sel&&c===lctx){c.save();c.translate(s.x*w,s.y*w);c.rotate(s.r);const k=s.s*w/2.4;c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([6,5]);c.strokeRect(-k,-k,k*2,k*2);c.restore();}});
}
function twinkle(w){stickers.forEach(s=>{if(Math.random()<.06){const a=Math.random()*6.3,d=s.s*.5*(.8+Math.random()*.4);PT.push({k:'stars',x:s.x+Math.cos(a)*d,y:s.y+Math.sin(a)*d,vx:0,vy:0,r:.012+Math.random()*.014,a:0,va:0,ph:0,c:'#fff4c2',l:0,tw:1});}});}
let lastT=performance.now();
function loop(now){const dt=Math.min(.05,((now||performance.now())-lastT)/1000);lastT=now||performance.now();tNow+=dt;stepFx(dt);twinkle();render(lctx,live.width,true);drawFx(lctx,live.width);requestAnimationFrame(loop);}

// ---------- camera ----------
async function startCamera(){
  const m=$('#msg');
  try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});vid.srcObject=st;await vid.play();camOk=true;m.classList.add('hide');}
  catch(e){camOk=false;m.classList.remove('hide');m.textContent='The camera is off. Allow camera access for this page, then reload it.';$('#shutter').disabled=true;}
}

// ---------- trays ----------
function buildTrays(){
  const fr=$('#filters');
  FILTERS.forEach(([k,name])=>{
    const b=document.createElement('button');b.className='chip'+(k===filter?' on':'');b.setAttribute('aria-label',name+' filter');
    const t=document.createElement('canvas');t.width=t.height=96;b.appendChild(t);b.appendChild(document.createTextNode(name));b.dataset.k=k;
    b.onclick=()=>{filter=k;fr.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));};fr.appendChild(b);
  });
  const er=$('#effects');
  EFFECTS.forEach(([k,name])=>{const b=document.createElement('button');b.className='chip fxc'+(k===fxKind?' on':'');b.setAttribute('aria-label',name+' effect');
    const t=document.createElement('canvas');t.width=t.height=96;b.appendChild(t);b.appendChild(document.createTextNode(name));b.dataset.k=k;fxIcon(t.getContext('2d'),k);
    b.onclick=()=>{fxKind=k;PT.length=0;if(k!=='none')spawn(k==='stars'?10:18,'burst0');er.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));};er.appendChild(b);});
  const sr=$('#stickers');
  KEYS.forEach(k=>{const b=document.createElement('button');b.className='stk';b.setAttribute('aria-label','Add a '+k+' sticker');
    const t=document.createElement('canvas');t.width=t.height=88;const c=t.getContext('2d');c.translate(44,44);c.scale(.78,.78);ART[k](c);b.appendChild(t);
    b.onclick=()=>{stickers.push({born:tNow,t:k,x:.5+(Math.random()-.5)*.2,y:.5+(Math.random()-.5)*.2,s:.34,r:(Math.random()-.5)*.4});sel=stickers.length-1;syncBar();};sr.appendChild(b);});
  const fm=$('#frames');
  FRAMES.forEach(([col,name],i)=>{const b=document.createElement('button');b.className='sw'+(i===frame?' on':'');b.style.background=col;b.setAttribute('aria-label',name+' frame');b.onclick=()=>{frame=i;fm.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b));};fm.appendChild(b);});
}
function fxIcon(c,k){c.fillStyle='#14213d';c.fillRect(0,0,96,96);const save=[fxKind];
  if(k==='none'){c.strokeStyle='#f7f0e1';c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(48,48,22,0,7);c.moveTo(32,64);c.lineTo(64,32);c.stroke();return;}
  const keep=PT.splice(0);fxKind=k;for(let i=0;i<9;i++){PT.push({k,x:.15+(i*37%70)/100,y:.2+(i*53%60)/100,r:.06+(i%3)*.012,a:i,va:0,ph:i,c:COL[i%COL.length],l:.7,vx:0,vy:0});}
  drawFx(c,96);PT.length=0;PT.push(...keep);fxKind=save[0];}
// filter thumbnails show the real filter on the live picture
function thumbs(){
  const t=document.createElement('canvas');t.width=t.height=96;const tc=t.getContext('2d',{willReadFrequently:true});const keep=filter;
  document.querySelectorAll('#filters .chip').forEach(b=>{filter=b.dataset.k;const vw=vid.videoWidth;if(vw){const s=Math.min(vw,vid.videoHeight);tc.save();tc.translate(96,0);tc.scale(-1,1);tc.drawImage(vid,(vw-s)/2,(vid.videoHeight-s)/2,s,s,0,0,96,96);tc.restore();}else{tc.fillStyle='#8a93a6';tc.fillRect(0,0,96,96);}applyFilter(tc,96);b.firstChild.getContext('2d').drawImage(t,0,0);});
  filter=keep;
}

// ---------- stickers on the picture: drag, size, turn, remove ----------
function syncBar(){$('#stbar').classList.toggle('hide',sel<0);}
let drag=null;
function pos(e){const r=live.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
live.addEventListener('pointerdown',e=>{const p=pos(e);let hit=-1;for(let i=stickers.length-1;i>=0;i--){const s=stickers[i];if(Math.hypot(p.x-s.x,p.y-s.y)<s.s*.45){hit=i;break;}}
  sel=hit;syncBar();if(hit>=0){drag={dx:stickers[hit].x-p.x,dy:stickers[hit].y-p.y};live.setPointerCapture(e.pointerId);}});
live.addEventListener('pointermove',e=>{if(!drag||sel<0)return;const p=pos(e);stickers[sel].x=clamp(p.x+drag.dx,0,1);stickers[sel].y=clamp(p.y+drag.dy,0,1);});
live.addEventListener('pointerup',()=>{drag=null;});
$('#stbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||sel<0)return;const s=stickers[sel],a=b.dataset.act;
  if(a==='big')s.s=Math.min(.9,s.s*1.18);else if(a==='small')s.s=Math.max(.12,s.s/1.18);else if(a==='turn')s.r+=.35;else{stickers.splice(sel,1);sel=-1;syncBar();}});

// ---------- taking the photos ----------
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');});$('#dots').style.visibility=mode==='strip'?'visible':'hidden';$('#hint').textContent=mode==='strip'?'Tap to take 4 photos in a row':'Tap to take one photo';});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function countdown(n){const c=$('#count');for(let i=n;i>0;i--){c.textContent=i;c.getAnimations().forEach(a=>a.cancel());c.animate([{transform:'scale(2.2) rotate(-8deg)',opacity:0},{transform:'scale(.92) rotate(2deg)',opacity:1,offset:.25},{transform:'scale(1)',opacity:1,offset:.4},{transform:'scale(.8)',opacity:.0}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'});ring(900);beep(i);await sleep(900);}c.textContent='';}
function ring(ms){const r=$('#ring');r.classList.remove('hide');r.getAnimations().forEach(a=>a.cancel());r.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:ms,easing:'linear'});}
let AC=null;function beep(i){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=i>1?520:780;g.gain.setValueAtTime(.001,AC.currentTime);g.gain.exponentialRampToValueAtTime(.18,AC.currentTime+.02);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.22);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.25);}catch(e){}}
function click(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*.08,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=AC.createBufferSource();s.buffer=b;const g=AC.createGain();g.gain.value=.5;s.connect(g).connect(AC.destination);s.start();}catch(e){}}
function shoot(){const c=document.createElement('canvas');c.width=c.height=720;const x=c.getContext('2d',{willReadFrequently:true});sel=-1;syncBar();render(x,720,true);drawFx(x,720);$('#flash').classList.remove('go');void $('#flash').offsetWidth;$('#flash').classList.add('go');return c;}
async function run(){
  if(busy||!camOk)return;busy=true;$('#shutter').disabled=true;sel=-1;syncBar();
  const n=mode==='strip'?4:1,shots=[];const dots=[...document.querySelectorAll('#dots i')];dots.forEach(d=>d.classList.remove('on'));
  for(let i=0;i<n;i++){await countdown(i?2:3);const sh=shoot();shots.push(sh);click();$('#ring').classList.add('hide');shake();if(n>1){fly(sh,dots[i]);dots[i].classList.add('on');}await sleep(450);}
  show(compose(shots));busy=false;$('#shutter').disabled=false;
}
function shake(){document.querySelector('.screen').animate([{transform:'scale(1.03)'},{transform:'scale(.985) rotate(-.4deg)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});}
function fly(cv,dot){const r=live.getBoundingClientRect(),d=dot.getBoundingClientRect(),im=document.createElement('canvas');im.width=im.height=160;im.getContext('2d').drawImage(cv,0,0,160,160);
  im.style.cssText='position:fixed;z-index:4;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;border:4px solid #fff;box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none;transform-origin:0 0';
  document.body.appendChild(im);const k=d.width/r.width;
  im.animate([{transform:'none',opacity:1},{transform:'translate(0,-8px) scale(.9) rotate(-2deg)',opacity:1,offset:.25},{transform:'translate('+(d.left-r.left)+'px,'+(d.top-r.top)+'px) scale('+k+') rotate(8deg)',opacity:.2}],{duration:620,easing:'cubic-bezier(.5,0,.2,1)'}).onfinish=()=>{im.remove();dot.animate([{transform:'scale(2)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});};}
function compose(shots){
  const pad=34,ph=480,n=shots.length,Wd=ph+pad*2,foot=n>1?96:110,Ht=pad+n*(ph+pad)+foot-(n>1?0:0);
  const c=document.createElement('canvas');c.width=Wd;c.height=Ht;const x=c.getContext('2d');
  const bg=FRAMES[frame][0],dark=['#14213d','#e5483a','#2a9d8f'].includes(bg);x.fillStyle=bg;x.fillRect(0,0,Wd,Ht);
  shots.forEach((s,i)=>{const y=pad+i*(ph+pad);x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=12;x.shadowOffsetY=4;x.drawImage(s,pad,y,ph,ph);x.restore();});
  x.fillStyle=dark?'#f7f0e1':'#14213d';x.textAlign='center';x.font='900 30px "Trebuchet MS",sans-serif';x.fillText('PHOTO BOOTH',Wd/2,Ht-foot+52);
  x.font='18px "Courier New",monospace';x.fillText(new Date().toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}),Wd/2,Ht-foot+82);
  return c;
}
let outBlob=null;
function show(c){c.toBlob(b=>{outBlob=b;const o=$('#out');o.src=URL.createObjectURL(b);$('#result').classList.remove('hide');o.getAnimations().forEach(a=>a.cancel());
  o.animate([{clipPath:'inset(0 0 100% 0)',transform:'translateY(-40px)'},{clipPath:'inset(0 0 0% 0)',transform:'none'}],{duration:1500,easing:'steps(24,end)'});
  document.querySelectorAll('#result .act').forEach((a,i)=>a.animate([{transform:'translateY(30px)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:1100+i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
  const keep=fxKind;fxKind='confetti';spawn(70,'burst');fxKind=keep;rbur=1;prn();},'image/png');}
let rbur=0;function prn(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();for(let i=0;i<12;i++){const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*.12;o.type='square';o.frequency.value=180+(i%3)*30;g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.11);}}catch(e){}}
$('#again').onclick=()=>{$('#result').classList.add('hide');URL.revokeObjectURL($('#out').src);document.querySelectorAll('#dots i').forEach(d=>d.classList.remove('on'));};
$('#save').onclick=()=>{if(!outBlob)return;const a=document.createElement('a');a.href=URL.createObjectURL(outBlob);a.download='photo-booth.png';document.body.appendChild(a);a.click();a.remove();};
$('#share').onclick=async()=>{if(!outBlob)return;const f=new File([outBlob],'photo-booth.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Photo Booth'});}catch(e){}}else $('#save').click();};
$('#shutter').onclick=run;

buildTrays();startCamera().then(()=>{thumbs();setInterval(()=>{if(!busy)thumbs();},1500);});
requestAnimationFrame(loop);
})();
