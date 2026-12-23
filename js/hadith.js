/* الأحاديث النبوية — 17 كتابًا */
const H = (() => {
  let cat = null;
  const books = {};
  async function load() {
    if (!cat) cat = await U.getJSON('data/hadith.json');
    return cat;
  }
  async function book(key) {
    if (books[key]) return books[key];
    await load();
    const meta = cat.find(b => b.key === key);
    if (!meta) throw new Error('book');
    const r = await fetch(meta.url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    books[key] = { meta, data: j };
    return books[key];
  }
  const total = () => (cat ? cat.reduce((a, b) => a + b.count, 0) : 0);

  async function home() {
    await load();
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="card" style="padding:14px;margin-bottom:12px;display:flex;gap:12px;align-items:center">
        <div class="iconbtn" style="background:var(--gold-soft);color:var(--gold)"><svg class="icon"><use href="#i-scroll"/></svg></div>
        <div><div style="font-weight:700">${U.ar(total())} حديث</div>
        <div class="small muted">في ${U.ar(cat.length)} كتابًا من كتب السنة</div></div>
      </div>
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="h-search" placeholder="ابحث في الأحاديث المحمّلة" autocomplete="off"></div>
      <div id="hres"></div>
      <div class="sec-title">الكتب</div>
      ${cat.map(b => `<a class="book" href="#/hadith/${b.key}">
        <div class="ic"><svg class="icon"><use href="#i-scroll"/></svg></div>
        <div class="grow"><div class="nm">${U.esc(b.title)}</div><div class="mt">${U.esc(b.author)} · ${U.ar(b.count)} حديث</div></div>
        <svg class="icon" style="width:18px;color:var(--muted)"><use href="#i-fwd"/></svg>
      </a>`).join('')}
      <p class="small muted center" style="margin-top:12px">المصدر: مشروع hadith-json المفتوح — النصوص منقولة كما هي بأرقامها</p>
    </div>`;
    const inp = U.$('#h-search');
    inp.onkeydown = async e => {
      if (e.key !== 'Enter') return;
      const v = U.norm(inp.value);
      if (!v) return;
      const box = U.$('#hres');
      const loaded = Object.keys(books);
      if (!loaded.length) { box.innerHTML = `<div class="note">افتح كتاب الأول عشان البحث يشتغل فيه، أو نزّل الكتب.</div>`; return; }
      box.innerHTML = '<div class="spinner"></div>';
      const out = [];
      for (const k of loaded) {
        const { meta, data } = books[k];
        for (const h of data.hadiths) {
          if (U.norm(h.arabic).indexOf(v) >= 0) { out.push({ k, meta, h }); if (out.length > 60) break; }
        }
        if (out.length > 60) break;
      }
      box.innerHTML = out.length ? `<div class="sec-title">${U.ar(out.length)} نتيجة</div>` + out.slice(0, 40).map(o => `
        <div class="hadith"><div class="no">${U.esc(o.meta.title)} · حديث ${U.ar(o.h.idInBook)}</div>
        <div class="tx">${U.esc(o.h.arabic.slice(0, 400))}${o.h.arabic.length > 400 ? '…' : ''}</div></div>`).join('')
        : `<div class="empty">مفيش نتائج في الكتب المحمّلة</div>`;
    };
  }

  async function bookView(key) {
    await load();
    const meta = cat.find(b => b.key === key);
    if (!meta) { location.hash = '#/hadith'; return; }
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="surah-head"><h2>${U.esc(meta.title)}</h2><div class="mt">${U.esc(meta.author)} · ${U.ar(meta.count)} حديث</div></div>
      <div class="row" style="margin:12px 0 6px">
        <a class="btn" style="flex:1" href="#/hadith/${key}/0"><svg class="icon" style="width:17px"><use href="#i-book"/></svg> اقرأ من الأول</a>
        <button class="btn ghost" id="dl-book"><svg class="icon" style="width:17px"><use href="#i-dl"/></svg> تحميل للأوفلاين</button>
      </div>
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="bq" placeholder="ابحث داخل ${U.esc(meta.title)}"></div>
      <div id="bsearch"></div>
      <div class="sec-title">الأبواب</div>
      <div class="listcard">${meta.chapters.map(c => `<a class="chap" href="#/hadith/${key}/${c.id}">
        <div class="n">${U.ar(c.id)}</div><div class="grow">${U.esc(c.title)}</div>
        <svg class="icon" style="width:16px;color:var(--muted)"><use href="#i-fwd"/></svg></a>`).join('')}</div>
    </div>`;
    U.$('#dl-book').onclick = async e => {
      const b = e.currentTarget;
      b.disabled = true; b.innerHTML = 'بنزّل…';
      try { await book(key); b.innerHTML = '✓ محمّل'; U.toast('الكتاب اتحمّل وبقى يفتح أوفلاين'); }
      catch (err) { b.disabled = false; b.innerHTML = 'تحميل للأوفلاين'; U.toast('التحميل فشل — جرّب وإنت متصل'); }
    };
    const inp = U.$('#bq');
    inp.onkeydown = async e => {
      if (e.key !== 'Enter') return;
      const v = U.norm(inp.value); if (!v) return;
      const box = U.$('#bsearch');
      box.innerHTML = '<div class="spinner"></div>';
      try {
        const { data } = await book(key);
        const out = data.hadiths.filter(h => U.norm(h.arabic).indexOf(v) >= 0).slice(0, 50);
        box.innerHTML = out.length ? `<div class="sec-title">${U.ar(out.length)} نتيجة</div>` + out.map(h => `
          <div class="hadith"><div class="no">حديث ${U.ar(h.idInBook)}</div><div class="tx">${U.esc(h.arabic)}</div>
          <div class="ft" style="margin-top:8px;display:flex;gap:8px">
            <button class="iconbtn" data-cp="${h.idInBook}" style="width:34px;height:34px"><svg class="icon" style="width:16px"><use href="#i-copy"/></svg></button>
            <button class="iconbtn" data-sh="${h.idInBook}" style="width:34px;height:34px"><svg class="icon" style="width:16px"><use href="#i-share"/></svg></button>
          </div></div>`).join('') : `<div class="empty">مفيش نتائج</div>`;
        box.onclick = ev => {
          const c = ev.target.closest('[data-cp]'), s = ev.target.closest('[data-sh]');
          const h = out.find(x => x.idInBook === +((c || s).dataset.cp || (c || s).dataset.sh));
          if (!h) return;
          const txt = `${h.arabic}\n\n[${meta.title} — حديث ${h.idInBook}]`;
          if (c) U.copy(txt); else U.share(meta.title, txt);
        };
      } catch (err) {
        box.innerHTML = `<div class="note warn">محتاج إنترنت أول مرة عشان يحمّل الكتاب.</div>`;
      }
    };
  }

  async function chapterView(key, chapterId) {
    await load();
    const meta = cat.find(b => b.key === key);
    const chTitle = chapterId === '0' ? 'من أول الكتاب' : (meta.chapters.find(c => c.id === +chapterId) || {}).title || '';
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="surah-head"><h2 style="font-size:20px">${U.esc(meta.title)}</h2><div class="mt">${U.esc(chTitle)}</div></div>
      <div id="hs"><div class="spinner"></div><p class="center small muted">بيحمّل الكتاب أول مرة…</p></div></div>`;
    let data;
    try { data = (await book(key)).data; }
    catch (e) {
      U.$('#hs').innerHTML = `<div class="note warn">مش قادر أحمّل الكتاب. محتاج إنترنت أول مرة، وبعدها يشتغل أوفلاين.</div>`;
      return;
    }
    let list = chapterId === '0' ? data.hadiths : data.hadiths.filter(h => h.chapterId === +chapterId);
    if (!list.length) { U.$('#hs').innerHTML = `<div class="empty">مفيش أحاديث في الباب ده</div>`; return; }
    let shown = 0;
    const PAGE = 15;
    function render() {
      const part = list.slice(shown, shown + PAGE);
      const html = part.map(h => `<div class="hadith" data-id="${h.idInBook}">
        <div class="no">${U.esc(meta.title)} · حديث ${U.ar(h.idInBook)}</div>
        <div class="tx">${U.esc(h.arabic)}</div>
        <div style="display:flex;gap:8px;margin-top:9px">
          <button class="iconbtn" data-cp="${h.idInBook}" style="width:34px;height:34px"><svg class="icon" style="width:16px"><use href="#i-copy"/></svg></button>
          <button class="iconbtn" data-sh="${h.idInBook}" style="width:34px;height:34px"><svg class="icon" style="width:16px"><use href="#i-share"/></svg></button>
        </div></div>`).join('');
      const more = shown + PAGE < list.length ? `<button class="btn ghost" id="more" style="width:100%;margin:6px 0 14px">اعرض المزيد (${U.ar(list.length - shown - PAGE)} باقي)</button>` : `<p class="small muted center">آخر الباب</p>`;
      U.$('#hs').innerHTML = `<p class="small muted" style="margin:0 4px 8px">${U.ar(list.length)} حديث في ${U.esc(chTitle)}</p>` + html + more;
      shown += part.length;
      const m = U.$('#more'); if (m) m.onclick = render;
    }
    render();
    U.$('#hs').addEventListener('click', e => {
      const c = e.target.closest('[data-cp]'), s = e.target.closest('[data-sh]');
      if (!c && !s) return;
      const id = +(c || s).dataset.cp || +(c || s).dataset.sh;
      const h = list.find(x => x.idInBook === id); if (!h) return;
      const txt = `${h.arabic}\n\n[${meta.title} — حديث ${h.idInBook}]`;
      if (c) U.copy(txt); else U.share(meta.title, txt);
    });
  }

  return { home, bookView, chapterView, load };
})();
