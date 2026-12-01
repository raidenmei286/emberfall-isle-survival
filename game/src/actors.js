import {transform,multiply,TAU} from './engine.js';
import {height} from './world.js';
export function survivor(r,p,yaw,walk,time,opacity=1){
  const root=transform(p,[1,1,1],[0,yaw,0]);
  const swing=Math.sin(time*9)*Math.min(walk,1)*.65;
  const part=(mesh,tex,pos,size,color,rot=[0,0,0])=>r.draw(mesh,tex,pos,size,[...color,opacity],rot,0,0,root);
  r.draw('plane','shadow',[p[0],height(p[0],p[2])+.04,p[2]],[1.7,1,1.5],[1,1,1,opacity]);
  part('box','cloth',[0,1.15,0],[.55,.62,.32],[.63,.86,.83]);
  part('box','cloth',[0,1.48,0],[.62,.16,.37],[.69,.9,.85]);
  part('box','leather',[0,.86,0],[.57,.095,.35],[.65,.55,.36]);
  part('box','white',[0,.87,-.19],[.09,.075,.035],[.71,.65,.43]);
  part('box','white',[0,1.73,-.015],[.35,.39,.34],[.83,.62,.44]);
  part('box','leather',[0,1.93,.015],[.38,.12,.37],[.39,.28,.18]);
  part('box','leather',[0,1.78,.15],[.38,.26,.09],[.39,.28,.18]);
  part('box','leather',[-.17,1.82,.01],[.055,.18,.3],[.39,.28,.18]);
  for(const x of [-.085,.085])part('box','white',[x,1.77,-.19],[.035,.035,.018],[.14,.18,.16]);
  part('box','white',[0,1.69,-.2],[.07,.04,.05],[.74,.5,.35]);
  part('box','leather',[0,1.14,.28],[.44,.53,.25],[.74,.66,.43]);
  part('box','plank',[0,1.4,.38],[.34,.06,.17],[.78,.77,.56]);
  for(const x of [-.2,.2])part('box','leather',[x,1.22,-.18],[.065,.48,.05],[.64,.57,.37]);
  for(const side of [-1,1]){
    const a=side*swing;
    part('box','cloth',[side*.145,.51,Math.sin(a)*.16],[.23,.66,.25],[.43,.51,.46],[a,0,0]);
    part('box','leather',[side*.145,.14,-.075+Math.sin(a)*.3],[.25,.23,.42],[.38,.32,.25]);
    part('box','cloth',[side*.39,1.2,-Math.sin(a)*.19],[.2,.56,.22],[.62,.83,.78],[-a,0,side*.06]);
    part('box','white',[side*.4,.91,-Math.sin(a)*.28],[.17,.19,.19],[.79,.58,.4]);
  }
  part('box','bark',[.43,.9,-.31],[.065,.65,.065],[.88,.75,.49],[.3,0,0]);
  part('box','stone',[.43,1.16,-.39],[.08,.2,.3],[.72,.79,.78],[.3,0,0]);
}
export function axeView(r,eye,yaw,pitch,time,swing,move){
  const a=Math.sin(swing*Math.PI),bob=Math.sin(time*9)*move*.008;
  // One compact camera-space rig keeps the palm, fingers and axe attached.
  const aspect=r.canvas.width/r.canvas.height;
  const root=multiply(transform(eye,[1,1,1],[pitch,yaw,0]),
    transform([Math.min(aspect,1.9)*.44-a*.035,-.48+bob,-1.1],[.55,.55,.55],[.08+a*.28,-.2,.27+a*.28]));
  r.gl.clear(r.gl.DEPTH_BUFFER_BIT);
  const part=(mesh,tex,p,s,c,rot=[0,0,0])=>r.draw(mesh,tex,p,s,c,rot,.1,0,root);
  part('box','cloth',[.035,-.39,.09],[.18,.38,.21],[.53,.72,.67,1],[.12,0,-.08]);
  part('box','white',[0,-.15,.015],[.14,.18,.16],[.86,.65,.45,1]);
  part('box','bark',[0,.045,-.035],[.055,.82,.055],[.83,.7,.46,1]);
  for(const y of [-.20,-.15,-.10])part('box','white',[-.015,y,-.075],[.125,.036,.065],[.79,.57,.39,1]);
  part('box','white',[.075,-.12,-.025],[.065,.11,.09],[.9,.69,.48,1],[0,0,-.35]);
  // Head runs forward along -Z with the blade at the far tip, facing away from the player (swing direction); the hand grips the lower end of the haft.
  part('box','stone',[0,.42,-.115],[.07,.20,.34],[.64,.72,.74,1]);
  part('box','white',[0,.42,-.30],[.08,.235,.035],[.83,.89,.9,1]);
}

export function drawWolf(r,w,time,env){
  const night=1-env.day;
  const y=height(w.x,w.z),root=transform([w.x,y,w.z],[1.14,1.14,1.14],[0,w.yaw,0]);
  r.draw('plane','shadow',[w.x,y+.04,w.z],[2.3,1,2]);
  const part=(mesh,tex,p,s,c,rot=[0,0,0],glow=.12*night)=>r.draw(mesh,tex,p,s,c,rot,glow,0,root,night);
  part('sphere','fur',[0,.77,0],[.60,.66,1.35],[.79,.81,.76,1]);
  part('sphere','fur',[0,.92,-.5],[.6,.64,.55],[.71,.75,.7,1]);
  part('sphere','fur',[0,1.12,-.75],[.53,.5,.55],[.78,.79,.73,1]);
  part('box','fur',[0,1.02,-1.10],[.26,.23,.58],[.86,.86,.78,1]);
  part('box','white',[0,1.05,-1.41],[.22,.15,.07],[.12,.16,.16,1]);
  part('box','white',[0,.90,-1.16],[.25,.045,.42],[.24,.19,.17,1]);
  for(const side of [-1,1]){
    part('cone','fur',[side*.20,1.29,-.69],[.24,.49,.23],[.64,.68,.63,1],[0,0,-side*.18]);
    part('sphere','white',[side*.2,1.17,-.97],[.09,.07,.06],[1,.48,.055,1],[0,0,0],1);
    for(const z of [-.4,.43]){
      const a=Math.sin(time*10+side+(z>0?Math.PI:0))*(w.moving?.35:0);
      part('box','fur',[side*.23,.34,z],[.17,.62,.19],[.62,.66,.61,1],[a,0,0]);
      part('sphere','fur',[side*.23,.12,z-.06],[.23,.18,.31],[.51,.57,.53,1]);
    }
  }
  part('cone','fur',[0,1.30,1.37],[.19,.38,.19],[.81,.83,.77,1],[1.8,0,0]);
  part('trunk','fur',[0,.83,.55],[.29,.97,.29],[.66,.71,.65,1],[1.05,0,.10*Math.sin(time*3)]);
}
