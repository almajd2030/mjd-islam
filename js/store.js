/* الحالة والتخزين المحلي */
const S = (() => {
  const KEY = 'islam.settings.v1';
  const DEF = {
    theme: 'auto', font: 30, reciterId: null, moshafId: null,
    method: 5, loc: { lat: 30.7885, lon: 31.0019, name: 'طنطا' }, locSet: false,
    adhan: false, tafsir: 16, translation: 0,
  };
  let st = Object.assign({}, DEF);
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  const get = () => st;
  function set(patch) { Object.assign(st, patch); save(); }

  function read(key, def) {
    try { const v = localStorage.getItem('islam.' + key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function write(key, val) { try { localStorage.setItem('islam.' + key, JSON.stringify(val)); } catch (e) {} }

  return {
    get, set, save, read, write,
    lastRead: () => read('lastRead', null),
    setLastRead: v => write('lastRead', v),
    bookmarks: () => read('bookmarks', []),
    toggleBookmark(s, a) {
      const b = read('bookmarks', []);
      const i = b.findIndex(x => x.s === s && x.a === a);
      if (i >= 0) { b.splice(i, 1); write('bookmarks', b); return false; }
      b.unshift({ s, a, ts: Date.now() });
      write('bookmarks', b.slice(0, 300));
      return true;
    },
    isBookmarked: (s, a) => read('bookmarks', []).some(x => x.s === s && x.a === a),
    adhkarDone: () => read('adhkarDone', {}),
    setAdhkarDone: v => write('adhkarDone', v),
    tasbih: () => read('tasbih', 0),
    setTasbih: v => write('tasbih', v),
    downloads: () => read('downloads', {}),
    setDownloads: v => write('downloads', v),
  };
})();

/* المظهر */
function applyTheme() {
  const t = S.get().theme;
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const b = document.getElementById('btn-theme');
  if (b) b.innerHTML = `<svg class="icon"><use href="#i-${dark ? 'sun' : 'moon'}"/></svg>`;
  const mt = document.querySelector('meta[name=theme-color]');
  if (mt) mt.setAttribute('content', dark ? '#0b1310' : '#0f3d2e');
}
function applyFont() {
  document.documentElement.style.setProperty('--quran-size', (S.get().font || 30) + 'px');
}
