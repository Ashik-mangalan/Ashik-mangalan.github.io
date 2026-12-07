/* NEXORA 3D Anatomy Lab: own WebGL engine, procedural anatomy (works offline). */
(function(){
var ANAT=window.ANAT={};
/* ================= math ================= */
function mul(a,b){var o=new Float32Array(16);for(var i=0;i<4;i++)for(var j=0;j<4;j++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function persp(f,a,n,r){var t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(r+n)/(n-r);o[11]=-1;o[14]=2*r*n/(n-r);return o}
function look(e,c){var z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l=Math.hypot(z[0],z[1],z[2]);z=[z[0]/l,z[1]/l,z[2]/l];var x=[z[2],0,-z[0]];l=Math.hypot(x[0],x[2])||1;x=[x[0]/l,0,x[2]/l];var y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
 var o=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1]);o.nm=new Float32Array([x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]]);return o}
/* ================= mesh building ================= */
function Mesh(){this.v=[];this.i=[]}
function grid(m,nu,nv,fn){var b=m.v.length/3,a,c,p;for(a=0;a<=nu;a++)for(c=0;c<=nv;c++){p=fn(a/nu,c/nv);m.v.push(p[0],p[1],p[2])}
 for(a=0;a<nu;a++)for(c=0;c<nv;c++){var i0=b+a*(nv+1)+c,i1=i0+1,i2=i0+nv+1,i3=i2+1;m.i.push(i0,i2,i1,i1,i2,i3)}}
function rot(p,r){if(!r)return p;var x=p[0],y=p[1],z=p[2],c,s,t;if(r[0]){c=Math.cos(r[0]);s=Math.sin(r[0]);t=y*c-z*s;z=y*s+z*c;y=t}if(r[1]){c=Math.cos(r[1]);s=Math.sin(r[1]);t=x*c+z*s;z=-x*s+z*c;x=t}if(r[2]){c=Math.cos(r[2]);s=Math.sin(r[2]);t=x*c-y*s;y=x*s+y*c;x=t}return[x,y,z]}
function ell(m,c,r,ro,nu,nv,bump){nu=nu||12;nv=nv||8;grid(m,nu,nv,function(u,v){var th=u*6.28318,ph=v*3.14159,sx=Math.sin(ph)*Math.cos(th),sy=Math.cos(ph),sz=Math.sin(ph)*Math.sin(th),k=1;if(bump)k=1+bump*Math.sin(sx*9+1)*Math.sin(sy*8)*Math.sin(sz*9+2);var p=rot([r[0]*sx*k,r[1]*sy*k,r[2]*sz*k],ro);return[p[0]+c[0],p[1]+c[1],p[2]+c[2]]})}
function cr(pts,n){var o=[],i,k,p0,p1,p2,p3,t,t2,t3;n=n||6;for(i=0;i<pts.length-1;i++){p0=pts[i-1]||pts[i];p1=pts[i];p2=pts[i+1];p3=pts[i+2]||pts[i+1];for(k=0;k<n;k++){t=k/n;t2=t*t;t3=t2*t;o.push([0,1,2].map(function(d){return .5*((2*p1[d])+(-p0[d]+p2[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(-p0[d]+3*p1[d]-3*p2[d]+p3[d])*t3)}))}}o.push(pts[pts.length-1].slice());return o}
function tube(m,path,rad,seg,cap){seg=seg||6;var n=path.length,T=[],N=[],rings=[],i,a;
 for(i=0;i<n;i++){var a0=path[Math.max(0,i-1)],b0=path[Math.min(n-1,i+1)],t=[b0[0]-a0[0],b0[1]-a0[1],b0[2]-a0[2]],l=Math.hypot(t[0],t[1],t[2])||1;T.push([t[0]/l,t[1]/l,t[2]/l])}
 var u=Math.abs(T[0][2])<.9?[0,0,1]:[1,0,0],d=u[0]*T[0][0]+u[1]*T[0][1]+u[2]*T[0][2],nn=[u[0]-T[0][0]*d,u[1]-T[0][1]*d,u[2]-T[0][2]*d];l=Math.hypot(nn[0],nn[1],nn[2]);var l;nn=[nn[0]/l,nn[1]/l,nn[2]/l];N.push(nn);
 for(i=1;i<n;i++){var pn=N[i-1],tt=T[i],dd=pn[0]*tt[0]+pn[1]*tt[1]+pn[2]*tt[2],q=[pn[0]-tt[0]*dd,pn[1]-tt[1]*dd,pn[2]-tt[2]*dd],ll=Math.hypot(q[0],q[1],q[2])||1;N.push([q[0]/ll,q[1]/ll,q[2]/ll])}
 function ring(i,r){var o=[],Bv=[T[i][1]*N[i][2]-T[i][2]*N[i][1],T[i][2]*N[i][0]-T[i][0]*N[i][2],T[i][0]*N[i][1]-T[i][1]*N[i][0]];for(var k=0;k<=seg;k++){var an=k/seg*6.28318,c=Math.cos(an)*r,s=Math.sin(an)*r;o.push([path[i][0]+N[i][0]*c+Bv[0]*s,path[i][1]+N[i][1]*c+Bv[1]*s,path[i][2]+N[i][2]*c+Bv[2]*s])}return o}
 if(cap!==false)rings.push(ring(0,0));for(i=0;i<n;i++)rings.push(ring(i,typeof rad==='function'?rad(i/(n-1),i):rad));if(cap!==false)rings.push(ring(n-1,0));
 grid(m,rings.length-1,seg,function(uu,vv){return rings[Math.round(uu*(rings.length-1))][Math.round(vv*seg)]})}
function fin(m){var V=m.v,I=m.i,n=V.length/3,map={},id=new Int32Array(n),i,key,N=new Float32Array(V.length);
 for(i=0;i<n;i++){key=Math.round(V[3*i]*300)+','+Math.round(V[3*i+1]*300)+','+Math.round(V[3*i+2]*300);if(map[key]===undefined)map[key]=i;id[i]=map[key]}
 for(i=0;i<I.length;i+=3){var a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=V[b]-V[a],uy=V[b+1]-V[a+1],uz=V[b+2]-V[a+2],vx=V[c]-V[a],vy=V[c+1]-V[a+1],vz=V[c+2]-V[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;[I[i],I[i+1],I[i+2]].forEach(function(q){var w=id[q]*3;N[w]+=nx;N[w+1]+=ny;N[w+2]+=nz})}
 var buf=new Float32Array(n*6),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
 for(i=0;i<n;i++){var w=id[i]*3,l=Math.hypot(N[w],N[w+1],N[w+2])||1;buf[i*6]=V[i*3];buf[i*6+1]=V[i*3+1];buf[i*6+2]=V[i*3+2];buf[i*6+3]=N[w]/l;buf[i*6+4]=N[w+1]/l;buf[i*6+5]=N[w+2]/l;for(var d=0;d<3;d++){if(V[i*3+d]<mn[d])mn[d]=V[i*3+d];if(V[i*3+d]>mx[d])mx[d]=V[i*3+d]}}
 return{buf:buf,idx:n>65535?new Uint32Array(I):new Uint16Array(I),n:I.length,c:[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2],r:Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2}}
function sym(f){f(-1);f(1)}
function mp(s,p){return p.map(function(q){return[q[0]*s,q[1],q[2]]})}
function X(s,p){return[p[0]*s,p[1],p[2]]}
function S(m,col,tag){return{m:m,col:col,tag:tag||''}}
/* ================= shared body paths ================= */
var SPINE=cr([[0,9.6,-.55],[0,10.3,-.42],[0,11,-.45],[0,12,-.72],[0,13,-.78],[0,13.8,-.55],[0,14.5,-.35]],8);
function spZ(y){for(var i=1;i<SPINE.length;i++){if(SPINE[i][1]>=y){var a=SPINE[i-1],b=SPINE[i],t=(y-a[1])/((b[1]-a[1])||1);return a[2]+(b[2]-a[2])*t}}return SPINE[SPINE.length-1][2]}
var AORTA=cr([[.3,12.4,.15],[.2,13.1,.05],[.45,13.4,-.2],[.35,13,-.45],[.28,12,-.5],[.2,10.5,-.45],[0,9.4,-.4]],6);
var AORTA_TOP=AORTA.slice(0,24);
function legA(s){return mp(s,cr([[0,9.4,-.4],[.4,8.9,-.2],[.85,7.5,.2],[.85,4.8,.1],[.85,2.5,.05],[.85,.8,.1],[.85,.3,.5]],5))}
function armA(s){return mp(s,cr([[.25,13.3,0],[.9,13.95,.05],[1.8,13.6,.15],[2.0,12,.18],[2.12,10.8,.2],[2.3,9.4,.28],[2.42,8.2,.32]],5))}
function headA(s){return mp(s,cr([[.2,13.3,.1],[.38,14.4,.25],[.4,15.6,.3]],5))}
function legV(s){return mp(s,cr([[.2,9.4,-.4],[.55,8.9,-.35],[.75,7.5,.05],[.75,4.8,-.05],[.75,2.5,-.08],[.75,.8,-.05],[.75,.3,.4]],5))}
function armV(s){return mp(s,cr([[-.25,13.4,.05],[.9,13.9,-.0],[1.75,13.55,.0],[1.95,12,.05],[2.05,10.8,.08],[2.25,9.4,.15],[2.37,8.2,.2]],5))}
function headV(s){return mp(s,cr([[-.25,13.6,.05],[.35,14.4,.15],[.42,15.5,.2]],5))}
var SVC=cr([[-.3,12.3,.2],[-.25,13.6,.05]],4),IVC=cr([[-.3,12,.0],[-.25,11.2,-.15],[-.2,10,-.4],[.1,9.4,-.4]],5);
function armN(s){return mp(s,cr([[0,13.6,-.5],[.9,13.6,-.3],[1.7,13.5,-.1],[1.95,12,-.05],[2.1,10.8,0],[2.3,9.4,.1],[2.45,8.2,.18]],5))}
function legN(s){return mp(s,cr([[0,9.9,-.62],[.5,9,-.8],[.9,8,-.5],[.9,6.5,-.3],[.85,4.8,-.15],[.85,3,-.1],[.85,.9,0],[.85,.3,.5]],5))}
var CORD=SPINE.filter(function(p){return p[1]>=9.9&&p[1]<=14.4}).map(function(p){return[0,p[1],p[2]-.27]});
var VAGUS=function(s){return mp(s,cr([[.12,14.4,-.5],[.38,14.3,.1],[.36,13,.12],[.3,12,.15],[.35,11,.1],[.5,10.6,.3]],5))};
var PUL_A=function(s){return mp(s,cr([[.12,12.1,.5],[.05,12.5,.45],[.5,12.55,.25],[1.1,12.4,.05]],5))};
var PUL_V=function(s){return mp(s,cr([[.95,12.2,-.1],[.7,12.35,-.1],[.3,12.5,-.1]],5))};
var ESO=cr([[0,14.5,-.1],[0,13,-.25],[.1,11.6,-.1],[.4,10.9,.15]],5);
var SI=(function(){var p=[[.05,10,.5]],r,k;for(r=0;r<6;r++){var y=9.8-r*.2,dir=r%2?-1:1;for(k=0;k<8;k++){var xx=dir*(-.9+k*.257);p.push([xx,y+.05*Math.sin(k*1.9+r),.4+.2*Math.sin(k*1.7+r*2)])}}p.push([-1,8.8,.5]);return cr(p,3)})();
var LI=cr([[-1.05,8.8,.5],[-1.15,9.5,.45],[-1.15,10.3,.45],[-1,10.55,.5],[-.5,10.35,.7],[0,10.2,.75],[.5,10.35,.7],[1.05,10.55,.45],[1.2,10,.35],[1.2,9,.3],[1,8.5,.2],[.5,8.3,.3],[.1,8.5,.1],[0,8.1,-.25]],5);
var STOMACH_C=[.7,10.5,.38];
/* ================= organ builders ================= */
var BONE='#e6dcc3',MUS='#b04a3c',B={};
B.skull=function(){var m=new Mesh();ell(m,[0,15.9,-.05],[.85,.92,.98],null,16,11);ell(m,[0,15.1,.55],[.6,.72,.5],null,12,8);sym(function(s){ell(m,[s*.65,15.4,.5],[.2,.12,.24],null,8,6)});ell(m,[0,15.5,.98],[.1,.24,.14],null,6,5);
 tube(m,cr([[-.65,15.2,.05],[-.58,14.65,.25],[-.3,14.35,.7],[0,14.3,.85],[.3,14.35,.7],[.58,14.65,.25],[.65,15.2,.05]],6),.09,6);return[S(m,BONE)]};
B.spine=function(){var m=new Mesh(),i;for(i=0;i<24;i++){var t=i/23,y=14.45-t*4.55,z=spZ(y),w=.2+.2*t;ell(m,[0,y,z],[w,.085,.17+.1*t],null,10,5);ell(m,[0,y+.02,z-.3],[.05,.12,.2],[.4,0,0],6,4);ell(m,[0,y,z-.18],[.3+.3*t,.04,.06],null,8,4)}
 ell(m,[0,9.4,spZ(9.6)-.1],[.5,.5,.15],[-.4,0,0],10,6);ell(m,[0,8.8,-.35],[.1,.3,.08],[-.3,0,0],6,4);return[S(m,BONE)]};
B.ribs=function(){var m=new Mesh(),A=[.95,1.1,1.25,1.4,1.5,1.58,1.62,1.62,1.58,1.5,1.35,1.2],ZF=[.7,.78,.85,.9,.92,.92,.9,.88,.85,.8,.6,.45],PM=[3.14,3.14,3.14,3.14,3.14,3.14,3.14,2.7,2.5,2.4,1.7,1.5];
 for(var k=0;k<12;k++){sym(function(s){var y0=13.7-k*.27,zs=spZ(y0)+.0,pts=[];for(var j=0;j<=12;j++){var ps=j/12*PM[k];pts.push([s*(.25+(A[k]-.25)*Math.sin(ps)),y0-.55*ps/3.14,zs+(ZF[k]-zs)*(1-Math.cos(ps))/2])}tube(m,pts,.05,5)})}return[S(m,BONE)]};
B.sternum=function(){var m=new Mesh();ell(m,[0,12.9,.93],[.28,1.1,.09],[-.05,0,0],8,6);ell(m,[0,13.95,.8],[.35,.2,.09],null,8,5);ell(m,[0,11.7,.96],[.08,.25,.06],null,6,4);return[S(m,BONE)]};
B.clav=function(){var m=new Mesh();sym(function(s){tube(m,mp(s,cr([[.12,13.75,.55],[.7,13.95,.5],[1.3,13.95,.2],[1.75,13.85,.0]],6)),.07,6)});return[S(m,BONE)]};
B.scap=function(){var m=new Mesh();sym(function(s){ell(m,[s*1.3,13.1,-.78],[.55,.7,.06],[.25,0,s*.15],10,6)});return[S(m,BONE)]};
B.hum=function(){var m=new Mesh();sym(function(s){tube(m,mp(s,cr([[1.85,13.75,0],[2,12.4,0],[2.12,10.9,-.02]],6)),.13,6);ell(m,[s*1.8,13.7,0],[.24,.24,.24],null,8,6);ell(m,[s*2.12,10.85,0],[.2,.15,.15],null,8,5)});return[S(m,BONE)]};
B.fore=function(){var m=new Mesh();sym(function(s){tube(m,mp(s,cr([[2.15,10.85,.1],[2.3,9.5,.15],[2.42,8.35,.22]],5)),.07,5);tube(m,mp(s,cr([[2.08,10.85,-.08],[2.22,9.5,-.05],[2.32,8.4,0]],5)),.07,5);ell(m,[s*2.4,8.3,.15],[.14,.1,.1],null,6,4)});return[S(m,BONE)]};
B.hand=function(){var m=new Mesh();sym(function(s){ell(m,[s*2.45,7.95,.23],[.28,.4,.09],null,8,6);[-.2,-.08,.03,.13,.22].forEach(function(dx,i){tube(m,mp(s,[[2.45+dx,7.7,.23],[2.47+dx*1.2,7.2-(i===2?.1:0),.25],[2.48+dx*1.3,6.8-(i===2?.2:i===0||i===4?-.2:0),.26]]),.035,4)})});return[S(m,BONE)]};
B.pelv=function(){var m=new Mesh();sym(function(s){ell(m,[s*1.15,9.7,-.1],[.75,.72,.22],[0,0,s*.35],10,6);ell(m,[s*.95,8.7,.1],[.28,.5,.2],null,8,5);ell(m,[s*.75,8.95,.0],[.2,.2,.2],null,6,4)});tube(m,cr([[-.4,8.5,.6],[0,8.3,.75],[.4,8.5,.6]],5),.09,5);ell(m,[0,9.5,-.45],[.45,.6,.14],[-.4,0,0],8,6);return[S(m,BONE)]};
B.fem=function(){var m=new Mesh();sym(function(s){tube(m,mp(s,cr([[.95,8.85,0],[.95,6.8,.1],[.85,4.85,.1]],6)),.17,6);ell(m,[s*.7,8.95,0],[.3,.3,.3],null,8,6);ell(m,[s*.85,4.75,.05],[.3,.18,.25],null,8,5);ell(m,[s*.85,4.62,.36],[.14,.18,.06],null,6,4)});return[S(m,BONE)]};
B.tib=function(){var m=new Mesh();sym(function(s){tube(m,mp(s,cr([[.8,4.55,.05],[.82,2.7,0],[.85,.95,0]],5)),.13,6);tube(m,mp(s,cr([[1.1,4.4,0],[1.1,2.7,-.02],[1.05,.95,-.02]],5)),.06,5);ell(m,[s*.85,.8,0],[.2,.12,.15],null,6,4)});return[S(m,BONE)]};
B.foot=function(){var m=new Mesh();sym(function(s){ell(m,[s*.85,.28,.45],[.3,.2,.75],null,8,6);ell(m,[s*.85,.2,1.15],[.3,.12,.15],null,6,4)});return[S(m,BONE)]};
/* muscles */
function MU(list){return function(){var m=new Mesh();list(m);return[S(m,MUS)]}}
B.trap=MU(function(m){ell(m,[0,13.6,-.85],[1.5,1.3,.14],[.1,0,0],12,8);sym(function(s){tube(m,mp(s,[[.3,14.2,-.3],[.35,14.35,.3],[.55,14.0,.4]]),.2,6)})});
B.delt=MU(function(m){sym(function(s){ell(m,[s*1.95,13.65,0],[.5,.7,.5],null,10,7)})});
B.pec=MU(function(m){sym(function(s){ell(m,[s*.85,12.6,.85],[.85,.62,.2],[-.3,0,s*.15],10,7)})});
B.bic=MU(function(m){sym(function(s){ell(m,[s*2.05,12.3,.25],[.28,1.05,.28],null,8,7)})});
B.tric=MU(function(m){sym(function(s){ell(m,[s*2.05,12.3,-.25],[.3,1.05,.3],null,8,7)})});
B.fmus=MU(function(m){sym(function(s){ell(m,[s*2.3,9.6,.1],[.3,1.2,.28],null,8,7)})});
B.abs=MU(function(m){for(var r=0;r<3;r++)sym(function(s){ell(m,[s*.32,11.4-r*.42,.88],[.3,.18,.14],null,8,5)})});
B.obl=MU(function(m){sym(function(s){ell(m,[s*1.35,10.9,.35],[.42,1.3,.4],null,8,7)})});
B.lat=MU(function(m){sym(function(s){ell(m,[s*1.1,11.8,-.8],[.8,1.5,.18],[0,0,s*.25],10,7)})});
B.glut=MU(function(m){sym(function(s){ell(m,[s*.85,8.7,-.72],[.78,.8,.52],null,10,7)})});
B.quad=MU(function(m){sym(function(s){ell(m,[s*.95,6.8,.38],[.5,1.9,.48],null,10,8)})});
B.ham=MU(function(m){sym(function(s){ell(m,[s*.95,6.8,-.3],[.45,1.8,.4],null,10,8)})});
B.calf=MU(function(m){sym(function(s){ell(m,[s*.85,3.1,-.22],[.36,1.3,.34],null,8,7);ell(m,[s*.85,3,.2],[.22,1.2,.2],null,8,6)})});
/* nervous */
B.brain=function(){var a=new Mesh(),b=new Mesh(),c=new Mesh();sym(function(s){ell(a,[s*.38,16,.05],[.4,.55,.8],null,16,10,.06)});ell(b,[0,15.2,-.62],[.5,.28,.32],null,12,7,.05);tube(c,cr([[0,15.3,-.1],[0,14.8,-.4],[0,14.4,-.6]],5),.15,7);return[S(a,'#e9a8b8'),S(b,'#c98a9d'),S(c,'#e3c7a8')]};
B.cord=function(){var m=new Mesh();tube(m,CORD,.09,6);return[S(m,'#f3e6a0')]};
B.nerv=function(){var m=new Mesh();sym(function(s){tube(m,armN(s),.035,4);tube(m,legN(s),.045,4)});return[S(m,'#f2d44f')]};
B.vagus=function(){var m=new Mesh();sym(function(s){tube(m,VAGUS(s),.03,4)});return[S(m,'#f2b84f')]};
B.eyes=function(){var m=new Mesh(),n=new Mesh();sym(function(s){ell(m,[s*.33,15.8,.88],[.17,.17,.17],null,8,6);tube(n,mp(s,[[.3,15.8,.75],[.2,15.8,.3],[.08,15.7,-.1]]),.035,4)});return[S(m,'#f4f4f4'),S(n,'#f2d44f')]};
/* circulatory */
B.heart=function(){var lv=new Mesh(),rv=new Mesh(),ra=new Mesh(),la=new Mesh();ell(lv,[.55,11.65,.2],[.38,.55,.34],[0,0,.45],12,8);ell(rv,[.12,11.85,.5],[.4,.48,.3],[0,0,.3],12,8);ell(ra,[-.32,12.15,.28],[.27,.38,.27],null,10,7);ell(la,[.3,12.5,-.12],[.3,.24,.28],null,10,7);
 return[S(lv,'#b3202d','v'),S(rv,'#c0392b','v'),S(ra,'#d6667a','a'),S(la,'#d6667a','a')]};
B.art=function(){var m=new Mesh();tube(m,AORTA,.16,8);sym(function(s){tube(m,legA(s),.09,6);tube(m,armA(s),.07,6);tube(m,headA(s),.06,6)});return[S(m,'#e23b3b')]};
B.vein=function(){var m=new Mesh();tube(m,SVC,.14,7);tube(m,IVC,.15,7);sym(function(s){tube(m,legV(s),.08,6);tube(m,armV(s),.06,6);tube(m,headV(s),.06,6)});return[S(m,'#3b6fe2')]};
B.pulm=function(){var a=new Mesh(),v=new Mesh();sym(function(s){tube(a,PUL_A(s),.09,6);tube(v,PUL_V(s),.08,6)});return[S(a,'#4a67d6'),S(v,'#e04848')]};
/* respiratory */
B.trach=function(){var m=new Mesh();tube(m,cr([[0,14.6,.25],[0,13.8,.1],[0,12.9,0]],6),function(t,i){return .12+.025*Math.sin(i*2.6)},8);var br=new Mesh();
 function branch(p,d,len,r,depth,s){if(depth<=0||r<.012)return;var q=[p[0]+d[0]*len,p[1]+d[1]*len,p[2]+d[2]*len];tube(br,[p,q],r,5,false);
  var a1=[d[0]+.5*s*.8,d[1]-.2,d[2]+.35],a2=[d[0]+.4*s*.3,d[1]-.7,d[2]-.3],n1=Math.hypot(a1[0],a1[1],a1[2]),n2=Math.hypot(a2[0],a2[1],a2[2]);branch(q,[a1[0]/n1,a1[1]/n1,a1[2]/n1],len*.78,r*.72,depth-1,s);branch(q,[a2[0]/n2,a2[1]/n2,a2[2]/n2],len*.78,r*.72,depth-1,s)}
 sym(function(s){tube(br,mp(s,cr([[.0,12.9,0],[.25,12.7,0],[.55,12.3,.05]],4)),.075,6,false);branch([s*.55,12.3,.05],[s*.5,-.7,0],.55,.06,4,s)});return[S(m,'#bcd7e6'),S(br,'#d9b0b6')]};
B.lungR=function(){var m=new Mesh();ell(m,[-1.1,12.7,0],[.62,.6,.6],null,12,8);ell(m,[-1.15,11.8,.28],[.6,.35,.45],null,12,8);ell(m,[-1.05,11.35,-.2],[.68,.65,.62],null,12,8);return[S(m,'#e8a0a8','l')]};
B.lungL=function(){var m=new Mesh();ell(m,[1.2,12.5,0],[.55,.85,.6],null,12,8);ell(m,[1.15,11.4,-.2],[.62,.65,.62],null,12,8);return[S(m,'#e8a0a8','l')]};
B.diaph=function(){var m=new Mesh();grid(m,20,6,function(u,v){var th=u*6.2832,r=v;return[1.7*r*Math.cos(th),10.75+.8*(1-r*r),.05+1.0*r*Math.sin(th)]});return[S(m,'#c26a5a','d')]};
/* digestive */
B.eso=function(){var m=new Mesh();tube(m,ESO,.11,7);return[S(m,'#d98c6c')]};
B.stom=function(){var m=new Mesh();ell(m,[.75,10.5,.38],[.5,.62,.38],[0,0,.5],12,8);ell(m,[.85,11,.2],[.4,.3,.3],null,10,6);tube(m,cr([[.5,10,.5],[.3,9.9,.55],[.05,10,.55]],4),.16,7);return[S(m,'#e0866b','s')]};
B.liver=function(){var m=new Mesh();ell(m,[-.8,10.9,.35],[1.15,.65,.6],[0,0,.1],14,9);ell(m,[.35,11,.55],[.6,.4,.35],null,10,6);return[S(m,'#7a3b2a')]};
B.gall=function(){var m=new Mesh();ell(m,[-.55,10.2,.72],[.14,.28,.12],[0,0,.3],8,6);return[S(m,'#4ea35a')]};
B.panc=function(){var m=new Mesh();ell(m,[.1,10.1,.0],[1.1,.15,.18],[0,0,.1],10,6);return[S(m,'#e8c06a')]};
B.si=function(){var m=new Mesh();tube(m,SI,.14,6);return[S(m,'#e7a9a0')]};
B.li=function(){var m=new Mesh();tube(m,LI,function(t,i){return .19+.03*Math.sin(i*2.2)},7);tube(m,[[-1.05,8.8,.5],[-1.2,8.5,.45],[-1.3,8.3,.5]],.04,4);return[S(m,'#c98263')]};
/* translucent body outline */
B.skin=function(){var m=new Mesh(),T=[[8,1.55,.8,.85],[9,1.7,.95,.95],[10.3,1.4,1.05,.85],[11.5,1.6,1.1,.9],[12.6,1.85,1.15,.95],[13.7,1.9,.85,.8],[14.3,.5,.45,.45]];
 function at(y){for(var i=1;i<T.length;i++)if(y<=T[i][0]){var a=T[i-1],b=T[i],t=(y-a[0])/(b[0]-a[0]);return[1,2,3].map(function(k){return a[k]+(b[k]-a[k])*t})}return T[T.length-1].slice(1)}
 grid(m,14,20,function(u,v){var y=8+u*6.3,w=at(y),th=v*6.2832,sn=Math.sin(th);return[w[0]*Math.cos(th),y,(sn>0?w[1]:w[2])*sn]});
 ell(m,[0,15.9,0],[.92,1.05,1.05],null,14,10);tube(m,[[0,14.2,0],[0,14.9,.05]],.45,10);
 sym(function(s){tube(m,mp(s,cr([[1.9,13.6,0],[2.1,10.9,0],[2.4,8.3,.2],[2.5,7,.25]],5)),function(t){return .55-.28*t},8);tube(m,mp(s,cr([[.95,8.7,0],[.9,4.7,.1],[.85,.8,0]],6)),function(t){return .8-.45*t},8);ell(m,[s*.85,.3,.45],[.35,.25,.8],null,8,6)});
 return[S(m,'#8fd3ff')]};
/* ================= part table: id, system, EN/ML name, function, location ================= */
var SYSN={sk:['Skeleton','അസ്ഥികൂടം'],mu:['Muscles','പേശികൾ'],ne:['Nervous','നാഡീവ്യവസ്ഥ'],ci:['Circulatory','രക്തചംക്രമണം'],re:['Respiratory','ശ്വസനവ്യവസ്ഥ'],di:['Digestive','ദഹനവ്യവസ്ഥ']};
function R(id,sy,n,nm,f,fm,l,lm){return{id:id,sys:sy,n:n,nm:nm,f:f,fm:fm,l:l,lm:lm}}
var PARTS=[
R('skull','sk','Skull','തലയോട്ടി','Protects the brain and gives the face its shape.','തലച്ചോറിനെ സംരക്ഷിക്കുകയും മുഖത്തിന് ആകൃതി നൽകുകയും ചെയ്യുന്നു.','Head','തല'),
R('spine','sk','Vertebral column (spine)','നട്ടെല്ല്','Supports the body, lets us bend and protects the spinal cord.','ശരീരത്തെ താങ്ങുന്നു, വളയാൻ സഹായിക്കുന്നു, സുഷുമ്നാ നാഡിയെ സംരക്ഷിക്കുന്നു.','Back, from neck to hips','പുറം, കഴുത്ത് മുതൽ ഇടുപ്പ് വരെ'),
R('ribs','sk','Ribs','വാരിയെല്ലുകൾ','12 pairs of curved bones that protect the heart and lungs and help breathing.','ഹൃദയത്തെയും ശ്വാസകോശത്തെയും സംരക്ഷിക്കുന്ന 12 ജോഡി വളഞ്ഞ എല്ലുകൾ; ശ്വസനത്തിനും സഹായിക്കുന്നു.','Chest','നെഞ്ച്'),
R('sternum','sk','Breastbone (sternum)','നെഞ്ചെല്ല്','Joins the ribs at the front and protects the heart.','മുൻഭാഗത്ത് വാരിയെല്ലുകളെ ബന്ധിപ്പിക്കുകയും ഹൃദയത്തെ സംരക്ഷിക്കുകയും ചെയ്യുന്നു.','Middle of the chest','നെഞ്ചിന്റെ നടുവിൽ'),
R('clav','sk','Collarbones (clavicles)','അക്ഷകാസ്ഥി (കോളർ ബോൺ)','Hold the shoulders in place and link the arms to the body.','തോളുകളെ ഉറപ്പിച്ചു നിർത്തുകയും കൈകളെ ശരീരവുമായി ബന്ധിപ്പിക്കുകയും ചെയ്യുന്നു.','Top of the chest','നെഞ്ചിന്റെ മുകൾഭാഗം'),
R('scap','sk','Shoulder blades (scapulae)','തോൾഫലകം (സ്കാപ്പുല)','Flat bones that give the arm muscles a base to move from.','കൈ ചലിപ്പിക്കുന്ന പേശികൾക്ക് ആധാരമാകുന്ന പരന്ന എല്ലുകൾ.','Upper back','പുറത്തിന്റെ മുകൾഭാഗം'),
R('hum','sk','Upper arm bone (humerus)','മേൽകൈയെല്ല് (ഹ്യൂമറസ്)','The long bone of the upper arm; it lets the arm lift and swing.','മേൽകൈയിലെ നീളമുള്ള എല്ല്; കൈ ഉയർത്താനും വീശാനും സഹായിക്കുന്നു.','Between shoulder and elbow','തോളിനും കൈമുട്ടിനും ഇടയിൽ'),
R('fore','sk','Forearm bones (radius and ulna)','കൈത്തണ്ടയെല്ലുകൾ (റേഡിയസ്, അൾന)','Two bones that let the forearm and wrist twist.','കൈത്തണ്ടയും കൈക്കുഴയും തിരിക്കാൻ സഹായിക്കുന്ന രണ്ട് എല്ലുകൾ.','Between elbow and wrist','കൈമുട്ടിനും കൈക്കുഴയ്ക്കും ഇടയിൽ'),
R('hand','sk','Hand bones','കൈയിലെ എല്ലുകൾ','Many small bones that let the hand grip and write.','പിടിക്കാനും എഴുതാനും സഹായിക്കുന്ന ചെറിയ എല്ലുകൾ.','Hands','കൈകൾ'),
R('pelv','sk','Pelvis','ഇടുപ്പെല്ല്','Supports the upper body, protects organs in the lower belly and connects to the legs.','ശരീരത്തിന്റെ മുകൾഭാഗം താങ്ങുന്നു, അടിവയറ്റിലെ അവയവങ്ങളെ സംരക്ഷിക്കുന്നു, കാലുകളുമായി ബന്ധിപ്പിക്കുന്നു.','Hips','ഇടുപ്പ്'),
R('fem','sk','Thigh bone (femur)','തുടയെല്ല് (ഫീമർ)','The longest and strongest bone in the body.','ശരീരത്തിലെ ഏറ്റവും നീളമുള്ളതും ശക്തവുമായ എല്ല്.','Thigh','തുട'),
R('tib','sk','Shin bones (tibia and fibula)','കണങ്കാലെല്ലുകൾ (ടിബിയ, ഫിബുല)','Carry the body\'s weight below the knee.','കാൽമുട്ടിന് താഴെ ശരീരഭാരം താങ്ങുന്നു.','Lower leg','കണങ്കാൽ'),
R('foot','sk','Foot bones','പാദത്തിലെ എല്ലുകൾ','Support the body and help us stand, walk and run.','നിൽക്കാനും നടക്കാനും ഓടാനും സഹായിക്കുന്നു.','Feet','പാദങ്ങൾ'),
R('trap','mu','Trapezius','ട്രപ്പീസിയസ്','Moves and steadies the shoulder blades and neck.','തോൾഫലകങ്ങളെയും കഴുത്തിനെയും ചലിപ്പിക്കുകയും ഉറപ്പിക്കുകയും ചെയ്യുന്നു.','Upper back and neck','മുകൾ പുറവും കഴുത്തും'),
R('delt','mu','Deltoid','തോൾപേശി (ഡെൽറ്റോയിഡ്)','Lifts the arm up and out to the side.','കൈ വശങ്ങളിലേക്ക് ഉയർത്തുന്നു.','Shoulder','തോൾ'),
R('pec','mu','Pectoralis major','നെഞ്ചുപേശി','Pulls the arm across the chest; used in pushing.','കൈ നെഞ്ചിനു കുറുകെ വലിക്കുന്നു, തള്ളാൻ സഹായിക്കുന്നു.','Chest','നെഞ്ച്'),
R('bic','mu','Biceps','ബൈസെപ്സ്','Bends the elbow.','കൈമുട്ട് മടക്കുന്നു.','Front of the upper arm','മേൽകൈയുടെ മുൻഭാഗം'),
R('tric','mu','Triceps','ട്രൈസെപ്സ്','Straightens the elbow.','കൈമുട്ട് നിവർത്തുന്നു.','Back of the upper arm','മേൽകൈയുടെ പിൻഭാഗം'),
R('fmus','mu','Forearm muscles','കൈത്തണ്ട പേശികൾ','Move the wrist and fingers.','കൈക്കുഴയും വിരലുകളും ചലിപ്പിക്കുന്നു.','Forearm','കൈത്തണ്ട'),
R('abs','mu','Abdominal muscles (rectus abdominis)','ഉദരപേശികൾ','Bend the body forward and hold the belly in.','ശരീരം മുന്നോട്ട് വളയ്ക്കാനും വയർ ഉള്ളിലേക്ക് പിടിക്കാനും സഹായിക്കുന്നു.','Front of the belly','വയറിന്റെ മുൻഭാഗം'),
R('obl','mu','Oblique muscles','ചരിഞ്ഞ ഉദരപേശികൾ','Twist and bend the body sideways.','ശരീരം തിരിക്കാനും വശങ്ങളിലേക്ക് വളയ്ക്കാനും സഹായിക്കുന്നു.','Sides of the belly','വയറിന്റെ വശങ്ങൾ'),
R('lat','mu','Latissimus dorsi','ലാറ്റിസിമസ് ഡോർസി (മുതുകുപേശി)','Pulls the arms down and back; used in climbing and swimming.','കൈകളെ താഴേക്കും പിന്നിലേക്കും വലിക്കുന്നു; കയറാനും നീന്താനും സഹായിക്കുന്നു.','Sides of the back','പുറത്തിന്റെ വശങ്ങൾ'),
R('glut','mu','Gluteus maximus','ഇടുപ്പുപേശി (ഗ്ലൂട്ടിയസ്)','The largest muscle; it straightens the hip when we stand or climb.','ഏറ്റവും വലിയ പേശി; നിൽക്കാനും കയറാനും ഇടുപ്പ് നിവർത്തുന്നു.','Buttocks','നിതംബം'),
R('quad','mu','Quadriceps','തുടപേശി (ക്വാഡ്രിസെപ്സ്)','Straightens the knee for walking, running and kicking.','നടക്കാനും ഓടാനും തൊഴിക്കാനും കാൽമുട്ട് നിവർത്തുന്നു.','Front of the thigh','തുടയുടെ മുൻഭാഗം'),
R('ham','mu','Hamstrings','ഹാംസ്ട്രിംഗ്സ്','Bend the knee and help move the hip.','കാൽമുട്ട് മടക്കുന്നു, ഇടുപ്പ് ചലിപ്പിക്കാൻ സഹായിക്കുന്നു.','Back of the thigh','തുടയുടെ പിൻഭാഗം'),
R('calf','mu','Calf muscles','കണങ്കാൽ പേശികൾ','Lift the heel when we walk, run or stand on tiptoe.','നടക്കുമ്പോഴും ഓടുമ്പോഴും പാദത്തിന്റെ പിൻഭാഗം ഉയർത്തുന്നു.','Lower leg','കണങ്കാൽ'),
R('brain','ne','Brain','തലച്ചോറ്','The control centre: thinking, memory, feelings and controlling the body.','ചിന്ത, ഓർമ്മ, വികാരങ്ങൾ, ശരീരനിയന്ത്രണം എന്നിവയുടെ നിയന്ത്രണകേന്ദ്രം.','Inside the skull','തലയോട്ടിക്കുള്ളിൽ'),
R('cord','ne','Spinal cord','സുഷുമ്നാ നാഡി','Carries messages between the brain and the body.','തലച്ചോറിനും ശരീരത്തിനും ഇടയിൽ സന്ദേശങ്ങൾ എത്തിക്കുന്നു.','Inside the spine','നട്ടെല്ലിനുള്ളിൽ'),
R('nerv','ne','Nerves of the arms and legs','കൈകാലുകളിലെ നാഡികൾ','Carry signals to muscles and bring touch and pain back to the brain.','പേശികളിലേക്ക് സന്ദേശങ്ങൾ എത്തിക്കുകയും സ്പർശം, വേദന എന്നിവ തലച്ചോറിലെത്തിക്കുകയും ചെയ്യുന്നു.','Arms and legs','കൈകളും കാലുകളും'),
R('vagus','ne','Vagus nerve','വേഗസ് നാഡി','A long nerve that helps control heartbeat, breathing and digestion.','ഹൃദയമിടിപ്പ്, ശ്വസനം, ദഹനം എന്നിവ നിയന്ത്രിക്കാൻ സഹായിക്കുന്ന നീണ്ട നാഡി.','Neck and chest','കഴുത്തും നെഞ്ചും'),
R('eyes','ne','Eyes and optic nerves','കണ്ണുകൾ','Detect light and send pictures to the brain.','പ്രകാശം തിരിച്ചറിഞ്ഞ് ചിത്രം തലച്ചോറിലെത്തിക്കുന്നു.','Face','മുഖം'),
R('heart','ci','Heart','ഹൃദയം','A muscular pump with 4 chambers that pushes blood around the body.','ശരീരത്തിൽ രക്തം എത്തിക്കുന്ന 4 അറകളുള്ള പേശീപമ്പ്.','Middle of the chest, tilted to the left','നെഞ്ചിന്റെ നടുവിൽ, അല്പം ഇടതുവശത്തേക്ക്'),
R('art','ci','Arteries','ധമനികൾ','Carry oxygen-rich blood away from the heart. The biggest is the aorta.','ഓക്സിജൻ നിറഞ്ഞ രക്തം ഹൃദയത്തിൽ നിന്ന് കൊണ്ടുപോകുന്നു. ഏറ്റവും വലുത് മഹാധമനി (അയോർട്ട).','Throughout the body','ശരീരമാകെ'),
R('vein','ci','Veins','സിരകൾ','Carry used blood back to the heart. The biggest are the vena cavae.','ഉപയോഗിച്ച രക്തം ഹൃദയത്തിലേക്ക് തിരികെ കൊണ്ടുവരുന്നു. ഏറ്റവും വലുത് മഹാസിര.','Throughout the body','ശരീരമാകെ'),
R('pulm','ci','Pulmonary vessels','ശ്വാസകോശ രക്തക്കുഴലുകൾ','Carry blood to the lungs to pick up oxygen, and bring it back to the heart.','ഓക്സിജൻ ലഭിക്കാൻ രക്തം ശ്വാസകോശത്തിലേക്കും തിരികെ ഹൃദയത്തിലേക്കും എത്തിക്കുന്നു.','Between heart and lungs','ഹൃദയത്തിനും ശ്വാസകോശത്തിനും ഇടയിൽ'),
R('trach','re','Windpipe (trachea) and bronchi','ശ്വാസനാളം (ട്രക്കിയ), ബ്രോങ്കി','Carry air into the lungs through branching tubes.','ശാഖകളായി പിരിയുന്ന കുഴലുകളിലൂടെ വായുവിനെ ശ്വാസകോശത്തിലെത്തിക്കുന്നു.','Neck and chest','കഴുത്തും നെഞ്ചും'),
R('lungR','re','Right lung','വലത് ശ്വാസകോശം','Takes in oxygen and removes carbon dioxide. It has 3 lobes.','ഓക്സിജൻ സ്വീകരിക്കുകയും കാർബൺ ഡൈ ഓക്സൈഡ് പുറത്തുവിടുകയും ചെയ്യുന്നു. 3 ഭാഗങ്ങൾ (ലോബുകൾ) ഉണ്ട്.','Right side of the chest','നെഞ്ചിന്റെ വലതുവശം'),
R('lungL','re','Left lung','ഇടത് ശ്വാസകോശം','Same job as the right lung but has 2 lobes, leaving space for the heart.','വലത് ശ്വാസകോശത്തിന്റെ അതേ ജോലി; ഹൃദയത്തിന് സ്ഥലം നൽകാൻ 2 ലോബുകൾ മാത്രം.','Left side of the chest','നെഞ്ചിന്റെ ഇടതുവശം'),
R('diaph','re','Diaphragm','ഡയഫ്രം (ഉദരപടലം)','The main breathing muscle. It moves down to pull air in.','പ്രധാന ശ്വസനപേശി. താഴേക്ക് നീങ്ങി വായു ഉള്ളിലേക്ക് വലിക്കുന്നു.','Under the lungs','ശ്വാസകോശത്തിന് താഴെ'),
R('eso','di','Food pipe (oesophagus)','അന്നനാളം','Pushes food from the mouth to the stomach with squeezing waves.','ഞെരുക്കുന്ന തരംഗങ്ങളിലൂടെ ഭക്ഷണം വായിൽ നിന്ന് ആമാശയത്തിലെത്തിക്കുന്നു.','Neck and chest, behind the windpipe','കഴുത്തും നെഞ്ചും, ശ്വാസനാളത്തിന് പിന്നിൽ'),
R('stom','di','Stomach','ആമാശയം','Mixes food with acid and juices to break it down.','ആസിഡും ദഹനരസങ്ങളും കലർത്തി ഭക്ഷണം പൊടിക്കുന്നു.','Upper left belly','വയറിന്റെ മുകളിൽ ഇടതുവശം'),
R('liver','di','Liver','കരൾ','Cleans the blood, makes bile to digest fat and stores energy.','രക്തം ശുദ്ധീകരിക്കുന്നു, കൊഴുപ്പ് ദഹിപ്പിക്കാൻ പിത്തരസം ഉണ്ടാക്കുന്നു, ഊർജ്ജം സംഭരിക്കുന്നു.','Upper right belly','വയറിന്റെ മുകളിൽ വലതുവശം'),
R('gall','di','Gallbladder','പിത്താശയം','Stores bile from the liver until it is needed.','കരളിൽ നിന്നുള്ള പിത്തരസം ആവശ്യമാകുംവരെ സംഭരിക്കുന്നു.','Under the liver','കരളിന് താഴെ'),
R('panc','di','Pancreas','ആഗ്നേയഗ്രന്ഥി (പാൻക്രിയാസ്)','Makes digestive juices and insulin, which controls blood sugar.','ദഹനരസങ്ങളും രക്തത്തിലെ പഞ്ചസാര നിയന്ത്രിക്കുന്ന ഇൻസുലിനും ഉണ്ടാക്കുന്നു.','Behind the stomach','ആമാശയത്തിന് പിന്നിൽ'),
R('si','di','Small intestine','ചെറുകുടൽ','Absorbs nutrients from food into the blood. About 6 metres long.','ഭക്ഷണത്തിലെ പോഷകങ്ങൾ രക്തത്തിലേക്ക് ആഗിരണം ചെയ്യുന്നു. ഏകദേശം 6 മീറ്റർ നീളം.','Middle of the belly','വയറിന്റെ നടുവിൽ'),
R('li','di','Large intestine','വൻകുടൽ','Absorbs water and forms waste (stool).','വെള്ളം ആഗിരണം ചെയ്ത് മലം രൂപപ്പെടുത്തുന്നു.','Frames the small intestine','ചെറുകുടലിനെ ചുറ്റി')
];
var PI={};PARTS.forEach(function(p,i){p.idx=i;PI[p.id]=p});
/* ================= paths for demos ================= */
function rev(a){return a.slice().reverse()}
function mkPath(pts){var c=[0],i;for(i=1;i<pts.length;i++)c.push(c[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]));return{p:pts,c:c,len:c[c.length-1]||1}}
function at(P,s){s=Math.max(0,Math.min(P.len,s));var i=1;while(i<P.c.length-1&&P.c[i]<s)i++;var a=P.p[i-1],b=P.p[i],t=(s-P.c[i-1])/((P.c[i]-P.c[i-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
var ART=[],VEN=[],PA=[],PV=[],NERVE=[];
[-1,1].forEach(function(s){ART.push(mkPath(AORTA.concat(legA(s).slice(1))),mkPath(AORTA.slice(0,6).concat(armA(s))),mkPath(AORTA.slice(0,5).concat(headA(s))));
 VEN.push(mkPath(rev(legV(s)).concat(rev(IVC))),mkPath(rev(armV(s)).concat(rev(SVC))),mkPath(rev(headV(s)).concat(rev(SVC))));PA.push(mkPath(PUL_A(s)));PV.push(mkPath(PUL_V(s)));
 var top=[[0,15.8,0],[0,15.3,-.1]].concat(rev(CORD).filter(function(p){return p[1]>=13.6}));NERVE.push(mkPath(top.concat(armN(s).slice(1))));var low=[[0,15.8,0],[0,15.3,-.1]].concat(rev(CORD));NERVE.push(mkPath(low.concat(legN(s).slice(1))))});
var GUT=[mkPath([[0,14.6,.7],[0,14.5,.0]].concat(ESO)),mkPath(SI),mkPath(LI)];
function bump(x,a,b){return x>=a&&x<=b?Math.sin(Math.PI*(x-a)/(b-a)):0}
/* ================= WebGL ================= */
var VS='attribute vec3 aPos;attribute vec3 aNor;uniform mat4 uVP;uniform vec3 uC;uniform vec3 uOff;uniform float uSc;uniform mat3 uNM;varying vec3 vN;void main(){vec3 p=uC+(aPos-uC)*uSc+uOff;gl_Position=uVP*vec4(p,1.0);vN=uNM*aNor;}';
var FS='precision mediump float;varying vec3 vN;uniform vec3 uCol;uniform float uAlpha;uniform float uEmit;uniform float uPick;void main(){if(uPick>.5){gl_FragColor=vec4(uCol,1.0);return;}vec3 n=normalize(vN);if(n.z<0.0)n=-n;float d=max(dot(n,normalize(vec3(.35,.55,.75))),0.0);float h=.5+.5*n.y;vec3 c=uCol*(.3+.52*d+.2*h);c+=uCol*uEmit*.5+vec3(.28,.24,.0)*uEmit;float rim=pow(1.0-n.z,2.5);c+=vec3(.12,.18,.28)*rim*.6;gl_FragColor=vec4(c,uAlpha);}';
var PVS='attribute vec3 aP;uniform mat4 uVP;uniform float uSize;void main(){gl_Position=uVP*vec4(aP,1.0);gl_PointSize=uSize;}';
var PFS='precision mediump float;uniform vec3 uCol;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(uCol*(1.2-d),1.0);}';
function hex(c){return[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255]}
function prog(gl,v,f){function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link');return p}
/* ================= OBJ loader (for licensed real anatomy models) ================= */
function parseOBJ(txt,o){var m=new Mesh(),v=[],ls=txt.split('\n'),i,t,sc=o.scale||1,off=o.offset||[0,0,0];
 for(i=0;i<ls.length;i++){t=ls[i].trim().split(/\s+/);if(t[0]==='v')v.push([+t[1],+t[2],+t[3]]);else if(t[0]==='f'){var ix=t.slice(1).map(function(q){var k=parseInt(q.split('/')[0],10);return k<0?v.length+k:k-1});for(var k=1;k<ix.length-1;k++){var a=m.v.length/3;[ix[0],ix[k],ix[k+1]].forEach(function(q){var p=rot([v[q][0]*sc,v[q][1]*sc,v[q][2]*sc],o.rot);m.v.push(p[0]+off[0],p[1]+off[1],p[2]+off[2])});m.i.push(a,a+1,a+2)}}}
 return m}
/* ================= the lab ================= */
ANAT.supported=function(){try{var c=document.createElement('canvas');return!!(c.getContext('webgl')||c.getContext('experimental-webgl'))}catch(e){return false}};
ANAT.start=function(box){
 var J=window.J,SV=window.S,lang=J('anl','en'),sys=J('ans','sk'),sel=null,iso=false,demo=null,ghost=true,dirty=true,quiz=null,t0=performance.now(),raf=0,dead=false,lowEnd=(navigator.hardwareConcurrency||4)<=4;
 function T(a,b){return lang==='ml'?b:a}
 var root=E('div');box.appendChild(root);
 var chipRow=E('div','chips'),stage=E('div'),ctrl=E('div','card'),demoRow=E('div','card'),info=E('div','card'),quizBox=E('div','card');
 var cv=E('canvas');cv.style.cssText='width:100%;border-radius:12px;background:#02040f;display:block;touch-action:none;cursor:grab';
 var cap=E('div','');cap.style.cssText='position:absolute;left:8px;right:8px;bottom:8px;background:#000a;border-radius:10px;padding:8px 10px;font-size:13px;color:#fff;display:none';
 var hint=E('div','');hint.style.cssText='position:absolute;left:8px;top:8px;font-size:11px;color:#9aa6d6;pointer-events:none';
 stage.style.cssText='position:relative;margin-bottom:10px';stage.appendChild(cv);stage.appendChild(cap);stage.appendChild(hint);
 root.appendChild(chipRow);root.appendChild(stage);root.appendChild(ctrl);root.appendChild(demoRow);root.appendChild(info);root.appendChild(quizBox);
 var gl=cv.getContext('webgl',{antialias:false,alpha:false})||cv.getContext('experimental-webgl',{antialias:false});
 if(!gl){root.textContent='3D is not supported on this device.';return false}
 var P1=prog(gl,VS,FS),P2=prog(gl,PVS,PFS),u32=gl.getExtension('OES_element_index_uint');
 var U={};['uVP','uC','uOff','uSc','uNM','uCol','uAlpha','uEmit','uPick'].forEach(function(n){U[n]=gl.getUniformLocation(P1,n)});var V2={uVP:gl.getUniformLocation(P2,'uVP'),uSize:gl.getUniformLocation(P2,'uSize'),uCol:gl.getUniformLocation(P2,'uCol')};
 var pbuf=gl.createBuffer(),pdata=new Float32Array(3*400);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 /* camera */
 var cam={yaw:0,pitch:.08,dist:27,t:[0,8.4,0]},tt=[0,8.4,0],td=27,W=360,H=400;
 function size(){var w=Math.max(200,cv.clientWidth||340),d=lowEnd?1:Math.min(window.devicePixelRatio||1,1.5);W=Math.round(w*d);H=Math.round(w*1.12*d);cv.width=W;cv.height=H;cv.style.height=Math.round(w*1.12)+'px';dirty=true}
 size();window.addEventListener('resize',size);
 /* geometry on demand */
 function build(p){if(p.subs)return;p.subs=B[p.id]();p.subs.forEach(up)}
 function up(s){var g=fin(s.m);s.g=g;s.m=null;s.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,s.vb);gl.bufferData(gl.ARRAY_BUFFER,g.buf,gl.STATIC_DRAW);s.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,s.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.idx,gl.STATIC_DRAW);s.it=g.idx instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;s.rgb=hex(s.col)}
 var skin=null;function skinBuild(){if(!skin){skin=B.skin()[0];up(skin)}}
 /* visibility */
 function alphaOf(p){if(quiz&&quiz.t&&quiz.mode==='id')return p===quiz.t?1:(p.sys===quiz.t.sys?.28:0);if(quiz&&quiz.t&&quiz.mode==='find')return p.sys===quiz.t.sys?1:0;
  if(iso&&sel)return p===sel?1:0;if(demo&&demo.show)return demo.show(p);if(sys==='all')return(p.sys==='sk'||p.sys==='mu')?.16:1;return p.sys===sys?1:0}
 /* animation */
 var parts_pts=[];
 function anim(p,s,now){var sc=1,off=[0,0,0];if(!demo)return[sc,off];var t=now/1000;
  if(demo.k==='heart'&&p.id==='heart'){var ph=(t*.8)%1;sc=1-(s.tag==='a'?.13*bump(ph,0,.2):.16*bump(ph,.2,.55))}
  if(demo.k==='breath'){var k=.5-.5*Math.cos(6.2832*((t*.22)%1));if(s.tag==='l')sc=1+.1*k;if(s.tag==='d')off=[0,-.5*k,0]}
  if(demo.k==='digest'&&p.id==='stom'&&demo.stage===1)sc=1+.05*Math.sin(t*9);
  return[sc,off]}
 function updDemo(now){if(!demo)return;var t=now/1000;parts_pts=[];
  if(demo.k==='circ'){ART.forEach(function(P,i){pts(P,i,t,.9,[1,.25,.25],5)});VEN.forEach(function(P,i){pts(P,i+3,t,.9,[.3,.5,1],5)});PA.forEach(function(P,i){pts(P,i+7,t,.9,[.4,.55,1],4)});PV.forEach(function(P,i){pts(P,i+9,t,.9,[1,.4,.4],4)});demo.cap=T('Red dots: oxygen-rich blood leaves the heart through arteries. Blue dots: used blood returns through veins. The blood also visits the lungs to pick up oxygen.','ചുവപ്പ്: ഓക്സിജൻ നിറഞ്ഞ രക്തം ധമനികളിലൂടെ ഹൃദയത്തിൽ നിന്ന് പോകുന്നു. നീല: ഉപയോഗിച്ച രക്തം സിരകളിലൂടെ തിരിച്ചെത്തുന്നു. ഓക്സിജൻ ലഭിക്കാൻ രക്തം ശ്വാസകോശത്തിലൂടെയും കടന്നുപോകുന്നു.')}
  if(demo.k==='nerve'){var cyc=(t*.35),fw=Math.floor(cyc)%2===0,ph=cyc%1;NERVE.forEach(function(P,i){for(var j=0;j<3;j++){var s=(fw?ph:1-ph)*P.len-j*.35*(fw?1:-1);var q=at(P,s);parts_pts.push({p:q,c:j?[1,.8,.2]:[1,1,.7],sz:j?7:11})}});demo.cap=fw?T('Motor signal: the brain sends a message down the spinal cord and along the nerves to the hands and feet in a fraction of a second.','ചലന സന്ദേശം: തലച്ചോർ സുഷുമ്നാ നാഡിയിലൂടെയും നാഡികളിലൂടെയും ഒരു സെക്കൻഡിന്റെ അംശത്തിൽ കൈകാലുകളിലേക്ക് സന്ദേശം അയയ്ക്കുന്നു.'):T('Sensory signal: touch and pain travel back up the nerves to the brain.','സംവേദന സന്ദേശം: സ്പർശവും വേദനയും നാഡികളിലൂടെ തലച്ചോറിലേക്ക് തിരികെ എത്തുന്നു.')}
  if(demo.k==='digest'){var tt2=(t%24),q;if(tt2<5){demo.stage=0;q=at(GUT[0],tt2/5*GUT[0].len)}else if(tt2<9){demo.stage=1;var a=(tt2-5)*3;q=[STOMACH_C[0]+.25*Math.cos(a),STOMACH_C[1]+.25*Math.sin(a),STOMACH_C[2]]}else if(tt2<17){demo.stage=2;q=at(GUT[1],(tt2-9)/8*GUT[1].len)}else{demo.stage=3;q=at(GUT[2],(tt2-17)/7*GUT[2].len)}
   parts_pts.push({p:q,c:[1,.7,.2],sz:16});demo.cap=[T('Food travels down the oesophagus.','ഭക്ഷണം അന്നനാളത്തിലൂടെ താഴേക്ക് പോകുന്നു.'),T('Stomach: food is churned with acid.','ആമാശയം: ഭക്ഷണം ആസിഡുമായി കലർത്തുന്നു.'),T('Small intestine: nutrients are absorbed into the blood.','ചെറുകുടൽ: പോഷകങ്ങൾ രക്തത്തിലേക്ക് ആഗിരണം ചെയ്യുന്നു.'),T('Large intestine: water is absorbed and waste forms.','വൻകുടൽ: വെള്ളം ആഗിരണം ചെയ്ത് മലം രൂപപ്പെടുന്നു.')][demo.stage]}
  if(demo.k==='heart'){var ph2=(t*.8)%1;demo.cap=ph2<.2?T('Atria squeeze: blood moves into the ventricles.','ഏട്രിയകൾ ചുരുങ്ങുന്നു: രക്തം വെൻട്രിക്കിളുകളിലേക്ക് നീങ്ങുന്നു.'):ph2<.55?T('Ventricles squeeze: blood is pumped to the lungs and the body.','വെൻട്രിക്കിളുകൾ ചുരുങ്ങുന്നു: രക്തം ശ്വാസകോശത്തിലേക്കും ശരീരത്തിലേക്കും പമ്പ് ചെയ്യപ്പെടുന്നു.'):T('The heart relaxes and fills with blood.','ഹൃദയം അയഞ്ഞ് രക്തം നിറയുന്നു.')}
  if(demo.k==='breath'){var k2=(t*.22)%1;demo.cap=k2<.5?T('Breathe in: the diaphragm moves down and the lungs fill with air.','ശ്വാസമെടുക്കുന്നു: ഡയഫ്രം താഴേക്ക് നീങ്ങുന്നു, ശ്വാസകോശത്തിൽ വായു നിറയുന്നു.'):T('Breathe out: the diaphragm relaxes upward and air is pushed out.','ശ്വാസം വിടുന്നു: ഡയഫ്രം മുകളിലേക്ക് അയയുന്നു, വായു പുറത്തുപോകുന്നു.')}
  if(cap.textContent!==demo.cap){cap.textContent=demo.cap}}
 function pts(P,i,t,sp,col,sz){for(var j=0;j<8;j++){var s=((t*sp*3+j*P.len/8+i*1.3)%P.len);parts_pts.push({p:at(P,s),c:col,sz:sz})}}
 /* draw */
 function VP(){var e=[cam.t[0]+cam.dist*Math.sin(cam.yaw)*Math.cos(cam.pitch),cam.t[1]+cam.dist*Math.sin(cam.pitch),cam.t[2]+cam.dist*Math.cos(cam.yaw)*Math.cos(cam.pitch)],v=look(e,cam.t);return{m:mul(persp(.62,W/H,1,90),v),nm:v.nm}}
 function drawSubs(p,a,vp,pick,now){build(p);var emit=(!pick&&sel===p&&!quiz)?.55:(!pick&&quiz&&quiz.mode==='id'&&quiz.t===p?.5+.3*Math.sin(now/200):0);
  p.subs.forEach(function(s){var an=anim(p,s,now);gl.uniform1f(U.uSc,an[0]);gl.uniform3fv(U.uOff,an[1]);gl.uniform3fv(U.uC,s.g.c);if(pick){gl.uniform3f(U.uCol,(p.idx+1)/255,0,0);gl.uniform1f(U.uAlpha,1)}else{gl.uniform3fv(U.uCol,s.rgb);gl.uniform1f(U.uAlpha,a)}gl.uniform1f(U.uEmit,emit);
   gl.bindBuffer(gl.ARRAY_BUFFER,s.vb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,s.ib);gl.drawElements(gl.TRIANGLES,s.g.n,s.it,0)})}
 function scene(pick,now){var vp=VP();gl.viewport(0,0,W,H);gl.clearColor(pick?0:.008,pick?0:.016,pick?0:.06,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P1);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.uniformMatrix4fv(U.uVP,false,vp.m);gl.uniformMatrix3fv(U.uNM,false,vp.nm);gl.uniform1f(U.uPick,pick?1:0);gl.depthMask(true);
  var op=[],tr=[];PARTS.forEach(function(p){var a=alphaOf(p);if(a<=0)return;if(a>=.99)op.push([p,1]);else if(!pick)tr.push([p,a])});
  op.forEach(function(o){drawSubs(o[0],1,vp,pick,now)});
  if(!pick){gl.depthMask(false);tr.forEach(function(o){drawSubs(o[0],o[1],vp,false,now)});
   if(ghost){skinBuild();var s=skin;gl.uniform1f(U.uSc,1);gl.uniform3f(U.uOff,0,0,0);gl.uniform3fv(U.uC,s.g.c);gl.uniform3fv(U.uCol,s.rgb);gl.uniform1f(U.uAlpha,.09);gl.uniform1f(U.uEmit,0);gl.bindBuffer(gl.ARRAY_BUFFER,s.vb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,s.ib);gl.drawElements(gl.TRIANGLES,s.g.n,s.it,0)}
   if(parts_pts.length){gl.useProgram(P2);gl.disableVertexAttribArray(1);gl.uniformMatrix4fv(V2.uVP,false,vp.m);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.enableVertexAttribArray(0);var d=window.devicePixelRatio>1&&!lowEnd?1.4:1;
    parts_pts.forEach(function(q){pdata[0]=q.p[0];pdata[1]=q.p[1];pdata[2]=q.p[2];gl.bufferData(gl.ARRAY_BUFFER,pdata.subarray(0,3),gl.DYNAMIC_DRAW);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.uniform3fv(V2.uCol,q.c);gl.uniform1f(V2.uSize,q.sz*d*(W/380));gl.drawArrays(gl.POINTS,0,1)});gl.enableVertexAttribArray(1)}
   gl.depthMask(true)}}
 function frame(ts){if(dead)return;raf=requestAnimationFrame(frame);var now=ts-t0;
  var k=.14;if(Math.abs(cam.dist-td)>.01||Math.abs(cam.t[0]-tt[0])+Math.abs(cam.t[1]-tt[1])+Math.abs(cam.t[2]-tt[2])>.01){cam.dist+=(td-cam.dist)*k;for(var i=0;i<3;i++)cam.t[i]+=(tt[i]-cam.t[i])*k;dirty=true}
  if(!demo&&!dirty&&!(quiz&&quiz.t&&quiz.mode==='id'))return;if(demo)updDemo(now);scene(false,now);dirty=false}
 raf=requestAnimationFrame(frame);
 function pickAt(cx,cy){var r=cv.getBoundingClientRect(),x=Math.floor((cx-r.left)*W/r.width),y=Math.floor(H-(cy-r.top)*H/r.height),px=new Uint8Array(4);scene(true,performance.now()-t0);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);dirty=true;var id=px[0]-1;return id>=0&&id<PARTS.length&&px[1]===0?PARTS[id]:null}
 /* input */
 var ptr={},moved=0,pd=0;
 cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);ptr[e.pointerId]={x:e.clientX,y:e.clientY};moved=0;cv.style.cursor='grabbing';pd=pinchD()});
 cv.addEventListener('pointermove',function(e){var p=ptr[e.pointerId];if(!p)return;var ids=Object.keys(ptr);if(ids.length===1){var dx=e.clientX-p.x,dy=e.clientY-p.y;cam.yaw-=dx*.008;cam.pitch=Math.max(-1.3,Math.min(1.3,cam.pitch+dy*.006));moved+=Math.abs(dx)+Math.abs(dy)}p.x=e.clientX;p.y=e.clientY;if(ids.length===2){var d=pinchD();if(pd>0){td=cam.dist=Math.max(7,Math.min(44,cam.dist*pd/d));zs.value=td}pd=d;moved+=10}dirty=true});
 function pinchD(){var k=Object.keys(ptr);if(k.length<2)return 0;var a=ptr[k[0]],b=ptr[k[1]];return Math.hypot(a.x-b.x,a.y-b.y)}
 function up2(e){var had=ptr[e.pointerId];delete ptr[e.pointerId];cv.style.cursor='grab';if(had&&moved<7&&e.type==='pointerup')tap(pickAt(e.clientX,e.clientY));pd=0}
 cv.addEventListener('pointerup',up2);cv.addEventListener('pointercancel',up2);
 cv.addEventListener('wheel',function(e){e.preventDefault();td=cam.dist=Math.max(7,Math.min(44,cam.dist*(1+e.deltaY*.001)));zs.value=td;dirty=true},{passive:false});
 /* actions */
 function tap(p){if(quiz&&quiz.mode==='find'){answerFind(p);return}if(quiz)return;if(!p){sel=null;iso=false;showInfo();dirty=true;return}select(p)}
 function select(p){sel=p;build(p);var c=[0,0,0],r=0;p.subs.forEach(function(s){c[0]+=s.g.c[0];c[1]+=s.g.c[1];c[2]+=s.g.c[2];r=Math.max(r,s.g.r)});c=c.map(function(x){return x/p.subs.length});tt=c;td=Math.max(9,Math.min(30,r*3.2+6));zs.value=td;showInfo();dirty=true;try{window.Snd&&Snd.fx('tap')}catch(e){}if(!p.seen){p.seen=1;var n=(J('anseen',[])||[]);if(n.indexOf(p.id)<0){n.push(p.id);SV('anseen',n);window.award(2,'Explored: '+p.n,'')}}}
 function resetView(){cam.yaw=0;cam.pitch=.08;tt=[0,8.4,0];td=27;zs.value=27;sel=null;iso=false;showInfo();dirty=true}
 /* UI */
 var zs=E('input');zs.type='range';zs.min=7;zs.max=44;zs.step=.5;zs.value=27;zs.oninput=function(){td=+zs.value;dirty=true};
 function chip(txt,on,f){var b=E('button','chip'+(on?' on':''),txt);b.onclick=f;return b}
 function setSys(s){sys=s;SV('ans',s);demo=null;cap.style.display='none';parts_pts=[];if(sel&&s!=='all'&&sel.sys!==s)sel=null;iso=false;if(!quiz){showInfo()}dirty=true;ui()}
 function startDemo(k){demo={k:k,stage:0,cap:''};sel=null;iso=false;var show={heart:function(p){return p.id==='heart'?1:(p.id==='ribs'||p.id==='sternum')?.12:(p.id==='art'||p.id==='vein'||p.id==='pulm')?.3:0},circ:function(p){return p.id==='heart'?1:(p.id==='art'||p.id==='vein'||p.id==='pulm')?.55:(p.id==='lungR'||p.id==='lungL')?.18:0},breath:function(p){return(p.id==='lungR'||p.id==='lungL'||p.id==='trach'||p.id==='diaph')?1:(p.id==='ribs')?.2:0},digest:function(p){return p.sys==='di'?(p.id==='liver'||p.id==='panc'||p.id==='gall'?.25:.55):0},nerve:function(p){return p.id==='brain'||p.id==='cord'||p.id==='nerv'?1:p.id==='spine'?.15:0}};demo.show=show[k];cap.style.display='block';parts_pts=[];tt=[0,k==='digest'?10:k==='nerve'?11.5:12,0];td=k==='nerve'?30:k==='digest'?20:k==='heart'?14:22;cam.yaw=0;zs.value=td;dirty=true;ui();window.award(1,'Watched demo: '+k,'')}
 function stopDemo(){demo=null;cap.style.display='none';parts_pts=[];dirty=true;ui()}
 function ui(){chipRow.innerHTML='';[['sk'],['mu'],['ne'],['ci'],['re'],['di']].forEach(function(s){chipRow.appendChild(chip(SYSN[s[0]][lang==='ml'?1:0],!demo&&sys===s[0]&&!quiz,function(){if(quiz)endQuiz();setSys(s[0])}))});chipRow.appendChild(chip(T('All','എല്ലാം'),!demo&&sys==='all'&&!quiz,function(){if(quiz)endQuiz();setSys('all')}));
  hint.textContent=T('Drag: rotate · Pinch/slider: zoom · Tap: select','വലിക്കുക: തിരിക്കുക · പിഞ്ച്/സ്ലൈഡർ: സൂം · ടാപ്പ്: തിരഞ്ഞെടുക്കുക');
  ctrl.innerHTML='';var r=E('div','chips');r.appendChild(chip(T('Reset view','വ്യൂ റീസെറ്റ്'),false,resetView));r.appendChild(chip(T('Body outline: ','ശരീര രൂപരേഖ: ')+(ghost?T('on','ഓൺ'):T('off','ഓഫ്')),ghost,function(){ghost=!ghost;dirty=true;ui()}));r.appendChild(chip(lang==='ml'?'English':'മലയാളം',false,function(){lang=lang==='ml'?'en':'ml';SV('anl',lang);ui();showInfo();if(quiz)quizRender()}));ctrl.appendChild(r);var zl=E('div','mu',T('Zoom','സൂം'));ctrl.appendChild(zl);ctrl.appendChild(zs);
  demoRow.innerHTML='';demoRow.appendChild(E('h3','',T('▶ Animated demonstrations','▶ ആനിമേറ്റഡ് പ്രദർശനങ്ങൾ')));var dr=E('div','chips');[['heart','❤ '+T('Heart pumping','ഹൃദയമിടിപ്പ്')],['circ','🩸 '+T('Blood circulation','രക്തയോട്ടം')],['breath','🫁 '+T('Breathing','ശ്വസനം')],['digest','🍽 '+T('Digestion','ദഹനം')],['nerve','⚡ '+T('Nerve signals','നാഡീസന്ദേശം')]].forEach(function(d){dr.appendChild(chip(d[1],demo&&demo.k===d[0],function(){if(quiz)endQuiz();startDemo(d[0])}))});if(demo)dr.appendChild(chip('■ '+T('Stop','നിർത്തുക'),false,stopDemo));demoRow.appendChild(dr);
  quizRender()}
 function showInfo(){info.innerHTML='';if(quiz){info.hidden=true;return}info.hidden=false;if(!sel){info.innerHTML='<h3>'+T('Tap a part of the body','ശരീരഭാഗത്തിൽ ടാപ്പ് ചെയ്യൂ')+'</h3><p class="mu">'+T('Tap any organ, bone or muscle to learn its name, job and place. Choose a body system above to change layers.','ഏതെങ്കിലും അവയവത്തിലോ എല്ലിലോ പേശിയിലോ ടാപ്പ് ചെയ്താൽ അതിന്റെ പേര്, ജോലി, സ്ഥാനം എന്നിവ അറിയാം. മുകളിൽ നിന്ന് ശരീരവ്യവസ്ഥ തിരഞ്ഞെടുക്കാം.')+'</p>';return}
  var p=sel,h=E('h3','',lang==='ml'?p.nm:p.n);info.appendChild(h);var sb=E('span','demo',SYSN[p.sys][lang==='ml'?1:0]);h.appendChild(document.createTextNode(' '));h.appendChild(sb);
  [[T('Function','ധർമ്മം'),lang==='ml'?p.fm:p.f],[T('Location','സ്ഥാനം'),lang==='ml'?p.lm:p.l],[T('Body system','ശരീരവ്യവസ്ഥ'),SYSN[p.sys][lang==='ml'?1:0]]].forEach(function(r){var d=E('div','row');d.appendChild(E('span','mu',r[0]));d.lastChild.style.flex='0 0 82px';var v=E('span','',r[1]);v.style.textAlign='right';d.appendChild(v);info.appendChild(d)});
  var bt=E('div','chips');bt.style.marginTop='8px';bt.appendChild(chip(iso?T('Show all','എല്ലാം കാണിക്കുക'):T('Isolate','ഒറ്റയ്ക്ക് കാണിക്കുക'),iso,function(){iso=!iso;dirty=true;showInfo()}));bt.appendChild(chip(T('Clear','മാറ്റുക'),false,function(){sel=null;iso=false;tt=[0,8.4,0];td=27;zs.value=27;showInfo();dirty=true}));info.appendChild(bt);
  if(PI[p.id]&&!(sys==='all'||p.sys===sys)&&!iso){var n=E('div','mu',T('Switch to the '+SYSN[p.sys][0]+' system to see it in context.','സന്ദർഭത്തിൽ കാണാൻ '+SYSN[p.sys][1]+' തിരഞ്ഞെടുക്കൂ.'));info.appendChild(n)}}
 /* quizzes */
 var QIDS=['heart','brain','lungR','lungL','liver','stom','si','li','eso','panc','gall','trach','diaph','skull','spine','ribs','fem','pelv','glut','quad','bic','cord'];
 function nm(p){return lang==='ml'?p.nm:p.n}
 function startQuiz(mode){quiz={mode:mode,n:0,ok:0,order:shuf(QIDS).slice(0,8),t:null,done:false,answered:false};demo=null;cap.style.display='none';parts_pts=[];sel=null;iso=false;showInfo();nextQ();ui()}
 function nextQ(){if(quiz.n>=8){quiz.done=true;quiz.t=null;if(quiz.ok>=6)window.award(quiz.ok*2,'Anatomy quiz '+quiz.ok+'/8','');dirty=true;quizRender();return}quiz.t=PI[quiz.order[quiz.n]];quiz.answered=false;build(quiz.t);var c=quiz.t.subs[0].g.c;tt=[c[0],c[1],c[2]];td=quiz.mode==='id'?Math.max(10,quiz.t.subs[0].g.r*3+7):28;if(quiz.mode==='find'){tt=[0,8.4,0];td=27}zs.value=td;cam.yaw=0;dirty=true;if(quiz.mode==='id'){var same=PARTS.filter(function(p){return p!==quiz.t&&p.sys===quiz.t.sys&&QIDS.indexOf(p.id)>-1}),oth=PARTS.filter(function(p){return p!==quiz.t&&QIDS.indexOf(p.id)>-1&&p.sys!==quiz.t.sys});quiz.opts=shuf(shuf(same).slice(0,2).concat(shuf(oth)).slice(0,3).concat([quiz.t]))}quizRender()}
 function endQuiz(){quiz=null;dirty=true;resetView();ui();showInfo()}
 function answerFind(p){if(!quiz||quiz.answered)return;quiz.answered=true;var ok=p===quiz.t;if(ok){quiz.ok++;window.award(2,'Anatomy find','')}quiz.fb=ok?T('✅ Correct!','✅ ശരി!'):T('❌ That was '+(p?nm(p):'nothing')+'. Look for the highlighted part.','❌ അത് '+(p?nm(p):'ഒന്നുമില്ല')+' ആയിരുന്നു.');sel=quiz.t;quizRender();dirty=true;setTimeout(function(){if(quiz&&!quiz.done){quiz.n++;sel=null;quiz.fb='';nextQ()}},1300)}
 function quizRender(){quizBox.innerHTML='';quizBox.appendChild(E('h3','',T('🧠 Anatomy quizzes','🧠 ശരീരഘടന ക്വിസ്')));
  if(!quiz){var p=E('p','mu',T('Test what you learned. 8 questions each, XP for correct answers.','പഠിച്ചത് പരീക്ഷിക്കൂ. ഓരോന്നിലും 8 ചോദ്യങ്ങൾ, ശരിയുത്തരങ്ങൾക്ക് XP.'));quizBox.appendChild(p);var r=E('div','chips');r.appendChild(chip(T('What is this organ?','ഇത് ഏത് അവയവം?'),false,function(){startQuiz('id')}));r.appendChild(chip(T('Find the organ','അവയവം കണ്ടെത്തൂ'),false,function(){startQuiz('find')}));quizBox.appendChild(r);return}
  if(quiz.done){quizBox.appendChild(E('p','',T('Quiz complete: ','ക്വിസ് കഴിഞ്ഞു: ')+quiz.ok+' / 8'));var r2=E('div','chips');r2.appendChild(chip(T('Again','വീണ്ടും'),false,function(){startQuiz(quiz.mode)}));r2.appendChild(chip(T('Back to the lab','ലാബിലേക്ക്'),false,endQuiz));quizBox.appendChild(r2);return}
  quizBox.appendChild(E('div','mu',T('Question ','ചോദ്യം ')+(quiz.n+1)+' / 8'));
  if(quiz.mode==='find'){var q=E('h3','',T('Tap the ','ടാപ്പ് ചെയ്യൂ: ')+nm(quiz.t));quizBox.appendChild(q);quizBox.appendChild(E('div','mu',quiz.fb||''));}
  else{quizBox.appendChild(E('div','',T('Which organ is glowing in the 3D model?','3D മോഡലിൽ തിളങ്ങുന്ന അവയവം ഏത്?')));quiz.opts.forEach(function(o){var b=E('button','opt',nm(o));b.onclick=function(){if(quiz.answered)return;quiz.answered=true;var ok=o===quiz.t;if(ok){quiz.ok++;window.award(2,'Anatomy quiz','')}b.classList.add(ok?'ok':'no');if(!ok)[].forEach.call(quizBox.querySelectorAll('.opt'),function(z){if(z.textContent===nm(quiz.t))z.classList.add('ok')});var ex=E('div','mu',lang==='ml'?quiz.t.fm:quiz.t.f);ex.style.margin='8px 0';quizBox.appendChild(ex);var nx=E('button','btn p',quiz.n<7?T('Next','അടുത്തത്'):T('Finish','കഴിഞ്ഞു'));nx.onclick=function(){quiz.n++;nextQ()};quizBox.appendChild(nx)};quizBox.appendChild(b)})}
  var st=chip(T('Stop quiz','ക്വിസ് നിർത്തുക'),false,endQuiz);quizBox.appendChild(st)}
 ui();showInfo();
 /* optional real models (licensed assets): anatomy/manifest.json */
 function loadAssets(mf){if(!mf||!mf.parts)return;Object.keys(mf.parts).forEach(function(id){var o=mf.parts[id],p=PI[id];if(!p||!o.url)return;fetch(o.url).then(function(r){return r.ok?r.text():null}).then(function(t){if(!t)return;var m=parseOBJ(t,o),col=o.color||'#e6dcc3',s=S(m,col);up(s);p.subs=[s];dirty=true}).catch(function(){})})}
 try{fetch('anatomy/manifest.json').then(function(r){return r.ok?r.json():null}).then(loadAssets).catch(function(){})}catch(e){}
 window.__anat={state:function(){return{sys:sys,sel:sel&&sel.id,demo:demo&&demo.k,quiz:quiz&&quiz.mode}},pick:function(id){select(PI[id])},sys:setSys,demo:startDemo,quiz:startQuiz,parts:PARTS,cam:cam,tap:tap};
 window.stopFn=function(){dead=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);try{gl.getExtension('WEBGL_lose_context')&&gl.getExtension('WEBGL_lose_context').loseContext()}catch(e){}};
 return true};
})();
