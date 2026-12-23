/* أدوات عامة */
const U = (() => {
  const AR = '٠١٢٣٤٥٦٧٨٩';
  const ar = n => String(n).replace(/\d/g, d => AR[+d]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const hhmm = (h, m) => `${ar(pad(h))}:${ar(pad(m))}`;

  /* تطبيع النص العربي للبحث والمقارنة */
  const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function norm(s) {
    return String(s || '')
      .replace(DIAC, '')
      .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673\u0675]/g, 'ا')
      .replace(/\u0649/g, 'ى').replace(/\u0626/g, 'ي').replace(/\u0624/g, 'و')
      .replace(/\u0629/g, 'ه')
      .replace(/[^\u0621-\u064A\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const words = s => norm(s).split(' ').filter(Boolean);

  /* التاريخ الهجري */
  function hijri(date) {
    date = date || new Date();
    try {
      const f = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
      return f.format(date);
    } catch (e) {
      return '';
    }
  }
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const greg = d => `${ar(d.getDate())} ${AR_MONTHS[d.getMonth()]} ${ar(d.getFullYear())}`;
  const WEEK = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const weekday = d => WEEK[d.getDay()];

  function cd(nx) {
    const m = Math.max(0, Math.round(nx.inMin));
    const h = Math.floor(m / 60), r = m % 60;
    let t;
    if (h >= 1) {
      const hw = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : `${ar(h)} ساعات`;
      t = hw + (r ? ` و${ar(r)} دقيقة` : '');
    } else t = `${ar(m)} دقيقة`;
    return `باقي ${t}${nx.tomorrow ? ' (بكرة)' : ''}`;
  }

  function toast(msg, ms) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('on'), ms || 2100);
  }

  function sheet(html) {
    document.getElementById('sheet-body').innerHTML = html;
    document.getElementById('sheet-wrap').classList.add('on');
  }
  function closeSheet() { document.getElementById('sheet-wrap').classList.remove('on'); }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('اتنقل');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('اتنقل'); } catch (_) { toast('مش قادر أنسخ'); }
      ta.remove();
    }
  }
  function share(title, text) {
    if (navigator.share) return navigator.share({ title, text }).catch(() => {});
    copy(text);
  }

  const cache = {};
  async function getJSON(url, opts) {
    if (cache[url]) return cache[url];
    const r = await fetch(url, opts);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    cache[url] = j;
    return j;
  }
  function el(html) {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }
  function bytes(n) {
    if (!n) return '';
    const mb = n / 1048576;
    return mb >= 1 ? ar(mb.toFixed(1)) + ' ميجا' : ar(Math.round(n / 1024)) + ' كيلو';
  }
  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'دلوقتي';
    if (s < 3600) return `من ${ar(Math.floor(s / 60))} دقيقة`;
    if (s < 86400) return `من ${ar(Math.floor(s / 3600))} ساعة`;
    return `من ${ar(Math.floor(s / 86400))} يوم`;
  }
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  return { ar, esc, pad, hhmm, cd, norm, words, hijri, greg, weekday, toast, sheet, closeSheet, copy, share, getJSON, el, bytes, timeAgo, $, $$ };
})();
