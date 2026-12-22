// 主界面和桌面小部件共用的小函数
(function () {
  const C = Cal, U = window.UI = {};
  U.copy = v => v == null ? v : JSON.parse(JSON.stringify(v));                    // 有些手机的浏览器内核旧，不用新函数
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.time = t => { if (Net.prefs.timeFmt !== '12') return t; const h = +t.slice(0, 2); return (h < 6 ? '凌晨' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上') + (h % 12 || 12) + t.slice(2); };
  U.md = d => `${Math.abs(C.diff(Net.today(), d)) > 300 && d.slice(0, 4) !== Net.today().slice(0, 4) ? d.slice(0, 4) + '年' : ''}${+d.slice(5, 7)}月${+d.slice(8)}日`;
  U.day = d => { const t = Net.today(), n = C.diff(t, d); return n === 0 ? '今天' : n === 1 ? '明天' : n === 2 ? '后天' : n === -1 ? '昨天' : U.md(d); };
  U.wk = d => '周' + C.WK[C.wd(d)];
  U.span = i => i.to > i.date ? `${U.md(i.date)}到${U.md(i.to)}` : U.day(i.date);
  U.clock = i => i.allDay ? '' : U.time(i.start) + (i.end && i.end !== i.start ? '–' + U.time(i.end) : '');
  U.remind = (n, all) => all ? n === 0 ? '当天 9:00' : n === 1440 ? '前一天 9:00' : `提前 ${Math.round(n / 1440)} 天` : n === 0 ? '准时' : n % 1440 === 0 ? `提前 ${n / 1440} 天` : n % 60 === 0 ? `提前 ${n / 60} 小时` : n === 30 ? '提前半小时' : `提前 ${n} 分钟`;
  U.repeat = t => {
    const r = t.repeat; if (!r) return ''; const n = r.interval || 1, d = t.date, e = r.end || {};
    const s = { daily: n > 1 ? `每 ${n} 天` : '每天', weekly: (n > 1 ? `每 ${n} 周的` : '每') + (r.byweekday && r.byweekday.length ? r.byweekday : [C.wd(d)]).slice().sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(x => '周' + C.WK[x]).join('、'), monthly: (n > 1 ? `每 ${n} 个月的 ` : '每月 ') + +d.slice(8) + ' 号', yearly: (n > 1 ? `每 ${n} 年的 ` : '每年 ') + `${+d.slice(5, 7)}月${+d.slice(8)}日`, lunar: '每年' + C.lunarName(d).replace('闰', ''), workday: '每个工作日' }[r.freq];
    return s + (e.type === 'until' ? `，到${U.md(e.until)}` : e.type === 'count' ? `，共 ${e.count} 次` : '');
  };
  U.ICON = {};
  for (const [k, v] of Object.entries({ list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.8 6l1 1 1.7-2M3.8 12l1 1 1.7-2M3.8 18l1 1 1.7-2"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', pen: '<path d="M4 20l1-4.2L16.2 4.6a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L8.2 19z"/>', me: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>', l: '<path d="M14.5 6l-6 6 6 6"/>', r: '<path d="M9.5 6l6 6-6 6"/>', x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', bell: '<path d="M6.5 16v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14z"/><path d="M10.2 20.6a2 2 0 0 0 3.6 0"/>', rep: '<path d="M17 3.5l3 3-3 3"/><path d="M4 11V9.5a3 3 0 0 1 3-3h13M7 20.5l-3-3 3-3"/><path d="M20 13v1.5a3 3 0 0 1-3 3H4"/>', dots: '<circle cx="5.5" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18.5" cy="12" r=".9"/>', sync: '<path d="M19.5 9A8 8 0 0 0 5 8.5M4.5 15A8 8 0 0 0 19 15.5"/><path d="M5 4.5v4h4M19 19.5v-4h-4"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.600 1.600M16.400 16.400L18 18M18 6l-1.600 1.600M7.600 16.400L6 18"/>', lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', open: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.700-1.5"/>', off: '<path d="M12 3.5v7.5M7 6.5a7.5 7.5 0 1 0 10 0"/>', plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="M7 10l5 5 5-5"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', win: '<rect x="4" y="5" width="16" height="13.5" rx="2.5"/><path d="M4 9.5h16"/>' })) U.ICON[k] = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${v}</svg>`;

  // 清单分组。过期、今天、明天、七天内、更晚、没定日期、最近完成
  U.groups = (o = {}) => {
    const t = Net.today(), g = { over: [], today: [], tomorrow: [], week: [], later: [], none: [], done: [] };
    for (const k of Net.list()) {
      if (!k.date) { (k.done ? g.done : g.none).push(C.inst(k, '')); continue; }
      if (k.repeat) { for (const d of Object.keys(k.ex || {})) if (k.ex[d].done && !k.ex[d].deleted && C.diff(d, t) < 8) g.done.push(C.inst(k, d)); }
      for (const i of C.current(k, t)) {
        if (i.done) { g.done.push(i); continue; }
        const n = C.diff(t, i.date); (i.to < t ? g.over : n <= 0 ? g.today : n === 1 ? g.tomorrow : n <= 7 ? g.week : g.later).push(i);
      }
    }
    const by = o.sort === 'title' ? (a, b) => a.title.localeCompare(b.title, 'zh') : o.sort === 'new' ? (a, b) => b.t.cu - a.t.cu : C.order;
    for (const k in g) g[k].sort(k === 'done' ? (a, b) => b.doneAt - a.doneAt : by);
    g.done = g.done.filter(i => Date.now() - i.doneAt < 8 * 864e5).slice(0, 60);
    return g;
  };
  U.GN = { over: '已过期', today: '今天', tomorrow: '明天', week: '七天内', later: '更晚', none: '没定日期', done: '已完成' };
  // 打勾和取消打勾
  U.check = i => {
    const t = U.copy(i.t), v = !i.done, now = Date.now();
    if (t.repeat) { t.ex = t.ex || {}; t.ex[i.orig] = { ...t.ex[i.orig], done: v, doneAt: v ? now : 0 }; } else { t.done = v; t.doneAt = v ? now : 0; }
    Net.put(t); return v;
  };
  // 改一条日程。重复的分“只这一次”和“整个重复”
  U.change = (i, p, all) => {
    const t = U.copy(i.t);
    if (t.repeat && !all) { const { title, notes, allDay, start, end, remind } = i; t.ex = t.ex || {}; t.ex[i.orig] = { ...t.ex[i.orig], title, notes, allDay, start, end, remind, date: i.date, endDate: i.to > i.date ? i.to : '', ...p, moved: true }; delete t.ex[i.orig].repeat; delete t.ex[i.orig].deleted; }
    else if (t.repeat && p.date) {
      const n = C.diff(i.date, p.date), sp = p.endDate && p.endDate > p.date ? C.diff(p.date, p.endDate) : 0, same = !('repeat' in p) || JSON.stringify(p.repeat) === JSON.stringify(t.repeat);
      if (n && same && t.repeat.freq === 'weekly') t.repeat.byweekday = (t.repeat.byweekday || []).map(d => ((d + n) % 7 + 7) % 7).sort();
      const base = C.add(t.date, n), ex = {}; for (const k in t.ex || {}) ex[C.add(k, n)] = t.ex[k];
      Object.assign(t, p, same ? { repeat: t.repeat } : {}, { date: base, endDate: sp ? C.add(base, sp) : '', ex: t.repeat && t.repeat.freq === 'lunar' && n ? {} : ex });
      if (t.repeat) t.done = false;
    } else Object.assign(t, p);
    if (!t.repeat) t.ex = {};
    Net.put(t); return t;
  };
  U.remove = (i, all) => { const t = U.copy(i.t); if (t.repeat && !all) { t.ex = t.ex || {}; t.ex[i.orig] = { ...t.ex[i.orig], deleted: true }; } else t.deleted = true; Net.put(t); };
  U.back = old => { const now = Net.tasks.get(old.id); Net.put({ ...U.copy(old), cu: (now || old).cu }); };      // 撤销：放回改之前的样子
  U.theme = v => document.documentElement.dataset.theme = v === 'dark' ? 'dark' : 'light';
})();
