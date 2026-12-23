/* الراوتر والشاشات العامة: الصلاة، القبلة، المزيد، الإعدادات، التسميع */
const App = (() => {
  const TITLES = {
    '': 'الإسلام مع محمود أبو المجد', '/': 'الإسلام مع محمود أبو المجد',
    '/prayer': 'مواقيت الصلاة', '/adhkar': 'الأذكار والأدعية', '/hadith': 'الحديث النبوي',
    '/listen': 'الاستماع للقرآن', '/radio': 'إذاعات القرآن', '/more': 'المزيد',
    '/settings': 'الإعدادات', '/tasbih': 'السبحة', '/tasmee3': 'تسميع القرآن',
  };

  function setTitle(t) {
    document.getElementById('tb-title').textContent = t;
    document.title = t === TITLES[''] ? t : `${t} — الإسلام مع محمود أبو المجد`;
  }

  async function route() {
    const hash = location.hash.replace(/^#/, '') || '/';
    const [pathRaw, query] = hash.split('?');
    const parts = pathRaw.split('/').filter(Boolean);
    const p = '/' + parts.join('/');
    const back = document.getElementById('btn-back');
    const tab = document.getElementById('tabbar');
    window.scrollTo(0, 0);
    U.closeSheet();
    window.__readScroll && window.removeEventListener('scroll', window.__readScroll);
    window.__homeTick && clearInterval(window.__homeTick);

    // عناوين وأزرار
    let title = TITLES[p] || '';
    if (parts[0] === 's') title = 'المصحف';
    if (parts[0] === 'search') title = 'بحث في القرآن';
    if (parts[0] === 'adhkar' && parts[1] != null) title = 'الأذكار';
    if (parts[0] === 'hadith' && parts[1]) title = 'الحديث';
    if (parts[0] === 'listen' && parts[1]) title = 'قارئ';
    if (parts[0] === 'tasmee3') title = 'تسميع القرآن';
    setTitle(title || 'الإسلام مع محمود أبو المجد');
    const root = parts.length === 0 || p === '/more';
    back.hidden = root || p === '/';
    back.onclick = () => history.back();
    const hideNav = parts[0] === 's' || parts[0] === 'search' || parts[0] === 'settings' || parts[0] === 'tasmee3';
    tab.hidden = hideNav;
    document.getElementById('view').classList.toggle('no-nav', hideNav);
    // التبويب النشط
    const active = { '': 'quran', prayer: 'prayer', adhkar: 'adhkar', hadith: 'hadith', more: 'more' }[parts[0] || ''] || '';
    U.$$('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === active));

    try {
      if (!parts.length) return await Q.home();
      switch (parts[0]) {
        case 's': return await Q.reader(+parts[1], parts[2] ? +parts[2] : null);
        case 'search': return await Q.searchView(decodeURIComponent(parts[1] || ''));
        case 'listen':
          return parts[1] ? await Media.reciterView(parts[1]) : await Media.listenHome();
        case 'radio': return await Media.radioHome();
        case 'prayer': return await prayerView(query === 'qibla');
        case 'adhkar': return parts[1] != null ? await A.category(+parts[1]) : await A.home();
        case 'tasbih': return A.tasbih();
        case 'hadith':
          if (!parts[1]) return await H.home();
          if (!parts[2]) return await H.bookView(parts[1]);
          return await H.chapterView(parts[1], parts[2]);
        case 'more': return moreView();
        case 'settings': return settingsView();
        case 'tasmee3': return tasmee3View(parts[1] ? +parts[1] : null, parts[2] ? +parts[2] : null);
        default: return await Q.home();
      }
    } catch (e) {
      document.getElementById('view').innerHTML = `<div class="empty">حصلت مشكلة في فتح الصفحة.<br><span class="small">${U.esc(e.message)}</span>
        <div style="margin-top:14px"><a class="btn" href="#/">الرئيسية</a></div></div>`;
    }
  }

  /* ---------- الصلاة ---------- */
  const CITIES = [
    ['طنطا', 30.7885, 31.0019], ['القاهرة', 30.0444, 31.2357], ['الجيزة', 30.0131, 31.2089],
    ['الإسكندرية', 31.2001, 29.9187], ['المنصورة', 31.0409, 31.3785], ['الزقازيق', 30.5877, 31.502],
    ['بنها', 30.4667, 31.1833], ['كفر الشيخ', 31.1107, 30.9388], ['دمنهور', 31.0341, 30.4682],
    ['شبين الكوم', 30.5556, 31.0094], ['دمياط', 31.4165, 31.8133], ['بورسعيد', 31.2653, 32.3019],
    ['الإسماعيلية', 30.5965, 32.2715], ['السويس', 29.9668, 32.5498], ['الفيوم', 29.3084, 30.8428],
    ['بني سويف', 29.0661, 31.0994], ['المنيا', 28.1099, 30.7503], ['أسيوط', 27.1809, 31.1837],
    ['سوهاج', 26.5591, 31.6957], ['قنا', 26.1551, 32.7160], ['الأقصر', 25.6872, 32.6396],
    ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116], ['شرم الشيخ', 27.9158, 34.3300],
    ['مرسى مطروح', 31.3543, 27.2373], ['مكة المكرمة', 21.4225, 39.8262], ['المدينة المنورة', 24.4672, 39.6111],
    ['الرياض', 24.7136, 46.6753], ['جدة', 21.4858, 39.1925], ['الدوحة', 25.2854, 51.5310],
    ['دبي', 25.2048, 55.2708], ['الكويت', 29.3759, 47.9774], ['المنامة', 26.2285, 50.5860],
    ['مسقط', 23.5880, 58.3829], ['عمّان', 31.9454, 35.9284], ['بيروت', 33.8938, 35.5018],
    ['بغداد', 33.3152, 44.3661], ['الخرطوم', 15.5007, 32.5599], ['طرابلس', 32.8872, 13.1913],
    ['تونس', 36.8065, 10.1815], ['الجزائر', 36.7538, 3.0588], ['الرباط', 34.0209, -6.8416],
    ['إستانبول', 41.0082, 28.9784], ['لندن', 51.5074, -0.1278], ['باريس', 48.8566, 2.3522],
    ['برلين', 52.5200, 13.4050], ['نيويورك', 40.7128, -74.0060],
  ];

  function pickCity() {
    U.sheet(`<h3>اختار المدينة</h3>
      <button class="sheet-item" data-gps="1"><svg class="icon"><use href="#i-compass"/></svg> استخدم موقعي الحالي (GPS)</button>
      ${CITIES.map((c, i) => `<button class="sheet-item" data-city="${i}">
        <svg class="icon"><use href="#i-${c[0] === (S.get().loc.name || '') ? 'check' : 'clock'}"/></svg> ${c[0]}</button>`).join('')}`);
    U.$('#sheet-body').onclick = e => {
      const g = e.target.closest('[data-gps]'), c = e.target.closest('[data-city]');
      if (g) { U.closeSheet(); locate(); return; }
      if (c) {
        const city = CITIES[+c.dataset.city];
        S.set({ loc: { lat: city[1], lon: city[2], name: city[0] }, locSet: true });
        U.closeSheet(); U.toast('اتحدّد: ' + city[0]); prayerView();
      }
    };
  }


  async function prayerView(showQibla) {
    const st = S.get();
    const now = new Date();
    const t = Prayer.times(now, st.loc, st.method);
    const nx = Prayer.next(t);
    const cur = Prayer.current(t);
    const dist = Prayer.distance(st.loc.lat, st.loc.lon, Prayer.KAABA.lat, Prayer.KAABA.lon);
    const qd = Prayer.qibla(st.loc.lat, st.loc.lon);
    const rows = Prayer.ORDER.map(k => `<div class="ptime ${cur === k ? 'on' : ''}">
      <svg class="icon" style="width:18px;color:var(--gold)"><use href="#i-${k === 'sunrise' ? 'sun' : 'clock'}"/></svg>
      <div class="nm">${Prayer.NAMES[k]}</div>
      <div class="tm">${Prayer.fmt(t[k])}</div>
    </div>`).join('');
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="prayer-hero">
        <div class="small" style="opacity:.85">${U.hijri(now)} · ${U.weekday(now)}</div>
        <div class="nm">${nx.name}</div>
        <div class="tm">${Prayer.fmt(nx.at)}</div>
        <div class="cd" id="cd">${U.cd(nx)}</div>
        <div class="small" style="opacity:.75;margin-top:6px">${U.esc(st.loc.name || 'موقعك')} · ${U.esc(t.method)}</div>
      </div>
      <div class="row" style="gap:8px;margin:12px 0">
        <button class="btn ghost" id="btn-gps" style="flex:1"><svg class="icon" style="width:16px"><use href="#i-compass"/></svg> الموقع / المدينة</button>
        <button class="btn ghost" id="btn-method" style="flex:1"><svg class="icon" style="width:16px"><use href="#i-gear"/></svg> طريقة الحساب</button>
      </div>
      <div class="ptimes">${rows}</div>
      <div class="sec-title">القبلة</div>
      <div class="card" style="padding:10px 12px">
        <div class="compass" id="compass">
          <div class="ring"></div>
          <div class="needle" id="needle"></div>
          <div class="deg" id="qdeg">${U.ar(Math.round(qd))}°</div>
          <div class="lbl">ش</div><div class="lbl b">ج</div>
        </div>
        <p class="center small muted" style="margin:0 4px 8px">اتجاه القبلة من ${U.esc(st.loc.name || 'موقعك')}: ${U.ar(Math.round(qd))}° من الشمال · المسافة للكعبة ${U.ar(dist)} كم</p>
        <button class="btn ghost" id="btn-compass" style="width:100%"><svg class="icon" style="width:16px"><use href="#i-compass"/></svg> شغّل البوصلة</button>
      </div>
      <p class="small muted center" style="margin-top:12px">الحساب على الجهاز بدون إنترنت — طريقة ${U.esc(t.method)}</p>
    </div>`;
    const tick = setInterval(() => {
      const el = U.$('#cd'); if (!el) return clearInterval(tick);
      const tt = Prayer.times(new Date(), S.get().loc, S.get().method);
      const n2 = Prayer.next(tt);
      el.textContent = U.cd(n2);
    }, 20000);
    window.__homeTick = tick;
    U.$('#btn-gps').onclick = () => pickCity();
    U.$('#btn-method').onclick = () => {
      U.sheet(`<h3>طريقة حساب المواقيت</h3>${Prayer.METHODS.map(m => `<button class="sheet-item" data-m="${m.id}">
        <svg class="icon"><use href="#i-${m.id === S.get().method ? 'check' : 'clock'}"/></svg> ${m.name}</button>`).join('')}`);
      U.$('#sheet-body').onclick = e => {
        const b = e.target.closest('[data-m]'); if (!b) return;
        S.set({ method: +b.dataset.m }); U.closeSheet(); prayerView();
      };
    };
    U.$('#btn-compass').onclick = () => startCompass(qd);
    if (showQibla) U.$('#compass').scrollIntoView({ block: 'center' });
  }

  function locate() {
    if (!navigator.geolocation) return U.toast('الجهاز مش بيدعم تحديد الموقع');
    U.toast('بحدّد موقعك…');
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
      let name = 'موقعي';
      try {
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ar`);
        const j = await r.json();
        name = j.city || j.locality || j.principalSubdivision || 'موقعي';
      } catch (e) {}
      S.set({ loc: { lat, lon, name }, locSet: true });
      U.toast('اتحدّد: ' + name);
      prayerView();
    }, err => U.toast('مش قادر أحدد موقعك — اختار من الإعدادات'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 600000 });
  }

  function startCompass(qd) {
    const needle = U.$('#needle'), deg = U.$('#qdeg');
    let raf = null;
    function handler(e) {
      let heading = null;
      if (e.webkitCompassHeading != null) heading = e.webkitCompassHeading;
      else if (e.absolute && e.alpha != null) heading = 360 - e.alpha;
      if (heading == null) return;
      needle.style.transform = `rotate(${qd - heading}deg)`;
      const diff = ((qd - heading + 540) % 360) - 180;
      deg.textContent = Math.abs(diff) < 6 ? '✓' : U.ar(Math.round(Math.abs(diff))) + '°';
    }
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(r => {
        if (r === 'granted') window.addEventListener('deviceorientationabsolute', handler, true) || window.addEventListener('deviceorientation', handler, true);
      }).catch(() => U.toast('محتاج إذن البوصلة'));
    } else if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientationabsolute', handler, true);
      window.addEventListener('deviceorientation', handler, true);
      U.toast('حرّك الموبايل بشكل ٨ لو البوصلة مش بتتحرك');
    } else U.toast('الجهاز مش بيدعم البوصلة');
  }

  /* ---------- المزيد ---------- */
  function moreView() {
    const tiles = [
      ['#/listen', 'i-mic', 'الاستماع للقرآن'],
      ['#/radio', 'i-radio', 'إذاعات القرآن'],
      ['#/tasmee3', 'i-mic', 'تسميع القرآن'],
      ['#/tasbih', 'i-beads', 'السبحة'],
      ['#/prayer', 'i-mosque', 'الصلاة والقبلة'],
      ['#/hadith', 'i-scroll', 'الأحاديث'],
      ['#/settings', 'i-gear', 'الإعدادات'],
      ['#/', 'i-book', 'المصحف'],
    ];
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="welcome">
        <img src="assets/img/poster.jpg" alt="الإسلام مع محمود أبو المجد">
        <div class="ov"></div>
        <div class="txt">
          <div class="t2">قرآن كامل · تلاوات · صلاة · أذكار · أحاديث · إذاعات</div>
        </div>
      </div>
      <div class="grid2" style="margin-top:14px">${tiles.map(t => `<a class="tile" href="${t[0]}"><svg class="icon"><use href="#${t[1]}"/></svg>${t[2]}</a>`).join('')}</div>
      <div class="sec-title">عن التطبيق</div>
      <div class="card" style="padding:14px">
        <p class="small" style="margin:0 0 8px">نص القرآن: مصحف المدينة (الرسم العثماني) من مشروع تنزيل — ٦٢٣٦ آية.</p>
        <p class="small" style="margin:0 0 8px">التلاوات: mp3quran.net · الأحاديث: hadith-json · الأذكار: حصن المسلم.</p>
        <p class="small muted" style="margin:0">كل المحتوى الديني منقول من مصادره، ومفيش حاجة مكتوبة بالتأليف.</p>
      </div>
    </div>`;
  }

  /* ---------- الإعدادات ---------- */
  function settingsView() {
    const st = S.get();
    const r = Media.currentReciter();
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="sec-title">العرض</div>
      <div class="listcard">
        <div class="setting"><div class="nm">الوضع الليلي<div class="sub">فاتح / غامق / حسب النظام</div></div>
          <select id="s-theme"><option value="auto" ${st.theme === 'auto' ? 'selected' : ''}>حسب النظام</option>
          <option value="light" ${st.theme === 'light' ? 'selected' : ''}>فاتح</option>
          <option value="dark" ${st.theme === 'dark' ? 'selected' : ''}>غامق</option></select></div>
        <div class="setting"><div class="nm">حجم خط المصحف<div class="sub">${U.ar(st.font)} بكسل</div></div>
          <input type="range" id="s-font" min="22" max="48" step="1" value="${st.font}"></div>
      </div>
      <div class="sec-title">الصلاة</div>
      <div class="listcard">
        <div class="setting"><div class="nm">الموقع<div class="sub">${U.esc(st.loc.name || '—')} · ${U.ar(st.loc.lat)}, ${U.ar(st.loc.lon)}</div></div>
          <button class="btn ghost" id="s-loc">تحديد</button></div>
        <div class="setting"><div class="nm">طريقة الحساب</div>
          <select id="s-method">${Prayer.METHODS.map(m => `<option value="${m.id}" ${m.id === st.method ? 'selected' : ''}>${m.name}</option>`).join('')}</select></div>
        <div class="setting"><div class="nm">تنبيه الأذان<div class="sub">إشعار وقت دخول الصلاة والتطبيق مفتوح</div></div>
          <div class="switch ${st.adhan ? 'on' : ''}" id="s-adhan"></div></div>
      </div>
      <div class="sec-title">التلاوة</div>
      <div class="listcard">
        <div class="setting"><div class="nm">القارئ<div class="sub">${U.esc(r.name)}</div></div>
          <a class="btn ghost" href="#/listen">تغيير</a></div>
        <div class="setting"><div class="nm">تفسير الآيات<div class="sub">${U.esc((Q.TAFSIRS.find(t => t.id === (st.tafsir || 16)) || Q.TAFSIRS[0]).name)}</div></div>
          <select id="s-tafsir">${Q.TAFSIRS.map(t => `<option value="${t.id}" ${t.id === (st.tafsir || 16) ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>
      </div>
      <div class="sec-title">أوفلاين</div>
      <div class="listcard">
        <div class="setting"><div class="nm">تحميل المصحف كامل<div class="sub">النص فقط — يشتغل بدون إنترنت</div></div>
          <button class="btn ghost" id="s-dlq">تحميل</button></div>
      </div>
      <div class="sec-title">عن التطبيق</div>
      <div class="listcard">
        <div class="setting"><div class="nm">الإصدار</div><span class="small muted">١.٠</span></div>
        <div class="setting"><div class="nm">المصادر</div><a class="small" href="#/more">تفاصيل</a></div>
      </div>
    </div>`;
    U.$('#s-theme').onchange = e => { S.set({ theme: e.target.value }); applyTheme(); };
    U.$('#s-font').oninput = e => { S.set({ font: +e.target.value }); applyFont(); };
    U.$('#s-method').onchange = e => { S.set({ method: +e.target.value }); U.toast('اتغيّرت طريقة الحساب'); };
    U.$('#s-tafsir').onchange = e => S.set({ tafsir: +e.target.value });
    U.$('#s-loc').onclick = () => { location.hash = '#/prayer'; setTimeout(pickCity, 300); };
    const sw = U.$('#s-adhan');
    sw.onclick = async () => {
      const on = !S.get().adhan;
      if (on && 'Notification' in window && Notification.permission !== 'granted') {
        try { await Notification.requestPermission(); } catch (e) {}
      }
      S.set({ adhan: on });
      sw.classList.toggle('on', on);
      U.toast(on ? 'تنبيه الأذان اتشغّل' : 'تنبيه الأذان اتقفل');
    };
    U.$('#s-dlq').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try {
        await Q.downloadAll(p => { b.textContent = U.ar(Math.round(p * 100)) + '%'; });
        b.textContent = '✓ اتحمّل'; U.toast('المصحف اتحمّل للأوفلاين');
      } catch (err) { b.disabled = false; b.textContent = 'تحميل'; U.toast('التحميل فشل'); }
    };
  }

  /* ---------- التسميع ---------- */
  let rec = null, recTranscript = '', recRunning = false, recTarget = null;

  async function tasmee3View(s, a) {
    await Q.load();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const surahSel = s || S.lastRead() ? (s || S.lastRead().s) : 1;
    const ayahSel = a || 1;
    U.$('#view').innerHTML = `<div class="fade-in">
      <div class="card" style="padding:14px">
        <div style="font-weight:700;margin-bottom:4px">تسميع القرآن</div>
        <p class="small muted" style="margin:0 0 10px">اختار السورة والآيات، دوس «ابدأ التسميع» واتلُ بصوت واضح. التطبيق يسمعك ويقارن اللي قلته بالنص.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <select id="t-surah" style="flex:1;min-width:120px">${Array.from({ length: 114 }, (_, i) => `<option value="${i + 1}" ${i + 1 === surahSel ? 'selected' : ''}>${U.esc(Q.name(i + 1))}</option>`).join('')}</select>
          <input type="number" id="t-ayah" min="1" value="${ayahSel}" style="width:80px" title="من الآية">
          <input type="number" id="t-count" min="1" max="10" value="3" style="width:80px" title="عدد الآيات">
        </div>
      </div>
      <div id="t-body"></div>
      <div class="note" style="margin-top:14px">
        <b>بصراحة:</b> التسميع هنا بيعتمد على محرّك التعرف على الكلام المجاني الموجود في المتصفح/الجهاز (Chrome على أندرويد بيدعم العربية). دقته مش دقة نموذج تجويد متخصص، وبيتأثر بالضوضاء وبطريقة النطق. اللي بيطلع منه: مقارنة كلمة بكلمة ونسبة تطابق. ده مش بديل عن سماع شيخ.
      </div>
      ${SR ? '' : `<div class="note warn" style="margin-top:10px">المتصفح أو الجهاز ده مش بيدعم التعرف على الكلام. جرّب من Chrome على أندرويد، أو استخدم «وضع التسجيل» اللي بيسجّل صوتك ويعيده لك للمراجعة.
        ${inApp() ? `<div style="margin-top:10px"><button class="btn" id="t-chrome" style="width:100%">افتح التسميع في Chrome</button></div>` : ''}</div>`}
    </div>`;
    const build = async () => {
      const sn = +U.$('#t-surah').value, from = +U.$('#t-ayah').value, cnt = Math.min(10, Math.max(1, +U.$('#t-count').value));
      const d = await Q.surah(sn);
      const ayahs = d.ayahs.filter(x => x.n >= from && x.n < from + cnt);
      if (!ayahs.length) { U.$('#t-body').innerHTML = '<div class="empty">مفيش آيات في النطاق ده</div>'; return; }
      recTarget = { s: sn, ayahs };
      const text = ayahs.map(x => x.t).join(' ');
      U.$('#t-body').innerHTML = `<div class="sec-title">الآيات المطلوبة</div>
        <div class="card" style="padding:14px">
          <div id="t-hidden" class="center">
            <p class="small muted">اقرأ من حفظك. تقدر تظهر النص لو احتجت.</p>
            <button class="btn ghost" id="t-show">إظهار النص</button>
          </div>
          <div id="t-text" class="ayat" style="font-size:26px;display:none">${ayahs.map(x => `${U.esc(x.t)}<span class="an">${U.ar(x.n)}</span>`).join(' ')}</div>
        </div>
        <div class="row" style="gap:8px;margin-top:14px">
          ${SR ? '<button class="btn" id="t-rec" style="flex:1"><svg class="icon" style="width:17px"><use href="#i-mic"/></svg> ابدأ التسميع</button>' : ''}
          <button class="btn ghost" id="t-mic2" style="flex:1"><svg class="icon" style="width:17px"><use href="#i-play"/></svg> اسمع الآيات</button>
        </div>
        <div id="t-live" class="small muted center" style="margin-top:10px"></div>
        <div id="t-out"></div>`;
      U.$('#t-show').onclick = () => { U.$('#t-hidden').style.display = 'none'; U.$('#t-text').style.display = 'block'; };
      U.$('#t-mic2').onclick = () => { Media.playAyah(ayahs[0].n ? sn : sn, ayahs[0].n); };
      if (SR) U.$('#t-rec').onclick = () => startRec(SR, text);
      S.setLastRead({ s: sn, a: from, ts: Date.now() });
    };
    const chromeBtn = U.$('#t-chrome');
    if (chromeBtn) chromeBtn.onclick = () => {
      const base = location.href.split('#')[0];
      location.href = base + '?ext=chrome#/tasmee3/' + (+U.$('#t-surah').value) + '/' + (+U.$('#t-ayah').value);
    };
    U.$('#t-surah').onchange = build;
    U.$('#t-ayah').onchange = build;
    U.$('#t-count').onchange = build;
    build();
  }

  function startRec(SR, expected) {
    if (recRunning) { rec && rec.stop(); return; }
    const btn = U.$('#t-rec');
    rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    recTranscript = '';
    recRunning = true;
    btn.innerHTML = '<svg class="icon" style="width:17px"><use href="#i-pause"/></svg> وقّف وحلّل';
    btn.classList.add('gold');
    const live = U.$('#t-live');
    live.textContent = 'بسمعك… اتلُ الآن';
    rec.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) recTranscript += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      live.textContent = (recTranscript + interim).slice(-140);
    };
    rec.onerror = e => { live.textContent = 'مشكلة في المايك: ' + (e.error || ''); };
    rec.onend = () => {
      recRunning = false;
      btn.innerHTML = '<svg class="icon" style="width:17px"><use href="#i-mic"/></svg> ابدأ التسميع';
      btn.classList.remove('gold');
      if (recTranscript.trim()) showResult(expected, recTranscript);
      else live.textContent = 'مسجلتش حاجة — جرّب تاني بصوت أوضح';
    };
    try { rec.start(); } catch (e) { recRunning = false; }
  }

  function inApp() { return /;\s*wv\b/.test(navigator.userAgent) || /MJDIslamApp/.test(navigator.userAgent); }

  function lcs(a, b) {
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ops = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { ops.push(['ok', a[i]]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(['miss', a[i]]); i++; }
      else { ops.push(['extra', b[j]]); j++; }
    }
    while (i < n) ops.push(['miss', a[i++]]);
    while (j < m) ops.push(['extra', b[j++]]);
    return ops;
  }

  function showResult(expected, heard) {
    const exp = U.words(expected), got = U.words(heard);
    const ops = lcs(exp, got);
    const ok = ops.filter(o => o[0] === 'ok').length;
    const score = exp.length ? Math.round(ok / exp.length * 100) : 0;
    const html = ops.map(([t, w]) => {
      if (t === 'ok') return `<span class="ok">${U.esc(w)}</span>`;
      if (t === 'miss') return `<span class="miss">${U.esc(w)}</span>`;
      return `<span class="extra">${U.esc(w)}</span>`;
    }).join(' ');
    const msg = score >= 95 ? 'ما شاء الله — تسميع ممتاز' : score >= 80 ? 'كويس، فيه كلمات محتاجة مراجعة' : score >= 50 ? 'محتاج مراجعة للآيات دي' : 'لسه محتاج تحفظها أكتر';
    U.$('#t-out').innerHTML = `<div class="sec-title">النتيجة</div>
      <div class="card" style="padding:14px">
        <div class="score">${U.ar(score)}٪</div>
        <p class="center small" style="margin:0 0 10px">${msg}</p>
        <div class="tasmee3-result">${html}</div>
        <p class="small muted" style="margin-top:12px">الأخضر: صح · الأحمر المسطّر: كلمة ناقصة أو غلط · الرمادي المشطوب: كلمة زيادة</p>
        <div class="row" style="gap:8px;margin-top:10px">
          <button class="btn ghost" id="t-again" style="flex:1">جرّب تاني</button>
          <button class="btn ghost" id="t-tts" style="flex:1">اسمع التلاوة</button>
        </div>
      </div>`;
    U.$('#t-again').onclick = () => { recTranscript = ''; U.$('#t-out').innerHTML = ''; };
    U.$('#t-tts').onclick = () => { const t = recTarget; if (t) Media.playAyah(t.s, t.ayahs[0].n); };
  }

  /* ---------- الأذان ---------- */
  let lastAdhanKey = '';
  function adhanWatch() {
    setInterval(() => {
      if (!S.get().adhan) return;
      const t = Prayer.times(new Date(), S.get().loc, S.get().method);
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      for (const k of Prayer.PRAYERS) {
        if (t[k] != null && Math.abs(t[k] - mins) < 1) {
          const key = k + ':' + now.toDateString() + ':' + mins;
          if (key === lastAdhanKey) continue;
          lastAdhanKey = key;
          const body = `حان الآن وقت صلاة ${Prayer.NAMES[k]} — ${Prayer.fmt(t[k])}`;
          if ('Notification' in window && Notification.permission === 'granted') {
            try { new Notification('الإسلام مع محمود أبو المجد', { body, icon: 'assets/icons/icon-192.png' }); } catch (e) {}
          }
          U.toast(body, 6000);
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        }
      }
    }, 30000);
  }

  let splashShownAt = Date.now();
  function splashDone() {
    const el = document.getElementById('splash');
    if (!el || el.classList.contains('hide')) return;
    const wait = Math.max(0, 1500 - (Date.now() - splashShownAt));
    setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => el.remove(), 600);
    }, wait);
  }

  async function boot() {
    applyTheme(); applyFont();
    Media.bind();
    window.addEventListener('hashchange', route);
    if (window.matchMedia) {
      try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
    }
    document.getElementById('btn-theme').onclick = () => {
      const cur = S.get().theme;
      const next = cur === 'auto' ? 'dark' : cur === 'dark' ? 'light' : 'auto';
      S.set({ theme: next }); applyTheme();
      U.toast(next === 'auto' ? 'حسب النظام' : next === 'dark' ? 'الوضع الليلي' : 'الوضع النهاري');
    };
    document.getElementById('sheet-bg').onclick = U.closeSheet;
    await Media.loadReciters().catch(() => {});
    await route();
    splashDone();
    adhanWatch();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  return { boot, route };
})();

document.addEventListener('DOMContentLoaded', () => App.boot());
