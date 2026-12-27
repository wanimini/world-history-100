/* 입체 모형 12개의 모양. 모두 코드로 직접 만들었습니다. 설명은 js/data/models.js */
(function () {
  "use strict";
  var T = window.THREE, S = window.Solid, PI = Math.PI;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o)); }
  function put(p, g, m, x, y, z, rx, ry, rz) { var a = new T.Mesh(g, m); a.position.set(x || 0, y || 0, z || 0); a.rotation.set(rx || 0, ry || 0, rz || 0); a.castShadow = a.receiveShadow = true; p.add(a); return a; }
  function box(w, h, d) { return new T.BoxGeometry(w, h, d); }
  function cyl(a, b, h, n, open) { return new T.CylinderGeometry(a, b, h, n || 24, 1, !!open); }
  function ball(r, n) { return new T.SphereGeometry(r, n || 24, Math.round((n || 24) * .7)); }
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  /* 두 점을 잇는 막대 */
  function rod(p, a, b, r, m, n) { var d = b.clone().sub(a), k = put(p, cyl(r, r, 1, n || 10), m); aim(k, a, b, d); return k; }
  function aim(k, a, b, d) { d = d || b.clone().sub(a); k.scale.y = d.length(); k.position.copy(a).addScaledVector(d, .5); k.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
  /* 네모뿔대: 아래 w×d, 위 w2×d2 */
  function frustum(w, d, w2, d2, h) {
    var a = [[-w, -d], [w, -d], [w, d], [-w, d]], b = [[-w2, -d2], [w2, -d2], [w2, d2], [-w2, d2]], v = [], i;
    function q(p1, p2, p3, p4) { v.push.apply(v, [].concat(p1, p2, p3, p1, p3, p4)); }
    for (i = 0; i < 4; i++) { var j = (i + 1) % 4; q([a[j][0] / 2, 0, a[j][1] / 2], [a[i][0] / 2, 0, a[i][1] / 2], [b[i][0] / 2, h, b[i][1] / 2], [b[j][0] / 2, h, b[j][1] / 2]); }
    q([b[3][0] / 2, h, b[3][1] / 2], [b[2][0] / 2, h, b[2][1] / 2], [b[1][0] / 2, h, b[1][1] / 2], [b[0][0] / 2, h, b[0][1] / 2]);
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  function many(p, g, m, list) { var a = new T.InstancedMesh(g, m, list.length); list.forEach(function (x, i) { a.setMatrixAt(i, x); }); a.castShadow = a.receiveShadow = true; p.add(a); return a; }
  function at(x, y, z, ry, sx, sy, sz) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), V(sx || 1, sy || 1, sz || 1)); }
  function person(p, x, z) { var g = new T.Group(), m = mat("#c4483a"); put(g, cyl(.19, .15, .85, 12), m, 0, 1, 0); put(g, cyl(.15, .12, .6, 12), mat("#2d3c4a"), 0, .3, 0); put(g, ball(.15), mat("#e0b48c"), 0, 1.55, 0); g.position.set(x, 0, z); p.add(g); return g; }
  function ground(p, r, c) { var a = put(p, cyl(r, r * 1.01, r * .03, 72), mat(c, { roughness: 1 }), 0, -r * .015, 0); a.castShadow = false; return a; }
  /* 흔들리지 않는 마구잡이 수 */
  function dice(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rough(g, k, seed) {
    var r = dice(seed), p = g.attributes.position, seen = {}, i;
    for (i = 0; i < p.count; i++) { var id = [p.getX(i).toFixed(3), p.getY(i).toFixed(3), p.getZ(i).toFixed(3)].join(); var o = seen[id] || (seen[id] = [(r() - .5) * k, (r() - .5) * k * .6, (r() - .5) * k]); p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]); }
    g.computeVertexNormals(); return g;
  }
  function glide(st, k, to, dt) { var d = to - st[k]; st[k] += still ? d : d * (1 - Math.exp(-dt * 3.2)); return st[k]; }

  /* 모형마다 { r: 반지름, y: 바라보는 높이, yaw, pitch, pts: [자리…], act(on), tick(dt,t) } 를 돌려줌 */
  var B = {};
  B[2] = function (g) {
    var brick = mat("#b98a5a"), dark = mat("#96683f"), tier = [[64, 45, 58, 39, 11], [40, 27, 36, 23, 6], [22, 15, 19, 12, 4]], y = 0;
    ground(g, 58, "#8f8058");
    tier.forEach(function (t, i) {
      put(g, frustum(t[0], t[1], t[2], t[3], t[4]), i % 2 ? dark : brick, 0, y, 0);
      if (!i) { var l = [], k; for (k = -5; k <= 5; k++) l.push(at(k * 5.4, 5, 22, 0, 1, 1, 1), at(k * 5.4, 5, -22, 0)); many(g, frustumStrip(), dark, l); }
      y += t[4];
    });
    put(g, box(11, 6, 8), mat("#5f7f96"), 0, y + 3, 0); put(g, box(3, 4, .4), mat("#3a2a1c"), 0, y + 2, 4.1); put(g, box(12, .8, 9), mat("#d8c49a"), 0, y + 6.3, 0);
    var st = [], n = 26, i; for (i = 0; i < n; i++) { var h = 11 * (i + 1) / n; st.push(at(0, h / 2, 46 - i * 1.0, 0, 6, h, 1.02)); st.push(at(-29 + i * 1.0, h / 2, 24.2, 0, 1.02, h, 5)); st.push(at(29 - i * 1.0, h / 2, 24.2, 0, 1.02, h, 5)); }
    many(g, box(1, 1, 1), mat("#cda878"), st);
    put(g, box(9, 6, 5), brick, 0, 14, 19.5); put(g, box(3.4, 4.4, .4), mat("#3a2a1c"), 0, 13.2, 22.1);
    return { r: 40, y: 9, yaw: .55, pitch: .42, pts: [V(0, 7, 38), V(30, 6, 12), V(-31, 3, -8), V(0, 28, 0)] };
  };
  function frustumStrip() { return box(1.6, 9.4, 1.4); }
  B[3] = function (g) {
    var s = .1, stone = mat("#cfae74"), inn = new T.Group(), k = { o: 1 }, on = false;
    ground(g, 48, "#c2a468");
    function pyr(b, h, x, z, m) { return put(g, frustum(b * s, b * s, .01, .01, h * s), m, x * s, 0, z * s); }
    var m0 = mat("#d8b77c", { transparent: true, side: T.DoubleSide }), ox = 178, oz = -229, ax = ox - 207, az = oz + 219, bx = ox - 356, bz = oz + 458;
    pyr(230.3, 146.5, ox, oz, m0); pyr(215.5, 143.5, ax, az, stone); pyr(106, 66, bx, bz, stone);
    put(g, frustum(5.2, 5.2, .01, .01, 3.5), mat("#efe6d0"), ax * s, 10.9, az * s);
    var lines = [], i, L = function (a, b, y) { lines.push(a, y, b); };
    for (i = 1; i < 26; i++) { var q = 11.53 * (1 - i / 26), yy = 14.65 * i / 26; [[-q, -q, q, -q], [q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q]].forEach(function (c) { L(c[0], c[1], yy); L(c[2], c[3], yy); }); }
    var lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
    var lm = new T.LineBasicMaterial({ color: "#8f7040", transparent: true });
    var ls = lineSeg(lg, lm); ls.position.set(ox * s, 0, oz * s); g.add(ls);
    var glow = mat("#ffb648", { emissive: "#d07a10", emissiveIntensity: .7 });
    rod(inn, V(0, 1.7, 11), V(0, -3, 1.5), .16, glow); rod(inn, V(0, -.4, 6.9), V(0, 2.1, 3.2), .16, glow); rod(inn, V(0, 2.1, 3.2), V(0, 4.3, -.4), .42, glow); rod(inn, V(0, 2.1, 3.2), V(0, 2.1, 0), .14, glow);
    put(inn, box(1.05, .6, .6), glow, -.2, 4.5, -.9); put(inn, box(.6, .6, .6), glow, 0, 2.3, -.2); put(inn, box(1.2, .4, .8), glow, 0, -3, 1.2);
    inn.position.set(ox * s, 0, oz * s); inn.visible = false; g.add(inn);
    return { r: 38, y: 3, yaw: .91, pitch: .3, pts: [V(ox * s, 15, oz * s), V(ax * s, 14.6, az * s), V(bx * s, 7, bz * s), V(ox * s - .2, 4.6, oz * s - .9), V(ox * s, 3.3, oz * s + 1.4)], need: [3, 4],
      act: function (v) { on = v; if (v) inn.visible = true; }, tick: function (dt) { var a = glide(k, "o", on ? .22 : 1, dt); m0.opacity = a; m0.depthWrite = a > .9; lm.opacity = a; if (a > .97) inn.visible = on; } };
  };
  function lineSeg(geo, m) { var l = new T.Line(geo, m); l.isLineSegments = true; return l; }
  B[5] = function (g) {
    var st = mat("#9b9a92", { flatShading: true }), st2 = mat("#87877f", { flatShading: true }), k = { y: 0 }, on = false;
    ground(g, 7.5, "#7c8d5a");
    var top = put(g, rough(new T.BoxGeometry(7.1, 1.05, 5.5, 9, 2, 7), .42, 7), st, 0, 2.1, 0);
    put(g, rough(new T.BoxGeometry(4.6, 2, .7, 6, 3, 2), .22, 3), st2, 0, .7, 1.15); put(g, rough(new T.BoxGeometry(4.6, 2, .7, 6, 3, 2), .22, 11), st2, 0, .7, -1.15);
    person(g, 4.9, 1.6);
    return { r: 5.2, y: 1.4, yaw: .5, pitch: .22, pts: [V(-1.5, 2.75, 1.2), V(1.2, .9, 1.6), V(-2.2, .7, 0), V(4.9, 1.8, 1.6)],
      act: function (v) { on = v; }, tick: function (dt) { top.position.y = 2.1 + glide(k, "y", on ? 1.9 : 0, dt); } };
  };
  B[7] = function (g) {
    var w = mat("#ece5d6"), w2 = mat("#d9cfbb"), roof = new T.Group(), k = { y: 0 }, on = false, L = 69.5, D = 30.9, i;
    ground(g, 52, "#a89a78");
    for (i = 0; i < 3; i++) put(g, box(L + 4.2 - i * 1.4, .55, D + 4.2 - i * 1.4), i % 2 ? w2 : w, 0, .27 + i * .55, 0);
    var y0 = 1.65, H = 10.4, c = [], cap = [], ab = [], X = L / 2 - 1.1, Z = D / 2 - 1.1;
    function col(x, z, s) { c.push(at(x, y0 + H * .47, z, 0, s, 1, s)); cap.push(at(x, y0 + H * .96, z, 0, s, 1, s)); }
    for (i = 0; i < 17; i++) { var x = -X + 2 * X * i / 16; col(x, Z, 1); col(x, -Z, 1); }
    for (i = 1; i < 7; i++) { var z = -Z + 2 * Z * i / 7; col(X, z, 1); col(-X, z, 1); }
    for (i = 0; i < 6; i++) { z = -8 + 16 * i / 5; col(X - 5.2, z, .86); col(-X + 5.2, z, .86); }
    many(g, cyl(.74, .95, H * .94, 20), w, c); many(g, cyl(1.2, .74, H * .08, 20), w, cap);
    var wall = y0 + H / 2, WZ = 9.6, WX = 24;
    put(g, box(WX * 2, H, 1), w2, 0, wall, WZ); put(g, box(WX * 2, H, 1), w2, 0, wall, -WZ); put(g, box(1, H, WZ * 2), w2, -9, wall, 0);
    [WX, -WX].forEach(function (x) { put(g, box(1, H, 6.6), w2, x, wall, 6.4); put(g, box(1, H, 6.6), w2, x, wall, -6.4); });
    put(roof, box(L, 1.6, D), w, 0, y0 + H + .8, 0); put(roof, box(L - .3, 1.5, D - .3), w2, 0, y0 + H + 2.35, 0); put(roof, box(L + 1, .5, D + 1), w, 0, y0 + H + 3.3, 0);
    var tr = [], n; for (i = 0; i < 33; i++) { x = -L / 2 + 1 + (L - 2) * i / 32; tr.push(at(x, y0 + H + 2.35, D / 2), at(x, y0 + H + 2.35, -D / 2)); } for (i = 0; i < 15; i++) { z = -D / 2 + 1 + (D - 2) * i / 14; tr.push(at(L / 2, y0 + H + 2.35, z, PI / 2), at(-L / 2, y0 + H + 2.35, z, PI / 2)); }
    many(roof, box(.9, 1.5, .5), w, tr);
    var sh = new T.Shape(); sh.moveTo(-D / 2 - .5, 0); sh.lineTo(D / 2 + .5, 0); sh.lineTo(0, 4.2); sh.lineTo(-D / 2 - .5, 0);
    var eg = new T.ExtrudeGeometry(sh, { depth: L - 1.6, bevelEnabled: false }); put(roof, eg, mat("#c9a27c"), -(L - 1.6) / 2, y0 + H + 3.55, 0, 0, PI / 2, 0);
    [L / 2 - .4, -L / 2 + .4].forEach(function (x) { var a = V(x, y0 + H + 3.6, D / 2 + .5), b = V(x, y0 + H + 7.9, 0), d = V(x, y0 + H + 3.6, -D / 2 - .5); rod(roof, a, b, .42, w, 6); rod(roof, b, d, .42, w, 6); });
    g.add(roof);
    var gold = mat("#d9a93a", { metalness: .55, roughness: .4 }), iv = mat("#f1e3cb"), A = new T.Group();
    put(A, box(4, 1.2, 6), w, 0, .6, 0); put(A, cyl(.95, 1.5, 6, 16), gold, 0, 4.2, 0); put(A, cyl(.8, .95, 1.9, 16), gold, 0, 8.1, 0); put(A, ball(.62), iv, 0, 9.9, 0); put(A, new T.ConeGeometry(.8, 1.3, 16), gold, 0, 10.7, 0);
    rod(A, V(0, 8.6, -.8), V(1.7, 6.8, -1.7), .24, iv); put(A, cyl(1.5, 1.5, .2, 28), gold, .5, 2.8, 2.1, 0, 0, PI / 2); rod(A, V(.8, 1.2, 1.6), V(.8, 10, 1.6), .08, gold);
    A.position.set(-3, y0, 0); g.add(A);
    return { r: 39, y: 7, yaw: .75, pitch: .3, pts: [V(0, 9, Z + 1), V(X + .8, 6, 9), V(L / 2 + .4, y0 + H + 5, 0), V(-3, 12, 0), V(20, 1.6, D / 2 + 1.6)], need: [3],
      act: function (v) { on = v; }, tick: function (dt) { var y = glide(k, "y", on ? 26 : 0, dt); roof.position.y = y; roof.visible = y < 24; } };
  };
  B[20] = function (g) {
    var m = [mat("#a79d89"), mat("#9a907c"), mat("#b1a793")], R = dice(5), sets = [[], [], []], i, j, h0 = .8, h = 7.7 / 27;
    ground(g, 6, "#7f9159");
    put(g, box(5.35, .4, 5.35), m[1], 0, .2, 0); put(g, box(5.1, .4, 5.1), m[0], 0, .6, 0);
    function rad(t) { return 2.45 - 1.02 * Math.pow(Math.sin(Math.min(1, t * 1.12) * PI / 2), 1.7); }
    for (i = 0; i < 27; i++) {
      var r = rad((i + .5) / 27), n = Math.round(9 + r * 3), a0 = R() * 6;
      for (j = 0; j < n; j++) {
        var a = a0 + j * 2 * PI / n, da = Math.atan2(Math.sin(a), Math.cos(a));
        if (i >= 12 && i <= 14) { a0 = 0; a = (j + .5) * (2 * PI - .62) / n + .31; }
        var w = (i >= 12 && i <= 14 ? (2 * PI - .62) / n : 2 * PI / n) * r * 1.0;
        sets[Math.floor(R() * 3)].push(at(Math.sin(a) * (r - .2), h0 + (i + .5) * h, Math.cos(a) * (r - .2), a, w * .985, h * .955, .42 + R() * .02));
      }
    }
    sets.forEach(function (l, i) { many(g, box(1, 1, 1), m[i], l); });
    put(g, cyl(1.25, 2.1, 7.5, 32), mat("#5e5748"), 0, h0 + 3.75, 0); var ry = h0 + 13.5 * h; put(g, box(.9, h * 3, .1), mat("#17140f"), 0, ry, rad(.5) - .42);
    var y = h0 + 7.7; [0, .33].forEach(function (d, i) { [-.95, .95].forEach(function (o) { put(g, i ? box(.33, .33, 3) : box(3, .33, .33), m[2], i ? o : 0, y + .17 + d, i ? 0 : o); }); });
    person(g, 3.1, 2);
    return { r: 5.6, y: 4.5, yaw: .4, pitch: .14, near: 1, pts: [V(-1.7, 6, 1), V(0, ry, 1.75), V(1.2, 9.2, 0), V(-2, .9, 2.6), V(3.1, 1.8, 2)] };
  };
  function letter(ch, flip, ink, bg) {
    var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 128; c.height = 192;
    x.fillStyle = bg; x.fillRect(0, 0, 128, 192); if (flip) { x.translate(128, 0); x.scale(-1, 1); }
    x.fillStyle = ink; x.font = "700 150px Georgia, 'Times New Roman', serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 64, 102);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  B[34] = function (g) {
    var W = "BIBLIA", lead = mat("#9aa3a8", { metalness: .55, roughness: .45 }), wood = mat("#7a4f2b"), k = { t: 9 }, i, n = W.length;
    put(g, box(9.6, .4, 4.6), wood, 0, -.2, 0); put(g, box(9.6, 1.5, .35), wood, 0, .7, -1.55); put(g, box(9.6, 1.5, .35), wood, 0, .7, 1.55); put(g, box(.5, 1.5, 3.4), wood, -4.4, .7, 0); put(g, box(.5, 1.5, 3.4), wood, 4.4, .7, 0);
    for (i = 0; i < n; i++) {
      var x = (2.5 - i) * 1.3, top = new T.MeshStandardMaterial({ map: letter(W[i], true, "#15181a", "#aeb7bb"), metalness: .3, roughness: .5 });
      put(g, box(1.24, 2.1, 1.9), [lead, lead, top, lead, lead, lead], x, 1.05, 0);
    }
    var c = document.createElement("canvas"), q = c.getContext("2d"); c.width = 1024; c.height = 512; q.fillStyle = "#f4ecd8"; q.fillRect(0, 0, 1024, 512);
    var blank = new T.CanvasTexture(c); blank.colorSpace = T.SRGBColorSpace;
    var sheet = new T.Group(), pm = mat("#ffffff", { map: blank }), printed = false; sheet.add(new T.Mesh(new T.PlaneGeometry(9, 4.5), pm)); sheet.children[0].castShadow = true; put(sheet, new T.PlaneGeometry(9, 4.5), mat("#f4ecd8"), 0, 0, -.02, 0, PI, 0); g.add(sheet);
    function print(yes) { q.fillStyle = "#f4ecd8"; q.fillRect(0, 0, 1024, 512); if (yes) { q.fillStyle = "#15181a"; q.font = "700 170px Georgia, 'Times New Roman', serif"; q.textAlign = "center"; q.textBaseline = "middle"; for (var i = 0; i < n; i++) q.fillText(W[i], 512 + (i - 2.5) * 148, 268); } blank.needsUpdate = true; printed = yes; }
    print(true);
    var on = 0;
    return { r: 6.2, y: 2.2, yaw: .28, pitch: .62, pts: [V(-1.95, 2.15, .4), V(3.9, 1.9, .9), V(-4.4, 1.5, 1.4), V(3.4, 5.4, -2.6)],
      act: function () { k.t = 0; print(false); return "again"; },
      tick: function (dt) {
        /* 0~1.2초 내려오기, 1.2~1.8 누르기, 1.8~3.2 들어서 세우기 */
        k.t = Math.min(9, k.t + (still ? 9 : dt)); var t = k.t, e, s = function (a) { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
        if (t < 1.2) { e = 1 - s(t / 1.2); } else if (t < 1.8) { e = 0; if (!printed) print(true); } else { e = s((t - 1.8) / 1.4); if (!printed) print(true); }
        /* 세워 든 종이는 앞면(글자)이 보이고, 덮으면 글자 면이 아래로 감 */
        sheet.rotation.x = PI / 2 - e * (PI / 2 + .25); sheet.position.set(0, 2.16 + e * 2.7, -e * 2.7);
      } };
  };
  B[42] = function (g) {
    var P = [["수성", 1.5, .241, .13, "#b9a58e"], ["금성", 2.2, .615, .2, "#e8c884"], ["지구", 3, 1, .22, "#4f9ed8"], ["화성", 3.9, 1.881, .17, "#d4633c"], ["목성", 5.4, 11.86, .46, "#d9b48a"], ["토성", 7, 29.46, .38, "#e3cf9a"]];
    var G = [["금성", 2.9, .615], ["수성", 2.1, .241], ["해", 3.7, 1]], t0 = 3, geo = false, mix = { v: 0 }, sun = put(g, ball(.62, 36), new T.MeshBasicMaterial({ color: "#ffd35c" }), 0, 0, 0); sun.castShadow = false;
    var li = new T.PointLight("#fff0c8", 60, 0, 1.6); g.add(li);
    var line = function (r, c) { var a = new T.Mesh(new T.RingGeometry(r - .012, r + .012, 128), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, transparent: true, opacity: .55 })); a.rotation.x = PI / 2; g.add(a); return a; };
    var ps = P.map(function (p) { var m = put(g, ball(p[3], 28), mat(p[4])); m.castShadow = false; return m; });
    put(ps[5], new T.RingGeometry(.52, .82, 48), mat("#cdb98a", { side: T.DoubleSide }), 0, 0, 0, PI / 2 - .35, 0, 0);
    var hel = P.map(function (p) { return line(p[1], "#9fd0c4"); }), R2 = [2, 2.9, 3.7, 4.6, 5.8, 7.2], ge = R2.map(function (r) { return line(r, "#e6b98a"); });
    var epi = [0, 1, 3, 4, 5].map(function (i) { var a = line([.45, .6, 0, .75, .6, .5][i], "#e6b98a"); a.visible = false; return a; });
    var dA = V(0, 0, 0), dB = V(0, 0, 0), run = 0;
    function on2(r, a, o) { return o.set(Math.cos(a) * r, 0, -Math.sin(a) * r); }
    return { r: 8, y: 0, yaw: .3, pitch: .62, dark: true, pts: [sun, ps[2], ps[3], ps[5]],
      act: function (v) { geo = v; },
      tick: function (dt) {
        run += still ? 0 : dt * .9; var m = glide(mix, "v", geo ? 1 : 0, dt), sA = run + t0;
        hel.forEach(function (a) { a.material.opacity = .55 * (1 - m); a.visible = m < .98; }); ge.forEach(function (a) { a.material.opacity = .5 * m; a.visible = m > .02; });
        on2(R2[2], sA, dB); sun.position.copy(dB).multiplyScalar(m); li.position.copy(sun.position);
        var ei = 0;
        P.forEach(function (p, i) {
          var a = (run + i * 1.7) / p[2] + i; on2(p[1], i === 2 ? sA + PI : a, dA);
          if (i === 2) dB.set(0, 0, 0); else {
            /* 천동설: 큰 원 위에 중심을 둔 작은 원 */
            var inner = i < 2, big = inner ? sA : a, sm = inner ? a : sA, r = [.45, .6, 0, .75, .6, .5][i], e = epi[ei++];
            on2(R2[i < 2 ? i : i], big, dB); e.position.copy(dB); e.visible = m > .02; e.material.opacity = .5 * m; dB.x += Math.cos(sm) * r; dB.z -= Math.sin(sm) * r;
          }
          ps[i].position.copy(dA).lerp(dB, m);
        });
      } };
  };
  B[43] = function (g) {
    var wood = mat("#80532f"), wd = mat("#5f3b20"), roofM = mat("#5a5f55"), iron = mat("#c9ccc4", { metalness: .7, roughness: .35 }), i, go = true, tm = 0, ship = new T.Group(), oars = [];
    var sea = put(g, cyl(15, 15, .3, 72), mat("#2c6a82", { roughness: .35, transparent: true, opacity: .93 }), 0, -.15, 0); sea.castShadow = false;
    /* 배 밑: 단면을 이어 붙인 몸체 */
    var sec = [[-8.4, 1.9, 1.7], [-7, 2.5, .3], [-3, 2.9, -.5], [2, 2.9, -.5], [6.2, 2.4, .1], [8.4, 1.5, 1.5]], v = [], q = function (a, b, c, d) { v.push.apply(v, [].concat(a, b, c, a, c, d)); };
    var ring = function (s) { return [[s[0], 2.2, -s[1]], [s[0], s[2], -s[1] * .72], [s[0], s[2], s[1] * .72], [s[0], 2.2, s[1]]]; };
    for (i = 0; i < 5; i++) { var a = ring(sec[i]), b = ring(sec[i + 1]); for (var j = 0; j < 3; j++) q(a[j], a[j + 1], b[j + 1], b[j]); }
    a = ring(sec[0]); q(a[3], a[2], a[1], a[0]); a = ring(sec[5]); q(a[0], a[1], a[2], a[3]);
    var hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute(v, 3)); hg.computeVertexNormals(); put(ship, hg, mat("#7a4d2a", { side: T.DoubleSide }));
    put(ship, box(15.4, .3, 7), wd, 0, 2.3, 0); put(ship, box(14.4, 1.7, 6.6), wood, 0, 3.3, 0); put(ship, box(15, .22, 7), wd, 0, 4.2, 0);
    var holes = [], dr = []; for (i = 0; i < 7; i++) { [1, -1].forEach(function (s) { holes.push(at(-5.7 + i * 1.9, 3.4, s * 3.32)); dr.push(at(-4.75 + i * 1.9, 3.3, s * 3.33, 0, .14, 1.7, .1)); }); }
    many(ship, box(.75, .75, .1), mat("#1d120a"), holes); many(ship, box(1, 1, 1), wd, dr);
    holes.slice(0).forEach(function (h) { var p = V(0, 0, 0).setFromMatrixPosition(h), s = Math.sign(p.z); put(ship, cyl(.15, .19, .9, 14), mat("#3b3f3e", { metalness: .6, roughness: .5 }), p.x, 3.38, p.z + s * .25, PI / 2, 0, 0); });
    /* 등딱지 덮개 */
    var sg = new T.SphereGeometry(1, 40, 14, 0, 2 * PI, 0, PI / 2), sh = put(ship, sg, roofM, 0, 4.25, 0); sh.scale.set(7.6, 2.5, 3.6);
    var pl = [], sp = [], r = dice(9), up = V(0, 1, 0), nn = V(0, 0, 0), qq = new T.Quaternion();
    for (i = -7; i <= 7; i++) for (j = -3; j <= 3; j++) {
      var x = i * .98 + (j % 2 ? .49 : 0), z = j * .95, f = 1 - x * x / 57.8 - z * z / 12.96; if (f < .05 || (!j && 0)) continue; var y = Math.sqrt(f) * 2.5;
      nn.set(x / 57.8, y / 6.25, z / 12.96).normalize(); qq.setFromUnitVectors(up, nn);
      pl.push(new T.Matrix4().compose(V(x, 4.25 + y, z), qq, V(1, 1, 1))); sp.push(new T.Matrix4().compose(V(x, 4.25 + y, z).addScaledVector(nn, .3), qq, V(1, 1, 1)));
    }
    many(ship, cyl(.5, .56, .1, 6), mat("#6b7264", { flatShading: true }), pl); many(ship, new T.ConeGeometry(.075, .62, 8), iron, sp);
    /* 용머리와 꼬리 */
    var gr = mat("#4c7a52"), red = mat("#b23a2c"), hd = new T.Group(); rod(hd, V(-.4, 0, 0), V(1.3, 1.3, 0), .42, gr, 14); put(hd, box(1.3, .5, .85), gr, 2, 1.75, 0, 0, 0, .12); put(hd, box(1.05, .24, .7), gr, 1.95, 1.2, 0, 0, 0, -.16); put(hd, box(.85, .16, .5), red, 1.95, 1.42, 0);
    [1, -1].forEach(function (s) { put(hd, ball(.16), mat("#f3ead0"), 1.75, 2.08, s * .3); put(hd, ball(.08), mat("#111111"), 1.85, 2.12, s * .4); put(hd, new T.ConeGeometry(.1, .9, 8), mat("#e7dcc0"), 1.1, 2.4, s * .28, 0, 0, .7); });
    hd.position.set(7.3, 3.3, 0); ship.add(hd); rod(ship, V(-7.4, 3.6, 0), V(-9.4, 5, 0), .2, gr);
    for (i = 0; i < 8; i++) [1, -1].forEach(function (s) { var o = new T.Group(); rod(o, V(0, 0, 0), V(0, -2.3, s * 3.3), .08, mat("#b98a55")); var bl = put(o, box(.34, 1.3, .08), mat("#b98a55"), 0, -2.45, s * 3.5, s * -.95, 0, 0); o.position.set(-5.6 + i * 1.6, 2.1, s * 2.9); ship.add(o); oars.push([o, s]); });
    ship.position.y = .35; g.add(ship);
    return { r: 10.4, y: 2.8, yaw: .7, pitch: .26, pts: [V(-1, 7.3, .8), V(9.6, 5.8, 0), V(1.9, 3.8, 3.8), V(-2.4, 1.2, 5), V(4, .5, 2.9)],
      act: function (v) { go = !v; }, tick: function (dt, t) { if (still) return; if (go) tm += dt * 2.1; oars.forEach(function (o) { o[0].rotation.y = o[1] * Math.sin(tm) * .32; o[0].rotation.x = o[1] * (Math.cos(tm) * .11); }); ship.position.y = .35 + Math.sin(t * 1.1) * .07; ship.rotation.x = Math.sin(t * .8) * .014; } };
  };
  B[49] = function (g) {
    var iron = mat("#4b5559", { metalness: .55, roughness: .5 }), brass = mat("#c99b45", { metalness: .65, roughness: .38 }), wood = mat("#7d5530"), stone = mat("#8d8a80"), run = true, th = 1.2;
    put(g, box(14.5, .6, 5.6), stone, 0, -.3, 0);
    [1.05, -1.05].forEach(function (z) { rod(g, V(-1.3, 0, z), V(0, 7, z), .2, wood); rod(g, V(1.3, 0, z), V(0, 7, z), .2, wood); });
    var cx = -4.1, glass = mat("#b7d3d8", { transparent: true, opacity: .24, roughness: .1, depthWrite: false }); put(g, cyl(1.05, 1.05, 3.6, 40, true), glass, cx, 2.1, 0).castShadow = false; put(g, cyl(1.2, 1.2, .22, 40), brass, cx, .3, 0); put(g, cyl(1.2, 1.2, .22, 40), brass, cx, 3.95, 0);
    var hot = new T.MeshStandardMaterial({ color: "#e2543a", transparent: true, opacity: .5, depthWrite: false }), cold = new T.MeshStandardMaterial({ color: "#4a90d6", transparent: true, opacity: .42, depthWrite: false });
    var up = put(g, cyl(.98, .98, 1, 36), hot, cx, 3, 0), dn = put(g, cyl(.98, .98, 1, 36), cold, cx, 1, 0); up.castShadow = dn.castShadow = false;
    var pis = put(g, cyl(1, 1, .36, 36), iron, cx, 2, 0), pr = put(g, cyl(.1, .1, 1, 12), brass);
    /* 응축기와 관 */
    put(g, cyl(.62, .62, 1.7, 28), mat("#5b87a8", { metalness: .4, roughness: .5 }), -6.3, .85, 1.3); rod(g, V(cx - .9, .7, .3), V(-6.3, 1.2, 1.3), .15, brass); rod(g, V(-6.6, 0, -1.4), V(-6.6, 3.7, -1.4), .16, mat("#b5523d")); rod(g, V(-6.6, 3.7, -1.4), V(cx - .7, 3.7, -.6), .16, mat("#b5523d"));
    var beam = new T.Group(); put(beam, box(8.6, .62, .5), wood, 0, 0, 0); put(beam, cyl(.24, .24, 2.6, 18), brass, 0, 0, 0, PI / 2, 0, 0); beam.position.set(0, 7, 0); g.add(beam);
    var S0 = V(4.1, 2.6, 0), R = 1.3, conn = put(g, cyl(.13, .13, 1, 12), iron), fly = new T.Group(), i;
    put(fly, new T.TorusGeometry(2.5, .2, 14, 72), iron); for (i = 0; i < 6; i++) { var s = put(fly, box(.17, 4.9, .14), iron, 0, 0, 0, 0, 0, i * PI / 6); } put(fly, cyl(.3, .3, .5, 20), brass, 0, 0, 0, PI / 2, 0, 0); fly.position.set(S0.x, S0.y, -1.15); g.add(fly);
    function gear() { var a = new T.Group(); put(a, cyl(.6, .6, .3, 32), brass, 0, 0, 0, PI / 2, 0, 0); for (var i = 0; i < 16; i++) { var q = i * PI / 8; put(a, box(.13, .16, .3), brass, Math.cos(q) * .65, Math.sin(q) * .65, 0, 0, 0, q - PI / 2); } g.add(a); return a; }
    var sunG = gear(), plG = gear(); sunG.position.copy(S0); sunG.position.z = .1; rod(g, V(S0.x, S0.y, -1.9), V(S0.x, S0.y, .3), .14, iron); rod(g, V(S0.x, 0, -1.9), V(S0.x, S0.y, -1.9), .2, wood);
    var link = put(g, box(.18, 1, .1), iron), P = V(0, 0, 0), e = V(0, 0, 0), a = V(0, 0, 0), LR = 4.5, last = 0;
    return { r: 7.4, y: 3.7, yaw: .32, pitch: .2, pts: [V(cx, 2.6, 1.05), V(-6.3, 1.8, 1.7), V(-1.6, 7.4, .3), V(S0.x, S0.y, .5), V(6.4, 3.6, -1)],
      act: function (v) { run = !v; },
      tick: function (dt) {
        if (run && !still) th += dt * 1.35; P.set(S0.x + R * Math.cos(th), S0.y + R * Math.sin(th), .1);
        var f = 0, k, y; for (k = 0; k < 4; k++) { var dx = P.x - 4.1 * Math.cos(f); y = P.y + Math.sqrt(LR * LR - dx * dx); f = Math.asin(Math.max(-.6, Math.min(.6, (y - 7) / 4.1))); }
        beam.rotation.z = f; e.set(4.1 * Math.cos(f), 7 + 4.1 * Math.sin(f), .1); aim(conn, P, e); var ln = Math.atan2(e.y - P.y, e.x - P.x);
        plG.position.copy(P); plG.rotation.z = ln; sunG.rotation.z = fly.rotation.z = 2 * th; link.position.set((P.x + S0.x) / 2, (P.y + S0.y) / 2, .32); link.scale.y = R; link.rotation.z = th - PI / 2;
        var py = 2.1 - Math.sin(f) * 4.1 * .92, down = Math.cos(th) > 0; py = Math.max(.75, Math.min(3.5, py)); pis.position.y = py; aim(pr, a.set(cx, py, 0), V(-4.1 * Math.cos(f), 7 - 4.1 * Math.sin(f), 0));
        up.scale.y = Math.max(.02, 3.82 - py - .18); up.position.y = (3.82 + py + .18) / 2; dn.scale.y = Math.max(.02, py - .18 - .42); dn.position.y = (py - .18 + .42) / 2;
        up.material = down ? hot : cold; dn.material = down ? cold : hot;
      } };
  };
  B[87] = function (g) {
    var C = { A: "#f0803c", T: "#f3cf4e", G: "#4fb56f", C: "#4b8fe0" }, M = {}, k; for (k in C) M[k] = mat(C[k], { roughness: .5 });
    var seq = "ATGCCGTAACGGTATCGATGC", n = seq.length, pair = { A: "T", T: "A", G: "C", C: "G" }, b1 = mat("#d9e2e6", { roughness: .4 }), b2 = mat("#8fa7b4", { roughness: .4 }), s = { o: 0 }, on = false, L = [], i, H = .5, R = 1.5, off = 2.55;
    var gr = cyl(.13, .13, 1, 12), sph = ball(.27, 20);
    for (i = 0; i < n; i++) { var a = seq[i], b = pair[a]; L.push({ p: put(g, sph, b1), q: put(g, sph, b2), a: put(g, gr, M[a]), b: put(g, gr, M[b]), r: put(g, cyl(.13, .13, 1, 10), b1), t: put(g, cyl(.13, .13, 1, 10), b2) }); }
    L[n - 1].r.visible = L[n - 1].t.visible = false;
    function lay(o) {
      var P = [], Q = [], i;
      for (i = 0; i < n; i++) { var t = i * PI / 5, y = (i - (n - 1) / 2) * H, w = o * Math.pow(Math.max(0, (i - 7) / (n - 7)), 1.3) * 2.6; P.push(V(Math.cos(t) * R + w, y, -Math.sin(t) * R)); Q.push(V(Math.cos(t + off) * R - w, y, -Math.sin(t + off) * R)); }
      L.forEach(function (l, i) {
        var p = P[i], q = Q[i], half = Math.min(p.distanceTo(q) / 2, 1.44), d = q.clone().sub(p).normalize();
        l.p.position.copy(p); l.q.position.copy(q); aim(l.a, p, p.clone().addScaledVector(d, half)); aim(l.b, q, q.clone().addScaledVector(d, -half));
        if (i < n - 1) { aim(l.r, p, P[i + 1]); aim(l.t, q, Q[i + 1]); }
      });
    }
    lay(0); var lastO = 0;
    return { r: 6, y: 0, yaw: .2, pitch: .08, spin: .28, pts: [L[13].q, L[9].b, L[5].a, L[2].p], act: function (v) { on = v; }, tick: function (dt) { var o = glide(s, "o", on ? 1 : 0, dt); if (Math.abs(o - lastO) > .0005) { lay(o); lastO = o; } } };
  };
  B[93] = function (g) {
    var gold = mat("#d6a13c", { metalness: .55, roughness: .42, flatShading: true }), gr = mat("#b9bfc2", { metalness: .25, roughness: .55, flatShading: true }), dk = mat("#33383a"), leg = mat("#c9ab62", { metalness: .4 }), up = new T.Group(), k = { y: 0 }, on = false, i, r = dice(21);
    var moon = put(g, rough(new T.CircleGeometry(9.5, 60), .01, 2), mat("#8b8b88", { roughness: 1 }), 0, 0, 0, -PI / 2); put(g, cyl(9.5, 9.2, .5, 60), mat("#6f6f6d"), 0, -.27, 0);
    for (i = 0; i < 16; i++) { var an = r() * 6.28, d = 4.6 + r() * 4, w = .2 + r() * .55; var t = put(g, new T.TorusGeometry(w, w * .22, 8, 28), mat("#979793", { roughness: 1 }), Math.cos(an) * d, 0, Math.sin(an) * d, PI / 2); t.scale.z = .6; t.castShadow = false; }
    put(g, cyl(2.05, 2.05, 1.6, 8), gold, 0, 2.3, 0, 0, PI / 8, 0); put(g, cyl(2.1, 2.1, .12, 8), dk, 0, 3.12, 0, 0, PI / 8, 0); put(g, cyl(.35, .75, .95, 24, true), mat("#55595a", { side: T.DoubleSide, metalness: .4 }), 0, 1.05, 0);
    for (i = 0; i < 4; i++) { var a = i * PI / 2, c = Math.cos(a), s = Math.sin(a), ft = V(c * 4.2, .12, s * 4.2), kn = V(c * 2.9, 2.6, s * 2.9), pr = V(-s, 0, c); rod(g, kn, ft, .1, leg); rod(g, V(c * 1.9, 3, s * 1.9), kn, .09, leg); [1, -1].forEach(function (q) { rod(g, V(c * 1.75, 1.7, s * 1.75).addScaledVector(pr, q * .75), ft.clone().lerp(kn, .4), .06, leg); }); put(g, cyl(.46, .32, .16, 24), gold, ft.x, .1, ft.z); }
    /* 사다리는 앞(+z) 다리에 */
    var f1 = V(0, 2.75, 3.05), f2 = V(0, .8, 4.05); [-.22, .22].forEach(function (x) { rod(g, V(x, f1.y, f1.z), V(x, f2.y, f2.z), .035, gr); }); for (i = 0; i < 8; i++) { var p = f1.clone().lerp(f2, (i + .5) / 8); rod(g, V(-.22, p.y, p.z), V(.22, p.y, p.z), .03, gr); } put(g, box(.95, .08, 1.1), gr, 0, 3.05, 2.45);
    put(up, cyl(1.18, 1.18, 2.2, 14), gr, 0, 1.5, .25, PI / 2, 0, 0); put(up, box(2.5, 1.5, 1.6), gr, 0, 1.35, -.75); put(up, box(1, 1.3, 1.1), gold, 1.55, 1.2, -.3); put(up, box(1, 1.3, 1.1), gold, -1.55, 1.2, -.3); put(up, box(1.7, .55, 1.5), dk, 0, .35, -.1); put(up, cyl(.5, .55, .55, 20), dk, 0, 2.85, -.2);
    var win = new T.Shape(); win.moveTo(0, 0); win.lineTo(.55, .12); win.lineTo(.1, .55); win.lineTo(0, 0);
    [1, -1].forEach(function (s) { var m = put(up, new T.ExtrudeGeometry(win, { depth: .04, bevelEnabled: false }), mat("#10171c", { side: T.DoubleSide, roughness: .2 }), s * .28, 1.65, 1.34); m.scale.x = s; });
    put(up, box(.75, .75, .06), mat("#8d9497"), 0, .95, 1.37); [[1.75, -1.5], [-1.75, -1.5], [1.6, 1], [-1.6, 1]].forEach(function (q) { put(up, box(.26, .26, .26), gr, q[0], 1.7, q[1]); [0, PI / 2].forEach(function (y) { put(up, cyl(.09, .05, .6, 10), dk, q[0], 1.7, q[1], PI / 2, 0, y); }); rod(up, V(q[0], 1.7, q[1]), V(q[0] * .5, 1.5, q[1] * .6), .04, gr); });
    rod(up, V(.9, 2.4, -.6), V(1.2, 3.3, -.6), .03, gr); put(up, cyl(.42, .1, .2, 20), gr, 1.25, 3.4, -.6, .5, 0, -.4);
    var fire = put(up, new T.ConeGeometry(.4, 1.9, 20), new T.MeshBasicMaterial({ color: "#ffd58a", transparent: true, opacity: .75 }), 0, -.8, 0, PI, 0, 0); fire.castShadow = false; fire.visible = false;
    up.position.y = 3.2; g.add(up); person(g, 2.6, 4.6);
    return { r: 6, y: 3.1, yaw: .45, pitch: .16, dark: true, pts: [function (o) { return o.set(-1.1, up.position.y + 2, .8); }, V(-1.8, 2.5, 1.1), V(4.2, .4, 0), V(.2, 1.7, 3.7), V(2.6, 1.8, 4.6)],
      act: function (v) { on = v; }, tick: function (dt, t) { var y = glide(k, "y", on ? 2.4 : 0, dt * .4); up.position.y = 3.2 + y; fire.visible = on && y < 2.3 && y > .02; if (fire.visible) fire.scale.y = .8 + Math.sin(t * 40) * .15; } };
  };
  B[99] = function (g) {
    var R = 2, skin = mat("#8f9aa6", { side: T.DoubleSide, roughness: .7 }), red = mat("#d2503f", { roughness: .55 }), org = mat("#e9a24a"), k = { o: 0 }, on = false, i, half = new T.Group(), back = new T.Group(), n = 34;
    put(back, new T.SphereGeometry(R, 48, 32, 0, PI), skin); put(half, new T.SphereGeometry(R, 48, 32, PI, PI), skin); put(back, new T.SphereGeometry(R * .93, 48, 32, 0, PI), mat("#c9b7a0", { side: T.DoubleSide })); put(half, new T.SphereGeometry(R * .93, 48, 32, PI, PI), mat("#c9b7a0", { side: T.DoubleSide }));
    /* 바깥쪽과 안쪽 막 사이를 메우는 테 */
    put(back, new T.RingGeometry(R * .93, R, 64), mat("#e4d8c4", { side: T.DoubleSide })); put(half, new T.RingGeometry(R * .93, R, 64), mat("#e4d8c4", { side: T.DoubleSide }));
    [back, half].forEach(function (h) { h.children.forEach(function (c) { c.receiveShadow = false; }); });
    var stem = cyl(.06, .045, .42, 10), cap = ball(.15, 14), up = V(0, 1, 0), q = new T.Quaternion(), bump = ball(.075, 10), A = [[], []], C = [[], []], D = [[], []];
    function spot(j, m) { var y = 1 - 2 * (j + .5) / m, a = j * 2.39996, w = Math.sqrt(1 - y * y); return V(Math.cos(a) * w, y, Math.sin(a) * w); }
    for (i = 0; i < n; i++) { var d = spot(i, n), s = d.z > 0 ? 0 : 1; if (Math.abs(d.z) < .07) continue; q.setFromUnitVectors(up, d); A[s].push(new T.Matrix4().compose(d.clone().multiplyScalar(R + .2), q, V(1, 1, 1))); [0, 1, 2].forEach(function (j) { var o = V(Math.cos(j * 2.094) * .12, 0, Math.sin(j * 2.094) * .12).applyQuaternion(q); C[s].push(new T.Matrix4().compose(d.clone().multiplyScalar(R + .48).add(o), q, V(1, 1, 1))); }); }
    for (i = 0; i < 70; i++) { d = spot(i, 70); if (Math.abs(d.z) < .05) continue; D[d.z > 0 ? 0 : 1].push(new T.Matrix4().compose(d.multiplyScalar(R + .01), q.identity(), V(1, 1, 1))); }
    [half, back].forEach(function (h, s) { var S = h === half ? 1 : 0; many(h, stem, red, A[S]); many(h, cap, red, C[S]); many(h, bump, org, D[S]); });
    var pts = [], r = dice(77); for (i = 0; i < 90; i++) { var u = i / 90 * PI * 2; pts.push(V(Math.sin(u * 5) * (1 + .25 * Math.sin(u * 13)), Math.cos(u * 7) * 1.15, Math.cos(u * 4) * .85 + .1 * Math.sin(u * 11))); }
    var rna = put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 500, .07, 8, true), mat("#5fae8c")); g.add(back, half); var beads = []; for (i = 0; i < 90; i += 2) beads.push(new T.Matrix4().makeTranslation(pts[i].x, pts[i].y, pts[i].z)); many(g, ball(.13, 12), mat("#7fc7a6"), beads);
    /* half 는 z<0 쪽. 앞(+z)을 바라보도록 모두 뒤집어 앞쪽이 열리게 함 */
    var all = new T.Group(); all.add(back, half); all.rotation.y = PI; g.add(all);
    return { r: 3.3, y: 0, yaw: .35, pitch: .2, spin: .12, open: { yaw: .55, pitch: .2 }, pts: [V(1.3, 1.4, 1.8), V(-1.35, -.55, 1.5), V(0, 0, .8)], need: [2],
      act: function (v) { on = v; }, tick: function (dt) { var o = glide(k, "o", on ? 1 : 0, dt); half.position.z = -o * 2.6; half.position.x = o * 3.2; half.visible = o < .93; } };
  };

  /* 모형 보기 창 만들기. el: 무대가 들어갈 곳, n: 사건 번호. 돌려주는 값으로 단추를 연결 */
  S.model = function (el, n, o) {
    o = o || {};
    var st = S.stage(el, { shadow: true, fov: 30, touch: "pan-y", fixed: o.fixed, label: window.MODELS[n].name + " 입체 모형" }), g = new T.Group(), m = B[n](g), sc = st.scene, R = m.r;
    sc.add(g);
    sc.add(new T.HemisphereLight("#f4f8f7", m.dark ? "#23303a" : "#6e6a58", n === 42 ? .5 : 1.5));
    var sun = new T.DirectionalLight("#fff2dc", n === 42 ? 0 : 2.7), sb = sun.shadow; sun.position.set(R * 1.4, R * 2.1, R * 1.5); sun.target.position.set(0, m.y, 0); sun.castShadow = n !== 42;
    sb.mapSize.set(2048, 2048); sb.camera.left = sb.camera.bottom = -R * 1.5; sb.camera.right = sb.camera.top = R * 1.5; sb.camera.near = R * .1; sb.camera.far = R * 7; sb.bias = -.0006; sb.normalBias = R * .004; sc.add(sun, sun.target);
    st.cam.near = R * .05; st.cam.far = R * 40;
    st.target.set(0, m.y, 0); st.yaw = m.yaw; st.pitch = m.pitch; st.pmin = n === 87 || n === 99 || n === 42 ? -1.3 : .03; st.pmax = 1.4; if (m.spin && !still) st.spin = m.spin;
    var base = 0;
    st.fit = function (W, H) { var b = R / Math.sin(15 * PI / 180) * .98 / Math.min(1, W / H * 1.05), f = base ? st.dist / base : 1; base = b; st.dist = b * f; st.min = b * .3; st.max = b * 1.6; };
    st.fit.apply(null, st.size());
    st.tick = function (dt, t) { if (m.tick) m.tick(dt, t); };
    var v = new T.Vector3(), w = new T.Vector3();
    function place(i, out) { var p = m.pts[i]; if (typeof p === "function") return p(out); if (p.isObject3D) return p.getWorldPosition(out); return out.copy(p); }
    st.count = m.pts.length;
    st.pointXY = function (i) { return st.project(place(i, v)); };
    st.lookAt = function (i) {
      place(i, w); w.y -= m.y; var a = Math.hypot(w.x, w.z) < R * .12 ? st.yaw : Math.atan2(w.x, w.z), e = Math.max(st.pmin + .05, Math.min(.75, Math.max(m.pitch * .8, Math.asin(Math.min(1, Math.max(-1, w.y / (w.length() || 1)))) * .5)));
      st.goal = { yaw: a, pitch: e, dist: base * (m.near || .78) };
    };
    st.need = m.need || []; st.act = m.act; st.home = function () { st.goal = { yaw: m.yaw, pitch: m.pitch, dist: base }; };
    st.open = function (on) { if (on && m.open) { st.spin = 0; st.goal = { yaw: m.open.yaw, pitch: m.open.pitch, dist: base }; } else if (m.spin && !still && !on) st.spin = m.spin; };
    return st;
  };
})();
