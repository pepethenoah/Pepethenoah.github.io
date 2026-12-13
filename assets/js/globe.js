/* 메인 인트로
   지구본이 한국에서 시작해 한 바퀴 돌며 핀을 꽂음 → 분홍 대륙의 세계지도로 펼쳐져 그림판을 꽉 채움
   → 지도 위 격자 한가운데가 안쪽으로 파여 상자가 되고 → 상자 바닥(뒷벽)에 표어 판이 끼워짐 */
(function () {
  var stage = document.getElementById('globe');
  if (!stage) return;
  var root = document.documentElement, hero = stage.closest('.hero');
  hero.classList.add('has-band');   // 스크립트가 돌 때만 인사말을 잠시 숨김
  var cv = stage.querySelector('canvas'), ctx = cv.getContext('2d');
  var slot = stage.querySelector('.slot');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D2R = Math.PI / 180;

  var PLACES = [
    { lon: 126.98, lat: 37.57, ko: '서울', en: 'Seoul', zh: '首尔' },
    { lon: 116.40, lat: 39.90, ko: '베이징', en: 'Beijing', zh: '北京', left: true },
    { lon: 114.06, lat: 22.54, ko: '선전', en: 'Shenzhen', zh: '深圳' },
    { lon: -1.26, lat: 51.75, ko: '옥스퍼드', en: 'Oxford', zh: '牛津' }
  ];
  var HOME = PLACES[0].lon;
  var T = { in1: 700, spin0: 500, spin1: 4600, tilt0: 3700, tilt1: 4600,
            open0: 4700, open1: 5700, flat0: 5100, flat1: 6500,
            pin0: 6900, pin1: 7400, bold0: 6800, bold1: 7600, deep0: 7400, deep1: 8600, card: 8300, done: 9500 };

  var dots = window.LAND_DOTS || [];
  var STEP = 20, W, H, R, M, O, Bend, start = null, opened = false, finished = false, popped = [];

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight; R = Math.min(H * .4, W * .3);
    var mw = Math.max(W, H * 2);                                   // 지도가 판을 꽉 채움 (2:1, 넘치는 곳은 잘림)
    M = { w: mw, h: mw / 2, x: (W - mw) / 2, y: (H - mw / 2) / 2 };
    // 상자 입구: 판 가운데, 격자선에 딱 맞춘 사각형
    // 격자 간격: 판 높이의 1/6쯤이 되도록 20°·15°·10° 중에서 고름 (아주 넓은 화면 대비)
    STEP = [20, 15, 10].reduce(function (best, d) { return Math.abs(M.w * d / 360 - H / 6) < Math.abs(M.w * best / 360 - H / 6) ? d : best; }, 20);
    var gx = M.w * STEP / 360, gy = gx, mob = W < 520;
    var x1 = M.x + Math.ceil((W * (mob ? .06 : .17) - M.x) / gx) * gx, x2 = M.x + Math.floor((W * (mob ? .94 : .83) - M.x) / gx) * gx;
    var y1 = M.y + Math.ceil((H * (mob ? .1 : .12) - M.y) / gy) * gy, y2 = M.y + Math.floor((H * (mob ? .9 : .88) - M.y) / gy) * gy;
    while (y2 - y1 < gy * 2.5 && (y1 - gy > 0 || y2 + gy < H)) { if (y1 - gy > 0) y1 -= gy; if (y2 - y1 < gy * 2.5 && y2 + gy < H) y2 += gy; }
    while (x2 - x1 < gx * 3 && (x1 - gx > 0 || x2 + gx < W)) { if (x1 - gx > 0) x1 -= gx; if (x2 + gx < W) x2 += gx; }
    O = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    Bend = inner(1);
    slot.style.left = Bend.x + 'px'; slot.style.top = Bend.y + 'px';
    slot.style.width = Bend.w + 'px'; slot.style.height = Bend.h + 'px';
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function inner(k) { var d = Math.min(O.w, O.h) * .14 * k; return { x: O.x + d, y: O.y + d, w: O.w - 2 * d, h: O.h - 2 * d }; }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function prog(el, a, b) { return reduce ? 1 : ease((el - a) / (b - a)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function rel(lon, lam0) { return ((lon - lam0) % 360 + 540) % 360 - 180; }
  function mixCol(a, b, k) {   // b → a
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    return 'rgb(' + Math.round(mix(B >> 16, A >> 16, k)) + ',' + Math.round(mix(B >> 8 & 255, A >> 8 & 255, k)) + ',' + Math.round(mix(B & 255, A & 255, k)) + ')';
  }

  // lr: 가운데 기준 경도. f: 1 지구본, .5 뒷면까지 펼침. k: 0 지구본 → 1 지도
  function pos(lr, lat, phi0, f, k) {
    var l = lr * f * D2R, p = lat * D2R, p0 = phi0 * D2R;
    var v = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
    var ox = W / 2 + R * Math.cos(p) * Math.sin(l);
    var oy = H / 2 - R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
    var ex = M.x + (lr + 180) / 360 * M.w, ey = M.y + (90 - lat) / 180 * M.h;
    return { x: mix(ox, ex, k), y: mix(oy, ey, k), v: k > .5 ? 1 : v };
  }

  function draw(el, t) {
    var css = getComputedStyle(root);
    var dark = root.getAttribute('data-theme') === 'dark';
    var ink = css.getPropertyValue('--text').trim(), muted = css.getPropertyValue('--muted').trim();
    var accent = css.getPropertyValue('--accent').trim(), lang = root.getAttribute('data-lang') || 'ko';
    var pink = dark ? '#d99aa0' : '#eca3a8';

    var fadeIn = prog(el, 0, T.in1);
    var spin = prog(el, T.spin0, T.spin1);
    var lam0 = HOME - 360 * spin;
    var phi0 = mix(22, 0, prog(el, T.tilt0, T.tilt1));
    var f = mix(1, .5, prog(el, T.open0, T.open1));
    var k = prog(el, T.flat0, T.flat1);
    var pinA = (1 - prog(el, T.pin0, T.pin1)) * fadeIn;
    var bold = prog(el, T.bold0, T.bold1);
    var deep = prog(el, T.deep0, T.deep1);
    var rimA = 1 - prog(el, T.open0, T.open0 + 500);

    ctx.clearRect(0, 0, W, H);

    if (rimA > 0) { ctx.globalAlpha = fadeIn * rimA * .5; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.strokeStyle = muted; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; }

    // 땅 (점): 펼쳐지며 파스텔 분홍으로
    ctx.fillStyle = k > 0 ? mixCol(pink, muted, k) : muted;
    for (var i = 0; i < dots.length; i += 2) {
      var q = pos(rel(dots[i] / 10, lam0), dots[i + 1] / 10, phi0, f, k);
      if (q.v <= 0) continue;
      var rr = mix(1.1 * (.55 + .45 * q.v), M.w / 760 * 1.6, k);
      ctx.globalAlpha = fadeIn * mix(.25 + .6 * q.v, .9, k);
      ctx.fillRect(q.x - rr, q.y - rr, rr * 2, rr * 2);
    }
    ctx.globalAlpha = 1;

    // 격자: 돌 때는 거의 안 보임 → 지도에서 은은 → 진하고 굵게
    var gA = mix(mix(.07, .3, k), .85, bold) * fadeIn;
    ctx.strokeStyle = ink; ctx.lineWidth = mix(1, 1.6, bold); ctx.globalAlpha = gA;
    if (deep <= 0) {
      ctx.beginPath();
      for (var L = -180 + STEP; L <= 180 - STEP; L += STEP) {
        var lr = spin < 1 ? rel(HOME + L, lam0) : L;
        line(function (u) { return [lr, mix(-90, 90, u)]; }, phi0, f, k);
      }
      for (var P = -90 + STEP; P <= 90 - STEP; P += STEP) line(function (u) { return [mix(-180, 180, u), P]; }, phi0, f, k);
      ctx.stroke();
    } else drawBox(deep);
    ctx.globalAlpha = 1; ctx.lineWidth = 1;

    if (pinA > 0) drawPins(el, lam0, phi0, f, k, pinA, accent, ink, lang);

    if (!opened && el >= T.card) { opened = true; stage.classList.add('open'); }
    if (!finished && el >= T.done) { finished = true; hero.classList.add('signal-done'); }
  }

  function line(fn, phi0, f, k) {
    var started = false;
    for (var i = 0; i <= 90; i++) {
      var ll = fn(i / 90), q = pos(ll[0], ll[1], phi0, f, k);
      if (q.v <= 0) { started = false; continue; }
      started ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); started = true;
    }
  }

  // 평평한 격자 + 가운데가 파인 상자
  function drawBox(deep) {
    var B = inner(deep), NX = 360 / STEP, NY = 180 / STEP, gx = M.w / NX, gy = M.h / NY, i, x, y;
    var xs = [], ys = [];
    for (i = 1; i < NX; i++) xs.push(M.x + i * gx);
    for (i = 1; i < NY; i++) ys.push(M.y + i * gy);
    // 상자 밖: 그대로 평평한 격자
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(O.x, O.y, O.w, O.h); ctx.clip('evenodd');
    ctx.beginPath();
    xs.forEach(function (x) { ctx.moveTo(x, 0); ctx.lineTo(x, H); });
    ys.forEach(function (y) { ctx.moveTo(0, y); ctx.lineTo(W, y); });
    ctx.stroke(); ctx.restore();
    // 상자 안: 옆벽 + 뒷벽
    ctx.beginPath();
    ctx.rect(O.x, O.y, O.w, O.h);
    ctx.rect(B.x, B.y, B.w, B.h);
    [.45, .78].forEach(function (tt) { var r = inner(deep * tt); ctx.rect(r.x, r.y, r.w, r.h); });
    xs.forEach(function (x) {
      if (x <= O.x + .5 || x >= O.x + O.w - .5) return;
      var xb = B.x + (x - O.x) / O.w * B.w;
      ctx.moveTo(x, O.y); ctx.lineTo(xb, B.y); ctx.lineTo(xb, B.y + B.h); ctx.lineTo(x, O.y + O.h);
    });
    ys.forEach(function (y) {
      if (y <= O.y + .5 || y >= O.y + O.h - .5) return;
      var yb = B.y + (y - O.y) / O.h * B.h;
      ctx.moveTo(O.x, y); ctx.lineTo(B.x, yb); ctx.lineTo(B.x + B.w, yb); ctx.lineTo(O.x + O.w, y);
    });
    ctx.moveTo(O.x, O.y); ctx.lineTo(B.x, B.y); ctx.moveTo(O.x + O.w, O.y); ctx.lineTo(B.x + B.w, B.y);
    ctx.moveTo(O.x, O.y + O.h); ctx.lineTo(B.x, B.y + B.h); ctx.moveTo(O.x + O.w, O.y + O.h); ctx.lineTo(B.x + B.w, B.y + B.h);
    ctx.stroke();
  }

  function drawPins(el, lam0, phi0, f, k, A, accent, ink, lang) {
    var spun = HOME - lam0, prev = null;
    for (var i = 0; i < PLACES.length; i++) {
      var p = PLACES[i];
      var at = i === 0 ? 0 : ((HOME - p.lon) % 360 + 360) % 360 - 25;
      if (spun < at && !reduce) continue;
      if (popped[i] === undefined) popped[i] = el;
      var age = Math.min(1, (el - popped[i]) / 450), pop = reduce ? 1 : 1 + .6 * Math.sin(Math.PI * age) * (1 - age);
      var q = pos(rel(p.lon, lam0), p.lat, phi0, f, k);
      if (prev && k < 1) arc(prev, p, lam0, phi0, f, k, Math.min(1, (el - popped[i]) / 700), A * (1 - k), accent);
      prev = p;
      if (q.v <= 0) continue;
      var vis = A * Math.min(1, q.v * 3), hgt = 13 * pop;
      ctx.globalAlpha = vis; ctx.strokeStyle = accent; ctx.fillStyle = accent; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - hgt); ctx.stroke();
      ctx.beginPath(); ctx.arc(q.x, q.y - hgt, 3.2 * pop, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(q.x, q.y, 1.5, 0, Math.PI * 2); ctx.fill();
      var label = p[lang] || p.en;
      ctx.fillStyle = ink; ctx.font = '11px ' + getComputedStyle(root).getPropertyValue('--font');
      ctx.globalAlpha = vis * Math.min(1, age * 2);
      ctx.fillText(label, p.left ? q.x - 6 - ctx.measureText(label).width : q.x + 6, q.y - hgt - 2);
      ctx.globalAlpha = 1;
    }
  }
  function arc(a, b, lam0, phi0, f, k, p1k, A, accent) {
    if (A <= 0) return;
    var la1 = a.lat * D2R, lo1 = a.lon * D2R, la2 = b.lat * D2R, lo2 = b.lon * D2R;
    var p1 = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)];
    var p2 = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
    var d = Math.acos(Math.max(-1, Math.min(1, p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2])));
    if (d < 1e-4) return;
    ctx.beginPath(); var started = false, n = 60;
    for (var i = 0; i <= n * p1k; i++) {
      var g = i / n, s1 = Math.sin((1 - g) * d) / Math.sin(d), s2 = Math.sin(g * d) / Math.sin(d);
      var x = s1 * p1[0] + s2 * p2[0], y = s1 * p1[1] + s2 * p2[1], z = s1 * p1[2] + s2 * p2[2];
      var lat = Math.asin(z / Math.sqrt(x * x + y * y + z * z)) / D2R, lon = Math.atan2(y, x) / D2R;
      var q = pos(rel(lon, lam0), lat, phi0, f, k);
      if (q.v <= 0) { started = false; continue; }
      started ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); started = true;
    }
    ctx.globalAlpha = A * .8; ctx.strokeStyle = accent; ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (start === null) start = now;
    var el = now - start;
    draw(el, now / 1000);
    if (!reduce && el < T.done + 200) requestAnimationFrame(frame);
  }
  function play() {
    start = null; opened = false; finished = false; popped = [];
    stage.classList.remove('open'); hero.classList.remove('signal-done');
    if (reduce) { draw(1e6, 0); stage.classList.add('open'); hero.classList.add('signal-done'); return; }
    requestAnimationFrame(frame);
  }
  stage.addEventListener('click', play);
  // 창 크기뿐 아니라 사이드바를 여닫아 판 크기가 바뀔 때도 다시 맞춤 (비율 깨짐 방지)
  function refit() { resize(); if (finished || reduce) draw(1e6, 0); }
  if (window.ResizeObserver) new ResizeObserver(refit).observe(stage); else window.addEventListener('resize', refit);
  new MutationObserver(function () { if (finished) draw(1e6, 0); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-lang'] });
  resize(); play();
})();
