import {MeshData, random, TAU, transform} from './engine.js';
export function height(x,z){const r=Math.hypot(x,z);return .45+Math.sin(x*.09)*Math.cos(z*.08)*1.15+Math.sin(x*.23+z*.13)*.24-Math.max(0,r-44)*.23-1.65*Math.exp(-((x-15)**2+(z-7)**2)/62);}
export function pond(x,z){return ((x-15)/7.5)**2+((z-7)/5.5)**2<1;}
export class World {
  constructor(renderer){
    this.r=renderer;this.rng=random(77218);this.resources=[];this.decor=[];this.structures=[];
    const terrain=new MeshData(),sand=new MeshData();
    for(let z=-72;z<72;z+=2)for(let x=-72;x<72;x+=2){const points=[[x,height(x,z),z],[x,height(x,z+2),z+2],[x+2,height(x+2,z+2),z+2],[x+2,height(x+2,z),z]];const m=Math.hypot(x+1,z+1)>43?sand:terrain;const uv=points.map(p=>[p[0]*.24,p[2]*.24]);m.tri(points[0],points[1],points[2],[uv[0],uv[1],uv[2]]);m.tri(points[0],points[2],points[3],[uv[0],uv[2],uv[3]]);}
    renderer.mesh('terrain',terrain);renderer.mesh('beach',sand);
    for(let i=0;i<150;i++){
      const a=this.rng()*TAU,d=8+Math.sqrt(this.rng())*39,x=Math.sin(a)*d,z=Math.cos(a)*d;
      if(pond(x,z)||height(x,z)<.0||(Math.abs(x)<6&&z>-9&&z<12))continue;
      this.resource('tree',x,z,1.1+this.rng()*.65);
    }
    for(let i=0;i<51;i++){const x=(this.rng()-.5)*83,z=(this.rng()-.5)*83;if(!pond(x,z)&&Math.hypot(x,z)>9)this.resource(i%3===0?'bush':'rock',x,z,.65+this.rng()*.85);}
    // Deliberately arranged landmarks make the first clearing legible.
    for(const [type,x,z,s] of [['tree',-5,1,1.25],['tree',5,-2,1.4],['tree',-7,-7,1.6],['tree',8,-10,1.55],['tree',-11,-13,1.5],['tree',2,-16,1.3],['rock',1.8,-3.7,1.1],['bush',-1.8,-3.5,1],['rock',-7,7,1.8],['bush',6,4,1.2]])this.resource(type,x,z,s);
    for(let i=0;i<40;i++){const x=(this.rng()-.5)*75,z=(this.rng()-.5)*75;if(!pond(x,z))this.resource(i%2?'log':'pebble',x,z,.5+this.rng()*.4);}
    this.resource('log',-2,2,.8);this.resource('pebble',2,2,.7);
    for(let i=0;i<950;i++){const x=(this.rng()-.5)*91,z=(this.rng()-.5)*91;if(height(x,z)>.05&&!pond(x,z))this.decor.push({x,z,s:.18+this.rng()*.33,a:this.rng()*TAU,flower:this.rng()>.94});}
    this.stars=Array.from({length:110},()=>{const a=this.rng()*TAU,e=.15+this.rng()*1.3;return [Math.sin(a)*Math.cos(e)*120,Math.sin(e)*120,Math.cos(a)*Math.cos(e)*120];});
  }
  resource(type,x,z,s=1){const o={type,x,z,y:height(x,z),s,rot:this.rng()*TAU,stock:type==='tree'?5:type==='rock'?4:type==='bush'?3:1,shake:0};this.resources.push(o);return o;}
  place(type,x,z,angle=0){const o={type,x,z,y:height(x,z),angle};this.structures.push(o);return o;}
  draw(env,eye,time){
    const r=this.r;
    r.draw('terrain','grass',[0,0,0]);r.draw('beach','sand',[0,0,0]);
    r.draw('plane','water',[0,-1.45,0],[600,1,600],[.58,.86,.91,1],[0,0,0],.25,1);
    r.draw('sphere','water',[15,-.5,7],[15,.12,11],[.7,.99,.96,.93],[0,0,0],.05,1);
    // Distant basalt sea stacks and mountain silhouettes.
    for(let i=0;i<14;i++){const a=i*.29+1.1,x=Math.sin(a)*108,z=Math.cos(a)*108;r.draw('cone','stone',[x,-4,z],[16+(i%3)*7,12+(i%4)*9,19],[.47,.57,.55,1],[0,i,0]);}
    const sunPos=env.sun.map((v,i)=>v*100+(i===1?0:eye[i]));r.draw('sphere','white',sunPos,[5,5,5],[1,.88,.59,1],[0,0,0],1);
    if(env.day<.35){for(const s of this.stars)r.draw('sphere','white',[s[0]+eye[0],s[1],s[2]+eye[2]],[.15,.15,.15],[.8,.88,1,(.35-env.day)*2],[0,0,0],1);r.draw('sphere','white',[-40,65,-85],[4,4,4],[.83,.89,.85,1],[0,0,0],1);}
    for(const o of this.resources){if(o.stock<=0)continue;if(Math.hypot(o.x-eye[0],o.z-eye[2])>100)continue;this.drawResource(o,time);}
    for(const o of this.decor){if(Math.hypot(o.x-eye[0],o.z-eye[2])>42)continue;let y=height(o.x,o.z),s=o.s;r.draw('cone','foliage',[o.x,y,o.z],[s*.9,s,s*.9],[.82,.96,.57,1],[.12*Math.sin(time+o.x),o.a,0]);if(o.flower)r.draw('sphere','white',[o.x,y+s,o.z],[.09,.08,.09],[.95,.77,.35,1]);}
    for(const o of this.structures)this.drawStructure(o,time);
  }
  drawResource(o,time){
    const r=this.r,{x,y,z,s}=o;const shake=Math.sin(time*37)*o.shake*.035;
    if(o.type==='tree'){
      r.draw('plane','shadow',[x+1.1,y+.035,z+.6],[s*6,1,s*6]);
      r.draw('trunk','bark',[x,y,z],[s*.65,s*5.8,s*.65],[.94,.87,.76,1],[shake,o.rot,shake]);
      for(let i=0;i<5;i++){const cy=y+s*(2+i*.92),w=s*(3.6-i*.56);r.draw('cone','foliage',[x+shake*(i+1),cy,z],[w,s*2.7,w],[.72+i*.055,.86+i*.035,.73+i*.018,1],[0,o.rot+i*.7,shake]);}
      for(let i=0;i<3;i++)r.draw('trunk','bark',[x,y+.12,z],[s*.2,s*1.15,s*.2],[.8,.8,.7,1],[.9,o.rot+i*2.1,0]);
    }else if(o.type==='rock'||o.type==='pebble'){
      const size=o.type==='pebble'?.65:1.8;r.draw('plane','shadow',[x,y+.035,z],[s*size*1.5,1,s*size*1.4]);
      r.draw('sphere','stone',[x+shake,y+s*size*.32,z],[s*size,s*size*.85,s*size*.85],[.91,.96,.91,1],[.15,o.rot,.18]);
      if(o.type==='rock')r.draw('sphere','stone',[x+s*.7,y+s*.25,z+s*.3],[s*.9,s*.7,s*.85],[.72,.81,.73,1],[0,o.rot,.2]);
    }else if(o.type==='bush'){
      r.draw('plane','shadow',[x,y+.04,z],[s*2.4,1,s*2.4]);
      for(let i=0;i<4;i++){const a=i*2.1;r.draw('sphere','berry',[x+Math.sin(a)*s*.43+shake,y+s*.65+Math.cos(a)*.1,z+Math.cos(a)*s*.4],[s*1.25,s*1.2,s*1.25],[.86,1,.8,1]);}
      for(let i=0;i<9;i++){const a=i*2.4;r.draw('sphere','white',[x+Math.sin(a)*s*.73,y+s*(.6+(i%3)*.2),z+Math.cos(a)*s*.73],[.105,.105,.105],[.25,.25,.5,1]);}
    }else{
      r.draw('trunk','bark',[x,y+.18,z],[s*.55,s*2.8,s*.55],[.9,.85,.72,1],[Math.PI/2,o.rot,0]);
      r.draw('sphere','plank',[x,y+.18,z],[s*.51,s*.51,.04],[1,1,.8,1],[0,o.rot,0]);
    }
  }
  drawStructure(o,time){
    const r=this.r,{x,y,z}=o;
    if(o.type==='fire'){
      r.draw('plane','shadow',[x,y+.05,z],[3.4,1,3.4]);
      for(let i=0;i<10;i++){const a=i/10*TAU;r.draw('sphere','stone',[x+Math.sin(a)*.72,y+.15,z+Math.cos(a)*.72],[.42,.33,.36],[.66,.68,.64,1],[0,a,0]);}
      for(let i=0;i<4;i++)r.draw('trunk','bark',[x+Math.sin(i*1.7)*.35,y+.12,z+Math.cos(i*1.7)*.35],[.23,1,.23],[.58,.4,.25,1],[1.2,i*1.7,0]);
      r.draw('sphere','white',[x,y+.22,z],[1.05,.14,1.05],[1,.22,.02,1],[0,0,0],1);
      for(let i=0;i<9;i++){const a=i*2.4+time*.8,f=(time*(.8+i*.04)+i*.17)%1,h=.25+f*1.5;r.draw('cone','white',[x+Math.sin(a)*(.27-f*.14),y+h*.5,z+Math.cos(a)*(.27-f*.14)],[.28*(1-f)+.08,.7*(1-f)+.2,.3*(1-f)+.05],[1,.3+f*.5,.025,(1-f)*.85],[0,a,.1*Math.sin(a)],1);}
      for(let i=0;i<10;i++){let f=(time*.35+i*.14)%1;r.draw('sphere','white',[x+Math.sin(i*8+time)*f*.6,y+.6+f*2.5,z+Math.cos(i*9)*f*.6],[.035,.035,.035],[1,.6,.1,1-f],[0,0,0],1);}
      for(let i=0;i<4;i++){let f=(time*.13+i*.25)%1;r.draw('sphere','white',[x+Math.sin(f*3)*f*.8,y+1.6+f*3,z],[.3+f*.7,.4+f*.6,.3+f*.7],[.4,.42,.4,(1-f)*.09],[0,0,0],.3);}
    }else{
      const parent=transform([x,y,z],[1,1,1],[0,o.angle,0]);
      const part=(mesh,tex,p,s,c,rot=[0,0,0])=>r.draw(mesh,tex,p,s,c,rot,0,0,parent);
      r.draw('plane','shadow',[x,y+.035,z],[5,1,4]);
      for(const a of [-1.5,1.5])part('box','bark',[a,1.35,0],[.18,2.7,.18],[.8,.76,.65,1]);
      for(let i=0;i<7;i++)part('box','plank',[0,.3+i*.33,0],[3,.3,.13],[1,.91,.73,1]);
      part('box','bark',[0,2.6,0],[3.4,.18,.22],[.8,.75,.6,1]);
      part('box','thatch',[0,2.64,.75],[3.6,.16,2.15],[1,.95,.72,1],[-.3,0,0]);
      for(const a of [-1.5,1.5])part('box','bark',[a,1.15,1.65],[.12,2.3,.12],[.8,.76,.65,1]);
      part('box','plank',[0,.08,.8],[3.1,.12,1.9],[.9,.83,.67,1]);
    }
  }
}
