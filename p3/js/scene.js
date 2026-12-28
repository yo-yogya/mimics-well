const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>motionQuery.matches||state.quiet;
const scene=$('scene'), ctx=scene.getContext('2d');
const images={};
const ready=Promise.all(['blossoms','well','neutral','laugh','hurt'].map(name=>new Promise((ok,fail)=>{
  const img=images[name]=new Image();
  img.onload=ok;
  img.onerror=()=>fail(new Error('Cannot load '+name));
  img.src='assets/'+(name==='well'?'roofed-well':name)+'.png';
})));
const stars=Array.from({length:66},()=>({x:Math.random(),y:.2+Math.random()*.69,seed:Math.random()*30,size:.8+Math.random()*1.8}));
let stage,face='neutral',reactionAt=-1e5,particles=[],lastTime=0,raf;
let emergeAt=null;
function layout(){
  const box=scene.getBoundingClientRect(),w=box.width,h=box.height;
  const scale=Math.min(2,window.devicePixelRatio||1);
  const buffer=canvas(Math.round(w*scale),Math.round(h*scale));
  scene.width=buffer.width;scene.height=buffer.height;
  const bg=buffer.getContext('2d');
  bg.scale(scale,scale);ctx.setTransform(scale,0,0,scale,0,0);
  const top=h*(w/h<=.85 ? .285 : w/h<=1.1 ? .21 : .19);
  const wellH=h*(w/h<=.6 ? .557 : .585)-top;
  const wy=top+($('board').classList.contains('finished') ? h*.06 : 0);
  const wellW=Math.min(wellH*.86,w*.39);
  const rim=wy+.84*wellH;
  const size=Math.min(wellH*.58,wellW*.68);
  const ratio=images.blossoms.naturalWidth/images.blossoms.naturalHeight;
  const fieldW=Math.max(w,h*ratio),fieldH=Math.max(h,w/ratio);
  bg.imageSmoothingEnabled=false;
  bg.drawImage(images.blossoms,(w-fieldW)/2,(h-fieldH)*.43,fieldW,fieldH);
  let gradient=bg.createLinearGradient(0,0,0,h);
  for(const [y,opacity] of [[0,.36],[.15,.34],[.3,.1],[.46,.08],[.59,.52],[.68,.61],[.9,.76],[1,.95]]){
    gradient.addColorStop(y,'rgba(4,4,24,'+opacity+')');
  }
  bg.fillStyle=gradient;bg.fillRect(0,0,w,h);
  const glow=bg.createRadialGradient(w/2,rim-size*.4,0,w/2,rim-size*.4,size*.75);
  glow.addColorStop(0,'#85bcff83');glow.addColorStop(1,'#7187ff00');
  bg.fillStyle=glow;bg.fillRect(0,0,w,h);
  bg.save();bg.translate(w/2,wy+wellH*.90);bg.scale(1,.16);
  const shadow=bg.createRadialGradient(0,0,wellW*.25,0,0,wellW*.65);
  shadow.addColorStop(0,'#03031bf5');shadow.addColorStop(1,'#03031b00');
  bg.fillStyle=shadow;bg.fillRect(-wellW,-wellW,2*wellW,2*wellW);bg.restore();
  // Exclude transparent side margins from the roofed sprite's layout.
  bg.drawImage(images.well,250,0,754,1254,(w-wellW)/2,wy,wellW,wellH);
  stage={w,h,wellW,wellH,wy,rim,size,buffer};
}
const actionArt=['sword','shield','feather'].map(icon);
let action;
function react(result,move){
  action=move;
  face=result==='hit'?'hurt':result==='hurt'?'laugh':'neutral';
  reactionAt=performance.now();
  const {w,rim,size}=stage;
  particles=Array.from({length:20},(_,i)=>{
    const theta=i*Math.PI/10;
    return {x:w/2+Math.cos(theta)*size*.29,y:rim-size*.47+Math.sin(theta)*size*.36,
      vx:Math.cos(theta)*size*.46,vy:Math.sin(theta)*size*.42,size:size*(.01+.018*Math.random()),color:result==='hit'?'#ffeb9d':result==='hurt'?'#ff687c':'#adebff'};
  });
}
function drawMimic(t){
  if(emergeAt===null)return;
  const {w,size,rim,wellW}=stage;
  const age=t-reactionAt,quiet=reduced(),final=state.game.end;
  const blend=quiet?(final||age<1200?1:0):Math.min(1,age/185,final?1:Math.max(0,(1250-age)/195));
  const hurt=face==='hurt',laugh=face==='laugh';
  const hit=quiet?0:Math.max(0,1-age/485);
  const squash=Math.sin(Math.PI*blend);
  const rise=quiet?0:Math.sin(t*.0028)*.012;
  const dx=hurt?Math.sin(age*.07)*hit*.053:0;
  const lift=laugh?Math.abs(Math.sin(age*.015))*hit*.115:0;
  const stretch=1+rise+lift-squash*.075-(hurt?hit*.065:0);
  ctx.save();
  // Only the front edge of the well occludes the shoulders.
  ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(w,0);ctx.lineTo(w,rim-wellW*.052);
  ctx.lineTo(w/2+wellW*.36,rim-wellW*.038);
  ctx.quadraticCurveTo(w/2,rim+wellW*.05,w/2-wellW*.36,rim-wellW*.038);
  ctx.lineTo(0,rim-wellW*.052);ctx.closePath();ctx.clip();
  // The existing rim clip hides the body as it rises from below the well.
  const progress=quiet ? 1 : Math.min(1,Math.max(0,(t-emergeAt)/700));
  const depth=(1+Math.cos(Math.PI*progress))*.53;
  ctx.translate(w/2+dx*size,rim+size*(.02+depth));
  ctx.scale(1+squash*.07-rise*.35,stretch);
  ctx.rotate(hurt?hit*.08:0);
  const draw=(key,offset,alpha)=>{
    ctx.globalAlpha=alpha;
    ctx.drawImage(images[key],size*(-.5+offset),-size,size,size);
  };
  ctx.imageSmoothingEnabled=false;
  if(face==='neutral'||blend<1)draw('neutral',.016,1);
  if(face!=='neutral'&&blend>0)draw(face,hurt?-.018:0,blend);
  ctx.restore();
  if(!quiet&&age<550){
    const dt=age/550;
    for(const p of particles){
      ctx.fillStyle=p.color;ctx.globalAlpha=1-dt;
      ctx.fillRect(p.x+p.vx*dt,p.y+p.vy*dt+size*dt*dt*.23,p.size,p.size);
    }
    ctx.globalAlpha=1;
  }
}
// Draw relative to the rim, so action effects follow the well on resize.
function drawAction(progress){
  const {w,rim,size}=stage;
  const sprite=actionArt[action];
  const t=1-(1-progress)**2;
  ctx.save();
  ctx.translate(w/2,rim-size*.33);
  ctx.scale(size,size);
  ctx.imageSmoothingEnabled=false;
  const stamp=(x,y,angle,width,alpha)=>{
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.globalAlpha=alpha*Math.min(1,(1-progress)*3);
    ctx.drawImage(sprite,-width/2,-width/2,width,width);
    ctx.restore();
  };
  if(action===0){
    // Strike leaves a bright, tapered diagonal cut.
    ctx.globalAlpha=1-progress;
    ctx.rotate(-.74);
    for(const [color,thickness] of [['#ff5356',.065],['#fff5b8',.026]]){
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(-.69,0);
      ctx.lineTo(t*.64-.34,-thickness);
      ctx.lineTo(t*1.38-.69,0);
      ctx.lineTo(t*.64-.34,thickness);
      ctx.fill();
    }
    stamp(t*1.38-.69,0,1.35-t*.7,.37,1);
  }else if(action===1){
    ctx.globalAlpha=1-progress;
    ctx.strokeStyle='#88f7ff';
    ctx.lineWidth=.023;
    ctx.beginPath();
    ctx.arc(0,0,.12+t*.38,0,Math.PI*2);
    ctx.stroke();
    stamp(0,.25*(1-t),0,.18+.3*t,1);
  }else if(action===2){
    for(let i=3;i>=0;i--){
      const u=t-i*.09;
      if(u>=0)stamp(1.12*u-.56,-.18*Math.sin(u*Math.PI*2),u*2-.7,.33,1-i*.26);
    }
  }
  ctx.restore();
}
function frame(now){
  if(document.hidden)return;
  const quiet=reduced();
  if(now-lastTime>=(quiet?120:now-reactionAt<1300 || (emergeAt!==null && now-emergeAt<700)?12:31)){
    lastTime=now;
    const {w,h,buffer}=stage;
    ctx.drawImage(buffer,0,0,w,h);
    if(!quiet){
      const t=now/1000;
      for(const s of stars){
        const x=s.x*w+Math.sin(t*.72+s.seed)*16,y=s.y*h+Math.cos(t*.46+s.seed)*13;
        const bright=(.5+.5*Math.cos(t*1.7+s.seed))**2;
        ctx.globalAlpha=.86*bright;ctx.fillStyle='#fff5aa';ctx.fillRect(x,y,s.size,s.size);
        ctx.globalAlpha=.16*bright;ctx.fillRect(x-s.size,y-s.size,3*s.size,3*s.size);
      }
      ctx.globalAlpha=1;
    }
    drawMimic(now);
    const age=now-reactionAt;
    if(!quiet && age>=0 && age<420)drawAction(age/420);
  }
  raf=requestAnimationFrame(frame);
}
ready.then(()=>{
  layout();
  new ResizeObserver(layout).observe(scene);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);
    if(!document.hidden)frame(performance.now());
  });
  frame(performance.now());
});
