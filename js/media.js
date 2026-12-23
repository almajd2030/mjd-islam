/* المشغّل والتلاوات والإذاعات والتسميع */
const Media = (() => {
  const audio = () => document.getElementById('audio');
  let reciters = null;
  let current = null;      // {type, title, sub, url, surah, reciter}
  let radios = null;

  async function loadReciters() {
    if (!reciters) reciters = await U.getJSON('data/reciters.json');
    return reciters;
  }
  function currentReciter() {
    const st = S.get();
    if (!reciters) return { id: null, name: 'مشاري راشد العفاسي', moshaf: null };
    let r = reciters.find(x => x.id === st.reciterId);
    if (!r) r = reciters.find(x => x.name.indexOf('مشاري') >= 0) || reciters[0];
    let m = r.moshaf.find(x => x.id === st.moshafId) || r.moshaf.find(x => x.total === 114) || r.moshaf[0];
    return { id: r.id, name: r.name, moshaf: m };
  }
  function surahUrl(n) {
    const r = currentReciter();
    const m = r.moshaf;
    if (!m) return '';
    return m.server + String(n).padStart(3, '0') + '.mp3';
  }
  const AYAH_FOLDERS = {
    'مشاري راشد العفاسي': 'Alafasy_128kbps',
    'محمود خليل الحصري': 'Husary_128kbps',
    'محمد صديق المنشاوي': 'Minshawy_Murattal_128kbps',
    'عبد الباسط عبد الصمد': 'Abdul_Basit_Murattal_192kbps',
    'عبد الرحمن السديس': 'Abdurrahmaan_As-Sudais_192kbps',
    'سعود الشريم': 'Saood_ash-Shuraym_128kbps',
    'ماهر المعيقلي': 'MaherAlMuaiqly128kbps',
    'أحمد بن علي العجمي': 'ahmed_ibn_ali_al_ajamy_128kbps',
    'أبو بكر الشاطري': 'Abu_Bakr_Ash-Shaatree_128kbps',
    'سعد الغامدي': 'Ghamadi_40kbps',
    'ياسر الدوسري': 'Yasser_Ad-Dussary_128kbps',
    'خالد الجليل': 'Khaled_Al_Jaleel_128kbps',
  };
  function ayahUrl(s, a) {
    const nm = currentReciter().name;
    const f = AYAH_FOLDERS[nm] || 'Husary_128kbps';
    return `https://everyayah.com/data/${f}/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
  }

  /* ---------- المشغّل ---------- */
  function setBar(title, sub) {
    document.getElementById('playerbar').classList.add('on');
    document.getElementById('pl-t1').textContent = title;
    document.getElementById('pl-t2').textContent = sub;
  }
  function icon(id) { document.querySelector('#pl-toggle use').setAttribute('href', '#i-' + id); }
  function play(item) {
    const a = audio();
    current = item;
    a.src = item.url;
    a.play().catch(() => U.toast('مش قادر يشغّل — جرّب تاني'));
    setBar(item.title, item.sub);
    icon('pause');
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist: item.sub, album: 'الإسلام مع محمود أبو المجد' });
        navigator.mediaSession.setActionHandler('play', () => a.play());
        navigator.mediaSession.setActionHandler('pause', () => a.pause());
      } catch (e) {}
    }
  }
  function toggle() {
    const a = audio();
    if (!current) return;
    if (a.paused) { a.play(); icon('pause'); } else { a.pause(); icon('play'); }
  }
  function stop() {
    const a = audio(); a.pause(); a.removeAttribute('src'); a.load();
    current = null;
    document.getElementById('playerbar').classList.remove('on');
  }
  function bind() {
    const a = audio();
    a.addEventListener('timeupdate', () => {
      const bar = document.getElementById('pl-bar');
      if (a.duration) bar.style.width = (a.currentTime / a.duration * 100) + '%';
    });
    a.addEventListener('ended', () => {
      icon('play');
      if (current && current.type === 'surah' && current.surah < 114) playSurah(current.surah + 1);
    });
    a.addEventListener('pause', () => icon('play'));
    a.addEventListener('play', () => icon('pause'));
    document.getElementById('pl-toggle').onclick = toggle;
    document.getElementById('pl-close').onclick = stop;
  }

  function playSurah(n) {
    const r = currentReciter();
    play({ type: 'surah', surah: n, reciter: r.name, url: surahUrl(n), title: `سورة ${Q.name(n)}`, sub: `${r.name}${r.moshaf ? ' · ' + r.moshaf.name : ''}` });
  }
  function playAyah(s, a) {
    play({ type: 'ayah', surah: s, url: ayahUrl(s, a), title: `سورة ${Q.name(s)} — ${a}`, sub: currentReciter().name + ' (آية)' });
  }
  function playRadio(r) {
    play({ type: 'radio', url: r.url, title: r.name, sub: 'بث مباشر' });
  }

  /* ---------- الاستماع ---------- */
  async function listenHome() {
    await loadReciters();
    const r = currentReciter();
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="card" style="padding:14px;display:flex;gap:12px;align-items:center">
        <div class="iconbtn" style="background:var(--green);color:#fff"><svg class="icon"><use href="#i-play"/></svg></div>
        <div class="grow"><div style="font-size:12px;color:var(--muted)">القارئ الحالي</div>
          <div style="font-weight:700">${U.esc(r.name)}</div>
          <div class="small muted">${U.esc(r.moshaf ? r.moshaf.name : '')}</div></div>
        <a class="btn ghost" href="#/listen/${r.id}">السور</a>
      </div>
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="r-search" placeholder="ابحث عن قارئ" autocomplete="off"></div>
      <div class="sec-title">${U.ar(reciters.length)} قارئًا</div>
      <div id="rlist">${reciters.map(x => `<a class="book" href="#/listen/${x.id}" data-n="${U.esc(U.norm(x.name))}">
        <div class="ic"><svg class="icon"><use href="#i-mic"/></svg></div>
        <div class="grow"><div class="nm">${U.esc(x.name)}</div>
        <div class="mt">${U.esc(x.moshaf.map(m => m.name).join(' · ').slice(0, 70))}</div></div>
        ${x.id === r.id ? '<span class="pill">الحالي</span>' : ''}
      </a>`).join('')}</div>
    </div>`;
    const inp = U.$('#r-search');
    inp.oninput = () => {
      const v = U.norm(inp.value);
      U.$$('#rlist .book').forEach(el => { el.style.display = !v || el.dataset.n.indexOf(v) >= 0 ? '' : 'none'; });
    };
  }

  async function reciterView(id) {
    await loadReciters();
    const r = reciters.find(x => x.id === +id);
    if (!r) { location.hash = '#/listen'; return; }
    const cur = currentReciter();
    const m = r.moshaf.find(x => x.id === cur.moshaf.id) || r.moshaf[0];
    const list = m.list && m.list.length ? m.list : Array.from({ length: 114 }, (_, i) => i + 1);
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="surah-head"><h2>${U.esc(r.name)}</h2><div class="mt">${U.esc(m.name)}</div></div>
      <div class="row" style="gap:8px;margin:10px 0">
        <button class="btn" id="play-first" style="flex:1"><svg class="icon" style="width:17px"><use href="#i-play"/></svg> شغّل من الفاتحة</button>
        <button class="btn ghost" id="use-this">اختيار القارئ</button>
      </div>
      <p class="small muted" style="margin:0 4px 8px">دوس على السورة تشغّلها، والأيقونة عشان تنزّلها للاستماع أوفلاين.</p>
      <div class="grid3">${list.map(n => `<div class="tile" data-s="${n}" style="position:relative">
        <span style="font-size:13px">${U.esc(Q.name(n))}</span>
        <span class="small muted">${U.ar(n)}</span>
        <button data-dl="${n}" style="position:absolute;top:4px;left:4px;padding:3px"><svg class="icon" style="width:15px;color:var(--muted)"><use href="#i-dl"/></svg></button>
      </div>`).join('')}</div>
    </div>`;
    const useBtn = U.$('#use-this');
    useBtn.onclick = () => { S.set({ reciterId: r.id, moshafId: m.id }); U.toast('اتختار القارئ'); reciterView(id); };
    U.$('#play-first').onclick = () => { S.set({ reciterId: r.id, moshafId: m.id }); playSurah(1); };
    U.$('#view').addEventListener('click', async e => {
      const dl = e.target.closest('[data-dl]');
      const tile = e.target.closest('[data-s]');
      if (dl) { e.stopPropagation(); downloadSurah(+dl.dataset.dl); return; }
      if (tile) {
        S.set({ reciterId: r.id, moshafId: m.id });
        playSurah(+tile.dataset.s);
        const off = U.$('#playerbar').getBoundingClientRect();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  /* ---------- التحميل للأوفلاين ---------- */
  async function downloadSurah(n) {
    const url = surahUrl(n);
    const key = `s${n}`;
    const dl = S.downloads();
    if (dl[key]) { U.toast('السورة محمّلة بالفعل'); return; }
    U.toast(`بنزّل سورة ${Q.name(n)}…`);
    try {
      const res = await fetch(url, { mode: 'no-cors' });
      const cache = await caches.open('audio-v1');
      await cache.put(url, res.clone());
      dl[key] = Date.now();
      S.setDownloads(dl);
      U.toast(`سورة ${Q.name(n)} اتحمّلت — تشتغل أوفلاين`);
    } catch (e) {
      U.toast('التحميل فشل — جرّب وإنت متصل');
    }
  }

  /* ---------- الإذاعات ---------- */
  async function radioHome() {
    if (!radios) radios = await U.getJSON('data/radios.json');
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="search"><svg class="icon"><use href="#i-search"/></svg><input id="rad-search" placeholder="ابحث في الإذاعات" autocomplete="off"></div>
      <div class="sec-title">${U.ar(radios.length)} إذاعة</div>
      <div id="radlist">${radios.map((r, i) => `<button class="book" data-i="${i}" style="width:100%;text-align:right" data-n="${U.esc(U.norm(r.name))}">
        <div class="ic"><svg class="icon"><use href="#i-radio"/></svg></div>
        <div class="grow"><div class="nm">${U.esc(r.name)}</div><div class="mt">بث مباشر</div></div>
        <svg class="icon" style="width:18px;color:var(--muted)"><use href="#i-play"/></svg>
      </button>`).join('')}</div>
      <p class="small muted center" style="margin-top:12px">الإذاعات من mp3quran.net — البث يحتاج إنترنت</p>
    </div>`;
    const inp = U.$('#rad-search');
    inp.oninput = () => {
      const v = U.norm(inp.value);
      U.$$('#radlist .book').forEach(el => { el.style.display = !v || el.dataset.n.indexOf(v) >= 0 ? '' : 'none'; });
    };
    U.$('#radlist').onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      playRadio(radios[+b.dataset.i]);
    };
  }

  return {
    loadReciters, currentReciter, playSurah, playAyah, playRadio, toggle, stop, bind,
    listenHome, reciterView, radioHome, downloadSurah, audio, surahUrl,
  };
})();
