/* مواقيت الصلاة والقبلة — حساب محلي يعمل بدون إنترنت */
const Prayer = (() => {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R), tan = d => Math.tan(d * D2R);
  const asin = x => Math.asin(x) * R2D, acos = x => Math.acos(x) * R2D, atan2 = (y, x) => Math.atan2(y, x) * R2D;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  const METHODS = [
    { id: 5, name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
    { id: 4, name: 'أم القرى — مكة المكرمة', fajr: 18.5, isha: 90 },
    { id: 3, name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    { id: 1, name: 'جامعة العلوم الإسلامية — كراتشي', fajr: 18, isha: 18 },
    { id: 2, name: 'الجمعية الإسلامية لأمريكا الشمالية', fajr: 15, isha: 15 },
    { id: 9, name: 'الكويت', fajr: 18, isha: 17.5 },
    { id: 10, name: 'قطر', fajr: 18, isha: 90 },
    { id: 16, name: 'دبي', fajr: 18.2, isha: 18.2 },
    { id: 13, name: 'تركيا', fajr: 18, isha: 17 },
    { id: 11, name: 'سنغافورة', fajr: 20, isha: 18 },
    { id: 12, name: 'فرنسا', fajr: 12, isha: 12 },
    { id: 14, name: 'روسيا', fajr: 16, isha: 15 },
    { id: 15, name: 'رؤية القمر', fajr: 18, isha: 18 },
  ];

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360);
    const q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    const eqt = q / 15 - RA;
    const decl = asin(sin(e) * sin(L));
    return [decl, eqt];
  }
  const midDay = (jd, t) => fix(12 - sunPos(jd + t)[1], 24);
  function angleTime(angle, jd, t, ccw, lat) {
    const decl = sunPos(jd + t)[0];
    const noon = midDay(jd, t);
    const num = -sin(angle) - sin(decl) * sin(lat);
    const den = cos(decl) * cos(lat);
    const x = num / den;
    if (x > 1 || x < -1) return null;
    const d = acos(x) / 15;
    return noon + (ccw ? -d : d);
  }
  function asrTime(factor, jd, t, lat) {
    const decl = sunPos(jd + t)[0];
    const angle = -Math.atan(1 / (factor + tan(Math.abs(lat - decl)))) * R2D;
    return angleTime(angle, jd, t, false, lat);
  }

  /* يرجع المواقيت بالدقائق من منتصف الليل المحلي */
  function times(date, loc, methodId, asrFactor) {
    const m = METHODS.find(x => x.id === methodId) || METHODS[0];
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - loc.lon / (15 * 24);
    const lat = loc.lat;
    const t0 = 5 / 24;
    const t = {
      fajr: angleTime(m.fajr, jd, t0, true, lat),
      sunrise: angleTime(0.833, jd, t0, true, lat),
      dhuhr: midDay(jd, 0.5),
      asr: asrTime(asrFactor || 1, jd, t0, lat),
      sunset: angleTime(0.833, jd, t0, false, lat),
    };
    t.maghrib = t.sunset;
    t.isha = typeof m.isha === 'number' && m.isha > 60
      ? (t.maghrib != null ? t.maghrib + m.isha / 60 : null)
      : angleTime(m.isha, jd, t0, false, lat);
    // تحويل إلى التوقيت المحلي للجهاز
    const offset = -date.getTimezoneOffset() / 60;
    const out = {};
    for (const k in t) {
      if (t[k] == null) { out[k] = null; continue; }
      let h = fix(t[k] + offset - loc.lon / 15, 24);
      out[k] = Math.round(h * 60);
    }
    out.method = m.name;
    return out;
  }

  const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  function next(t) {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    for (const k of ORDER) {
      if (t[k] != null && t[k] > mins) return { key: k, name: NAMES[k], at: t[k], inMin: t[k] - mins };
    }
    return { key: 'fajr', name: NAMES.fajr, at: t.fajr, inMin: 24 * 60 - mins + t.fajr, tomorrow: true };
  }
  function current(t) {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    let cur = 'isha';
    for (const k of PRAYERS) if (t[k] != null && t[k] <= mins) cur = k;
    return cur;
  }
  function fmt(min) {
    if (min == null) return '—';
    let h = Math.floor(min / 60) % 24, m = Math.round(min % 60);
    const pm = h >= 12;
    let h12 = h % 12; if (h12 === 0) h12 = 12;
    return `${U.ar(h12)}:${U.ar(String(m).padStart(2, '0'))} ${pm ? 'م' : 'ص'}`;
  }

  /* القبلة */
  const KAABA = { lat: 21.4224779, lon: 39.8251832 };
  function qibla(lat, lon) {
    const dLon = (KAABA.lon - lon) * D2R;
    const y = Math.sin(dLon);
    const x = Math.cos(lat * D2R) * Math.tan(KAABA.lat * D2R) - Math.sin(lat * D2R) * Math.cos(dLon);
    return fix(Math.atan2(y, x) * R2D, 360);
  }
  function distance(lat1, lon1, lat2, lon2) {
    const R = 6371, dLat = (lat2 - lat1) * D2R, dLon = (lon2 - lon1) * D2R;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  }

  return { METHODS, times, next, current, fmt, qibla, distance, NAMES, ORDER, PRAYERS, KAABA };
})();
