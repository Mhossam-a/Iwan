/* يشتغل في <head> قبل الرسم: يحدد الوضع واللون قبل ما الصفحة تظهر، فمفيش وميض. */
(function () {
  var KEY = 'rewaq-theme', d = document.documentElement;
  var W = [255, 255, 255], K = [0, 0, 0];
  function rgb(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var h = 0, s = 0, l = (mx + mn) / 2, dd = mx - mn;
    if (dd) {
      s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
    return [f(0), f(8), f(4)];
  }
  /* يغمّق/يفتّح اللون بتقليل/زيادة الإضاءة فقط (نفس الدرجة والتشبع) لحد ما يوصل للتباين المطلوب */
  function push(c, toward, against, min) {
    var hsl = toHsl(c), step = toward === W ? 0.015 : -0.015, l = hsl[2], o = c;
    while (ratio(o, against) < min && l > 0 && l < 1) {
      l = Math.max(0, Math.min(1, l + step));
      o = fromHsl(hsl[0], hsl[1], l);
    }
    return o;
  }
  /* لون الشركة المخصص: نشتق منه الدرجات ونضمن 4.5:1 لكتابة الزر و3:1 لحلقة التركيز */
  function derive(h, dark) {
    var base = rgb(h);
    var surf = dark ? [25, 30, 37] : [249, 250, 251];
    var canvas = dark ? [18, 22, 27] : [236, 238, 241];
    var on = dark ? [13, 18, 26] : W, away = dark ? W : K;
    var acc = push(base, away, on, 4.5);
    acc = push(acc, away, canvas, 3);
    var soft = mix(acc, surf, dark ? 0.82 : 0.88);
    var ink = push(dark ? mix(acc, W, 0.2) : acc, away, soft, 4.8);
    ink = push(ink, away, surf, 4.5);
    return {
      accent: hex(acc), hover: hex(mix(acc, away, 0.14)), on: hex(on), soft: hex(soft),
      line: hex(mix(acc, surf, dark ? 0.55 : 0.62)), ink: hex(ink),
      ratio: ratio(acc, on), adjusted: hex(acc) !== hex(base)
    };
  }
  var PROPS = { accent: '--rw-accent', hover: '--rw-accent-hover', on: '--rw-on-accent', soft: '--rw-accent-soft', line: '--rw-accent-line', ink: '--rw-accent-ink' };
  function flag(name, val, on) { if (on) d.setAttribute(name, val); else d.removeAttribute(name); }
  function apply(s) {
    var mode = s.mode || 'light';
    var dark = mode === 'dark' || (mode === 'automatic' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    /* نفس اسم السمة اللي Desk بيستخدمها للوضع الغامق (data-theme) — يتأكد منها على النسخة المثبتة */
    d.setAttribute('data-theme-mode', mode);
    d.setAttribute('data-theme', dark ? 'dark' : 'light');
    d.setAttribute('data-rw-accent', s.accent || 'lapis');
    /* إعدادات القراءة والتنقل والحركة: علامات على <html> قبل أول رسم، فمفيش قفزة بعد التحميل */
    flag('data-rw-text', s.text, s.text === 'lg' || s.text === 'xl');
    flag('data-rw-dock', 'icons', s.dock === 'icons');
    flag('data-rw-recent', 'off', s.recent === 'off');
    flag('data-rw-motion', 'none', s.motion === 'none');
    var k, info = null;
    for (k in PROPS) d.style.removeProperty(PROPS[k]);
    if (s.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(s.custom || '')) {
      info = derive(s.custom, dark);
      for (k in PROPS) d.style.setProperty(PROPS[k], info[k]);
    }
    return info;
  }
  var s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
  var p = new URLSearchParams(location.search);
  if (p.get('theme')) s.mode = p.get('theme');
  if (p.get('accent')) s.accent = p.get('accent');
  if (p.get('custom')) { s.accent = 'custom'; s.custom = '#' + p.get('custom'); }
  ['text', 'dock', 'recent', 'motion'].forEach(function (k) { if (p.get(k)) s[k] = p.get(k); });
  if (p.has('shot')) d.setAttribute('data-shot', '');
  /* مفتاح الإيقاف: ?rewaq=off أو rewaq-off=1 في التخزين. من غير data-rw مفيش ولا قاعدة من قواعد الإصلاح بتشتغل،
     وفي Desk كل CSS الثيم تحت :root[data-rw]، فـERPNext بيرجع لشكله الأصلي من غير ما حاجة تتكسر */
  if (p.get('rewaq') === 'on') { try { localStorage.removeItem('rewaq-off'); } catch (e) { /* نكمّل */ } }
  var off = p.get('rewaq') === 'off';
  try { off = off || localStorage.getItem('rewaq-off') === '1'; } catch (e) { /* نكمّل */ }
  if (!off) d.setAttribute('data-rw', '');
  /* شركة الجلسة: في Desk من frappe.boot (لازم يتأكد في v16). هنا ثابتة في المثال */
  d.setAttribute('data-rw-company', p.get('company') || 'شركة المثال للتجارة');
  /* قواعد الشعارات من آخر زيارة بتتحط قبل أول رسم، فالشعار مابيظهرش متأخر ولا بيعمل وميض */
  try {
    var lg = JSON.parse(localStorage.getItem('rewaq-co-logos') || 'null');
    if (lg && lg.css) {
      var st = document.createElement('style'); st.id = 'rw-co-logos'; st.textContent = lg.css;
      document.head.appendChild(st);
      if (lg.any) d.setAttribute('data-rw-logos', '');
    }
  } catch (e) { /* التخزين ممنوع: الشعارات هتتحسب بعد التحميل */ }
  window.Rewaq = { KEY: KEY, state: s, apply: apply, derive: derive, ratio: ratio, rgb: rgb, params: p };
  try { apply(s); } catch (e) { /* لو حصل أي خطأ الصفحة تفضل بالوضع الفاتح الافتراضي */ }
})();
