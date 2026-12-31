'use strict';
/* ============================================================
   EMBERLOOT 渲染引擎：WebGL2 实例化体素 → 低分辨率 → 描边/泛光/抖动 → 像素放大
   零依赖。世界坐标 y 向上，1 单位 = 1 格 = PPU 像素
   ============================================================ */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const R = (() => {
  const STRIDE = 20, MAXI = 12000, MAXFX = 4000, MAXL = 24, SHN = 1024, SHR = 17;
  let gl, cv, W = 480, H = 270, scale = 3, PPU = 32, hq = true;
  let pMain, pShadow, pFx, pBright, pBlur, pPost, pBlit;
  let chunks = [], boxGeo, vaoF, bufF, nS = 0, nF = 0; const G3 = [0, 1, 2].map(() => ({ a: new Float32Array(MAXI * 20), n: 0, buf: null, vao: null, cnt: 36 })); // 方块 / 圆柱 / 球
  const fxb = new Float32Array(MAXFX * STRIDE);
  let fMain, tCol, tNor, tDep, fShadow, tSh, fB1, tB1, fB2, tB2, fPost, tPost;
  const lights = new Float32Array(MAXL * 4), lcols = new Float32Array(MAXL * 4); let nL = 0;
  const EL = 40 * Math.PI / 180, C = Math.cos(EL), S = Math.sin(EL), Q = Math.SQRT1_2;
  const F = [-C * Q, -S, -C * Q], RT = [Q, 0, -Q], UP = [-S * Q, C, -S * Q];
  const cam = { x: 0, y: 0, z: 0, sx: 0, sy: 0, zoom: 1 };
  const VP = new Float32Array(16), SP = new Float32Array(16);
  const SL = (() => { const v = [-0.45, 0.85, 0.28], l = hyp(...v); return v.map(a => a / l); })();
  const env = { ambHi: [.2, .22, .3], ambLo: [.08, .07, .12], sun: [.35, .4, .55], fog: [.02, .02, .04], gradeLo: [.92, 1, 1.08], gradeHi: [1.06, 1, .92] };
  let time = 0, vig = 0, vigCol = [1, 0, 0], sat = 1;

  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  const VS_IN = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;
layout(location=2) in vec4 m0;layout(location=3) in vec4 m1;layout(location=4) in vec4 m2;
layout(location=5) in vec4 aC;layout(location=6) in vec4 aM;\n`;
  /* aM.z = 收分：0 不变，0.5 顶部缩小一半，负值顶部变大。特效不使用收分 */
  const mkVS = tp => HEAD + VS_IN + `uniform mat4 uVP;out vec3 vW,vL,vN,vLN,vA;flat out vec4 vC,vM;
void main(){vec3 q=aP,n=aN;vec3 s=vec3(length(vec3(m0.x,m1.x,m2.x)),length(vec3(m0.y,m1.y,m2.y)),length(vec3(m0.z,m1.z,m2.z)));
${tp ? 'q.xz*=1.-aM.z*(aP.y+.5);n.y+=length(aN.xz)*aM.z*.5;' : ''}
vec4 p=vec4(q,1.);vW=vec3(dot(m0,p),dot(m1,p),dot(m2,p));vA=aP;
vL=q*s;vLN=aN;vec3 k=n/max(s*s,vec3(1e-6));vN=normalize(vec3(dot(m0.xyz,k),dot(m1.xyz,k),dot(m2.xyz,k)));vC=aC;vM=aM;
gl_Position=uVP*vec4(vW,1.);}`;
  const VS = mkVS(true), VS_FX = mkVS(false);
  const COMMON = `float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float bayer(vec2 f){ivec2 p=ivec2(f)&3;int a[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(a[p.y*4+p.x])+.5)/16.;}\n`;
  const FS_MAIN = HEAD + COMMON + `in vec3 vW,vL,vN,vLN,vA;flat in vec4 vC,vM;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
uniform vec4 uLP[${MAXL}];uniform vec4 uLC[${MAXL}];uniform int uNL;uniform vec3 uAH,uAL,uSun,uSD,uFog;uniform mat4 uSP;uniform sampler2DShadow uSh;uniform float uT;uniform vec3 uFoc;
void main(){
 vec3 c=vC.rgb;float em=vC.a;int st=int(vM.x+.5);vec3 an=abs(vLN);
 bool wd=(st==1||st==2||st==5||st==8);vec3 p=wd?vW:vL+vM.y;
 vec2 uv=an.y>.5?p.xz:an.x>.5?p.zy:p.xy;vec2 tx=floor(uv*10.+.001);float h=h21(tx+3.7);
 if(st==0){c*=.95+.1*h;}
 else if(st==1){vec2 f=fract(uv);float k=.86+.2*h;if(f.x<.1||f.y<.1)k*=.62;else if(f.x<.2||f.y<.2)k*=1.16;float ch=h21(floor(uv)+.5);
  if(ch>.78){float cr=abs(f.x-.5+sin(floor(f.y*10.)*1.7+ch*40.)*.14);if(cr<.06)k*=.6;}c*=k;}
 else if(st==2){if(an.y>.5){c*=.5+.12*h;}else{float ry=floor(uv.y/.4);vec2 b=vec2(uv.x+mod(ry,2.)*.4,uv.y);vec2 f=vec2(fract(b.x/.8)*.8,fract(b.y/.4)*.4);float bh=h21(vec2(floor(b.x/.8),ry));
  c*=(.78+.34*bh)*(.92+.16*h);if(f.x<.1||f.y<.1)c*=.5;else if(f.y>.3)c*=1.18;c*=mix(.62,1.08,clamp(uv.y/1.4,0.,1.));}}
 else if(st==3){float pl=floor(uv.x*5.);c*=.82+.25*h21(vec2(pl,floor(uv.y*3.)))+.08*h;}
 else if(st==4){c*=.9+.14*h;c+=pow(max(vN.y*.6+vN.x*.3,0.),3.)*.25;}
 else if(st==5){vec2 q=floor(uv*8.)/8.;float n=sin(q.x*2.1+uT*.7)+sin(q.y*2.7-uT*.6)+sin((q.x+q.y)*1.6+uT*.9);n=floor(n*2.)/2.;c*=.62+.24*n+.25*h;em*=.75+.18*n;c=max(c,0.);}
 else if(st==6){c*=.86+.2*h;if(mod(tx.x+tx.y,7.)<1.)c*=1.35;}
 else if(st==8){c*=.72+.4*h;}
 /* 角色材质 10 布 11 金属 12 皮肤/骨 13 毛发 14 皮革 */
 vec3 N=normalize(vN);float rim=0.;
 if(st>=10){float vy=vA.y+.5;vec2 fx=floor(uv*26.);float fh=h21(fx+1.3);float side=1.-step(.5,an.y);
  if(st==10){c*=mix(.7,1.08,smoothstep(0.,.95,vy))*(.95+.08*fh);float w=fract(uv.x*6.5+sin(uv.y*5.)*.18);c*=1.-side*.13*step(w,.24);if(vy<.09&&side>.5)c*=.78;}
  else if(st==11){c*=mix(.66,1.04,smoothstep(0.,1.,vy))*(.97+.05*fh);float sp=pow(max(dot(N,vec3(-.3,.83,.47)),0.),7.);c+=sp*.5*(c+.35);if(vy>.86&&side>.5)c*=1.22;}
  else if(st==12){c*=mix(.8,1.05,smoothstep(0.,.8,vy))*(.98+.03*fh);}
  else if(st==13){float g=h21(floor(vec2(uv.x*22.,uv.y*8.+h21(vec2(floor(uv.x*22.),3.))*4.)));c*=mix(.72,1.04,vy)*(.82+.32*g);}
  else if(st==15){float g=h21(floor(uv*7.)+.7);c*=mix(.62,1.06,smoothstep(0.,1.,vy))*(.84+.24*g)*(.95+.08*fh);if(vy>.88&&side>.5)c*=1.3;if(an.y>.5)c*=1.12;if(h21(floor(uv*13.)+9.)>.94)c*=.55;}
  else{c*=mix(.72,1.05,vy)*(.93+.12*fh);if(side>.5&&(vy<.1||vy>.92))c*=.72;}
  rim=pow(1.-clamp(dot(N,vec3(.5417,.6428,.5417)),0.,1.),3.);}
 c=mix(c,vec3(1.),vM.w);em=max(em,vM.w*.6);
 vec3 a=pow(clamp(c,0.,1.6),vec3(2.2));
 vec4 sp=uSP*vec4(vW+N*.06,1.);vec3 sc=sp.xyz*.5+.5;float sh=1.;
 if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.)sh=texture(uSh,vec3(sc.xy,sc.z-.0015));
 vec3 L=mix(uAL,uAH,N.y*.5+.5)+uSun*max(dot(N,uSD),0.)*sh;
 float by=bayer(gl_FragCoord.xy)-.5;
 for(int i=0;i<uNL;i++){vec3 d=uLP[i].xyz-vW;float ds=length(d);if(ds>uLP[i].w)continue;float at=1.-ds/uLP[i].w;at*=at;
  float nl=dot(N,d/max(ds,.01))*.65+.35;at*=max(nl,0.);at=max(floor(at*9.+by*.9+.5)/9.,0.);L+=uLC[i].rgb*at*mix(1.,.55+.45*sh,uLC[i].a);}
 vec3 col=a*L+a*em*2.2+rim*(uAH*.55+a*.35)*(1.-min(em,1.));
 float fd=length(vW.xz-uFoc.xz);col=mix(col,uFog,clamp((fd-11.)/12.,0.,.85)*(1.-min(em,1.)));
 col=col/(1.+max(max(col.r,col.g),col.b)*.28);
 o0=vec4(pow(col,vec3(1./2.2)),clamp(em*.6,0.,1.));o1=vec4(N*.5+.5,1.);}`;
  const FS_SH = HEAD + 'void main(){}';
  const FS_FX = HEAD + COMMON + `in vec3 vW,vL,vN,vLN,vA;flat in vec4 vC,vM;layout(location=0) out vec4 o0;uniform float uT;
void main(){int st=int(vM.x+.5);vec3 c=vC.rgb;float a=vC.a;vec2 q=vA.xz*2.;float r=length(q);float by=bayer(gl_FragCoord.xy);
 if(st==0){}
 else if(st==2){if(vLN.z<.5)discard;q=vA.xy*2.;r=length(q);a*=max(1.-r,0.);a*=a>0.?1.:0.;a=floor(a*8.+by)/8.;}
 else if(st==4){if(abs(vLN.y)>.5)discard;float t=vA.y+.5;a*=(1.-t)*(1.-t);float s=fract(t*6.-uT*1.4+vM.y);a*=.75+.5*step(.7,s);a=floor(a*8.+by)/8.;}
 else{if(vLN.y<.5)discard;
  if(st==1){if(r>1.)discard;float e=step(.93,r);float f=step(r,vM.y);a*=e*.9+f*.4+.14;}
  else if(st==3){if(r>1.||r<1.-vM.y)discard;a*=smoothstep(1.-vM.y,1.,r);a=floor(a*6.+by)/6.;}
  else if(st==5){float g=atan(q.x,q.y);if(r>1.||abs(g)>vM.y)discard;float t=(g/vM.y)*vM.z*.5+.5;float inr=mix(.97,.66,t*sin(min(t*1.15,1.)*2.2));if(r<inr)discard;a*=t*t*(.25+.75*smoothstep(inr,.98,r));a=floor(a*7.+by*.6)/7.;}
  else if(st==6){if(r>1.)discard;float g=atan(q.y,q.x);float s=sin(g*3.+r*9.-uT*5.);a*=(s>.1?1.:.35)*(1.1-r*.6);if(r>.88)a*=2.;}
  else if(st==7){vec2 b=vA.xz+.5;float e=step(min(b.x,1.-b.x),.06);a*=e*.8+step(b.y,vM.y)*.4+.14;}
  else if(st==8){if(r>1.)discard;float n=h21(floor(vW.xz*5.)+floor(uT*3.));a*=(.35+.65*n)*(1.-r*.5);}
 }
 if(a<=.004)discard;o0=vec4(pow(c,vec3(1.35))*min(a,1.)*.72,a*vM.w*.7);}`;
  const VS_Q = HEAD + 'out vec2 vU;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  const FS_BR = HEAD + 'in vec2 vU;out vec4 o;uniform sampler2D uA;void main(){vec4 c=texture(uA,vU);float l=max(max(c.r,c.g),c.b);o=vec4(c.rgb*(c.a+max(l-.88,0.)*1.5),1.);}';
  const FS_BL = HEAD + 'in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uD;void main(){vec3 c=texture(uA,vU).rgb*.2;float w[4]=float[4](.17,.12,.075,.035);for(int i=0;i<4;i++){vec2 d=uD*(float(i)*1.6+1.2);c+=(texture(uA,vU+d).rgb+texture(uA,vU-d).rgb)*w[i];}o=vec4(c,1.);}';
  const FS_PO = HEAD + COMMON + `in vec2 vU;out vec4 o;uniform sampler2D uA,uN,uDp,uB;uniform vec2 uR;uniform vec4 uV;uniform vec3 uGL,uGH;uniform float uS;
float dp(ivec2 p){return texelFetch(uDp,clamp(p,ivec2(0),ivec2(uR)-1),0).r*120.;}
vec3 nr(ivec2 p){return texelFetch(uN,clamp(p,ivec2(0),ivec2(uR)-1),0).xyz*2.-1.;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(uA,p,0).rgb;float d=dp(p);vec3 n=nr(p);float e=0.,hi=0.;
 ivec2 of[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
 for(int i=0;i<4;i++){float q=dp(p+of[i])-d;if(q>.28)e=1.;else if(abs(q)<.2){vec3 m=nr(p+of[i]);if(dot(n,m)<.75&&dot(n-m,vec3(.2,1.,.3))>0.)hi=1.;}}
 if(e>.5)c*=.34;else if(hi>.5)c=c*1.28+.015;
 c+=texture(uB,vU).rgb*1.15;
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uS*1.12);c*=mix(uGL,uGH,smoothstep(0.,.6,l));
 vec2 v=vU-.5;float vg=dot(v,v);c*=1.-vg*.75;c=mix(c,uV.rgb,uV.a*smoothstep(.12,.5,vg));
 float by=bayer(gl_FragCoord.xy)-.5;c=floor(c*30.+by*.8+.5)/30.;o=vec4(c,1.);}`;
  const FS_BLIT = HEAD + 'in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec4 uK;void main(){o=vec4(texelFetch(uA,ivec2(floor(gl_FragCoord.xy/uK.z+uK.xy)),0).rgb,1.);}';

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  function tex(w, h, ifmt, fmt, type, filt) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filt);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  function fbo(cols, dep) {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    cols.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep, 0);
    gl.drawBuffers(cols.length ? cols.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
    return f;
  }
  function mkVao(geo, buf) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, geo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    gl.bindVertexArray(null); return v;
  }
  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('需要支持 WebGL2 的浏览器');
    pMain = prog(VS, FS_MAIN); pShadow = prog(VS, FS_SH); pFx = prog(VS_FX, FS_FX);
    pBright = prog(VS_Q, FS_BR); pBlur = prog(VS_Q, FS_BL); pPost = prog(VS_Q, FS_PO); pBlit = prog(VS_Q, FS_BLIT);
    const g = [];
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
      const n = [0, 0, 0]; n[ax] = s; const u = (ax + 1) % 3, w = (ax + 2) % 3;
      const q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; if (s < 0) q.reverse();
      for (const [a, b] of q) { const p = [0, 0, 0]; p[ax] = s * .5; p[u] = a * .5; p[w] = b * .5; g.push(...p, ...n); }
    }
    const geo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, geo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    const mkGeo = v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return b; };
    const cy = [], sp = [], NS = 12, NV = 7, ring = i => [Math.cos(i / NS * TAU) * .5, Math.sin(i / NS * TAU) * .5];
    for (let i = 0; i < NS; i++) { const [x0, z0] = ring(i), [x1, z1] = ring(i + 1), v = (x, y, z) => cy.push(x, y, z, x * 2, 0, z * 2); v(x0, -.5, z0); v(x0, .5, z0); v(x1, .5, z1); v(x0, -.5, z0); v(x1, .5, z1); v(x1, -.5, z1); cy.push(0, .5, 0, 0, 1, 0, x1, .5, z1, 0, 1, 0, x0, .5, z0, 0, 1, 0, 0, -.5, 0, 0, -1, 0, x0, -.5, z0, 0, -1, 0, x1, -.5, z1, 0, -1, 0); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NS; i++) { const q = (a, b) => { const f = b / NV * Math.PI, y = -Math.cos(f), k = Math.sin(f), [x, z] = ring(a); return [x * k, y * .5, z * k, x * 2 * k, y, z * 2 * k]; }; const a = q(i, j), b = q(i, j + 1), c = q(i + 1, j + 1), d = q(i + 1, j); sp.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const geos = [geo, mkGeo(cy), mkGeo(sp)]; G3[1].cnt = cy.length / 6; G3[2].cnt = sp.length / 6;
    boxGeo = geo; bufF = gl.createBuffer(); for (const g3 of G3) { g3.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g3.buf); gl.bufferData(gl.ARRAY_BUFFER, g3.a.byteLength, gl.DYNAMIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferData(gl.ARRAY_BUFFER, fxb.byteLength, gl.DYNAMIC_DRAW);
    G3.forEach((g3, i) => { g3.vao = mkVao(geos[i], g3.buf); }); vaoF = mkVao(geo, bufF);
    tSh = tex(SHN, SHN, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    fShadow = fbo([], tSh);
    gl.enable(gl.CULL_FACE); resize();
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), pw = Math.max(64, Math.round(innerWidth * dpr)), ph = Math.max(64, Math.round(innerHeight * dpr));
    cv.width = pw; cv.height = ph;
    const unit = Math.min(ph / 12.8, pw / 13.5); scale = Math.max(1, Math.round(unit / (hq ? 32 : 20))); PPU = Math.max(12, Math.round(unit / scale)); // 每格像素数随窗口微调，视野大小不变
    W = Math.ceil(pw / scale) + 2; H = Math.ceil(ph / scale) + 2;
    for (const t of [tCol, tNor, tDep, tB1, tB2, tPost]) t && gl.deleteTexture(t);
    for (const f of [fMain, fB1, fB2, fPost]) f && gl.deleteFramebuffer(f);
    const c8 = (w, h, f) => tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f);
    tCol = c8(W, H, gl.LINEAR); tNor = c8(W, H, gl.NEAREST);
    tDep = tex(W, H, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    fMain = fbo([tCol, tNor], tDep);
    tB1 = c8(W >> 1, H >> 1, gl.LINEAR); fB1 = fbo([tB1]); tB2 = c8(W >> 1, H >> 1, gl.LINEAR); fB2 = fbo([tB2]);
    tPost = c8(W, H, gl.NEAREST); fPost = fbo([tPost]);
  }

  /* ---------- 矩阵 (3x4 行主序) 池 ---------- */
  const pool = []; let pi = 0;
  const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  function node(M, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy2 = s) {
    const o = pool[pi] || (pool[pi] = new Float32Array(12)); pi++;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const a = (cy * cz + sy * sx * sz) * s, b = (-cy * sz + sy * sx * cz) * sy2, c = sy * cx * s, d = cx * sz * s, e = cx * cz * sy2, f = -sx * s, g = (-sy * cz + cy * sx * sz) * s, h = (sy * sz + cy * sx * cz) * sy2, i = cy * cx * s;
    for (let r = 0; r < 12; r += 4) {
      const m0 = M[r], m1 = M[r + 1], m2 = M[r + 2];
      o[r] = m0 * a + m1 * d + m2 * g; o[r + 1] = m0 * b + m1 * e + m2 * h; o[r + 2] = m0 * c + m1 * f + m2 * i; o[r + 3] = m0 * x + m1 * y + m2 * z + M[r + 3];
    }
    return o;
  }
  function put(A, k, M, x, y, z, sx, sy, sz, col, al, st, p1, p2, fl) {
    let j = k * STRIDE;
    for (let r = 0; r < 12; r += 4) {
      A[j++] = M[r] * sx; A[j++] = M[r + 1] * sy; A[j++] = M[r + 2] * sz; A[j++] = M[r] * x + M[r + 1] * y + M[r + 2] * z + M[r + 3];
    }
    A[j++] = (col >> 16 & 255) / 255; A[j++] = (col >> 8 & 255) / 255; A[j++] = (col & 255) / 255; A[j++] = al;
    A[j++] = st; A[j++] = p1; A[j++] = p2; A[j++] = fl;
  }
  const tintOf = col => { if (api.tint === null) return col; const t = api.tint, k = api.tintK, q = s => Math.round(lerp(col >> s & 255, t >> s & 255, k)); return q(16) << 16 | q(8) << 8 | q(0); };
  const solid3 = i => (M, x, y, z, sx, sy, sz, col, em = 0, st = 0, taper = 0) => { const g3 = G3[i]; if (g3.n < MAXI) put(g3.a, g3.n++, M, x, y, z, sx, sy, sz, tintOf(col), em, st, 0, taper, api.flash); };
  const api = {
    get PPU() { return PPU; }, setHQ(v) { hq = v; }, box: solid3(0), cyl: solid3(1), ball: solid3(2), cam, env, ID, node, RT, UP, F, flash: 0, tint: null,
    init, resize, get W() { return W; }, get H() { return H; }, get scale() { return scale; },
    /* 发光叠加层 */
    fxBox(M, x, y, z, sx, sy, sz, col, a = 1, gl2 = .6) { if (nF < MAXFX) put(fxb, nF++, M, x, y, z, sx, sy, sz, col, a, 0, 0, 0, gl2); },
    flat(st, x, y, z, w, l, yaw, col, a = 1, p1 = 1, p2 = 1, glow = .4) { if (nF < MAXFX) put(fxb, nF++, node(ID, x, y, z, 0, yaw, 0), 0, 0, 0, w, .02, l, col, a, st, p1, p2, glow); },
    beam(x, z, h, w, col, a = 1, ph = 0) { if (nF < MAXFX) put(fxb, nF++, node(ID, x, h / 2, z, 0, .785, 0), 0, 0, 0, w, h, w, col, a, 4, ph, 0, .5); },
    glow(x, y, z, s, col, a = 1) {
      if (nF >= MAXFX) return;
      const o = pool[pi] || (pool[pi] = new Float32Array(12)); pi++;
      for (let i = 0; i < 3; i++) { o[i * 4] = RT[i]; o[i * 4 + 1] = UP[i]; o[i * 4 + 2] = -F[i]; } o[3] = x; o[7] = y; o[11] = z;
      put(fxb, nF++, o, 0, 0, 0, s, s, .02, col, a, 2, 0, 0, .5);
    },
    light(x, y, z, r, col, k = 1, shadowed = 0) {
      if (nL >= MAXL) return; const i = nL++ * 4;
      lights[i] = x; lights[i + 1] = y; lights[i + 2] = z; lights[i + 3] = r;
      lcols[i] = Math.pow((col >> 16 & 255) / 255, 1.6) * k; lcols[i + 1] = Math.pow((col >> 8 & 255) / 255, 1.6) * k; lcols[i + 2] = Math.pow((col & 255) / 255, 1.6) * k; lcols[i + 3] = shadowed;
    },
    get lightRoom() { return MAXL - nL; },
    /* 静态关卡几何：list = [[M|null,x,y,z,sx,sy,sz,col,em,style], ...] */
    setStatic(list) {
      for (const c of chunks) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.buf); } chunks = []; nS = list.length; const by = new Map();
      list.forEach((b, i) => { const M = b[0], x = M ? M[3] : b[1], z = M ? M[11] : b[3], k = Math.floor(x / 16) * 1000 + Math.floor(z / 16); let l = by.get(k); if (!l) by.set(k, l = { x: Math.floor(x / 16) * 16 + 8, z: Math.floor(z / 16) * 16 + 8, i: [] }); l.i.push(i); });
      for (const c of by.values()) { const a = new Float32Array(c.i.length * STRIDE); c.i.forEach((i, n) => { const b = list[i]; put(a, n, b[0] || ID, b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8] || 0, b[9] || 0, (i * .37) % 5, 0, 0); }); const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); chunks.push({ x: c.x, z: c.z, n: c.i.length, buf, vao: mkVao(boxGeo, buf) }); }
    },
    begin(t) { time = t; nF = nL = 0; for (const g3 of G3) g3.n = 0; pi = 0; api.flash = 0; api.tint = null; },
    setVignette(k, col) { vig = k; if (col) vigCol = col; }, setSat(s) { sat = s; },
    lookAt(x, y, z) {
      const a = x * RT[0] + z * RT[2], b = x * UP[0] + y * UP[1] + z * UP[2], c = x * F[0] + y * F[1] + z * F[2];
      const a2 = Math.round(a * PPU) / PPU, b2 = Math.round(b * PPU) / PPU; cam.sx = (a - a2) * PPU; cam.sy = (b - b2) * PPU;
      cam.x = a2 * RT[0] + b2 * UP[0] + c * F[0]; cam.y = b2 * UP[1] + c * F[1]; cam.z = a2 * RT[2] + b2 * UP[2] + c * F[2];
      const sx = 2 * PPU / W, sy = 2 * PPU / H, sz = 1 / 60; const d = v => cam.x * v[0] + cam.y * v[1] + cam.z * v[2];
      VP.set([RT[0] * sx, UP[0] * sy, F[0] * sz, 0, RT[1] * sx, UP[1] * sy, F[1] * sz, 0, RT[2] * sx, UP[2] * sy, F[2] * sz, 0, -d(RT) * sx, -d(UP) * sy, -d(F) * sz, 1]);
    },
    project(x, y, z) { const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z; return [W / 2 + (dx * RT[0] + dz * RT[2]) * PPU - cam.sx - 1, H / 2 - (dx * UP[0] + dy * UP[1] + dz * UP[2]) * PPU + cam.sy - 1]; },
    unproject(px, py) {
      const dpr = cv.width / innerWidth, a = (px * dpr / scale - W / 2 + 1) / PPU, b = -(py * dpr / scale - H / 2 + 1) / PPU;
      const s = -(cam.y + UP[1] * b) / F[1]; return [cam.x + RT[0] * a + UP[0] * b + F[0] * s, cam.z + RT[2] * a + UP[2] * b + F[2] * s];
    },
    stats() { return { nS, nD: G3.map(g => g.n), nF, nL, W, H, scale, PPU }; },
    /* out = {w,h}：只画动态模型，返回画面正中 w×h 的像素，不动屏幕上的画面 */
    render(fx, fz, out) {
      for (const g3 of G3) if (g3.n) { gl.bindBuffer(gl.ARRAY_BUFFER, g3.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, g3.a, 0, g3.n * STRIDE); }
      gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fxb, 0, nF * STRIDE);
      const far = 13 + hyp(W / PPU / 2, H / PPU / 1.286), scene = () => { if (nS && !out) for (const c of chunks) if (hyp(c.x - fx, c.z - fz) < far) { gl.bindVertexArray(c.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, c.n); } for (const g3 of G3) if (g3.n) { gl.bindVertexArray(g3.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, g3.cnt, g3.n); } };
      /* 阴影 */
      const k = SHN / (2 * SHR); const f = SL.map(v => -v); let r = [-f[2], 0, f[0]]; const rl = hyp(...r); r = r.map(v => v / rl);
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const ca = Math.round((fx * r[0] + fz * r[2]) * k) / k, cb = Math.round((fx * u[0] + fz * u[2]) * k) / k, cc = fx * f[0] + fz * f[2], q = 1 / SHR, qz = 1 / 40;
      SP.set([r[0] * q, u[0] * q, f[0] * qz, 0, r[1] * q, u[1] * q, f[1] * qz, 0, r[2] * q, u[2] * q, f[2] * qz, 0, -ca * q, -cb * q, -cc * qz, 1]);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fShadow); gl.viewport(0, 0, SHN, SHN); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pShadow.p); gl.uniformMatrix4fv(pShadow.u.uVP, false, SP); scene();
      /* 主场景 */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fMain); gl.viewport(0, 0, W, H); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.clearColor(...env.fog.map(v => Math.pow(v * .35, 1 / 2.2)), 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pMain.p); const m = pMain.u; gl.uniformMatrix4fv(m.uVP, false, VP); gl.uniformMatrix4fv(m.uSP, false, SP);
      gl.uniform4fv(m.uLP, lights); gl.uniform4fv(m.uLC, lcols); gl.uniform1i(m.uNL, nL); gl.uniform3fv(m.uAH, env.ambHi); gl.uniform3fv(m.uAL, env.ambLo); gl.uniform3fv(m.uSun, env.sun); gl.uniform3fv(m.uSD, SL);
      gl.uniform3fv(m.uFog, env.fog.map(v => v * .35)); gl.uniform1f(m.uT, time); gl.uniform3f(m.uFoc, fx, 0, fz);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tSh); gl.uniform1i(m.uSh, 0); scene();
      /* 特效叠加 */
      if (nF) {
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.useProgram(pFx.p); gl.uniformMatrix4fv(pFx.u.uVP, false, VP); gl.uniform1f(pFx.u.uT, time);
        gl.bindVertexArray(vaoF); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, nF); gl.disable(gl.BLEND); gl.depthMask(true);
      }
      /* 后处理 */
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
      const pass = (P, F2, w, h, tx, un) => { gl.bindFramebuffer(gl.FRAMEBUFFER, F2); gl.viewport(0, 0, w, h); gl.useProgram(P.p); tx.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i); }); un && un(P.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      const bw = W >> 1, bh = H >> 1;
      pass(pBright, fB1, bw, bh, [['uA', tCol]]);
      for (let i = 1; i < 3; i++) { pass(pBlur, fB2, bw, bh, [['uA', tB1]], q => gl.uniform2f(q.uD, i * PPU / 20 / bw, 0)); pass(pBlur, fB1, bw, bh, [['uA', tB2]], q => gl.uniform2f(q.uD, 0, i * PPU / 20 / bh)); }
      pass(pPost, fPost, W, H, [['uA', tCol], ['uN', tNor], ['uDp', tDep], ['uB', tB1]], q => { gl.uniform2f(q.uR, W, H); gl.uniform4f(q.uV, ...vigCol, vig); gl.uniform3fv(q.uGL, env.gradeLo); gl.uniform3fv(q.uGH, env.gradeHi); gl.uniform1f(q.uS, sat); });
      if (out) {
        const w = Math.min(out.w, W), h = Math.min(out.h, H), a = new Uint8Array(w * h * 4), img = new ImageData(w, h), l = w * 4; gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, fPost); gl.readPixels((W - w) >> 1, (H - h) >> 1, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
        for (let y = 0; y < h; y++) img.data.set(a.subarray((h - 1 - y) * l, (h - y) * l), y * l); return img;
      }
      pass(pBlit, null, cv.width, cv.height, [['uA', tPost]], q => gl.uniform4f(q.uK, 1 + cam.sx, 1 + cam.sy, scale, 0));
      gl.activeTexture(gl.TEXTURE0);
    }
  };
  return api;
})();

/* ============================================================ 音频：全部实时合成 ============================================================ */
const Snd = (() => {
  let ac, master, mus, sfx, noiseB, on = true, musOn = true, last = {}, step = 0, nextT = 0, mood = 0, timer;
  function init() {
    if (ac) { ac.state === 'suspended' && ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = on ? .5 : 0; sfx.connect(master); mus = ac.createGain(); mus.gain.value = musOn ? .22 : 0; mus.connect(master);
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + .1; timer = setInterval(seq, 60);
  }
  function tone(f0, f1, d, type = 'square', v = .3, at = 0, out = sfx) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  }
  function noise(d, f, v = .3, q = 1, type = 'lowpass', f1 = f, at = 0, out = sfx) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  const FX = {
    swing: () => noise(.12, 1800, .16, 2, 'bandpass', 500), heavy: () => noise(.22, 900, .26, 2, 'bandpass', 200),
    hit: () => { noise(.07, 2600, .22); tone(rand(170, 220), 70, .08, 'square', .13); }, crit: () => { noise(.1, 4000, .3); tone(420, 90, .14, 'sawtooth', .2); },
    bow: () => { tone(700, 180, .09, 'triangle', .3); noise(.06, 3000, .1); }, gun: () => { noise(.25, 3500, .5, 1, 'lowpass', 200); tone(140, 40, .16, 'square', .3); },
    cast: () => tone(320, 780, .16, 'triangle', .22), zap: () => { noise(.13, 5000, .2, 4, 'bandpass', 1200); tone(1300, 160, .12, 'sawtooth', .13); },
    boom: () => { noise(.45, 1400, .55, 1, 'lowpass', 80); tone(110, 30, .35, 'sine', .5); }, ice: () => { tone(1500, 2400, .13, 'triangle', .13); tone(2100, 900, .2, 'sine', .1, .04); },
    kill: () => { noise(.13, 1100, .22, 1, 'lowpass', 180); tone(200, 50, .13, 'square', .14); }, hurt: () => { tone(230, 70, .22, 'sawtooth', .3); noise(.12, 900, .25); },
    coin: () => { tone(980, 980, .05, 'square', .09); tone(1470, 1470, .12, 'square', .09, .05); }, pick: () => { tone(520, 780, .09, 'square', .12); tone(780, 1040, .1, 'square', .1, .07); },
    heart: () => { tone(400, 600, .12, 'sine', .3); tone(600, 900, .16, 'sine', .25, .09); }, dash: () => noise(.18, 600, .22, 1, 'bandpass', 2400), ui: () => tone(620, 760, .05, 'square', .09), no: () => tone(180, 120, .14, 'square', .14),
    drop2: () => [660, 880].forEach((f, i) => tone(f, f, .16, 'triangle', .2, i * .08)), drop3: () => [523, 784, 1046].forEach((f, i) => tone(f, f, .24, 'triangle', .24, i * .09)),
    drop4: () => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { tone(f, f, .5, 'triangle', .26, i * .08); tone(f / 2, f / 2, .4, 'square', .06, i * .08); }); tone(60, 40, .8, 'sine', .5); },
    level: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, .22, 'square', .14, i * .07)), chest: () => { noise(.15, 700, .3); [440, 554, 659, 880].forEach((f, i) => tone(f, f, .16, 'triangle', .2, .1 + i * .06)); },
    forge: () => { [0, .16, .32].forEach(t => { tone(1900, 1500, .2, 'triangle', .22, t); noise(.05, 5000, .3, 1, 'highpass', 5000, t); }); }, portal: () => { tone(120, 700, .8, 'sine', .3); noise(.8, 300, .2, 3, 'bandpass', 2500); },
    boss: () => { tone(70, 35, 1.4, 'sawtooth', .4); noise(1.2, 500, .3, 1, 'lowpass', 60); }, die: () => [440, 392, 330, 220].forEach((f, i) => tone(f, f * .96, .4, 'triangle', .28, i * .22)),
    fuse: () => { tone(200, 1200, .6, 'sawtooth', .13); [784, 988, 1318].forEach((f, i) => tone(f, f, .3, 'triangle', .22, .55 + i * .08)); },
  };
  /* 小调随机琶音 + 低音，Boss 战加鼓点 */
  let SC = [0, 3, 5, 7, 10, 12, 15], lead = 'triangle'; const ROOT = [0, 0, -4, -4, 3, 3, -2, -2];
  function seq() {
    if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime - 1) nextT = ac.currentTime;
    while (nextT < ac.currentTime + .15) {
      const at = nextT - ac.currentTime, bar = Math.floor(step / 16) % 8, root = 110 * Math.pow(2, ROOT[bar] / 12), s16 = step % 16, n = k => root * Math.pow(2, k / 12), boss = mood === 2;
      if (musOn) {
        if (s16 === 0) { tone(root / 2, root / 2, 2.2, 'triangle', .5, at, mus); tone(n(7), n(7), 2, 'sine', .12, at, mus); }
        if (boss ? s16 % 2 === 0 : [0, 3, 6, 10, 12].includes(s16) && Math.random() < (mood ? .8 : .6)) { const f = n(SC[(step * 5 + bar * 3) % 7]) * (boss ? 1 : 2); tone(f, f, .35, boss ? 'square' : lead, boss ? .1 : lead === 'sawtooth' ? .07 : .22, at, mus); }
        if (mood && (s16 === 0 || s16 === 8 || boss && s16 === 6)) tone(110, 38, .16, 'sine', .8, at, mus);
        if (mood && s16 % 4 === 2) noise(.04, 6000, boss ? .22 : .1, 1, 'highpass', 6000, at, mus);
        if (boss && (s16 === 4 || s16 === 12)) noise(.13, 2200, .4, 1, 'bandpass', 900, at, mus);
      }
      nextT += boss ? .115 : .15; step++;
    }
  }
  return {
    init, play(n, gap = .04) { if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime; if (last[n] && t - last[n] < gap) return; last[n] = t; FX[n] && FX[n](); }, mood(m) { mood = m; }, theme(w) { SC = w === 'xian' ? [0, 2, 4, 7, 9, 12, 14] : w === 'cyber' ? [0, 3, 7, 10, 12, 14, 15] : [0, 3, 5, 7, 10, 12, 15]; lead = w === 'cyber' ? 'sawtooth' : 'triangle'; },
    toggle(k, v) { if (k === 'sfx') { on = v; sfx && (sfx.gain.value = v ? .5 : 0); } else { musOn = v; mus && (mus.gain.value = v ? .22 : 0); } }
  };
})();
