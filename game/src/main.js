import {Renderer,clamp,mix,normalize,random,TAU} from './engine.js';
import {makeTextures} from './textures.js';
import {World,height,pond} from './world.js';
import {survivor,axeView,drawWolf} from './actors.js';

const $=id=>document.getElementById(id);
const canvas=$('world');
const params=new URLSearchParams(location.search);
const shot=['fps','tps','build','night'].includes(params.get('shot'))?params.get('shot'):null;
let renderer,world;
try {renderer=new Renderer(canvas);makeTextures(renderer);world=new World(renderer);}catch(error){$('fatal').classList.remove('hidden');$('fatal').textContent=error.message;throw error;}
const rng=random(51247);
const keys=new Set();
const state={
  started:false,dead:false,craft:false,health:100,hunger:100,
  inventory:{wood:0,stone:0,berry:0,meat:0},
  x:0,z:5,y:height(0,5),vy:0,yaw:0,pitch:-.08,
  mode:'tps',blend:1,clock:9.5,days:1,elapsed:0,
  wolves:[],spawn:18,attack:0,swing:0,hurt:0,move:0,
  noticeTime:0,foodTimer:0,kills:0,gathered:0,frame:0,
};
let audio=null;
function sound(kind){
  try{
    audio ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume();
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    const freq={gather:135,hit:80,eat:440,build:220,hurt:65,switch:600}[kind]||220;
    osc.type=kind==='hurt'?'sawtooth':'triangle';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(30,freq*.35),t+.14);gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.19);
  }catch{}
}
function notify(text){$('notice').textContent=text;state.noticeTime=3.2;}
function begin(){state.started=true;$('start').classList.add('hidden');canvas.requestPointerLock?.();sound('switch');}
$('play').onclick=begin;
$('restart').onclick=()=>{location.href=location.pathname;};
function setCraft(open){state.craft=open;$('craft').classList.toggle('hidden',!open);if(open&&document.pointerLockElement)document.exitPointerLock();}
function toggleCamera(){state.mode=state.mode==='tps'?'fps':'tps';sound('switch');}
function eat(){
  if(!state.started||state.dead)return;
  const inv=state.inventory;
  if(inv.meat>0){const fire=nearestFire();inv.meat--;state.hunger=clamp(state.hunger+(fire?48:28),0,100);state.health=clamp(state.health+(fire?12:3),0,100);notify(fire?'Fire-roasted meat · +48 nourishment':'Meat eaten · +28 nourishment');}
  else if(inv.berry>0){inv.berry--;state.hunger=clamp(state.hunger+18,0,100);state.health=clamp(state.health+2,0,100);notify('Wild blueberries · +18 nourishment');}
  else {notify('Gather berries from the low bushes first.');return;}
  sound('eat');
}
function nearestFire(){return world.structures.find(o=>o.type==='fire'&&Math.hypot(o.x-state.x,o.z-state.z)<5);}
function craft(type){
  if(!state.started||state.dead)return;
  const inv=state.inventory,cost=type==='fire'?{wood:6,stone:4}:{wood:8};
  if(Object.entries(cost).some(([k,v])=>inv[k]<v)){notify(type==='fire'?'Campfire needs 6 wood and 4 stone.':'Shelter needs 8 wood.');return;}
  const x=state.x-Math.sin(state.yaw)*3.1,z=state.z-Math.cos(state.yaw)*3.1;
  if(pond(x,z)||Math.hypot(x,z)>45){notify('Find dry, level ground to build.');return;}
  if(world.structures.some(o=>Math.hypot(o.x-x,o.z-z)<1.8)){notify('Leave some space between structures.');return;}
  for(const [k,v]of Object.entries(cost))inv[k]-=v;
  world.place(type,x,z,state.yaw);notify(type==='fire'?'A new ember. Warmth, healing & cooking are yours.':'Timber shelter built. A small place to call home.');sound('build');setCraft(false);
}
$('fireButton').onclick=()=>craft('fire');$('wallButton').onclick=()=>craft('wall');$('craftFire').onclick=()=>craft('fire');$('craftWall').onclick=()=>craft('wall');$('closeCraft').onclick=()=>setCraft(false);
for(const b of document.querySelectorAll('[data-eat]'))b.onclick=()=>{if(['berry','meat'].includes(b.dataset.eat))eat();else notify(b.dataset.eat==='wood'?'Gather timber from pines and fallen logs.':'Gather basalt from rocks and loose stones.');};
addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);if(e.repeat||!state.started||state.dead)return;
  if(e.code==='KeyV'||e.code==='KeyC')toggleCamera();
  if(e.code==='KeyE')interact();
  if(e.code==='KeyF'||e.code==='Digit3'||e.code==='Digit4')eat();
  if(e.code==='KeyB')setCraft(!state.craft);
  if(e.code==='KeyR')craft('wall');
  if(e.code==='Escape'&&state.craft)setCraft(false);
  if(e.code==='Space'&&state.y<=height(state.x,state.z)+.02&&!state.craft)state.vy=5.3;
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas&&state.started&&!state.dead&&!state.craft){state.yaw-=e.movementX*.0025;state.pitch=clamp(state.pitch-e.movementY*.002,-1.15,.9);}
});
canvas.addEventListener('click',()=>{
  if(!state.started||state.dead||state.craft)return;
  if(document.pointerLockElement!==canvas){canvas.requestPointerLock?.();return;}interact();
});
function target(){
  const forward=[-Math.sin(state.yaw),-Math.cos(state.yaw)];let best=null,bestScore=Infinity;
  for(const o of [...state.wolves,...world.resources]){
    if(o.stock===0||o.dead)continue;
    const dx=o.x-state.x,dz=o.z-state.z,d=Math.hypot(dx,dz),dot=(dx*forward[0]+dz*forward[1])/(d||1);
    const reach=o.type==='tree'?4.6:o.type==='rock'?4.3:o.type==='wolf'?3.1:3.9;
    if(d<reach&&dot>.65){const score=d+(1-dot)*3-(o.type==='wolf'?1:0);if(score<bestScore){best=o;bestScore=score;}}
  }
  return best;
}
function interact(){
  if(!state.started||state.dead||state.craft||state.attack>0)return;
  state.attack=.43;state.swing=1;
  const o=target();if(!o){sound('hit');return;}
  if(o.type==='wolf'){
    o.hp-=34;o.flee=2.3;o.x-=Math.sin(state.yaw)*.65;o.z-=Math.cos(state.yaw)*.65;sound('hit');
    if(o.hp<=0){o.dead=true;state.inventory.meat+=2;state.kills++;notify('Wolf driven from the isle · +2 meat');}else notify('Axe strike! The wolf retreats.');
    return;
  }
  const key={tree:'wood',rock:'stone',bush:'berry',log:'wood',pebble:'stone'}[o.type];
  const amount=o.type==='log'?3:o.type==='bush'?3:2;
  o.stock--;o.shake=1;state.inventory[key]+=amount;state.gathered++;sound('gather');
  notify(`+${amount} ${key==='berry'?'berries':key}${o.stock===0?' · resource depleted':''}`);
}
function spawnWolf(x,z){state.wolves.push({type:'wolf',x,z,hp:100,yaw:0,bite:1,flee:0,dead:false,moving:false});}
function collision(x,z){
  if(Math.hypot(x,z)>48||pond(x,z))return true;
  for(const o of world.resources){if(o.stock<=0)continue;let rad=o.type==='tree'?o.s*.38:o.type==='rock'?o.s*.65:0;if(rad&&Math.hypot(x-o.x,z-o.z)<rad+.26)return true;}
  for(const o of world.structures){if(o.type!=='wall')continue;const dx=x-o.x,dz=z-o.z,localX=Math.cos(o.angle)*dx-Math.sin(o.angle)*dz,localZ=Math.sin(o.angle)*dx+Math.cos(o.angle)*dz;if(Math.abs(localX)<1.8&&Math.abs(localZ)<.35)return true;}
  return false;
}
function update(dt){
  state.elapsed+=dt;state.attack=Math.max(0,state.attack-dt);state.swing=Math.max(0,state.swing-dt*2.8);state.hurt=Math.max(0,state.hurt-dt*1.8);state.noticeTime=Math.max(0,state.noticeTime-dt);
  for(const o of world.resources)o.shake=Math.max(0,o.shake-dt*3);
  state.blend=mix(state.blend,state.mode==='tps'?1:0,1-Math.exp(-dt*8));
  if(!state.started||state.dead)return;
  if(!shot){
    state.clock+=dt*.047;if(state.clock>=24){state.clock-=24;state.days++;notify(`Day ${state.days} · Another dawn is yours.`);}
    state.hunger=Math.max(0,state.hunger-dt*.15);
    if(state.hunger<=0)state.health-=dt*1.4;
    else if(nearestFire())state.health=Math.min(100,state.health+dt*1.7);
    else if(state.hunger>75)state.health=Math.min(100,state.health+dt*.1);
  }
  if(!state.craft){
    let sx=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),sz=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const mag=Math.hypot(sx,sz);if(mag){sx/=mag;sz/=mag;}
    state.move=mix(state.move,mag?1:0,1-Math.exp(-dt*10));
    if(keys.has('ArrowLeft'))state.yaw+=dt*1.7;if(keys.has('ArrowRight'))state.yaw-=dt*1.7;
    if(keys.has('ArrowUp'))state.pitch=clamp(state.pitch+dt*.8,-1.15,.9);if(keys.has('ArrowDown'))state.pitch=clamp(state.pitch-dt*.8,-1.15,.9);
    let speed=(keys.has('ShiftLeft')||keys.has('ShiftRight'))?5.5:3.25;if(state.hunger<=0)speed*=.6;
    const dx=(Math.cos(state.yaw)*sx-Math.sin(state.yaw)*sz)*dt*speed,dz=(-Math.sin(state.yaw)*sx-Math.cos(state.yaw)*sz)*dt*speed;
    if(!collision(state.x+dx,state.z))state.x+=dx;if(!collision(state.x,state.z+dz))state.z+=dz;
    if(mag&&speed>4&&!shot)state.hunger=Math.max(0,state.hunger-dt*.07);
    state.vy-=dt*14;state.y+=state.vy*dt;const floor=height(state.x,state.z);if(state.y<floor){state.y=floor;state.vy=0;}
  }
  const night=state.clock<6||state.clock>18.3;
  if(!shot){state.spawn-=dt;if(state.spawn<=0){state.spawn=night?17:48;const alive=state.wolves.filter(w=>!w.dead).length;if(alive<(night?5:2)){const a=rng()*TAU;spawnWolf(clamp(state.x+Math.sin(a)*19,-40,40),clamp(state.z+Math.cos(a)*19,-40,40));if(night)notify('A howl carries through the pines…');}}}
  for(const w of state.wolves){
    if(w.dead)continue;w.bite-=dt;w.flee=Math.max(0,w.flee-dt);if(shot){w.yaw=Math.atan2(-(state.x-w.x),-(state.z-w.z));continue;}
    const dx=state.x-w.x,dz=state.z-w.z,d=Math.hypot(dx,dz)||1;
    const fire=world.structures.find(f=>f.type==='fire'&&Math.hypot(f.x-w.x,f.z-w.z)<4);
    const flee=w.flee>0||fire;
    w.yaw=Math.atan2(-dx,-dz)+(flee?Math.PI:0);w.moving=d>1.4||flee;
    if(w.moving){let speed=(flee?2.9:night?2.15:1.65)*dt*(flee?-1:1);let nx=w.x+dx/d*speed,nz=w.z+dz/d*speed;if(!collision(nx,nz)){w.x=clamp(nx,-46,46);w.z=clamp(nz,-46,46);}
      else {
        // Slide around terrain obstacles instead of biting through shelter walls.
        const side=w.x>state.x?1:-1,step=Math.abs(speed);
        const ax=w.x+dz/d*step*side,az=w.z-dx/d*step*side;
        if(!collision(ax,az)){w.x=ax;w.z=az;}
      }}
    if(d<1.8&&w.bite<=0&&!flee&&!world.structures.some(o=>{if(o.type!=='wall')return false;const mx=(state.x+w.x)/2-o.x,mz=(state.z+w.z)/2-o.z;return Math.abs(Math.cos(o.angle)*mx-Math.sin(o.angle)*mz)<1.8&&Math.abs(Math.sin(o.angle)*mx+Math.cos(o.angle)*mz)<.5;})){w.bite=1.3;state.health-=night?11:8;state.hurt=1;sound('hurt');notify('Wolf bite! Strike with E or retreat to your fire.');}
  }
  if(state.health<=0){state.health=0;state.dead=true;$('survived').textContent=`You survived ${state.days} ${state.days===1?'day':'days'}, gathered ${state.gathered} times, and kept ${world.structures.filter(o=>o.type==='fire').length} fires burning.`;$('gameover').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock();}
}
function hud(){
  $('healthNumber').textContent=Math.ceil(state.health);$('hungerNumber').textContent=Math.ceil(state.hunger);$('healthBar').style.width=`${state.health}%`;$('hungerBar').style.width=`${state.hunger}%`;
  for(const [k,v]of Object.entries(state.inventory))$(`${k}Count`).textContent=v;
  const h=Math.floor(state.clock),m=Math.floor((state.clock-h)*60);$('clock').textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;$('day').textContent=`DAY ${String(state.days).padStart(2,'0')}`;
  $('period').textContent=h<5?'DEEP NIGHT':h<7?'DAWN':h<12?'MORNING':h<17?'AFTERNOON':h<19?'DUSK':'NIGHTFALL';$('camera').textContent=`CAMERA: ${state.mode.toUpperCase()}`;
  $('damage').style.opacity=state.hurt*.8;$('notice').style.opacity=state.noticeTime>0?1:0;
  const fire=nearestFire(),o=target();
  let prompt='EXPLORE · GATHER · ENDURE',sub='The island provides. Take only what you need.';
  if(o){prompt=o.type==='wolf'?'E / CLICK — Strike Wolf':`E / CLICK — ${ {tree:'Gather Wood',rock:'Gather Stone',bush:'Pick Berries',log:'Collect Fallen Log',pebble:'Collect Stone'}[o.type]}`;sub=o.type==='wolf'?'Keep your distance. Fire keeps the pack away.':`${o.stock} ${o.stock===1?'gather':'gathers'} remaining · Use your axe`;}else if(fire){prompt='CAMPFIRE · WARMTH & RECOVERY';sub='Healing nearby · F to roast and eat carried meat';}else if(state.hunger<30){prompt='F — EAT FOOD';sub='Your strength is fading. Find berries or hunt a wolf.';}
  $('prompt').textContent=prompt;$('subprompt').textContent=sub;
  const built=world.structures.some(s=>s.type==='fire');$('objective').innerHTML=built?'Your ember burns bright.<br>Eat, explore, and survive the night.':'Gather timber and stone.<br>Build a fire before nightfall.';$('fireStatus').textContent=fire?'✦  WARMTH · HEALING · COOKING':built?'✦  A FIRE TO COME HOME TO':'◇  FIND YOUR FOOTING';
}
function environment(){
  const angle=(state.clock-6)/24*TAU,sun=normalize([Math.cos(angle)*.65,Math.sin(angle),-.35]);
  const day=clamp(Math.sin(angle)*1.35+.15,.045,1),dusk=clamp(1-Math.abs(Math.sin(angle))/.4,0,1);
  const fog=[mix(.028,.58,day)+dusk*.08,mix(.055,.72,day),mix(.095,.70,day)-dusk*.055];
  const fire=world.structures.find(o=>o.type==='fire'&&Math.hypot(o.x-state.x,o.z-state.z)<18);
  return {sun,day,fog,fire:fire?[fire.x,fire.y+1,fire.z]:[999,-999,999],time:state.elapsed};
}
let cameraEye=[0,3,10];
function render(){
  const b=state.blend,dir=[-Math.sin(state.yaw)*Math.cos(state.pitch),Math.sin(state.pitch),-Math.cos(state.yaw)*Math.cos(state.pitch)];
  const targetPos=[state.x+dir[0]*7,state.y+1.58+dir[1]*7,state.z+dir[2]*7];
  let eye=[state.x-dir[0]*b*5.5,state.y+1.65+b*1.5-dir[1]*b*3,state.z-dir[2]*b*5.5];
  eye[1]=Math.max(eye[1],height(eye[0],eye[2])+.4);
  // Camera boom collision keeps third-person viewing outside trunks and rocks.
  if(b>.2){for(const o of world.resources){if(o.stock<=0||!['tree','rock'].includes(o.type))continue;const dx=eye[0]-o.x,dz=eye[2]-o.z,d=Math.hypot(dx,dz),rad=o.type==='tree'?.7:o.s;if(d<rad&&d>0){eye[0]=o.x+dx/d*rad;eye[2]=o.z+dz/d*rad;}}}
  cameraEye=eye;const env=environment();renderer.begin(eye,targetPos,env);world.draw(env,eye,state.elapsed);
  if(b>.035)survivor(renderer,[state.x,state.y,state.z],state.yaw,state.move,state.elapsed,clamp(b*3,0,1));
  for(const wolf of state.wolves)if(!wolf.dead)drawWolf(renderer,wolf,state.elapsed,env);
  if(b<.4)axeView(renderer,eye,state.yaw,state.pitch,state.elapsed,state.swing,state.move);
  hud();state.frame++;if(shot&&state.frame>3)window.__SHOT_READY=true;
}
function stage(){
  if(!shot)return;
  state.started=true;$('start').classList.add('hidden');state.inventory={wood:24,stone:16,berry:9,meat:2};state.clock=12.2;state.x=0;state.z=4;state.yaw=0;state.pitch=-.085;state.mode=shot==='fps'?'fps':'tps';
  if(shot==='fps'){state.x=0;state.z=-.3;state.yaw=-.33;state.pitch=-.12;}
  if(shot==='build'){state.clock=15.6;state.x=0;state.z=5;state.yaw=-.1;world.place('fire',-1.65,1.4);world.place('wall',3.7,.2,-.25);world.resource('log',-2.2,2.8,.85);}
  if(shot==='night'){state.clock=22.15;state.health=76;state.hunger=68;state.x=0;state.z=5;state.yaw=0;state.pitch=-.1;world.place('fire',-1.8,1.5);world.place('wall',4,-1,-.3);spawnWolf(1.3,.4);state.wolves[0].yaw=Math.PI;}
  if(['fps','tps'].includes(params.get('mode')))state.mode=params.get('mode');
  state.blend=state.mode==='tps'?1:0;state.y=height(state.x,state.z);
}
stage();
let previous=performance.now();
function frame(now){const dt=Math.min((now-previous)/1000,.05);previous=now;update(dt);render();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
// A small read-only diagnostic snapshot for automated checks and debugging.
window.__EMBERFALL={getState:()=>JSON.parse(JSON.stringify({health:state.health,hunger:state.hunger,inventory:state.inventory,camera:state.mode,days:state.days,clock:state.clock,position:[state.x,state.y,state.z],structures:world.structures.length,wolves:state.wolves.filter(w=>!w.dead).length,started:state.started,dead:state.dead,ready:window.__SHOT_READY===true})),getResourceCount:()=>world.resources.length};
