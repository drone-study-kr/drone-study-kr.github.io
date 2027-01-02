/* 우산노트 · USAN FPV ENGINE v1.0 · 부딪힘 (2027-01-02) — 쓰는 법은 README.md
   · 그래픽 라이브러리에 기대지 않는다. 땅은 높이 함수, 건물은 상자·기둥·공 세 가지로 적는다
   · 뚫고 지나가지 않는 까닭: 몸(공 묶음)은 한 번에 반지름의 절반까지만 나아가고, 걸음마다 표면 밖으로 밀어낸다.
     밀어내도 자리가 나지 않으면 마지막으로 안전했던 자리에 그대로 선다. 그래서 얇은 벽도 빠른 속도로도 지나갈 수 없다
   world { height(x, z) 땅 높이 m, water?(x, z, t) 수면 높이, surface?(x, z, y) 바닥 이름, colliders:[…], zones:[{ env, box }], bounds?:{ x, z, r, ball? }, env?, wind? }
   상자 { type:'box', x, y, z 가운데, hx, hy, hz 반 크기, yaw } · 기둥 { type:'cyl', x, y, z 가운데, r, hy } · 공 { type:'ball', x, y, z, r }
   움직이는 것은 dynamic:true 를 적고 x·y·z·yaw 를 바꾸면 된다 */
