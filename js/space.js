/* 입체 화면 세 가지: 지구본(#globe), 3D 전시관(#hall), 모형(#models)
   무거운 파일은 입체 화면을 열 때만 불러옵니다. */
(function () {
  "use strict";
  var E = window.EVENTS, D = window.DETAILS, ERAS = window.ERAS, M = window.MODELS, U, $ = function (id) { return document.getElementById(id); };
  var FILES = ["js/vendor/three.js", "js/data/earth.js", "js/data/places.js", "js/solid.js", "js/models.js"], ready = null, live = [], token = 0;
  var FAIL = '<p class="sorry">이 기기나 브라우저에서는 입체 화면을 열 수 없습니다. 글과 그림은 그대로 볼 수 있습니다.</p>';

  function load() {
    if (!ready) ready = FILES.reduce(function (p, f) {
      return p.then(function () { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = f; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); });
    }, Promise.resolve());
    ready.catch(function () { ready = null; });
    return ready;
  }
  function stop() { token++; live.forEach(function (f) { try { f(); } catch (e) {} }); live = []; }
  function on(el, ev, f, o) { el.addEventListener(ev, f, o); live.push(function () { el.removeEventListener(ev, f, o); }); }
  /* 준비가 끝났을 때 아직 같은 화면이면 실행 */
  function withSolid(el, f) {
    var t = token;
    return load().then(function () { if (t === token) f(); }).catch(function (e) { if (t === token && el) { el.classList.add("failed"); el.insertAdjacentHTML("beforeend", FAIL); } if (window.console) console.warn(e); });
  }

  /* ---------- 첫 화면 지구본 ---------- */
  function hero() {
    var el = $("hero-globe"), t = token;
    var go = function () {
      if (t !== token) return;
      load().then(function () {
        if (t !== token) return;
        var g = window.Solid.globe(el, { events: E, places: window.PLACES, fixed: true });
        el.classList.add("on"); el.parentNode.classList.add("run");
        live.push(function () { g.stop(); el.classList.remove("on"); el.parentNode.classList.remove("run"); });
      }).catch(function () {});
    };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 400);
  }

  /* ---------- 모형 ---------- */
  function box(n) {
    var m = M[n];
    return '<div class="m3" data-n="' + n + '"><div class="m3-view"><img src="images/solid/' + n + '.webp" alt="' + U.esc(m.name) + ' 모형" width="900" height="600"><div class="m3-dots"></div></div>' +
      '<div class="m3-bar"><span>옆으로 밀면 돌아갑니다</span>' + (m.act ? '<button type="button" class="act" aria-pressed="false">' + U.esc(m.act[0]) + "</button>" : "") +
      '<button type="button" class="z" data-z=".8">크게</button><button type="button" class="z" data-z="1.25">작게</button><button type="button" class="home">처음 자리</button></div>' +
      '<div class="m3-txt"><h3>' + U.esc(m.name) + "</h3><p>" + U.esc(m.intro) + '</p><ol>' + m.points.map(function (p, i) { return '<li><button type="button" data-p="' + i + '" aria-pressed="false"><b>' + U.esc(p[0]) + "</b><span>" + U.esc(p[1]) + "</span></button></li>"; }).join("") +
      '</ol><p class="m3-note">' + U.esc(m.note) + " 직접 만든 모형이며, 이해를 돕기 위해 모양을 단순하게 했습니다.<br>참고한 자료: " + m.src.map(function (s) { return '<a href="' + U.esc(s[1]) + '"' + (/^http/.test(s[1]) ? ' target="_blank" rel="noopener"' : "") + ">" + U.esc(s[0]) + "</a>"; }).join(", ") + "</p></div></div>";
  }
  function start(root) {
    var n = +root.dataset.n, m = M[n], view = root.querySelector(".m3-view"), dots = root.querySelector(".m3-dots"), act = root.querySelector(".act"), st = null, isOn = false, t = token;
    function begin() {
      withSolid(view, function () {
        st = window.Solid.model(view, n); view.classList.add("on"); live.push(function () { st.stop(); });
        dots.innerHTML = m.points.map(function (p, i) { return '<button type="button" data-p="' + i + '" aria-label="' + U.esc(p[0]) + '">' + (i + 1) + "</button>"; }).join("");
        st.after = function () {
          var s = st.size();
          [].forEach.call(dots.children, function (b, i) {
            var p = st.pointXY(i), hide = st.need.indexOf(i) >= 0 && !isOn;
            b.style.transform = "translate(" + Math.round(p[0]) + "px," + Math.round(p[1]) + "px)";
            b.classList.toggle("off", hide || p[0] < 8 || p[1] < 8 || p[0] > s[0] - 8 || p[1] > s[1] - 8);
          });
        };
      });
    }
    var io = new IntersectionObserver(function (x) { if (x[x.length - 1].isIntersecting) { io.disconnect(); if (t === token) begin(); } }, { rootMargin: "300px" });
    io.observe(root); live.push(function () { io.disconnect(); });
    function flip(v) {
      if (!st || !st.act) return;
      if (st.act(v) === "again") { act.textContent = m.act[1]; return; }
      isOn = v; st.open(v); act.textContent = m.act[v ? 1 : 0]; act.setAttribute("aria-pressed", v);
    }
    root.onclick = function (ev) {
      var b = ev.target.closest("button"); if (!b || !st) return;
      if (b === act) return flip(!isOn);
      if (b.dataset.z) return st.zoom(+b.dataset.z);
      if (b.className === "home") { pick(-1); return st.home(); }
      if (b.dataset.p) { var i = +b.dataset.p; pick(i); if (st.need.indexOf(i) >= 0 && !isOn) flip(true); st.spin = 0; st.lookAt(i); if (!b.closest(".m3-dots")) { var r = view.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) view.scrollIntoView({ block: "start", behavior: U.still ? "auto" : "smooth" }); } }
    };
    function pick(i) { [].forEach.call(root.querySelectorAll("[data-p]"), function (b) { var o = +b.dataset.p === i; b.classList.toggle("sel", o); if (b.closest("li")) b.setAttribute("aria-pressed", o); }); }
  }
  function models(n) {
    var ns = Object.keys(M).map(Number); n = M[n] ? n : 43;
    var e = U.byN(n), v = $("view-space");
    v.innerHTML = '<div class="wrap mods" data-era="' + e.era + '"><h1>손으로 돌려 보는 모형</h1><div class="mod-pick" role="group" aria-label="모형 고르기">' + ns.map(function (k) { return '<a href="#models-' + k + '"' + (k === n ? ' aria-current="true"' : "") + '><img src="images/solid/' + k + '.webp" alt="" width="900" height="600"><span>' + U.esc(M[k].name) + "</span></a>"; }).join("") + "</div>" + box(n) +
      '<p class="mod-go"><a class="btn" href="#event-' + n + '">' + n + "번 사건 ‘" + U.esc(e.title) + "’ 읽기</a></p></div>";
    start(v.querySelector(".m3"));
    var c = v.querySelector("[aria-current]"), p = c.parentNode; p.scrollLeft = c.offsetLeft - p.offsetLeft - (p.clientWidth - c.offsetWidth) / 2;
  }

  /* ---------- 지구본 화면 ---------- */
  function globe(n) {
    var v = $("view-space"), era = 0, cur = 0, timer = 0, g = null;
    v.innerHTML = '<div class="gl"><div class="gl-view" id="gl-view"><b class="gl-tag" hidden></b></div><aside class="gl-side"><h1>지구본 시간 여행</h1><div class="chips gl-eras" role="group" aria-label="시대 고르기"><button type="button" data-era="0">전체</button>' +
      ERAS.map(function (r) { return '<button type="button" data-era="' + r.id + '">' + U.esc(r.name) + "</button>"; }).join("") + '</div><div class="gl-card" aria-live="polite"></div><div class="gl-nav"><button type="button" data-go="-1">이전</button><button type="button" class="go" data-play>차례로 여행하기</button><button type="button" data-go="1">다음</button></div></aside></div>';
    var card = v.querySelector(".gl-card"), tag = v.querySelector(".gl-tag"), play = v.querySelector("[data-play]");
    function pool() { return E.filter(function (e) { return !era || e.era === era; }); }
    function halt() { clearInterval(timer); timer = 0; play.textContent = "차례로 여행하기"; }
    live.push(halt);
    function chips() { [].forEach.call(v.querySelectorAll(".gl-eras button"), function (b) { b.setAttribute("aria-pressed", +b.dataset.era === era); }); }
    function intro() { card.removeAttribute("data-era"); card.innerHTML = "<p>핀을 누르면 그곳에서 일어난 사건이 나옵니다. 지구본은 손가락이나 마우스로 돌리고, 두 손가락으로 크게 볼 수 있습니다.</p><p>핀 색은 시대를 나타냅니다. 국경은 오늘날의 것입니다.</p>"; tag.hidden = true; }
    function show(k, near) {
      cur = k; var e = U.byN(k), d = D[k]; card.dataset.era = e.era;
      card.innerHTML = '<a href="#event-' + k + '"><img src="' + U.thumb(d.img.src) + '" alt=""><span><i>' + k + "</i>" + U.esc(e.year) + "<b>" + U.esc(e.title) + "</b></span></a><p>" + U.esc(d.summary) + '</p><p><a href="#event-' + k + '">자세히 읽기</a></p>' +
        (near && near.length > 1 ? '<div class="near"><h2>가까이에서 일어난 사건</h2>' + near.filter(function (x) { return x.n !== k; }).map(function (x) { return '<button type="button" data-n="' + x.n + '">' + x.n + ". " + U.esc(x.title) + "</button>"; }).join("") + "</div>" : "");
      tag.textContent = window.PLACES ? window.PLACES[k][0][0] : "";
      if (g) g.show(k, true);
      history.replaceState(null, "", "#globe-" + k); card.scrollTop = 0;
    }
    function step(d) { var p = pool(), i = p.findIndex(function (e) { return e.n === cur; }); if (i < 0) { i = d > 0 ? 0 : p.length - 1; } else i = (i + d + p.length) % p.length; show(p[i].n); }
    v.querySelector(".gl").onclick = function (ev) {
      var b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.play !== undefined) { if (timer) return halt(); step(1); timer = setInterval(function () { step(1); }, 5200); play.textContent = "여행 멈추기"; return; }
      halt();
      if (b.dataset.go) step(+b.dataset.go);
      else if (b.dataset.n) show(+b.dataset.n);
      else if (b.dataset.era !== undefined) { era = +b.dataset.era; chips(); if (g) g.only(era); if (cur && era && U.byN(cur).era !== era) { cur = 0; intro(); if (g) g.show(0); history.replaceState(null, "", "#globe"); } }
    };
    chips(); if (n && U.byN(n)) show(n); else intro();
    withSolid($("gl-view"), function () {
      g = window.Solid.globe($("gl-view"), { events: E, places: window.PLACES, pick: function (l, near) { halt(); show(near.n, l); } });
      live.push(function () { g.stop(); });
      g.only(era); if (cur) { tag.textContent = window.PLACES[cur][0][0]; g.show(cur); }
      g.after = function () { var p = g.curXY(); tag.hidden = !p; if (p) { var s = g.size(), w = tag.offsetWidth; tag.style.transform = "translate(" + Math.round(Math.max(6, Math.min(s[0] - w - 6, p[0] - w / 2))) + "px," + Math.round(Math.max(6, p[1] - 46)) + "px)"; } };
    });
  }

  /* ---------- 3D 전시관 (CSS 3D, 화면을 밀면 걸어감) ---------- */
  var HALL = E.slice().sort(function (a, b) { return a.era - b.era || a.n - b.n; }), hallAt = 0, WALL = ["", "#8a5420", "#7b2d3c", "#1d5c50", "#28497d", "#4c4659", "#0b6480"];
  function hall(n) {
    var v = $("view-space"), i0 = HALL.findIndex(function (e) { return e.n === n; }); if (i0 < 0) i0 = hallAt;
    v.innerHTML = '<div class="hall"><div class="hall-stage"><div class="hall-cam"></div><div class="hall-cam art"></div><div class="chips hall-eras" role="group" aria-label="시대 전시실로 이동">' + ERAS.map(function (r) { return '<button type="button" data-era="' + r.id + '">' + U.esc(r.name) + "</button>"; }).join("") +
      '</div><div class="hall-hud"><button type="button" data-go="-1" aria-label="이전 그림"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><a class="hall-cur" aria-live="polite"></a><button type="button" data-go="1" aria-label="다음 그림"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div><p class="hall-tip">' + (matchMedia("(pointer:coarse)").matches ? "위로 밀면 앞으로 걸어갑니다" : "마우스 휠이나 화살표 키로 걸어갑니다") + "</p></div></div>";
    var root = v.firstChild, stage = root.firstChild, cam = stage.firstChild, art = cam.nextSibling, hud = stage.querySelector(".hall-cur"), tip = stage.querySelector(".hall-tip"), N = HALL.length, STEP = 340, L, HW, HH, PW, DIST, PER, ANG, TURN, nodes = {}, shown = -1, x = i0, busy = false, top0;
    function dims() {
      var w = stage.clientWidth, h = stage.clientHeight, tall = w < h;
      PER = tall ? w * 1.5 : Math.min(w * .75, h * 1.25);
      HW = tall ? w * .66 : Math.min(w * .42, h * .8); HH = tall ? Math.min(h * .82, w * 1.75) : h * .92;
      PW = tall ? w * .84 : Math.min(HW * .98, h * .6); L = PW * 1.02; DIST = PER * (tall ? .02 : .1); ANG = tall ? 32 : 42; TURN = tall ? 7 : 11;
      root.style.height = (N - 1) * STEP + h + "px"; stage.style.perspective = PER + "px";
      stage.style.setProperty("--pw", PW + "px");
      Object.keys(nodes).forEach(drop); top0 = root.getBoundingClientRect().top + scrollY - 60;
    }
    function drop(k) { nodes[k]._art.remove(); nodes[k].remove(); delete nodes[k]; }
    function face(cls, w, h, tr, inner) { return '<div class="' + cls + '" style="width:' + w + "px;height:" + h + "px;margin:" + -h / 2 + "px 0 0 " + -w / 2 + "px;transform:" + tr + '">' + (inner || "") + "</div>"; }
    function bay(i) {
      var b = document.createElement("div"), e = HALL[i], c = e ? e.era : i < 0 ? 1 : 6, s = i % 2 ? 1 : -1, first = e && (!i || HALL[i - 1].era !== c), r = ERAS[c - 1];
      b.className = "bay"; b.style.transform = "translateZ(" + -i * L + "px)"; b.style.setProperty("--w", WALL[c]);
      var W2 = HW * 2, seam = 0;
      b.innerHTML = face("fl", W2, L + seam, "translateY(" + HH / 2 + "px) rotateX(90deg)") + face("ce", W2, L + seam, "translateY(" + -HH / 2 + "px) rotateX(-90deg)", "<i></i>") +
        face("wa", L + seam, HH, "translateX(" + -HW + "px) rotateY(-90deg)") + face("wa", L + seam, HH, "translateX(" + HW + "px) rotateY(-90deg)") + (i === N ? face("wa end", W2, HH, "translateZ(" + L * .3 + "px)", "") : "");
      var c2 = b.cloneNode(false); b._art = c2;
      c2.innerHTML = (first ? face("gate", W2, HH * .2, "translate3d(0," + -HH * .4 + "px," + L * .5 + "px)", "<b>" + U.esc(r.name) + "</b><span>" + U.esc(r.span) + "</span>") : "") +
        (e ? '<a class="pic" tabindex="-1" href="#event-' + e.n + '" style="transform:translate3d(' + s * (HW - PW * (ANG < 40 ? .47 : .44)) + "px," + -HH * .045 + "px,0) rotateY(" + -s * ANG + 'deg)"><img src="' + U.thumb(D[e.n].img.src) + '" alt="' + U.esc(e.title) + '" draggable="false"><span><i>' + e.n + "</i>" + U.esc(e.year) + "<b>" + U.esc(e.title) + "</b></span></a>" : "") +
        (i === N ? face("end", W2, HH, "translateZ(" + L * .3 + "px)", '<a href="#review">관람 끝! 복습하러 가기</a>') : "");
      b._pic = c2.querySelector(".pic"); cam.appendChild(b); art.appendChild(c2); nodes[i] = b; return b;
    }
    function draw() {
      var a = Math.floor(x) - 1, z = Math.min(N, a + 9), i;
      Object.keys(nodes).forEach(function (k) { if (+k < a || +k > z) drop(k); });
      for (i = a; i <= z; i++) { var b = nodes[i] || bay(i), f = Math.max(0, Math.min(.9, (i - x - .6) / 7.5)); f = Math.round(f * 25) / 25; if (b._f !== f) { b._f = f; [b, b._art].forEach(function (q) { q.style.setProperty("--f", f * 100 + "%"); q.style.setProperty("--b", 1 - f * .92); }); } if (b._pic) { var o = Math.max(0, Math.min(1, (i - x + .95) / .6)); b._pic.style.opacity = o; b._pic.style.visibility = o < .03 ? "hidden" : ""; } }
      /* 지금 보는 그림 쪽으로 고개를 조금 돌림 */
      var k = Math.round(x), near = 1 - Math.min(1, Math.abs(x - k) * 2), turn = U.still ? 0 : (k % 2 ? 1 : -1) * TURN * near * near * (3 - 2 * near), side = turn / TURN * HW * .14;
      if (k >= N) turn = side = 0;
      cam.style.transform = art.style.transform = "translateZ(" + PER + "px) rotateY(" + turn + "deg) translate3d(" + -side + "px,0," + (x * L - PER - DIST) + "px)";
      if (k !== shown && HALL[k]) {
        shown = k; hallAt = k; var e = HALL[k]; hud.href = "#event-" + e.n; hud.dataset.era = e.era;
        hud.innerHTML = "<i>" + e.n + "</i><span>" + U.esc(e.year) + "<b>" + U.esc(e.title) + "</b></span><em>자세히 읽기</em>";
        var box = stage.querySelector(".hall-eras"); [].forEach.call(box.children, function (b) { var o = +b.dataset.era === e.era; if (o && b.getAttribute("aria-pressed") !== "true") box.scrollLeft = b.offsetLeft - 20; b.setAttribute("aria-pressed", o); });
      }
    }
    function read() { x = Math.max(0, Math.min(N - 1, (scrollY - top0) / STEP)); if (x > i0 + .6 || x < i0 - .6) tip.classList.add("gone"); if (!busy) { busy = true; requestAnimationFrame(function () { busy = false; if (root.isConnected) draw(); }); } }
    function go(k, soft) { k = Math.max(0, Math.min(N - 1, k)); window.scrollTo({ top: top0 + k * STEP, behavior: soft && !U.still ? "smooth" : "instant" }); }
    root.onclick = function (ev) { var b = ev.target.closest("button"); if (!b) { if (ev.target.closest("a")) history.replaceState(null, "", "#hall-" + HALL[shown].n); return; } if (b.dataset.go) go(Math.round(x) + +b.dataset.go, true); else go(HALL.findIndex(function (e) { return e.era === +b.dataset.era; })); };
    var wide = 0;
    on(window, "scroll", read, { passive: true });
    on(window, "resize", function () { if (stage.clientWidth === wide && Math.abs(stage.clientHeight - stage._h) < 90) return; wide = stage.clientWidth; stage._h = stage.clientHeight; var k = x; dims(); go(k); draw(); });
    on(document, "keydown", function (ev) { var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (!d || ev.target.closest("input,select")) return; ev.preventDefault(); go(Math.round(x) + d, true); });
    wide = stage.clientWidth; stage._h = stage.clientHeight; dims(); go(i0); x = i0; draw();
  }

  window.SPACE = {
    init: function (u) { U = u; }, stop: stop, hero: hero, box: box, start: start,
    open: function (k, n) { ({ globe: globe, hall: hall, models: models })[k](n); }
  };
})();
