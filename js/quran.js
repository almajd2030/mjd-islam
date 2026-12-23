/* المصحف: الفهرس، القارئ، البحث، التفسير */
const Q = (() => {
  let idx = null;
  const surahCache = {};
  let searchIndex = null;
  const TAfsirCache = {};
  const TAFSIRS = [
    { id: 16, name: 'الميسر' }, { id: 14, name: 'ابن كثير' },
    { id: 91, name: 'السعدي' }, { id: 90, name: 'القرطبي' }, { id: 15, name: 'الطبري' },
  ];

  async function load() {
    if (!idx) idx = await U.getJSON('data/surahs.json');
    return idx;
  }
  async function surah(n) {
    if (!surahCache[n]) surahCache[n] = await U.getJSON(`data/quran/${String(n).padStart(3, '0')}.json`);
    return surahCache[n];
  }
  const name = n => (idx && idx[n - 1] ? idx[n - 1].name : '');

  /* ---------- الرئيسية ---------- */
  async function home() {
    await load();
    const last = S.lastRead();
    const st = S.get();
    let t = null, nx = null;
    try {
      t = Prayer.times(new Date(), st.loc, st.method);
      nx = Prayer.next(t);
    } catch (e) {}
    const now = new Date();
    const cont = last ? `
      <div class="card" style="padding:12px 14px;margin-top:12px;display:flex;align-items:center;gap:12px" id="continue">
        <div class="iconbtn" style="background:var(--gold-soft);color:var(--gold)"><svg class="icon"><use href="#i-book"/></svg></div>
        <div class="grow">
          <div style="font-size:12px;color:var(--muted)">متابعة القراءة</div>
          <div style="font-weight:600">سورة ${U.esc(name(last.s))} — الآية ${U.ar(last.a)}</div>
        </div>
        <svg class="icon" style="color:var(--muted);width:18px"><use href="#i-fwd"/></svg>
      </div>` : '';
    const hero = `
      <div class="hero">
        <div class="h-top"><span class="h-date">${U.hijri(now)}</span><span>${U.weekday(now)} ${U.greg(now)}</span></div>
        ${nx ? `<div class="h-next"><span class="nm">${nx.name}</span><span class="tm">${Prayer.fmt(nx.at)}</span></div>
        <div class="h-cd">${U.cd(nx)} · ${U.esc(st.loc.name || '')}</div>` : ''}
        <div class="h-actions">
          <button class="btn gold" id="go-read"><svg class="icon" style="width:18px"><use href="#i-book"/></svg> اقرأ</button>
          <button class="btn" id="go-listen"><svg class="icon" style="width:18px"><use href="#i-play"/></svg> استمع</button>
          <button class="btn" id="go-qibla"><svg class="icon" style="width:18px"><use href="#i-compass"/></svg> القبلة</button>
        </div>
      </div>`;
    const list = idx.map(s => `
      <a class="surah-item" href="#/s/${s.n}">
        <div class="num">${U.ar(s.n)}</div>
        <div class="grow"><div class="nm">${U.esc(s.name)}</div><div class="mt">${s.type} · ${U.ar(s.count)} آية</div></div>
        <svg class="icon" style="width:18px;color:var(--muted)"><use href="#i-fwd"/></svg>
      </a>`).join('');
    U.$('#view').innerHTML = `<div class="fade-in">${hero}${cont}
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="q-search" placeholder="ابحث في القرآن الكريم" autocomplete="off"></div>
      <div class="sec-title">السور</div>
      <div class="surah-list">${list}</div></div>`;
    U.$('#continue') && (U.$('#continue').onclick = () => { location.hash = `#/s/${last.s}/${last.a}`; });
    U.$('#go-read').onclick = () => { location.hash = last ? `#/s/${last.s}/${last.a}` : '#/s/1'; };
    U.$('#go-listen').onclick = () => { location.hash = '#/listen'; };
    U.$('#go-qibla').onclick = () => { location.hash = '#/prayer?qibla'; };
    const inp = U.$('#q-search');
    inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) location.hash = '#/search/' + encodeURIComponent(inp.value.trim()); };
    window.__homeTick && clearInterval(window.__homeTick);
    window.__homeTick = setInterval(() => {
      const c = U.$('.h-cd'); if (!c) return clearInterval(window.__homeTick);
      try {
        const tt = Prayer.times(new Date(), S.get().loc, S.get().method);
        const n2 = Prayer.next(tt);
        c.textContent = `${U.cd(n2)} · ${S.get().loc.name || ''}`;
      } catch (e) {}
    }, 30000);
  }

  /* ---------- قارئ السورة ---------- */
  async function reader(n, ayah) {
    await load();
    const data = await surah(n);
    const meta = idx[n - 1];
    const rec = Media.currentReciter();
    const ayahs = data.ayahs.map(a => `
      <span class="ayah" data-n="${a.n}" id="a${a.n}">${U.esc(a.t)} <span class="an">${U.ar(a.n)}</span></span>`).join(' ');
    U.$('#view').innerHTML = `<div class="reader fade-in">
      <div class="surah-head">
        <div class="pill gold">${meta.type} · ${U.ar(meta.count)} آية</div>
        <h2>سورة ${U.esc(meta.name)}</h2>
        <div class="mt">${U.esc(meta.en)}</div>
      </div>
      ${n !== 1 && n !== 9 ? '<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ''}
      <div class="ayat" id="ayat">${ayahs}</div>
      <div class="surah-nav">
        <button class="btn ghost" id="prev-s" ${n <= 1 ? 'disabled' : ''}><svg class="icon" style="width:16px"><use href="#i-fwd"/></svg> السابقة</button>
        <button class="btn ghost" id="tafsir-all"><svg class="icon" style="width:16px"><use href="#i-scroll"/></svg> تفسير</button>
        <button class="btn ghost" id="next-s" ${n >= 114 ? 'disabled' : ''}>التالية <svg class="icon" style="width:16px"><use href="#i-back"/></svg></button>
      </div>
      <div id="tafsir-box"></div>
    </div>`;
    U.$('#prev-s').onclick = () => { location.hash = `#/s/${n - 1}`; };
    U.$('#next-s').onclick = () => { location.hash = `#/s/${n + 1}`; };
    U.$('#tafsir-all').onclick = () => showTafsirPicker(n);
    const ay = U.$('#ayat');
    ay.onclick = e => {
      const el = e.target.closest('.ayah'); if (!el) return;
      openAyahSheet(n, +el.dataset.n);
    };
    if (ayah) {
      const target = document.getElementById('a' + ayah);
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ block: 'center' });
          target.classList.add('mark');
          setTimeout(() => target.classList.remove('mark'), 2600);
        }, 60);
      }
    }
    // حفظ موضع القراءة عند التمرير
    let tick = 0;
    window.__readScroll && window.removeEventListener('scroll', window.__readScroll);
    window.__readScroll = () => {
      if (tick) return;
      tick = setTimeout(() => {
        tick = 0;
        const items = ay.querySelectorAll('.ayah');
        let best = null, bestD = 1e9;
        for (const it of items) {
          const r = it.getBoundingClientRect();
          const d = Math.abs(r.top - 120);
          if (d < bestD) { bestD = d; best = it; }
        }
        if (best) S.setLastRead({ s: n, a: +best.dataset.n, ts: Date.now() });
      }, 700);
    };
    window.addEventListener('scroll', window.__readScroll, { passive: true });
    S.setLastRead({ s: n, a: ayah || 1, ts: Date.now() });
  }

  function openAyahSheet(s, a) {
    const marked = S.isBookmarked(s, a);
    U.sheet(`<h3>سورة ${U.esc(name(s))} — الآية ${U.ar(a)}</h3>
      <button class="sheet-item" data-act="play"><svg class="icon"><use href="#i-play"/></svg> استمع لهذه الآية</button>
      <button class="sheet-item" data-act="tafsir"><svg class="icon"><use href="#i-scroll"/></svg> التفسير</button>
      <button class="sheet-item" data-act="en"><svg class="icon"><use href="#i-scroll"/></svg> الترجمة الإنجليزية</button>
      <button class="sheet-item" data-act="mark"><svg class="icon"><use href="#i-mark"/></svg> ${marked ? 'إزالة العلامة' : 'حفظ علامة'}</button>
      <button class="sheet-item" data-act="copy"><svg class="icon"><use href="#i-copy"/></svg> نسخ الآية</button>
      <button class="sheet-item" data-act="share"><svg class="icon"><use href="#i-share"/></svg> مشاركة</button>
      <button class="sheet-item" data-act="tasmee3"><svg class="icon"><use href="#i-mic"/></svg> تسميع من هنا</button>`);
    U.$('#sheet-body').onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      U.closeSheet();
      if (act === 'play') Media.playAyah(s, a);
      if (act === 'tafsir') showTafsir(s, a);
      if (act === 'en') showTranslation(s, a);
      if (act === 'mark') { const on = S.toggleBookmark(s, a); U.toast(on ? 'اتحفظت العلامة' : 'اتشالت العلامة'); }
      if (act === 'copy') { const d = await surah(s); U.copy(ayahText(d, a)); }
      if (act === 'share') { const d = await surah(s); U.share(`سورة ${name(s)} — الآية ${a}`, `${ayahText(d, a)}\n\n[سورة ${name(s)}: ${a}]`); }
      if (act === 'tasmee3') location.hash = `#/tasmee3/${s}/${a}`;
    };
  }
  function ayahText(d, a) {
    const x = d.ayahs.find(y => y.n === a);
    return x ? x.t : '';
  }

  /* ---------- التفسير ---------- */
  function strip(html) {
    return String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  async function fetchTafsir(s, a, id) {
    const key = `${id}:${s}:${a}`;
    if (TAfsirCache[key]) return TAfsirCache[key];
    const r = await fetch(`https://api.quran.com/api/v4/tafsirs/${id}/by_ayah/${s}:${a}`);
    if (!r.ok) throw new Error('tafsir ' + r.status);
    const j = await r.json();
    const txt = strip(j.tafsir && j.tafsir.text);
    TAfsirCache[key] = txt;
    return txt;
  }
  const TR_CACHE = {};
  async function showTranslation(s, a) {
    const key = s + ':' + a;
    U.sheet(`<h3>${U.esc(name(s))}: ${U.ar(a)} — الترجمة الإنجليزية</h3><div id="tr"><div class="spinner"></div></div>`);
    try {
      let txt = TR_CACHE[key];
      if (!txt) {
        const r = await fetch(`https://api.alquran.cloud/v1/ayah/${s}:${a}/en.sahih`);
        const j = await r.json();
        txt = (j.data && j.data.text) || '';
        TR_CACHE[key] = txt;
      }
      U.$('#tr').innerHTML = `<div class="tafsir" style="margin:0;direction:ltr;text-align:left;font-family:Cairo,sans-serif;font-size:15px;line-height:1.9">${U.esc(txt)}</div>
        <p class="small muted" style="margin:10px 4px 0">Saheeh International — عبر alquran.cloud</p>`;
    } catch (e) {
      U.$('#tr').innerHTML = `<div class="note warn">الترجمة محتاجة إنترنت.</div>`;
    }
  }

  function showTafsirPicker(s) {
    U.sheet(`<h3>تفسير سورة ${U.esc(name(s))}</h3><p class="small muted" style="margin:0 6px 10px">يُفتح تفسير الآية اللي تختارها من القائمة.</p>
      ${TAFSIRS.map(t => `<button class="sheet-item" data-t="${t.id}"><svg class="icon"><use href="#i-scroll"/></svg> ${t.name}</button>`).join('')}`);
    U.$('#sheet-body').onclick = e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      S.set({ tafsir: +b.dataset.t });
      U.closeSheet();
      U.toast('افتح أي آية تختار تفسيرها');
    };
  }
  async function showTafsir(s, a) {
    const id = S.get().tafsir || 16;
    const tname = (TAFSIRS.find(t => t.id === id) || TAFSIRS[0]).name;
    U.sheet(`<h3>تفسير ${tname} — ${U.esc(name(s))}: ${U.ar(a)}</h3><div id="tf"><div class="spinner"></div></div>`);
    try {
      const txt = await fetchTafsir(s, a, id);
      U.$('#tf').innerHTML = `<div class="tafsir" style="margin:0">${U.esc(txt).replace(/\n/g, '<br>')}</div>
        <p class="small muted" style="margin:10px 4px 0">المصدر: Quran.com — ${tname}</p>`;
    } catch (e) {
      U.$('#tf').innerHTML = `<div class="note warn">التفسير محتاج إنترنت. جرّب تاني وإنت متصل.</div>`;
    }
  }

  /* ---------- البحث ---------- */
  async function buildSearchIndex(onProgress) {
    if (searchIndex) return searchIndex;
    await load();
    const arr = [];
    for (let i = 1; i <= 114; i++) {
      const d = await surah(i);
      for (const a of d.ayahs) arr.push({ s: i, a: a.n, t: a.t, n: U.norm(a.t) });
      if (onProgress) onProgress(i / 114);
    }
    searchIndex = arr;
    return arr;
  }
  async function search(q) {
    const v = U.norm(q);
    if (!v) return [];
    const arr = await buildSearchIndex();
    const parts = v.split(' ').filter(Boolean);
    const res = [];
    for (const x of arr) {
      let ok = true;
      for (const p of parts) if (x.n.indexOf(p) < 0) { ok = false; break; }
      if (ok) { res.push(x); if (res.length >= 200) break; }
    }
    return res;
  }
  async function searchView(q) {
    U.$('#view').innerHTML = `<div class="fade-in"><div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="q-search2" value="${U.esc(q)}"></div>
      <div id="sres"><div class="spinner"></div><p class="center small muted">بيدوّر في المصحف كله… أول مرة بيحمّل النص كامل.</p></div></div>`;
    U.$('#q-search2').onkeydown = e => { if (e.key === 'Enter') location.hash = '#/search/' + encodeURIComponent(e.target.value.trim()); };
    const res = await search(q);
    const box = U.$('#sres');
    if (!res.length) { box.innerHTML = `<div class="empty">مفيش نتائج لـ «${U.esc(q)}»</div>`; return; }
    box.innerHTML = `<div class="sec-title">${U.ar(res.length)} نتيجة</div>` + res.slice(0, 100).map(r => {
      const txt = r.t.length > 150 ? r.t.slice(0, 150) + '…' : r.t;
      return `<a class="card" style="display:block;padding:12px 14px;margin-bottom:8px" href="#/s/${r.s}/${r.a}">
        <div class="small" style="color:var(--gold);font-weight:700">${U.esc(name(r.s))} · ${U.ar(r.a)}</div>
        <div style="font-family:'AmiriQuran',serif;font-size:19px;line-height:1.9;margin-top:4px">${U.esc(txt)}</div></a>`;
    }).join('');
  }

  /* ---------- تحميل المصحف للأوفلاين ---------- */
  async function downloadAll(onProgress) {
    await load();
    let done = 0;
    for (let i = 1; i <= 114; i++) {
      await surah(i);
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        try { await fetch(`data/quran/${String(i).padStart(3, '0')}.json`); } catch (e) {}
      }
      done++;
      onProgress && onProgress(done / 114);
    }
  }

  return { load, surah, name, home, reader, searchView, search, showTafsir, downloadAll, TAFSIRS, ayahText };
})();
