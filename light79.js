/* Quantelligence AI • full-frame camera, light trails and security dial. The optional typing loop is loaded only as needed. */
(() => {
  'use strict';
  const box = document.getElementById('scene63');
  if (!box || !window.requestAnimationFrame || !window.matchMedia) return;
  const plate = box.querySelector('.plate63'), picture = plate.querySelector('img');
  const control = document.querySelector('.motion63');
  const orbit=document.querySelector('.orbit70'),ring=document.querySelector('.ring70'),pulse=document.querySelector('.pulse70');
  const screen=document.querySelector('.field73');
  const laptop=document.querySelector('.photo72');
  const typing=laptop && laptop.querySelector('.typing75');
  let sealVisible = false, screenVisible = false, laptopVisible = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  const pause = 'Pause the animated background', play = 'Play the animated background';
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx || !control) return;
  let still = reduced.matches || mobile.matches || Boolean(navigator.connection?.saveData), present = true, started = false, previous = 0, tick = 0, raf = 0;
  let scale = 1, total = 0, pointerX = 0, pointerY = 0, lookX = 0, lookY = 0;
  const tau = 2 * Math.PI, {sin, cos} = Math;
  let seed = 193;
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  function layer(w,h) {
    const node = document.createElement('canvas');
    node.width = w; node.height = h;
    return node;
  }
  function star(r,g,b) {
    const img=layer(32,32), c=img.getContext('2d');
    const ink=c.createRadialGradient(16,16,0,16,16,16);
    for(const [u,a] of [[0,1],[.16,.94],[.27,.48],[.5,.15],[1,0]])
      ink.addColorStop(u,'rgba('+r+','+g+','+b+','+a+')');
    c.fillStyle=ink;c.fillRect(0,0,32,32);
    return img;
  }
  const lights=[star(37,130,255),star(17,203,255),star(98,239,255),star(226,255,255)];
  function flash(x,y,size,alpha,color) {
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha));
    ctx.drawImage(lights[color],x-size*.5,y-size*.5,size,size);
  }
  const dust=Array.from({length:750},(_,i)=>({
    start:rand(),a:rand()*tau,depth:rand(),spin:rand()*.66+.32,
    speed:.078+.084*rand(),spread:(rand()+rand()-1)*167,
    tint:Math.floor(rand()*3.32),size:5+rand()**3*22,lane:i%5,focus:rand()
  }));
  function stream(t) {
    // Layered ribbons behind the face. The near particles travel faster.
    const bands=[94,202,417,571,815];
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<total;i++) {
      const d=dust[i], z=d.depth, a=d.a+t*d.spin, k=d.lane;
      const u=(d.start+t*d.speed*(.58+z*.74))%1;
      const x=-52+u*(k===0?673:k===4?544:590)+18*cos(a)+lookX*z*15;
      const y=bands[k]+d.spread+sin(a)*20*z+33*sin(4.5*u+t*.66+k)
          + (k===4?-114*u:k===1?-55*u:22*u)+lookY*z*14;
      const fade=Math.min(1,7*u,9*(1-u));
      const twinkle=.56+.44*sin(1.64*a+u*5);
      const size=d.size*(.69+.66*z);
      flash(x,y,size,fade*(.25+.69*twinkle),d.tint);
      if(d.focus>.977) flash(x,y,67*z+16,.16*fade*twinkle,1);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  // Profile measured in the coordinate system of the original 1536 by 1024 image.
  const contour=[[600,125],[644,141],[679,164],[722,215],[754,278],[774,335],
    [783,374],[781,406],[775,435],[784,464],[812,507],[847,548],
    [859,575],[851,593],[825,604],[796,616],[790,631],[804,661],
    [801,676],[788,689],[771,696],[784,708],[783,725],[765,740],
    [755,751],[762,790],[751,817],[726,834],[697,837],[646,820],[599,791],[554,744]];
  const nodes=[];
  for(let i=0;i<contour.length-1;i++){
    const [x,y]=contour[i], [xx,yy]=contour[i+1];
    const steps=Math.ceil(Math.hypot(xx-x,yy-y)/5);
    for(let j=0;j<steps;j++)nodes.push([x+(xx-x)*j/steps,y+(yy-y)*j/steps,rand()*tau]);
  }
  // Project lights over a curved volume inside the contour. Depth affects
  // both apparent size and the light's parallax, independently of the photo.
  const veil=Array.from({length:330},()=>{
    const d=rand()*2-1, r=Math.sqrt(1-d*d);
    return {y:481+d*300,r,phase:rand()*tau,shimmer:rand()*tau,rate:.067+rand()*.12};
  });

  // Project particles along curved paths at different depths across the foreground.
  // Leave the actual profile free of bright streaks. No clipping or copying the face.
  const forward=Array.from({length:390},(_,i)=>({
    f:rand(),lane:i%4,depth:rand(),radius:rand(),phi:rand()*tau,
    jitter:rand()-.5,speed:.068+rand()*.10,size:6+rand()**3*16,tint:1+Math.floor(rand()*3)
  }));
  const lanesY=[210,431,639,835], slopes=[-94,-14,101,-43];
  function path(k,u,t){
    const y=lanesY[k];
    return y+sin(u*4.6+k*2+t*.48)*32+sin(t*.72+k+u*7)*11+u*slopes[k];
  }
  function inFront(t){
    ctx.save();ctx.globalCompositeOperation='lighter';
    const starts=[742,796,841,734];
    for(let i=0;i<4;i++){
      const left=starts[i],range=1570-left;
      ctx.beginPath();
      for(let j=0;j<=42;j++){
        const u=j/42,y=path(i,u,t);
        if(!j)ctx.moveTo(left,y);else ctx.lineTo(left+range*u,y);
      }
      ctx.lineWidth=1.1;ctx.strokeStyle='#52ceff';ctx.globalAlpha=.19;ctx.stroke();
      for(let j=0;j<2;j++){
        const u=(t*(.107+.012*i)+i*.193+j*.5)%1, fade=Math.min(1,u*7,(1-u)*7);
        const x=left+range*u,y=path(i,u,t);
        flash(x,y,60,.19*fade,1);flash(x,y,17,.92*fade,3);
      }
    }
    const n=total<500?218:forward.length;
    for(let i=0;i<n;i++){
      const d=forward[i],k=d.lane,phase=d.phi+t*(.4+.42*d.depth);
      const u=(d.f+t*d.speed*(.58+d.depth*.6))%1;
      const z=cos(phase)*d.radius*86+110*d.depth-55;
      const lens=840/(840-z);
      const left=starts[k],envelope=Math.min(1,u*5,(1-u)*7);
      const x=left+u*(1610-left)*lens+lookX*z*.085;
      const y=path(k,u,t)+(d.jitter*92+sin(phase)*d.radius*52+lookY*z*.09)*lens;
      const amp=(.54+.35*sin(t*1.6+d.phi+u*3))*envelope;
      flash(x,y,d.size*lens,amp*(.48+.38*d.depth),d.tint);
      if(d.radius>.956)flash(x,y,(58+z*.14)*lens,.16*amp,1);
    }
    // Sweep the chart and translucent data window with soft light.
    for(const [x,y,w,h,rate,offset] of [[137,175,388,174,.17,0],[821,611,278,189,.21,.3],[238,808,342,164,.115,.63]]){
      const u=(offset+t*rate)%1, alpha=sin(u*Math.PI)**2;
      const g=ctx.createLinearGradient(x+w*u-54,y,x+w*u+5,y);
      g.addColorStop(0,'rgba(63,195,255,0)');g.addColorStop(.97,'rgba(80,224,255,.17)');g.addColorStop(1,'rgba(162,248,255,.7)');
      ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x+w*u-54,y,59,h);
      flash(x+w*u+5,y+h*.32,67,.23*alpha,2);
    }
    ctx.restore();
  }
  function face(t){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const wave=((t*.167+.15)%1);
    for(let i=0;i<nodes.length;i++) {
      const [x,y,p]=nodes[i], d=Math.abs(i/nodes.length-wave);
      const amp=Math.exp(-d*d*840)+Math.exp(-840*(1-d)**2);
      flash(x+2*sin(p+t),y+cos(p+t)*2,7+amp*15,.31+.19*sin(2*t+p)+amp*.65,2);
      if(amp>.86)flash(x,y,54,amp*.14,1);
    }
    for(const v of veil){
      const theta=v.phase+t*v.rate, z=cos(theta)*v.r;
      if(z<0)continue;
      const x=628+sin(theta)*v.r*136+z*lookX*8;
      const y=v.y+sin(v.shimmer+t)*3+z*lookY*8;
      const light=.5+.5*cos(v.shimmer+t*1.95);
      flash(x,y,6+10*z,z*(.12+light*.61),3);
    }
    for(let i=0;i<44;i++) {
      const u=(i/44+t*.024)%1;
      const y=230+u*498, x=519+46*sin(2.4*u+2.6)+22*sin(t*.71+i*9);
      flash(x,y,13+7*cos(i),Math.sin(u*Math.PI)*(.5+.39*sin(i+t*2)),2);
    }
    flash(733,467,80,.11+.08*sin(t*1.7),2);
    ctx.restore();
  }

  function paint(){
    const t=tick, z=1.058+.014*sin(.53*t-.44);
    // One rigid, overscanned camera. Even the far right code and the charts
    // are part of the same exposure as the face. Keep all four corners covered.
    const dx=21*sin(.72*t)+5*lookX, dy=14*sin(.91*t+.72)+3.6*lookY;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.save();
    ctx.translate(768+dx,512+dy);
    ctx.scale(z,z);ctx.translate(-768,-512);
    ctx.drawImage(picture,0,0,1536,1024);
    stream(t);face(t);inFront(t);
    ctx.restore();
    if(sealVisible)paintSeal(t);
  }
  function paintSeal(t) {
    if(orbit){
      const ax=2.65*sin(.72*t+.88)-lookX*1.18,ay=2.85*sin(.91*t+1.48)-lookY;
      orbit.style.transform='translate3d('+ax.toFixed(3)+'%,'+ay.toFixed(3)+'%,0) scale('+(1+.021*sin(.64*t)).toFixed(4)+')';
    }
    if(ring)ring.style.transform='rotate('+((t*18)%360).toFixed(2)+'deg)';
    if(pulse)pulse.style.transform='rotate('+((t*-11.2)%360).toFixed(2)+'deg)';
  }
  function size() {
    const w=plate.clientWidth;
    if(!w)return;
    const px=Math.ceil(Math.min(w*Math.min(devicePixelRatio||1,1.65),w<720?990:1440)/3)*3;
    scale=px/1536;total=w<720?345:dust.length;
    canvas.width=px;canvas.height=px*2/3;
    paint();
    picture.style.opacity='0';
  }
  function run(now) {
    if((!present&&!sealVisible)||document.hidden||still)return;
    if(!previous)previous=now-42;
    const elapsed=now-previous;
    if(elapsed>=(total<500?39:31)) {
      previous=now;tick+=Math.min(.075,elapsed*.001);
      lookX+=(pointerX-lookX)*.074;lookY+=(pointerY-lookY)*.074;
      if(present)paint();else if(sealVisible)paintSeal(tick);
    }
    raf=requestAnimationFrame(run);
  }
  // The animation and this silent clip share one motion control. Keep the
  // poster underneath until playing fires, then freeze the frame on pause.
  const connection=navigator.connection;
  let requested=false, blocked=false, optedIn=false, sequence=0;
  function showPoster() {
    blocked=true;
    requested=false;
    ++sequence;
    typing.dataset.ready='false';
  }
  function syncTyping(active) {
    if(!typing)return;
    const run=active && !blocked && (optedIn || !connection?.saveData);
    if(run===requested)return;
    requested=run;
    const attempt=++sequence;
    if(!run){
      typing.pause();
      return;
    }
    try {
      typing.muted=true;
      if(!typing.getAttribute('src') || typing.error)typing.src=typing.dataset.src;
      const promise=typing.play();
      // The browser may reject an old request after a pause or fast scroll.
      if(promise)promise.catch(()=>{if(sequence===attempt)showPoster()});
    } catch {showPoster()}
  }
  if(typing) {
    typing.addEventListener('playing',()=>{
      if(!requested || typing.paused || typing.error)return;
      typing.dataset.ready='true';
    });
    typing.addEventListener('error',showPoster);
    connection?.addEventListener?.('change',sync);
  }
  function sync() {
    if(!started)return;
    cancelAnimationFrame(raf);previous=0;
    control.dataset.still=String(still);
    // Keep the decorative image in sync without starting a second animation loop.
    if(screen)screen.dataset.running=String(screenVisible&&!still&&!document.hidden);
    const active=laptopVisible&&!still&&!document.hidden;
    if(laptop)laptop.dataset.running=String(active);
    syncTyping(active);
    control.title=still?play:pause;
    control.setAttribute('aria-label',control.title);
    if((present||sealVisible)&&!document.hidden&&!still)raf=requestAnimationFrame(run);
  }
  function init() {
    if(started || picture.naturalWidth!==1536 || picture.naturalHeight!==1024)return;
    
    const host=document.createElement('div');
    host.className='suns63';
    canvas.style.display='block';canvas.style.width='100%';canvas.style.height='100%';
    if(host.attachShadow)host.attachShadow({mode:'open'}).append(canvas);
    else host.append(canvas);
    plate.append(host);
    started=true;size();control.hidden=false;
    control.addEventListener('click',()=>{
      still=!still;
      // A deliberate Play allows a retry and overrides data saving for this page.
      if(!still){optedIn=true;blocked=false}
      sync();
    });
    const adjust=e=>{still=e.matches || ((mobile.matches || Boolean(connection?.saveData)) && !optedIn);sync()};
    if(reduced.addEventListener)reduced.addEventListener('change',adjust);
    else reduced.addListener(adjust);
    document.addEventListener('visibilitychange',sync);
    if('ResizeObserver' in window)new ResizeObserver(size).observe(plate);
    else window.addEventListener('resize',size);
    if('IntersectionObserver' in window){
      const inView=new IntersectionObserver(items=>{
        for(const entry of items){
          if(entry.target===box)present=entry.isIntersecting;
          if(entry.target===orbit)sealVisible=entry.isIntersecting;
          if(entry.target===screen)screenVisible=entry.isIntersecting;
          if(entry.target===laptop)laptopVisible=entry.isIntersecting;
        }
        sync();
      });
      inView.observe(box);
      if(orbit)inView.observe(orbit);
      if(screen)inView.observe(screen);
      if(laptop)inView.observe(laptop);
    }else{
      sealVisible=Boolean(orbit);
      screenVisible=Boolean(screen);
      laptopVisible=Boolean(laptop);
    }
    const hero=box.parentElement;
    hero.addEventListener('pointermove',e=>{
      if(still||e.pointerType!=='mouse')return;
      const bounds=hero.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return;
      pointerX=(e.clientX-bounds.left)/bounds.width*2-1;
      pointerY=(e.clientY-bounds.top)/bounds.height*2-1;
    },{passive:true});
    hero.addEventListener('pointerleave',()=>{pointerX=pointerY=0});
    sync();
  }
  // The HTML image remains the fallback if the renderer cannot initialize.
  canvas.addEventListener('contextlost',()=>{picture.style.opacity='1';canvas.style.visibility='hidden'});
  canvas.addEventListener('contextrestored',()=>{if(started){size();canvas.style.visibility='visible'}});
  if(picture.complete)init();else picture.addEventListener('load',init,{once:true});
})();