(function (root) {
'use strict';
var CELL = 12, EPS = 1e-3;
function flat() { return 0; }

/* 한 물체까지의 거리(안쪽은 음수)와 바깥으로 나가는 방향. 결과는 N 에 적는다 */
var N = { d: 0, x: 0, y: 1, z: 0 };
function measure(c, px, py, pz) {
  var dx = px - c.x, dy = py - c.y, dz = pz - c.z, l;
  if (c.type === 'ball') { l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; N.d = l - c.r; N.x = dx / l; N.y = dy / l; N.z = dz / l; return N.d; }
  if (c.type === 'cyl') {
    var h = Math.sqrt(dx * dx + dz * dz) || 1e-9, a = h - c.r, b = Math.abs(dy) - c.hy, s = dy < 0 ? -1 : 1;
    if (a > 0 && b > 0) { l = Math.sqrt(a * a + b * b); N.d = l; N.x = dx / h * a / l; N.y = s * b / l; N.z = dz / h * a / l; }
    else if (a > b) { N.d = a; N.x = dx / h; N.y = 0; N.z = dz / h; } else { N.d = b; N.x = 0; N.y = s; N.z = 0; }
    return N.d;
  }
  /* 상자: 상자의 축으로 돌려서 잰다 */
  var co = c._c, si = c._s, u = dx * co - dz * si, v = dx * si + dz * co;
  var qx = Math.abs(u) - c.hx, qy = Math.abs(dy) - c.hy, qz = Math.abs(v) - c.hz, su = u < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, sv = v < 0 ? -1 : 1, nx = 0, ny = 0, nz = 0;
  if (qx > 0 || qy > 0 || qz > 0) {
    var ax = Math.max(qx, 0), ay = Math.max(qy, 0), az = Math.max(qz, 0); l = Math.sqrt(ax * ax + ay * ay + az * az);
    N.d = l; nx = su * ax / l; ny = sy * ay / l; nz = sv * az / l;
  } else if (qx > qy && qx > qz) { N.d = qx; nx = su; } else if (qy > qz) { N.d = qy; ny = sy; } else { N.d = qz; nz = sv; }
  N.x = nx * co + nz * si; N.y = ny; N.z = -nx * si + nz * co; return N.d;
}
function trig(c) { var y = c.yaw || 0; if (c._y !== y) { c._y = y; c._c = Math.cos(y); c._s = Math.sin(y); } return c; }
function reach(c) { return c.type === 'box' ? Math.hypot(c.hx, c.hz) : c.r; }

function field(world) {
  var H = world.height || flat, grid = new Map(), moving = [], stamp = 0, list = [], rmax = 0;
  function key(i, j) { return i * 73856093 ^ j * 19349663; }
  (world.colliders || []).forEach(function (c) {
    c = trig(c); c._n = 0; if (c.dynamic) { moving.push(c); return; }
    var r = reach(c), i, j, k, a; rmax = Math.max(rmax, r);
    for (i = Math.floor((c.x - r) / CELL); i <= Math.floor((c.x + r) / CELL); i++) for (j = Math.floor((c.z - r) / CELL); j <= Math.floor((c.z + r) / CELL); j++) { k = key(i, j); a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); }
  });
  /* (x, z) 에서 r 안에 걸칠 수 있는 것들. 돌려주는 배열은 다음에 부를 때 다시 쓴다 */
  function near(x, z, r) {
    list.length = 0; stamp++;
    for (var i = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL); i <= i1; i++) for (var j = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL); j <= j1; j++) {
      var a = grid.get(key(i, j)); if (a) for (var k = 0; k < a.length; k++) if (a[k]._n !== stamp) { a[k]._n = stamp; list.push(a[k]); }
    }
    for (var m = 0; m < moving.length; m++) { var c = trig(moving[m]), q = reach(c) + r; if (Math.abs(c.x - x) < q && Math.abs(c.z - z) < q) list.push(c); }
    return list;
  }
  /* 땅까지의 거리(비탈을 셈에 넣는다) */
  function ground(x, y, z) {
    var h = H(x, z), e = .3, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), l = Math.sqrt(1 + gx * gx + gz * gz);
    N.d = (y - h) / l; N.x = -gx / l; N.y = 1 / l; N.z = -gz / l; return N.d;
  }
  /* 점에서 가장 가까운 표면까지. land:false 이면 땅은 세지 않는다 */
  function clearance(x, y, z, land, max) {
    var r = max || 6, L = near(x, z, r), d = r; for (var i = 0; i < L.length; i++) d = Math.min(d, measure(L[i], x, y, z));
    return land === false ? d : Math.min(d, ground(x, y, z));
  }
  /* 몸 = 공 묶음 [{ x, y, z, r, land, flat }] (몸 기준 자리, 앞 = -z. flat 이면 가로로만 밀린다). p 를 표면 밖으로 밀어낸다. 끝내 남은 겹침(m)을 돌려준다 */
  var hitN = { x: 0, y: 0, z: 0, n: 0 };
  function settle(p, yaw, body) {
    var c = Math.cos(yaw), s = Math.sin(yaw), left = 0;
    for (var n = 0; n < 12; n++) {
      left = 0;
      for (var b = 0; b < body.length; b++) {
        var q = body[b], ox = q.x * c + q.z * s, oz = -q.x * s + q.z * c, x = p[0] + ox, y = p[1] + q.y, z = p[2] + oz, L = near(x, z, q.r + .01);
        for (var i = 0; i < L.length; i++) { var d = measure(L[i], x, y, z); if (d < q.r) { var k = q.r - d + 1e-5; if (k > left) left = k; if (q.flat) { var hl = Math.sqrt(N.x * N.x + N.z * N.z); if (hl > .15) { k /= hl; N.x /= hl; N.y = 0; N.z /= hl; } } p[0] += N.x * k; p[1] += N.y * k; p[2] += N.z * k; x += N.x * k; y += N.y * k; z += N.z * k; hitN.x += N.x * k; hitN.y += N.y * k; hitN.z += N.z * k; hitN.n++; } }
        if (q.land !== false) { var g = ground(x, y, z); if (g < q.r) { var m = q.r - g + 1e-5; if (m > left) left = m; p[0] += N.x * m; p[1] += N.y * m; p[2] += N.z * m; hitN.x += N.x * m; hitN.y += N.y * m; hitN.z += N.z * m; hitN.n++; } }
      }
      if (left <= EPS) return 0;
    }
    return left;
  }
  /* 세계의 끝. ball:true 이면 공 모양(우주), 아니면 둥근 울타리 */
  function inside(p) { var B = world.bounds; if (!B) return false; var dx = p[0] - (B.x || 0), dy = B.ball ? p[1] - (B.y || 0) : 0, dz = p[2] - (B.z || 0), l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l <= B.r) return false; p[0] = (B.x || 0) + dx / l * B.r; if (B.ball) p[1] = (B.y || 0) + dy / l * B.r; p[2] = (B.z || 0) + dz / l * B.r; return true; }
  /* from → to 로 몸을 옮긴다. 한 걸음은 가장 작은 공 반지름의 절반 이하. 막히면 x 만, z 만, 제자리에서 돌기만 차례로 해 본다. ok(p) 는 그 자리에 서도 되는지(물, 비탈)
     → { p, yaw, hit 닿음, nx·ny·nz 밀린 방향, stuck 제자리에 선 걸음 수 } */
  var out = { p: [0, 0, 0], yaw: 0, hit: false, nx: 0, ny: 0, nz: 0, stuck: 0 };
  function sweep(from, to, yaw0, yaw1, body, ok) {
    var r = 1e9, arm = 0, i; for (i = 0; i < body.length; i++) { r = Math.min(r, body[i].r); arm = Math.max(arm, Math.hypot(body[i].x, body[i].z)); }
    var dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) + Math.abs(yaw1 - yaw0) * arm, n = Math.max(1, Math.ceil(L / (r * .5))), p = out.p;
    p[0] = from[0]; p[1] = from[1]; p[2] = from[2]; out.yaw = yaw0; out.hit = false; out.stuck = 0; hitN.x = hitN.y = hitN.z = hitN.n = 0;
    for (i = 1; i <= n; i++) {
      var sx = p[0], sy = p[1], sz = p[2], syaw = out.yaw, done = false;
      for (var way = 0; way < 4 && !done; way++) {
        p[0] = sx + (way === 2 || way === 3 ? 0 : dx / n); p[1] = sy + dy / n; p[2] = sz + (way === 1 || way === 3 ? 0 : dz / n); out.yaw = yaw0 + (yaw1 - yaw0) * i / n;
        if (way) out.hit = true;
        var bad = settle(p, out.yaw, body) > 0; if (inside(p)) { out.hit = true; bad = settle(p, out.yaw, body) > 0; }
        done = !bad && (!ok || ok(p, sx, sz));
      }
      if (!done) { p[0] = sx; p[1] = sy; p[2] = sz; out.yaw = syaw; out.hit = true; out.stuck++; }
    }
    if (hitN.n) { var l = Math.hypot(hitN.x, hitN.y, hitN.z) || 1; out.hit = true; out.nx = hitN.x / l; out.ny = hitN.y / l; out.nz = hitN.z / l; } else { out.nx = out.ny = out.nz = 0; }
    return out;
  }
  /* 발이 디딜 바닥: 땅과, 발보다 step 이상 높지 않은 윗면 */
  function floor(x, z, feet, step) {
    var y = H(x, z), L = near(x, z, .01), lim = feet + step;
    for (var i = 0; i < L.length; i++) {
      var c = L[i], top, dx, dz; if (c.type === 'ball') continue; top = c.y + c.hy; if (top > lim || top <= y) continue; dx = x - c.x; dz = z - c.z;
      if (c.type === 'cyl' ? dx * dx + dz * dz <= c.r * c.r : Math.abs(dx * c._c - dz * c._s) <= c.hx && Math.abs(dx * c._s + dz * c._c) <= c.hz) y = top;
    }
    return y;
  }
  /* 곧은 선이 막히는 거리. 막히지 않으면 max */
  function ray(o, d, max) {
    var t = .05; for (var i = 0; i < 256 && t < max; i++) { var x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t, c = clearance(x, y, z, true, 8); if (c < .02) return t; t += Math.max(.03, Math.min(c, 8) * .8); } return max;
  }
  /* 겹치지 않는 가장 가까운 자리를 찾는다(처음 놓을 때만 쓴다) */
  function free(p, yaw, body) {
    for (var k = 0; k < 400; k++) { var a = k * 2.39996, R = .35 * Math.sqrt(k), q = [p[0] + Math.cos(a) * R, p[1], p[2] + Math.sin(a) * R]; if (settle(q, yaw, body) === 0) return q; } return null;
  }
  function water(x, z, t) { return world.water ? world.water(x, z, t || 0) : -Infinity; }
  /* 지금 있는 곳: indoor · outdoor · underwater · space. 경계에서 깜빡이지 않게 지금 값 쪽으로 15cm 넉넉하게 본다 */
  function environment(x, y, z, t, now) {
    var w = water(x, z, t); if (y < w - (now === 'underwater' ? -.15 : .15)) return 'underwater';
    var Z = world.zones || []; for (var i = 0; i < Z.length; i++) { var d = measure(trig(Object.assign(Z[i].box, { type: 'box' })), x, y, z); if (d < (now === Z[i].env ? .15 : -.15)) return Z[i].env; }
    return world.env || 'outdoor';
  }
  return { world: world, height: H, water: water, near: near, clearance: clearance, settle: settle, sweep: sweep, floor: floor, ray: ray, free: free, environment: environment };
}

var api = { make: field, measure: function (c, x, y, z) { return measure(trig(c), x, y, z); } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.USAN_FPV_PARTS = root.USAN_FPV_PARTS || {}).field = api;
})(typeof window !== 'undefined' ? window : globalThis);
