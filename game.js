(() => {
  'use strict';
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const W=480,H=320,T=16,cols=30,rows=20,worldW=cols*T,worldH=rows*T;
  ctx.imageSmoothingEnabled=false;
  const spriteSheets={moon_knight:new Image(),mr_knight:new Image(),fist_of_khonshu:new Image()};
  spriteSheets.moon_knight.src='sprites/moon_knight.png';spriteSheets.mr_knight.src='sprites/mr_knight.png';spriteSheets.fist_of_khonshu.src='sprites/fist_of_khonshu.png';
  const demonSheets={jackal_guardian:new Image(),shadow_stalker:new Image(),ancient_hunter:new Image()};
  demonSheets.jackal_guardian.src='sprites/jackal_guardian_hd.png';demonSheets.shadow_stalker.src='sprites/shadow_stalker_hd.png';demonSheets.ancient_hunter.src='sprites/ancient_hunter_hd.png';
  const mummySheet=new Image();mummySheet.src='sprites/mummy_archer.png';
  const arrowSheet=new Image();arrowSheet.src='sprites/mummy_arrows.png';
  const impactSheet=new Image();impactSheet.src='sprites/mummy_impacts.png';
  const templeMapImage=new Image();templeMapImage.src='sprites/prologue/khonshu_map_temple_v2_384x256.png';
  function keyedSheet(src){const image=new Image(),canvas=document.createElement('canvas'),sheet={image,canvas,ready:false};image.onload=()=>{canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const frame=c.getImageData(0,0,canvas.width,canvas.height),d=frame.data;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(r>150&&b>145&&g<120&&r>g*1.45&&b>g*1.35)d[i+3]=0}c.putImageData(frame,0,0);sheet.ready=true};image.src=src;return sheet}
  const guardArt={walk:keyedSheet('sprites/prologue/guard-walk.jpg'),aim:keyedSheet('sprites/prologue/guard-aim.jpg'),hit:keyedSheet('sprites/prologue/guard-hit.jpg'),fire:keyedSheet('sprites/prologue/guard-fire.jpg')};
  const mercenaryArt={idle:new Image(),walk:new Image(),run:new Image(),shoot:new Image(),reload:new Image(),fall:new Image(),crawl:new Image()};
  for(const name of Object.keys(mercenaryArt))mercenaryArt[name].src=`sprites/prologue/hero/hero_${name}_32x48_${({idle:4,walk:8,run:8,shoot:10,reload:17,fall:11,crawl:8})[name]}f.png`;
  const soldierArt={running:new Image(),reloading:new Image(),laststand:new Image(),firing:new Image(),death:new Image()};
  for(const [name,frames] of Object.entries({running:8,reloading:10,laststand:8,firing:8,death:10}))soldierArt[name].src=`sprites/prologue/hero/soldier_${name}_48x48_${frames}f.png`;
  const combatArt={bullet:new Image(),soldierFlight:new Image(),soldierImpact:new Image(),soldierSpawn:new Image(),mercenaryFlight:new Image(),mercenaryImpact:new Image(),mercenarySpawn:new Image()};
  const combatAssetFiles={bullet:'bullet_16x8_6f.png',soldierFlight:'soldier_bullet_flight_24x10_4f.png',soldierImpact:'soldier_bullet_impact_16x16_6f.png',soldierSpawn:'soldier_bullet_spawn_24x10_2f.png',mercenaryFlight:'mercenary_bullet_flight_24x10_4f.png',mercenaryImpact:'mercenary_bullet_impact_16x16_6f.png',mercenarySpawn:'mercenary_bullet_spawn_24x10_2f.png'};
  for(const [name,file] of Object.entries(combatAssetFiles))combatArt[name].src=`sprites/prologue/hero/${file}`;
  const palette={night:'#101a31',deep:'#17233d',road:'#26334b',road2:'#2b3952',stone:'#68748a',sand:'#9b895f',gold:'#eac66d',cream:'#f1ead5',blue:'#364c6a',shadow:'#0b1020',green:'#324c48'};
  let levelNumber=1,map=[],enemies=[],keyDrop=null,levelDecor=[],bossSpawned=false;
  const exitGate={x:(cols-4)*T+8,y:10*T+8};
  const forms={mr:{name:'MR. KNIGHT',maxHp:3,damage:1,speed:64},moon:{name:'MOON KNIGHT',maxHp:9,damage:2,speed:68}};
  const campaignLevels=[
    {title:'MOONLIT DUNES',intro:'Quiet dunes surround a broken moon shrine. A jackal sentinel guards the path.',bossName:'JACKAL SENTINEL',bossType:'jackal_guardian',bossPattern:'leap',bossWeapon:'crescent claws',sand:[[8,6,4,3],[18,5,4,2],[13,15,5,3],[24,15,4,3]],rocks:[[9,9],[10,9],[21,7],[22,15]],decor:[[6,7,'altar'],[18,5,'obelisk'],[25,15,'rubble']],mobs:[['jackal_guardian',10,7],['shadow_stalker',14,15],['ancient_hunter',22,7],['jackal_guardian',23,15],['mummy_archer',18,10]]},
    {title:'OBELISK WAY',intro:'A whispering obelisk points toward the old courtyard. Something answers from the shadows.',bossName:'WHISPERING ARCHIVIST',bossType:'shadow_stalker',bossPattern:'shadowFan',bossWeapon:'spirit-bound scroll',sand:[[7,7,4,3],[15,15,5,3],[24,6,4,3],[24,15,4,3]],rocks:[[9,14],[10,14],[20,7],[21,7]],decor:[[8,6,'obelisk'],[18,15,'altar'],[26,6,'obelisk']],mobs:[['shadow_stalker',10,7],['jackal_guardian',14,15],['ancient_hunter',20,7],['shadow_stalker',23,15],['mummy_archer',18,10]]},
    {title:'JACKAL COURTYARD',intro:'Bronze footprints cross the courtyard. Its spear warden rises to defend the gate.',bossName:'BRONZE SPEAR WARDEN',bossType:'ancient_hunter',bossPattern:'spearFan',bossWeapon:'long bronze spear',sand:[[7,6,4,2],[10,15,4,3],[23,6,4,3],[23,15,4,3]],rocks:[[12,8],[13,8],[19,14],[20,14],[25,8],[26,8]],decor:[[8,7,'rubble'],[17,6,'obelisk'],[24,15,'altar']],mobs:[['jackal_guardian',10,7],['jackal_guardian',13,15],['shadow_stalker',20,7],['ancient_hunter',21,15],['mummy_archer',17,10]]},
    {title:'TOMB OF THE FORGOTTEN',intro:'Cold blue stone covers a forgotten name. A tomb wraith stirs beneath the sand.',bossName:'WRAITH OF THE FORGOTTEN',bossType:'shadow_stalker',bossPattern:'shadowBurst',bossWeapon:'haunted khopesh',sand:[[8,6,5,2],[8,15,5,2],[20,6,4,3],[22,15,4,2]],rocks:[[13,7],[14,7],[17,14],[18,14],[24,8],[25,8]],decor:[[7,8,'obelisk'],[16,6,'altar'],[23,15,'rubble']],mobs:[['shadow_stalker',10,7],['ancient_hunter',13,15],['jackal_guardian',20,7],['shadow_stalker',22,15],['mummy_archer',17,10]]},
    {title:'ECLIPSE SANCTUM',intro:'At the sanctum, the stolen lunar seal darkens the moon. The Eclipse Herald awaits.',bossName:'ECLIPSE HERALD',bossType:'ancient_hunter',bossPattern:'eclipseBurst',bossWeapon:'eclipse glaive',sand:[[7,6,4,3],[7,15,4,3],[23,6,4,3],[23,15,4,3]],rocks:[[11,7],[12,7],[11,14],[12,14],[20,7],[21,7],[20,14],[21,14]],decor:[[9,6,'obelisk'],[16,7,'altar'],[24,15,'obelisk']],mobs:[['ancient_hunter',9,7],['shadow_stalker',12,15],['jackal_guardian',18,7],['ancient_hunter',21,15],['shadow_stalker',24,8],['mummy_archer',16,10]]}
  ];
  let form='moon',player={x:3*T+8,y:10*T+8,face:'right',hp:9,maxHp:9,speed:68,anim:0,attack:0,invuln:0,hitFlash:0};
  const shots=[],impacts=[];
  let camera={x:0,y:0},toastTime=0,questDone=false,interactLock=false,attackLock=false,throwLock=false,day=0,mode='prologueCard',takeoverTime=0;
  let prologueTimer=0,prologueCarX=-110,prologueGateNear=false,prologueCutsceneDone=false,templeNoCount=0,templeChoiceReady=false,templeDialogueIndex=0,templeDialogueQueue=[],templeDialogueStage='',templeAscensionReady=false;
  const missionPlayer={x:240,y:274,face:'up',lastHorizontal:'right',hp:6,maxHp:6,ammo:30,anim:0,invuln:0,hitFlash:0,down:false,shootCooldown:0,shootAnim:0,reloadTimer:0};
  let guards=[],missionBullets=[],guardBullets=[],missionArchaeologists=[],prologueImpacts=[],prologueMuzzles=[];
  let battleStarted=false;
  const darts=[];let dartCooldown=0;
  let rebuke=null,rebukeCooldown=0,blessing=null,blessingCooldown=0,blessingUsed=false;
  let rebukeLock=false,blessingLock=false;
  const keys=new Set(),touch=new Set();
  let gamepadAxis={x:0,y:0},gamepadConnected=false;
  const padPrev={attack:false,throw:false,interact:false,switch:false,rebuke:false,blessing:false};
  const snap2=n=>Math.round(n);
  const pixel=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(snap2(x),snap2(y),Math.max(1,snap2(w)),Math.max(1,snap2(h)))};
  const tintCanvas=document.createElement('canvas');tintCanvas.width=64;tintCanvas.height=64;const tintCtx=tintCanvas.getContext('2d');
  function drawHitTint(sheet,sx,sy,sw,sh,dx,dy,dw,dh,flip=false){if(!sheet?.complete||!sheet.naturalWidth)return;tintCtx.clearRect(0,0,sw,sh);tintCtx.globalCompositeOperation='source-over';tintCtx.globalAlpha=1;tintCtx.drawImage(sheet,sx,sy,sw,sh,0,0,sw,sh);tintCtx.globalCompositeOperation='source-atop';tintCtx.fillStyle='#e34848';tintCtx.globalAlpha=.78;tintCtx.fillRect(0,0,sw,sh);tintCtx.globalCompositeOperation='source-over';tintCtx.globalAlpha=1;if(flip){ctx.save();ctx.translate(dx*2+dw,0);ctx.scale(-1,1);ctx.drawImage(tintCanvas,0,0,sw,sh,dx,dy,dw,dh);ctx.restore()}else ctx.drawImage(tintCanvas,0,0,sw,sh,dx,dy,dw,dh)}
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
    for(const shot of shots)drawEnemyShot(shot.x-camera.x,shot.y-camera.y,shot.kind,shot.angle||Math.atan2(shot.vy,shot.vx));
    for(const impact of impacts)drawImpact(impact);
    if(keyDrop&&!keyDrop.collected)drawLevelKey(keyDrop.x-camera.x,keyDrop.y-camera.y);
    drawPowerEffects();
    drawPlayer(player.x-camera.x,player.y-camera.y);
    darts.forEach(d=>drawDisc(d.x-camera.x,d.y-camera.y,d.spin));

  }
  function drawPrologue(){
    if(mode==='prologueShot'){ctx.fillStyle='#02040a';ctx.fillRect(0,0,W,H);if(prologueTimer>.3&&prologueTimer<.65){const t=(prologueTimer-.3)/.35;pixel(316+(missionPlayer.x-316)*t,190+(missionPlayer.y-190)*t,7,3,'#fff0bd');pixel(311,185,6,6,'#ffd270')}ctx.fillStyle='#e4d8bd';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText(prologueTimer<.8?'A LAST SHOT IN THE DARK':'THE WORLD FALLS SILENT',W/2,H/2);return}
    if(mode==='prologueCard'){drawDesertBackdrop();pixel(0,0,W,H,'#080e1dcc');ctx.textAlign='center';ctx.fillStyle='#eac66d';ctx.font='bold 12px monospace';ctx.fillText('EGYPT · SOMEWHERE IN THE DESERT',W/2,118);ctx.fillStyle='#f1ead5';ctx.font='10px monospace';ctx.fillText('A quiet contract. A dig site under the moon.',W/2,145);ctx.fillText('MARC SPECTOR · BEFORE THE TEMPLE',W/2,184);return}
    if(mode==='prologueCar'){drawDigSite(false);drawJeep(Math.min(65,prologueCarX),183,true,prologueTimer);for(const a of missionArchaeologists)drawArchaeologist(a.x,a.y,a.down);for(const g of guards)drawTrainingGuard(g);ctx.fillStyle='#f1ead5';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText('REMOTE DIG SITE · 2:17 A.M.',W/2,26);ctx.fillStyle='#eac66d';ctx.fillText('THE CONTRACT BEGINS',W/2,45);return}
    if(mode==='prologueFallout'||mode==='prologueLastStand'){drawDigSite(true);drawJeep(65,183);for(const a of missionArchaeologists)drawArchaeologist(a.x,a.y,a.down);for(const g of guards)drawTrainingGuard(g);drawMissionPlayer(false,mode==='prologueLastStand'&&prologueTimer>.74);if(mode==='prologueLastStand')drawLastGuardShot(prologueTimer);return}
    if(mode==='prologueTemple'||mode==='prologueAscension'||mode==='prologueTransform'||mode==='prologueRefusal'){drawTempleInterior();if(mode==='prologueTemple')drawMissionPlayer(false);if(mode==='prologueAscension'){drawKhonshuManifestation(prologueTimer+2);drawMissionPlayer(false)}if(mode==='prologueTransform'){drawKhonshuManifestation(8+prologueTimer*.25);drawTransformingMarc(prologueTimer)}return}
    const aftermath=mode==='prologueWreck'||mode==='prologueCrawl';
    if(aftermath){drawTempleScene();drawDownBodies()}else drawDigSite(false);
    if(!aftermath){drawJeep(65,183);for(const a of missionArchaeologists)drawArchaeologist(a.x,a.y,a.down);for(const g of guards)drawTrainingGuard(g);for(const b of missionBullets)drawMissionBullet(b,false);for(const b of guardBullets)drawMissionBullet(b,true);for(const fx of prologueMuzzles)drawMuzzleFlash(fx);for(const fx of prologueImpacts)drawCombatImpact(fx);drawMissionPlayer(false);drawTrainingBanner();if(!battleStarted&&(mode==='prologueExit'||mode==='prologueTraining'))drawBodyguardWarning();return}
    drawMissionPlayer(mode==='prologueCrawl');
    if(mode==='prologueWreck'){ctx.fillStyle=`rgba(0,0,0,${Math.max(0,.75-prologueTimer*.3)})`;ctx.fillRect(0,0,W,H);ctx.fillStyle='#e9dfc8';ctx.textAlign='center';ctx.font='9px monospace';ctx.fillText('BENEATH THE TEMPLE GATE',W/2,286)}
    if(mode==='prologueCrawl')drawCrawlBanner();
  }
  function drawDesertBackdrop(){
    ctx.fillStyle='#111a31';ctx.fillRect(0,0,W,H);
    // Small, deliberate star pixels keep the scene nocturnal without a flat sky.
    for(let y=8;y<104;y+=8)for(let x=8;x<W;x+=12){const n=tileNoise(x/8|0,y/8|0,3);if(n>.84){pixel(x,y,2,2,n>.96?'#fff0c7':'#8490a3');if(n>.96)pixel(x-2,y,6,2,'#59657c')}}
    // Layered distant ridges use stepped silhouettes like a handheld-era tile scene.
    for(let y=96;y<198;y+=4)for(let x=0;x<W;x+=8){const ridgeA=124+Math.sin(x*.027)*10+Math.sin(x*.061)*4;const ridgeB=145+Math.sin((x+65)*.022)*11+Math.sin(x*.047)*4;if(y>=ridgeA&&y<ridgeB)pixel(x,y,8,4,(x+y)%3?'#303345':'#3a3946');else if(y>=ridgeB&&y<194)pixel(x,y,8,4,(x+y)%4?'#48434a':'#52484a')}
    // A broad, irregular sand mountain replaces the pyramid silhouettes.
    for(let y=108;y<192;y+=4)for(let x=0;x<W;x+=8){const dx=(x-340)/165,crest=112+Math.pow(Math.abs(dx),1.7)*74+Math.sin(x*.031)*3;if(y>=crest){const shade=((x/8|0)+(y/4|0))%5;pixel(x,y,8,4,shade===0?'#6b5b50':shade<3?'#75614f':'#806a50');if(y<crest+8)pixel(x,y,8,1,'#9a7d57')}}
    pixel(0,192,W,4,'#b39a6b');
    // A varied 8-pixel sand grain pattern replaces the broad, empty ground bands.
    for(let y=196;y<H;y+=8)for(let x=0;x<W;x+=8){const n=tileNoise(x/8|0,y/8|0,11),m=tileNoise(x/8|0,y/8|0,29);pixel(x,y,8,8,n>.55?'#927d58':'#88734f');if(n>.35)pixel(x+1+(m*4|0),y+1+((1-m)*4|0),2,2,n>.78?'#c7aa70':'#756244');if(m>.88)pixel(x+5,y+5,2,2,'#d5bc83');if(n>.93)pixel(x+2,y+6,4,2,'#a48a5a')}
    // Pebbles and short wind marks provide a little scale around the dig.
    for(let i=0;i<24;i++){const x=(tileNoise(i,7,53)*W)|0,y=198+((tileNoise(i,9,71)*116)|0),n=tileNoise(i,11,97);pixel(x,y,4+(n*4|0),2,n>.5?'#635842':'#b49a68');if(n>.75)pixel(x+2,y-2,2,2,'#d0b67c')}
    drawCrescent(405,52);
  }
  function drawSmallTemple(x,y){pixel(x-70,y,140,6,'#746447');pixel(x-58,y-26,18,30,'#4a4550');pixel(x-50,y-30,100,8,'#a58b5c');pixel(x-48,y-25,12,25,'#8e7954');pixel(x+36,y-25,12,25,'#8e7954');pixel(x-22,y-24,44,30,'#10182b');pixel(x-7,y-36,14,12,'#c2a463');pixel(x-3,y-42,6,8,'#eac66d')}
  function drawDigSite(){
    ctx.fillStyle='#111a31';ctx.fillRect(0,0,W,H);
    // Moonlit sky above the excavation.
    for(let y=8;y<128;y+=12)for(let x=8;x<W;x+=16){const n=tileNoise(x/8|0,y/8|0,41);if(n>.89)pixel(x,y,2,2,n>.97?'#fff0c7':'#8a94a8')}
    drawCrescent(404,35);
    // Rounded, wind-shaped dunes frame the small temple on both sides.
    for(let y=48;y<160;y+=4)for(let x=0;x<144;x+=8){const dx=(x-64)/88,crest=65+Math.pow(Math.abs(dx),1.55)*76+Math.sin(x*.045)*3;if(y>=crest){pixel(x,y,8,4,((x/8|0)+(y/4|0))%4?'#61554c':'#74604c');if(y<crest+7)pixel(x,y,8,1,'#a1875b')}}
    for(let y=48;y<160;y+=4)for(let x=336;x<W;x+=8){const dx=(x-414)/78,crest=72+Math.pow(Math.abs(dx),1.5)*70+Math.sin(x*.039)*3;if(y>=crest){pixel(x,y,8,4,((x/8|0)+(y/4|0))%4?'#61554c':'#74604c');if(y<crest+7)pixel(x,y,8,1,'#a1875b')}}
    // Compact Khonshu temple, centered above the dig site.
    if(templeMapImage.complete&&templeMapImage.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(templeMapImage,0,0,384,256,160,48,160,107)}
    // The lower half is a broad, walkable sand field for the archaeologists and fight.
    pixel(0,156,W,4,'#bfa06a');
    for(let y=160;y<H;y+=8)for(let x=0;x<W;x+=8){const n=tileNoise(x/8|0,y/8|0,11),m=tileNoise(x/8|0,y/8|0,29);pixel(x,y,8,8,n>.55?'#927d58':'#88734f');if(n>.35)pixel(x+1+(m*4|0),y+1+((1-m)*4|0),2,2,n>.78?'#c7aa70':'#756244');if(m>.88)pixel(x+5,y+5,2,2,'#d5bc83');if(n>.93)pixel(x+2,y+6,4,2,'#a48a5a')}
    // Rope fence and stepped excavation pit, kept behind the combatants.
    pixel(112,178,256,3,'#c8ad76');pixel(112,178,3,48,'#a68d60');pixel(365,178,3,48,'#a68d60');pixel(112,223,256,3,'#a68d60');pixel(128,188,224,3,'#dfc68c');pixel(128,191,3,32,'#b1986a');pixel(349,191,3,32,'#b1986a');pixel(132,215,216,4,'#6b5740');pixel(145,219,190,17,'#514438');pixel(157,221,166,3,'#c6a978');pixel(177,224,126,9,'#3c3534');pixel(193,232,92,7,'#766043');pixel(214,239,50,8,'#4a4036');
    drawTent(24,267);drawTent(397,265);drawCrate(92,196);drawCrate(349,198);drawCrate(394,225);
    drawSurveyFlag(131,169,'#d99a56');drawSurveyFlag(345,169,'#b96650');drawSurveyFlag(222,244,'#d7bd7d');drawPottery(80,245);drawPickaxe(379,235);drawDryBrush(16,239);drawDryBrush(456,240);drawStonePile(64,285);drawStonePile(420,286);
  }
  function drawTent(x,y){pixel(x-3,y+26,58,3,'#111728');pixel(x+5,y+10,42,16,'#6d5740');pixel(x+9,y+5,34,8,'#9b7850');pixel(x+14,y+1,25,7,'#b89866');pixel(x+17,y+1,4,7,'#d4b377');pixel(x+29,y+1,4,7,'#d4b377');pixel(x+24,y+10,10,14,'#302d37');pixel(x+6,y+19,42,3,'#c4a46b');pixel(x+8,y+22,3,6,'#92764d');pixel(x+45,y+22,3,6,'#92764d');pixel(x+24,y-2,2,4,'#c5ac77')}
  function drawCrate(x,y){pixel(x,y,24,19,'#362d2b');pixel(x+2,y+2,20,15,'#886342');pixel(x+2,y+2,20,2,'#c19a60');pixel(x+3,y+5,18,1,'#a77d4e');pixel(x+3,y+13,18,1,'#6b5038');pixel(x+10,y+2,3,15,'#584332');pixel(x+2,y+9,20,2,'#584332');pixel(x+4,y+4,2,2,'#e1c17c');pixel(x+18,y+4,2,2,'#e1c17c');pixel(x+4,y+13,2,2,'#4a372e');pixel(x+18,y+13,2,2,'#4a372e')}
  function drawSurveyFlag(x,y,color){pixel(x,y,2,16,'#665238');pixel(x+2,y,10,2,color);pixel(x+2,y+2,7,2,color);pixel(x-2,y+14,6,2,'#b89a67')}
  function drawPottery(x,y){pixel(x+2,y,8,3,'#c89b5e');pixel(x,y+3,12,9,'#996d4a');pixel(x+2,y+12,8,3,'#5e493c');pixel(x+3,y+3,2,8,'#dfb778');pixel(x+8,y+4,2,7,'#6d4d39');pixel(x+4,y+7,4,2,'#e3bd7c')}
  function drawPickaxe(x,y){pixel(x,y,3,22,'#65503a');pixel(x-7,y+2,17,3,'#98784d');pixel(x-9,y,5,3,'#d2b276');pixel(x+7,y,5,3,'#d2b276');pixel(x+1,y+14,8,4,'#4a3c31')}
  function drawDryBrush(x,y){pixel(x+2,y+5,2,9,'#62503a');pixel(x+4,y+2,2,11,'#766143');pixel(x+6,y+6,2,8,'#63533c');pixel(x,y+4,2,5,'#a18a58');pixel(x+8,y+3,4,2,'#b1a06b');pixel(x-2,y+13,15,2,'#6e5c42')}
  function drawStonePile(x,y){pixel(x,y+5,8,5,'#62584b');pixel(x+7,y+2,9,8,'#777064');pixel(x+15,y+6,7,5,'#5c5549');pixel(x+4,y+4,4,2,'#b0a07d');pixel(x+9,y+3,4,2,'#c5b28a');pixel(x+17,y+7,3,2,'#9e9175');pixel(x+2,y+10,19,2,'#524a40')}
  function drawArchaeologist(x,y,down){
    const variant=Math.abs(Math.floor(x/32))%3;
    if(down){
      pixel(x-14,y+6,30,4,'#302b27');pixel(x-13,y+1,20,7,'#78664b');pixel(x-10,y+1,8,6,'#a98a5d');pixel(x+5,y+1,8,5,'#4d4940');pixel(x-2,y-2,14,8,'#b5a17e');pixel(x-12,y-5,12,8,'#c6a87a');pixel(x-13,y-8,15,4,'#84744e');pixel(x-11,y-6,2,1,'#342c27');pixel(x-5,y-6,2,1,'#342c27');pixel(x+11,y-1,8,2,'#67533b');return
    }
    // Boots, dusty trousers, and a short field jacket with a dark outline.
    pixel(x-7,y+12,6,3,'#292827');pixel(x+2,y+12,7,3,'#292827');pixel(x-6,y+5,5,8,'#65533e');pixel(x+1,y+5,5,8,'#756044');pixel(x-5,y+6,2,5,'#a18a60');pixel(x+2,y+6,2,5,'#aa9164');
    pixel(x-9,y-8,18,15,'#342e28');pixel(x-7,y-7,14,13,'#b19a70');pixel(x-6,y-6,12,10,variant===1?'#b9a47b':'#c1aa7c');pixel(x-8,y-4,4,8,'#8f7654');pixel(x+4,y-4,4,8,'#8a704e');pixel(x-7,y+1,14,3,'#70583e');
    // Canvas backpack and shoulder straps identify the team as field archaeologists.
    pixel(x+6,y-10,6,13,'#493d30');pixel(x+7,y-9,4,10,'#806546');pixel(x+7,y-7,4,2,'#c0a06a');pixel(x-6,y-7,2,8,'#725b3e');pixel(x+3,y-6,2,7,'#725b3e');
    // Skin, dark hair, brimmed expedition hat, and a tiny lamp.
    pixel(x-5,y-18,10,10,'#3a3029');pixel(x-4,y-17,8,8,variant===2?'#d0a16e':'#c99261');pixel(x-5,y-19,10,4,'#544333');pixel(x-8,y-17,16,3,'#88714a');pixel(x-5,y-23,10,5,'#a28b5c');pixel(x-3,y-24,7,2,'#c5ad76');pixel(x+3,y-23,3,3,'#e1c878');pixel(x-3,y-14,2,1,'#30271f');pixel(x+2,y-14,2,1,'#30271f');pixel(x,y-12,2,2,'#8b513d');
    // Gloves and a different small field tool for each researcher.
    pixel(x-10,y-3,3,5,'#c89562');pixel(x+7,y-3,3,5,'#c89562');
    if(variant===0){pixel(x+10,y-7,7,8,'#574839');pixel(x+11,y-6,5,6,'#d9c99d');pixel(x+12,y-5,3,1,'#8a7959');pixel(x+12,y-2,3,1,'#8a7959')}
    else if(variant===1){pixel(x+10,y-9,2,12,'#6b5036');pixel(x+9,y-11,5,3,'#d6bd83');pixel(x+10,y-12,3,2,'#eee0ae')}
    else{pixel(x-13,y-7,2,13,'#574331');pixel(x-16,y-8,8,2,'#b5a071');pixel(x-17,y-9,3,3,'#d8c18c')}
  }
  function drawDownBodies(){const spots=[[78,270],[158,286],[251,266],[337,286],[414,270]];for(let i=0;i<spots.length;i++)drawStripFrame(soldierArt.death,9,48,48,50,spots[i][0]-24,spots[i][1]-48,48,48,i%2===1);drawArchaeologist(276,260,true);drawArchaeologist(387,300,true);drawArchaeologist(110,296,true)}
  function drawDownGuard(x,y,last,eyesClosed=true){pixel(x-19,y-3,38,10,'#101728');pixel(x-17,y-5,22,12,'#315329');pixel(x+4,y-4,12,9,'#365b2a');pixel(x-22,y-2,8,7,'#6c482e');pixel(x+15,y-2,9,7,'#6c482e');pixel(x-16,y-12,14,12,'#bd8250');pixel(x-17,y-15,17,8,'#405b27');pixel(x-12,y-11,4,2,'#17131a');pixel(x-5,y-11,4,2,'#17131a');if(eyesClosed){pixel(x-11,y-7,4,1,'#493523');pixel(x-4,y-7,4,1,'#493523')}else{pixel(x-11,y-7,4,2,'#f1d9a9');pixel(x-4,y-7,4,2,'#f1d9a9')}pixel(x+3,y-1,16,3,'#6f5534');if(last){pixel(x+13,y-8,17,3,'#282b32');pixel(x+25,y-9,5,5,'#9b8056')}}
  function drawLastGuardShot(t){const g=guards[4],x=g.x,y=g.y,frame=Math.min(7,Math.floor(t*9)),left=x-24,top=y-48;drawStripFrame(soldierArt.laststand,frame,48,48,50,left,top,48,48,g.face==='left');const dir=g.face==='left'?-1:1,ox=x+dir*21,oy=y-25;if(t>.42&&t<.58)drawMuzzleFlash({x:ox,y:oy,angle:dir<0?Math.PI:0,age:t-.42});if(t>.42&&t<.88){const age=t-.42,q=Math.min(1,age/.32),shot={x:ox+(missionPlayer.x-ox)*q,y:oy+(missionPlayer.y-20-oy)*q,vx:missionPlayer.x-ox,vy:missionPlayer.y-20-oy,originX:ox,originY:oy,age};drawMissionBullet(shot,true)}if(t>.74)drawCombatImpact({x:missionPlayer.x,y:missionPlayer.y-18,age:t-.74,owner:'soldier'});ctx.fillStyle='#f1ead5';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('ONE BODYGUARD STIRS',W/2,28)}
  function drawTempleScene(){drawDesertBackdrop();if(templeMapImage.complete&&templeMapImage.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(templeMapImage,0,0,384,256,0,0,W,H)}else{pixel(65,55,350,5,'#756448');pixel(81,60,318,7,'#b99a64');pixel(98,67,284,12,'#8e7954');pixel(112,79,256,19,'#473e3b');pixel(128,95,224,118,'#4c4650');pixel(146,103,188,105,'#79684a');pixel(174,116,132,91,'#151a2b');pixel(191,119,98,88,'#080d19');pixel(108,88,24,136,'#c2a56d');pixel(348,88,24,136,'#c2a56d');pixel(100,81,40,10,'#e0c783');pixel(340,81,40,10,'#e0c783');drawKhonshuStatue(120,106);drawKhonshuStatue(360,106)}pixel(0,244,W,76,'#927d55');pixel(0,244,W,4,'#c8a968');for(let y=252;y<H;y+=8)for(let x=0;x<W;x+=8){const n=tileNoise(x/8|0,y/8|0,73);if(n>.38)pixel(x+2+(n*3|0),y+2+(n*3|0),2,2,n>.77?'#d2b477':'#766244');if(n>.94)pixel(x+5,y+1,2,2,'#e0c887')}}
  function drawTempleInterior(){
    // Symmetrical moonlit sanctum, adapted to the reference at the game's native pixel scale.
    pixel(0,0,W,H,'#15192c');
    // Side walls recede into a tall central barrel vault.
    for(let y=75;y<218;y+=14){
      const inset=Math.max(0,Math.floor((y-75)*.12));
      for(let x=inset;x<W-inset;x+=20){
        const n=tileNoise(x/8|0,y/4|0,311),stone=n>.6?'#34364a':'#2a3044';
        pixel(x,y,20,14,stone);pixel(x+1,y+1,18,2,'#555064');pixel(x+2,y+11,16,2,'#1c263a');
        if((x<95||x>385)&&n>.32){pixel(x+5,y+4,8,2,'#6e5b50');pixel(x+6,y+6,2,4,'#90775a');pixel(x+11,y+7,4,2,'#b09364')}
      }
    }
    // Deep arched ceiling with repeated ribs leading the eye toward the moon oculus.
    for(let y=0;y<91;y+=4){
      const half=Math.min(239,Math.floor(148+Math.sqrt(Math.max(0,1-(y/98)**2)*8800)));
      for(let x=240-half;x<240+half;x+=8){const n=tileNoise(x/8|0,y/4|0,323);pixel(x,y,8,4,n>.7?'#655365':n>.35?'#51465a':'#423c52');if(n>.77)pixel(x+1,y+1,4,2,'#88705d')}
    }
    for(let rib=0;rib<7;rib++){
      const side=31+rib*27;
      for(let j=0;j<25;j++){
        const t=j/24,y=8+Math.round(t*77),x=240-side+Math.round(t*(side*.47));
        pixel(x,y,5,5,rib%2?'#a1896e':'#796471');pixel(x+2,y+1,2,4,'#d0ad75');
        pixel(480-x-5,y,5,5,rib%2?'#a1896e':'#796471');pixel(480-x-2,y+1,2,4,'#d0ad75');
      }
    }
    // Stone rim and open night sky in the oculus.
    for(let dy=-31;dy<=31;dy+=3){const rx=Math.sqrt(Math.max(0,1-(dy/31)**2))*86;pixel(240-rx-7,25+dy,Math.ceil(rx*2+14),3,'#514859');pixel(240-rx-3,25+dy,Math.ceil(rx*2+6),3,'#b6a17b');pixel(240-rx,25+dy,Math.ceil(rx*2),3,'#1a2941')}
    for(let i=0;i<23;i++){const sx=177+(i*43%126),sy=4+(i*17%39);if(Math.abs(sx-240)<76)pixel(sx,sy,2,2,i%4?'#b7c8d0':'#f2e8c6')}
    // Bright pixel crescent hanging in the opening.
    pixel(235,7,15,3,'#9db4c4');pixel(231,10,20,4,'#d5e2dd');pixel(228,14,25,4,'#edf1e5');pixel(225,18,29,4,'#f3f0df');pixel(226,22,27,4,'#d6e4dc');pixel(231,26,20,4,'#a9c2d0');pixel(238,30,12,3,'#738ba6');pixel(245,12,8,18,'#1a2941');pixel(242,9,7,9,'#1a2941');pixel(242,24,8,8,'#1a2941');
    // Visible stepped shafts of moonlight fall to the statue and altar.
    ctx.globalAlpha=.08;pixel(190,53,100,17,'#c6dce0');ctx.globalAlpha=.06;pixel(202,70,76,29,'#dce4dc');ctx.globalAlpha=.045;pixel(214,99,52,47,'#f1e9d2');ctx.globalAlpha=1;
    // Rear wall with a high central shrine arch and carved bands.
    pixel(0,72,W,8,'#786654');pixel(0,78,W,3,'#c0a273');
    pixel(145,78,190,133,'#69584e');pixel(153,82,174,126,'#b79a6b');pixel(161,87,158,120,'#3d4050');pixel(169,92,142,115,'#252e43');pixel(178,100,124,107,'#1b263d');
    for(let y=88;y<205;y+=12){pixel(150,y,8,3,'#e2c78c');pixel(322,y,8,3,'#e2c78c');pixel(154,y+3,3,5,'#9b805a');pixel(319,y+3,3,5,'#9b805a')}
    for(let x=8;x<145;x+=16){pixel(x,84,8,3,'#b3996e');pixel(x+2,89,3,7,'#786852');pixel(x+7,91,5,2,'#d0b578')}
    for(let x=335;x<472;x+=16){pixel(x,84,8,3,'#b3996e');pixel(x+2,89,3,7,'#786852');pixel(x+7,91,5,2,'#d0b578')}
    // Carved columns: lotus capitals, fluted shafts, glyphs, and heavy plinths.
    const column=(cx,top,base,w,shade)=>{
      const h=base-top,mid=cx-w/2|0,cap=Math.max(9,Math.floor(w*.42));
      pixel(mid-6,base-5,w+12,6,'#302d37');pixel(mid-4,base-8,w+8,5,'#a78b60');pixel(mid-2,base-12,w+4,5,'#d0b37b');pixel(mid,base-16,w,4,'#71604e');
      pixel(mid+2,top+cap,w-4,h-cap-17,shade);pixel(mid+5,top+cap+3,Math.max(2,w-10),h-cap-24,'#b49a73');
      pixel(mid+4,top+cap+2,2,h-cap-20,'#dfc88e');pixel(mid+w-6,top+cap+3,2,h-cap-21,'#514a4d');
      // lotus-leaf capital and layered abacus
      pixel(mid-5,top+cap-3,w+10,5,'#786451');pixel(mid-7,top+cap-8,w+14,5,'#bd9b66');pixel(mid-5,top+cap-13,w+10,5,'#8a7056');pixel(mid-2,top+cap-18,w+4,5,'#d2b77e');
      for(let k=0;k<3;k++){pixel(mid+3+k*Math.max(2,(w-8)/3),top+cap-16,2,8,'#e0c990');pixel(mid+4+k*Math.max(2,(w-8)/3),top+cap-20,2,5,'#9a7b59')}
      for(let yy=top+cap+8;yy<base-18;yy+=17){
        pixel(mid+Math.floor(w*.28),yy,Math.max(4,Math.floor(w*.45)),2,'#554d4d');pixel(mid+Math.floor(w*.36),yy+3,2,6,'#e0c78c');pixel(mid+Math.floor(w*.56),yy+4,2,4,'#d7b77b');pixel(mid+Math.floor(w*.40),yy+10,Math.max(4,Math.floor(w*.27)),2,'#75614b');pixel(mid+Math.floor(w*.7),yy+2,2,2,'#ebd7a0')
      }
    };
    // layered rows create the perspective from the reference without hiding the center.
    column(26,79,226,39,'#8b735e');column(111,91,218,29,'#968067');column(157,101,197,18,'#766858');
    column(454,79,226,39,'#8b735e');column(369,91,218,29,'#968067');column(323,101,197,18,'#766858');
    // Side braziers glow against the cool stone.
    const brazier=(x,y)=>{pixel(x-8,y+15,16,3,'#292c38');pixel(x-5,y+8,10,8,'#554741');pixel(x-9,y+6,18,3,'#ad8a5b');pixel(x-6,y+3,12,3,'#d4ad68');pixel(x-2,y-1,4,7,'#f2d789');pixel(x-1,y-5,3,5,'#fff0b4');pixel(x-13,y+18,26,3,'#8f7552');pixel(x-2,y+21,4,17,'#47404a');pixel(x-7,y+37,14,3,'#8f7552')};
    brazier(80,178);brazier(400,178);brazier(138,160);brazier(342,160);
    // Monumental jackal-headed Khonshu statue, wrapped in pale stone bandages.
    const sx=240,feet=193;
    // wind-torn mantle and feet
    pixel(sx-30,feet-73,12,63,'#555362');pixel(sx-35,feet-54,9,45,'#77706b');pixel(sx+18,feet-73,12,63,'#555362');pixel(sx+26,feet-53,9,44,'#77706b');
    pixel(sx-19,feet-13,13,12,'#d6cdb7');pixel(sx+5,feet-13,13,12,'#d6cdb7');pixel(sx-22,feet-5,18,5,'#efe7d3');pixel(sx+3,feet-5,18,5,'#efe7d3');
    // robe body and deliberate bandage strokes
    pixel(sx-20,feet-78,40,66,'#aaa99f');pixel(sx-16,feet-76,32,59,'#e3ddcd');pixel(sx-22,feet-71,44,8,'#c4bca9');
    for(let i=0;i<8;i++){const yy=feet-68+i*7;pixel(sx-17+(i%2)*3,yy,34,3,i%2?'#f3eddf':'#b8b7b0');pixel(sx-12,yy+3,25,2,'#888a91');pixel(sx-7+(i%3)*2,yy+5,17,1,'#d8d0bf')}
    // shoulders, hanging arms and wrapped fingers
    pixel(sx-30,feet-72,12,20,'#c4bdad');pixel(sx+18,feet-72,12,20,'#c4bdad');pixel(sx-34,feet-57,8,28,'#d9d1be');pixel(sx+26,feet-57,8,28,'#d9d1be');pixel(sx-37,feet-31,10,13,'#e4dcc9');pixel(sx+27,feet-31,10,13,'#e4dcc9');
    pixel(sx-28,feet-51,11,3,'#8c8b8b');pixel(sx+18,feet-50,12,3,'#8c8b8b');pixel(sx-37,feet-22,12,3,'#b9b3a7');pixel(sx+25,feet-22,12,3,'#b9b3a7');
    // jackal mask with tall ears, long muzzle, and luminous eyes
    pixel(sx-15,feet-110,30,33,'#b9b5a9');pixel(sx-12,feet-107,24,27,'#eee8d8');pixel(sx-13,feet-129,8,24,'#c9c2b2');pixel(sx+5,feet-129,8,24,'#c9c2b2');pixel(sx-10,feet-125,3,18,'#f2ead8');pixel(sx+7,feet-125,3,18,'#f2ead8');
    pixel(sx-12,feet-96,24,7,'#555363');pixel(sx-8,feet-95,5,4,'#f1d788');pixel(sx+3,feet-95,5,4,'#f1d788');pixel(sx-4,feet-87,8,12,'#d6d0c2');pixel(sx-6,feet-78,12,4,'#68616a');pixel(sx-2,feet-80,4,3,'#3d3e4d');
    // tall crescent staff beside the statue
    pixel(sx+38,feet-123,4,122,'#5a4b43');pixel(sx+39,feet-121,2,119,'#d0b176');pixel(sx+29,feet-126,4,18,'#e0d7c4');pixel(sx+33,feet-136,4,15,'#f0e9d7');pixel(sx+37,feet-144,4,12,'#f0e9d7');pixel(sx+41,feet-141,4,13,'#f0e9d7');pixel(sx+45,feet-132,4,12,'#d8cdb8');pixel(sx+27,feet-128,21,4,'#b79a66');
    // Stepped dais sits below the statue; open sand foreground stays clear for Marc.
    pixel(186,191,108,5,'#5b5148');pixel(181,196,118,5,'#b69a69');pixel(188,201,104,5,'#d0b47b');pixel(198,206,84,5,'#887456');pixel(205,211,70,4,'#b59866');
    pixel(0,215,W,105,'#9a805a');pixel(0,215,W,4,'#d1b176');
    // sandy drifts, scattered grains, and the central flagstone approach from the reference
    for(let y=221;y<H;y+=8)for(let x=0;x<W;x+=10){const n=tileNoise(x/5|0,y/4|0,355);if(n>.46)pixel(x+1+(n*6|0),y+1+(n*4|0),2,2,n>.84?'#e0c58a':n>.63?'#80694d':'#b39768');if(n>.94)pixel(x+5,y+5,3,1,'#d7bd84')}
    for(let i=0;i<8;i++){const yy=222+i*10,spread=106+i*8;pixel(0,yy,spread,2,i%2?'#c2a16b':'#80694e');pixel(W-spread,yy,spread,2,i%2?'#c2a16b':'#80694e')}
    // A short worn stone path only at the very bottom, leaving a broad transformation patch.
    for(let row=0;row<3;row++){const y=296+row*8,half=27+row*13;pixel(240-half,y,half*2,8,'#746958');pixel(240-half+2,y+1,half*2-4,2,'#c0aa7a');for(let x=240-half+8;x<240+half;x+=20)pixel(x,y+4,2,4,'#554d45')}
    for(let i=0;i<4;i++){const y=305-i*15,spread=31-i*5;pixel(240-spread,y,4,3,'#695841');pixel(240+spread-4,y-5,4,3,'#695841')}
  }
  function drawKhonshuManifestation(t){
    if(t<.25)return;
    const appear=Math.min(1,(t-.25)*.8),bob=Math.round(Math.sin(t*1.7)*1),x=240,y=32+bob;
    ctx.save();ctx.globalAlpha=appear;
    // A steady, luminous pixel apparition: no old photographic sprite or frame flicker.
    for(let i=0;i<6;i++){const w=18+i*5;ctx.globalAlpha=appear*(.035+i*.008);pixel(x-w,y+18+i*15,w*2,5,'#a8c7dc')}
    ctx.globalAlpha=appear;
    // Crescent staff, outlined in gold and moonlit silver.
    pixel(x+23,y+12,3,94,'#443d3c');pixel(x+24,y+12,2,91,'#c5b57f');
    pixel(x+14,y+9,4,13,'#d6d0bb');pixel(x+18,y+2,4,12,'#f0ead8');pixel(x+22,y-3,4,9,'#f0ead8');pixel(x+26,y,4,10,'#e6dfca');pixel(x+30,y+7,4,11,'#c9c3b2');
    // Tattered dark mantle frames the pale, wrapped body.
    pixel(x-18,y+39,9,46,'#30364b');pixel(x-22,y+51,7,37,'#48516a');pixel(x+9,y+40,10,45,'#30364b');pixel(x+16,y+54,8,34,'#48516a');
    // Jackal hood and upright ears.
    pixel(x-10,y+18,20,22,'#d4d0c3');pixel(x-8,y+20,16,17,'#f0ebdc');pixel(x-9,y+9,5,14,'#b8b6ae');pixel(x+4,y+9,5,14,'#b8b6ae');
    pixel(x-8,y+25,16,7,'#34394b');pixel(x-5,y+27,3,3,'#f3d98c');pixel(x+3,y+27,3,3,'#f3d98c');pixel(x-2,y+34,4,3,'#8c8277');
    // Bandage layers and hanging strips stay crisp at the game's native pixel scale.
    pixel(x-13,y+42,25,34,'#e4e0d3');pixel(x-10,y+45,19,29,'#f4efe0');
    for(let i=0;i<5;i++){const yy=y+46+i*6;pixel(x-10+(i%2)*2,yy,19,2,i%2?'#b9bbc0':'#d2ccbd');pixel(x-6,yy+2,12,1,'#9ea5b3')}
    pixel(x-11,y+47,6,17,'#d9d5c8');pixel(x+8,y+47,6,18,'#d9d5c8');pixel(x-15,y+52,5,19,'#eee9dc');pixel(x+13,y+52,5,18,'#eee9dc');
    pixel(x-10,y+76,8,19,'#dedacc');pixel(x+2,y+76,8,19,'#eee9dc');pixel(x-11,y+93,9,4,'#c1b9a8');pixel(x+2,y+93,9,4,'#c1b9a8');
    // Subtle halo dots add life without flashing or obscuring the dialogue.
    ctx.globalAlpha=appear*.72;for(let i=0;i<7;i++){const px=x-30+(i*19%61),py=y+20+(i*23%79);pixel(px,py,2,2,i%2?'#d7c27d':'#b8d2de')}
    ctx.restore();
  }
  function drawTransformingMarc(t){
    const x=240,feet=277,clamp=n=>Math.max(0,Math.min(1,n));
    // Bandages uncoil from the floor and rise toward Marc in staggered streams.
    for(let i=0;i<9;i++){
      const delay=i*.13,rise=clamp((t-delay)/1.4),baseX=x-27+i*7;
      if(rise<=0)continue;
      const length=Math.max(3,Math.round(rise*48));
      for(let j=0;j<length;j+=4){const sway=Math.round(Math.sin(t*6+i+j*.17)*4);const by=feet-j;pixel(baseX+sway,by,3,4,j%8===0?'#ffffff':'#e8e5dc');pixel(baseX+sway+3,by+1,1,2,'#aab4c4')}
      pixel(baseX-2,feet-2,8,2,'#f1ead5');
    }
    // Marc's injured body fades as Khonshu's wrappings pull him upright.
    const proneAlpha=1-clamp((t-.35)/.95);
    if(proneAlpha>0){ctx.globalAlpha=proneAlpha;missionPlayer.down=true;drawMissionPlayer(false);ctx.globalAlpha=1}
    const rise=clamp((t-.65)/1.25),idle=mercenaryArt.idle;
    if(rise>0&&t<3.2&&idle.complete&&idle.naturalWidth){const frame=Math.floor(t*5)%4;ctx.globalAlpha=rise;drawStripFrame(idle,frame,32,48,32,x-16,feet-48,32,48);ctx.globalAlpha=1}
    // White cloth winds across his head, torso, arms, and legs in separate passes.
    const wrapProgress=clamp((t-.55)/2.8),wrapCount=Math.floor(wrapProgress*9);
    for(let i=0;i<wrapCount;i++){
      const wy=feet-43+i*5,drift=Math.round(Math.sin(t*7+i*1.7)*7),left=x-14+drift;
      pixel(left,wy,27,3,'#e5e4df');pixel(left+2,wy,23,1,'#fffdf4');pixel(left+5,wy+3,17,1,'#9faabd');
    }
    if(t>=3.2){const sheet=spriteSheets.moon_knight;if(sheet.complete&&sheet.naturalWidth)ctx.drawImage(sheet,0,0,32,48,x-16,feet-48,32,48);else{pixel(x-7,feet-43,14,13,'#f1ead5');pixel(x-10,feet-29,20,24,'#f1ead5')}}
    // A full-screen white beat separates the finished wrapping from the reveal.
    if(t>=3.85&&t<=4.45){const flash=1-Math.abs(t-4.15)/.30;ctx.globalAlpha=clamp(flash);pixel(0,0,W,H,'#fffdf4');ctx.globalAlpha=1}
  }
  function drawKhonshuStatue(x,y){pixel(x-10,y-2,20,39,'#283147');pixel(x-7,y-13,14,15,'#39435a');pixel(x-8,y-23,4,12,'#d0ba80');pixel(x+4,y-23,4,12,'#d0ba80');pixel(x-13,y+34,26,5,'#bd9b5d');pixel(x-4,y-6,3,3,'#edc971');pixel(x+2,y-6,3,3,'#edc971')}
  function drawJeep(x,y,moving=false,time=0){
    const bob=moving?Math.sin(time*17)*1.2:0;y+=bob;
    // Warm headlamps cast a short pixelated beam across the sand at night.
    if(moving){ctx.save();ctx.globalAlpha=.14;ctx.fillStyle='#f3d994';ctx.beginPath();ctx.moveTo(x+48,y-8);ctx.lineTo(x+104,y-27);ctx.lineTo(x+104,y+27);ctx.lineTo(x+48,y+7);ctx.closePath();ctx.fill();ctx.restore()}
    // Dust puffs trail the rolling wheels.
    if(moving)for(let i=0;i<7;i++){const p=(time*1.8+i*.17)%1,dx=p*28,yy=y+14+Math.sin(time*8+i*1.8)*4;pixel(x-49-dx,yy,4+(i%3)*2,2,i%2?'#b9a16c':'#79684f')}
    pixel(x-50,y+17,104,8,'#171b22');
    // Deep-tread tires with turning hubs.
    const roll=moving?(Math.floor(time*12)%2):0;
    for(const wx of [x-30,x+30]){pixel(wx-10,y+4,20,20,'#15191d');pixel(wx-8,y+6,16,16,'#323536');pixel(wx-5,y+9,10,10,'#aa9562');pixel(wx-3,y+11,6,6,'#5d604c');pixel(wx-2+roll,y+9,2,10,'#c0aa74');pixel(wx-7,y+8,2,4,'#565145');pixel(wx+5,y+12,2,4,'#565145');pixel(wx-1,y+13,3,2,'#e1c787')}
    // Chassis, wheel arches, and angular olive bodywork.
    pixel(x-47,y-5,94,22,'#272c2c');pixel(x-46,y-10,86,18,'#59654a');pixel(x-42,y-12,74,5,'#79805a');pixel(x-44,y+7,84,3,'#42483b');pixel(x-42,y+1,20,5,'#3c4738');pixel(x+21,y+1,20,5,'#3c4738');pixel(x-45,y-8,3,13,'#82805a');pixel(x+40,y-8,3,13,'#82805a');
    // Open cabin, padded seats, roll cage, windshield and wipers; no driver is drawn.
    pixel(x-19,y-25,36,19,'#4b5945');pixel(x-16,y-22,30,13,'#203142');pixel(x-13,y-20,23,9,'#53677a');pixel(x-2,y-20,3,9,'#2d3b48');pixel(x-19,y-29,3,24,'#252b2d');pixel(x+16,y-31,3,25,'#252b2d');pixel(x-19,y-30,39,3,'#343936');pixel(x-16,y-14,9,9,'#49382b');pixel(x-14,y-16,7,3,'#8c7150');pixel(x+1,y-14,9,9,'#49382b');pixel(x+3,y-16,7,3,'#8c7150');pixel(x+15,y-28,4,16,'#9aa5a3');pixel(x+18,y-28,2,16,'#34444d');pixel(x+13,y-14,5,2,'#222a31');pixel(x+18,y-14,5,2,'#222a31');
    // Cargo rack, canvas packs, side door, grab handle and expedition markings.
    pixel(x-45,y-17,20,12,'#424b3b');pixel(x-43,y-15,16,8,'#786447');pixel(x-41,y-16,11,2,'#b09a68');pixel(x-38,y-11,6,3,'#594932');pixel(x-23,y-23,2,14,'#343a34');pixel(x-25,y-23,17,2,'#343a34');
    pixel(x-8,y-8,25,12,'#65704e');pixel(x-5,y-6,19,2,'#8d8a5b');pixel(x-5,y+1,18,2,'#41463a');pixel(x+6,y-4,4,2,'#d4bf7e');pixel(x+14,y-6,3,2,'#252b2d');pixel(x-2,y-3,3,6,'#4f503e');pixel(x-14,y-3,4,8,'#4e5a46');pixel(x-13,y-1,2,4,'#c0a86e');
    // Hood, raised fenders, grille, lights, bumper, mirror and rear spare tire.
    pixel(x+20,y-12,23,18,'#65704e');pixel(x+22,y-14,19,4,'#8d8a5b');pixel(x+25,y-10,12,2,'#a49a65');pixel(x+26,y-7,2,3,'#4b513f');pixel(x+35,y-7,2,3,'#4b513f');pixel(x+40,y-10,6,15,'#252b2d');for(let i=0;i<5;i++)pixel(x+41,y-8+i*3,4,1,'#a8a18a');pixel(x+47,y-9,5,5,'#f2d783');pixel(x+47,y+1,5,5,'#f2d783');pixel(x+46,y+9,10,4,'#343833');pixel(x+48,y+10,4,2,'#8b8c79');pixel(x+7,y-33,2,7,'#252b2d');pixel(x+8,y-34,5,2,'#252b2d');pixel(x-46,y-9,5,4,'#bd9a5b');pixel(x-50,y-11,9,17,'#1b2023');pixel(x-48,y-8,5,11,'#4e5047');pixel(x-46,y-5,2,5,'#a58e5d');
    // A short cloth pennant flutters from the rear rack while the jeep is moving.
    pixel(x-22,y-39,2,15,'#30362f');pixel(x-20,y-39,9,4,moving&&roll?'#c9874c':'#a88c59');pixel(x-19,y-38,6,2,'#d6ba79');
  }
  function drawStripFrame(sheet,frame,frameW,frameH,spacing,x,y,w=frameW,h=frameH,flip=false){if(!sheet?.complete||!sheet.naturalWidth)return;ctx.save();if(flip){ctx.translate(x*2+w,0);ctx.scale(-1,1)}ctx.drawImage(sheet,frame*spacing,0,frameW,frameH,x,y,w,h);ctx.restore()}
  function drawTrainingGuard(g){const x=g.x,y=g.y;if(g.down){if(g.lastStand&&mode==='prologueLastStand')return;if(g.fallTimer>0&&soldierArt.death.complete){const frame=Math.min(9,Math.floor((.75-g.fallTimer)/.075));drawStripFrame(soldierArt.death,frame,48,48,50,x-24,y-48,48,48,g.face==='left')}else drawStripFrame(soldierArt.death,9,48,48,50,x-24,y-48,48,48,g.face==='left');return}let sheet,frame;if(g.fireAnim>0){sheet=soldierArt.firing;frame=Math.min(7,Math.floor((.42-g.fireAnim)*19))}else if(g.reloadTimer>0){sheet=soldierArt.reloading;frame=Math.min(9,Math.floor((.9-g.reloadTimer)*11))}else if(g.moving){sheet=soldierArt.running;frame=Math.floor(g.anim*10)%8}else{sheet=soldierArt.firing;frame=0}if(g.hitFlash>0)drawHitTint(sheet,frame*50,0,48,48,x-24,y-48,48,48,g.face==='left');else drawStripFrame(sheet,frame,48,48,50,x-24,y-48,48,48,g.face==='left');pixel(x-18,y-56,36,5,'#10182b');pixel(x-16,y-54,32,2,'#293143');pixel(x-15,y-54,Math.max(2,30*g.hp/g.maxHp),2,'#d25b56')}
  function drawMissionBullet(b,hostile=false){const owner=hostile?'soldier':'mercenary',spawn=hostile?combatArt.soldierSpawn:combatArt.mercenarySpawn,flight=hostile?combatArt.soldierFlight:combatArt.mercenaryFlight,angle=Math.atan2(b.vy,b.vx);ctx.save();ctx.translate(snap2(b.age<.08?b.originX:b.x),snap2(b.age<.08?b.originY:b.y));ctx.rotate(angle);if(b.age<.08)drawStripFrame(spawn,Math.min(1,Math.floor(b.age*25)),24,10,26,-12,-5,24,10);else drawStripFrame(flight,Math.min(3,Math.floor((b.age-.08)*24)),24,10,26,-12,-5,24,10);ctx.restore()}
  function drawMuzzleFlash(effect){ctx.save();ctx.translate(snap2(effect.x),snap2(effect.y));ctx.rotate(effect.angle||0);drawStripFrame(combatArt.bullet,Math.min(5,Math.floor(effect.age*30)),16,8,18,-8,-4,16,8);ctx.restore()}
  function drawCombatImpact(effect){const sheet=effect.owner==='soldier'?combatArt.soldierImpact:combatArt.mercenaryImpact,frame=Math.min(5,Math.floor(effect.age*18));drawStripFrame(sheet,frame,16,16,18,snap2(effect.x-8),snap2(effect.y-8),16,16)}
  function drawMissionPlayer(crawling=false,falling=false){const x=snap2(missionPlayer.x),y=snap2(missionPlayer.y);let sheet,frame,count;if(falling||missionPlayer.down){sheet=mercenaryArt.fall;count=11;frame=falling?Math.min(10,Math.floor(prologueTimer*12)):10}else if(crawling){sheet=mercenaryArt.crawl;count=8;frame=Math.floor(missionPlayer.anim*8)%count}else if(missionPlayer.reloadTimer>0){sheet=mercenaryArt.reload;count=17;frame=Math.min(16,Math.floor((1.4-missionPlayer.reloadTimer)*13))}else if(missionPlayer.shootAnim>0){sheet=mercenaryArt.shoot;count=10;frame=Math.min(9,Math.floor((.55-missionPlayer.shootAnim)*18))}else if(missionPlayer.moving&&(keys.has('shift')||touch.has('run'))){sheet=mercenaryArt.run;count=8;frame=Math.floor(missionPlayer.anim*12)%count}else if(missionPlayer.moving){sheet=mercenaryArt.walk;count=8;frame=Math.floor(missionPlayer.anim*9)%count}else{sheet=mercenaryArt.idle;count=4;frame=Math.floor(missionPlayer.anim*4)%count}const ready=sheet?.complete&&sheet.naturalWidth;if(ready){ctx.save();if(missionPlayer.lastHorizontal==='left'){ctx.translate(x*2,0);ctx.scale(-1,1)}if(missionPlayer.hitFlash>0)drawHitTint(sheet,frame*32,0,32,48,x-16,y-48,32,48);else ctx.drawImage(sheet,frame*32,0,32,48,x-16,y-48,32,48);ctx.restore()}else{pixel(x-9,y-16,18,24,missionPlayer.hitFlash>0?'#e34848':'#37434b');pixel(x-7,y-31,14,15,missionPlayer.hitFlash>0?'#e34848':'#c48c56');pixel(x-10,y-35,20,7,'#282c32')}if(!falling&&!missionPlayer.down&&missionPlayer.shootAnim<=0)drawHeldRifle(x,y)}
  function drawHeldRifle(x,y){const left=missionPlayer.lastHorizontal==='left';if(left){pixel(x-14,y-28,12,3,'#242a31');pixel(x-19,y-28,6,2,'#0d131b');pixel(x-10,y-25,3,5,'#55432f')}else{pixel(x+2,y-28,12,3,'#242a31');pixel(x+11,y-28,6,2,'#0d131b');pixel(x+5,y-25,3,5,'#55432f')}}
  function drawCrawlBanner(){ctx.fillStyle='#111a31dd';ctx.fillRect(8,8,250,34);ctx.fillStyle='#fff0c7';ctx.font='8px monospace';ctx.textAlign='left';ctx.fillText('MARC · CRITICAL CONDITION',16,21);ctx.fillStyle='#eac66d';ctx.fillText('W/A/S/D OR ARROWS · CRAWL TO GATE',16,33)}
  function drawTrainingBanner(){ctx.fillStyle='#111a31dd';ctx.fillRect(6,7,468,38);ctx.fillStyle='#fff0c7';ctx.font='8px monospace';ctx.textAlign='left';ctx.fillText('TUTORIAL: W/A/S/D OR ARROWS MOVE   ·   SHIFT SPRINT   ·   SPACE / FIRE SHOOT',12,21);ctx.fillStyle='#eac66d';ctx.fillText(`${battleStarted?'BATTLE ACTIVE':'APPROACH · FIRST SHOT STARTS BATTLE'}   ·   BODYGUARDS ${guards.filter(g=>g.down).length}/5   ·   AMMO ${missionPlayer.ammo}`,12,37)}
  function drawBodyguardWarning(){pixel(120,48,240,35,'#101a31');pixel(120,48,240,2,'#d1ae63');pixel(120,81,240,2,'#d1ae63');pixel(120,48,2,35,'#d1ae63');pixel(358,48,2,35,'#d1ae63');ctx.fillStyle='#fff0c7';ctx.textAlign='center';ctx.font='8px monospace';ctx.fillText('BODYGUARD: DROP THE GUN.',W/2,63);ctx.fillText('HANDS BEHIND YOUR BACK!',W/2,76)}
  function updatePrologueHud(label='MARC SPECTOR · CONTRACT MERCENARY'){document.getElementById('levelLabel').textContent=label;document.getElementById('personaHint').textContent=label.includes('INJURED')?'MARC SPECTOR · CRITICALLY WOUNDED':'MARC SPECTOR · CONTRACT MERCENARY';document.getElementById('healthFill').style.width=(missionPlayer.hp/missionPlayer.maxHp*100)+'%';document.getElementById('healthText').textContent=`${missionPlayer.hp} / ${missionPlayer.maxHp}`;document.getElementById('attackButton').textContent=mode==='prologueCrawl'?'CRAWL':'FIRE RIFLE';document.getElementById('throwButton').classList.add('hidden');document.getElementById('rebukeButton').classList.add('hidden');document.getElementById('blessingButton').classList.add('hidden');document.querySelector('[data-action="switch"]').classList.add('hidden');document.getElementById('interactButton').classList.add('hidden');document.querySelector('.help').textContent='W/A/S/D OR ARROWS · MOVE   SPACE · RIFLE FIRE   SHIFT · SPRINT   GAMEPAD · LEFT STICK / D-PAD MOVE · A FIRE · LB RUN';document.querySelector('footer').textContent='Touch controls: use the D-pad, FIRE RIFLE, and RUN buttons. Near the temple, tap ENTER THE GATE.'}
  function resetPrologue(){battleStarted=false;mode='prologueCard';prologueTimer=0;templeNoCount=0;templeChoiceReady=false;templeDialogueIndex=0;templeDialogueQueue=[];templeDialogueStage='';templeAscensionReady=false;keys.clear();touch.clear();document.getElementById('templeDialog').classList.add('hidden');document.getElementById('templeChoices').classList.add('hidden');document.getElementById('templeRefusal').classList.add('hidden');document.querySelector('.touch').classList.remove('temple-locked');document.querySelector('.help').classList.remove('temple-locked');prologueCarX=-110;prologueGateNear=false;prologueCutsceneDone=false;missionPlayer.x=240;missionPlayer.y=274;missionPlayer.face='up';missionPlayer.lastHorizontal='right';missionPlayer.hp=missionPlayer.maxHp;missionPlayer.ammo=30;missionPlayer.anim=0;missionPlayer.invuln=0;missionPlayer.hitFlash=0;missionPlayer.shootCooldown=0;missionPlayer.shootAnim=0;missionPlayer.reloadTimer=0;missionPlayer.moving=false;missionPlayer.down=false;guards=[[96,258],[190,250],[368,258],[135,292],[344,292]].map(([x,y],index)=>({x,y,index,hp:3,maxHp:3,alive:true,down:false,lastStand:false,hitFlash:0,fallTimer:0,fireAnim:0,reloadTimer:0,aimTimer:0,cooldown:1.8+index*.52,fireDelay:0,shotSent:false,anim:index*.7,moving:false}));missionBullets=[];guardBullets=[];missionArchaeologists=[[274,210],[386,218],[106,218]].map(([x,y])=>({x,y,down:false}));prologueImpacts=[];prologueMuzzles=[];document.getElementById('storyCard').classList.remove('hidden');document.getElementById('chapterStop').classList.add('hidden');document.getElementById('missionFail').classList.add('hidden');document.getElementById('gatePrompt').classList.add('hidden');document.getElementById('formPicker').classList.add('hidden');document.getElementById('questText').textContent='Reach the dig site';updatePrologueHud('PROLOGUE · REMOTE DESERT')}
  function beginPrologue(){document.getElementById('storyCard').classList.add('hidden');mode='prologueCar';prologueTimer=0;prologueCarX=-110;missionPlayer.x=65;missionPlayer.y=183;missionPlayer.moving=false;missionPlayer.down=false;document.getElementById('questText').textContent='Approaching the excavation site';updatePrologueHud('PROLOGUE · THE CONTRACT')}
  function prologueAxis(){let x=0,y=0;if(keys.has('arrowleft')||keys.has('a')||touch.has('left'))x--;if(keys.has('arrowright')||keys.has('d')||touch.has('right'))x++;if(keys.has('arrowup')||keys.has('w')||touch.has('up'))y--;if(keys.has('arrowdown')||keys.has('s')||touch.has('down'))y++;x+=gamepadAxis.x;y+=gamepadAxis.y;return{x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y))}}
  function addPrologueImpact(x,y,owner){prologueImpacts.push({x,y,owner,age:0})}
  function prologueShoot(){if(mode!=='prologueTraining'||missionPlayer.reloadTimer>0||missionPlayer.shootCooldown>0)return;if(missionPlayer.ammo<=0){missionPlayer.reloadTimer=1.4;say('RELOADING THE RIFLE',1.4);return}const firstShot=!battleStarted;if(firstShot){battleStarted=true;for(const g of guards)if(g.alive&&!g.down)g.cooldown=.05+g.index*.08}missionPlayer.shootCooldown=.22;missionPlayer.shootAnim=.55;missionPlayer.ammo--;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[missionPlayer.face],x=missionPlayer.x+d[0]*17,y=missionPlayer.y-23+d[1]*17;missionBullets.push({x,y,originX:x,originY:y,vx:d[0]*270,vy:d[1]*270,life:1.1,age:0});prologueMuzzles.push({x,y,angle:Math.atan2(d[1],d[0]),age:0});if(missionPlayer.ammo===0){missionPlayer.reloadTimer=1.4;say('RELOADING THE RIFLE',1.4)}else if(firstShot)say('THE BODYGUARDS OPEN FIRE!',1.8);else say('RIFLE SHOT · '+missionPlayer.ammo+' ROUNDS',.7)}
  function damageGuard(g){if(!g.alive||g.down)return;g.hp--;g.hitFlash=.25;if(g.hp<=0){g.fallTimer=.75;if(g.index===4){g.hp=1;g.down=true;g.lastStand=true;g.alive=true}else{g.hp=0;g.down=true;g.alive=false}}if(guards.every(item=>item.down)){missionArchaeologists.forEach(a=>a.down=true);prologueTimer=0;mode='prologueFallout';missionBullets=[];guardBullets=[]}}
  function aimGuardsAtMercenary(){for(const g of guards){if(!g.alive||g.down)continue;const dx=missionPlayer.x-g.x,dy=missionPlayer.y-g.y;g.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');g.moving=false}}
  function templeLine(speaker,text){document.getElementById('templeSpeaker').textContent=speaker;document.getElementById('templeLine').textContent=text}
  function templeChoices(show){templeChoiceReady=show;document.getElementById('templeChoices').classList.toggle('hidden',!show);document.getElementById('templeAdvance').classList.toggle('hidden',show)}
  function startTempleDialogue(stage,lines,speaker='KHONSHU · A VOICE IN THE DARK'){document.getElementById('templeDialog').classList.toggle('temple-dialog-top',stage==='ascension');templeDialogueStage=stage;templeDialogueQueue=lines;templeDialogueIndex=0;templeChoices(false);templeLine(speaker,lines[0]);document.getElementById('templeAdvance').classList.remove('hidden');document.getElementById('templeAdvance').textContent=stage==='ascension'?'CONTINUE · ENTER':'CONTINUE · ENTER'}
  function advanceTempleDialogue(){if(!['prologueTemple','prologueAscension'].includes(mode)||templeChoiceReady||!templeDialogueQueue.length)return;templeDialogueIndex++;if(templeDialogueIndex<templeDialogueQueue.length){templeLine(templeDialogueStage==='ascension'?'KHONSHU · THE AVATAR':templeNoCount?'KHONSHU · THE FINAL OFFER':'KHONSHU · A VOICE IN THE DARK',templeDialogueQueue[templeDialogueIndex]);return}document.getElementById('templeAdvance').classList.add('hidden');const stage=templeDialogueStage;templeDialogueQueue=[];if(stage==='offer'||stage==='secondOffer'){templeChoices(true)}else if(stage==='warning'){startTempleDialogue('secondOffer',['One final time, Marc: accept my protection and be healed.','Do you accept my offer?'], 'KHONSHU · THE FINAL OFFER')}else if(stage==='ascension'){mode='prologueTransform';prologueTimer=0;missionPlayer.down=true;document.getElementById('templeDialog').classList.remove('temple-dialog-top');document.getElementById('templeDialog').classList.add('hidden')}}
  function prologueEnterGate(){if(mode!=='prologueCrawl'||!prologueGateNear)return;mode='prologueTemple';prologueTimer=0;templeNoCount=0;templeAscensionReady=false;missionPlayer.x=240;missionPlayer.y=277;missionPlayer.down=true;document.getElementById('gatePrompt').classList.add('hidden');document.getElementById('chapterStop').classList.add('hidden');document.getElementById('templeRefusal').classList.add('hidden');document.getElementById('templeDialog').classList.remove('hidden');document.querySelector('.touch').classList.add('temple-locked');document.querySelector('.help').classList.add('temple-locked');document.getElementById('questText').textContent='A VOICE STIRS IN THE INNER SANCTUM';startTempleDialogue('offer',['Look at your wretched, unaccomplished life, Marc Spector. All that potential—and you are about to die in the dirt.','You could have become something greater. Instead, you crawled here to die before my statue.','I can save you. I will heal you, give you my protective armor, and make you my avatar.','Do you want to be healed? Do you accept the bargain?']);updatePrologueHud('PROLOGUE · THE OFFER')}
  function acceptKhonshuDeal(){if(mode!=='prologueTemple'||!templeChoiceReady)return;templeChoices(false);mode='prologueAscension';prologueTimer=0;templeAscensionReady=false;missionPlayer.down=true;missionPlayer.moving=false;missionPlayer.face='up';missionPlayer.lastHorizontal='right';document.getElementById('questText').textContent='THE MOON GOD CLAIMS HIS AVATAR';startTempleDialogue('ascension',['You have chosen life. Now let the moon bind your wounds.','Rise, Marc. Accept my armor and become my Fist of Vengeance.','Protect those who travel by night. Be my avatar. Be my Moon Knight!'],'KHONSHU · THE AVATAR')}
  function refuseKhonshuDeal(){if(mode!=='prologueTemple'||!templeChoiceReady)return;templeChoices(false);templeNoCount++;prologueTimer=0;if(templeNoCount===1){startTempleDialogue('warning',['You refuse the only hand that can save you? Foolish mortal. I will give you one last chance.'],'KHONSHU · A WARNING');return}mode='prologueRefusal';document.getElementById('templeDialog').classList.add('hidden');document.getElementById('templeRefusal').classList.remove('hidden');document.getElementById('questText').textContent='THE OFFER WAS REFUSED · FATE SEALED'}
  function finishKhonshuTransformation(){mode='select';missionPlayer.down=false;keys.clear();touch.clear();gamepadAxis={x:0,y:0};document.getElementById('templeDialog').classList.add('hidden');document.getElementById('templeRefusal').classList.add('hidden');document.querySelector('.touch').classList.remove('temple-locked');document.querySelector('.help').classList.remove('temple-locked');form='moon';player.maxHp=forms.moon.maxHp;player.hp=player.maxHp;player.speed=forms.moon.speed;buildLevel(1);player.x=3*T+8;player.y=10*T+8;player.face='right';document.getElementById('questText').textContent='Khonshu’s avatar · choose a persona';document.getElementById('formPicker').classList.remove('hidden');updateHud()}
  function updatePrologue(dt){if(mode==='prologueCard')return;if(mode==='prologueTemple'){prologueTimer+=dt;return}if(mode==='prologueRefusal')return;if(mode==='prologueAscension'){prologueTimer+=dt;return}if(mode==='prologueTransform'){prologueTimer+=dt;if(prologueTimer>6.3)finishKhonshuTransformation();return}prologueTimer+=dt;missionPlayer.hitFlash=Math.max(0,missionPlayer.hitFlash-dt);if(mode==='prologueCar'){prologueCarX=Math.min(65,prologueCarX+dt*48);aimGuardsAtMercenary();if(prologueTimer>4.1){mode='prologueExit';prologueTimer=0;missionPlayer.x=94;missionPlayer.y=210;missionPlayer.face='right';missionPlayer.lastHorizontal='right';missionPlayer.moving=true;missionPlayer.anim=0;updatePrologueHud('ACT I · LEAVING THE CAR')}return}if(mode==='prologueExit'){missionPlayer.anim+=dt;missionPlayer.x=Math.min(126,missionPlayer.x+34*dt);missionPlayer.y=Math.min(236,missionPlayer.y+29*dt);missionPlayer.face='right';missionPlayer.moving=true;aimGuardsAtMercenary();if(prologueTimer>.95){mode='prologueTraining';prologueTimer=0;missionPlayer.moving=false;document.getElementById('questText').textContent='Walk to the dig site · first shot starts the battle';updatePrologueHud('ACT I · THE MERCENARY');}return}if(mode==='prologueFallout'){for(const g of guards)if(g.fallTimer>0)g.fallTimer=Math.max(0,g.fallTimer-dt);if(prologueTimer>.78){mode='prologueLastStand';prologueTimer=0}return}if(mode==='prologueLastStand'){if(prologueTimer>.74&&missionPlayer.hp!==1){missionPlayer.hp=1;updatePrologueHud('ACT I · WOUNDED')}if(prologueTimer>1.25){mode='prologueShot';prologueTimer=0}return}if(mode==='prologueShot'){if(prologueTimer>1.05){mode='prologueWreck';prologueTimer=0;missionPlayer.x=239;missionPlayer.y=270;missionPlayer.down=true;missionPlayer.hp=1;updatePrologueHud('PROLOGUE · MARC IS INJURED')}return}if(mode==='prologueWreck'){if(prologueTimer>2.6){mode='prologueCrawl';missionPlayer.down=false;missionPlayer.invuln=0;prologueTimer=0;document.getElementById('questText').textContent='Crawl to the temple gate';updatePrologueHud('MARC SPECTOR · INJURED')}return}
    if(mode==='prologueTraining'){
      missionPlayer.invuln=Math.max(0,missionPlayer.invuln-dt);missionPlayer.shootCooldown=Math.max(0,missionPlayer.shootCooldown-dt);missionPlayer.shootAnim=Math.max(0,missionPlayer.shootAnim-dt);if(missionPlayer.reloadTimer>0){missionPlayer.reloadTimer=Math.max(0,missionPlayer.reloadTimer-dt);if(missionPlayer.reloadTimer===0)missionPlayer.ammo=30}const axis=prologueCutsceneDone?{x:0,y:0}:prologueAxis();missionPlayer.anim+=dt;missionPlayer.moving=!!(axis.x||axis.y);if(missionPlayer.moving){if(axis.x){missionPlayer.lastHorizontal=axis.x<0?'left':'right'}if(Math.abs(axis.x)>Math.abs(axis.y))missionPlayer.face=axis.x<0?'left':'right';else missionPlayer.face=axis.y<0?'up':'down';const len=Math.hypot(axis.x,axis.y),speed=keys.has('shift')||touch.has('run')?104:68;missionPlayer.x=Math.max(25,Math.min(W-25,missionPlayer.x+axis.x/len*speed*dt));missionPlayer.y=Math.max(62,Math.min(H-20,missionPlayer.y+axis.y/len*speed*dt))}
      for(const g of guards){if(g.fallTimer>0)g.fallTimer=Math.max(0,g.fallTimer-dt);if(!g.alive||g.down)continue;g.anim+=dt;g.hitFlash=Math.max(0,g.hitFlash-dt);g.fireAnim=Math.max(0,g.fireAnim-dt);g.reloadTimer=Math.max(0,g.reloadTimer-dt);g.aimTimer=Math.max(0,g.aimTimer-dt);let dx=missionPlayer.x-g.x,dy=missionPlayer.y-g.y,d=Math.hypot(dx,dy)||1;g.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');g.moving=d>178&&d<265;if(!battleStarted){g.moving=false;g.cooldown=0;continue}if(g.moving){g.x=Math.max(30,Math.min(W-30,g.x+dx/d*18*dt));g.y=Math.max(68,Math.min(H-18,g.y+dy/d*18*dt));dx=missionPlayer.x-g.x;dy=missionPlayer.y-g.y;d=Math.hypot(dx,dy)||1}g.cooldown-=dt;if(g.fireDelay>0){g.fireDelay-=dt;if(g.fireDelay<=0&&!g.shotSent){const dir=g.face==='left'?-1:1,ox=g.x+dir*20,oy=g.y-26;guardBullets.push({x:ox,y:oy,originX:ox,originY:oy,vx:dx/d*120,vy:dy/d*120,life:2.4,age:0});prologueMuzzles.push({x:ox,y:oy,angle:Math.atan2(dy,dx),age:0});g.fireAnim=.42;g.reloadTimer=.9;g.shotSent=true}}else if(g.cooldown<=0&&d<265){g.aimTimer=.45;g.fireDelay=.55;g.shotSent=false;g.cooldown=3.8+g.index*.24}}
      for(let i=missionBullets.length-1;i>=0;i--){const b=missionBullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;b.life-=dt;const target=b.age>=.08?guards.find(g=>g.alive&&!g.down&&Math.hypot(g.x-b.x,g.y-25-b.y)<20):null;const scholar=b.age>=.08?missionArchaeologists.find(a=>!a.down&&Math.hypot(a.x-b.x,a.y-8-b.y)<17):null;if(target){addPrologueImpact(b.x,b.y,'mercenary');damageGuard(target);missionBullets.splice(i,1);continue}if(scholar){addPrologueImpact(b.x,b.y,'mercenary');scholar.down=true;missionBullets.splice(i,1);say('DIG SITE WORKER DOWN',.8);continue}if(b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)missionBullets.splice(i,1)}
      for(let i=guardBullets.length-1;i>=0;i--){const b=guardBullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;b.life-=dt;const intersectsMercenary=Math.abs(b.x-missionPlayer.x)<16&&Math.abs(b.y-(missionPlayer.y-25))<17;if(b.age>=.08&&missionPlayer.invuln<=0&&intersectsMercenary){addPrologueImpact(b.x,b.y,'soldier');guardBullets.splice(i,1);missionPlayer.hp=Math.max(1,missionPlayer.hp-1);missionPlayer.invuln=.8;missionPlayer.hitFlash=.25;updatePrologueHud('ACT I · UNDER FIRE');continue}if(b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)guardBullets.splice(i,1)}
      for(let i=prologueImpacts.length-1;i>=0;i--){prologueImpacts[i].age+=dt;if(prologueImpacts[i].age>.34)prologueImpacts.splice(i,1)}for(let i=prologueMuzzles.length-1;i>=0;i--){prologueMuzzles[i].age+=dt;if(prologueMuzzles[i].age>.2)prologueMuzzles.splice(i,1)}
      if(prologueCutsceneDone&&prologueTimer>.45){mode='prologueShot';prologueTimer=0;prologueCutsceneDone=false;missionBullets=[];guardBullets=[]}return
    }
    if(mode==='prologueCrawl'){const axis=prologueAxis();if(axis.x||axis.y){if(axis.x)missionPlayer.lastHorizontal=axis.x<0?'left':'right';if(Math.abs(axis.x)>Math.abs(axis.y))missionPlayer.face=axis.x<0?'left':'right';else missionPlayer.face=axis.y<0?'up':'down';const len=Math.hypot(axis.x,axis.y);missionPlayer.x=Math.max(28,Math.min(W-28,missionPlayer.x+axis.x/len*34*dt));missionPlayer.y=Math.max(102,Math.min(H-20,missionPlayer.y+axis.y/len*34*dt));missionPlayer.anim+=dt}prologueGateNear=Math.hypot(missionPlayer.x-155,missionPlayer.y-220)<48;document.getElementById('gatePrompt').classList.toggle('hidden',!prologueGateNear)}
  }
  function drawPlayer(x,y){
    const character=mode==='takeover'?'fist_of_khonshu':form==='mr'?'mr_knight':'moon_knight';
    const sheet=spriteSheets[character],row={down:0,left:1,right:2,up:3}[player.face]||0;
    const moving=(mode==='takeover')||(!blessing&&!!(getAxis().x||getAxis().y)),column=moving?2+(Math.floor(player.anim*8)%4):(Math.floor(day*3)%2);
    if(sheet.complete&&sheet.naturalWidth){ctx.imageSmoothingEnabled=false;if(player.hitFlash>0)drawHitTint(sheet,column*32,row*48,32,48,snap2(x-16),snap2(y-43),32,48);else ctx.drawImage(sheet,column*32,row*48,32,48,snap2(x-16),snap2(y-43),32,48)}
    else{pixel(x-7,y-12,14,20,'#f1f1ed');pixel(x-5,y-19,10,8,'#fff');pixel(x-3,y-12,6,2,'#283144')}
    if((form==='moon'&&mode!=='takeover')||mode==='takeover'){if(player.face==='right'||player.face==='down')drawCrescent(x+12,y+1);else drawCrescent(x-12,y+1)}
    if(form==='mr'&&mode!=='takeover'){pixel(x-11,y-1,2,9,'#dce4ef');pixel(x+9,y-1,2,9,'#dce4ef')}
    if(player.attack>0){const offset={up:[0,-16],down:[0,16],left:[-16,0],right:[16,0]}[player.face];pixel(x+offset[0]-3,y+offset[1]-3,6,6,'#f5d879');pixel(x+offset[0]-1,y+offset[1]-4,3,2,'#fff6bf')}
  }
  function drawPowerEffects(){const x=player.x-camera.x,y=player.y-camera.y;if(rebuke){const elapsed=2.5-rebuke.remaining,phase=(elapsed%0.68)/0.68,r=20+phase*74;const colors=form==='mr'?['#f4e6b4','#e9bd5c']:['#e8edf7','#b4c3df','#e5c45f'];for(let ring=0;ring<2;ring++){const rr=r-ring*22;for(let i=0;i<36;i++){if((i+Math.floor(elapsed*8)+ring*3)%5<2)continue;const a=i*Math.PI*2/36+elapsed*.8;pixel(x+Math.cos(a)*rr-2,y+Math.sin(a)*rr-2,4,4,colors[(i+ring)%colors.length])}}if(form==='mr'){pixel(x-10,y-4,20,3,'#f0d58d');pixel(x-3,y-12,3,24,'#f0d58d')}else{drawCrescent(x-2,y-32);pixel(x-22,y-2,4,10,'#dbe4f5');pixel(x+18,y-2,4,10,'#dbe4f5')}}if(blessing){const elapsed=blessing.elapsed,orbit=14+Math.sin(elapsed*5)*5;for(let i=0;i<8;i++){const a=elapsed*2+i*Math.PI/4,px=x+Math.cos(a)*orbit,py=y-8+Math.sin(a)*orbit;pixel(px-2,py-2,4,4,(i%2)?'#f2cf72':'#edf1ff')}if(form==='mr'){pixel(x-8,y-38,16,3,'#e5c568');pixel(x-3,y-40,6,7,'#f4dc88');pixel(x-2,y-28,4,18,'#f4dc88');pixel(x-8,y-23,16,3,'#e5c568');pixel(x-9,y-4,7,2,'#bfc8d8');pixel(x+2,y-4,7,2,'#bfc8d8')}else{drawCrescent(x-2,y-37);pixel(x-22,y-15,4,19,'#d7e2f4');pixel(x+18,y-15,4,19,'#d7e2f4');pixel(x-18,y-22,4,16,'#b8c8e2');pixel(x+14,y-22,4,16,'#b8c8e2')}}}
  function drawCrescent(x,y){pixel(x-2,y-4,5,2,'#eec832');pixel(x-4,y-2,4,5,'#ffe35c');pixel(x-2,y+3,5,2,'#eec832');pixel(x+1,y-2,2,2,'#25324b');pixel(x+1,y,3,2,'#25324b');pixel(x+1,y+2,2,2,'#25324b');pixel(x-1,y-2,2,4,'#fff1a0')}
  function drawDisc(x,y,spin){ctx.save();ctx.translate(snap2(x),snap2(y));ctx.rotate(spin);ctx.fillStyle='#f4cf32';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#26334b';ctx.beginPath();ctx.arc(0,0,2,0,Math.PI*2);ctx.fill();pixel(-1,-5,2,2,'#fff1a0');pixel(-1,3,2,2,'#e7ab1d');ctx.restore()}
  function drawEnemy(e){
    const x=e.x-camera.x+(e.moving?Math.cos(day*11+(e.phase||0))*1.5:0),y=e.y-camera.y;
    const baseSize=e.type==='jackal_guardian'?[44,58]:e.type==='shadow_stalker'?[36,54]:e.type==='mummy_archer'?[58,58]:[40,58],scale=e.boss?1.35:1,dw=Math.round(baseSize[0]*scale),dh=Math.round(baseSize[1]*scale),baseY=y+5;
    const bob=e.attackAnim>0?0:Math.sin(day*(e.moving?11:4)+(e.phase||0))*(e.moving?2.2:1.1),top=baseY-dh+bob;
    const side=e.face==='left'||e.face==='right';let frame=side?(e.face==='left'?2:5):0;
    if(e.attackAnim>0){const windup=e.attackKind==='ranged'&&e.attackElapsed<.38;frame=windup?(side?(e.face==='left'?2:5):0):(e.face==='left'?4:1)}
    pixel(x-(e.boss?34:12),y+6,e.boss?68:24,5,'#0b1020');
    if(e.boss){ctx.globalAlpha=.22+Math.sin(day*5)*.08;pixel(x-dw/2-8,top+dh*.45,dw+16,5,e.bossPattern==='eclipseBurst'?'#eac66d':'#b9c4dd');ctx.globalAlpha=1}
    if(e.type==='shadow_stalker'){ctx.globalAlpha=e.boss?.46:.32;pixel(x-dw/2-3,y+3,dw+6,5,'#555c99');ctx.globalAlpha=1}
    const sheet=demonSheets[e.type];
    if(e.type==='mummy_archer')drawMummyArcher(e,x,y,top,dw,dh);
    else if(sheet?.complete&&sheet.naturalWidth){if(e.hit>0)drawHitTint(sheet,frame*48,0,48,64,snap2(x-dw/2),snap2(top),dw,dh);else ctx.drawImage(sheet,frame*48,0,48,64,snap2(x-dw/2),snap2(top),dw,dh)}
    else{pixel(x-10,y-10,20,18,'#292c3e');pixel(x-7,y-25,14,15,'#c19a5d')}
    if(e.boss){pixel(x-10,top-8,20,4,'#a57934');pixel(x-8,top-12,4,5,'#eac66d');pixel(x-2,top-15,4,8,'#fff0a5');pixel(x+5,top-12,4,5,'#eac66d');if(e.type!=='mummy_archer')drawBossWeapon(e,x,y)}
    if(e.attackAnim>0&&e.attackKind==='melee'&&e.attackElapsed>.08){const dir={left:-1,right:1,up:0,down:0}[e.face]||0,vert={up:-1,down:1,left:0,right:0}[e.face]||0,sx=x+dir*(e.boss?28:22),sy=y-12+vert*18;pixel(sx-4,sy-2,9,3,'#e8c96e');pixel(sx+dir*3-2,sy-6,5,3,'#f6edc8')}
    const barW=e.boss?78:dw-6,barY=top-(e.boss?20:7);if(e.boss){ctx.fillStyle='#fff0c7';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('BOSS',x,barY-2)}
    pixel(x-barW/2-2,barY-2,barW+4,6,'#101827');pixel(x-barW/2,barY,barW,2,'#263044');pixel(x-barW/2,barY,Math.max(2,barW*e.hp/e.maxHp),2,e.type==='jackal_guardian'?'#e5bd57':e.type==='shadow_stalker'?'#8791d2':'#d8a452')
  }
  function drawBossWeapon(e,x,y){
    const dir=e.face==='left'?-1:1,side=e.face==='left'||e.face==='right',wind=e.attackAnim>0,raise=wind?Math.sin(Math.min(1,e.attackElapsed/.38)*Math.PI)*7:0,weapon=e.bossWeapon;
    if(weapon==='crescent claws'){for(const s of [-1,1]){pixel(x+dir*13+s*5,y-10-raise,3,11,'#d9e2ed');pixel(x+dir*15+s*5,y-14-raise,3,5,'#f0cd57');pixel(x+dir*14+s*5,y-16-raise,2,3,'#fff0a5')}}
    else if(weapon==='spirit-bound scroll'){pixel(x+dir*18,y-20-raise,8,14,'#b99b5e');pixel(x+dir*17,y-21-raise,10,3,'#f1dc9a');pixel(x+dir*20,y-17-raise,4,7,'#e8d8b0');for(let i=0;i<3;i++)pixel(x+dir*(18+i*3),y-13+i*3-raise,2,2,'#7082c3')}
    else if(weapon==='long bronze spear'){const sx=x+(side?dir*26:7),sy=y-10-raise;if(side){pixel(Math.min(x,sx),sy-2,Math.abs(sx-x),4,'#986e3b');pixel(sx-2,sy-4,7,8,'#f1d392')}else{pixel(sx-2,y-34-raise,4,29,'#986e3b');pixel(sx-4,y-39-raise,8,8,'#f1d392')}pixel(sx-1,sy-1,3,2,'#fff0aa')}
    else if(weapon==='haunted khopesh'){pixel(x+dir*16,y-13-raise,4,16,'#555b81');pixel(x+dir*18,y-19-raise,4,9,'#c6d0ef');pixel(x+dir*20,y-21-raise,5,4,'#e3e8fa');pixel(x+dir*13,y-4-raise,9,3,'#d5af5c')}
    else if(weapon==='eclipse glaive'){pixel(x+dir*19,y-27-raise,4,31,'#403652');pixel(x+dir*20,y-32-raise,3,10,'#e9c552');pixel(x+dir*23,y-34-raise,6,5,'#fff0a1');pixel(x+dir*15,y-25-raise,7,5,'#b69b63');pixel(x+dir*18,y-4-raise,9,3,'#d9bd74')}
  }
  function drawMummyArcher(e,x,y,top,w,h){
    if(!mummySheet.complete||!mummySheet.naturalWidth){pixel(x-w/3,top,w*2/3,h,'#b99a62');return}
    const directionRow={down:0,left:1,right:2,up:3}[e.face]||0,attacking=e.attackKind==='ranged'&&e.attackAnim>0;
    const sourceRow=attacking?4+directionRow:directionRow;
    const sourceFrame=e.hit>0?8:attacking?Math.min(11,Math.floor(e.attackElapsed/.95*12)):Math.floor(day*(e.moving?8:2)+(e.phase||0))%8;
    ctx.imageSmoothingEnabled=false;
    if(e.hit>0)drawHitTint(mummySheet,sourceFrame*64,sourceRow*64,64,64,snap2(x-w/2),snap2(top),w,h);else ctx.drawImage(mummySheet,sourceFrame*64,sourceRow*64,64,64,snap2(x-w/2),snap2(top),w,h);
  }
  function drawEnemyShot(x,y,kind,angle=0){if(kind==='arrow'&&arrowSheet.complete&&arrowSheet.naturalWidth){const frame=((Math.round(((angle%(Math.PI*2))+Math.PI*2)%(Math.PI*2)/(Math.PI/8))%16)+16)%16;ctx.drawImage(arrowSheet,frame*24,0,24,24,snap2(x-16),snap2(y-16),32,32)}else if(kind==='spear'){ctx.save();ctx.translate(snap2(x),snap2(y));ctx.rotate(angle);pixel(-11,-2,18,4,'#a77c43');pixel(6,-4,7,8,'#e1c17d');pixel(-12,-3,3,6,'#4e382c');ctx.restore()}else if(kind==='eclipse'){drawCrescent(x,y);pixel(x-4,y-1,8,2,'#fff1a0')}else{pixel(x-5,y-5,10,10,'#131528');pixel(x-3,y-3,6,6,'#6672b4');pixel(x-1,y-1,2,2,'#d5c5ff')}}
  function spawnImpact(x,y){if(impactSheet.complete&&impactSheet.naturalWidth)impacts.push({x,y,elapsed:0,duration:.42})}
  function drawImpact(effect){const frame=Math.min(5,Math.floor(effect.elapsed/.07));ctx.drawImage(impactSheet,frame*24,0,24,24,snap2(effect.x-camera.x-16),snap2(effect.y-camera.y-16),32,32)}
  function drawLevelKey(x,y){pixel(x-2,y-7,4,10,'#f2cf57');pixel(x-7,y-8,8,4,'#ffe88a');pixel(x-7,y-2,4,5,'#d6a83b');pixel(x-2,y+1,12,3,'#e0b84b');pixel(x+6,y+4,3,4,'#e0b84b')}
  function getAxis(){let x=0,y=0;if(keys.has('arrowleft')||keys.has('a')||touch.has('left'))x--;if(keys.has('arrowright')||keys.has('d')||touch.has('right'))x++;if(keys.has('arrowup')||keys.has('w')||touch.has('up'))y--;if(keys.has('arrowdown')||keys.has('s')||touch.has('down'))y++;x+=gamepadAxis.x;y+=gamepadAxis.y;return{x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y))}}
  function pollGamepad(){const pads=navigator.getGamepads?.()||[];const pad=Array.from(pads).find(p=>p?.connected);if(!pad){gamepadAxis={x:0,y:0};gamepadConnected=false;attackLock=false;throwLock=false;interactLock=false;rebukeLock=false;blessingLock=false;for(const k of Object.keys(padPrev))padPrev[k]=false;const badge=document.getElementById('gamepadStatus');if(badge)badge.textContent='GAMEPAD · CONNECT TO ENABLE';return}gamepadConnected=true;const badge=document.getElementById('gamepadStatus');if(badge)badge.textContent=pad.mapping==='standard'?'GAMEPAD · READY':'GAMEPAD · CONNECTED';const dead=.24;let x=pad.axes?.[0]||0,y=pad.axes?.[1]||0;if(Math.abs(x)<dead)x=0;if(Math.abs(y)<dead)y=0;const down=i=>!!pad.buttons?.[i]?.pressed;const dx=(down(15)?1:0)-(down(14)?1:0),dy=(down(13)?1:0)-(down(12)?1:0);if(dx)x=dx;if(dy)y=dy;gamepadAxis={x,y};const state={attack:down(0),throw:down(1),interact:down(2),switch:down(3),rebuke:down(5),blessing:down(6)};if(mode==='prologueCard'&&state.attack&&!padPrev.attack)beginPrologue();else if(mode==='prologueTraining'&&state.attack&&!padPrev.attack)prologueShoot();else if(mode==='prologueCrawl'&&state.interact&&!padPrev.interact)prologueEnterGate();else if(mode==='select'){if(state.attack&&!padPrev.attack)chooseForm('moon');else if(state.throw&&!padPrev.throw)chooseForm('mr')}else if(mode==='play'){if(state.attack&&!padPrev.attack)attack();if(state.throw&&!padPrev.throw)throwDisc();if(state.interact&&!padPrev.interact)interact();if(state.switch&&!padPrev.switch)chooseForm(form==='mr'?'moon':'mr');if(state.rebuke&&!padPrev.rebuke)useRebuke();if(state.blessing&&!padPrev.blessing)useBlessing();if(down(4))touch.add('run');else touch.delete('run')}if(mode==='prologueTraining'&&down(4))touch.add('run');else if(mode!=='play')touch.delete('run');if(!state.attack)attackLock=false;if(!state.throw)throwLock=false;if(!state.interact)interactLock=false;if(!state.rebuke)rebukeLock=false;if(!state.blessing)blessingLock=false;Object.assign(padPrev,state)}
  function clampArena(value,axis,pad=10){const min=T+pad,max=(axis==='x'?worldW:worldH)-T-pad;return Math.max(min,Math.min(max,value))}
  function near(a,b,d=24){return Math.hypot(a.x-b.x,a.y-b.y)<d}
  function createEnemy(type,tx,ty,index){
    const baseHp=type==='jackal_guardian'?6:type==='shadow_stalker'?3:5,scale=Math.floor((levelNumber-1)/2);
    return{type,name:type==='jackal_guardian'?'JACKAL GUARDIAN':type==='shadow_stalker'?'SHADOW STALKER':type==='mummy_archer'?'CURSED MUMMY ARCHER':'ANCIENT HUNTER',x:tx*T+8,y:ty*T+8,hp:(type==='mummy_archer'?4:baseHp)+scale,maxHp:(type==='mummy_archer'?4:baseHp)+scale,alive:true,hit:0,phase:index*1.73,speed:type==='jackal_guardian'?16:type==='shadow_stalker'?34:type==='mummy_archer'?15:20,cooldown:.6+index*.27,attackAnim:0,attackKind:'',attackElapsed:0,shotFired:false,face:'down',rangedRange:type==='jackal_guardian'?0:type==='shadow_stalker'?230:290,meleeRange:type==='jackal_guardian'?30:22,boss:false}
  }
  function spawnBoss(){
    const stage=campaignLevels[levelNumber-1],boss=createEnemy(stage.bossType,cols-9,12,enemies.length);
    boss.name=stage.bossName;boss.boss=true;boss.bossPattern=stage.bossPattern;boss.bossWeapon=stage.bossWeapon;boss.hp=12+(levelNumber-1)*2;boss.maxHp=boss.hp;boss.speed=stage.bossPattern==='leap'?24:18;boss.meleeRange=stage.bossPattern==='leap'?48:30;boss.rangedRange=stage.bossPattern==='leap'?0:270;boss.cooldown=1.8;enemies.push(boss);bossSpawned=true;
    document.getElementById('questText').textContent='BOSS · '+boss.name;say(boss.name+' · '+boss.bossWeapon.toUpperCase(),3.2)
  }
  function damageEnemy(enemy,amount){
    if(!enemy.alive)return;enemy.hp-=amount;enemy.hit=.25;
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
  function damagePlayer(message){if(player.invuln>0)return;const interrupted=!!blessing;if(interrupted)blessing=null;player.hp=Math.max(0,player.hp-1);player.invuln=.9;player.hitFlash=.25;updateHud();say(interrupted?`BLESSING INTERRUPTED · ${player.hp}/${player.maxHp} VITALITY`:player.hp?message:'You have fallen.');if(player.hp===0)startTakeover()}
  function interact(){if(mode==='prologueCrawl'){prologueEnterGate();return}if(blessing)return;if(mode!=='play'||interactLock)return;interactLock=true;if(near(player,exitGate,42)){if(enemies.some(e=>e.alive)){say('THE TUNNEL IS SEALED · DEFEAT EVERY DEMON');return}if(!keyDrop?.collected){say('THE LAST DEMON DROPPED THE LEVEL KEY · PICK IT UP');return}if(form!=='mr'){say('MR. KNIGHT MUST USE THE KEY · SWITCH HERO');return}if(levelNumber===campaignLevels.length){mode='victory';document.getElementById('campaignComplete').classList.remove('hidden');return}advanceLevel();return}if(form!=='mr'){say('ONLY MR. KNIGHT CAN INVESTIGATE OR USE THE LEVEL KEY');return}say('MR. KNIGHT: Clear the route, then use the key at the tunnel.');}
  function updateHud(){document.getElementById('healthFill').style.width=(player.hp/player.maxHp*100)+'%';document.getElementById('healthText').textContent=`${player.hp} / ${player.maxHp}`}
  function updateFormControls(){const mr=form==='mr';const throwButton=document.getElementById('throwButton'),interactButton=document.getElementById('interactButton');throwButton.classList.toggle('hidden',mr);document.querySelector('[data-action="switch"]').classList.toggle('hidden',mode!=='play');interactButton.disabled=false;interactButton.textContent=mr?'INVESTIGATE / KEY':'KEY GATE';interactButton.title=mr?'Investigate and use the level key':'Moon Knight can collect a key; Mr. Knight must use it';document.getElementById('attackButton').textContent=mr?'BATON ATTACK':'MOON ATTACK';document.getElementById('personaHint').textContent=mr?'MR. KNIGHT · 3 VITALITY · BATONS + KEY':'MOON KNIGHT · 9 VITALITY · STRONGER + CRESCENTS';document.getElementById('helpThrow').classList.toggle('hidden',mr)}
  function chooseForm(which){if(!forms[which]||blessing)return;const wasPlaying=mode==='play',healthRatio=player.hp/player.maxHp;form=which;const f=forms[form];player.maxHp=f.maxHp;player.hp=wasPlaying?Math.max(1,Math.ceil(f.maxHp*healthRatio)):f.maxHp;player.speed=f.speed;document.getElementById('formPicker').classList.add('hidden');document.getElementById('gameOver').classList.add('hidden');mode='play';updateHud();updateFormControls();say(`${f.name} · ${form==='mr'?'BATONS · 3 VITALITY · KEY USER':'STRONGER · 9 VITALITY · RANGED CRESCENTS'}`)}
  function buildLevel(n){
    levelNumber=Math.max(1,Math.min(campaignLevels.length,n));const stage=campaignLevels[levelNumber-1];
    map=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>x===0||y===0||x===cols-1||y===rows-1?2:0));
    for(const [cx,cy,rx,ry] of stage.sand)for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1)map[y][x]=4;
    const edge=[];for(let y=2;y<rows-2;y++)for(let x=2;x<cols-2;x++)if(map[y][x]===0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>map[y+dy][x+dx]===4))edge.push([x,y]);for(const [x,y] of edge)map[y][x]=5;
    for(const [x,y] of stage.rocks)map[y][x]=3;
    // A broad, direct route leads through the arena to the level tunnel.
    for(let x=2;x<cols-1;x++)for(let y=9;y<=11;y++)map[y][x]=1;
    for(let x=cols-7;x<cols-1;x++)for(let y=8;y<=12;y++)map[y][x]=1;
    levelDecor=stage.decor.map(([x,y,kind])=>({x,y,kind}));
    exitGate.x=(cols-4)*T+8;exitGate.y=10*T+8;
    enemies=stage.mobs.map((m,i)=>createEnemy(m[0],m[1],m[2],i));shots.length=0;impacts.length=0;bossSpawned=false;keyDrop=null;
    blessingUsed=false;blessing=null;rebuke=null;rebukeCooldown=0;blessingCooldown=0;updatePowerButtons();
    document.getElementById('levelLabel').textContent='LEVEL '+levelNumber+' / '+campaignLevels.length+' · '+stage.title;
    document.getElementById('questText').textContent='Clear the route · defeat '+enemies.length+' demons'
  }
  function advanceLevel(){
    levelNumber++;buildLevel(levelNumber);player.x=3*T+8;player.y=10*T+8;player.face='right';player.attack=0;player.invuln=.6;mode='play';camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));say(campaignLevels[levelNumber-1].intro,4)
  }
  function startTakeover(){mode='takeover';takeoverTime=0;blessing=null;rebuke=null;keys.clear();touch.clear();darts.length=0;shots.length=0;document.getElementById('toast').classList.remove('show');say('KHONSHU: You have served enough.',1.4);for(const e of enemies)if(e.alive)e.flee=true}
  function restartLevel(){buildLevel(levelNumber);player.x=3*T+8;player.y=10*T+8;player.face='right';player.hp=player.maxHp;darts.length=0;shots.length=0;document.getElementById('questText').textContent='Clear the route · defeat '+enemies.length+' demons';document.getElementById('gameOver').classList.add('hidden');document.getElementById('campaignComplete').classList.add('hidden');document.getElementById('formPicker').classList.remove('hidden');mode='select';updateHud()}
  function restartCampaign(){levelNumber=1;form='moon';player.maxHp=forms.moon.maxHp;player.hp=player.maxHp;player.speed=forms.moon.speed;restartLevel()}
  document.querySelectorAll('[data-form]').forEach(b=>b.addEventListener('click',()=>chooseForm(b.dataset.form)));
  document.getElementById('restart').addEventListener('click',restartLevel);document.getElementById('restartCampaign').addEventListener('click',restartCampaign);
  document.getElementById('storyStart').addEventListener('click',beginPrologue);document.getElementById('enterGate').addEventListener('click',prologueEnterGate);document.getElementById('retryMission').addEventListener('click',resetPrologue);document.getElementById('templeAdvance').addEventListener('click',advanceTempleDialogue);document.getElementById('templeYes').addEventListener('click',acceptKhonshuDeal);document.getElementById('templeNo').addEventListener('click',refuseKhonshuDeal);document.getElementById('restartPrologueFull').addEventListener('click',resetPrologue);
  function update(dt){pollGamepad();if(mode.startsWith('prologue')){updatePrologue(dt);return}day+=dt;for(const effect of impacts)effect.elapsed+=dt;for(let i=impacts.length-1;i>=0;i--)if(impacts[i].elapsed>=impacts[i].duration)impacts.splice(i,1);if(player.attack>0)player.attack=Math.max(0,player.attack-dt);if(player.invuln>0)player.invuln-=dt;if(player.hitFlash>0)player.hitFlash=Math.max(0,player.hitFlash-dt);if(dartCooldown>0)dartCooldown-=dt;if(rebukeCooldown>0)rebukeCooldown=Math.max(0,rebukeCooldown-dt);if(blessingCooldown>0)blessingCooldown=Math.max(0,blessingCooldown-dt);if(blessing){blessing.elapsed+=dt;if(blessing.elapsed>=blessing.duration){blessing=null;blessingUsed=true;player.hp=player.maxHp;updateHud();say(`KHONSHU'S BLESSING RESTORES ALL VITALITY`);}}if(rebuke){rebuke.remaining-=dt;rebuke.elapsed+=dt;rebuke.pulseTimer-=dt;if(rebuke.pulseTimer<=0){rebuke.pulseTimer=.65;for(const e of enemies){if(!e.alive||rebuke.hit.has(e))continue;const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;if(d>88)continue;rebuke.hit.add(e);damageEnemy(e,2);e.hit=.32;const nx=clampArena(e.x+dx/d*30,'x',12),ny=clampArena(e.y+dy/d*30,'y',12);if(!blocked(nx,e.y))e.x=nx;if(!blocked(e.x,ny))e.y=ny;}}if(rebuke.remaining<=0)rebuke=null}updatePowerButtons();if(toastTime>0){toastTime-=dt;if(toastTime<=0)document.getElementById('toast').classList.remove('show')}
    if(mode==='takeover'){takeoverTime+=dt;player.attack=.18;const active=enemies.filter(e=>e.alive);if(active.length){const target=active.reduce((best,e)=>Math.hypot(e.x-player.x,e.y-player.y)<Math.hypot(best.x-player.x,best.y-player.y)?e:best);const dx=target.x-player.x,dy=target.y-player.y,len=Math.hypot(dx,dy)||1;player.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');player.x=clampArena(player.x+dx/len*156*dt,'x',13);player.y=clampArena(player.y+dy/len*156*dt,'y',13);player.anim+=dt*9;for(const e of active){const ex=e.x-player.x,ey=e.y-player.y,el=Math.hypot(ex,ey)||1;e.x=clampArena(e.x+ex/el*42*dt,'x',12);e.y=clampArena(e.y+ey/el*42*dt,'y',12)}if(takeoverTime>.45&&Math.hypot(player.x-target.x,player.y-target.y)<23){target.alive=false;target.hp=0;takeoverTime+=.22}}else if(takeoverTime>1.2){mode='over';document.getElementById('gameOver').classList.remove('hidden')}}
    if(mode!=='play'&&mode!=='takeover'){camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));return}
    const axis=mode==='play'&&!blessing?getAxis():{x:0,y:0};if(axis.x||axis.y){if(Math.abs(axis.x)>Math.abs(axis.y))player.face=axis.x<0?'left':'right';else player.face=axis.y<0?'up':'down';let len=Math.hypot(axis.x,axis.y),speed=player.speed*((keys.has('shift')||touch.has('run'))?1.55:1),dx=axis.x/len*speed*dt,dy=axis.y/len*speed*dt;const nx=player.x+dx,ny=player.y+dy;if(!blocked(nx,player.y)&&!blocked(nx,player.y+5)&&!blocked(nx,player.y-5))player.x=nx;if(!blocked(player.x,ny)&&!blocked(player.x-4,ny)&&!blocked(player.x+4,ny))player.y=ny;player.anim+=dt*9}
    for(let i=darts.length-1;i>=0;i--){const d=darts[i];d.x+=d.vx*dt;d.y+=d.vy*dt;d.spin+=dt*24;d.life-=dt;const hit=enemies.find(e=>e.alive&&Math.hypot(d.x-e.x,d.y-e.y)<25);if(hit){damageEnemy(hit,d.damage);d.life=0}if(blocked(d.x,d.y)||d.life<=0)darts.splice(i,1)}
    if(mode==='play'&&keyDrop&&!keyDrop.collected&&near(player,keyDrop,18)){keyDrop.collected=true;document.getElementById('questText').textContent='Key acquired · reach the tunnel';say('LEVEL KEY COLLECTED · TAKE IT TO THE TUNNEL')}
    if(mode==='play')for(const e of enemies){if(!e.alive)continue;e.moving=false;e.hit=Math.max(0,e.hit-dt);e.cooldown-=dt;const dx=player.x-e.x,dy=player.y-e.y,distance=Math.hypot(dx,dy)||1;e.face=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');if(e.attackAnim>0){e.attackElapsed+=dt;if(e.boss&&e.bossPattern==='leap'&&e.attackKind==='melee'&&!e.shotFired&&e.attackElapsed>=.28){e.shotFired=true;if(distance<78&&player.invuln<=0){damagePlayer(e.name+' LEAPS AT YOU');if(player.hp===0)break}}if(e.attackKind==='ranged'&&!e.shotFired&&e.attackElapsed>=.52){const speed=e.type==='ancient_hunter'?142:e.type==='mummy_archer'?122:105,base=Math.atan2(dy,dx),count=!e.boss?1:e.bossPattern==='eclipseBurst'?5:e.bossPattern==='shadowBurst'?4:3,spread=e.bossPattern==='eclipseBurst'?.58:.34;for(let shot=0;shot<count;shot++){const angle=base+(count===1?0:(shot-(count-1)/2)*spread),kind=e.boss&&e.bossPattern==='eclipseBurst'?'eclipse':e.type==='ancient_hunter'?'spear':e.type==='mummy_archer'?'arrow':'shadow';shots.push({x:e.x+Math.cos(base)*12,y:e.y-8+Math.sin(base)*12,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:2.7,kind,angle})}e.shotFired=true}if(e.attackElapsed>=.95)e.attackAnim=0;continue}const ranged=e.rangedRange>0&&distance>e.meleeRange+18&&distance<e.rangedRange;if(ranged&&e.cooldown<=0){e.attackKind='ranged';e.attackAnim=.95;e.attackElapsed=0;e.shotFired=false;e.cooldown=e.boss?2.45:e.type==='ancient_hunter'?2.25:1.85;continue}if(distance<e.meleeRange+9&&e.cooldown<=0){e.attackKind='melee';e.attackAnim=e.boss?.62:.38;e.attackElapsed=0;e.shotFired=false;e.cooldown=e.boss?1.8:e.type==='jackal_guardian'?1.25:1.55;if(player.invuln<=0&&(!e.boss||e.bossPattern!=='leap')){damagePlayer(e.name+' STRIKES YOU');if(player.hp===0)break}continue}if(distance<300){const speed=e.speed*(distance<54?.45:1),nx=e.x+dx/distance*speed*dt,ny=e.y+dy/distance*speed*dt;if(!blocked(nx,e.y)){e.x=nx;e.moving=true}if(!blocked(e.x,ny)){e.y=ny;e.moving=true}}}
    for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(mode==='play'&&player.invuln<=0&&Math.hypot(player.x-s.x,player.y-s.y)<15){if(s.kind==='arrow')spawnImpact(s.x,s.y);shots.splice(i,1);damagePlayer(s.kind==='arrow'?'CURSED MUMMY · ARROW HIT!':s.kind==='spear'?'ANCIENT HUNTER · SPEAR HIT!':'SHADOW STALKER · SHADOW BOLT!');continue}if(blocked(s.x,s.y)||s.life<=0){if(s.kind==='arrow'&&blocked(s.x,s.y))spawnImpact(s.x,s.y);shots.splice(i,1)}}
    camera.x=Math.max(0,Math.min(worldW-W,player.x-W/2));camera.y=Math.max(0,Math.min(worldH-H,player.y-H/2));
  }
  function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;try{update(dt);ctx.clearRect(0,0,W,H);if(mode.startsWith('prologue'))drawPrologue();else drawWorld()}catch(error){console.error('Moon Knight game frame failed:',error);ctx.fillStyle='#101a31';ctx.fillRect(0,0,W,H);ctx.fillStyle='#f1ead5';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText('GAME ERROR · REFRESH THE PAGE',W/2,H/2)}finally{requestAnimationFrame(frame)}}let last=performance.now();
  addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(mode==='takeover'||mode==='over'||mode==='victory')return;if(mode==='prologueCard'&&(k===' '||k==='enter')){beginPrologue();return}if(mode==='prologueTraining'&&k===' '){prologueShoot();return}if(mode==='prologueCrawl'&&(k==='e'||k==='enter')){prologueEnterGate();return}if((mode==='prologueTemple'||mode==='prologueAscension')&&k==='enter'){advanceTempleDialogue();return}if(mode==='prologueTemple'||mode==='prologueAscension'||mode==='prologueRefusal')return;if(mode.startsWith('prologue')){keys.add(k);return}keys.add(k);if(k==='1')chooseForm('mr');if(k==='2')chooseForm('moon');if(k===' '||k==='j')attack();if(k==='f'||k==='k')throwDisc();if(k==='r')useRebuke();if(k==='h')useBlessing();if(k==='e'||k==='enter')interact()});addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k===' ')attackLock=false;if(k==='f'||k==='k')throwLock=false;if(k==='r')rebukeLock=false;if(k==='h')blessingLock=false;if(k==='e'||k==='enter')interactLock=false});
  document.querySelector('.touch').addEventListener('contextmenu',e=>e.preventDefault());document.querySelector('.touch').addEventListener('selectstart',e=>e.preventDefault());document.querySelector('.touch').addEventListener('dragstart',e=>e.preventDefault());
  document.querySelectorAll('[data-dir]').forEach(b=>{const d=b.dataset.dir;const on=e=>{e.preventDefault();if(mode==='play'||mode==='prologueTraining'||mode==='prologueCrawl')touch.add(d);b.classList.add('pressed')},off=e=>{e.preventDefault();touch.delete(d);b.classList.remove('pressed')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  document.querySelectorAll('[data-action]').forEach(b=>{const a=b.dataset.action;const on=e=>{e.preventDefault();if(a==='attack'){if(mode==='prologueTraining')prologueShoot();else if(mode==='prologueCrawl')touch.add('up');else attack()}if(a==='throw')throwDisc();if(a==='rebuke')useRebuke();if(a==='blessing')useBlessing();if(a==='interact')interact();if(a==='switch'&&mode==='play')chooseForm(form==='mr'?'moon':'mr');if(a==='run'&&(mode==='play'||mode==='prologueTraining'))touch.add('run');b.classList.add('pressed')},off=e=>{e.preventDefault();if(a==='attack'){attackLock=false;touch.delete('up')}if(a==='throw')throwLock=false;if(a==='rebuke')rebukeLock=false;if(a==='blessing')blessingLock=false;if(a==='interact')interactLock=false;if(a==='run')touch.delete('run');b.classList.remove('pressed')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  buildLevel(levelNumber);updateFormControls();resetPrologue();updatePowerButtons();requestAnimationFrame(frame);
})();
