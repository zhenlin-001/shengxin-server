// 日历核心：日期、农历、节气、节假日、重复、提醒。网页、安装包、电脑版和服务器共用这一份。
(function (root) {
  var C = {};
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  // ---------- 日期：都用 "2026-12-23" 这样的字符串，按当地日历算，不受时区影响 ----------
  var ms = function (s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); };
  C.pad = pad;
  C.str = function (t) { var d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  C.ymd = function (y, m, d) { return y + '-' + pad(m) + '-' + pad(d); };
  C.add = function (s, n) { return C.str(ms(s) + n * 864e5); };
  C.diff = function (a, b) { return Math.round((ms(b) - ms(a)) / 864e5); };       // b 比 a 晚几天
  C.wd = function (s) { return new Date(ms(s)).getUTCDay(); };                      // 0 是周日
  C.dim = function (y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); };     // 某月有几天
  C.ok = function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && C.str(ms(s)) === s; };
  C.addMonth = function (s, n) { var y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = (m % 12 + 12) % 12 + 1; return C.ymd(y, m, Math.min(+s.slice(8), C.dim(y, m))); };
  C.min = function (t) { return +t.slice(0, 2) * 60 + +t.slice(3, 5); };
  C.hm = function (m) { m = Math.max(0, Math.min(1439, m)); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  C.WK = '日一二三四五六';

  // ---------- 农历和节气（2020–2060）----------
  var Y0 = 2020, LUN = [[125,4,11925],[212,0,5802],[201,0,6869],[122,2,10677],[210,0,5302],[129,6,13486],[217,0,6734],[206,0,7462],[126,5,15654],[213,0,7507],[203,0,5546],[123,3,11626],[211,0,6509],[131,11,10589],[219,0,5293],[208,0,6733],[128,6,14923],[215,0,7461],[204,0,7506],[124,5,15188],[212,0,7002],[201,0,5485],[122,2,10587],[210,0,5275],[130,7,13463],[217,0,6731],[206,0,6821],[126,5,13989],[214,0,5842],[202,0,6874],[123,3,10934],[211,0,6455],[201,8,10543],[219,0,5271],[208,0,5707],[128,6,11594],[215,0,7845],[204,0,5810],[124,4,13676],[212,0,6830],[202,0,6446]], TERM = ["6k4j5k4j5k5l6m7m7m8n7m7l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4j5k5k5l6l7n7n7n8n7m7m","5k4j6l5k6l6l7n8n8n8o8m7m","6k4j5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4i5k5k5l5l7n7n7n8n7m7m","5k4j6l5k6l6l7n8n8n8n7m7m","6k4j5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4i5k5k5l5l7n7n7n8n7m7m","5k4j6l5k6l6l7n8n8n8n7m7m","6k4j5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4i5k5k5l5l7n7n7n8n7m7m","5k4j6l5k5l6l7n7n8n8n7m7m","6k4j5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4i5k5k5l5l7n7n7n8n7m7m","5k4j6l5k5l6l7n7n8n8n7m7m","6k4j5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5k5l7m7n7m8n7m7l","5k4i5k4k5l5l7n7n7n8n7m7m","5k4j6l5k5l6l7n7n8n8n7m7m","6k4j5k4j5k5l6m7m7m7n7m6l","5k3i5k4j5k5l7m7n7m8n7m7l","5k4i5k4k5l5l7m7n7n8n7m7m","5k4j6l5k5l6l7n7n8n8n7m7m","6k4j5k4j5k5k6m7m7m7n7l6l","5j3i5k4j5k5l6m7m7m8n7m7l","5k3i5k4k5l5l7m7n7n8n7m7m","5k4j5k5k5l6l7n7n7n8n7m7m","5k4j5k4j5k5k6m7m7m7n7l6l","5j3i5k4j5k5l6m7m7m8n7m7l","5k3i5k4k5l5l7m7n7n8n7m7m","5k4j5k5k5l5l7n7n7n8n7m7m","5k4j5k4j5k5k6m7m7m7n7l6l","5j3i5k4j5k5l6m7m7m8n7m6l","5k3i5k4k5l5l7m7n7n8n7m7l","5k4j5k5k5l5l7n7n7n8n7m7m","5k4j5k4j5k5k6m7m7m7m6l6l"];
  var TN = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
  var MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'], DN = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  var first = function (y) { var v = LUN[y - Y0][0]; return C.ymd(y, Math.floor(v / 100), v % 100); };
  var months = function (y) {                                                         // [{m, leap, n}]
    var v = LUN[y - Y0], b = v[2].toString(2).slice(1), out = [], m = 1;
    for (var i = 0; i < b.length; i++) { var leap = v[1] && i === v[1]; out.push({ m: leap ? v[1] : m, leap: !!leap, n: b[i] === '1' ? 30 : 29 }); if (!leap) m++; }
    return out;
  };
  var memo = {};
  C.lunar = function (s) {
    if (memo[s] !== undefined) return memo[s];
    var y = +s.slice(0, 4), r = null;
    if (LUN[y - Y0] && s < first(y)) y--;
    if (LUN[y - Y0]) { var d = C.diff(first(y), s), l = months(y); for (var i = 0; i < l.length; i++) { if (d < l[i].n) { r = { y: y, m: l[i].m, d: d + 1, leap: l[i].leap, last: d + 1 === l[i].n }; break; } d -= l[i].n; } }
    return memo[s] = r;
  };
  C.lunarName = function (s) { var l = C.lunar(s); return l ? '农历' + (l.leap ? '闰' : '') + MN[l.m - 1] + '月' + DN[l.d - 1] : ''; };
  // 农历某月某日在 from 当天或之后的第一次；三十没有就取廿九
  C.fromLunar = function (m, d, from) {
    for (var y = Math.max(Y0, +from.slice(0, 4) - 1); LUN[y - Y0]; y++) { var l = months(y), t = 0; for (var i = 0; i < l.length; i++) { if (l[i].m === m && !l[i].leap) { var s = C.add(first(y), t + Math.min(d, l[i].n) - 1); if (s >= from) return s; } t += l[i].n; } }
    return null;
  };
  C.term = function (s) { var t = TERM[+s.slice(0, 4) - Y0]; if (!t) return ''; var i = (+s.slice(5, 7) - 1) * 2, d = +s.slice(8); return parseInt(t[i], 36) === d ? TN[i] : parseInt(t[i + 1], 36) === d ? TN[i + 1] : ''; };
  var LF = { '1-1': '春节', '1-15': '元宵', '5-5': '端午', '7-7': '七夕', '8-15': '中秋', '9-9': '重阳', '12-8': '腊八', '12-23': '小年' };
  var SF = { '01-01': '元旦', '02-14': '情人节', '03-08': '妇女节', '05-01': '劳动节', '06-01': '儿童节', '09-10': '教师节', '10-01': '国庆', '12-25': '圣诞' };
  // 日期下面那行小字：{t: 文字, f: 是不是节日}
  C.sub = function (s) {
    var l = C.lunar(s);
    if (l) { if (!l.leap && LF[l.m + '-' + l.d]) return { t: LF[l.m + '-' + l.d], f: 1 }; if (l.m === 12 && l.last) return { t: '除夕', f: 1 }; }
    if (SF[s.slice(5)]) return { t: SF[s.slice(5)], f: 1 };
    var j = C.term(s); if (j) return { t: j, f: j === '清明' ? 1 : 0 };
    return l ? { t: l.d === 1 ? (l.leap ? '闰' : '') + MN[l.m - 1] + '月' : DN[l.d - 1], f: 0 } : { t: '', f: 0 };
  };

  // ---------- 法定节假日。每年国务院公布后加一年，服务器上的 holidays.json 会覆盖这里 ----------
  var off = {}, work = {};
  C.holidays = function (h) { for (var y in h) { h[y].rest.forEach(function (r) { for (var s = r[0]; s <= r[1]; s = C.add(s, 1)) off[s] = 1; }); h[y].work.forEach(function (s) { work[s] = 1; }); } };
  C.HOLIDAYS = {
    2026: { rest: [['2026-01-01', '2026-01-03'], ['2026-02-15', '2026-02-23'], ['2026-04-04', '2026-04-06'], ['2026-05-01', '2026-05-05'], ['2026-06-19', '2026-06-21'], ['2026-09-25', '2026-09-27'], ['2026-10-01', '2026-10-07']], work: ['2026-01-04', '2026-02-14', '2026-02-28', '2026-05-09', '2026-09-20', '2026-10-10'] },
    2027: { rest: [['2027-01-01', '2027-01-03'], ['2027-02-05', '2027-02-13'], ['2027-04-03', '2027-04-05'], ['2027-05-01', '2027-05-05'], ['2027-06-09', '2027-06-09'], ['2027-09-15', '2027-09-15'], ['2027-10-01', '2027-10-07']], work: ['2027-01-31', '2027-02-14', '2027-05-08', '2027-09-26', '2027-10-09'] }
  };
  C.holidays(C.HOLIDAYS);
  C.rest = function (s) { return off[s] ? '休' : work[s] ? '班' : ''; };
  C.workday = function (s) { return !!work[s] || !off[s] && C.wd(s) > 0 && C.wd(s) < 6; };

  // ---------- 重复：{freq, interval, byweekday:[0-6], end:{type:'never'|'until'|'count', until, count}} ----------
  var week = function (s) { return Math.floor(C.diff('1970-01-05', s) / 7); };        // 周一算一周开头
  C.hit = function (t, s) {
    var r = t.repeat, n = r.interval || 1, a = t.date;
    switch (r.freq) {
      case 'daily': return C.diff(a, s) % n === 0;
      case 'weekly': return (r.byweekday && r.byweekday.length ? r.byweekday : [C.wd(a)]).indexOf(C.wd(s)) >= 0 && (week(s) - week(a)) % n === 0;
      case 'monthly': case 'yearly':
        var gap = (+s.slice(0, 4) - +a.slice(0, 4)) * 12 + (+s.slice(5, 7) - +a.slice(5, 7));
        if (gap % (r.freq === 'yearly' ? 12 * n : n)) return false;
        return +s.slice(8) === Math.min(+a.slice(8), C.dim(+s.slice(0, 4), +s.slice(5, 7)));   // 没有 31 号的月份算月底
      case 'lunar': var x = C.lunar(a), y = C.lunar(s); return !!(x && y && !y.leap && x.m === y.m && (x.d === y.d || x.d === 30 && y.d === 29 && y.last));
      case 'workday': return C.workday(s);
    }
    return false;
  };
  C.dates = function (t, from, to) {                                                  // 落在 from..to 的开始日期
    if (!t.date) return [];
    if (!t.repeat) return t.date >= from && t.date <= to ? [t.date] : [];
    var end = t.repeat.end || { type: 'never' }, last = end.type === 'until' && end.until < to ? end.until : to, out = [], n = 0;
    for (var s = end.type !== 'count' && from > t.date ? from : t.date; s <= last; s = C.add(s, 1)) if (C.hit(t, s)) { if (end.type === 'count' && ++n > end.count) break; if (s >= from) out.push(s); }
    return out;
  };
  // 一次日程：t 原任务，orig 是重复里的哪一天（不重复时为空）
  C.inst = function (t, s) {
    var x = t.repeat && t.ex && t.ex[s] || {}, m = x.moved, span = t.endDate && t.endDate > t.date ? C.diff(t.date, t.endDate) : 0, d = m ? x.date : s;
    return { t: t, id: t.id, orig: t.repeat ? s : '', key: t.id + (t.repeat ? '@' + s : ''), title: m && x.title != null ? x.title : t.title, notes: m && x.notes != null ? x.notes : t.notes || '', date: d, to: m ? x.endDate && x.endDate > x.date ? x.endDate : x.date : C.add(s, span), allDay: m ? !!x.allDay : !!t.allDay, start: (m ? x.start : t.start) || '09:00', end: (m ? x.end : t.end) || '10:00', remind: (m && x.remind || t.remind) || [], done: t.repeat ? !!x.done : !!t.done, doneAt: t.repeat ? x.doneAt || 0 : t.doneAt || 0 };
  };
  C.expand = function (list, from, to) {
    var out = [];
    list.forEach(function (t) {
      if (t.deleted || !t.date) return;
      var span = t.endDate && t.endDate > t.date ? C.diff(t.date, t.endDate) : 0, seen = {};
      var put = function (s) { if (seen[s]) return; seen[s] = 1; if (t.repeat && t.ex && t.ex[s] && t.ex[s].deleted) return; var i = C.inst(t, s); if (i.date <= to && i.to >= from) out.push(i); };
      C.dates(t, C.add(from, -span), to).forEach(put);
      if (t.repeat && t.ex) for (var s in t.ex) if (t.ex[s].moved && s >= t.date) put(s);          // 挪了日子的那几次
    });
    return out.sort(C.order);
  };
  C.order = function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (b.allDay - a.allDay) || (a.allDay ? 0 : C.min(a.start) - C.min(b.start)) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0); };
  // 清单上一条重复日程只出两次：最近一次没做的（30 天内），和今天起的下一次
  C.current = function (t, today) {
    if (!t.repeat) return [C.inst(t, t.date)];
    var past = C.expand([t], C.add(today, -30), C.add(today, -1)).filter(function (i) { return i.to < today; }), out = [], l = past[past.length - 1];
    if (l && !l.done) out.push(l);
    var next = C.expand([t], today, C.add(today, 400)).filter(function (i) { return !i.done; })[0];
    if (next) out.push(next);
    return out;
  };

  // ---------- 提醒：定时的是提前几分钟；全天的 0 是当天 9 点，1440 是前一天 9 点 ----------
  C.shift = function (date, m) { return { d: C.add(date, Math.floor(m / 1440)), m: (m % 1440 + 1440) % 1440 }; };
  C.reminders = function (list, from, to) {                                           // from/to 形如 2026-12-23T08:30
    var out = [];
    C.expand(list, from.slice(0, 10), C.add(to.slice(0, 10), 8)).forEach(function (i) {
      if (i.done) return;
      i.remind.forEach(function (n) { var w = C.shift(i.date, (i.allDay ? 540 : C.min(i.start)) - n), at = w.d + 'T' + C.hm(w.m); if (at >= from && at <= to) out.push({ k: i.key + '|' + n, id: i.id, orig: i.orig, at: at, title: i.title, date: i.date, to: i.to, allDay: i.allDay, start: i.start, end: i.end }); });
    });
    return out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.Cal = C;
})(typeof window !== 'undefined' ? window : this);
