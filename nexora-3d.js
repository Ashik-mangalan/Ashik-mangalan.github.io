/* NEXORA 3D engine: real WebGL (no libraries). Procedural, resolution-independent planets, atom and shapes.
   Falls back to the old 2D versions if WebGL is unavailable. */
(function () {
  'use strict';
  if (typeof LAB === 'undefined' || typeof E !== 'function') return;
  var OLD = { s3: LAB.s3, at: LAB.at, sh: LAB.sh };

  /* ---------- math ---------- */
  function mul(a, b) { var o = new Float32Array(16), i, j, k, s; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { s = 0; for (k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s } return o }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
  function look(e, c, u) { var z = nrm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = nrm(crs(u, z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) }
  /* model: translate * Rz(tilt) * Ry(spin) * scale */
  function model(p, s, spin, tilt) {
    var c = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0);
    return new Float32Array([ct * c * s, st * c * s, -sn * s, 0, -st * s, ct * s, 0, 0, ct * sn * s, st * sn * s, c * s, 0, p[0], p[1], p[2], 1]);
  }
  function basis(p, x, y, z) { return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]) }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v }

  /* ---------- shaders ---------- */
  var PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var NOISE = 'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
    'float fbm(vec3 p,float oct){float a=.5,s=0.;for(int i=0;i<8;i++){if(float(i)>=oct)break;s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}\n' +
    'float crat(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=vec3(h3(i+g),h3(i+g+7.1),h3(i+g+13.3));d=min(d,length(g+o-f));}return d;}\n';

  var VS_PL = 'attribute vec3 aP;uniform mat4 uVP,uM;varying vec3 vP,vN,vW;void main(){vP=aP;vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*aP;gl_Position=uVP*w;}';
  var FS_PL = PREC + NOISE +
    'varying vec3 vP,vN,vW;uniform vec3 uCam,uSun,uAtm,uC1,uC2,uC3,uTint;uniform vec4 uSpot;uniform vec3 uSpotCol;uniform float uType,uTime,uAtmK,uBands,uWarp,uOct,uSpec,uAmb,uEmis;\n' +
    'float hgt(vec3 p,float t){if(t<1.5){float c=crat(p*5.);float c2=crat(p*13.);return fbm(p*6.,4.)*.35-(1.-smoothstep(0.,.3,c))*.5+smoothstep(.27,.33,c)*(1.-smoothstep(.33,.45,c))*.15-(1.-smoothstep(0.,.3,c2))*.18;}return fbm(p*7.,4.)*.4;}\n' +
    'void main(){vec3 p=normalize(vP);vec3 N=normalize(vN);vec3 L=normalize(uSun-vW);vec3 V=normalize(uCam-vW);float mu=clamp(dot(N,V),0.,1.);vec3 alb=vec3(.5);float spec=0.,rough=0.;vec3 col;\n' +
    'if(uType>6.5&&uType<7.5){float t=uTime*.08;float n1=fbm(p*3.+vec3(t,0.,t*.6),5.);float n2=fbm(p*8.-vec3(0.,t*2.,0.)+n1*2.,5.);float cells=smoothstep(.35,.8,n2);vec3 c=mix(vec3(.75,.18,.02),vec3(1.,.55,.08),smoothstep(.2,.7,n1*.5+n2*.6));c=mix(c,vec3(1.,.95,.7),cells*.55);float sp=smoothstep(.62,.7,fbm(p*2.+5.,4.));c*=1.-sp*.55;c*=.5+.8*pow(mu,.6);gl_FragColor=vec4(c*1.45,1.);return;}\n' +
    'if(uType>7.5){vec3 T=uTint;float nd=max(dot(N,L),0.);vec3 H=normalize(L+V);float sp=pow(max(dot(N,H),0.),60.);col=T*(.12+nd*.95)+vec3(sp*.9)+T*pow(1.-mu,2.5)*.6+T*uEmis;gl_FragColor=vec4(col,1.);return;}\n' +
    'float oct=uOct;float h0=0.;vec3 Np=N;\n' +
    'if(uType<1.5){float e=.004;float hc=hgt(p,uType);float hx=hgt(normalize(p+vec3(e,0,0)),uType),hy=hgt(normalize(p+vec3(0,e,0)),uType),hz=hgt(normalize(p+vec3(0,0,e)),uType);vec3 g=vec3(hx-hc,hy-hc,hz-hc)/e;g-=p*dot(g,p);vec3 gw=mat3(1.)*g;Np=normalize(N-gw*.0035*uAmb);h0=hc;float base=fbm(p*3.5,5.);alb=uC1*(.55+.7*base)*(.8+.4*smoothstep(-.2,.3,h0));if(uType>.5)alb*=1.;else alb=mix(alb,uC2,smoothstep(.55,.7,fbm(p*1.3+4.,4.))*.9);}\n' +
    'else if(uType<2.5){vec3 q=p*2.2;float w=fbm(q+vec3(fbm(q*1.5,4.))*2.2+vec3(uTime*.01),6.);alb=mix(uC1,uC2,smoothstep(.25,.8,w));alb=mix(alb,uC3,smoothstep(.55,.9,fbm(q*3.,4.))*.5);}\n' +
    'else if(uType<3.5){vec3 q=p;float h=fbm(q*3.+1.,6.);alb=mix(uC1,uC2,smoothstep(.35,.65,h));alb=mix(alb,uC3,smoothstep(.5,.75,fbm(q*9.,5.))*.5);float cap=smoothstep(.86,.93,abs(p.y)+(fbm(q*6.,3.)-.5)*.1);alb=mix(alb,vec3(.92,.95,1.),cap);vec3 e=vec3(.005,0.,0.);float hc=fbm(q*14.,4.),hx=fbm((q+e.xyy)*14.,4.),hy=fbm((q+e.yxy)*14.,4.),hz=fbm((q+e.yyx)*14.,4.);vec3 g=vec3(hx-hc,hy-hc,hz-hc)/.005;g-=p*dot(g,p);Np=normalize(N-g*.004);}\n' +
    'else if(uType<4.5){float y=p.y;float w=fbm(vec3(p.x*3.,y*7.,p.z*3.)+vec3(uTime*.01),5.);float b=.5+.5*sin(y*uBands+w*uWarp);float st=fbm(vec3(p.x*1.5,y*24.,p.z*1.5),5.);alb=mix(uC1,uC2,b);alb=mix(alb,uC3,smoothstep(.45,.8,st)*.55);\n' +
    '  float lon=atan(p.z,p.x);float dl=mod(lon-uSpot.x+3.14159,6.28318)-3.14159;float dy=y-uSpot.y;float e2=(dl*dl)/(uSpot.z*uSpot.z*4.)+(dy*dy)/(uSpot.z*uSpot.z*.5);float sw=fbm(vec3(dl*6.,dy*14.,0.)+vec3(uTime*.03),4.);float sm=smoothstep(1.,.35,e2+sw*.5)*uSpot.w;alb=mix(alb,uSpotCol,sm);}\n' +
    'else{float y=p.y;float w=fbm(vec3(p.x*2.,y*5.,p.z*2.),4.);float b=.5+.5*sin(y*uBands+w*uWarp);alb=mix(uC1,uC2,b);alb=mix(alb,uC3,smoothstep(.5,.85,fbm(vec3(p.x*1.5,y*16.,p.z*1.5),4.))*.4);\n' +
    '  float lon=atan(p.z,p.x);float dl=mod(lon-uSpot.x+3.14159,6.28318)-3.14159;float dy=y-uSpot.y;float e2=(dl*dl)/(uSpot.z*uSpot.z*4.)+(dy*dy)/(uSpot.z*uSpot.z*.6);alb=mix(alb,uSpotCol,smoothstep(1.,.3,e2)*uSpot.w);}\n' +
    'float ndl;vec3 Nu=Np;\n' +
    'if(uType<0.){}\n' +
    'ndl=dot(Nu,L);float d=max((ndl+.04)/1.04,0.);\n' +
    'vec3 sun=vec3(1.,.97,.92);col=alb*(d*1.3*sun+vec3(.035,.04,.055));\n' +
    'if(uType>5.5&&uType<6.5){}\n' +
    'float ter=smoothstep(-.25,.35,dot(N,L));col+=uAtm*pow(1.-mu,3.2)*uAtmK*(.12+.88*ter);\n' +
    'gl_FragColor=vec4(col,1.);}';
  /* earth (type 9) */
  var FS_EARTH = PREC + NOISE +
    'varying vec3 vP,vN,vW;uniform vec3 uCam,uSun;uniform float uTime,uOct;\n' +
    'void main(){vec3 p=normalize(vP);vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(uCam-vW);float mu=clamp(dot(N,V),0.,1.);\n' +
    'float h=fbm(p*2.2+vec3(3.),6.);float land=smoothstep(.5,.512,h);\n' +
    'vec3 deep=mix(vec3(.005,.04,.16),vec3(.015,.16,.36),smoothstep(.2,.5,h));vec3 ocean=mix(deep,vec3(.09,.46,.55),smoothstep(.44,.5,h));\n' +
    'float e=(h-.5)*2.;float lat=abs(p.y);vec3 veg=mix(vec3(.1,.28,.06),vec3(.3,.27,.12),fbm(p*6.,4.));float dz=smoothstep(.5,.62,fbm(p*3.+8.,4.))*(1.-smoothstep(.3,.7,lat));veg=mix(veg,vec3(.66,.5,.28),dz);veg=mix(veg,vec3(.5,.45,.4),smoothstep(.3,.6,e)*.7);veg=mix(veg,vec3(.93),smoothstep(.62,.85,e));\n' +
    'float ice=smoothstep(.83,.9,lat+(fbm(p*5.,3.)-.5)*.14);vec3 alb=mix(ocean,veg,land);alb=mix(alb,vec3(.95,.97,1.),ice);\n' +
    'float a=uTime*.025;vec3 pc=vec3(p.x*cos(a)-p.z*sin(a),p.y,p.x*sin(a)+p.z*cos(a));float c=fbm(pc*3.+vec3(11.),uOct);float cl=smoothstep(.5,.78,c);\n' +
    'float nd=dot(N,L);float d=max((nd+.04)/1.04,0.);float sp=0.;vec3 H=normalize(L+V);sp=pow(max(dot(N,H),0.),260.)*(1.-land)*(1.-ice)*(1.-cl)*.9;\n' +
    'alb=mix(alb,vec3(1.),cl*.92);vec3 col=alb*(d*1.3+vec3(.008,.01,.02))+vec3(1.,.95,.85)*sp*d;\n' +
    'float night=1.-smoothstep(-.12,.08,nd);float lights=smoothstep(.6,.7,fbm(p*16.,3.))*smoothstep(.55,.7,fbm(p*3.+vec3(5.),3.))*land*(1.-ice)*(1.-cl);col+=vec3(1.,.72,.3)*lights*night*1.4;\n' +
    'float ter=smoothstep(-.3,.4,nd);float fr=pow(1.-mu,3.);col+=vec3(.25,.55,1.)*fr*(.15+1.1*ter)*1.15;col+=vec3(1.,.5,.25)*pow(1.-mu,5.)*smoothstep(-.1,.15,nd)*(1.-smoothstep(.15,.4,nd))*.5;gl_FragColor=vec4(col,1.);}';

  var VS_RING = 'attribute vec3 aP;uniform mat4 uVP,uM;varying vec3 vW;varying float vT;void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vT=(length(aP.xz)-1.25)/1.1;gl_Position=uVP*w;}';
  var FS_RING = PREC + NOISE + 'varying vec3 vW;varying float vT;uniform vec3 uSun,uPC,uCam;uniform float uPR,uAx;\n' +
    'void main(){float t=vT;float b=fbm(vec3(t*26.,1.,3.),4.);float fine=n3(vec3(t*110.,2.,5.));float dens=.5+.7*b;dens*=.82+.3*fine;\n' +
    'dens*=1.-.9*smoothstep(.0,.04,t)*0.+0.;float edge=smoothstep(0.,.04,t)*(1.-smoothstep(.95,1.,t));float gap=1.-.93*smoothstep(.015,.0,abs(t-.62)-.012);float gap2=1.-.6*smoothstep(.01,.0,abs(t-.88)-.006);float inner=.55+.45*smoothstep(.0,.25,t);\n' +
    'float a=clamp(dens,0.,1.)*edge*gap*gap2*inner;vec3 col=mix(vec3(.78,.68,.5),vec3(.93,.86,.7),b)*(.8+.35*fine);\n' +
    'vec3 L=normalize(uSun-vW);vec3 rel=uPC-vW;float tt=dot(rel,L);float lit=1.;if(tt>0.){float dd=length(rel-L*tt);lit=smoothstep(uPR*.97,uPR*1.06,dd);}\n' +
    'col*=.12+.95*lit;gl_FragColor=vec4(col,a*.95);}';

  var VS_SPR = 'attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uC,uR,uU;uniform float uS;varying vec2 vQ;void main(){vQ=aQ;vec3 w=uC+(uR*aQ.x+uU*aQ.y)*uS;gl_Position=uVP*vec4(w,1.);}';
  var FS_SPR = PREC + 'varying vec2 vQ;uniform vec4 uCol;uniform float uPow;uniform float uTime,uRay;' +
    'void main(){float d=length(vQ);if(d>1.)discard;float a=pow(1.-d,uPow);float ang=atan(vQ.y,vQ.x);float ray=1.+uRay*(.5*sin(ang*9.+uTime*.6)+.5*sin(ang*17.-uTime*.9));a*=mix(1.,ray,smoothstep(.0,.7,1.-d));gl_FragColor=vec4(uCol.rgb*a*uCol.a,1.);}';
  var VS_FLAT = 'attribute vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}';
  var FS_FLAT = PREC + 'uniform vec4 uCol;void main(){gl_FragColor=uCol;}';
  var VS_FACE = 'attribute vec3 aP,aN;uniform mat4 uVP;varying vec3 vN,vW;void main(){vN=aN;vW=aP;gl_Position=uVP*vec4(aP,1.);}';
  var FS_FACE = PREC + 'varying vec3 vN,vW;uniform vec3 uCam,uCol;uniform float uA;void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);float f=abs(dot(N,V));vec3 L=normalize(vec3(.4,.8,.5));float d=.35+.65*abs(dot(N,L));vec3 c=uCol*d+vec3(.35,.6,1.)*pow(1.-f,2.)*.6;gl_FragColor=vec4(c,uA*(.55+.45*(1.-f)));}';
  var VS_BG = 'attribute vec2 aQ;varying vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,.9999,1.);}';
  var FS_BG = PREC + 'varying vec2 vQ;uniform sampler2D uTex;uniform vec3 uR,uU,uF;uniform float uTan,uAsp;void main(){vec3 d=normalize(uF+uR*vQ.x*uAsp*uTan+uU*vQ.y*uTan);float u=atan(d.z,d.x)/6.28318+.5;float v=acos(clamp(d.y,-1.,1.))/3.14159;gl_FragColor=vec4(texture2D(uTex,vec2(u,v)).rgb,1.);}';
  var VS_STAR = 'attribute vec3 aP;attribute vec2 aS;uniform mat4 uVP;uniform float uPx,uTime;varying float vB;varying vec3 vC;void main(){gl_Position=uVP*vec4(aP,1.);float tw=.75+.25*sin(uTime*(1.+aS.y*3.)+aS.y*40.);vB=tw;vC=mix(vec3(.7,.8,1.),vec3(1.,.9,.7),fract(aS.y*7.3));gl_PointSize=aS.x*uPx;}';
  var FS_STAR = PREC + 'varying float vB;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,1.6);gl_FragColor=vec4(vC*a*vB,1.);}';

  var VS_BELT = 'attribute vec3 aP;attribute vec2 aS;uniform mat4 uVP;uniform float uT,uRot,uSc,uMax;varying float vB;void main(){float r=length(aP.xz);float a=uRot*uT*9./pow(max(r,1.),1.5);float c=cos(a),s=sin(a);vec3 p=vec3(aP.x*c-aP.z*s,aP.y,aP.x*s+aP.z*c);gl_Position=uVP*vec4(p,1.);vB=aS.y;gl_PointSize=clamp(aS.x*uSc/max(gl_Position.w,.1),1.2,uMax);}';
  var FS_BELT = PREC + 'varying float vB;uniform vec3 uCol;uniform float uA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=smoothstep(1.,.45,d);gl_FragColor=vec4(uCol*(.32+.4*vB),a*uA);}';
  /* ---------- engine ---------- */
  function Engine(stage) {
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;background:#02030a;border-radius:0';
    var gl = cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl', { antialias: true });
    if (!gl) return null;
    this.gl = gl; this.cv = cv; this.progs = {}; this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    stage.appendChild(cv);
    var self = this;
    this.sphere = this.mkSphere(110, 160);
    this.circle = this.mkCircle(160);
    this.cyl = this.mkCyl(14);
    this.quad = this.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.ring = this.mkRing(200);
    this.prog('pl', VS_PL, FS_PL); this.prog('earth', VS_PL, FS_EARTH); this.prog('ring', VS_RING, FS_RING); this.prog('spr', VS_SPR, FS_SPR);
    this.prog('flat', VS_FLAT, FS_FLAT); this.prog('face', VS_FACE, FS_FACE); this.prog('bg', VS_BG, FS_BG); this.prog('star', VS_STAR, FS_STAR); this.prog('belt', VS_BELT, FS_BELT);
    this.ok = true;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.lost = true });
    return this;
  }
  var EP = Engine.prototype;
  EP.buf = function (arr, idx) { var gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(idx ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b); gl.bufferData(idx ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b };
  EP.mkSphere = function (la, lo) {
    var v = [], ix = [], i, j, th, ph;
    for (i = 0; i <= la; i++) { th = i / la * Math.PI; for (j = 0; j <= lo; j++) { ph = j / lo * 2 * Math.PI; v.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)) } }
    for (i = 0; i < la; i++) for (j = 0; j < lo; j++) { var a = i * (lo + 1) + j, b = a + lo + 1; ix.push(a, b, a + 1, b, b + 1, a + 1) }
    return { vb: this.buf(new Float32Array(v)), ib: this.buf(new Uint16Array(ix), true), n: ix.length };
  };
  EP.mkCircle = function (n) { var v = [], i; for (i = 0; i < n; i++) { var a = i / n * 2 * Math.PI; v.push(Math.cos(a), 0, Math.sin(a)) } return { vb: this.buf(new Float32Array(v)), n: n } };
  EP.mkCyl = function (n) { var v = [], ix = [], i; for (i = 0; i <= n; i++) { var a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); v.push(c, 0, s, c, 1, s) } for (i = 0; i < n; i++) { var k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } return { vb: this.buf(new Float32Array(v)), ib: this.buf(new Uint16Array(ix), true), n: ix.length } };
  EP.mkRing = function (n) { var v = [], ix = [], i; for (i = 0; i <= n; i++) { var a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); v.push(c * 1.25, 0, s * 1.25, c * 2.35, 0, s * 2.35) } for (i = 0; i < n; i++) { var k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } return { vb: this.buf(new Float32Array(v)), ib: this.buf(new Uint16Array(ix), true), n: ix.length } };
  EP.prog = function (name, vs, fs) {
    var gl = this.gl;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('NX3D shader', name, gl.getShaderInfoLog(o)); return null } return o }
    var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); if (!a || !b) { this.progs[name] = null; return }
    var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('NX3D link', name, gl.getProgramInfoLog(p)); this.progs[name] = null; return }
    this.progs[name] = { p: p, u: {}, a: {} };
  };
  EP.use = function (name) { var P = this.progs[name]; this.cur = P; if (P) this.gl.useProgram(P.p); return P };
  EP.U = function (n, v, w, x, y) {
    var gl = this.gl, P = this.cur; if (!P) return; var l = P.u[n]; if (l === undefined) l = P.u[n] = gl.getUniformLocation(P.p, n); if (l === null) return;
    if (n === 'uTex') gl.uniform1i(l, v);
    else if (v && v.length === 16) gl.uniformMatrix4fv(l, false, v);
    else if (typeof v === 'number' && w === undefined) gl.uniform1f(l, v);
    else if (typeof v === 'number' && x === undefined) gl.uniform2f(l, v, w);
    else if (typeof v === 'number' && y === undefined) gl.uniform3f(l, v, w, x);
    else if (typeof v === 'number') gl.uniform4f(l, v, w, x, y);
    else if (v && v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else if (v && v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
  };
  EP.attr = function (n, size, buf, stride, off) { var gl = this.gl, P = this.cur, l = P.a[n]; if (l === undefined) l = P.a[n] = gl.getAttribLocation(P.p, n); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride || 0, off || 0) };
  EP.mode = function (m) {
    var gl = this.gl;
    if (m === 'opaque') { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true) }
    else if (m === 'alpha') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthMask(false) }
    else if (m === 'add') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false) }
    else if (m === 'addnd') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false) }
    else if (m === 'bg') { gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false) }
  };
  EP.resize = function () {
    var w = Math.max(2, Math.round(this.cv.clientWidth * this.dpr)), h = Math.max(2, Math.round(this.cv.clientHeight * this.dpr));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h } this.w = w; this.h = h; this.asp = w / h; this.gl.viewport(0, 0, w, h);
  };
  EP.drawSphere = function (prog, M) { var gl = this.gl; this.U('uM', M); this.attr('aP', 3, this.sphere.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.sphere.ib); gl.drawElements(gl.TRIANGLES, this.sphere.n, gl.UNSIGNED_SHORT, 0) };
  EP.drawCircle = function (M, col) { var gl = this.gl; this.use('flat'); this.U('uVP', this.VP); this.U('uM', M); this.U('uCol', col); this.attr('aP', 3, this.circle.vb); gl.drawArrays(gl.LINE_LOOP, 0, this.circle.n) };
  EP.drawCyl = function (a, b, r, col) {
    var gl = this.gl, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1e-6, y = [d[0], d[1], d[2]], u = nrm(d), t = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = nrm(crs(t, u)), z = crs(u, x);
    this.use('flat'); this.U('uVP', this.VP); this.U('uM', basis(a, [x[0] * r, x[1] * r, x[2] * r], y, [z[0] * r, z[1] * r, z[2] * r])); this.U('uCol', col);
    this.attr('aP', 3, this.cyl.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.cyl.ib); gl.drawElements(gl.TRIANGLES, this.cyl.n, gl.UNSIGNED_SHORT, 0);
  };
  EP.drawSprite = function (c, size, col, pw, ray, time) {
    var gl = this.gl; this.use('spr'); this.U('uVP', this.VP); this.U('uC', c[0], c[1], c[2]); this.U('uR', this.cr[0], this.cr[1], this.cr[2]); this.U('uU', this.cu[0], this.cu[1], this.cu[2]);
    this.U('uS', size); this.U('uCol', col); this.U('uPow', pw); this.U('uRay', ray || 0); this.U('uTime', time || 0);
    this.attr('aQ', 2, this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  /* camera: orbit around target */
  EP.camera = function (cam) {
    var dm = cam.dist * (this.asp < 1 ? Math.min(2.2, .85 / this.asp) : 1), cp = Math.cos(cam.pitch), eye = [cam.tx + dm * cp * Math.sin(cam.yaw), cam.ty + dm * Math.sin(cam.pitch), cam.tz + dm * cp * Math.cos(cam.yaw)];
    this.eye = eye; var tg = [cam.tx, cam.ty, cam.tz], f = nrm([tg[0] - eye[0], tg[1] - eye[1], tg[2] - eye[2]]), r = nrm(crs(f, [0, 1, 0])), u = crs(r, f);
    this.cf = f; this.cr = r; this.cu = u; this.fov = 0.78;
    this.V = look(eye, tg, [0, 1, 0]); this.Pm = persp(this.fov, this.asp, Math.max(.05, dm * .004), 2500); this.VP = mul(this.Pm, this.V);
    this.VPs = mul(this.Pm, look([0, 0, 0], f, [0, 1, 0]));
  };
  EP.project = function (p) { var m = this.VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0) return null; return [(x / w * .5 + .5) * this.cv.clientWidth, (1 - (y / w * .5 + .5)) * this.cv.clientHeight, w] };

  /* background (nebula texture + stars) */
  function nh(x, y, z) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  function vn(x, y, z) { var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    function L(a, b, t) { return a + (b - a) * t }
    return L(L(L(nh(ix, iy, iz), nh(ix + 1, iy, iz), fx), L(nh(ix, iy + 1, iz), nh(ix + 1, iy + 1, iz), fx), fy), L(L(nh(ix, iy, iz + 1), nh(ix + 1, iy, iz + 1), fx), L(nh(ix, iy + 1, iz + 1), nh(ix + 1, iy + 1, iz + 1), fx), fy), fz) }
  function fb(x, y, z, o) { var s = 0, a = .5; for (var i = 0; i < o; i++) { s += a * vn(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; a *= .5 } return s }
  EP.initBg = function (variant) {
    var gl = this.gl, W = 512, Ht = 256, d = new Uint8Array(W * Ht * 3), x, y, hue = variant || 0;
    for (y = 0; y < Ht; y++) for (x = 0; x < W; x++) {
      var lat = Math.PI / 2 - Math.PI * (y + .5) / Ht, lon = 2 * Math.PI * (x + .5) / W, px = Math.cos(lat) * Math.cos(lon) * 2.2, py = Math.sin(lat) * 2.2, pz = Math.cos(lat) * Math.sin(lon) * 2.2;
      var n1 = fb(px, py, pz, 4), n2 = fb(px * 1.7 + 5, py * 1.7, pz * 1.7, 4), n3 = fb(px * .8 + 9, py * .8 + 2, pz * .8, 3);
      var a = clamp((n1 - .42) * 2.2, 0, 1), b = clamp((n2 - .45) * 2.4, 0, 1), c = clamp((n3 - .5) * 2.5, 0, 1);
      var r = 2 + 40 * a * (hue ? .5 : 1) + 20 * b + 8 * c, g = 3 + 14 * a + 38 * b + 18 * c * (hue ? 1.5 : .6), bl = 8 + 62 * a + 70 * b + 30 * c;
      var i = (y * W + x) * 3; d[i] = clamp(r, 0, 255); d[i + 1] = clamp(g, 0, 255); d[i + 2] = clamp(bl, 0, 255);
    }
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, W, Ht, 0, gl.RGB, gl.UNSIGNED_BYTE, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.bgTex = t;
    var st = [], i2; for (i2 = 0; i2 < 2600; i2++) { var u = Math.random() * 2 - 1, th = Math.random() * 6.2832, s = Math.sqrt(1 - u * u), big = Math.random() < .06; st.push(Math.cos(th) * s * 900, u * 900, Math.sin(th) * s * 900, big ? 3.2 + Math.random() * 2 : 1 + Math.random() * 1.6, Math.random()) }
    this.starB = this.buf(new Float32Array(st)); this.starN = 2600;
  };
  EP.drawBg = function (time) {
    var gl = this.gl; this.mode('bg');
    if (this.bgTex && this.progs.bg) { this.use('bg'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bgTex); this.U('uTex', 0); this.U('uR', this.cr[0], this.cr[1], this.cr[2]); this.U('uU', this.cu[0], this.cu[1], this.cu[2]); this.U('uF', this.cf[0], this.cf[1], this.cf[2]); this.U('uTan', Math.tan(this.fov / 2)); this.U('uAsp', this.asp); this.attr('aQ', 2, this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    if (this.starB && this.progs.star) { this.mode('addnd'); this.use('star'); this.U('uVP', this.VPs); this.U('uPx', this.dpr); this.U('uTime', time); this.attr('aP', 3, this.starB, 20, 0); this.attr('aS', 2, this.starB, 20, 12); gl.drawArrays(gl.POINTS, 0, this.starN) }
  };

  /* ---------- gestures ---------- */
  function gestures(cv, cam, o) {
    var ptrs = {}, last = 0, moved = 0, t0 = 0, sx = 0, sy = 0;
    function cnt() { return Object.keys(ptrs).length }
    function dist() { var k = Object.keys(ptrs); if (k.length < 2) return 0; return Math.hypot(ptrs[k[0]].x - ptrs[k[1]].x, ptrs[k[0]].y - ptrs[k[1]].y) }
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; if (cnt() === 1) { moved = 0; t0 = Date.now(); sx = e.clientX; sy = e.clientY } last = dist(); if (o.onDrag) o.onDrag(true) });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (cnt() === 1) { moved += Math.abs(dx) + Math.abs(dy); cam.yaw -= dx * .0065; cam.pitch = clamp(cam.pitch + dy * .0065, -1.45, 1.45) }
      else if (cnt() === 2) { var d = dist(); if (last > 0) { cam.dist = clamp(cam.dist * last / d, cam.min, cam.max); moved += 99 } last = d }
    });
    function up(e) { if (!ptrs[e.pointerId]) return; delete ptrs[e.pointerId]; last = dist(); if (cnt() === 0) { if (o.onDrag) o.onDrag(false); if (moved < 8 && Date.now() - t0 < 400 && o.tap) { var r = cv.getBoundingClientRect(); o.tap(sx - r.left, sy - r.top) } } }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0012), cam.min, cam.max) }, { passive: false });
    cv.addEventListener('dblclick', function () { if (o.dbl) o.dbl() });
  }

  /* ---------- stage helper ---------- */
  function stageUI(box) {
    var st = E('div', ''); st.style.cssText = 'position:relative;width:100%;height:clamp(380px,72vh,760px);border-radius:16px;overflow:hidden;background:#02030a;border:1px solid #ffffff14;margin-bottom:10px';
    var lab = E('div', ''); lab.style.cssText = 'z-index:1;position:absolute;inset:0;pointer-events:none;overflow:hidden;font:600 11px system-ui,sans-serif;color:#fff'; st.appendChild(lab);
    var fs = E('button', '', '⛶'); fs.title = 'Full screen'; fs.style.cssText = 'position:absolute;right:10px;top:10px;width:38px;height:38px;border-radius:12px;border:1px solid #ffffff30;background:#0009;color:#fff;font-size:18px;cursor:pointer;z-index:3';
    fs.onclick = function () { try { if (document.fullscreenElement) document.exitFullscreen(); else (st.requestFullscreen || st.webkitRequestFullscreen).call(st) } catch (e) { } }; st.appendChild(fs);
    var ld = E('div', '', 'Loading 3D…'); ld.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9fb4d8;font:600 14px system-ui;background:#02030a;z-index:2;transition:opacity .4s'; st.appendChild(ld);
    box.appendChild(st);
    return { st: st, lab: lab, ld: ld };
  }
  function runLoop(eng, ui, frame) {
    var run = true, last = performance.now(), T = 0;
    function rs() { eng.resize() }
    window.addEventListener('resize', rs); var ro = window.ResizeObserver ? new ResizeObserver(rs) : null; if (ro) ro.observe(ui.st);
    function tick(now) {
      if (!run) return; if (!document.body.contains(ui.st)) { stop(); return }
      var dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
      if (!eng.lost) { try { frame(dt, T) } catch (e) { console.warn('NX3D frame', e); stop(); return } }
      requestAnimationFrame(tick);
    }
    function stop() { run = false; window.removeEventListener('resize', rs); if (ro) ro.disconnect(); var l = eng.gl.getExtension('WEBGL_lose_context'); if (l) try { l.loseContext() } catch (e) { } }
    stopFn = stop; eng.resize(); requestAnimationFrame(tick);
  }
  function chip(parent, text, fn) { var b = E('button', 'chip', text); b.onclick = function () { fn(b) }; parent.appendChild(b); return b }

  /* ---------- SOLAR SYSTEM ---------- */
  var PD = [
    { n: 'Sun', a: 0, r: 6, w: 0, spin: .05, tilt: 0, col: '#fbbf24', facts: [['Diameter', '1.39 million km'], ['Surface', '≈ 5,500 °C'], ['Core', '≈ 15 million °C'], ['Type', 'Star (G-type)']] },
    { n: 'Mercury', a: 11, r: .9, spin: .5, tilt: 0, type: 1, c1: [.55, .52, .5], col: '#a8a29e', facts: [['Diameter', '4,879 km'], ['Year', '88 Earth days'], ['Day', '59 Earth days'], ['Moons', '0'], ['Temperature', '−170 to 430 °C']] },
    { n: 'Venus', a: 15.5, r: 1.55, spin: -.12, tilt: 3.09, type: 2, c1: [.85, .66, .35], c2: [.97, .88, .62], c3: [.7, .45, .2], atm: [1, .8, .45], atmK: .85, col: '#fcd34d', facts: [['Diameter', '12,104 km'], ['Year', '225 Earth days'], ['Day', '243 Earth days (backwards)'], ['Moons', '0'], ['Temperature', '≈ 465 °C']] },
    { n: 'Earth', a: 21, r: 1.65, spin: .9, tilt: .41, type: 9, col: '#38bdf8', facts: [['Diameter', '12,742 km'], ['Year', '365.25 days'], ['Day', '24 hours'], ['Moons', '1'], ['Average temp', '≈ 15 °C']] },
    { n: 'Mars', a: 27, r: 1.15, spin: .88, tilt: .44, type: 3, c1: [.62, .27, .13], c2: [.3, .13, .08], c3: [.8, .45, .25], atm: [1, .55, .35], atmK: .35, col: '#f87171', facts: [['Diameter', '6,779 km'], ['Year', '687 Earth days'], ['Day', '24.6 hours'], ['Moons', '2'], ['Average temp', '≈ −60 °C']] },
    { n: 'Jupiter', a: 37, r: 4.2, spin: 1.9, tilt: .05, type: 4, c1: [.82, .62, .42], c2: [.52, .32, .2], c3: [.95, .9, .8], bands: 24, warp: 3.4, spot: [2.1, -.3, .3, 1], spotCol: [.75, .25, .12], atm: [.9, .7, .45], atmK: .25, col: '#fdba74', facts: [['Diameter', '139,820 km'], ['Year', '11.9 Earth years'], ['Day', '9.9 hours'], ['Moons', '90+'], ['Cloud top temp', '≈ −110 °C']] },
    { n: 'Saturn', a: 49, r: 3.6, spin: 1.7, tilt: .47, type: 4, c1: [.86, .74, .52], c2: [.7, .58, .38], c3: [.95, .88, .7], bands: 20, warp: 2, spot: [0, 0, .01, 0], spotCol: [1, 1, 1], atm: [.95, .85, .6], atmK: .22, ring: true, col: '#fde68a', facts: [['Diameter', '116,460 km'], ['Year', '29.4 Earth years'], ['Day', '10.7 hours'], ['Moons', '140+'], ['Cloud top temp', '≈ −140 °C']] },
    { n: 'Uranus', a: 60, r: 2.5, spin: -1.1, tilt: 1.71, type: 5, c1: [.55, .82, .86], c2: [.45, .75, .82], c3: [.7, .92, .95], bands: 12, warp: 1.2, spot: [0, 0, .01, 0], spotCol: [1, 1, 1], atm: [.5, .9, 1], atmK: .9, col: '#67e8f9', facts: [['Diameter', '50,724 km'], ['Year', '84 Earth years'], ['Day', '17.2 hours'], ['Moons', '28'], ['Cloud top temp', '≈ −195 °C']] },
    { n: 'Neptune', a: 69, r: 2.4, spin: 1.05, tilt: .49, type: 5, c1: [.12, .24, .72], c2: [.2, .38, .9], c3: [.5, .65, 1], bands: 16, warp: 2.2, spot: [1.2, -.35, .22, .9], spotCol: [.04, .08, .3], atm: [.3, .5, 1], atmK: 1, col: '#818cf8', facts: [['Diameter', '49,244 km'], ['Year', '165 Earth years'], ['Day', '16.1 hours'], ['Moons', '16'], ['Cloud top temp', '≈ −200 °C']] }
  ];
  function setPlanetU(eng, d, T, oct) {
    eng.U('uType', d.type || 0); eng.U('uTime', T); eng.U('uOct', oct || 6);
    var c1 = d.c1 || [.5, .5, .5], c2 = d.c2 || [.3, .3, .3], c3 = d.c3 || [.7, .7, .7], at = d.atm || [0, 0, 0], sp = d.spot || [0, 0, .1, 0], sc = d.spotCol || [1, 1, 1];
    eng.U('uC1', c1); eng.U('uC2', c2); eng.U('uC3', c3); eng.U('uAtm', at); eng.U('uAtmK', d.atmK || 0); eng.U('uBands', d.bands || 10); eng.U('uWarp', d.warp || 2); eng.U('uSpot', sp); eng.U('uSpotCol', sc); eng.U('uAmb', d.type === 1 ? 1 : .5);
  }

  /* extra bodies: moons, dwarf planets, comet, belts, Oort cloud (indices 9+) */
  var X0 = PD.length;
  [
    { n: 'Moon', grp: 'Moons', kind: 'moon', par: 3, d: 3.1, r: .46, w: .9, c1: [.5, .48, .46], col: '#d6d3d1', desc: 'Earth\'s only natural satellite. It is slowly moving away from us, about 3.8 cm every year.', facts: [['Diameter', '3,474 km'], ['Orbits Earth in', '27.3 days'], ['Distance', '384,400 km']] },
    { n: 'Io', grp: 'Moons', kind: 'moon', par: 5, d: 6.3, r: .34, w: 2.6, c1: [.95, .82, .35], c2: [.8, .45, .2], col: '#fde047', desc: 'The most volcanic world in the Solar System, with 400+ active volcanoes.', facts: [['Diameter', '3,643 km'], ['Orbits Jupiter in', '1.8 days'], ['Surface', 'Sulphur and lava']] },
    { n: 'Europa', grp: 'Moons', kind: 'moon', par: 5, d: 8.4, r: .3, w: 1.9, c1: [.85, .8, .72], c2: [.6, .4, .3], col: '#e7e5e4', desc: 'An icy shell hides a salty ocean with more water than all of Earth\'s oceans.', facts: [['Diameter', '3,122 km'], ['Orbits Jupiter in', '3.6 days'], ['Surface', 'Smooth ice']] },
    { n: 'Ganymede', grp: 'Moons', kind: 'moon', par: 5, d: 10.8, r: .5, w: 1.3, c1: [.55, .5, .45], c2: [.35, .32, .3], col: '#a8a29e', desc: 'The largest moon in the Solar System. It is bigger than the planet Mercury.', facts: [['Diameter', '5,268 km'], ['Orbits Jupiter in', '7.2 days'], ['Special', 'Has its own magnetic field']] },
    { n: 'Callisto', grp: 'Moons', kind: 'moon', par: 5, d: 13.6, r: .46, w: .95, c1: [.36, .31, .28], c2: [.25, .22, .2], col: '#78716c', desc: 'One of the most heavily cratered surfaces known: very old and unchanged.', facts: [['Diameter', '4,821 km'], ['Orbits Jupiter in', '16.7 days'], ['Surface', 'Dark, ancient craters']] },
    { n: 'Titan', grp: 'Moons', kind: 'moon', par: 6, d: 7.6, r: .52, w: 1.1, c1: [.9, .62, .28], c2: [.8, .5, .2], atm: [1, .62, .22], atmK: 1.1, col: '#fb923c', desc: 'Saturn\'s largest moon. It has a thick orange atmosphere and lakes of liquid methane.', facts: [['Diameter', '5,150 km'], ['Orbits Saturn in', '16 days'], ['Special', 'Thicker air than Earth']] },
    { n: 'Triton', grp: 'Moons', kind: 'moon', par: 8, d: 5.2, r: .38, w: -1.4, c1: [.82, .84, .86], c2: [.7, .6, .6], col: '#cbd5e1', desc: 'Neptune\'s big moon orbits backwards. Geysers of nitrogen erupt from its icy surface.', facts: [['Diameter', '2,707 km'], ['Orbits Neptune in', '5.9 days'], ['Temperature', '≈ −235 °C']] },
    { n: 'Ceres', grp: 'Dwarf planets', kind: 'dwarf', a: 31.5, inc: .1, r: .5, w: 1, c1: [.42, .41, .4], c2: [.3, .3, .3], col: '#a8a29e', desc: 'The largest object in the asteroid belt. A dwarf planet with bright salt spots.', facts: [['Diameter', '940 km'], ['Year', '4.6 Earth years'], ['Location', 'Asteroid belt']] },
    { n: 'Pluto', grp: 'Dwarf planets', kind: 'dwarf', a: 80, inc: .3, r: .62, w: 1, c1: [.78, .62, .5], c2: [.5, .35, .28], col: '#fdba74', desc: 'A dwarf planet in the Kuiper Belt with a big heart-shaped ice plain and 5 moons.', facts: [['Diameter', '2,377 km'], ['Year', '248 Earth years'], ['Temperature', '≈ −230 °C']] },
    { n: 'Haumea', grp: 'Dwarf planets', kind: 'dwarf', a: 88, inc: .5, r: .5, w: 1, c1: [.9, .9, .93], c2: [.7, .6, .6], col: '#e2e8f0', desc: 'A dwarf planet shaped like an egg because it spins in under 4 hours.', facts: [['Size', '≈ 1,600 km long'], ['Year', '284 Earth years'], ['Day', '3.9 hours']] },
    { n: 'Makemake', grp: 'Dwarf planets', kind: 'dwarf', a: 95, inc: .22, r: .5, w: 1, c1: [.72, .46, .32], c2: [.55, .3, .2], col: '#f97316', desc: 'A bright reddish dwarf planet covered in frozen methane.', facts: [['Diameter', '≈ 1,430 km'], ['Year', '305 Earth years'], ['Surface', 'Frozen methane']] },
    { n: 'Eris', grp: 'Dwarf planets', kind: 'dwarf', a: 108, inc: .75, r: .64, w: 1, c1: [.86, .88, .92], c2: [.7, .72, .8], col: '#cbd5e1', desc: 'As massive as Pluto. Its discovery in 2005 led scientists to create the "dwarf planet" class.', facts: [['Diameter', '2,326 km'], ['Year', '558 Earth years'], ['Discovered', '2005']] },
    { n: 'Halley\'s Comet', grp: 'Comets & belts', kind: 'comet', a: 60, e: .88, inc: .28, r: .3, fd: 11, col: '#7dd3fc', desc: 'The most famous comet. Its tail always points away from the Sun and grows as it gets close. It returns every ~76 years (next in 2061).', facts: [['Nucleus', '≈ 15 km long'], ['Returns every', '≈ 76 years'], ['Tail', 'Up to 100 million km']] },
    { n: 'Asteroid Belt', grp: 'Comets & belts', kind: 'belt', bp: [31.5, 0, 0], fd: 16, r: 1, col: '#d6a574', desc: 'Millions of rocky leftovers from the birth of the Solar System, between Mars and Jupiter. All together they weigh less than our Moon.', facts: [['Location', 'Between Mars and Jupiter'], ['Largest', 'Ceres (940 km)'], ['Total mass', '< 4% of the Moon']] },
    { n: 'Kuiper Belt', grp: 'Comets & belts', kind: 'belt', bp: [86, 0, 0], fd: 44, r: 1, col: '#9bd4f5', desc: 'A huge ring of icy bodies beyond Neptune. Pluto lives here, and many short-period comets come from it.', facts: [['Location', 'Beyond Neptune'], ['Contains', 'Pluto, Haumea, Makemake'], ['Made of', 'Ice and rock']] },
    { n: 'Oort Cloud', grp: 'Comets & belts', kind: 'oort', bp: [0, 0, 0], fd: 400, r: 1, col: '#93c5fd', desc: 'A giant sphere of icy objects far past the planets, up to 100,000 times Earth\'s distance from the Sun. Long-period comets come from here. Nobody has seen it directly.', facts: [['Distance', '≈ 2,000 – 100,000 AU'], ['Shape', 'Giant sphere'], ['Source of', 'Long-period comets']] }
  ].forEach(function (d) { PD.push(d) });
  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a] }
  function rnd(a, b) { return a + Math.random() * (b - a) }
  function mkBelt(eng, n, r0, r1, th, sz0, sz1, shell) {
    var v = [], i; for (i = 0; i < n; i++) {
      var a = Math.random() * 6.2832, r = rnd(r0, r1), y = (Math.random() + Math.random() - 1) * th, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (shell) { var u = rnd(-1, 1), t = Math.random() * 6.2832, q = Math.sqrt(1 - u * u); x = Math.cos(t) * q * r; y = u * r; z = Math.sin(t) * q * r }
      v.push(x, y, z, rnd(sz0, sz1), Math.random())
    } return { b: eng.buf(new Float32Array(v)), n: n }
  }
  function drawBelt(eng, B, T, rot, col, alpha, sc, mx) {
    var gl = eng.gl; if (!eng.progs.belt || alpha <= 0) return; eng.use('belt'); eng.U('uVP', eng.VP); eng.U('uT', T); eng.U('uRot', rot); eng.U('uSc', (eng.h / 2) / Math.tan(eng.fov / 2) * sc); eng.U('uMax', mx * eng.dpr); eng.U('uCol', col); eng.U('uA', alpha);
    eng.attr('aP', 3, B.b, 20, 0); eng.attr('aS', 2, B.b, 20, 12); gl.drawArrays(gl.POINTS, 0, B.n);
  }
  function kepler(M, e) { var E = M; for (var i = 0; i < 6; i++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E }
  function cometPos(d, ang) { var E = kepler(ang, d.e), b = d.a * Math.sqrt(1 - d.e * d.e), x = d.a * (Math.cos(E) - d.e), z = b * Math.sin(E), c = Math.cos(d.inc), s = Math.sin(d.inc); return [x * c, x * s, z] }

  LAB.s3 = function (box) {
    var ui0 = null, eng;
    try {
      box.innerHTML = '<div class="card"><p class="mu">3D Solar System — drag to rotate, pinch / scroll to zoom, tap any object to fly to it. Planets, moons, dwarf planets, a comet, the asteroid and Kuiper belts and the Oort cloud. Sizes and distances are not to scale.</p></div>';
      ui0 = stageUI(box); eng = new Engine(ui0.st);
      if (!eng || !eng.ok || !eng.progs.pl || !eng.progs.earth) throw 0;
    } catch (e) { box.innerHTML = ''; return OLD.s3(box) }
    var info = E('div', 'card'), cam = { yaw: .6, pitch: .5, dist: 95, tx: 0, ty: 0, tz: 0, min: 6, max: 460 }, sel = -1, T = 0, ts = 1, paused = false, labels = true, angs = [], k, lbl = [], cEls = [];
    for (k = 0; k < PD.length; k++) angs.push(k * 1.37);
    var pos = PD.map(function () { return [0, 0, 0] });
    PD.forEach(function (d, i) { var l = E('div', ''); l.style.cssText = 'position:absolute;transform:translate(-50%,0);white-space:nowrap;text-shadow:0 1px 4px #000;opacity:.85'; l.textContent = d.n; ui0.lab.appendChild(l); lbl.push(l) });
    var belts = { ast: mkBelt(eng, 9000, 29, 34.5, .7, .05, .16, false), kui: mkBelt(eng, 7000, 76, 100, 3.2, .12, .34, false), oort: mkBelt(eng, 4500, 215, 255, 0, 1, 2.4, true) };
    function isBelt(i) { return i >= 0 && !!PD[i].kind && (PD[i].kind === 'belt' || PD[i].kind === 'oort') }
    function ppos(i) {
      var d = PD[i];
      if (i === 0) return [0, 0, 0];
      if (!d.kind) return [Math.cos(angs[i]) * d.a, 0, Math.sin(angs[i]) * d.a];
      if (d.kind === 'moon') { var P = pos[d.par] || [0, 0, 0]; return [P[0] + Math.cos(angs[i]) * d.d, Math.sin(angs[i]) * d.d * .06, P[2] + Math.sin(angs[i]) * d.d] }
      if (d.kind === 'dwarf') { var x = Math.cos(angs[i]) * d.a, z = Math.sin(angs[i]) * d.a; return [x * Math.cos(d.inc), x * Math.sin(d.inc), z] }
      if (d.kind === 'comet') return cometPos(d, angs[i]);
      var b = d.bp, c = Math.cos(.9), s = Math.sin(.9); return d.kind === 'belt' ? [b[0] * c, 0, b[0] * s] : [0, 0, 0];
    }
    function speed(i) { var d = PD[i]; if (!d.kind) return 9 / Math.pow(d.a, 1.5); if (d.kind === 'moon') return d.w * .9; if (d.kind === 'dwarf') return 9 / Math.pow(d.a, 1.5); if (d.kind === 'comet') return 9 / Math.pow(d.a, 1.5) * 3; return 0 }
    function vis(i) {
      if (sel < 0) return true; if (isBelt(sel)) return true;
      return i === sel || PD[i].par === sel || PD[sel].par === i || (i === 0 && sel === 0);
    }
    function onChip(i) { cEls.forEach(function (b, j) { if (b) b.classList.toggle('on', j === i) }) }
    function select(i) {
      sel = i; onChip(i); if (i < 0) { info.innerHTML = '<h3>Tap any object</h3><p class="mu">Or choose from the lists above.</p>'; return }
      var d = PD[i], desc = d.desc || ((typeof PL !== 'undefined' && PL[i]) ? PL[i][5] : '');
      info.innerHTML = '<h3 style="color:' + d.col + '">' + d.n + '</h3><p>' + desc + '</p>' + d.facts.map(function (f) { return '<div class="row"><span>' + f[0] + '</span><b>' + f[1] + '</b></div>' }).join('');
      cam.min = isBelt(i) ? 5 : Math.max(d.r * 1.6, 1.2); cam.fly = -1;
    }
    var groups = ['Planets', 'Moons', 'Dwarf planets', 'Comets & belts'];
    groups.forEach(function (g) {
      var wrap = E('div', 'chips'), lab = E('span', 'mu', g + ':'); lab.style.cssText = 'font-size:12px;align-self:center;margin-right:2px;opacity:.7'; wrap.appendChild(lab);
      PD.forEach(function (d, i) { var gg = d.grp || 'Planets'; if (gg !== g) return; var b = chip(wrap, d.n, function () { select(i) }); b.style.borderColor = d.col + '88'; cEls[i] = b }); box.appendChild(wrap)
    });
    var ct = E('div', 'chips');
    chip(ct, '⏸ Pause', function (b) { paused = !paused; b.textContent = paused ? '▶ Play' : '⏸ Pause' });
    [['0.5×', .5], ['1×', 1], ['5×', 5], ['20×', 20]].forEach(function (s) { var b = chip(ct, s[0], function (b2) { ts = s[1]; [].forEach.call(ct.querySelectorAll('.sp'), function (x) { x.classList.remove('on') }); b2.classList.add('on') }); b.classList.add('sp'); if (s[1] === 1) b.classList.add('on') });
    chip(ct, '🏷 Labels', function () { labels = !labels });
    chip(ct, '⟲ Reset view', function () { select(-1); cam.dist = 95; cam.pitch = .5; cam.yaw = .6; cam.min = 6 });
    box.appendChild(ct); box.appendChild(info); select(-1);
    gestures(eng.cv, cam, { tap: function (mx, my) {
      var best = -1, bd = 1e9, i; for (i = 0; i < PD.length; i++) { if (isBelt(i) || !vis(i)) continue; var s = eng.project(pos[i]); if (!s) continue; var rpx = PD[i].r / s[2] * (eng.cv.clientHeight / 2) / Math.tan(eng.fov / 2) * (PD[i].ring ? 2 : 1), dd = Math.hypot(s[0] - mx, s[1] - my) - Math.max(rpx, 14); if (dd < bd) { bd = dd; best = i } }
      if (bd < 10) select(best) } });
    setTimeout(function () { eng.initBg(0); ui0.ld.style.opacity = 0; setTimeout(function () { ui0.ld.style.display = 'none' }, 450) }, 30);
    var cometTrail = 0, orbitLine = null;
    (function () { var v = [], d = PD[X0 + 12], i; for (i = 0; i <= 240; i++) { var p = cometPos(d, i / 240 * 6.2832); v.push(p[0], p[1], p[2]) } orbitLine = { b: eng.buf(new Float32Array(v)), n: 241 } })();
    var ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], ID2 = new Float32Array(ID);
    runLoop(eng, ui0, function (dt, t) {
      var gl = eng.gl, d, i, e;
      if (!paused) { for (i = 1; i < PD.length; i++) { var kd = PD[i].kind; if (kd === 'belt' || kd === 'oort') continue; if (sel >= 0) { if (kd !== 'moon' || i === sel || PD[i].par !== sel) continue } angs[i] += dt * ts * speed(i) } if (sel < 0) T += dt * ts }
      for (i = 0; i < PD.length; i++) pos[i] = ppos(i);
      if (sel >= 0) {
        var tp = pos[sel]; cam.tx += (tp[0] - cam.tx) * .1; cam.ty += (tp[1] - cam.ty) * .1; cam.tz += (tp[2] - cam.tz) * .1;
        var sd = PD[sel], want = sd.fd || Math.max(sd.r * (sd.ring ? 7.2 : 3.8), sd.kind === 'moon' ? 2.6 : 5); if (cam.fly !== sel) { cam.fly = sel; cam.flying = true }
        if (cam.flying) { cam.dist += (want - cam.dist) * .08; if (sel > 0 && !isBelt(sel)) { var sp0 = sd.kind === 'moon' ? pos[sd.par] : tp, wy = Math.atan2(-sp0[0], -sp0[2]) + .55, dy = wy - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.yaw += dy * .06; cam.pitch += (.28 - cam.pitch) * .05 } if (Math.abs(cam.dist - want) < .3 * Math.max(1, want / 20)) cam.flying = false }
      } else { cam.tx *= .9; cam.ty *= .9; cam.tz *= .9; cam.fly = -1 }
      eng.camera(cam); eng.resize();
      gl.clearColor(.01, .012, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      eng.drawBg(t);
      var showAll = sel < 0 || isBelt(sel);
      /* Oort cloud (only visible when zoomed out) */
      var oa = clamp((cam.dist - 110) / 130, 0, 1) * (sel < 0 || sel === X0 + 15 ? 1 : .3); eng.mode('alpha'); drawBelt(eng, belts.oort, T, 0, [.7, .85, 1], oa, 1, 4);
      /* orbits */
      if (showAll) { for (i = 1; i < 9; i++) { d = PD[i]; eng.drawCircle(model([0, 0, 0], d.a, 0, 0), hexA(d.col, i === sel ? .6 : .2)) }
        for (i = X0 + 7; i < X0 + 11 + 1; i++) { d = PD[i]; if (d.kind === 'dwarf') eng.drawCircle(model([0, 0, 0], d.a, 0, d.inc), hexA(d.col, .16)) }
        eng.use('flat'); eng.U('uVP', eng.VP); eng.U('uM', ID2); eng.U('uCol', [.5, .8, 1, .22]); eng.attr('aP', 3, orbitLine.b); gl.drawArrays(gl.LINE_STRIP, 0, orbitLine.n) }
      /* belts */
      if (showAll) { drawBelt(eng, belts.ast, T, 1, [.78, .65, .5], 1, 1, 4); drawBelt(eng, belts.kui, T, 1, [.7, .85, 1], .8, 1, 4.5) }
      /* bodies */
      eng.mode('opaque'); e = eng.eye; var oct = clamp(5 + Math.log(95 / Math.max(cam.dist, 3)) * 1.6, 5, 8);
      eng.use('pl'); eng.U('uVP', eng.VP); eng.U('uCam', e[0], e[1], e[2]); eng.U('uSun', 0, 0, 0);
      if (showAll || sel === 0) { eng.U('uType', 7); eng.U('uTime', t); eng.drawSphere('pl', model([0, 0, 0], PD[0].r, t * .05, 0)) }
      for (i = 1; i < PD.length; i++) { d = PD[i]; if (d.type === 9 || !vis(i) || d.kind === 'belt' || d.kind === 'oort') continue;
        if (d.kind === 'comet') { setPlanetU(eng, { type: 0, c1: [.25, .24, .24], c2: [.15, .15, .15] }, t, oct); eng.drawSphere('pl', model(pos[i], d.r, t, 0)); continue }
        if (d.kind) { setPlanetU(eng, { type: 0, c1: d.c1, c2: d.c2 || d.c1, atm: d.atm, atmK: d.atmK }, t, oct); eng.drawSphere('pl', model(pos[i], d.r, t * .4, 0)); continue }
        setPlanetU(eng, d, t, oct); eng.drawSphere('pl', model(pos[i], d.r, t * d.spin * .3, d.tilt)) }
      if (vis(3)) { eng.use('earth'); eng.U('uVP', eng.VP); eng.U('uCam', e[0], e[1], e[2]); eng.U('uSun', 0, 0, 0); eng.U('uTime', t); eng.U('uOct', clamp(oct - 1, 4, 7)); eng.drawSphere('earth', model(pos[3], PD[3].r, t * .27, PD[3].tilt)) }
      if (vis(6)) { eng.mode('alpha'); var s6 = PD[6]; gl.disable(gl.CULL_FACE); eng.use('ring'); eng.U('uVP', eng.VP); eng.U('uSun', 0, 0, 0); eng.U('uPC', pos[6][0], pos[6][1], pos[6][2]); eng.U('uPR', s6.r); eng.U('uCam', e[0], e[1], e[2]);
        eng.U('uM', model(pos[6], s6.r, 0, s6.tilt)); eng.attr('aP', 3, eng.ring.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eng.ring.ib); gl.drawElements(gl.TRIANGLES, eng.ring.n, gl.UNSIGNED_SHORT, 0) }
      /* glows + comet tail */
      eng.mode('add');
      if (showAll || sel === 0) { eng.drawSprite([0, 0, 0], 26, [1, .62, .15, .55], 2.2, 0, t); eng.drawSprite([0, 0, 0], 11, [1, .85, .5, .75], 1.6, 0, t); eng.drawSprite([0, 0, 0], 60, [1, .4, .08, .09], 1.2, .6, t) }
      if (vis(X0 + 12)) { var cp = pos[X0 + 12], cd = Math.hypot(cp[0], cp[1], cp[2]), dir = [cp[0] / cd, cp[1] / cd, cp[2] / cd], act = clamp(34 / cd, .15, 2.2), L = 16 * act, j;
        for (j = 0; j < 34; j++) { var f = j / 34, q = [cp[0] + dir[0] * L * f, cp[1] + dir[1] * L * f, cp[2] + dir[2] * L * f], w = (1 - f) * (1 - f);
          eng.drawSprite(q, .35 + f * 1.9 * Math.min(act, 1.4), [.45, .75, 1, .2 * w * Math.min(act, 1.2)], 1.3, 0, t);
          var q2 = [cp[0] + dir[0] * L * f * .9 + (-dir[2]) * L * f * f * .35, cp[1] + dir[1] * L * f, cp[2] + dir[2] * L * f * .9 + dir[0] * L * f * f * .35];
          eng.drawSprite(q2, .3 + f * 1.4 * Math.min(act, 1.4), [1, .92, .72, .13 * w * Math.min(act, 1.2)], 1.3, 0, t) }
        eng.drawSprite(cp, 1.5 + act * .6, [.8, .92, 1, .7], 2.2, 0, t) }
      /* labels */
      for (i = 0; i < PD.length; i++) { var l = lbl[i], sp = eng.project(pos[i]), d2 = PD[i], isMoonLike = d2.kind === 'moon';
        var far = cam.dist > 140, show = sp && labels && (sel < 0 || isBelt(sel) ? (!isMoonLike && d2.kind !== 'oort' && !(far && d2.kind)) : vis(i)) || (sp && i === sel);
        if (d2.kind === 'oort' || (d2.kind === 'belt' && sel !== i && sel >= 0)) show = sp && i === sel;
        if (!show) { l.style.display = 'none'; continue }
        var rpx = PD[i].r / sp[2] * (eng.cv.clientHeight / 2) / Math.tan(eng.fov / 2); l.style.display = ''; l.style.left = sp[0] + 'px'; l.style.top = (sp[1] + Math.max(rpx, 4) * (PD[i].ring ? 2 : 1) + 4) + 'px'; l.style.opacity = i === sel ? 1 : .8; l.style.color = i === sel ? PD[i].col : '#fff'; l.style.fontSize = i === sel ? '13px' : '11px' }
    });
  };
  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a] }

  /* ---------- ATOM ---------- */
  LAB.at = function (box) {
    var ui, eng;
    try { box.innerHTML = '<div class="card"><p class="mu">3D atom (Bohr model) — drag to rotate, pinch / scroll to zoom. Pick an element.</p></div>'; ui = stageUI(box); eng = new Engine(ui.st); if (!eng || !eng.ok || !eng.progs.pl) throw 0 } catch (e) { box.innerHTML = ''; return OLD.at(box) }
    var el = EL[3], ch = E('div', 'chips'), info = E('div', 'card'), nuc = [], cam = { yaw: .5, pitch: .35, dist: 34, tx: 0, ty: 0, tz: 0, min: 4, max: 120 }, trails = [], drag = false, auto = true;
    function setEl(e) {
      el = e; var n = e[2] + e[3], pts = [], i, j, it;
      for (i = 0; i < n; i++) { var u = Math.random() * 6.28, v = Math.acos(2 * Math.random() - 1), r = Math.cbrt(n) * .55 * Math.random(); pts.push([r * Math.sin(v) * Math.cos(u), r * Math.sin(v) * Math.sin(u), r * Math.cos(v), i < e[2]]) }
      for (it = 0; it < 40; it++) for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { var dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2], dd = Math.hypot(dx, dy, dz) || .01; if (dd < 1.05) { var f = (1.05 - dd) / 2 / dd; pts[i][0] += dx * f; pts[i][1] += dy * f; pts[i][2] += dz * f; pts[j][0] -= dx * f; pts[j][1] -= dy * f; pts[j][2] -= dz * f } }
      for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); var tmp = pts[i]; pts[i] = pts[j]; pts[j] = tmp }
      nuc = pts; trails = [];
      var sh = shells(e[2]); sh.forEach(function (c, k) { for (var q = 0; q < c; q++) trails.push({ k: k, q: q, c: c, h: [] }) });
      info.innerHTML = '<h3>' + e[0] + ' (' + e[1] + ')</h3><div class="row"><span>Protons</span><b>' + e[2] + '</b></div><div class="row"><span>Neutrons</span><b>' + e[3] + '</b></div><div class="row"><span>Electrons</span><b>' + e[2] + '</b></div><div class="row"><span>Shell arrangement</span><b>' + sh.join(', ') + '</b></div><p class="mu">Red: protons · Grey: neutrons · Blue glow: electrons</p>';
      [].forEach.call(ch.children, function (b, i) { b.classList.toggle('on', EL[i] === e) });
    }
    EL.forEach(function (e) { chip(ch, e[1], function () { setEl(e) }) }); box.appendChild(ch);
    var ct = E('div', 'chips'); chip(ct, '⟳ Auto-rotate', function () { auto = !auto }); chip(ct, '⟲ Reset view', function () { cam.yaw = .5; cam.pitch = .35; cam.dist = 34 }); box.appendChild(ct); box.appendChild(info); setEl(el);
    gestures(eng.cv, cam, { onDrag: function (d) { drag = d } });
    setTimeout(function () { eng.initBg(1); ui.ld.style.opacity = 0; setTimeout(function () { ui.ld.style.display = 'none' }, 450) }, 30);
    runLoop(eng, ui, function (dt, t) {
      var gl = eng.gl, i; if (auto && !drag) cam.yaw += dt * .12; eng.camera(cam); eng.resize();
      gl.clearColor(.01, .012, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); eng.drawBg(t);
      var sh = shells(el[2]), e = eng.eye;
      eng.mode('alpha'); sh.forEach(function (c, k) { var R = 7 + k * 4.6, tilt = k * 1.0 + .3; eng.drawCircle(model([0, 0, 0], R, 0, tilt), [.4, .7, 1, .35]) });
      /* nucleus */
      eng.mode('opaque'); eng.use('pl'); eng.U('uVP', eng.VP); eng.U('uCam', e[0], e[1], e[2]); eng.U('uSun', e[0] + 15, e[1] + 25, e[2] + 10); eng.U('uType', 8); eng.U('uEmis', 0);
      for (i = 0; i < nuc.length; i++) { var n = nuc[i], jit = [n[0] + Math.sin(t * 3 + i) * .03, n[1] + Math.cos(t * 2.6 + i * 1.7) * .03, n[2] + Math.sin(t * 2.2 + i * .7) * .03]; eng.U('uTint', n[3] ? [.95, .2, .28] : [.62, .65, .72]); eng.drawSphere('pl', model(jit, .5, 0, 0)) }
      /* electrons + trails */
      eng.mode('add');
      trails.forEach(function (tr) { var R = 7 + tr.k * 4.6, tilt = tr.k * 1.0 + .3, sp = (1.5 - tr.k * .28), th = t * sp + tr.q / tr.c * 6.2832, px = Math.cos(th) * R, pz = Math.sin(th) * R, p = [px * Math.cos(tilt) - 0, pz * Math.sin(tilt), pz * Math.cos(tilt)]; p = [px, pz * Math.sin(tilt), pz * Math.cos(tilt)]; tr.h.unshift(p); if (tr.h.length > 14) tr.h.pop();
        for (var j = tr.h.length - 1; j >= 1; j--) { var f = 1 - j / tr.h.length; eng.drawSprite(tr.h[j], .55 * f + .15, [.2, .7, 1, .5 * f], 1.5, 0, t) }
        eng.drawSprite(p, 1.7, [.3, .75, 1, .85], 2, 0, t); eng.drawSprite(p, .55, [1, 1, 1, 1], 1.2, 0, t) });
      eng.drawSprite([0, 0, 0], 2.2 + Math.cbrt(nuc.length) * 1.5, [.9, .3, .4, .22], 2, 0, t);
    });
  };

  /* ---------- SHAPES ---------- */
  var FACES = {
    'Cube': [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]],
    'Tetrahedron': [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]],
    'Octahedron': [[0, 2, 4], [0, 2, 5], [0, 3, 4], [0, 3, 5], [1, 2, 4], [1, 2, 5], [1, 3, 4], [1, 3, 5]],
    'Triangular prism': [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]],
    'Square pyramid': [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
  };
  var FCOL = [[.3, .75, 1], [.7, .45, 1], [.3, .9, .6], [1, .7, .3], [1, .4, .55], [.5, .6, 1]];
  LAB.sh = function (box) {
    var ui, eng;
    try { box.innerHTML = '<div class="card"><p class="mu">3D shapes — count vertices, edges and faces, then check Euler\'s formula: V − E + F = 2. Drag to rotate, pinch / scroll to zoom.</p></div>'; ui = stageUI(box); eng = new Engine(ui.st); if (!eng || !eng.ok || !eng.progs.face) throw 0 } catch (e) { box.innerHTML = ''; return OLD.sh(box) }
    var cur = SH[0], ch = E('div', 'chips'), info = E('div', 'card'), cam = { yaw: .7, pitch: .45, dist: 9, tx: 0, ty: 0, tz: 0, min: 2.5, max: 30 }, showF = true, auto = true, drag = false, fb = eng.gl.createBuffer();
    function setS(s) { cur = s; var V = s[1].length, Ed = s[2].length, F = s[3]; info.innerHTML = '<h3>' + s[0] + '</h3><p class="mu">' + s[4] + '</p><div class="row"><span>Vertices (V)</span><b>' + V + '</b></div><div class="row"><span>Edges (E)</span><b>' + Ed + '</b></div><div class="row"><span>Faces (F)</span><b>' + F + '</b></div><div class="row"><span>V − E + F</span><b>' + V + ' − ' + Ed + ' + ' + F + ' = ' + (V - Ed + F) + '</b></div>'; [].forEach.call(ch.children, function (b, i) { b.classList.toggle('on', SH[i] === s) }) }
    SH.forEach(function (s) { chip(ch, s[0], function () { setS(s) }) }); box.appendChild(ch);
    var ct = E('div', 'chips'); chip(ct, '◼ Faces on/off', function () { showF = !showF }); chip(ct, '⟳ Auto-rotate', function () { auto = !auto }); chip(ct, '⟲ Reset view', function () { cam.yaw = .7; cam.pitch = .45; cam.dist = 9 }); box.appendChild(ct); box.appendChild(info); setS(cur);
    gestures(eng.cv, cam, { onDrag: function (d) { drag = d } });
    setTimeout(function () { eng.initBg(0); ui.ld.style.opacity = 0; setTimeout(function () { ui.ld.style.display = 'none' }, 450) }, 30);
    runLoop(eng, ui, function (dt, t) {
      var gl = eng.gl, i, j; if (auto && !drag) cam.yaw += dt * .35; eng.camera(cam); eng.resize();
      gl.clearColor(.01, .012, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); eng.drawBg(t);
      var S = 1.6, vs = cur[1].map(function (v) { return [v[0] * S, -v[1] * S, v[2] * S] }), e = eng.eye;
      eng.mode('opaque');
      cur[2].forEach(function (ed) { eng.drawCyl(vs[ed[0]], vs[ed[1]], .035, [.3, .9, 1, 1]) });
      eng.use('pl'); eng.U('uVP', eng.VP); eng.U('uCam', e[0], e[1], e[2]); eng.U('uSun', e[0] + 6, e[1] + 10, e[2] + 4); eng.U('uType', 8); eng.U('uEmis', .25); eng.U('uTint', [1, .78, .25]);
      vs.forEach(function (p) { eng.drawSphere('pl', model(p, .085, 0, 0)) });
      if (showF) {
        var data = [], fa = FACES[cur[0]] || [], cen = [0, 0, 0]; vs.forEach(function (v) { cen[0] += v[0] / vs.length; cen[1] += v[1] / vs.length; cen[2] += v[2] / vs.length });
        var cols = [];
        fa.forEach(function (f, fi) { var a = vs[f[0]], b = vs[f[1]], c = vs[f[2]], n = nrm(crs([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])), mid = [(a[0] + b[0] + c[0]) / 3 - cen[0], (a[1] + b[1] + c[1]) / 3 - cen[1], (a[2] + b[2] + c[2]) / 3 - cen[2]]; if (dot(n, mid) < 0) n = [-n[0], -n[1], -n[2]];
          for (j = 1; j < f.length - 1; j++) [f[0], f[j], f[j + 1]].forEach(function (vi) { data.push(vs[vi][0], vs[vi][1], vs[vi][2], n[0], n[1], n[2]); cols.push(fi) }) });
        eng.mode('alpha'); eng.use('face'); eng.U('uVP', eng.VP); eng.U('uCam', e[0], e[1], e[2]); eng.U('uA', .42);
        /* draw each face in its own colour */
        var per = 0, idx = 0; fa.forEach(function (f, fi) { var tri = (f.length - 2) * 3; eng.U('uCol', FCOL[fi % FCOL.length]); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.slice(idx * 6, (idx + tri) * 6)), gl.DYNAMIC_DRAW); eng.attr('aP', 3, fb, 24, 0); eng.attr('aN', 3, fb, 24, 12); gl.drawArrays(gl.TRIANGLES, 0, tri); idx += tri });
      }
    });
  };
})();
