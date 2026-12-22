// 不联网也能用的日期识别：没配接口、断网时用它；联网时用来核对大模型给的日期。
(function (root, Cal) {
  var W = {}, NUM = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  var num = function (s) {
    if (/^\d+$/.test(s)) return +s;
    s = s.replace('廿', '二十'); var i = s.indexOf('十');
    if (i < 0) return NUM[s];
    return (i ? NUM[s[0]] : 1) * 10 + (i + 1 < s.length ? NUM[s[i + 1]] : 0);
  };
  var N = '(\\d{1,2}|[一二两三四五六七八九]?十[一二三四五六七八九]?|[零一二两三四五六七八九])', DAY = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 }, LM = { 正: 1, 冬: 11, 腊: 12 };
  var WD = '(?:周|星期|礼拜)([一二三四五六日天])';
  var monday = function (s) { return Cal.add(s, -((Cal.wd(s) + 6) % 7)); };
  var ampm = function (p, h) { if (/下午|傍晚|晚|今夜/.test(p || '') && h < 12) return h + 12; if (/中午/.test(p || '') && h < 11) return h + 12; if (/凌晨/.test(p || '') && h === 12) return 0; return h; };

  // 从 s 里找一个日期：{date, at, len}；today 当天算起
  function day(s, today) {
    var best = null, y = +today.slice(0, 4), m;
    var take = function (r, f) { if ((m = s.match(r))) { var d = f(m); if (d && (!best || m.index < best.at || m.index === best.at && m[0].length > best.len)) best = { date: d, at: m.index, len: m[0].length }; } };
    var md = function (yy, mm, dd) { if (!(mm >= 1 && mm <= 12 && dd >= 1 && dd <= Cal.dim(yy, mm))) return null; return Cal.ymd(yy, mm, dd); };
    take(/大后天/, function () { return Cal.add(today, 3); });
    take(/后天|后日/, function (q) { return s[q.index - 1] === '大' ? null : Cal.add(today, 2); });
    take(/明天|明日|明(?=早|晚|上午|下午|中午)/, function () { return Cal.add(today, 1); });
    take(/今天|今日|今(?=早|晚|夜)|待会|一会儿/, function () { return today; });
    take(new RegExp('(下下|下|这|本)?(?:个)?' + WD), function (q) {
      var w = DAY[q[2]], d = Cal.add(monday(today), (w + 6) % 7);
      if (q[1] === '下') return Cal.add(d, 7);
      if (q[1] === '下下') return Cal.add(d, 14);
      return q[1] || d >= today ? d : Cal.add(d, 7);                                   // 光说周几，过了就是下周的
    });
    take(new RegExp('(?:(\\d{4})年|(明年|今年|后年))?' + N + '月' + N + '[日号]?'), function (q) {
      if (/农历|阴历/.test(s.slice(Math.max(0, q.index - 3), q.index))) return null;
      var yy = q[1] ? +q[1] : q[2] ? y + { 今年: 0, 明年: 1, 后年: 2 }[q[2]] : y, d = md(yy, num(q[3]), num(q[4]));
      if (!d && !q[1] && !q[2]) d = md(yy + 1, num(q[3]), num(q[4]));
      return d && !q[1] && !q[2] && Cal.diff(d, today) > 31 ? md(yy + 1, num(q[3]), num(q[4])) : d;
    });
    take(/(\d{1,2})\/(\d{1,2})(?![\d\/])/, function (q) { var d = md(y, +q[1], +q[2]); return d && Cal.diff(d, today) > 31 ? md(y + 1, +q[1], +q[2]) : d; });
    take(/(\d{4})-(\d{1,2})-(\d{1,2})/, function (q) { return md(+q[1], +q[2], +q[3]); });
    take(new RegExp('(下个?月|这个?月|本月)?' + N + '[日号](?![楼店线院门])'), function (q) {
      if (/月$/.test(s.slice(0, q.index))) return null;
      var a = Cal.ymd(y, +today.slice(5, 7), 1), n = num(q[2]); if (q[1] && q[1][0] === '下') a = Cal.addMonth(a, 1); else if (!q[1] && n < +today.slice(8)) a = Cal.addMonth(a, 1);
      return md(+a.slice(0, 4), +a.slice(5, 7), n);
    });
    take(/(下个?月|这个?月|本月)?月底/, function (q) { var a = q[1] && q[1][0] === '下' ? Cal.addMonth(today, 1) : today; return Cal.ymd(+a.slice(0, 4), +a.slice(5, 7), Cal.dim(+a.slice(0, 4), +a.slice(5, 7))); });
    take(/下月底|下个月底/, function () { var a = Cal.addMonth(today, 1); return Cal.ymd(+a.slice(0, 4), +a.slice(5, 7), Cal.dim(+a.slice(0, 4), +a.slice(5, 7))); });
    take(new RegExp('(?:农历|阴历)?(正|冬|腊|' + N + ')月(初[一二三四五六七八九十]|廿[一二三四五六七八九]|二?十[一二三四五六七八九]?|三十)(?![日号])'), function (q) {
      var ex = /农历|阴历/.test(q[0]); if (!ex && !/初|廿|正|腊|冬/.test(q[0])) return null;
      return Cal.fromLunar(LM[q[1]] || num(q[1]), num(q[3].replace('初', '')), today);
    });
    take(new RegExp(N + '天(?:以?后|之后)'), function (q) { return Cal.add(today, num(q[1])); });
    take(new RegExp(N + '个?(?:周|星期|礼拜)(?:以?后|之后)'), function (q) { return Cal.add(today, 7 * num(q[1])); });
    take(new RegExp(N + '个月(?:以?后|之后)'), function (q) { return Cal.addMonth(today, num(q[1])); });
    return best;
  }
  W.day = day;
  // 说到的所有日期，用来核对
  W.days = function (s, today) { var out = [], g, n = 0; while ((g = day(s, today)) && n++ < 6) { out.push(g.date); s = s.slice(g.at + g.len); } return out; };

  W.parse = function (text, today, now) {
    var s = ' ' + String(text).replace(/\s+/g, ' ').trim() + ' ', o = { title: '', date: '', endDate: '', allDay: true, start: '', end: '', remind: null, repeat: null }, m, at = -1;
    var eat = function (i, n) { s = s.slice(0, i) + '\u0001' + s.slice(i + n); };
    var cut = function (r, f) { if ((m = s.match(r)) && f(m) !== false) { eat(m.index, m[0].length); return true; } return false; };
    // 提醒
    cut(new RegExp('提前(半|' + N + ')个?(分钟|小时|钟头|天)(?:提醒|叫|通知|告诉)?(?:一下)?(?:我)?(?:一下)?'), function (q) { var u = q[3] === '分钟' ? 1 : q[3] === '天' ? 1440 : 60; o.remind = [q[1] === '半' ? u / 2 : num(q[1]) * u]; });
    if (!o.remind) cut(/(?:记得|到时候?|到点)?(?:提醒|叫)(?:一下)?我(?:一下)?/, function () { o.remind = 'def'; });
    // 重复
    var rep = function (f, k) { o.repeat = { freq: f, interval: k || 1, byweekday: [], end: { type: 'never' } }; };
    cut(/每(?:个)?(?:法定)?工作日/, function () { rep('workday'); o.date = Cal.workday(today) ? today : Cal.dates({ date: today, repeat: { freq: 'workday' } }, today, Cal.add(today, 20))[0]; }) ||
    cut(new RegExp('每(?:隔)?' + N + '?(?:个)?(周|星期|礼拜)(?:的)?([一二三四五六日天](?:[、，,和跟及]*(?:周|星期|礼拜)?[一二三四五六日天](?![点个月号日]))*)'), function (q) {
      rep('weekly', q[1] ? num(q[1]) : 1); o.repeat.byweekday = q[3].replace(/[^一二三四五六日天]/g, '').split('').map(function (c) { return DAY[c]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
      for (var d = today; ; d = Cal.add(d, 1)) if (o.repeat.byweekday.indexOf(Cal.wd(d)) >= 0) { o.date = d; break; }
    }) ||
    cut(new RegExp('每(?:个)?月(?:的)?' + N + '[日号]?'), function (q) { rep('monthly'); var g = day(q[1] + '号', today); o.date = g ? g.date : ''; }) ||
    cut(new RegExp('每年(?:的)?((?:农历|阴历)?(?:正|冬|腊|' + N + ')月(?:初|廿)?' + N + '[日号]?)'), function (q) {
      var lun = /农历|阴历|初|廿|正|腊|冬/.test(q[1]), g = day(q[1], today); if (!g) return false; rep(lun ? 'lunar' : 'yearly'); o.date = g.date < today ? Cal.addMonth(g.date, 12) : g.date;
    }) ||
    cut(new RegExp('每(?:隔)?' + N + '天|每天|天天|每日'), function (q) { rep('daily', q[1] ? num(q[1]) : 1); }) ||
    cut(/每周|每星期/, function () { rep('weekly'); }) || cut(/每个?月/, function () { rep('monthly'); }) || cut(/每年/, function () { rep('yearly'); });
    // 多少分钟、小时后
    cut(new RegExp('(半|' + N + ')个?(分钟|小时|钟头)(?:以?后|之后)'), function (q) {
      if (now == null) return false; var u = q[3] === '分钟' ? 1 : 60, t = now + (q[1] === '半' ? 30 : num(q[1]) * u); o.date = Cal.add(today, Math.floor(t / 1440)); o.start = Cal.hm(t % 1440);
    });
    // 日期，和“到”后面的第二个日期
    var g = day(s, today);
    if (g && !(o.repeat && o.date)) {
      o.date = g.date; eat(g.at, g.len); at = g.at + 1;
      var z = s.slice(at).match(/^\s*(?:到|至|—|~|-)\s*/), h = z && day(s.slice(at + z[0].length), g.date);
      if (h && h.at === 0 && h.date > o.date) { o.endDate = h.date; eat(at - 1, 1 + z[0].length + h.len); }
      if (o.repeat && o.repeat.freq === 'yearly' && Cal.lunar(o.date) && /农历|阴历/.test(text)) o.repeat.freq = 'lunar';
    }
    // 几点到几点
    var P = '(凌晨|清晨|早上|早晨|早|上午|中午|下午|傍晚|晚上|晚)?\\s*', T = N + '(?:[:：](\\d{2})|[点时](?:钟|整)?(半|一刻|三刻|' + N + '分?)?)';
    var mins = function (h, c, z) { return h * 60 + (c ? +c : !z ? 0 : z === '半' ? 30 : z === '一刻' ? 15 : z === '三刻' ? 45 : num(z.replace('分', ''))); };
    cut(new RegExp(P + T + '(?:\\s*(?:到|至|—|~|-)\\s*' + P + T + ')?'), function (q) {
      var h = num(q[2]); if (h > 24 || h == null) return false;
      var a = mins(ampm(q[1], h), q[3], q[4]); if (!q[1] && h >= 1 && h <= 6 && !/^0/.test(q[2])) a += 720;       // 光说“三点”，按下午
      if (a >= 1440) return false; o.start = Cal.hm(a);
      if (q[7]) { var k = num(q[7]), b = mins(ampm(q[6], k), q[8], q[9]); if (b <= a && b + 720 < 1440) b += 720; if (b > a) o.end = Cal.hm(b); }
    }) || cut(/中午/, function () { if (!o.date) return false; o.start = '12:00'; });
    if (o.start) { o.allDay = false; if (!o.date) o.date = now != null && Cal.min(o.start) <= now && !o.repeat ? Cal.add(today, 1) : today; if (!o.end) o.end = Cal.hm(Math.min(1439, Cal.min(o.start) + 60)); }
    if (o.repeat && !o.date) o.date = today;
    if (o.repeat && o.repeat.freq === 'weekly' && !o.repeat.byweekday.length) o.repeat.byweekday = [Cal.wd(o.date)];
    if (o.remind && !o.date) o.remind = null;
    o.title = s.replace(/\u0001/g, ' ').replace(/(^|\s)(早上|上午|下午|晚上|中午|傍晚|早|晚)(?=\s)/g, ' ').replace(/^[\s，,。、；;：:的]+|[\s，,。、；;：:]+$/g, '').replace(/^(要|去参加)\s*/, '').replace(/[，,、；;。]\s*[，,、；;。]/g, '，').replace(/\s*([，。、；])\s*/g, '$1').replace(/\s+/g, ' ').trim() || String(text).trim();
    return o;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = W; else root.When = W;
})(typeof window !== 'undefined' ? window : this, typeof window !== 'undefined' ? window.Cal : require(typeof __hooks !== 'undefined' ? __hooks + '/cal.js' : './cal.js'));
