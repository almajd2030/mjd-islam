/* الأذكار والأدعية والسبحة */
const A = (() => {
  let data = null;
  async function load() {
    if (!data) data = await U.getJSON('data/adhkar.json');
    return data;
  }
  const SHORT = {
    'أذكار الصباح والمساء': 'الصباح والمساء',
    'أذكار الاستيقاظ من النوم': 'الاستيقاظ',
  };

  async function home() {
    await load();
    const cats = data.categories;
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="grid2" style="margin-bottom:12px">
        <a class="tile" href="#/tasbih"><svg class="icon"><use href="#i-beads"/></svg>السبحة الإلكترونية</a>
        <a class="tile" href="#/adhkar/0"><svg class="icon"><use href="#i-sun"/></svg>أذكار الصباح والمساء</a>
      </div>
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="a-search" placeholder="ابحث في الأذكار" autocomplete="off"></div>
      <div class="sec-title">الأذكار والأدعية</div>
      <div class="cats" id="cats">${cats.map((c, i) => `
        <a class="cat" href="#/adhkar/${i}" data-t="${U.esc(U.norm(c.title))}">
          <span>${U.esc(SHORT[c.title] || c.title)}</span>
          <span class="n">${U.ar(c.items.length)} ذكر</span>
        </a>`).join('')}</div>
      <p class="small muted center" style="margin-top:14px">المصدر: ${U.esc(data.source)}</p>
    </div>`;
    const inp = U.$('#a-search');
    inp.oninput = () => {
      const v = U.norm(inp.value);
      U.$$('#cats .cat').forEach(el => {
        el.style.display = !v || el.dataset.t.indexOf(v) >= 0 ? '' : 'none';
      });
    };
  }

  async function category(i) {
    await load();
    const c = data.categories[i];
    if (!c) { location.hash = '#/adhkar'; return; }
    const done = S.adhkarDone();
    const prog = done[i] || {};
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="row" style="margin-bottom:10px">
        <div class="grow"><h2 style="margin:0;font-size:20px">${U.esc(c.title)}</h2>
        <div class="small muted">${U.ar(c.items.length)} ذكر · دوس على العداد لما تخلص</div></div>
        <button class="iconbtn" id="reset-cat" title="تصفير"><svg class="icon"><use href="#i-close"/></svg></button>
      </div>
      <div id="items">${c.items.map((it, j) => {
        const n = prog[j] || 0;
        const full = n >= it.c;
        return `<div class="dhikr" data-j="${j}">
          <div class="tx">${U.esc(it.t)}</div>
          <div class="ft">
            <button class="counter ${full ? 'done' : ''}" data-j="${j}">
              ${full ? '<svg class="icon" style="width:15px"><use href="#i-check"/></svg> تم' : `التكرار ${U.ar(Math.max(0, it.c - n))}`}
            </button>
            <span class="small muted">${it.c > 1 ? `× ${U.ar(it.c)}` : ''}</span>
            <div class="grow"></div>
            <button class="iconbtn" data-copy="${j}" style="width:34px;height:34px"><svg class="icon" style="width:17px"><use href="#i-copy"/></svg></button>
            <button class="iconbtn" data-share="${j}" style="width:34px;height:34px"><svg class="icon" style="width:17px"><use href="#i-share"/></svg></button>
          </div>
        </div>`;
      }).join('')}</div>
      <p class="small muted center">المصدر: ${U.esc(data.source)}</p>
    </div>`;
    U.$('#reset-cat').onclick = () => {
      const d = S.adhkarDone(); delete d[i]; S.setAdhkarDone(d); category(i);
    };
    U.$('#items').onclick = e => {
      const cp = e.target.closest('[data-copy]'), sh = e.target.closest('[data-share]'), ct = e.target.closest('.counter');
      if (cp) { U.copy(c.items[+cp.dataset.copy].t); return; }
      if (sh) { const it = c.items[+sh.dataset.share]; U.share('ذكر', it.t); return; }
      if (ct) {
        const j = +ct.dataset.j, it = c.items[j];
        const d = S.adhkarDone(); d[i] = d[i] || {};
        d[i][j] = (d[i][j] || 0) + 1;
        S.setAdhkarDone(d);
        if (navigator.vibrate) navigator.vibrate(12);
        if (d[i][j] >= it.c) { U.toast('تم بحمد الله'); }
        // تحديث العداد في مكانه
        const full = d[i][j] >= it.c;
        ct.className = 'counter' + (full ? ' done' : '');
        ct.innerHTML = full ? '<svg class="icon" style="width:15px"><use href="#i-check"/></svg> تم' : `التكرار ${U.ar(Math.max(0, it.c - d[i][j]))}`;
      }
    };
  }

  /* السبحة */
  const PRESETS = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'لا حول ولا قوة إلا بالله', 'أستغفر الله'];
  let tapCount = 0, preset = 0, target = 33;
  function tasbih() {
    tapCount = S.tasbih();
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="tabs" id="presets">${PRESETS.map((p, i) => `<button data-p="${i}" class="${i === preset ? 'on' : ''}">${p}</button>`).join('')}</div>
      <div class="tasbih-num" id="tnum">${U.ar(tapCount)}</div>
      <div class="tasbih-tap" id="tap">دوس للتسبيح</div>
      <div class="row" style="justify-content:center;gap:10px">
        <button class="btn ghost" id="reset">تصفير</button>
        <select id="target">${[33, 34, 100, 1000].map(n => `<option value="${n}" ${n === target ? 'selected' : ''}>الهدف ${U.ar(n)}</option>`).join('')}</select>
      </div>
      <p class="small muted center" style="margin-top:16px">بتتحفظ لوحدها على جهازك</p>
    </div>`;
    U.$('#tap').onclick = () => {
      tapCount++; S.setTasbih(tapCount);
      U.$('#tnum').textContent = U.ar(tapCount);
      if (navigator.vibrate) navigator.vibrate(10);
      if (tapCount % target === 0) { U.toast(`خلصت ${U.ar(target)} — تقبل الله`); if (navigator.vibrate) navigator.vibrate([30, 40, 30]); }
    };
    U.$('#reset').onclick = () => { tapCount = 0; S.setTasbih(0); U.$('#tnum').textContent = '٠'; };
    U.$('#target').onchange = e => { target = +e.target.value; };
    U.$('#presets').onclick = e => {
      const b = e.target.closest('[data-p]'); if (!b) return;
      preset = +b.dataset.p;
      U.$$('#presets button').forEach(x => x.classList.toggle('on', x === b));
    };
  }

  return { home, category, tasbih };
})();
