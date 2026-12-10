(function () {
  var root = document.documentElement;
  var S = window.SITE || { i18n: {}, posts: [] };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function lang() { return root.getAttribute('data-lang') || 'ko'; }
  function t(key) { var e = S.i18n[key]; return e ? (e[lang()] || e.en || e.ko) : key; }

  /* ── 언어 ───────────────────────────── */
  var post = document.querySelector('.post[data-variants]');
  var variants = {};
  if (post) { try { variants = JSON.parse(post.getAttribute('data-variants')); } catch (e) {} }

  function applyLang() {
    var l = lang();
    root.lang = l === 'zh' ? 'zh-CN' : l;
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-set-lang') === l);
      b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === l);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    document.querySelectorAll('[data-i18n-label]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-label')));
      el.title = t(el.getAttribute('data-i18n-label'));
    });
    pickVariants();
  }

  function setLang(l, stay) {
    store.set('lang', l);
    root.setAttribute('data-lang', l);
    applyLang();
    // 글 페이지: 고른 언어의 번역본이 있으면 그 글로 이동
    if (!stay && post && variants[l] && post.getAttribute('data-post-lang') !== l) location.href = variants[l];
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-set-lang]');
    if (b) { setLang(b.getAttribute('data-set-lang')); return; }
    var g = e.target.closest('[data-goto-lang]');
    if (g) { store.set('lang', g.getAttribute('data-goto-lang')); } // 링크 이동은 그대로
  });

  // 처음 들어온 글이 내 언어가 아니고 번역본이 있으면 번역본으로
  if (post && variants[lang()] && post.getAttribute('data-post-lang') !== lang()) {
    location.replace(variants[lang()]);
  }

  /* 목록: 같은 글(ref)의 여러 언어 중 현재 언어 하나만 표시, 없으면 원문 */
  function pickVariants() {
    var l = lang();
    document.querySelectorAll('.post-list').forEach(function (list) {
      var groups = {};
      list.querySelectorAll('[data-ref]').forEach(function (li) {
        (groups[li.getAttribute('data-ref')] = groups[li.getAttribute('data-ref')] || []).push(li);
      });
      Object.keys(groups).forEach(function (k) {
        var g = groups[k];
        var pick = g.filter(function (li) { return li.getAttribute('data-plang') === l; })[0] ||
                   g.filter(function (li) { return !li.hasAttribute('data-tr'); })[0] || g[0];
        g.forEach(function (li) { li.hidden = li !== pick; });
      });
    });
  }

  /* ── 다크 / 라이트 ───────────────────── */
  var themeBtn = document.getElementById('theme-btn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store.set('theme', next);
  });

  /* ── 사이드바 ───────────────────────── */
  var mobile = window.matchMedia('(max-width: 900px)');
  function toggleSidebar(force) {
    var closed = typeof force === 'boolean' ? force : !root.classList.contains('sidebar-closed');
    root.classList.toggle('sidebar-closed', closed);
    if (!mobile.matches) store.set('sidebar', closed ? 'closed' : 'open');
  }
  document.getElementById('menu-btn').addEventListener('click', function () { toggleSidebar(); });
  document.getElementById('backdrop').addEventListener('click', function () { toggleSidebar(true); });
  mobile.addEventListener('change', function (m) {
    root.classList.toggle('sidebar-closed', m.matches || store.get('sidebar') === 'closed');
  });

  /* ── 소식 더 보기 ───────────────────── */
  var moreBtn = document.getElementById('news-more');
  if (moreBtn) moreBtn.addEventListener('click', function () {
    var open = document.getElementById('news').classList.toggle('open');
    moreBtn.setAttribute('aria-expanded', open);
  });

  /* ── 랜덤 글 ────────────────────────── */
  var rnd = document.getElementById('random-post');
  if (rnd) rnd.addEventListener('click', function (e) {
    e.preventDefault();
    if (!S.posts.length) return;
    var pool = S.posts.filter(function (u) { return u !== location.pathname; });
    if (!pool.length) pool = S.posts;
    location.href = pool[Math.floor(Math.random() * pool.length)];
  });

  /* ── 검색 ───────────────────────────── */
  var input = document.getElementById('search-input');
  var box = document.getElementById('search-results');
  var index = null, loading = null, focusIdx = -1;

  function load() {
    if (index || loading) return loading;
    loading = fetch((S.base || '') + '/search.json').then(function (r) { return r.json(); })
      .then(function (d) { index = d; }).catch(function () { index = []; });
    return loading;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render() {
    var q = input.value.trim().toLowerCase();
    focusIdx = -1;
    if (!q) { box.hidden = true; return; }
    if (!index) { load().then(render); return; }
    var words = q.split(/\s+/);
    var hits = index.filter(function (p) {
      var hay = (p.title + ' ' + (p.tags || []).join(' ') + ' ' + p.text).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    // 현재 언어로 쓴 글을 먼저 보여줌
    hits.sort(function (a, b) { return (b.lang === lang()) - (a.lang === lang()); });
    var list = hits.slice(0, 8);
    box.innerHTML = list.length
      ? list.map(function (p) { return '<a href="' + esc(p.url) + '">' + esc(p.title) + '<small>' + esc(p.date) + '</small></a>'; }).join('')
      : '<div class="empty">' + esc(t('no_results')) + '</div>';
    box.hidden = false;
  }
  if (input) {
    input.addEventListener('focus', load);
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      var links = box.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!links.length) return;
        e.preventDefault();
        focusIdx = (focusIdx + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle('focus', i === focusIdx); });
      } else if (e.key === 'Enter') {
        var a = links[focusIdx >= 0 ? focusIdx : 0];
        if (a) location.href = a.href;
      } else if (e.key === 'Escape') { box.hidden = true; input.blur(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.hidden = true; });
  }

  applyLang();
})();
