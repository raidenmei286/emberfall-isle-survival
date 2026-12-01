// Original, dependency-free WebGL renderer and geometry toolkit.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const length = v => Math.hypot(...v);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const normalize = v => { const l = length(v) || 1; return v.map(x => x / l); };
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function random(seed=81293) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function multiply(a,b) {
  const o = new Float32Array(16);
  for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return o;
}
export function transform(p=[0,0,0],s=[1,1,1],rot=[0,0,0]) {
  const [x,y,z]=rot, cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
  return new Float32Array([(cy*cz+sy*sx*sz)*s[0],cx*sz*s[0],(-sy*cz+cy*sx*sz)*s[0],0,(-cy*sz+sy*sx*cz)*s[1],cx*cz*s[1],(sy*sz+cy*sx*cz)*s[1],0,sy*cx*s[2],-sx*s[2],cy*cx*s[2],0,...p,1]);
}
export function perspective(fov,aspect,near,far) {const f=1/Math.tan(fov/2),d=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*d,-1,0,0,2*far*near*d,0]);}
export function lookAt(eye,target) {const z=normalize(sub(eye,target)),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((a,v,i)=>a+v*eye[i],0),-y.reduce((a,v,i)=>a+v*eye[i],0),-z.reduce((a,v,i)=>a+v*eye[i],0),1]);}
export class MeshData {
  constructor(){this.v=[];}
  tri(a,b,c,uvs=[[0,0],[1,0],[1,1]],normal=null) {const n=normal||normalize(cross(sub(b,a),sub(c,a)));[a,b,c].forEach((p,i)=>this.v.push(...p,...n,...uvs[i]));}
  quad(a,b,c,d,uv=1){this.tri(a,b,c,[[0,0],[uv,0],[uv,uv]]);this.tri(a,c,d,[[0,0],[uv,uv],[0,uv]]);}
}
export function box() {
  const m=new MeshData(),a=-.5,b=.5;
  m.quad([a,a,b],[b,a,b],[b,b,b],[a,b,b]);m.quad([b,a,a],[a,a,a],[a,b,a],[b,b,a]);
  m.quad([b,a,b],[b,a,a],[b,b,a],[b,b,b]);m.quad([a,a,a],[a,a,b],[a,b,b],[a,b,a]);
  m.quad([a,b,b],[b,b,b],[b,b,a],[a,b,a]);m.quad([a,a,a],[b,a,a],[b,a,b],[a,a,b]);return m;
}
export function cone(top=0,sides=9) {
  const m=new MeshData();
  for(let i=0;i<sides;i++) {let a=i/sides*TAU,b=(i+1)/sides*TAU;let p=[Math.cos(a)*.5,0,Math.sin(a)*.5],q=[Math.cos(b)*.5,0,Math.sin(b)*.5],r=[Math.cos(b)*top,1,Math.sin(b)*top],s=[Math.cos(a)*top,1,Math.sin(a)*top];m.quad(q,p,s,r);m.tri([0,0,0],p,q);if(top)m.tri([0,1,0],r,s);}
  return m;
}
export function sphere(sides=10,rings=7) {
  const m=new MeshData();const p=(x,y)=>[Math.cos(x*TAU)*Math.sin(y*Math.PI)*.5,Math.cos(y*Math.PI)*.5,Math.sin(x*TAU)*Math.sin(y*Math.PI)*.5];
  for(let y=0;y<rings;y++)for(let x=0;x<sides;x++)m.quad(p(x/sides,y/rings),p((x+1)/sides,y/rings),p((x+1)/sides,(y+1)/rings),p(x/sides,(y+1)/rings));return m;
}
export function plane(){const m=new MeshData();m.quad([-.5,0,-.5],[-.5,0,.5],[.5,0,.5],[.5,0,-.5]);return m;}
const vs=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;uniform mat4 uModel,uVP;uniform vec3 uNormalScale;varying vec3 vWorld,vNormal;varying vec2 vUV;void main(){vec4 w=uModel*vec4(aPos,1.);vWorld=w.xyz;vNormal=normalize(mat3(uModel)*(aNormal*uNormalScale));vUV=aUV;gl_Position=uVP*w;}`;
const fs=`precision mediump float;varying vec3 vWorld,vNormal;varying vec2 vUV;uniform sampler2D uTex;uniform vec4 uColor;uniform vec3 uEye,uSun,uFog,uFire;uniform float uDay,uGlow,uTime,uWater,uRim;void main(){vec2 uv=vUV;if(uWater>.5)uv+=vec2(sin(uTime*.4+vWorld.z*.3),cos(uTime*.3+vWorld.x*.4))*.035;vec4 t=texture2D(uTex,uv)*uColor;if(t.a<.02)discard;float d=max(dot(normalize(vNormal),uSun),0.);float hemi=vNormal.y*.19+.55;vec3 lighting=vec3(.46,.57,.62)*(.17+uDay*hemi)+vec3(1.,.86,.61)*d*uDay*.64;float fd=length(vWorld-uFire);lighting+=vec3(1.,.38,.075)*max(0.,1.-fd/10.)*1.1;lighting=mix(lighting,vec3(1.),uGlow);float rim=pow(1.-abs(dot(normalize(vNormal),normalize(uEye-vWorld))),2.);float fireSide=max(dot(normalize(vNormal),normalize(uFire-vWorld)),0.);lighting+=vec3(1.,.66,.30)*rim*fireSide*max(0.,1.-fd/10.)*uRim*1.8;vec3 c=t.rgb*lighting;if(uWater>.5){float wave=pow(max(0.,sin(vWorld.x*3.+uTime*1.7)*sin(vWorld.z*3.4-uTime)),20.);c+=vec3(.8,.9,.75)*wave*.4*uDay;}float fog=1.-exp(-pow(length(vWorld-uEye)*.009,1.65));gl_FragColor=vec4(mix(c,uFog,clamp(fog,0.,.94)),t.a);}`;
export class Renderer {
  constructor(canvas) {
    this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL is unavailable. Enable hardware acceleration to visit the isle.');
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
    this.program=gl.createProgram();gl.attachShader(this.program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(this.program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));gl.useProgram(this.program);
    this.uniforms={};for(const name of ['uModel','uVP','uNormalScale','uTex','uColor','uEye','uSun','uFog','uFire','uDay','uGlow','uTime','uWater','uRim'])this.uniforms[name]=gl.getUniformLocation(this.program,name);
    this.attributes=['aPos','aNormal','aUV'].map(n=>gl.getAttribLocation(this.program,n));this.meshes={};this.textures={};this.currentMesh=null;this.currentTexture=null;
    for(const [n,m] of Object.entries({box:box(),cone:cone(),trunk:cone(.4),sphere:sphere(),plane:plane()}))this.mesh(n,m);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(this.uniforms.uTex,0);
  }
  mesh(name,data){const g=this.gl,b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data.v),g.STATIC_DRAW);this.meshes[name]={buffer:b,count:data.v.length/8};return name;}
  texture(name,canvas){const g=this.gl,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,canvas);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);this.textures[name]=t;}
  begin(eye,target,env) {
    const g=this.gl,dpr=Math.min(devicePixelRatio||1,1.5),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}g.viewport(0,0,w,h);g.clearColor(...env.fog,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    g.uniformMatrix4fv(this.uniforms.uVP,false,multiply(perspective(1.03,w/h,.07,260),lookAt(eye,target)));
    for(const [key,value] of Object.entries({uEye:eye,uSun:env.sun,uFog:env.fog,uFire:env.fire}))g.uniform3fv(this.uniforms[key],value);
    g.uniform1f(this.uniforms.uDay,env.day);g.uniform1f(this.uniforms.uTime,env.time);this.currentMesh=null;this.currentTexture=null;
  }
  draw(mesh,tex,p,s=[1,1,1],color=[1,1,1,1],rot=[0,0,0],glow=0,water=0,parent=null,rim=0) {
    const g=this.gl,m=this.meshes[mesh];if(this.currentMesh!==m){g.bindBuffer(g.ARRAY_BUFFER,m.buffer);this.attributes.forEach((a,i)=>{g.enableVertexAttribArray(a);g.vertexAttribPointer(a,i===2?2:3,g.FLOAT,false,32,i===0?0:i===1?12:24);});this.currentMesh=m;}
    const texture=this.textures[tex]||this.textures.white;if(this.currentTexture!==texture){g.bindTexture(g.TEXTURE_2D,texture);this.currentTexture=texture;}
    let model=transform(p,s,rot);if(parent)model=multiply(parent,model);g.uniform3fv(this.uniforms.uNormalScale,s.map(v=>1/Math.max(v*v,.000001)));g.uniformMatrix4fv(this.uniforms.uModel,false,model);g.uniform4fv(this.uniforms.uColor,color.length===3?[...color,1]:color);g.uniform1f(this.uniforms.uGlow,glow);g.uniform1f(this.uniforms.uWater,water);g.uniform1f(this.uniforms.uRim,rim);g.drawArrays(g.TRIANGLES,0,m.count);
  }
}
