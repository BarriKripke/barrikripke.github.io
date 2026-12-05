'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('bubble-board'), ctx = canvas.getContext('2d');
  const scoreEl=$('score'), bestEl=$('best'), comboEl=$('combo'), timeEl=$('time'), status=$('status');
  const startBtn=$('start'), pauseBtn=$('pause');
  const SIZE=480, ROUND_SECONDS=45, BEST_KEY='bubble-pop.best';
  const palettes=[['#6df0ff','#278dff'],['#ffd3fb','#c43fe8'],['#a7ffb5','#08ae7f'],['#fff1a1','#ff9b37']];
  let bubbles=[], particles=[], running=false, paused=false, frameId=0, last=0;
  let spawnAcc=0, score=0, streak=0, timeLeft=ROUND_SECONDS;
  let best=Math.max(0,Number(Arcade.get(BEST_KEY,0))||0);
  bestEl.textContent=String(best);

  function resize(){
    const w=canvas.getBoundingClientRect().width || 480;
    const dpr=Math.min(2,window.devicePixelRatio || 1);
    canvas.width=Math.max(1,Math.round(w*dpr));
    canvas.height=canvas.width;
    ctx.setTransform(canvas.width/SIZE,0,0,canvas.width/SIZE,0,0);
    render(performance.now());
  }
  addEventListener('resize',resize,{passive:true});
  const text = s => {status.textContent=s;};
  const updateMetrics = () => {scoreEl.textContent=String(score);comboEl.textContent='x'+(1+Math.min(5,Math.floor(streak/3)));timeEl.textContent=String(Math.ceil(timeLeft));};
  function freshBubble(){
    const type=Math.random()<.14?'bonus':Math.random()<.12?'dark':'normal';
    const [c1,c2]=palettes[Math.floor(Math.random()*palettes.length)];
    const r=type==='bonus'?23:type==='dark'?25:22+Math.random()*13;
    return {x:r+6+Math.random()*(SIZE-2*r-12),y:SIZE+r+12,r,type,c1,c2,
      speed:55+Math.random()*70+(ROUND_SECONDS-timeLeft)*1.3, wob:Math.random()*Math.PI*2, born:0};
  }
  function spark(b){for(let j=0;j<20;j++){const a=j*Math.PI/10, speed=70+Math.random()*110;particles.push({x:b.x,y:b.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,ttl:.55,max:.55,c:b.type==='dark'?'#ff8daa':b.type==='bonus'?'#ffe9a7':b.c1});}}
  function pop(x,y){
    if(!running||paused)return;
    for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i], dx=x-b.x,dy=y-b.y;
      if(dx*dx+dy*dy>b.r*b.r)continue;
      bubbles.splice(i,1);spark(b);
      if(b.type==='dark'){score=Math.max(0,score-20);streak=0;text('Осторожно! Тёмный пузырь: −20 очков.');}
      else{
        streak++;
        let gained=(b.type==='bonus'?30:10)*(1+Math.min(5,Math.floor((streak-1)/3)));
        score+=gained;
        if(b.type==='bonus'){timeLeft=Math.min(60,timeLeft+3);text('Золотой бонус! +'+gained+' очков и 3 секунды.');}
        else text('Попадание! +'+gained+' очков. Комбо растёт!');
      }
      if(score>best){best=score;Arcade.save(BEST_KEY,best);Arcade.track('bubble-pop','best',best);bestEl.textContent=String(best);}
      updateMetrics();return;
    }
    streak=0;updateMetrics();
  }
  canvas.addEventListener('pointerdown',e=>{
    const rect=canvas.getBoundingClientRect();
    pop((e.clientX-rect.left)*SIZE/rect.width,(e.clientY-rect.top)*SIZE/rect.height);
  });
  function start(){
    cancelAnimationFrame(frameId);bubbles=[];particles=[];running=true;paused=false;
    last=0;spawnAcc=0;score=0;streak=0;timeLeft=ROUND_SECONDS;
    pauseBtn.disabled=false;pauseBtn.textContent='Пауза';updateMetrics();
    Arcade.track('bubble-pop','play');text('Раунд начался! Лопай пузыри.');
    frameId=requestAnimationFrame(loop);
  }
  function finish(){
    running=false;paused=false;pauseBtn.disabled=true;cancelAnimationFrame(frameId);
    Arcade.track('bubble-pop','complete');
    if(score>=180)Arcade.track('bubble-pop','win');
    text('Раунд завершён! '+score+' очков. Сыграй ещё раз и побей свой рекорд.');
  }
  function pause(){
    if(!running)return;
    paused=!paused;pauseBtn.textContent=paused?'Продолжить':'Пауза';
    text(paused?'Пауза.':'Продолжаем!');
    if(paused)cancelAnimationFrame(frameId);
    else{last=0;frameId=requestAnimationFrame(loop);}
  }
  function drawBubble(b){
    const g=ctx.createRadialGradient(b.x-b.r*.38,b.y-b.r*.42,2,b.x,b.y,b.r);
    if(b.type==='dark'){g.addColorStop(0,'#a9a4c7');g.addColorStop(.5,'#4d4569');g.addColorStop(1,'#1b172f');}
    else if(b.type==='bonus'){g.addColorStop(0,'#fffef1');g.addColorStop(.4,'#ffe897');g.addColorStop(1,'#ef8b22');}
    else{g.addColorStop(0,'#ffffff');g.addColorStop(.27,b.c1);g.addColorStop(1,b.c2);}
    ctx.fillStyle=g;ctx.shadowBlur=20;ctx.shadowColor=b.type==='dark'?'#7b567e':b.c1;
    ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='#ffffff88';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#ffffff91';ctx.beginPath();ctx.ellipse(b.x-b.r*.3,b.y-b.r*.33,b.r*.21,b.r*.13,-.6,0,2*Math.PI);ctx.fill();
    ctx.font='900 22px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    if(b.type==='dark'){ctx.fillStyle='#ffc6d0';ctx.fillText('×',b.x,b.y+1);}
    if(b.type==='bonus'){ctx.fillStyle='#975518';ctx.fillText('★',b.x,b.y+1);}
  }
  function backdrop(now){
    const grad=ctx.createLinearGradient(0,0,480,480);grad.addColorStop(0,'#09223f');grad.addColorStop(.55,'#1c2550');grad.addColorStop(1,'#3b1a53');
    ctx.fillStyle=grad;ctx.fillRect(0,0,480,480);
    ctx.lineWidth=1;ctx.strokeStyle='#97c1ff12';
    for(let i=0;i<13;i++){const pos=i*40;ctx.beginPath();ctx.moveTo(pos,0);ctx.lineTo(pos,480);ctx.moveTo(0,pos);ctx.lineTo(480,pos);ctx.stroke();}
    for(let i=0;i<25;i++){const x=(i*89+17)%480,y=(i*37+now*.009*(1+i%3))%480;ctx.fillStyle=i%4?'#d8f6ff5e':'#ffbdf38a';ctx.beginPath();ctx.arc(x,y,1+i%3,0,2*Math.PI);ctx.fill();}
    ctx.fillStyle='#0a1937bd';ctx.fillRect(0,437,480,43);
    ctx.font='600 13px system-ui';ctx.fillStyle='#d3ecf7';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('★ Золотой: +3 сек.    × Тёмный: −20 очков',240,458);
  }
  function render(now){backdrop(now);bubbles.forEach(drawBubble);
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.ttl/p.max);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,3.8,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
  }
  function loop(now){
    if(!running||paused)return;
    if(!last)last=now;
    const raw=Math.max(0,now-last),dt=Math.min(.05,raw/1000);last=now;
    timeLeft=Math.max(0,timeLeft-raw/1000);spawnAcc+=raw;
    if(spawnAcc>=440){spawnAcc%=440;if(bubbles.length<16)bubbles.push(freshBubble());if(Math.random()<.25&&bubbles.length<16)bubbles.push(freshBubble());}
    for(const b of bubbles){b.born+=dt;b.y-=b.speed*dt;b.x+=Math.sin(b.born*2.7+b.wob)*18*dt;}
    bubbles=bubbles.filter(b=>b.y+b.r>0);
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;p.ttl-=dt;}
    particles=particles.filter(p=>p.ttl>0);
    timeEl.textContent=String(Math.ceil(timeLeft));render(now);
    if(timeLeft<=0)finish();else frameId=requestAnimationFrame(loop);
  }
  startBtn.addEventListener('click',start);pauseBtn.addEventListener('click',pause);pauseBtn.disabled=true;
  resize();updateMetrics();
})();
