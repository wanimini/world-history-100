(function () {
  "use strict";
  var E = window.EVENTS, D = window.DETAILS, ERAS = window.ERAS;
  var $ = function (id) { return document.getElementById(id); };
  
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function thumb(src) { return /\.svg$/.test(src) ? src : src.replace("images/", "images/thumbs/"); }
  function pct(v) { return v + "%"; }
  function whereMap(d) {
    var w = d.where, main = /images\/maps\//.test(d.img.src);
    return '<section class="where"><h2>어디에서 일어났을까</h2><p>' + esc(w.text) + "</p>" +
      '<figure><div class="world"><img src="images/world.svg" alt="세계 지도에서 본 위치: ' + esc(w.pins.map(function (p) { return p[0]; }).join(", ")) + '" width="1200" height="560">' +
      (w.box ? '<i class="box" style="left:' + pct(w.box[0]) + ";top:" + pct(w.box[1]) + ";width:" + pct(w.box[2]) + ";height:" + pct(w.box[3]) + '"></i>' : "") +
      w.pins.map(function (p) { return '<b class="pin' + (p[3] ? " l" : "") + '" aria-hidden="true" style="left:' + pct(p[1]) + ";top:" + pct(p[2]) + '"><span>' + esc(p[0]) + "</span></b>"; }).join("") + "</div>" +
      "<figcaption>세계 지도에서 본 위치" + (w.box && d.map ? "입니다. 네모 안을 아래에서 크게 보여 줍니다." : main ? "입니다. 자세한 지도는 맨 위에 있습니다." : "입니다.") + "</figcaption></figure>" +
      (d.map ? '<figure><button type="button" class="zoom" aria-label="지도 크게 보기"><img loading="lazy" src="' + d.map.src + '" alt="' + esc(d.map.caption) + '" width="1200" height="800"></button><figcaption>' + esc(d.map.caption) + ". 누르면 크게 볼 수 있습니다.<small>직접 만든 지도입니다. 해안선과 국경, 나라 이름은 오늘날의 것입니다." + (d.map.arrow ? " 화살표는 방향만 간단히 나타냅니다." : "") + " 자료: Natural Earth</small></figcaption></figure>" : "") + "</section>";
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".zoom"), box = $("bigmap");
    if (b) {
      box.querySelector("div").innerHTML = '<img src="' + b.querySelector("img").getAttribute("src") + '" alt="' + esc(b.querySelector("img").alt) + '">';
      box.showModal();
      var s = box.querySelector("div"); s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2;
    } else if (ev.target === box || (ev.target.closest && ev.target.closest("#bigmap button"))) box.close();
  });
  /* 세계 지도 이름표: 지도 밖으로 나가거나 서로 겹치지 않는 자리를 고름 */
  function placeLabels() {
    var w = document.querySelector(".world"); if (!w) return;
    var W = w.clientWidth, H = w.clientHeight, pins = [].slice.call(w.querySelectorAll(".pin")), used;
    used = pins.map(function (p) { var x = p.offsetLeft + 7, y = p.offsetTop + 7; return [x - 7, y - 7, x + 7, y + 7]; });
    pins.forEach(function (p) {
      var s = p.firstChild, x = p.offsetLeft + 7, y = p.offsetTop + 7, sw = s.offsetWidth, sh = s.offsetHeight, best = null;
      var R = [12, -sh / 2], L = [-12 - sw, -sh / 2], tries = p.classList.contains("l") ? [L, R] : [R, L];
      [12, 30, 52].forEach(function (g) {
        [-sw / 2, 4 - sw, -4].forEach(function (dx) { tries.push([dx, -g - sh], [dx, g]); });
        tries.push([Math.max(4 - x, Math.min(W - 4 - sw - x, -sw / 2)), -g - sh], [Math.max(4 - x, Math.min(W - 4 - sw - x, -sw / 2)), g]);
      });
      tries.some(function (t) {
        var q = [x + t[0], y + t[1], x + t[0] + sw, y + t[1] + sh];
        var ok = q[0] >= 2 && q[1] >= 2 && q[2] <= W - 2 && q[3] <= H - 2 && !used.some(function (u) { return q[0] < u[2] + 2 && u[0] < q[2] + 2 && q[1] < u[3] + 2 && u[1] < q[3] + 2; });
        if (ok) { best = t; used.push(q); } return ok;
      });
      best = best || tries[0];
      s.style.left = best[0] + 5 + "px"; s.style.top = best[1] + 5 + "px";
    });
  }
  window.addEventListener("resize", placeLabels);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeLabels);
  function no(e) { return '<span class="no">' + e.n + "</span>"; }
  function byN(n) { return E.find(function (e) { return e.n === n; }); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* 읽은 사건 기록 (이 브라우저에만 저장) */
  var done = {};
  try { done = JSON.parse(localStorage.getItem("wh-done")) || {}; } catch (e) {}
  function saveDone() { try { localStorage.setItem("wh-done", JSON.stringify(done)); } catch (e) {} }
  function showProgress() {
    var c = E.filter(function (e) { return done[e.n]; }).length;
    $("progress").textContent = c ? "지금까지 " + E.length + "개 가운데 " + c + "개를 읽었습니다." : "";
  }

  /* 밝은 화면 / 어두운 화면 */
  function theme() { return document.documentElement.getAttribute("data-theme"); }
  function themeLabel() { $("theme").textContent = theme() === "dark" ? "밝게" : "어둡게"; }
  $("theme").onclick = function () {
    var t = theme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("wh-theme", t); } catch (e) {}
    themeLabel();
  };
  themeLabel();

  /* 연표 */
  var rooms = $("rooms");
  rooms.innerHTML = ERAS.map(function (r) {
    return '<section class="room" data-era="' + r.id + '"><div class="room-h"><h3>' + esc(r.name) + "</h3><span>" + esc(r.span) + "</span></div><ol>" +
      E.filter(function (e) { return e.era === r.id; }).map(function (e) {
        return '<li><a href="#event-' + e.n + '"><img loading="lazy" decoding="async" src="' + thumb(D[e.n].img.src) + '" alt=""><span class="lab">' + no(e) + '<span class="yr">' + esc(e.year) + "</span><b>" + esc(e.title) + "</b></span></a></li>";
      }).join("") + "</ol></section>";
  }).join("");
  $("tl-eras").innerHTML = ERAS.map(function (r) {
    return '<button type="button" data-era="' + r.id + '" aria-pressed="' + (r.id === 1) + '">' + esc(r.name) + "</button>";
  }).join("");
  function slide(x) { rooms.scrollTo({ left: x, behavior: still ? "auto" : "smooth" }); }
  $("tl-eras").onclick = function (ev) {
    var b = ev.target.closest("button");
    if (b) slide(rooms.children[b.dataset.era - 1].offsetLeft - rooms.offsetLeft);
  };
  $("tl-prev").onclick = function () { slide(rooms.scrollLeft - rooms.clientWidth * 0.8); };
  $("tl-next").onclick = function () { slide(rooms.scrollLeft + rooms.clientWidth * 0.8); };
  var tick = false;
  rooms.addEventListener("scroll", function () {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () {
      tick = false;
      var x = rooms.scrollLeft + rooms.clientWidth * 0.35, cur = 1;
      if (rooms.scrollLeft + rooms.clientWidth >= rooms.scrollWidth - 2) cur = 6;
      else [].forEach.call(rooms.children, function (r, i) { if (r.offsetLeft - rooms.offsetLeft <= x) cur = i + 1; });
      [].forEach.call($("tl-eras").children, function (b) {
        var on = +b.dataset.era === cur;
        if (on && b.getAttribute("aria-pressed") !== "true") {
          var p = $("tl-eras");
          p.scrollLeft = b.offsetLeft - p.offsetLeft - 20;
        }
        b.setAttribute("aria-pressed", on);
      });
    });
  }, { passive: true });

  /* 검색과 필터 */
  ERAS.forEach(function (r) { $("f-era").add(new Option(r.name, r.id)); });
  window.REGIONS.forEach(function (r) { $("f-reg").add(new Option(r, r)); });
  var hay = {};
  E.forEach(function (e) {
    var d = D[e.n], join = function (x) { return x.join(" "); };
    hay[e.n] = [e.title, e.year, e.regions.join(" "), ERAS[e.era - 1].name, d.summary].concat(d.background, d.cause, d.course.map(join), d.result, d.today, d.korea, d.world || "", d.views.map(join), d.words.map(join)).join(" ").toLowerCase().replace(/\s+/g, "");
  });
  function filter() {
    var words = $("q").value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    var era = $("f-era").value, reg = $("f-reg").value, kr = $("f-kr").checked, todo = $("f-todo").checked;
    var hit = E.filter(function (e) {
      return (!era || e.era === +era) && (!reg || e.regions.indexOf(reg) >= 0) && (!kr || e.kr) && (!todo || !done[e.n]) &&
        words.every(function (w) { return hay[e.n].indexOf(w) >= 0; });
    });
    $("count").textContent = hit.length === E.length ? "사건 100개, 일어난 순서" : "찾은 사건 " + hit.length + "개";
    $("cards").innerHTML = hit.map(function (e) {
      var d = D[e.n];
      return '<a class="card" data-era="' + e.era + '" href="#event-' + e.n + '"><img loading="lazy" decoding="async" src="' + thumb(d.img.src) + '" alt="">' +
        '<div class="meta">' + no(e) + "<span>" + esc(e.year) + "</span><span>" + (done[e.n] ? "읽음" : esc(e.regions.join(", "))) + "</span></div>" +
        '<div class="in"><h3>' + esc(e.title) + "</h3><p>" + esc(d.summary) + "</p>" + (window.MODELS[e.n] ? "<small>돌려 보는 입체 모형이 있습니다</small>" : "") + "</div></a>";
    }).join("") || '<div class="empty"><p>조건에 맞는 사건이 없습니다. 검색어를 줄이거나 필터를 풀어 보세요.</p><p><button type="button" class="go" id="reset" style="margin-top:16px">조건 모두 지우기</button></p></div>';
  }
  $("filters").addEventListener("input", filter);
  $("filters").addEventListener("submit", function (ev) { ev.preventDefault(); });
  $("cards").addEventListener("click", function (ev) { if (ev.target.id === "reset") { $("filters").reset(); filter(); $("q").focus(); } });

  /* 상세 보기 */
  function marker(words) {
    // 어려운 낱말이 처음 나오는 곳에만 풀이 단추를 답니다.
    var left = [];
    words.forEach(function (w, i) {
      (w[2] ? [w[2]] : w[0].split("·")).forEach(function (t) { left.push([esc(t), i, w[0]]); });
    });
    left.sort(function (a, b) { return b[0].length - a[0].length; });
    return function (s) {
      var spots = [];
      s = esc(s);
      left = left.filter(function (t) {
        var p = s.indexOf(t[0]);
        if (p < 0 || spots.some(function (q) { return p < q[1] && p + t[0].length > q[0]; })) return true;
        spots.push([p, p + t[0].length, t[1]]);
        return false;
      });
      spots.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) {
        s = s.slice(0, q[0]) + '<button type="button" class="term" data-w="' + q[2] + '">' + s.slice(q[0], q[1]) + "</button>" + s.slice(q[1]);
      });
      return s;
    };
  }
  function openEvent(e) {
    var d = D[e.n], era = ERAS[e.era - 1], m = marker(d.words), i = E.indexOf(e), prev = E[i - 1], next = E[i + 1], g = d.img;
    var list = function (a, tag) { return "<" + tag + ">" + a.map(function (x) { return "<li>" + m(x) + "</li>"; }).join("") + "</" + tag + ">"; };
    var v = $("view-event");
    v.dataset.era = e.era;
    v.innerHTML =
      '<header class="ev-top"><div class="wrap"><a class="back" href="#events">사건 목록으로</a><div>' +
      "<p class='ev-no'>" + e.n + "<small>번째 사건</small></p><h1>" + esc(e.title) + '</h1><p class="sum">' + esc(d.summary) + "</p>" +
      '<dl class="facts"><div><dt>연도</dt><dd>' + esc(e.year) + "</dd></div><div><dt>지역</dt><dd>" + esc(e.regions.join(", ")) + "</dd></div><div><dt>시대</dt><dd>" + esc(era.name) + "</dd></div></dl></div>" +
      '<figure><img src="' + g.src + '" alt="' + esc(g.alt) + '"><figcaption>' + esc(g.caption) + "<small>" +
      "만든 이: " + esc(g.author) + (g.source ? "<br>출처: " + (g.url ? '<a href="' + esc(g.url) + '" target="_blank" rel="noopener">' + esc(g.source) + "</a>" : esc(g.source)) : "") +
      "<br>라이선스: " + (g.licenseUrl ? '<a href="' + esc(g.licenseUrl) + '" target="_blank" rel="noopener">' + esc(g.license) + "</a>" : esc(g.license)) + (g.edit ? " (" + esc(g.edit) + ")" : "") +
      "</small></figcaption></figure></div></header>" +
      '<div class="wrap ev-body"><div class="ev-main">' +
      whereMap(d) + '<p class="to3d"><a href="#globe-' + e.n + '">지구본에서 보기</a><a href="#hall-' + e.n + '">3D 전시관에서 보기</a></p>' +
      (window.MODELS[e.n] ? '<section class="solidbox"><h2>입체로 살펴보기</h2>' + window.SPACE.box(e.n) + "</section>" : "") +
      "<section><h2>사건이 일어나기 전</h2>" + d.background.map(function (x) { return "<p>" + m(x) + "</p>"; }).join("") + "</section>" +
      "<section><h2>왜 일어났을까</h2>" + list(d.cause, "ul") + "</section>" +
      "<section><h2>어떻게 펼쳐졌을까</h2>" + '<ol class="steps">' + d.course.map(function (x) { return "<li><h3>" + esc(x[0]) + "</h3><p>" + m(x[1]) + "</p></li>"; }).join("") + "</ol></section>" +
      "<section><h2>무엇이 달라졌을까</h2>" + list(d.result, "ul") + "</section>" +
      "<section><h2>오늘날의 영향</h2><p>" + m(d.today) + "</p></section>" +
      '<section class="same"><h2>같은 시기 한국</h2><p>' + m(d.korea) + "</p>" + (d.world ? "<h2>같은 시기 세계</h2><p>" + m(d.world) + "</p>" : "") + "</section>" +
      (d.views ? '<section class="views"><h2>여러 관점으로 보기</h2>' + d.views.map(function (x) { return "<h3>" + esc(x[0]) + "</h3><p>" + m(x[1]) + "</p>"; }).join("") + "</section>" : "") +
      "<section><h2>스스로 확인하기</h2>" + d.quiz.map(function (x) { return '<details class="qa"><summary>' + esc(x[0]) + "</summary><p>" + esc(x[1]) + "</p></details>"; }).join("") + "</section>" +
      '</div><aside class="ev-side"><section><h2>어려운 단어</h2><dl>' + d.words.map(function (w) { return "<dt>" + esc(w[0]) + "</dt><dd>" + esc(w[1]) + "</dd>"; }).join("") + "</dl></section>" +
      '<section><h2>출처</h2><ul class="src">' + d.sources.map(function (s) {
        return '<li><a href="' + esc(s[2]) + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a><span>" + esc(s[1]) + "</span><span>" + (s[3] ? "원문을 열어 연도와 숫자를 대조" : "검색 요약으로만 확인") + "</span></li>";
      }).join("") + "</ul>" + (d.unsure ? '<details class="unsure"><summary>출처에서 확인하지 못한 내용 ' + d.unsure.length + "개</summary><p>위 출처에서 연도나 숫자를 직접 찾지 못한 문장입니다. 과제에 쓸 때는 다른 자료로 한 번 더 확인하세요.</p><ul>" + d.unsure.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details>" : "") + "</section></aside></div>" +
      '<div class="wrap ev-end"><button type="button" class="go" id="mark" aria-pressed="false"></button><nav aria-label="다른 사건">' +
      (prev ? '<a href="#event-' + prev.n + '">이전: ' + prev.n + ". " + esc(prev.title) + "</a>" : "") + (next ? '<a href="#event-' + next.n + '">다음: ' + next.n + ". " + esc(next.title) + "</a>" : '<a href="#review">복습하러 가기</a>') + "</nav></div>";
    if (window.MODELS[e.n]) window.SPACE.start(v.querySelector(".m3"));
    function label() { $("mark").textContent = done[e.n] ? "읽음 표시 지우기" : "다 읽었어요"; $("mark").className = done[e.n] ? "go alt" : "go"; $("mark").setAttribute("aria-pressed", !!done[e.n]); }
    label();
    $("mark").onclick = function () {
      if (done[e.n]) delete done[e.n]; else done[e.n] = 1;
      saveDone(); label(); showProgress(); filter();
    };
  }

  /* 낱말 풀이 창 */
  var pop = $("pop"), popFrom = null;
  function closePop(back) { if (pop.hidden) return; pop.hidden = true; if (back && popFrom) popFrom.focus(); popFrom = null; }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest(".term");
    if (!b) { if (!ev.target.closest("#pop")) closePop(); return; }
    if (popFrom === b) return closePop();
    var w = D[+location.hash.slice(7)].words[b.dataset.w], r = b.getBoundingClientRect();
    pop.innerHTML = "<b>" + esc(w[0]) + "</b>" + esc(w[1]);
    pop.hidden = false; popFrom = b;
    pop.style.left = Math.max(16, Math.min(r.left, document.documentElement.clientWidth - pop.offsetWidth - 16)) + scrollX + "px";
    pop.style.top = (r.bottom + 10 + pop.offsetHeight > innerHeight ? r.top - pop.offsetHeight - 10 : r.bottom + 10) + scrollY + "px";
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closePop(true); });

  /* 화면 전환 */
  var homeY = 0, onHome = true;
  function jump(y) { window.scrollTo({ top: y, behavior: "instant" }); }
  function route(first) {
    var h = location.hash, k = /^#event-(\d+)$/.exec(h), e = k && byN(+k[1]), sp = /^#(globe|hall|models)(?:-(\d+))?$/.exec(h);
    closePop(); window.SPACE.stop();
    $("view-space").hidden = !sp; document.body.classList.toggle("in-space", !!sp && sp[1] !== "models");
    if (sp) {
      $("view-home").hidden = $("view-event").hidden = true; onHome = false;
      document.title = { globe: "지구본", hall: "3D 전시관", models: "입체 모형" }[sp[1]] + " | 세계사 100대 사건";
      if (sp[1] !== "hall") jump(0);
      window.SPACE.open(sp[1], sp[2] ? +sp[2] : 0);
      if (first !== true) $("main").focus({ preventScroll: true });
      return;
    }
    if (e) {
      openEvent(e);
      $("view-home").hidden = true; $("view-event").hidden = false; onHome = false; setTimeout(placeLabels, 0); placeLabels();
      document.title = e.title + " | 세계사 100대 사건";
      jump(0);
      if (first !== true) $("main").focus({ preventScroll: true });
      return;
    }
    var was = onHome;
    $("view-home").hidden = false; $("view-event").hidden = true; onHome = true; window.SPACE.hero();
    document.title = "세계사 100대 사건";
    if (!was) {
      var s = h.length > 1 && $(h.slice(1));
      if (h === "#events" && homeY) jump(homeY); else if (s) s.scrollIntoView({ behavior: "instant" }); else jump(homeY);
    }
  }
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest('a[href^="#event-"],a[href^="#globe"],a[href^="#hall"],a[href^="#models"]');
    if (a && onHome) homeY = scrollY;
  }, true);
  window.addEventListener("hashchange", route);

  /* 복습 */
  var desk = $("desk"), mode = "quiz", score = { ok: 0, all: 0 }, lastQ = "", lastW = -1;
  function readLink(e) { return '<a href="#event-' + e.n + '">' + esc(e.title) + " 읽어 보기</a>"; }

  function quiz(focus) {
    var pool = E, a, byYear, key;
    do { a = pool[Math.floor(Math.random() * pool.length)]; byYear = Math.random() < 0.5; key = a.n + "" + byYear; } while (key === lastQ && pool.length > 1);
    lastQ = key;
    var opts = shuffle([a].concat(shuffle(pool.filter(function (e) { return e !== a && e.year !== a.year && Math.abs(e.n - a.n) < 26; })).slice(0, 3)));
    desk.innerHTML = '<p class="q-meta">' + (score.all ? score.all + "문제 가운데 " + score.ok + "문제 맞힘" : "알맞은 답을 골라 보세요") + "</p><h3 tabindex='-1'>" +
      (byYear ? "‘" + esc(a.title) + "’, 언제 일어난 일일까요?" : esc(D[a.n].summary) + " 어떤 사건일까요?") + '</h3><div class="opts">' +
      opts.map(function (o) { return '<button type="button" data-n="' + o.n + '">' + esc(byYear ? o.year : o.title) + "</button>"; }).join("") + '</div><div class="after" aria-live="polite"></div>';
    if (focus) desk.querySelector("h3").focus({ preventScroll: true });
    desk.querySelector(".opts").onclick = function (ev) {
      var b = ev.target.closest("button");
      if (!b || b.disabled) return;
      var ok = +b.dataset.n === a.n;
      score.all++; if (ok) score.ok++;
      [].forEach.call(this.children, function (c) {
        c.disabled = true;
        if (+c.dataset.n === a.n) { c.className = "ok"; c.innerHTML += "<small>정답</small>"; }
        else if (c === b) { c.className = "no"; c.innerHTML += "<small>내 답</small>"; }
      });
      desk.querySelector(".after").innerHTML = "<p>" + (ok ? "맞았습니다. " : "아쉬워요. 정답은 ‘" + esc(byYear ? a.year : a.title) + "’입니다. ") + readLink(a) + '</p><button type="button" class="go">다음 문제</button>';
      var g = desk.querySelector(".go"); g.onclick = function () { quiz(true); }; g.focus({ preventScroll: true });
    };
  }

  function order(focus) {
    var set = [], right, at = 0, miss = 0;
    shuffle(E).forEach(function (e) { if (set.length < 4 && set.every(function (x) { return Math.abs(x.start - e.start) >= 2; })) set.push(e); });
    right = set.slice().sort(function (a, b) { return a.n - b.n; });
    desk.innerHTML = '<p class="q-meta">먼저 일어난 일부터 차례로 누르세요</p><h3 tabindex="-1">네 사건을 시간 순서대로 놓아 보세요</h3><div class="opts">' +
      set.map(function (o) { return '<button type="button" data-n="' + o.n + '">' + esc(o.title) + "</button>"; }).join("") + '</div><div class="after" aria-live="polite"></div>';
    if (focus) desk.querySelector("h3").focus({ preventScroll: true });
    desk.querySelector(".opts").onclick = function (ev) {
      var b = ev.target.closest("button"), out = desk.querySelector(".after");
      if (!b || b.disabled) return;
      if (+b.dataset.n !== right[at].n) {
        miss++; b.className = "no";
        out.innerHTML = "<p>그보다 먼저 일어난 일이 있습니다. 다시 골라 보세요.</p>";
        return;
      }
      [].forEach.call(this.children, function (c) { if (c.className === "no") c.className = ""; });
      b.disabled = true; b.className = "ok"; b.innerHTML += "<small>" + (++at) + "번째, " + esc(byN(+b.dataset.n).year) + "</small>";
      out.innerHTML = "";
      if (at === 4) {
        out.innerHTML = "<p>" + (miss ? "순서를 모두 찾았습니다. 틀린 횟수는 " + miss + "번입니다." : "한 번에 모두 맞혔습니다.") + '</p><button type="button" class="go">다시 하기</button>';
        var g = out.querySelector(".go"); g.onclick = function () { order(true); }; g.focus({ preventScroll: true });
      }
    };
  }

  var deck = [];
  E.forEach(function (e) { D[e.n].words.forEach(function (w) { deck.push([w, e]); }); });
  function words(focus) {
    var i; do { i = Math.floor(Math.random() * deck.length); } while (i === lastW && deck.length > 1);
    lastW = i;
    var w = deck[i][0], e = deck[i][1];
    desk.innerHTML = '<p class="q-meta">뜻을 먼저 떠올린 다음 카드를 눌러 확인하세요. 모두 ' + deck.length + '장입니다.</p><button type="button" class="flash" aria-live="polite"><b>' + esc(w[0]) + '</b><small>눌러서 뜻 보기</small></button><div class="after"><p>' + readLink(e) + '</p><button type="button" class="go">다음 카드</button></div>';
    var f = desk.querySelector(".flash");
    f.onclick = function () { f.innerHTML = "<b>" + esc(w[0]) + "</b><span>" + esc(w[1]) + "</span>"; };
    desk.querySelector(".go").onclick = function () { words(true); };
    if (focus) f.focus({ preventScroll: true });
  }

  function setMode(m) {
    mode = m;
    [].forEach.call($("modes").children, function (b) { b.setAttribute("aria-pressed", b.dataset.mode === m); });
    ({ quiz: quiz, order: order, words: words })[m]();
  }
  $("modes").onclick = function (ev) { var b = ev.target.closest("button"); if (b) setMode(b.dataset.mode); };

  window.SPACE.init({ esc: esc, thumb: thumb, byN: byN, jump: jump, still: still });
  showProgress(); filter(); setMode("quiz"); route(true);
})();
