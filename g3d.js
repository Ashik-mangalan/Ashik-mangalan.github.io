/* G3: tiny real-3D WebGL engine for NEXORA games. No libraries. Lit + fogged primitives. */
(function () {
  'use strict';
  var VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec4 aV;varying vec4 vV;uniform mat4 uVP;uniform mat4 uM;uniform mat3 uR;varying vec3 vN;varying vec3 vW;void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=uR*aN;vV=aV;gl_Position=uVP*w;}';
  var FS = 'precision mediump float;varying vec3 vN;varying vec3 vW;varying vec4 vV;uniform float uVC;uniform float uNF;uniform vec4 uC;uniform float uE;uniform vec3 uL;uniform vec3 uAmb;uniform vec3 uFog;uniform vec2 uFD;uniform vec3 uEye;uniform vec3 uS;void main(){vec3 BC=mix(uC.rgb,vV.rgb,uVC);float E=mix(uE,vV.a,uVC);vec3 n=normalize(vN);float d=max(dot(n,normalize(uL)),0.0);vec3 lit=BC*(uAmb+vec3(d)*0.85);vec3 col=mix(lit,BC,E);if(uS.x+uS.z>0.0){vec3 V=normalize(uEye-vW);vec3 Rf=reflect(-V,n);float sp=pow(max(dot(Rf,normalize(uL)),0.0),uS.y)*uS.x;float fr=pow(1.0-max(dot(n,V),0.0),3.0);vec3 env=mix(vec3(0.05,0.06,0.12),vec3(0.55,0.72,1.0),smoothstep(-0.15,0.55,Rf.y));env+=vec3(0.9,0.2,0.6)*smoothstep(0.55,1.0,Rf.x)*0.6+vec3(0.1,0.8,1.0)*smoothstep(0.55,1.0,-Rf.x)*0.6;col=mix(col,env*(0.45+BC*0.55),clamp(uS.z*(0.35+fr),0.0,1.0)*(1.0-E));col+=vec3(sp)*(1.0-E)+vec3(fr*uS.z*0.25)*BC;}float f=clamp((distance(vW,uEye)-uFD.x)/(uFD.y-uFD.x),0.0,1.0)*uNF;col=mix(col,uFog,f);gl_FragColor=vec4(col,uC.a);}';
  function m4() { var o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; }
  function mul(a, b) { var o = new Float32Array(16), i, j, k, s; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { s = 0; for (k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function look(e, c, u) { var z = nrm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = nrm(crs(u, z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
  function hex(c) { if (typeof c !== 'string') return c; var n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  function boxData() {
    var P = [], N = [], I = [], f = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
    f.forEach(function (q, fi) { var n = q[0], u = q[1], v = q[2], b = P.length / 3;[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { P.push(n[0] * .5 + u[0] * c[0] * .5 + v[0] * c[1] * .5, n[1] * .5 + u[1] * c[0] * .5 + v[1] * c[1] * .5, n[2] * .5 + u[2] * c[0] * .5 + v[2] * c[1] * .5); N.push(n[0], n[1], n[2]); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    return { p: P, n: N, i: I };
  }
  function sphereData(la, lo) {
    var P = [], N = [], I = [], i, j; for (i = 0; i <= la; i++) { var t = i / la * Math.PI; for (j = 0; j <= lo; j++) { var p = j / lo * 6.2832, x = Math.sin(t) * Math.cos(p), y = Math.cos(t), z = Math.sin(t) * Math.sin(p); P.push(x * .5, y * .5, z * .5); N.push(x, y, z); } }
    for (i = 0; i < la; i++) for (j = 0; j < lo; j++) { var a = i * (lo + 1) + j, b = a + lo + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } return { p: P, n: N, i: I };
  }
  function cylData(sg) {
    var P = [], N = [], I = [], j; for (j = 0; j <= sg; j++) { var a = j / sg * 6.2832, x = Math.cos(a), z = Math.sin(a); P.push(x * .5, .5, z * .5, x * .5, -.5, z * .5); N.push(x, 0, z, x, 0, z); }
    for (j = 0; j < sg; j++) { var b = j * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    [[.5, 1], [-.5, -1]].forEach(function (c) { var base = P.length / 3; P.push(0, c[0], 0); N.push(0, c[1], 0); for (j = 0; j <= sg; j++) { var a = j / sg * 6.2832; P.push(Math.cos(a) * .5, c[0], Math.sin(a) * .5); N.push(0, c[1], 0); } for (j = 0; j < sg; j++) { if (c[1] > 0) I.push(base, base + j + 2, base + j + 1); else I.push(base, base + j + 1, base + j + 2); } });
    return { p: P, n: N, i: I };
  }

  function loftData(st, N, ex) {
    var P = [], I = [], k, i, j;
    for (k = 0; k < st.length; k++) { var a = st[k], cy = (a[2] + a[3]) / 2, hh = (a[3] - a[2]) / 2; for (i = 0; i < N; i++) { var t = i / N * 6.2832, c = Math.cos(t), s = Math.sin(t); P.push(Math.sign(c) * Math.pow(Math.abs(c), 2 / ex) * a[1], cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / ex) * hh, a[0]); } }
    var f = P.length / 3; P.push(0, (st[0][2] + st[0][3]) / 2, st[0][0]); var b = f + 1; P.push(0, (st[st.length - 1][2] + st[st.length - 1][3]) / 2, st[st.length - 1][0]);
    for (k = 0; k < st.length - 1; k++) for (i = 0; i < N; i++) { var i2 = (i + 1) % N, a0 = k * N + i, a1 = k * N + i2, b0 = (k + 1) * N + i, b1 = (k + 1) * N + i2; I.push(a0, b0, a1, a1, b0, b1); }
    for (i = 0; i < N; i++) { I.push(f, i, (i + 1) % N); I.push(b, (st.length - 1) * N + (i + 1) % N, (st.length - 1) * N + i); }
    var Nn = new Array(P.length).fill(0);
    for (j = 0; j < I.length; j += 3) { var A = I[j] * 3, B = I[j + 1] * 3, C = I[j + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;[A, B, C].forEach(function (q) { Nn[q] += nx; Nn[q + 1] += ny; Nn[q + 2] += nz; }); }
    for (j = 0; j < Nn.length; j += 3) { var l = Math.hypot(Nn[j], Nn[j + 1], Nn[j + 2]) || 1; Nn[j] /= l; Nn[j + 1] /= l; Nn[j + 2] /= l; }
    /* make sure faces point outward: flip if the normal points to the centre */
    var dot = 0; for (j = 0; j < Nn.length; j += 3) dot += Nn[j] * P[j] + Nn[j + 1] * (P[j + 1] - .6) ; if (dot < 0) { for (j = 0; j < I.length; j += 3) { var tt = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = tt; } for (j = 0; j < Nn.length; j++) Nn[j] = -Nn[j]; }
    return { p: P, n: Nn, i: I };
  }
  var CAR_BODY = [[-2.1, .34, .3, .42], [-1.95, .7, .25, .56], [-1.45, .88, .22, .64], [-.6, .93, .2, .76], [.4, .95, .2, .8], [1.3, .93, .22, .84], [1.85, .82, .24, .8], [2.1, .46, .3, .62]];
  var CAR_CAB = [[-.85, .5, .74, .8], [-.4, .72, .74, 1.1], [.3, .75, .76, 1.2], [.95, .72, .78, 1.12], [1.4, .56, .8, .88]];

  var SH = null;
  function shapes() { if (!SH) SH = { box: boxData(), sphere: sphereData(8, 10), sphereHi: sphereData(14, 18), cyl: cylData(12), cylHi: cylData(18) }; return SH; }
  function builder() {
    var P = [], N = [], I = [], C = [];
    var B = {
      add: function (kind, x, y, z, sx, sy, sz, col, o) {
        o = o || {}; var d = typeof kind === 'string' ? shapes()[kind] : kind, c = hex(col || '#ffffff'), ry = o.ry || 0, rx = o.rx || 0, rz = o.rz || 0, e = o.emit || 0, ao = o.ao || 0;
        var cy = Math.cos(ry), sy_ = Math.sin(ry), cx = Math.cos(rx), sx_ = Math.sin(rx), cz = Math.cos(rz), sz_ = Math.sin(rz);
        var r00 = cy * cz + sy_ * sx_ * sz_, r01 = -cy * sz_ + sy_ * sx_ * cz, r02 = sy_ * cx, r10 = cx * sz_, r11 = cx * cz, r12 = -sx_, r20 = -sy_ * cz + cy * sx_ * sz_, r21 = sy_ * sz_ + cy * sx_ * cz, r22 = cy * cx;
        var base = P.length / 3, n = d.p.length / 3, k;
        for (k = 0; k < n; k++) {
          var px = d.p[k * 3] * sx, py = d.p[k * 3 + 1] * sy, pz = d.p[k * 3 + 2] * sz, nx = d.n[k * 3], ny = d.n[k * 3 + 1], nz = d.n[k * 3 + 2];
          var wy = r10 * px + r11 * py + r12 * pz + y;
          P.push(r00 * px + r01 * py + r02 * pz + x, wy, r20 * px + r21 * py + r22 * pz + z);
          N.push(r00 * nx + r01 * ny + r02 * nz, r10 * nx + r11 * ny + r12 * nz, r20 * nx + r21 * ny + r22 * nz);
          var sh = ao ? (1 - ao) + ao * Math.max(0, Math.min(1, wy / (o.aoH || 3))) : 1;
          C.push(c[0] * sh, c[1] * sh, c[2] * sh, e);
        }
        for (k = 0; k < d.i.length; k++) I.push(d.i[k] + base);
        return B;
      },
      quadRaw: function (a, b, c, d, c0, c1) { var base = P.length / 3, k0 = hex(c0), k1 = hex(c1); [[a, k0], [b, k0], [c, k1], [d, k1]].forEach(function (q) { P.push(q[0][0], q[0][1], q[0][2]); N.push(0, 1, 0); C.push(q[1][0], q[1][1], q[1][2], 1); }); I.push(base, base + 1, base + 2, base, base + 2, base + 3); return B; },
      count: function () { return P.length / 3; },
      build: function (gl) {
        if (P.length / 3 > 65535) throw new Error('mesh too large: ' + P.length / 3);
        function buf(t, a) { var b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b; }
        return { pb: buf(gl.ARRAY_BUFFER, new Float32Array(P)), nb: buf(gl.ARRAY_BUFFER, new Float32Array(N)), vb: buf(gl.ARRAY_BUFFER, new Float32Array(C)), ib: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)), n: I.length, verts: P.length / 3 };
      }
    };
    return B;
  }

  function create(canvas, opt) {
    opt = opt || {}; var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl'); } catch (e) { }
    if (!gl) return null;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    var U = {}; ['uVP', 'uM', 'uR', 'uC', 'uE', 'uL', 'uAmb', 'uFog', 'uFD', 'uEye', 'uS', 'uVC', 'uNF'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var aP = gl.getAttribLocation(pr, 'aP'), aN = gl.getAttribLocation(pr, 'aN'), aV = gl.getAttribLocation(pr, 'aV');
    function mesh(d) { var pb = gl.createBuffer(), nb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.p), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.n), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d.i), gl.STATIC_DRAW); return { pb: pb, nb: nb, ib: ib, n: d.i.length }; }
    var M = { box: mesh(boxData()), sphere: mesh(sphereData(14, 18)), cyl: mesh(cylData(16)), carbody: mesh(loftData(CAR_BODY, 20, 3)), carcab: mesh(loftData(CAR_CAB, 18, 2.6)) };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    var S = { fog: hex(opt.fog || '#10162a'), fd: [opt.fogNear || 20, opt.fogFar || 90], light: opt.light || [.4, 1, .6], amb: opt.amb || [.38, .38, .45], vp: m4(), eye: [0, 1, 5] };
    var R = {
      gl: gl, ok: true, fog: function (c, n, f) { S.fog = hex(c); if (n) S.fd = [n, f]; },
      resize: function () { var dpr = Math.min(window.devicePixelRatio || 1, 2) * (R.scale || 1), w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height; if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) { canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr); } gl.viewport(0, 0, canvas.width, canvas.height); },
      begin: function (eye, target, fov, clear) { R.resize(); var c = hex(clear || S.fog); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); S.eye = eye; S.vp = mul(persp(fov || 1, canvas.width / canvas.height, .1, 400), look(eye, target, [0, 1, 0])); gl.uniformMatrix4fv(U.uVP, false, S.vp); gl.uniform3fv(U.uL, S.light); gl.uniform3fv(U.uAmb, S.amb); gl.uniform3fv(U.uFog, S.fog); gl.uniform2fv(U.uFD, S.fd); gl.uniform3fv(U.uEye, eye); },
      /* draw(kind, x,y,z, sx,sy,sz, color, {ry,rx,rz,emit,alpha}) */
      draw: function (kind, x, y, z, sx, sy, sz, col, o) {
        o = o || {}; var m = typeof kind === 'string' ? M[kind] : kind, c = hex(col || '#ffffff'), ry = o.ry || 0, rx = o.rx || 0, rz = o.rz || 0, cy = Math.cos(ry), sy_ = Math.sin(ry), cx = Math.cos(rx), sx_ = Math.sin(rx), cz = Math.cos(rz), sz_ = Math.sin(rz);
        /* R = Ry*Rx*Rz */
        var r00 = cy * cz + sy_ * sx_ * sz_, r01 = -cy * sz_ + sy_ * sx_ * cz, r02 = sy_ * cx, r10 = cx * sz_, r11 = cx * cz, r12 = -sx_, r20 = -sy_ * cz + cy * sx_ * sz_, r21 = sy_ * sz_ + cy * sx_ * cz, r22 = cy * cx;
        var mm = new Float32Array([r00 * sx, r10 * sx, r20 * sx, 0, r01 * sy, r11 * sy, r21 * sy, 0, r02 * sz, r12 * sz, r22 * sz, 0, x, y, z, 1]);
        gl.uniformMatrix4fv(U.uM, false, mm); gl.uniformMatrix3fv(U.uR, false, new Float32Array([r00, r10, r20, r01, r11, r21, r02, r12, r22]));
        gl.uniform1f(U.uVC, m.vb ? 1 : 0); gl.uniform1f(U.uNF, (o.sky || o.nofog) ? 0 : 1); if (o.sky) { gl.cullFace(gl.FRONT); gl.depthMask(false); } if (m.vb) { gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(aV); gl.vertexAttribPointer(aV, 4, gl.FLOAT, false, 0, 0); } else { gl.disableVertexAttribArray(aV); gl.vertexAttrib4f(aV, 1, 1, 1, 0); }
        gl.uniform4f(U.uC, c[0], c[1], c[2], o.alpha == null ? 1 : o.alpha); gl.uniform1f(U.uE, o.emit || 0); gl.uniform3f(U.uS, o.spec || 0, o.shine || 40, o.refl || 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.pb); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); if (o.sky) { gl.cullFace(gl.BACK); gl.depthMask(true); }
      },
      mesh: function (b) { return b.build(gl); },
      setLight: function (l, a) { S.light = l; S.amb = a; },
      project: function (x, y, z) { var v = S.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15]; if (w <= 0) return null; return { x: (v[0] * x + v[4] * y + v[8] * z + v[12]) / w, y: (v[1] * x + v[5] * y + v[9] * z + v[13]) / w, w: w }; },
      dispose: function () { try { var e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (x) { } }
    };
    return R;
  }
  window.G3 = { create: create, builder: builder, loft: loftData, hex: hex, supported: function () { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } } };
})();
