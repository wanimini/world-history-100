/* 입체 보기의 바탕: 무대(카메라, 빛, 손으로 돌리기)와 지구본.
   three.js 와 함께 필요할 때만 불러옵니다. */
(function () {
  "use strict";
  var T = window.THREE, S = window.Solid = window.Solid || {};
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* 무대. 화면에 보일 때만 그리고, stop()을 부르면 모두 정리합니다. */
  S.stage = function (el, o) {
    var r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = T.SRGBColorSpace;
    if (o.shadow) r.shadowMap.enabled = true;
    var cv = r.domElement, scene = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 32, 1, 0.1, 500);
    cv.tabIndex = o.fixed ? -1 : 0;
    cv.setAttribute("role", "img"); cv.setAttribute("aria-label", o.label || "입체 그림");
    el.appendChild(cv);
    var st = { el: el, canvas: cv, scene: scene, cam: cam, yaw: 0, pitch: 0.2, dist: 6, min: 2, max: 20, pmin: -1.3, pmax: 1.3, target: new T.Vector3(), spin: 0, goal: null, held: false, tick: null, after: null };
    var alive = true, seen = true, last = 0, W = 0, H = 0;
    function size() {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
      if (st.fit) st.fit(W, H);
    }
    st.size = function () { return [W, H]; };
    var ro = new ResizeObserver(size); ro.observe(el);
    var io = new IntersectionObserver(function (x) { seen = x[x.length - 1].isIntersecting; if (seen) kick(); }); io.observe(el);
    var going = false;
    function kick() { if (!going && alive) { going = true; last = 0; requestAnimationFrame(loop); } }
    function loop(t) {
      if (!alive || !seen) { going = false; return; }
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0; last = t;
      if (st.goal) {
        var k = still ? 1 : 1 - Math.exp(-dt * 4.5), g = st.goal;
        var dy = ((g.yaw - st.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        st.yaw += dy * k; st.pitch += (g.pitch - st.pitch) * k; if (g.dist) st.dist += (g.dist - st.dist) * k;
        if (Math.abs(dy) < 0.002 && Math.abs(g.pitch - st.pitch) < 0.002 && (!g.dist || Math.abs(g.dist - st.dist) < 0.01)) st.goal = null;
      } else if (st.spin && !st.held && !still) st.yaw += st.spin * dt;
      var c = Math.cos(st.pitch);
      cam.position.set(st.target.x + Math.sin(st.yaw) * c * st.dist, st.target.y + Math.sin(st.pitch) * st.dist, st.target.z + Math.cos(st.yaw) * c * st.dist);
      cam.lookAt(st.target); cam.updateMatrixWorld();
      if (st.tick) st.tick(dt, t / 1000);
      if (W && H) r.render(scene, cam);
      if (st.after) st.after();
      requestAnimationFrame(loop);
    }
    st.zoom = function (f) { st.goal = { yaw: st.yaw, pitch: st.pitch, dist: clamp(st.dist * f, st.min, st.max) }; };

    if (!o.fixed) {
      var pts = {}, moved = 0, gap = 0;
      var ids = function () { return Object.keys(pts); };
      var span = function () { var k = ids(); return Math.hypot(pts[k[0]][0] - pts[k[1]][0], pts[k[0]][1] - pts[k[1]][1]); };
      cv.style.touchAction = o.touch || "pan-y";
      cv.addEventListener("pointerdown", function (e) { pts[e.pointerId] = [e.clientX, e.clientY]; moved = 0; st.held = true; st.goal = null; if (ids().length === 2) gap = span(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
      cv.addEventListener("pointermove", function (e) {
        var p = pts[e.pointerId]; if (!p) return;
        var dx = e.clientX - p[0], dy = e.clientY - p[1]; pts[e.pointerId] = [e.clientX, e.clientY];
        if (ids().length === 2) { var s = span(); if (gap) st.dist = clamp(st.dist * gap / s, st.min, st.max); gap = s; moved = 99; return; }
        moved += Math.abs(dx) + Math.abs(dy);
        var q = (o.drag ? o.drag(st) : 1) * 4.2 / Math.max(300, Math.min(W, H));
        st.yaw -= dx * q; st.pitch = clamp(st.pitch + dy * q, st.pmin, st.pmax);
      });
      var up = function (e) { if (!pts[e.pointerId]) return; delete pts[e.pointerId]; if (!ids().length) { st.held = false; if (e.type === "pointerup" && moved < 8 && st.tap) { var b = cv.getBoundingClientRect(); st.tap(e.clientX - b.left, e.clientY - b.top); } } };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("wheel", function (e) { if (!o.wheel && !e.ctrlKey) return; e.preventDefault(); st.goal = null; st.dist = clamp(st.dist * Math.exp(e.deltaY * 0.001), st.min, st.max); }, { passive: false });
      cv.addEventListener("keydown", function (e) {
        var d = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.18], ArrowDown: [0, -0.18] }[e.key];
        if (d) { e.preventDefault(); e.stopPropagation(); st.goal = null; st.yaw += d[0]; st.pitch = clamp(st.pitch + d[1], st.pmin, st.pmax); }
        else if (e.key === "+" || e.key === "=") st.zoom(0.8); else if (e.key === "-") st.zoom(1.25);
      });
    }
    /* 공간의 점을 화면 좌표로 */
    var v = new T.Vector3();
    st.project = function (p) { v.copy(p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };
    st.stop = function () {
      alive = false; ro.disconnect(); io.disconnect();
      scene.traverse(function (m) { if (m.geometry) m.geometry.dispose(); [].concat(m.material || []).forEach(function (a) { if (a.map) a.map.dispose(); a.dispose(); }); });
      r.dispose(); r.forceContextLoss(); cv.remove();
    };
    size(); kick();
    return st;
  };

  /* ---------- 지구본 ---------- */
  var ERA = ["", "#e2a052", "#dc6f86", "#58bda5", "#7ba6ea", "#b3a6d2", "#4fc0e0"];
  S.eraColor = ERA;
  var sheet = null;
  function rings(s) {
    return s.split("|").map(function (r) { var a = r.split(" "), x = +a[0], y = +a[1], o = [x, y]; for (var i = 2; i < a.length; i += 2) { var d = +a[i]; if (d > 1800) d -= 3600; if (d < -1800) d += 3600; x += d; y += +a[i + 1]; o.push(x, y); } return o; });
  }
  function earthSheet() {
    if (sheet) return sheet;
    var W = window.innerWidth < 700 ? 2048 : 4096, H = W / 2, c = document.createElement("canvas"), g, k = W / 3600;
    c.width = W; c.height = H; g = c.getContext("2d");
    g.fillStyle = "#16405a"; g.fillRect(0, 0, W, H);
    var path = function (list, close) { 
      /* 날짜 변경선을 넘는 땅은 양쪽 끝에 한 번씩 더 그림. 남극은 극점까지 채움 */
      g.beginPath();
      list.forEach(function (o) {
        var n = o.length, lo = 1e9, hi = -1e9, i;
        for (i = 0; i < n; i += 2) { lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
        if (close && Math.abs(o[n - 2] - o[0]) > 3000) o = o.concat([o[n - 2], -960, o[0], -960]);
        [-3600, 0, 3600].forEach(function (s) {
          if (hi + s < -1800 || lo + s > 1800) return;
          for (var i = 0; i < o.length; i += 2) g[i ? "lineTo" : "moveTo"]((o[i] + s + 1800) * k, (900 - o[i + 1]) * k);
          if (close) g.closePath();
        });
      });
    };
    g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = W / 2600; g.beginPath();
    for (var i = 0; i <= 24; i++) { g.moveTo(i * W / 24, 0); g.lineTo(i * W / 24, H); } for (i = 1; i < 12; i++) { g.moveTo(0, i * H / 12); g.lineTo(W, i * H / 12); } g.stroke();
    path(rings(window.EARTH.land), true);
    g.strokeStyle = "rgba(120,190,205,.35)"; g.lineWidth = W / 500; g.lineJoin = "round"; g.stroke();
    g.fillStyle = "#d9cfae"; g.fill("evenodd");
    path(rings(window.EARTH.lakes), true); g.fillStyle = "#2a5c78"; g.fill();
    path(rings(window.EARTH.borders)); g.strokeStyle = "rgba(90,70,40,.42)"; g.lineWidth = W / 3000; g.stroke();
    return (sheet = c);
  }
  S.at = function (lon, lat, R) {
    var a = (lon + 180) * Math.PI / 180, b = (90 - lat) * Math.PI / 180;
    return new T.Vector3(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(R || 1);
  };
  /* o: events, places, fixed(첫 화면 장식), pick(list) */
  S.earthSheet = earthSheet;
  S.globe = function (el, o) {
    var st = S.stage(el, { fixed: o.fixed, touch: o.fixed ? "auto" : "none", wheel: true, fov: 30, label: "사건 위치를 표시한 지구본", drag: function (s) { return clamp((s.dist - 1) / 3.2, 0.16, 1); } });
    var sc = st.scene, R = 1;
    var tex = new T.CanvasTexture(earthSheet()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    var ball = new T.Mesh(new T.SphereGeometry(R, 96, 64), new T.MeshStandardMaterial({ map: tex, roughness: 0.85 })); sc.add(ball);
    sc.add(new T.Mesh(new T.SphereGeometry(R * 1.09, 64, 48), new T.ShaderMaterial({
      side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "varying vec3 n;varying vec3 p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=normalize(q.xyz);gl_Position=projectionMatrix*q;}",
      fragmentShader: "varying vec3 n;varying vec3 p;void main(){float f=pow(clamp(dot(n,p),0.,1.),2.4);gl_FragColor=vec4(.45,.78,.86,1.)*f*1.7;}"
    })));
    sc.add(new T.HemisphereLight("#ffffff", "#5b7f8c", 1.9));
    var sun = new T.DirectionalLight("#fff3dc", 2.1); sc.add(sun);
    var stars = [], i; for (i = 0; i < 500; i++) { var a = new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(60); stars.push(a.x, a.y, a.z); }
    var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
    sc.add(new T.Points(sg, new T.PointsMaterial({ color: "#dff1ee", size: 1.6, sizeAttenuation: false, transparent: true, opacity: .55 })));

    /* 사건마다 핀 하나 */
    var pins = {}, stick = new T.CylinderGeometry(.0016, .0016, 1, 5), head = new T.SphereGeometry(1, 14, 10), up = new T.Vector3(0, 1, 0);
    o.events.forEach(function (e) {
      var p = o.places[e.n][0], d = S.at(p[1], p[2]), g = new T.Group(), h = .035;
      var m = new T.MeshStandardMaterial({ color: ERA[e.era], emissive: ERA[e.era], emissiveIntensity: .35, roughness: .5 });
      var a = new T.Mesh(stick, m), b = new T.Mesh(head, m);
      a.scale.y = h; a.position.y = h / 2; b.position.y = h; b.scale.setScalar(.0115);
      g.add(a, b); g.position.copy(d); g.quaternion.setFromUnitVectors(up, d); sc.add(g);
      pins[e.n] = { e: e, g: g, head: b, stick: a, dir: d, on: true };
    });
    var cur = null, arc = null, arcT = 0, extra = new T.Group(); sc.add(extra);
    function look(d, dist) { return { yaw: Math.atan2(d.x, d.z), pitch: clamp(Math.asin(d.y) * .92, -1.2, 1.2), dist: dist }; }
    st.min = 1.6; st.max = 7; st.pitch = .35; st.yaw = look(S.at(75, 25)).yaw;
    var base = 4.6;
    st.fit = function (W, H) { base = 2.3 / Math.tan(15 * Math.PI / 180) / 2 / Math.min(1, W / H * (o.fixed ? 1 : 1.02)); base = Math.max(base, 4.3); if (!cur) st.dist = base; st.max = base * 1.25; };
    st.fit.apply(null, st.size()); st.dist = base;
    if (!o.fixed || !still) st.spin = o.fixed ? .09 : .05;
    st.show = function (n, fly) {
      var from = cur; cur = n && pins[n]; st.spin = cur ? 0 : .05;
      if (arc) { sc.remove(arc); arc.geometry.dispose(); arc = null; }
      extra.children.slice().forEach(function (m) { extra.remove(m); });
      if (!cur) { st.goal = { yaw: st.yaw, pitch: .35, dist: base }; return; }
      var ps = o.places[n], far = 0;
      ps.slice(1).forEach(function (p) {
        var d = S.at(p[1], p[2]), m = new T.Mesh(head, new T.MeshBasicMaterial({ color: "#ffffff" })); m.position.copy(d).multiplyScalar(1.004); m.scale.setScalar(.009); extra.add(m);
        far = Math.max(far, d.angleTo(cur.dir));
      });
      st.goal = look(cur.dir, Math.min(base, clamp(base * .62 + far * 1.6, base * .62, base)));
      if (fly && from && from !== cur && from.dir.angleTo(cur.dir) > .02) {
        var an = from.dir.angleTo(cur.dir), pts = [], q = new T.Vector3(), k;
        var ax = new T.Vector3().crossVectors(from.dir, cur.dir); if (ax.length() < 1e-4) ax.set(0, 1, 0); ax.normalize();
        for (k = 0; k <= 40; k++) { q.copy(from.dir).applyAxisAngle(ax, an * k / 40); pts.push(q.clone().multiplyScalar(1.035 + Math.sin(Math.PI * k / 40) * an * .16)); }
        arc = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, .0035, 6), new T.MeshBasicMaterial({ color: "#ffe9b0" })); arcT = still ? 1 : 0; sc.add(arc);
      }
    };
    st.only = function (era) { for (var n in pins) { pins[n].on = !era || pins[n].e.era === era; pins[n].g.visible = pins[n].on; } };
    var f = new T.Vector3(), toCam = new T.Vector3();
    st.tick = function (dt, t) {
      sun.position.copy(st.cam.position).add(f.set(st.cam.position.z * .5, 1.6, -st.cam.position.x * .5));
      var z = Math.sqrt(st.dist / 4.6);
      for (var n in pins) { var p = pins[n], big = p === cur, h = big ? .1 : .035; p.stick.scale.y += (h * z - p.stick.scale.y) * .15; p.stick.position.y = p.stick.scale.y / 2; p.head.position.y = p.stick.scale.y; p.head.scale.setScalar((big ? .021 + Math.sin(t * 4) * (still ? 0 : .002) : .0115) * z); }
      if (arc) { arcT = Math.min(1, arcT + dt / 1.1); arc.geometry.setDrawRange(0, Math.floor(arcT * 80) * 36); }
    };
    var tip = new T.Vector3();
    st.curXY = function () {
      if (!cur) return null;
      tip.copy(cur.dir).multiplyScalar(1 + cur.stick.scale.y);
      toCam.copy(st.cam.position).normalize();
      return cur.dir.dot(toCam) > .25 ? st.project(tip) : null;
    };
    st.tap = function (x, y) {
      var hit = []; toCam.copy(st.cam.position).normalize();
      for (var n in pins) {
        var p = pins[n]; if (!p.on || p.dir.dot(toCam) < 1 / st.dist) continue;
        var q = st.project(tip.copy(p.dir).multiplyScalar(1 + p.stick.scale.y * .8)), d = Math.hypot(q[0] - x, q[1] - y);
        if (d < 24) hit.push([d, p.e]);
      }
      hit.sort(function (a, b) { return a[0] - b[0]; });
      if (hit.length && o.pick) o.pick(hit.map(function (h) { return h[1]; }).sort(function (a, b) { return a.n - b.n; }), hit[0][1]);
    };
    return st;
  };
})();
