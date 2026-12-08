(() => {
  'use strict';
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const W=480,H=320,T=16,cols=36,rows=24,worldW=cols*T,worldH=rows*T;
  ctx.imageSmoothingEnabled=false;
  const spriteSheets={moon_knight:new Image(),mr_knight:new Image(),fist_of_khonshu:new Image()};
  spriteSheets.moon_knight.src='sprites/moon_knight.png';spriteSheets.mr_knight.src='sprites/mr_knight.png';spriteSheets.fist_of_khonshu.src='sprites/fist_of_khonshu.png';
  const demonSheets={jackal_guardian:new Image(),shadow_stalker:new Image(),ancient_hunter:new Image()};
  demonSheets.jackal_guardian.src='sprites/jackal_guardian_hd.png';demonSheets.shadow_stalker.src='sprites/shadow_stalker_hd.png';demonSheets.ancient_hunter.src='sprites/ancient_hunter_hd.png';
  const palette={night:'#101a31',deep:'#17233d',road:'#26334b',road2:'#2b3952',stone:'#68748a',sand:'#9b895f',gold:'#eac66d',cream:'#f1ead5',blue:'#364c6a',shadow:'#0b1020',green:'#324c48'};
  let levelNumber=1,map=[],enemies=[],keyDrop=null,levelDecor=[],bossSpawned=false;
  const exitGate={x:(cols-4)*T+8,y:12*T+8};
  const forms={mr:{name:'MR. KNIGHT',maxHp:3,damage:1,speed:64},moon:{name:'MOON KNIGHT',maxHp:9,damage:2,speed:68}};
  const campaignLevels=[
    {title:'MOONLIT DUNES',intro:'Quiet dunes surround a broken moon shrine. A jackal sentinel guards the path.',bossName:'JACKAL SENTINEL',bossType:'jackal_guardian',bossPattern:'leap',sand:[[8,6,4,3],[18,5,4,2],[13,18,5,3],[26,18,4,3]],rocks:[[9,9],[10,9],[21,7],[22,18]],decor:[[6,7,'altar'],[18,5,'obelisk'],[25,18,'rubble']],mobs:[['jackal_guardian',10,7],['shadow_stalker',16,17],['ancient_hunter',23,7],['jackal_guardian',23,18]]},
    {title:'OBELISK WAY',intro:'A whispering obelisk points toward the old courtyard. Something answers from the shadows.',bossName:'WHISPERING ARCHIVIST',bossType:'shadow_stalker',bossPattern:'shadowFan',sand:[[7,7,4,3],[15,18,5,3],[25,6,4,3],[27,18,4,3]],rocks:[[9,17],[10,17],[20,7],[21,7]],decor:[[8,6,'obelisk'],[18,18,'altar'],[26,6,'obelisk']],mobs:[['shadow_stalker',10,7],['jackal_guardian',14,18],['ancient_hunter',20,7],['shadow_stalker',23,18]]},
    {title:'JACKAL COURTYARD',intro:'Bronze footprints cross the courtyard. Its spear warden rises to defend the gate.',bossName:'BRONZE SPEAR WARDEN',bossType:'ancient_hunter',bossPattern:'spearFan',sand:[[7,6,4,2],[10,18,4,3],[24,6,5,3],[24,18,5,3]],rocks:[[12,8],[13,8],[19,16],[20,16],[27,8],[28,8]],decor:[[8,7,'rubble'],[17,6,'obelisk'],[25,18,'altar']],mobs:[['jackal_guardian',10,7],['jackal_guardian',14,18],['shadow_stalker',21,7],['ancient_hunter',22,18]]},
    {title:'TOMB OF THE FORGOTTEN',intro:'Cold blue stone covers a forgotten name. A tomb wraith stirs beneath the sand.',bossName:'WRAITH OF THE FORGOTTEN',bossType:'shadow_stalker',bossPattern:'shadowBurst',sand:[[8,6,5,2],[8,18,5,2],[20,6,4,3],[23,18,5,2]],rocks:[[13,7],[14,7],[17,17],[18,17],[24,8],[25,8]],decor:[[7,8,'obelisk'],[16,6,'altar'],[24,18,'rubble']],mobs:[['shadow_stalker',10,7],['ancient_hunter',14,18],['jackal_guardian',20,7],['shadow_stalker',23,18]]},
    {title:'ECLIPSE SANCTUM',intro:'At the sanctum, the stolen lunar seal darkens the moon. The Eclipse Herald awaits.',bossName:'ECLIPSE HERALD',bossType:'ancient_hunter',bossPattern:'eclipseBurst',sand:[[7,6,4,3],[7,18,4,3],[25,6,4,3],[25,18,4,3]],rocks:[[12,7],[13,7],[12,17],[13,17],[21,7],[22,7],[21,17],[22,17]],decor:[[10,6,'obelisk'],[18,7,'altar'],[26,18,'obelisk']],mobs:[['ancient_hunter',10,7],['shadow_stalker',13,18],['jackal_guardian',20,7],['ancient_hunter',23,18],['shadow_stalker',26,8]]}
  ];
  let form='moon',player={x:3*T+8,y:12*T+8,face:'right',hp:9,maxHp:9,speed:68,anim:0,attack:0,invuln:0};
  const shots=[];
  let camera={x:0,y:0},toastTime=0,questDone=false,interactLock=false,attackLock=false,throwLock=false,day=0,mode='select',takeoverTime=0;
  const darts=[];let dartCooldown=0;
  let rebuke=null,rebukeCooldown=0,blessing=null,blessingCooldown=0,blessingUsed=false;
  let rebukeLock=false,blessingLock=false;
  const keys=new Set(),touch=new Set();
  let gamepadAxis={x:0,y:0},gamepadConnected=false;
  const padPrev={attack:false,throw:false,interact:false,switch:false,rebuke:false,blessing:false};
  const snap2=n=>Math.round(n/2)*2;
  const pixel=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(snap2(x),snap2(y),Math.max(2,snap2(w)),Math.max(2,snap2(h)))};
  function tile(x,y){return map[Math.floor(y/T)]?.[Math.floor(x/T)]??2}
  function blocked(x,y){const t=tile(x,y);return t===2||t===3||t===6||t===7}
  function say(text,seconds=2.3){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');toastTime=seconds}
  function tileNoise(x,y,salt=0){let n=Math.imul(x+salt,374761393)^Math.imul(y-salt,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295}
  function paintTile(t,x,y,gx,gy){
    const n=tileNoise(gx,gy),m=tileNoise(gx,gy,17),q=tileNoise(gx,gy,39);
    if(t===0){
      pixel(x,y,16,16,(gx+gy)%2?'#202a43':'#242f4a');
      pixel(x+2+(n*9|0),y+2+(m*10|0),2,2,n>.5?'#35425d':'#303d57');
      if(m>.42){pixel(x+2+(q*8|0),y+11,4,2,'#18243d');pixel(x+4+(n*7|0),y+12,2,2,'#39455f')}
      if(q>.72){pixel(x+10,y+4,2,2,'#3a4661');pixel(x+10,y+6,4,2,'#18243d')}
      if(n>.83)pixel(x+3,y+7,2,2,'#c0a66e');
    }
    if(t===1){pixel(x,y,16,16,'#716750');pixel(x+2,y+2,12,12,'#ab9160');pixel(x+2,y+2,12,2,'#ceb17a');pixel(x+2,y+12,12,2,'#87714c')}
    if(t===2){pixel(x,y,16,16,'#10182b');pixel(x+1,y+1,14,14,'#343e55');pixel(x+2,y+2,12,3,'#657086');pixel(x+3,y+6,10,6,'#222d45');pixel(x+2,y+12,12,2,'#171f33');if(n>.5){pixel(x+5,y+8,2,2,'#818595');pixel(x+9,y+10,3,2,'#151d30')}}
    if(t===3){pixel(x,y,16,16,'#282d42');pixel(x+1,y+2,14,12,'#464954');pixel(x+2,y+2,12,3,'#8c8375');pixel(x+2,y+11,12,3,'#3c3a42');pixel(x+4,y+6,7,4,'#70624f');pixel(x+10,y+7,3,2,'#302e35');pixel(x+6,y+5,2,4,'#a29179')}
    if(t===4){pixel(x,y,16,16,(gx+gy)%2?'#a99062':'#b99a64');pixel(x+1,y+2,14,11,'#c5a873');pixel(x+2,y+3,12,2,'#d7bd8a');pixel(x+3,y+7,10,2,'#af915b');pixel(x+5,y+11,8,2,'#d1b47b');if(n>.45)pixel(x+3+(m*9|0),y+5+(q*7|0),2,2,'#806e50');if(m>.5)pixel(x+8,y+3,2,2,'#e0c78f')}
    if(t===5){pixel(x,y,16,16,(gx+gy)%2?'#303149':'#30364e');if(n>.35)pixel(x+2+(m*10|0),y+3+(q*8|0),4,2,'#827253');if(q>.48)pixel(x+5,y+11,5,2,'#6f644c');if(m>.72)pixel(x+10,y+4,3,2,'#c5a66e')}
    if(t===6){pixel(x,y,16,16,'#51463c');pixel(x+1,y+2,14,12,'#95754d');pixel(x+2,y+2,12,3,'#d5b573');pixel(x+3,y+6,10,4,'#ad8b56');pixel(x+2,y+11,12,3,'#6c553d');pixel(x+6,y+7,4,3,'#6e5941');if(n>.5)pixel(x+4,y+8,2,2,'#e0c17b')}
  }
  function drawTorch(tx,ty){const x=tx*T-camera.x,y=ty*T-camera.y,pulse=.11+(Math.sin(day*4+tx)*.04);ctx.globalAlpha=pulse;pixel(x-12,y-9,40,32,'#e1b75e');ctx.globalAlpha=pulse*1.6;pixel(x-6,y-5,28,24,'#edc978');ctx.globalAlpha=1;pixel(x+5,y+7,6,8,'#554631');pixel(x+3,y+3,10,6,'#9b7945');pixel(x+5,y+1,6,5,'#e4ba62');pixel(x+7,y-2,3,5,(day*9|0)%2?'#fff0a5':'#ffc95d');pixel(x+8,y-4,2,3,'#fff3c4')}
  function drawLandmark(d){const x=d.x*T-camera.x,y=d.y*T-camera.y;pixel(x-13,y+8,26,4,'#10182b');if(d.kind==='obelisk'){pixel(x-8,y-8,16,18,'#4b5365');pixel(x-6,y-11,12,4,'#85879a');pixel(x-5,y-7,10,12,'#74798b');pixel(x-2,y-5,4,3,'#d7b76e');pixel(x-1,y,2,2,'#ddc77e');pixel(x-5,y+7,10,3,'#333a50')}else if(d.kind==='altar'){pixel(x-12,y-5,24,16,'#5c5360');pixel(x-9,y-8,18,4,'#9a876e');pixel(x-7,y-4,14,10,'#34364b');pixel(x-2,y-5,4,8,'#e3c66e');pixel(x-5,y-2,10,2,'#d4b65e');pixel(x-1,y-1,3,5,'#fff0aa')}else{pixel(x-13,y+1,9,7,'#514b4d');pixel(x-4,y-4,11,10,'#777365');pixel(x+7,y-1,8,6,'#484752');pixel(x-9,y,4,2,'#b09262');pixel(x,y-2,4,2,'#b5a070');pixel(x+7,y+1,3,2,'#a28b67')}}
  function drawWorld(){
    const left=Math.max(0,Math.floor(camera.x/T)-1),right=Math.min(cols,Math.ceil((camera.x+W)/T)+1),top=Math.max(0,Math.floor(camera.y/T)-1),bottom=Math.min(rows,Math.ceil((camera.y+H)/T)+1);
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)paintTile(map[y][x],x*T-camera.x,y*T-camera.y,x,y);
    for(const [x,y] of [[6,5],[18,5],[28,18]])drawTorch(x,y);for(const d of levelDecor)drawLandmark(d)
    // One short tunnel leads out of the open arena to the next level.
    const gx=exitGate.x-camera.x,gy=exitGate.y-camera.y;pixel(gx-22,gy-28,44,56,'#121a30');pixel(gx-18,gy-24,36,50,'#786043');pixel(gx-12,gy-18,24,44,keyDrop?.collected?'#131a2c':'#0a1020');pixel(gx-18,gy-24,36,5,'#d2ad70');if(keyDrop?.collected)pixel(gx-3,gy-5,6,12,'#edc74d');
    for(const e of enemies)if(e.alive)drawEnemy(e);
    for(const shot of shots)drawEnemyShot(shot.x-camera.x,shot.y-camera.y,shot.kind);
    if(keyDrop&&!keyDrop.collected)drawLevelKey(keyDrop.x-camera.x,keyDrop.y-camera.y);
    drawPowerEffects();
    drawPlayer(player.x-camera.x,player.y-camera.y);
    darts.forEach(d=>drawDisc(d.x-camera.x,d.y-camera.y,d.spin));

  }
  function drawPlayer(x,y){
    const character=mode==='takeover'?'fist_of_khonshu':form==='mr'?'mr_knight':'moon_knight';
    const sheet=spriteSheets[character],row={down:0,left:1,right:2,up:3}[player.face]||0;
    const moving=(mode==='takeover')||(!blessing&&!!(getAxis().x||getAxis().y)),column=moving?2+(Math.floor(player.anim*8)%4):(Math.floor(day*3)%2);
    if(sheet.complete&&sheet.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(sheet,column*32,row*48,32,48,snap2(x-16),snap2(y-43),32,48)}
    else{pixel(x-7,y-12,14,20,'#f1f1ed');pixel(x-5,y-19,10,8,'#fff');pixel(x-3,y-12,6,2,'#283144')}
    if(player.invuln>0&&Math.floor(player.invuln*18)%2===0){ctx.globalAlpha=.55;pixel(x-12,y-20,24,38,'#fff');ctx.globalAlpha=1}
    if((form==='moon'&&mode!=='takeover')||mode==='takeover'){if(player.face==='right'||player.face==='down')drawCrescent(x+12,y+1);else drawCrescent(x-12,y+1)}
    if(form==='mr'&&mode!=='takeover'){pixel(x-11,y-1,2,9,'#dce4ef');pixel(x+9,y-1,2,9,'#dce4ef')}
    if(player.attack>0){const offset={up:[0,-16],down:[0,16],left:[-16,0],right:[16,0]}[player.face];pixel(x+offset[0]-3,y+offset[1]-3,6,6,'#f5d879');pixel(x+offset[0]-1,y+offset[1]-4,3,2,'#fff6bf')}
  }
  function drawPowerEffects(){const x=player.x-camera.x,y=player.y-camera.y;if(rebuke){const elapsed=2.5-rebuke.remaining,phase=(elapsed%0.68)/0.68,r=20+phase*74;const colors=form==='mr'?['#f4e6b4','#e9bd5c']:['#e8edf7','#b4c3df','#e5c45f'];for(let ring=0;ring<2;ring++){const rr=r-ring*22;for(let i=0;i<36;i++){if((i+Math.floor(elapsed*8)+ring*3)%5<2)continue;const a=i*Math.PI*2/36+elapsed*.8;pixel(x+Math.cos(a)*rr-2,y+Math.sin(a)*rr-2,4,4,colors[(i+ring)%colors.length])}}if(form==='mr'){pixel(x-10,y-4,20,3,'#f0d58d');pixel(x-3,y-12,3,24,'#f0d58d')}else{drawCrescent(x-2,y-32);pixel(x-22,y-2,4,10,'#dbe4f5');pixel(x+18,y-2,4,10,'#dbe4f5')}}if(blessing){const elapsed=blessing.elapsed,orbit=14+Math.sin(elapsed*5)*5;for(let i=0;i<8;i++){const a=elapsed*2+i*Math.PI/4,px=x+Math.cos(a)*orbit,py=y-8+Math.sin(a)*orbit;pixel(px-2,py-2,4,4,(i%2)?'#f2cf72':'#edf1ff')}if(form==='mr'){pixel(x-8,y-38,16,3,'#e5c568');pixel(x-3,y-40,6,7,'#f4dc88');pixel(x-2,y-28,4,18,'#f4dc88');pixel(x-8,y-23,16,3,'#e5c568');pixel(x-9,y-4,7,2,'#bfc8d8');pixel(x+2,y-4,7,2,'#bfc8d8')}else{drawCrescent(x-2,y-37);pixel(x-22,y-15,4,19,'#d7e2f4');pixel(x+18,y-15,4,19,'#d7e2f4');pixel(x-18,y-22,4,16,'#b8c8e2');pixel(x+14,y-22,4,16,'#b8c8e2')}}}
  function drawCrescent(x,y){pixel(x-2,y-4,5,2,'#eec832');pixel(x-4,y-2,4,5,'#ffe35c');pixel(x-2,y+3,5,2,'#eec832');pixel(x+1,y-2,2,2,'#25324b');pixel(x+1,y,3,2,'#25324b');pixel(x+1,y+2,2,2,'#25324b');pixel(x-1,y-2,2,4,'#fff1a0')}
  function drawDisc(x,y,spin){ctx.save();ctx.translate(snap2(x),snap2(y));ctx.rotate(spin);ctx.fillStyle='#f4cf32';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#26334b';ctx.beginPath();ctx.arc(0,0,2,0,Math.PI*2);ctx.fill();pixel(-1,-5,2,2,'#fff1a0');pixel(-1,3,2,2,'#e7ab1d');ctx.restore()}
  function drawEnemy(e){
    const x=e.x-camera.x+(e.moving?Math.cos(day*11+(e.phase||0))*1.5:0),y=e.y-camera.y;
    const baseSize=e.type==='jackal_guardian'?[44,58]:e.type==='shadow_stalker'?[36,54]:[40,58],scale=e.boss?1.35:1,dw=Math.round(baseSize[0]*scale),dh=Math.round(baseSize[1]*scale),baseY=y+5;
    const bob=e.attackAnim>0?0:Math.sin(day*(e.moving?11:4)+(e.phase||0))*(e.moving?2.2:1.1),top=baseY-dh+bob;
    const side=e.face==='left'||e.face==='right';let frame=side?(e.face==='left'?2:5):0;
    if(e.attackAnim>0){const windup=e.attackKind==='ranged'&&e.attackElapsed<.38;frame=windup?(side?(e.face==='left'?2:5):0):(e.face==='left'?4:1)}
    pixel(x-(e.boss?34:12),y+6,e.boss?68:24,5,'#0b1020');
    if(e.boss){ctx.globalAlpha=.22+Math.sin(day*5)*.08;pixel(x-dw/2-8,top+dh*.45,dw+16,5,e.bossPattern==='eclipseBurst'?'#eac66d':'#b9c4dd');ctx.globalAlpha=1}
    if(e.type==='shadow_stalker'){ctx.globalAlpha=e.boss?.46:.32;pixel(x-dw/2-3,y+3,dw+6,5,'#555c99');ctx.globalAlpha=1}
    const sheet=demonSheets[e.type];
    if(sheet?.complete&&sheet.naturalWidth)ctx.drawImage(sheet,frame*48,0,48,64,snap2(x-dw/2),snap2(top),dw,dh);
    else{pixel(x-10,y-10,20,18,'#292c3e');pixel(x-7,y-25,14,15,'#c19a5d')}
    if(e.boss){pixel(x-10,top-8,20,4,'#a57934');pixel(x-8,top-12,4,5,'#eac66d');pixel(x-2,top-15,4,8,'#fff0a5');pixel(x+5,top-12,4,5,'#eac66d')}
    if(e.hit>0){const spark=e.type==='shadow_stalker'?'#b6c7ff':'#f9e4a4';pixel(x-dw/2-2,top+dh*.45,5,5,spark);pixel(x+dw/2-3,top+dh*.62,4,4,'#fff3c4')}
    if(e.attackAnim>0&&e.attackKind==='melee'&&e.attackElapsed>.08){const dir={left:-1,right:1,up:0,down:0}[e.face]||0,vert={up:-1,down:1,left:0,right:0}[e.face]||0,sx=x+dir*(e.boss?28:22),sy=y-12+vert*18;pixel(sx-4,sy-2,9,3,'#e8c96e');pixel(sx+dir*3-2,sy-6,5,3,'#f6edc8')}
    const barW=e.boss?78:dw-6,barY=top-(e.boss?20:7);if(e.boss){ctx.fillStyle='#fff0c7';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('BOSS',x,barY-2)}
    pixel(x-barW/2-2,barY-2,barW+4,6,'#101827');pixel(x-barW/2,barY,barW,2,'#263044');pixel(x-barW/2,barY,Math.max(2,barW*e.hp/e.maxHp),2,e.type==='jackal_guardian'?'#e5bd57':e.type==='shadow_stalker'?'#8791d2':'#d8a452')
  }
  function drawEnemyShot(x,y,kind){if(kind==='eclipse'){drawCrescent(x,y);pixel(x-4,y-1,8,2,'#fff1a0')}else if(kind==='spear'){pixel(x-7,y-2,14,4,'#a77c43');pixel(x+3,y-4,5,8,'#e1c17d')}else{pixel(x-5,y-5,10,10,'#131528');pixel(x-3,y-3,6,6,'#6672b4');pixel(x-1,y-1,2,2,'#d5c5ff')}}
  function drawLevelKey(x,y){pixel(x-2,y-7,4,10,'#f2cf57');pixel(x-7,y-8,8,4,'#ffe88a');pixel(x-7,y-2,4,5,'#d6a83b');pixel(x-2,y+1,12,3,'#e0b84b');pixel(x+6,y+4,3,4,'#e0b84b')}
  function getAxis(){let x=0,y=0;if(keys.has('arrowleft')||keys.has('a')||touch.has('left'))x--;if(keys.has('arrowright')||keys.has('d')||touch.has('right'))x++;if(keys.has('arrowup')||keys.has('w')||touch.has('up'))y--;if(keys.has('arrowdown')||keys.has('s')||touch.has('down'))y++;x+=gamepadAxis.x;y+=gamepadAxis.y;return{x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y))}}
  function pollGamepad(){const pads=navigator.getGamepads?.()||[];const pad=Array.from(pads).find(p=>p?.connected);if(!pad){gamepadAxis={x:0,y:0};gamepadConnected=false;attackLock=false;throwLock=false;interactLock=false;rebukeLock=false;blessingLock=false;for(const k of Object.keys(padPrev))padPrev[k]=false;const badge=document.getElementById('gamepadStatus');if(badge)badge.textContent='GAMEPAD · CONNECT TO ENABLE';return}gamepadConnected=true;const badge=document.getElementById('gamepadStatus');if(badge)badge.textContent=pad.mapping==='standard'?'GAMEPAD · READY':'GAMEPAD · CONNECTED';const dead=.24;let x=pad.axes?.[0]||0,y=pad.axes?.[1]||0;if(Math.abs(x)<dead)x=0;if(Math.abs(y)<dead)y=0;const down=i=>!!pad.buttons?.[i]?.pressed;const dx=(down(15)?1:0)-(down(14)?1:0),dy=(down(13)?1:0)-(down(12)?1:0);if(dx)x=dx;if(dy)y=dy;gamepadAxis={x,y};const state={attack:down(0),throw:down(1),interact:down(2),switch:down(3),rebuke:down(5),blessing:down(6)};if(mode==='select'){if(state.attack&&!padPrev.attack)chooseForm('moon');else if(state.throw&&!padPrev.throw)chooseForm('mr')}else if(mode==='play'){if(state.attack&&!padPrev.attack)attack();if(state.throw&&!padPrev.throw)throwDisc();if(state.interact&&!padPrev.interact)interact();if(state.switch&&!padPrev.switch)chooseForm(form==='mr'?'moon':'mr');if(state.rebuke&&!padPrev.rebuke)useRebuke();if(state.blessing&&!padPrev.blessing)useBlessing();if(down(4))touch.add('run');else touch.delete('run')}if(!state.attack)attackLock=false;if(!state.throw)throwLock=false;if(!state.interact)interactLock=false;if(!state.rebuke)rebukeLock=false;if(!state.blessing)blessingLock=false;Object.assign(padPrev,state)}
  function clampArena(value,axis,pad=10){const min=T+pad,max=(axis==='x'?worldW:worldH)-T-pad;return Math.max(min,Math.min(max,value))}
  function near(a,b,d=24){return Math.hypot(a.x-b.x,a.y-b.y)<d}
  function createEnemy(type,tx,ty,index){
    const baseHp=type==='jackal_guardian'?6:type==='shadow_stalker'?3:5,scale=Math.floor((levelNumber-1)/2);
    return{type,name:type==='jackal_guardian'?'JACKAL GUARDIAN':type==='shadow_stalker'?'SHADOW STALKER':'ANCIENT HUNTER',x:tx*T+8,y:ty*T+8,hp:baseHp+scale,maxHp:baseHp+scale,alive:true,hit:0,phase:index*1.73,speed:type==='jackal_guardian'?16:type==='shadow_stalker'?34:20,cooldown:.6+index*.27,attackAnim:0,attackKind:'',attackElapsed:0,shotFired:false,face:'down',rangedRange:type==='jackal_guardian'?0:type==='shadow_stalker'?230:290,meleeRange:type==='jackal_guardian'?30:22,boss:false}
  }
  function spawnBoss(){
    const stage=campaignLevels[levelNumber-1],boss=createEnemy(stage.bossType,cols-9,12,enemies.length);
    boss.name=stage.bossName;boss.boss=true;boss.bossPattern=stage.bossPattern;boss.hp=12+(levelNumber-1)*2;boss.maxHp=boss.hp;boss.speed=stage.bossPattern==='leap'?24:18;boss.meleeRange=stage.bossPattern==='leap'?48:30;boss.rangedRange=stage.bossPattern==='leap'?0:270;boss.cooldown=1.8;enemies.push(boss);bossSpawned=true;
    document.getElementById('questText').textContent='BOSS · '+boss.name;say(boss.name+' · THE LAST GUARDIAN',3.2)
  }
  function damageEnemy(enemy,amount){
    if(!enemy.alive)return;enemy.hp-=amount;enemy.hit=.2;
    if(enemy.hp<=0){
      enemy.alive=false;say(enemy.name+' DEFEATED');
      if(enemy.boss){keyDrop={x:enemy.x,y:enemy.y,collected:false};document.getElementById('questText').textContent='Boss defeated · collect the key';say(enemy.name+' FALLS · THE LEVEL KEY IS YOURS',3)}
      else if(!bossSpawned&&enemies.filter(e=>!e.boss).every(e=>!e.alive))spawnBoss();
    }else say(enemy.name+' HIT · '+enemy.hp+' VITALITY LEFT')
  }
  function attack(){if(mode!=='play'||blessing||attackLock||player.attack>0)return;attackLock=true;player.attack=.24;const v={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.face],reach=form==='mr'?58:66,halfWidth=form==='mr'?34:40,damage=forms[form].damage;const target=enemies.filter(e=>e.alive).map(e=>{const dx=e.x-player.x,dy=e.y-player.y,forward=dx*v[0]+dy*v[1],side=Math.abs(dx*v[1]-dy*v[0]);return{e,forward,side,distance:Math.hypot(dx,dy)}}).filter(h=>h.forward>0&&h.forward<reach&&h.side<halfWidth).sort((a,b)=>a.distance-b.distance)[0]?.e;if(target){damageEnemy(target,damage);if(target.alive)say(form==='mr'?'BATON STRIKE · HIT!':'MOONLIT COMBO · HIT!')}else say(form==='mr'?'MR. KNIGHT SWINGS BOTH BATONS':'Moonlight flashes across the street')}
  function throwDisc(){if(mode!=='play'||blessing||throwLock||dartCooldown>0)return;if(form==='mr'){say('MR. KNIGHT USES BATONS — SWITCH TO MOON KNIGHT FOR CRESCENTS');return}throwLock=true;dartCooldown=.32;const v={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.face];const start={x:player.x+v[0]*13,y:player.y-4+v[1]*13};darts.push({x:start.x,y:start.y,vx:v[0]*190,vy:v[1]*190,spin:0,life:1.35,damage:2});say('GOLDEN CRESCENT DISC · AWAY!')}
  function useRebuke(){if(mode!=='play'||blessing||rebuke||rebukeLock)return;if(rebukeCooldown>0){say(`KHONSHU'S REBUKE · ${Math.ceil(rebukeCooldown)}s COOLDOWN`);return}rebukeLock=true;rebuke={remaining:2.5,pulseTimer:0,elapsed:0,hit:new Set()};rebukeCooldown=12;say(`KHONSHU'S REBUKE · ${form==='mr'?'BATONS CROSS':'CAPE UNFURLS'}`)}
  function useBlessing(){if(mode!=='play'||rebuke||blessing||blessingLock)return;if(blessingUsed){say(`KHONSHU'S BLESSING · ALREADY USED THIS LEVEL`);return}if(blessingCooldown>0){say(`KHONSHU'S BLESSING · ${Math.ceil(blessingCooldown)}s TO CHANNEL AGAIN`);return}if(player.hp>=player.maxHp){say('YOUR VITALITY IS ALREADY FULL');return}blessingLock=true;blessing={elapsed:0,duration:2.5};blessingCooldown=8;say(`KHONSHU'S BLESSING · ${form==='mr'?'CROSS YOUR BATONS':'DRAW YOUR CAPE CLOSE'}`,2.6)}
  function updatePowerButtons(){const rb=document.getElementById('rebukeButton'),bl=document.getElementById('blessingButton'),rText=rebukeCooldown>0?`REBUKE ${Math.ceil(rebukeCooldown)}s`:'KHONSHU REBUKE',bText=blessingUsed?'BLESSING USED':blessing?`BLESS ${Math.max(0,(blessing.duration-blessing.elapsed)).toFixed(1)}s`:blessingCooldown>0?`BLESS ${Math.ceil(blessingCooldown)}s`:'KHONSHU BLESSING';if(rb&&rb.textContent!==rText)rb.textContent=rText;if(bl&&bl.textContent!==bText)bl.textContent=bText}
  function damagePlayer(message){if(player.invuln>0)return;const interrupted=!!blessing;if(interrupted)blessing=null;player.hp=Math.max(0,player.hp-1);player.invuln=.9;updateHud();say(interrupted?`BLESSING INTERRUPTED · ${player.hp}/${player.maxHp} VITALITY`:player.hp?message:'You have fallen.');if(player.hp===0)startTakeover()}
  function interact(){if(blessing)return;if(mode!=='play'||interactLock)return;interactLock=true;if(near(player,exitGate,42)){if(enemies.some(e=>e.alive)){say('THE TUNNEL IS SEALED · DEFEAT EVERY DEMON');return}if(!keyDrop?.collected){say('THE LAST DEMON DROPPED THE LEVEL KEY · PICK IT UP');return}if(form!=='mr'){say('MR. KNIGHT MUST USE THE KEY · SWITCH HERO');return}if(levelNumber===campaignLevels.length){mode='victory';document.getElementById('campaignComplete').classList.remove('hidden');return}advanceLevel();return}if(form!=='mr'){say('ONLY MR. KNIGHT CAN INVESTIGATE OR USE THE LEVEL KEY');return}say('MR. KNIGHT: Clear the route, then use the key at the tunnel.');}
  function updateHud(){document.getElementById('healthFill').style.width=(player.hp/player.maxHp*100)+'%';document.getElementById('healthText').textContent=`${player.hp} / ${player.maxHp}`}
  function updateFormControls(){const mr=form==='mr';const throwButton=document.getElementById('throwButton'),interactButton=document.getElementById('interactButton');throwButton.classList.toggle('hidden',mr);interactButton.disabled=false;interactButton.textContent=mr?'INVESTIGATE / KEY':'KEY GATE';interactButton.title=mr?'Investigate and use the level key':'Moon Knight can collect a key; Mr. Knight must use it';document.getElementById('attackButton').textContent=mr?'BATON ATTACK':'MOON ATTACK';document.getElementById('personaHint').textContent=mr?'MR. KNIGHT · 3 VITALITY · BATONS + KEY':'MOON KNIGHT · 9 VITALITY · STRONGER + CRESCENTS';document.getElementById('helpThrow').classList.toggle('hidden',mr)}
  function chooseForm(which){if(!forms[which]||blessing)return;const wasPlaying=mode==='play',healthRatio=player.hp/player.maxHp;form=which;const f=forms[form];player.maxHp=f.maxHp;player.hp=wasPlaying?Math.max(1,Math.ceil(f.maxHp*healthRatio)):f.maxHp;player.speed=f.speed;document.getElementById('formPicker').classList.add('hidden');document.getElementById('gameOver').classList.add('hidden');mode='play';updateHud();updateFormControls();say(`${f.name} · ${form==='mr'?'BATONS · 3 VITALITY · KEY USER':'STRONGER · 9 VITALITY · RANGED CRESCENTS'}`)}
  function buildLevel(n){
    levelNumber=Math.max(1,Math.min(campaignLevels.length,n));const stage=campaignLevels[levelNumber-1];
    map=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>x===0||y===0||x===cols-1||y===rows-1?2:0));
    for(const [cx,cy,rx,ry] of stage.sand)for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1)map[y][x]=4;
    const edge=[];for(let y=2;y<rows-2;y++)for(let x=2;x<cols-2;x++)if(map[y][x]===0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>map[y+dy][x+dx]===4))edge.push([x,y]);for(const [x,y] of edge)map[y][x]=5;
    for(const [x,y] of stage.rocks)map[y][x]=3;
    // A broad, direct route leads through the arena to the level tunnel.
    for(let x=2;x<cols-1;x++)for(let y=11;y<=13;y++)map[y][x]=1;
    for(let x=cols-7;x<cols-1;x++)for(let y=10;y<=14;y++)map[y][x]=1;
    levelDecor=stage.decor.map(([x,y,kind])=>({x,y,kind}));
    exitGate.x=(cols-4)*T+8;exitGate.y=12*T+8;
    enemies=stage.mobs.map((m,i)=>createEnemy(m[0],m[1],m[2],i));bossSpawned=false;keyDrop=null;
    blessingUsed=false;blessing=null;rebuke=null;rebukeCooldown=0;blessingCooldown=0;updatePowerButtons();
    document.getElementById('levelLabel').textContent='LEVEL '+levelNumber+' / '+campaignLevels.length+' · '+stage.title;
    document.getElementById('questText').textContent='Clear the route · defeat '+enemies.length+' demons'
  }
  function advanceLevel(){
    levelNumber++;buildLevel(levelNumber);player.x=3*T+8;player.y=12*T+8;player.face='right';player.attack=0;player.invuln=.6;mode='play';camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));say(campaignLevels[levelNumber-1].intro,4)
  }
  function startTakeover(){mode='takeover';takeoverTime=0;blessing=null;rebuke=null;keys.clear();touch.clear();darts.length=0;shots.length=0;document.getElementById('toast').classList.remove('show');say('KHONSHU: You have served enough.',1.4);for(const e of enemies)if(e.alive)e.flee=true}
  function restartLevel(){buildLevel(levelNumber);player.x=3*T+8;player.y=12*T+8;player.face='right';player.hp=player.maxHp;darts.length=0;shots.length=0;document.getElementById('questText').textContent='Clear the route · defeat '+enemies.length+' demons';document.getElementById('gameOver').classList.add('hidden');document.getElementById('campaignComplete').classList.add('hidden');document.getElementById('formPicker').classList.remove('hidden');mode='select';updateHud()}
  function restartCampaign(){levelNumber=1;form='moon';player.maxHp=forms.moon.maxHp;player.hp=player.maxHp;player.speed=forms.moon.speed;restartLevel()}
  document.querySelectorAll('[data-form]').forEach(b=>b.addEventListener('click',()=>chooseForm(b.dataset.form)));
  document.getElementById('restart').addEventListener('click',restartLevel);document.getElementById('restartCampaign').addEventListener('click',restartCampaign);
  function update(dt){pollGamepad();day+=dt;if(player.attack>0)player.attack=Math.max(0,player.attack-dt);if(player.invuln>0)player.invuln-=dt;if(dartCooldown>0)dartCooldown-=dt;if(rebukeCooldown>0)rebukeCooldown=Math.max(0,rebukeCooldown-dt);if(blessingCooldown>0)blessingCooldown=Math.max(0,blessingCooldown-dt);if(blessing){blessing.elapsed+=dt;if(blessing.elapsed>=blessing.duration){blessing=null;blessingUsed=true;player.hp=player.maxHp;updateHud();say(`KHONSHU'S BLESSING RESTORES ALL VITALITY`);}}if(rebuke){rebuke.remaining-=dt;rebuke.elapsed+=dt;rebuke.pulseTimer-=dt;if(rebuke.pulseTimer<=0){rebuke.pulseTimer=.65;for(const e of enemies){if(!e.alive||rebuke.hit.has(e))continue;const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;if(d>88)continue;rebuke.hit.add(e);damageEnemy(e,2);e.hit=.32;const nx=clampArena(e.x+dx/d*30,'x',12),ny=clampArena(e.y+dy/d*30,'y',12);if(!blocked(nx,e.y))e.x=nx;if(!blocked(e.x,ny))e.y=ny;}}if(rebuke.remaining<=0)rebuke=null}updatePowerButtons();if(toastTime>0){toastTime-=dt;if(toastTime<=0)document.getElementById('toast').classList.remove('show')}
    if(mode==='takeover'){takeoverTime+=dt;player.attack=.18;const active=enemies.filter(e=>e.alive);if(active.length){const target=active.reduce((best,e)=>Math.hypot(e.x-player.x,e.y-player.y)<Math.hypot(best.x-player.x,best.y-player.y)?e:best);const dx=target.x-player.x,dy=target.y-player.y,len=Math.hypot(dx,dy)||1;player.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');player.x=clampArena(player.x+dx/len*156*dt,'x',13);player.y=clampArena(player.y+dy/len*156*dt,'y',13);player.anim+=dt*9;for(const e of active){const ex=e.x-player.x,ey=e.y-player.y,el=Math.hypot(ex,ey)||1;e.x=clampArena(e.x+ex/el*42*dt,'x',12);e.y=clampArena(e.y+ey/el*42*dt,'y',12)}if(takeoverTime>.45&&Math.hypot(player.x-target.x,player.y-target.y)<23){target.alive=false;target.hp=0;takeoverTime+=.22}}else if(takeoverTime>1.2){mode='over';document.getElementById('gameOver').classList.remove('hidden')}}
    if(mode!=='play'&&mode!=='takeover'){camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));return}
    const axis=mode==='play'&&!blessing?getAxis():{x:0,y:0};if(axis.x||axis.y){if(Math.abs(axis.x)>Math.abs(axis.y))player.face=axis.x<0?'left':'right';else player.face=axis.y<0?'up':'down';let len=Math.hypot(axis.x,axis.y),speed=player.speed*((keys.has('shift')||touch.has('run'))?1.55:1),dx=axis.x/len*speed*dt,dy=axis.y/len*speed*dt;const nx=player.x+dx,ny=player.y+dy;if(!blocked(nx,player.y)&&!blocked(nx,player.y+5)&&!blocked(nx,player.y-5))player.x=nx;if(!blocked(player.x,ny)&&!blocked(player.x-4,ny)&&!blocked(player.x+4,ny))player.y=ny;player.anim+=dt*9}
    for(let i=darts.length-1;i>=0;i--){const d=darts[i];d.x+=d.vx*dt;d.y+=d.vy*dt;d.spin+=dt*24;d.life-=dt;const hit=enemies.find(e=>e.alive&&Math.hypot(d.x-e.x,d.y-e.y)<25);if(hit){damageEnemy(hit,d.damage);d.life=0}if(blocked(d.x,d.y)||d.life<=0)darts.splice(i,1)}
    if(mode==='play'&&keyDrop&&!keyDrop.collected&&near(player,keyDrop,18)){keyDrop.collected=true;document.getElementById('questText').textContent='Key acquired · reach the tunnel';say('LEVEL KEY COLLECTED · TAKE IT TO THE TUNNEL')}
    if(mode==='play')for(const e of enemies){if(!e.alive)continue;e.moving=false;e.hit=Math.max(0,e.hit-dt);e.cooldown-=dt;const dx=player.x-e.x,dy=player.y-e.y,distance=Math.hypot(dx,dy)||1;e.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');if(e.attackAnim>0){e.attackElapsed+=dt;if(e.boss&&e.bossPattern==='leap'&&e.attackKind==='melee'&&!e.shotFired&&e.attackElapsed>=.28){e.shotFired=true;if(distance<78&&player.invuln<=0){damagePlayer(e.name+' LEAPS AT YOU');if(player.hp===0)break}}if(e.attackKind==='ranged'&&!e.shotFired&&e.attackElapsed>=.38){const speed=e.type==='ancient_hunter'?142:105,base=Math.atan2(dy,dx),count=!e.boss?1:e.bossPattern==='eclipseBurst'?5:e.bossPattern==='shadowBurst'?4:3,spread=e.bossPattern==='eclipseBurst'?.58:.34;for(let shot=0;shot<count;shot++){const angle=base+(count===1?0:(shot-(count-1)/2)*spread),kind=e.boss&&e.bossPattern==='eclipseBurst'?'eclipse':e.type==='ancient_hunter'?'spear':'shadow';shots.push({x:e.x,y:e.y-8,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:2.7,kind})}e.shotFired=true}if(e.attackElapsed>=.78)e.attackAnim=0;continue}const ranged=e.rangedRange>0&&distance>e.meleeRange+18&&distance<e.rangedRange;if(ranged&&e.cooldown<=0){e.attackKind='ranged';e.attackAnim=.78;e.attackElapsed=0;e.shotFired=false;e.cooldown=e.boss?2.45:e.type==='ancient_hunter'?2.25:1.85;continue}if(distance<e.meleeRange+9&&e.cooldown<=0){e.attackKind='melee';e.attackAnim=e.boss?.62:.38;e.attackElapsed=0;e.shotFired=false;e.cooldown=e.boss?1.8:e.type==='jackal_guardian'?1.25:1.55;if(player.invuln<=0&&(!e.boss||e.bossPattern!=='leap')){damagePlayer(e.name+' STRIKES YOU');if(player.hp===0)break}continue}if(distance<300){const speed=e.speed*(distance<54?.45:1),nx=e.x+dx/distance*speed*dt,ny=e.y+dy/distance*speed*dt;if(!blocked(nx,e.y)){e.x=nx;e.moving=true}if(!blocked(e.x,ny)){e.y=ny;e.moving=true}}}
    for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(mode==='play'&&player.invuln<=0&&Math.hypot(player.x-s.x,player.y-s.y)<15){shots.splice(i,1);damagePlayer(s.kind==='spear'?'ANCIENT HUNTER · SPEAR HIT!':'SHADOW STALKER · SHADOW BOLT!');continue}if(blocked(s.x,s.y)||s.life<=0)shots.splice(i,1)}
    camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));
  }
  function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt);ctx.clearRect(0,0,W,H);drawWorld();requestAnimationFrame(frame)}let last=performance.now();
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(mode==='takeover'||mode==='over'||mode==='victory')return;keys.add(k);if(k==='1')chooseForm('mr');if(k==='2')chooseForm('moon');if(k===' '||k==='j')attack();if(k==='f'||k==='k')throwDisc();if(k==='r')useRebuke();if(k==='h')useBlessing();if(k==='e'||k==='enter')interact()});addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k===' ')attackLock=false;if(k==='f'||k==='k')throwLock=false;if(k==='r')rebukeLock=false;if(k==='h')blessingLock=false;if(k==='e'||k==='enter')interactLock=false});
  document.querySelectorAll('[data-dir]').forEach(b=>{const d=b.dataset.dir;const on=e=>{e.preventDefault();if(mode==='play')touch.add(d);b.classList.add('pressed')},off=e=>{e.preventDefault();touch.delete(d);b.classList.remove('pressed')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  document.querySelectorAll('[data-action]').forEach(b=>{const a=b.dataset.action;const on=e=>{e.preventDefault();if(a==='attack')attack();if(a==='throw')throwDisc();if(a==='rebuke')useRebuke();if(a==='blessing')useBlessing();if(a==='interact')interact();if(a==='switch'&&mode==='play')chooseForm(form==='mr'?'moon':'mr');if(a==='run'&&mode==='play')touch.add('run');b.classList.add('pressed')},off=e=>{e.preventDefault();if(a==='attack')attackLock=false;if(a==='throw')throwLock=false;if(a==='rebuke')rebukeLock=false;if(a==='blessing')blessingLock=false;if(a==='interact')interactLock=false;if(a==='run')touch.delete('run');b.classList.remove('pressed')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  buildLevel(levelNumber);updateHud();updateFormControls();updatePowerButtons();requestAnimationFrame(frame);
})();
