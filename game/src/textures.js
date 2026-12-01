import {random} from './engine.js';
// All materials are painted locally. No images or external assets are loaded.
export function makeTextures(renderer) {
  const rng=random(9741),N=256;
  function material(name,base,paint){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,N,N);paint?.(x);renderer.texture(name,c);}
  function noise(x,count,colors,size=3){for(let i=0;i<count;i++){x.fillStyle=colors[Math.floor(rng()*colors.length)];x.fillRect(rng()*N,rng()*N,1+rng()*size,1+rng()*size);}}
  material('white','#fff');
  material('grass','#75865a',x=>{noise(x,12000,['#a1a56b','#596a44','#647b4d','#88945b','#b0a76e'],2);for(let i=0;i<18;i++){x.fillStyle='#88785530';x.beginPath();x.ellipse(rng()*N,rng()*N,12+rng()*22,6+rng()*12,rng()*6,0,7);x.fill();}for(let i=0;i<1700;i++){x.strokeStyle=rng()>.5?'#b2b87b':'#455e38';let a=rng()*N,b=rng()*N;x.beginPath();x.moveTo(a,b);x.lineTo(a+rng()*4-2,b-3-rng()*5);x.stroke();}});
  material('sand','#c9b98b',x=>noise(x,18000,['#e5d5a6','#aa9c76','#b8aa80','#d9c99b'],1));
  material('bark','#786348',x=>{noise(x,8000,['#5c4c38','#9c8159','#67523e'],3);for(let i=0;i<100;i++){const a=rng()*N;x.strokeStyle=i%3?'#3d342bcc':'#b39a6caa';x.lineWidth=1+rng()*3;x.beginPath();x.moveTo(a,0);for(let y=0;y<=N;y+=12)x.lineTo(a+Math.sin(y*.06+i)*3,y);x.stroke();}for(let i=0;i<12;i++){x.strokeStyle='#362d23';x.beginPath();x.ellipse(rng()*N,rng()*N,3,9,0,0,7);x.stroke();}});
  material('foliage','#385f45',x=>{noise(x,5000,['#244733','#58784b','#708954','#426c48'],4);for(let i=0;i<1400;i++){let a=rng()*N,b=rng()*N;x.strokeStyle=['#83a469','#1c422f','#527f50'][i%3];x.beginPath();x.moveTo(a,b);x.lineTo(a+5,b-9);x.lineTo(a+10,b);x.stroke();}});
  material('stone','#92948a',x=>{noise(x,15000,['#a5a69a','#777d76','#b8b6a5','#83897e'],3);for(let i=0;i<22;i++){let a=rng()*N,b=rng()*N;x.strokeStyle='#424e4d88';x.lineWidth=1+rng();x.beginPath();x.moveTo(a,b);for(let j=0;j<6;j++){a+=rng()*22-9;b+=rng()*20;x.lineTo(a,b);}x.stroke();}});
  material('plank','#b4935c',x=>{noise(x,7000,['#9e7b49','#c4a574','#ac8a55'],2);for(let i=0;i<150;i++){x.strokeStyle=i%2?'#73533044':'#e0bc8066';let y=rng()*N;x.beginPath();x.moveTo(0,y);for(let a=0;a<=N;a+=8)x.lineTo(a,y+Math.sin(a*.04+i)*2);x.stroke();}for(let y=0;y<N;y+=64){x.fillStyle='#4c3e2e';x.fillRect(0,y,N,3);for(const a of [11,244]){x.fillStyle='#423d34';x.beginPath();x.arc(a,y+10,2,0,7);x.fill();x.fillRect(a-2,y+9,4,1);}}for(let i=0;i<8;i++){x.strokeStyle='#6d4e32';x.beginPath();x.ellipse(rng()*N,rng()*N,11,3,.1,0,7);x.stroke();}});
  material('thatch','#b3a36d',x=>{noise(x,4500,['#cbbc82','#817b50','#a69a61'],4);for(let i=0;i<1500;i++){let a=rng()*N,b=rng()*N;x.strokeStyle=i%2?'#d7c88c':'#766c45';x.beginPath();x.moveTo(a,b);x.lineTo(a+4,b+15+rng()*22);x.stroke();}});
  material('berry','#376347',x=>{noise(x,6000,['#53774b','#214931','#6a8751'],5);for(let i=0;i<80;i++){let a=rng()*N,b=rng()*N;x.fillStyle='#3d4169';x.beginPath();x.arc(a,b,3,0,7);x.fill();x.fillStyle='#9c9ac0';x.fillRect(a-1,b-2,2,1);}});
  material('water','#669e9b',x=>{noise(x,5500,['#7db1a5','#4e8e90','#93bdb0'],2);for(let i=0;i<70;i++){x.strokeStyle='#d6e4bf55';x.beginPath();let a=rng()*N,b=rng()*N;x.moveTo(a,b);x.lineTo(a+8+rng()*20,b+1);x.stroke();}});
  material('cloth','#647b78',x=>{noise(x,18000,['#728b83','#526a64','#8b9c8c'],1);for(let i=0;i<N;i+=4){x.fillStyle='#ffffff0a';x.fillRect(i,0,1,N);x.fillRect(0,i,N,1);}});
  material('leather','#66523c',x=>noise(x,10000,['#7c6748','#534432','#9c8052'],2));
  material('fur','#8c8c80',x=>{noise(x,10000,['#b4b2a1','#5b655e','#929486'],2);for(let i=0;i<2000;i++){x.strokeStyle=i%2?'#454e49':'#c5c3b0';let a=rng()*N,b=rng()*N;x.beginPath();x.moveTo(a,b);x.lineTo(a+2,b+7);x.stroke();}});
  material('shadow','rgba(0,0,0,0)',x=>{let g=x.createRadialGradient(128,128,5,128,128,128);g.addColorStop(0,'rgba(13,24,21,.37)');g.addColorStop(.55,'rgba(13,24,21,.22)');g.addColorStop(1,'rgba(13,24,21,0)');x.fillStyle=g;x.fillRect(0,0,N,N);});
}
