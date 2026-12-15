/* سلوك مشترك: المظهر، القائمة الجانبية على الموبايل، الانتقال السريع، الإشعار. لا يتصل بأي خادم. */
(function () {
  'use strict';
  var R = window.Rewaq, d = document.documentElement, state = R.state;
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function save() { try { localStorage.setItem(R.KEY, JSON.stringify(state)); } catch (e) { /* التخزين ممنوع: الإعداد يفضل للجلسة دي بس */ } }

  /* ---------- إشعار: أي عنصر وهمي بيقول بوضوح إنه ما نفّذش حاجة ---------- */
  var toast = $('.rw-toast'), timer;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-on'); }, 3800);
  }
  R.say = say;
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-mock]');
    if (!m) return;
    e.preventDefault();
    var dl = m.closest('dialog');
    if (dl) dl.close();
    var pm = m.closest('[popover]');
    if (pm && pm.hidePopover) pm.hidePopover();
    say(m.getAttribute('data-mock') || 'مثال تصميم: هذه الشاشة غير مصممة بعد.');
  });

  /* ---------- المظهر والإعدادات: نافذة «المظهر» وصفحة «إعدادات رواق» بيستخدموا نفس الأسماء ----------
     كل إعداد بيتحفظ في المتصفح ده بس، وبيتطبق على طول. مفيش ولا إعداد بيكتب في ERPNext. */
  var colorIns = $$('input[data-rw-color]'), dots = $$('[data-rw-dot]'), msgs = $$('[data-rw-contrast]');
  var CHOICES = { 'rw-mode': ['mode', 'light'], 'rw-accent': ['accent', 'lapis'], 'rw-text': ['text', 'md'], 'rw-dock': ['dock', 'labels'], 'rw-motion': ['motion', 'auto'] };
  function sync() {
    var info = R.apply(state);
    Object.keys(CHOICES).forEach(function (n) {
      var key = CHOICES[n][0], def = CHOICES[n][1];
      $$('input[name="' + n + '"]').forEach(function (i) { i.checked = i.value === (state[key] || def); });
    });
    $$('input[name="rw-recent"]').forEach(function (i) { i.checked = state.recent !== 'off'; });
    if (state.custom) {
      colorIns.forEach(function (c) { c.value = state.custom; });
      dots.forEach(function (x) { x.style.setProperty('--dot', state.custom); x.style.setProperty('--dot-dark', state.custom); });
    }
    var html = '';
    if (info) {
      var r = '<bdi dir="ltr">' + info.ratio.toFixed(1) + ':1</bdi>';
      html = info.adjusted
        ? 'عدّلنا درجة اللون لتبقى كتابة الأزرار مقروءة. التباين الآن ' + r + '.'
        : 'كتابة الأزرار مقروءة على هذا اللون. التباين ' + r + '.';
    }
    msgs.forEach(function (m) { m.innerHTML = html; });
  }
  function calm() { return state.motion === 'none' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  document.addEventListener('change', function (e) {
    var t = e.target, isColor = !!(t.hasAttribute && t.hasAttribute('data-rw-color'));
    if (CHOICES[t.name]) state[CHOICES[t.name][0]] = t.value;
    else if (t.name === 'rw-recent') state.recent = t.checked ? 'on' : 'off';
    else if (!isColor) return;
    if (t.name === 'rw-accent' && t.value === 'custom' && !state.custom && colorIns[0]) state.custom = colorIns[0].value;
    if (isColor) { state.custom = t.value; state.accent = 'custom'; }
    /* الوضع واللون: مزج واحد للصفحة كلها (View Transitions). الباقي بيتطبق على طول */
    var smooth = (t.name === 'rw-mode' || t.name === 'rw-accent') && document.startViewTransition && !calm();
    d.setAttribute('data-rw-switching', '');
    function done() { setTimeout(function () { d.removeAttribute('data-rw-switching'); }, 60); }
    setTimeout(done, 600); /* احتياطي: مايفضلش الإيقاف شغال لو المتصفح ماكمّلش المزج */
    if (smooth) document.startViewTransition(sync).finished.then(done, done);
    else { sync(); done(); }
    save();
  });
  colorIns.forEach(function (c) { c.addEventListener('input', function () { state.custom = c.value; state.accent = 'custom'; sync(); }); });
  if (window.matchMedia) {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (state.mode === 'automatic') sync(); });
  }
  sync();

  /* ---------- نافذة المظهر: بتفتح تحت الزرار، ونهايتها على نهايته ---------- */
  var pop = $('#appearance'), popBtn = $('#appearance-btn');
  function place() {
    var r = popBtn.getBoundingClientRect(), w = Math.min(300, innerWidth - 16);
    var rtl = getComputedStyle(d).direction === 'rtl';
    var left = rtl ? r.left : r.right - w;
    pop.style.top = (r.bottom + 8) + 'px';
    pop.style.left = Math.max(8, Math.min(left, innerWidth - w - 8)) + 'px';
  }
  if (pop && popBtn && pop.showPopover) {
    pop.addEventListener('beforetoggle', function (e) {
      if (e.newState === 'open') place();
      popBtn.setAttribute('aria-expanded', e.newState === 'open' ? 'true' : 'false');
    });
    addEventListener('resize', function () { if (pop.matches(':popover-open')) place(); });
  }

  /* ---------- القائمة الجانبية كدرج على الشاشات الصغيرة ---------- */
  var side = $('#sidebar'), menuBtn = $('#menu-btn'), scrim = $('.rw-scrim'), closeBtn = $('#drawer-close');
  var narrow = window.matchMedia('(max-width: 1023.98px)');
  var outside = [$('.rw-topbar'), $('#main'), $('.rw-review')];
  function setInert(v) { outside.forEach(function (el) { if (el) el.inert = v; }); }
  function openDrawer() {
    side.classList.add('is-open'); scrim.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); setInert(true);
    setTimeout(function () { (side.querySelector('[aria-current]') || side.querySelector('a,button')).focus(); }, 40);
  }
  function closeDrawer(returnFocus) {
    side.classList.remove('is-open'); scrim.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); setInert(false);
    if (returnFocus !== false) menuBtn.focus();
  }
  if (side && menuBtn) {
    menuBtn.addEventListener('click', function () { if (side.classList.contains('is-open')) closeDrawer(); else openDrawer(); });
    scrim.addEventListener('click', function () { closeDrawer(); });
    closeBtn.addEventListener('click', function () { closeDrawer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && side.classList.contains('is-open')) closeDrawer(); });
    narrow.addEventListener('change', function () { if (!narrow.matches && side.classList.contains('is-open')) closeDrawer(false); });
  }

  /* ---------- الانتقال السريع إلى أي DocType أو مستند ---------- */
  var dlg = $('#cmd'), q = $('#cmd-q'), empty = $('#cmd-empty'), opener = $('#cmd-open');
  var items = dlg ? $$('.rw-cmd__item', dlg) : [];
  /* بحث عربي متسامح: يتجاهل التشكيل والتطويل، ويوحّد الهمزات والتاء المربوطة والألف المقصورة */
  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[ً-ْـ]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ').trim();
  }
  R.norm = norm;
  function filter() {
    var v = norm(q.value), n = 0;
    items.forEach(function (a) {
      var hit = !v || norm(a.textContent + ' ' + (a.getAttribute('data-k') || '')).indexOf(v) > -1;
      a.parentElement.hidden = !hit;
      if (hit) n++;
    });
    $$('.rw-cmd__group', dlg).forEach(function (g) { g.hidden = !g.querySelector('li:not([hidden])'); });
    empty.hidden = n > 0;
  }
  function openCmd() { if (!dlg || dlg.open) return; q.value = ''; filter(); dlg.showModal(); q.focus(); }
  R.openCmd = openCmd;
  if (dlg) {
    opener.addEventListener('click', openCmd);
    document.addEventListener('keydown', function (e) {
      /* e.code عشان الاختصار يشتغل حتى ولوحة المفاتيح عربي */
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyG' || e.key === 'g' || e.key === 'G')) { e.preventDefault(); openCmd(); }
    });
    q.addEventListener('input', filter);
    q.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var first = items.filter(function (a) { return !a.parentElement.hidden; })[0];
      if (first) { e.preventDefault(); first.click(); }
    });
    dlg.addEventListener('keydown', function (e) {
      /* Esc يقفل من أول ضغطة، حتى لو فيه نص مكتوب */
      if (e.key === 'Escape') { e.preventDefault(); dlg.close(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var vis = items.filter(function (a) { return !a.parentElement.hidden; });
      if (!vis.length) return;
      e.preventDefault();
      var i = vis.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') (i < 0 ? vis[0] : vis[Math.min(i + 1, vis.length - 1)]).focus();
      else (i <= 0 ? q : vis[i - 1]).focus();
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  }

  /* ---------- أدوات المراجعة: فتح عنصر للقطة، وفحص التباين ---------- */
  var P = R.params;

  /* ---------- الأمان: كل جزء في الثيم بيشتغل لوحده ----------
     أي جزء بيفشل بيقف هو بس، وبيكتب تحذير في الكونسول، وباقي الصفحة (وباقي ERPNext) بيكمّل عادي.
     كل جزء بيبني اللي محتاجه الأول، وبعدين يركّبه مرة واحدة، فمفيش حاجة بتفضل نص متركبة لو حصل خطأ.
     ومفتاح الإيقاف (?rewaq=off أو rewaq-off=1 في التخزين) بيوقّف كل الأجزاء من غير ما حاجة تتكسر. */
  var OFF = P.get('rewaq') === 'off';
  try { OFF = OFF || localStorage.getItem('rewaq-off') === '1'; } catch (e) { /* التخزين ممنوع: نكمّل */ }
  if (OFF) d.setAttribute('data-rw-off', '');
  R.parts = {};
  R.part = function (name, fn) {
    if (OFF) { R.parts[name] = 'off'; return; }
    try {
      if (P.get('break') === name) throw new Error('فشل مقصود للتجربة');
      R.parts[name] = fn() === false ? 'skipped' : 'ok';
    } catch (e) {
      R.parts[name] = 'failed';
      /* علامة على الصفحة: الدعم الفني يعرف أنهي جزء وقف من غير ما يفتح الكونسول */
      d.setAttribute('data-rw-failed', ((d.getAttribute('data-rw-failed') || '') + ' ' + name).trim());
      try { console.warn('[rewaq] الجزء «' + name + '» اتوقف، وباقي الصفحة شغالة عادي.', e); } catch (x) { /* مفيش كونسول */ }
    }
  };

  /* ---------- شعار كل شركة: الثيم نفسه بيتكفّل بيه، ومش محتاج أي تعديل في Company Indicator ----------
     في Desk: القائمة من frappe.db.get_list('Company', {fields: ['name', 'company_logo']}) (لازم يتأكد اسم الحقل في v16).
     كل شعار بيتحمّل الأول في الخلفية. اللي مايتحمّلش (ملف خاص أو اتمسح) مالوش قاعدة، فبيفضل الشكل البديل.
     النتيجة قواعد CSS بتحط متغيرات بس، فلو التطبيق أعاد رسم الشارة كل شوية الشعار مابيختفيش ولا بيومض. */
  function cssStr(v) { return '"' + String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, ' ') + '"'; }
  R.companyLogos = function (list) {
    var ok = [], left = list.length;
    function write() {
      var css = ok.map(function (c) {
        var n = cssStr(c.name);
        var body = '{--rw-logo:url(' + cssStr(c.company_logo) + ');--rw-logo-bg:#fff;--rw-logo-icon:hidden;' +
          '--rw-logo-ring:0 0 0 1px var(--rw-line-strong);--rw-logo-pad:3px;--rw-logo-display:block;--rw-logo-ratio:' + (c.ratio || 1) + '}';
        return ':root[data-rw-company=' + n + '] .rw-brand__mark,' +
          ':root[data-rw-company=' + n + '] #company-indicator-badge .ci-avatar,' +
          ':root[data-rw-company=' + n + '] .ci-company-banner:not(.ci-mismatch),' +
          ':root .ci-company-banner.ci-mismatch[data-key^=' + cssStr(c.name + '|') + ']' + body + '\n' +
          /* :has في قاعدة لوحدها: المتصفح اللي مايعرفوش بيتجاهل القاعدة دي بس */
          ':root .ci-row:has(> .ci-row-name[title=' + n + '])' + body;
      }).join('\n');
      var st = document.getElementById('rw-co-logos');
      if (!st) { st = document.createElement('style'); st.id = 'rw-co-logos'; document.head.appendChild(st); }
      st.textContent = css;
      if (ok.length) d.setAttribute('data-rw-logos', ''); else d.removeAttribute('data-rw-logos');
      try { localStorage.setItem('rewaq-co-logos', JSON.stringify({ css: css, any: ok.length > 0 })); } catch (e) { /* مش مشكلة */ }
    }
    function done() { if (--left <= 0) write(); }
    if (!left) { write(); return; }
    list.forEach(function (c) {
      if (!c.company_logo) { done(); return; }
      var im = new Image();
      im.onload = function () {
        c.ratio = im.naturalWidth && im.naturalHeight ? Math.round(im.naturalWidth / im.naturalHeight * 100) / 100 : 1;
        ok.push(c); done();
      };
      im.onerror = done;
      im.src = c.company_logo;
    });
  };
  R.part('logos', function () {
    var coData = $('#rw-companies');
    if (!coData) return false;
    R.companyLogos(JSON.parse(coData.textContent));
  });


  /* ---------- «الممر»: قوايم «انتقل إلى» من شريط المسار ----------
     تغيّر الوحدة أو القائمة من أي شاشة بضغطتين، من غير ما ترجع لشاشة التطبيقات.
     في Desk: البيانات من v16 نفسه (الـDock وقائمة الوحدة)، لازم يتأكد مصدرها. هنا من #rw-modules.
     ده تحسين فوق روابط عادية: لو الجزء ده ماشتغلش، المسار والـDock بيفضلوا روابط شغالة. */
  R.part('corridor', function () {
    if (P.get('nohost') === 'path') { var gone = $('.rw-path'); if (gone) gone.remove(); } /* تجربة: Frappe غيّر شكل الصفحة */
    var bar = $('.rw-path'), src = $('#rw-modules');
    if (!bar || !src || !('popover' in HTMLElement.prototype)) return false;
    var data = JSON.parse(src.textContent), built = [];
    function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
    function svg(name) { var x = el('span'); x.innerHTML = '<svg class="rw-icon" aria-hidden="true"><use href="#' + name + '"/></svg>'; return x.firstChild; }
    $$('[data-menu]', bar).forEach(function (li) {
      var kind = li.getAttribute('data-menu'), list = data[kind];
      if (!list || !list.length) return;
      var id = 'rw-menu-' + kind, labelId = id + '-h';
      var btn = el('button', 'rw-path__more');
      btn.type = 'button';
      btn.setAttribute('popovertarget', id);
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', id);
      btn.setAttribute('aria-label', kind === 'modules' ? 'انتقل إلى وحدة تانية' : 'قوائم تانية في ' + data.current);
      btn.appendChild(svg('i-chevron'));
      var menu = el('div', 'rw-menu');
      menu.id = id;
      menu.setAttribute('popover', '');
      var head = el('p', 'rw-menu__label', kind === 'modules' ? 'انتقل إلى' : 'في ' + data.current);
      head.id = labelId;
      var ul = el('ul');
      ul.setAttribute('role', 'menu');
      ul.setAttribute('aria-labelledby', labelId);
      list.forEach(function (it) {
        var row = el('li'); row.setAttribute('role', 'none');
        var a = el('a', 'rw-menu__item');
        a.setAttribute('role', 'menuitem');
        a.tabIndex = -1;
        if (it.href) a.href = it.href; else { a.href = '#'; a.setAttribute('data-mock', 'مثال تصميم: هذه القائمة غير مصممة بعد.'); }
        if (it.icon) a.appendChild(svg(it.icon));
        a.appendChild(el('span', '', it.label));
        if (it.current) { a.setAttribute('aria-current', 'true'); a.appendChild(el('span', 'rw-menu__meta', 'أنت هنا')); }
        else if (it.report) a.appendChild(el('span', 'rw-menu__meta', 'تقرير'));
        row.appendChild(a); ul.appendChild(row);
      });
      if (kind === 'modules') {
        var sep = el('li', 'rw-menu__sep'); sep.setAttribute('role', 'separator'); ul.appendChild(sep);
        var row = el('li'); row.setAttribute('role', 'none');
        var more = el('a', 'rw-menu__item');
        more.setAttribute('role', 'menuitem'); more.tabIndex = -1; more.href = '#';
        more.setAttribute('data-mock', 'مثال تصميم: شاشة التطبيقات (الموارد البشرية، CRM) غير مصممة بعد.');
        more.appendChild(svg('i-apps')); more.appendChild(el('span', '', 'كل التطبيقات'));
        row.appendChild(more); ul.appendChild(row);
      }
      menu.appendChild(head); menu.appendChild(ul);
      built.push({ li: li, btn: btn, menu: menu });
    });
    if (P.get('break') === 'corridor-late') throw new Error('فشل مقصود بعد بناء القوايم وقبل تركيبها');
    built.forEach(function (b) {
      b.li.appendChild(b.btn);
      document.body.appendChild(b.menu);
      function items() { return $$('[role="menuitem"]', b.menu); }
      /* التركيز بيدخل القايمة فورًا، مش بعد حدث toggle، علشان Tab السريع مايهربش برّه */
      function focusCurrent() { var c = b.menu.querySelector('[aria-current]') || items()[0]; if (c) c.focus(); }
      function placeMenu() {
        var r = b.li.getBoundingClientRect(), w = Math.min(264, innerWidth - 16), rtl = getComputedStyle(d).direction === 'rtl';
        b.menu.style.top = (r.bottom + 6) + 'px';
        b.menu.style.left = Math.max(8, Math.min(rtl ? r.right - w : r.left, innerWidth - w - 8)) + 'px';
      }
      b.menu.addEventListener('beforetoggle', function (e) {
        if (e.newState === 'open') placeMenu();
        b.btn.setAttribute('aria-expanded', e.newState === 'open' ? 'true' : 'false');
      });
      b.menu.addEventListener('toggle', function (e) {
        if (e.newState === 'open') { if (!b.menu.contains(document.activeElement)) focusCurrent(); }
        else if (document.activeElement === document.body || b.menu.contains(document.activeElement)) b.btn.focus();
      });
      b.btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' && !b.menu.matches(':popover-open')) { e.preventDefault(); b.menu.showPopover(); focusCurrent(); }
      });
      b.menu.addEventListener('keydown', function (e) {
        var list = items(), i = list.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          list[e.key === 'ArrowDown' ? (i + 1) % list.length : (i - 1 + list.length) % list.length].focus();
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault(); list[e.key === 'Home' ? 0 : list.length - 1].focus();
        } else if (e.key === 'Tab') {
          e.preventDefault(); b.menu.hidePopover();
        }
      });
      addEventListener('resize', function () { if (b.menu.matches(':popover-open')) placeMenu(); });
    });
    if (built.length) d.setAttribute('data-rw-corridor', '');
    return built.length > 0;
  });

  /* ---------- مثال «شركة المستند» في الفاتورة: نفس شركة الجلسة أو شركة مختلفة ---------- */
  var coRadios = $$('input[name="demo-co"]'), mainEl = $('#main');
  if (coRadios.length && mainEl) {
    var setCo = function (v) { if (v === 'other') mainEl.setAttribute('data-demo-co', 'other'); else mainEl.removeAttribute('data-demo-co'); };
    var coNow = R.params.get('co') === 'other' ? 'other' : 'same';
    coRadios.forEach(function (r) {
      r.checked = r.value === coNow;
      r.addEventListener('change', function () {
        setCo(r.value);
        var q = new URLSearchParams(location.search);
        if (r.value === 'other') q.set('co', 'other'); else q.delete('co');
        try { history.replaceState(null, '', '?' + q.toString()); } catch (e) { /* مش مهم في المعاينة */ }
      });
    });
    setCo(coNow);
  }

  /* ---------- مبدّل الشركة والفرع: هيكل Company Indicator نفسه، والسلوك المقترح عليه ---------- */
  var coDlg = $('#company-dlg'), coBtn = $('#ci-open');
  if (coDlg && coBtn) (function () {
    var q = $('#ci-q', coDlg), list = $('.ci-list', coDlg), empty = $('.ci-empty', coDlg), sel = $('#ci-branch', coDlg);
    var rows = $$('.ci-row', coDlg);
    var current = rows.filter(function (r) { return r.hasAttribute('data-current'); })[0];
    var UNASSIGNED = 'المركز الرئيسي'; /* فرع custom_company بتاعه فاضي = متاح لكل الشركات */
    function visible() { return rows.filter(function (r) { return !r.hidden; }); }
    function active() { return rows.filter(function (r) { return r.classList.contains('active'); })[0]; }
    function fillBranches(row) {
      var names = (row.getAttribute('data-branches') || '').split('|').filter(Boolean).concat([UNASSIGNED]);
      sel.innerHTML = '';
      [['', 'بدون فرع']].concat(names.map(function (b) { return [b, b]; })).forEach(function (o) {
        var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
      });
      sel.value = row === current ? (current.getAttribute('data-branch') || '') : '';
    }
    function rove() {
      var vis = visible(), act = active();
      rows.forEach(function (r) { r.tabIndex = -1; });
      if (vis.length) (vis.indexOf(act) > -1 ? act : vis[0]).tabIndex = 0;
    }
    function choose(row, focus) {
      rows.forEach(function (r) { var on = r === row; r.classList.toggle('active', on); r.setAttribute('aria-selected', on ? 'true' : 'false'); });
      fillBranches(row); rove();
      if (focus) row.focus();
    }
    function filter() {
      var v = norm(q.value), n = 0;
      rows.forEach(function (r) { var hit = !v || norm(r.textContent).indexOf(v) > -1; r.hidden = !hit; if (hit) n++; });
      list.classList.toggle('is-flat', !!v); /* أثناء البحث النتايج مسطحة، زي التطبيق */
      empty.hidden = n > 0;
      rove();
    }
    function open() { if (coDlg.open) return; q.value = ''; choose(current); filter(); coDlg.showModal(); q.focus(); }
    R.openCompany = open;
    coBtn.addEventListener('click', open);
    q.addEventListener('input', filter);
    q.addEventListener('keydown', function (e) {
      var first = visible()[0];
      if (!first) return;
      if (e.key === 'Enter') { e.preventDefault(); choose(first, true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); first.focus(); }
    });
    list.addEventListener('click', function (e) { var r = e.target.closest('.ci-row'); if (r) choose(r, true); });
    list.addEventListener('keydown', function (e) {
      var r = e.target.closest('.ci-row'); if (!r) return;
      var vis = visible(), i = vis.indexOf(r);
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(r, true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (vis[i + 1] || r).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? vis[i - 1] : q).focus(); }
      else if (e.key === 'Home') { e.preventDefault(); vis[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); vis[vis.length - 1].focus(); }
    });
    $$('[data-close]', coDlg).forEach(function (b) { b.addEventListener('click', function () { coDlg.close(); }); });
    coDlg.addEventListener('click', function (e) { if (e.target === coDlg) coDlg.close(); });
    coDlg.addEventListener('close', function () { coBtn.focus(); });
    $('#ci-switch', coDlg).addEventListener('click', function () {
      var changed = active() !== current || sel.value !== (current.getAttribute('data-branch') || '');
      coDlg.close();
      if (changed) say('مثال تصميم: التبديل الفعلي يتم من تطبيق Company Indicator، ولم يتغير شيء هنا.');
    });
  })();

  /* ---------- مساحة العمل: مثال «غير متوفر» + تصفية الاختصارات والروابط ---------- */
  R.workspace = function () { R.part('workspace', workspace); };
  function workspace() {
    var main = $('#main');
    var radios = $$('input[name="demo"]');
    var demo = radios.some(function (r) { return r.value === P.get('state'); }) ? P.get('state') : 'ok';
    function setDemo(v) { if (v !== 'ok') main.setAttribute('data-demo', v); else main.removeAttribute('data-demo'); }
    radios.forEach(function (r) {
      r.checked = r.value === demo;
      r.addEventListener('change', function () {
        setDemo(r.value);
        var p = new URLSearchParams(location.search); p.set('state', r.value);
        history.replaceState(null, '', '?' + p.toString());
      });
    });
    setDemo(demo);

    var input = $('#ws-q'), count = $('#ws-count'), empty = $('#ws-empty'), dir = $('.rw-dir');
    if (!input) return;
    var items = $$('[data-filter-item]'), groups = $$('[data-filter-group]');
    items.forEach(function (li) { li._label = li.querySelector('[data-label]'); li._text = li._label.textContent; });
    function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function run() {
      var raw = input.value.trim(), v = norm(raw), n = 0;
      items.forEach(function (li) {
        var hit = !v || norm(li._text + ' ' + li.getAttribute('data-k')).indexOf(v) > -1;
        li.hidden = !hit;
        if (hit) n++;
        var at = raw ? li._text.toLowerCase().indexOf(raw.toLowerCase()) : -1;
        li._label.innerHTML = at > -1
          ? esc(li._text.slice(0, at)) + '<mark class="rw-hl">' + esc(li._text.slice(at, at + raw.length)) + '</mark>' + esc(li._text.slice(at + raw.length))
          : esc(li._text);
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('[data-filter-item]:not([hidden])'); });
      if (dir) dir.closest('.rw-ws-section').hidden = !dir.querySelector('[data-filter-item]:not([hidden])');
      empty.hidden = n > 0;
      count.textContent = raw ? (n ? 'النتائج: ' + n : 'لا توجد نتائج') : '';
    }
    input.addEventListener('input', run);
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { input.value = ''; run(); } });
    if (P.get('q')) { input.value = P.get('q'); run(); }
  }


  /* ---------- صفحة «إعدادات رواق» ---------- */
  R.settings = function () {
    R.part('settings', function () {
      var form = $('#rw-settings');
      if (!form) return false;
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      var reset = $('#rw-reset');
      if (reset) reset.addEventListener('click', function () {
        ['mode', 'accent', 'custom', 'text', 'dock', 'recent', 'motion'].forEach(function (k) { delete state[k]; });
        sync(); save();
        say('رجعت الإعدادات الأصلية: فاتح، ولازوردي، وكتابة 14px، والـDock بالأسماء.');
      });
      var offBtn = $('#rw-turn-off');
      if (offBtn) offBtn.addEventListener('click', function () {
        try { localStorage.setItem('rewaq-off', '1'); } catch (e) { say('المتصفح مانع الحفظ. استخدم ?rewaq=off في آخر الرابط.'); return; }
        location.reload();
      });
    });
  };
  /* حالة كل جزء: بتظهر حتى لو رواق متوقف، علشان الدعم الفني يشوفها من غير كونسول */
  var PART_NAMES = { logos: 'شعارات الشركات', corridor: 'قوايم «انتقل إلى» في المسار', workspace: 'أمثلة مساحة العمل', settings: 'صفحة الإعدادات' };
  var PART_STATE = { ok: ['done', 'st-check', 'شغال'], failed: ['danger', 'st-ban', 'وقف'], skipped: ['neutral', 'st-draft', 'اتخطّى'], off: ['neutral', 'st-draft', 'متوقف'] };
  function renderParts(list) {
    list.innerHTML = Object.keys(R.parts).map(function (k) {
      var s = PART_STATE[R.parts[k]] || PART_STATE.skipped;
      return '<li><span>' + (PART_NAMES[k] || k) + '</span><span class="rw-status" data-tone="' + s[0] + '"><svg class="rw-icon" aria-hidden="true"><use href="#' + s[1] + '"/></svg><span class="rw-vh">الحالة: </span>' + s[2] + '</span></li>';
    }).join('');
  }

  R.ready = function () {
    var list = $('#rw-parts');
    if (list) renderParts(list);
    /* تشغيل رواق تاني: شغال حتى لو كل الأجزاء متوقفة */
    var on = $('#rw-turn-on');
    if (on) on.addEventListener('click', function () { location.href = location.pathname + '?rewaq=on'; });
    /* أمثلة صفحة الإعدادات في شريط المراجعة: روابط، والمختار عليه aria-current */
    var ex = P.get('break') ? 'break=' + P.get('break') : (OFF ? 'rewaq=off' : '');
    $$('.rw-review a.rw-chip').forEach(function (a) { if ((a.getAttribute('href').split('?')[1] || '') === ex) a.setAttribute('aria-current', 'page'); });
    if (P.get('open') === 'cmd') openCmd();
    if (P.get('open') === 'appearance' && pop && pop.showPopover) pop.showPopover();
    if (P.get('open') === 'company' && R.openCompany) R.openCompany();
    if (P.get('open') === 'menu' && narrow.matches) openDrawer();
    var pm = { path: '#rw-menu-modules', path2: '#rw-menu-links' }[P.get('open')];
    if (pm && $(pm)) $(pm).showPopover();
    if (P.get('focus')) { var f = $(P.get('focus')); if (f) f.focus(); }
    /* الفحص بيقيس الألوان النهائية: الانتقالات بتقف الأول، علشان مايقيسش زرار وهو بيتلوّن */
    if (P.has('audit')) (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { d.setAttribute('data-rw-audit', ''); audit(); });
  };

  function parse(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    return { c: [p[0], p[1], p[2]], a: p.length > 3 ? p[3] : 1 };
  }
  function bgOf(el) {
    var layers = [];
    for (; el; el = el.parentElement) {
      var b = parse(getComputedStyle(el).backgroundColor);
      if (b && b.a > 0) { layers.push(b); if (b.a >= 1) break; }
    }
    var base = [255, 255, 255];
    for (var i = layers.length - 1; i >= 0; i--) {
      var L = layers[i];
      base = base.map(function (v, j) { return Math.round(L.c[j] * L.a + v * (1 - L.a)); });
    }
    return base;
  }
  function audit() {
    var root = (dlg && dlg.open) ? dlg : document.body;
    var fails = [], min = 99, n = 0, seen = new Set();
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      var t = w.currentNode, el = t.parentElement;
      if (!t.nodeValue.trim() || !el || seen.has(el)) continue;
      seen.add(el);
      if (el.closest('.rw-vh, script, style, [hidden], .rw-toast, option')) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var fg = parse(cs.color), bg = bgOf(el);
      var fc = fg.a < 1 ? fg.c.map(function (v, j) { return Math.round(v * fg.a + bg[j] * (1 - fg.a)); }) : fg.c;
      var ratio = R.ratio(fc, bg), size = parseFloat(cs.fontSize), wt = parseInt(cs.fontWeight, 10) || 400;
      var need = (size >= 24 || (size >= 18.66 && wt >= 700)) ? 3 : 4.5;
      n++;
      if (ratio < min) min = ratio;
      if (ratio < need) fails.push(ratio.toFixed(2) + ' < ' + need + ' | ' + (el.className || el.tagName) + ' | ' + t.nodeValue.trim().slice(0, 40));
    }
    var css = getComputedStyle(d), focus = R.rgb(css.getPropertyValue('--rw-focus').trim());
    var ring = {};
    ['--rw-canvas', '--rw-surface', '--rw-sunken', '--rw-accent-soft', '--rw-overlay'].forEach(function (v) {
      ring[v] = +R.ratio(focus, R.rgb(css.getPropertyValue(v).trim())).toFixed(2);
    });
    var pre = document.createElement('pre');
    pre.id = 'rw-audit';
    pre.hidden = true;
    pre.textContent = JSON.stringify({
      page: document.title, theme: d.getAttribute('data-theme'), accent: d.getAttribute('data-rw-accent'),
      width: innerWidth, checked: n, minRatio: +min.toFixed(2), failures: fails, focusRing: ring,
      fontLoaded: document.fonts ? document.fonts.check('14px "IBM Plex Sans Arabic"') : null
    });
    document.body.appendChild(pre);
    /* داخل إطار المعاينة (مقاس 390): نبعت النتيجة للصفحة الأم */
    if (window.parent !== window) window.parent.postMessage({ rwAudit: pre.textContent }, '*');
  }
})();
