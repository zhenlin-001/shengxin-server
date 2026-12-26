{
const C = Cal, N = Net, U = UI, I = U.ICON, esc = U.esc, $ = i => document.getElementById(i), root = document.documentElement;
const inApp = location.hostname === 'appassets.androidplatform.net', desk = window.desk || null, sxa = window.SXA || null;
const S = { tab: 'cal', cur: N.today(), scroll: null, shut: { done: 1 }, info: null, imp: null, res: null, fresh: null, ver: window.SX_CODE || 0 };
let sheet = null, D = null, K = new Map(), gate = 'login', wide = false;
const P = () => N.prefs, isWide = () => !inApp && innerWidth >= 900;
const toast = (t, act, f) => { const b = $('toast'); b.innerHTML = `<span>${esc(t)}</span>${act ? `<button>${esc(act)}</button>` : ''}`; b.hidden = false; if (act) b.lastChild.onclick = () => { b.hidden = true; f(); }; clearTimeout(toast.t); toast.t = setTimeout(() => b.hidden = true, act ? 6000 : 2800); };
const face = () => N.face() ? `<img src="${esc(N.face())}" alt="">` : esc((N.me.name || N.account() || '我').slice(0, 1).toUpperCase());
const seg = (a, cur, l) => `<div class="seg" role="group">${l.map(([v, t]) => `<button type="button" data-a="${a}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const sw = (a, on, t, sub) => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" data-a="${a}"><span class="grow">${t}${sub ? `<small>${sub}</small>` : ''}</span><em></em></button>`;
const keep = l => (l.forEach(i => K.set(i.key, i)), l), ck = i => `<button class="ck" data-a="check" data-k="${i.key}" aria-label="${i.done ? '取消完成' : '完成'}"></button>`;

// ---------- 清单 ----------
const row = (i, o = {}) => `<div class="row ${i.done ? 'done' : ''}">${ck(i)}<button class="t" data-a="open" data-k="${i.key}"><b>${esc(i.title) || '没写标题'}</b><span>${[i.allDay || !i.date ? '' : U.clock(i), i.to > i.date ? U.span(i) : '', i.t.repeat ? I.rep + U.repeat(i.t) : '', i.remind.length && i.date && !i.done ? I.bell : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</span></button>${o.date && i.date ? `<span class="d">${U.day(i.date)}${Math.abs(C.diff(N.today(), i.date)) < 8 && C.diff(N.today(), i.date) > 2 ? ' ' + U.wk(i.date) : ''}</span>` : ''}</div>`;
function listHtml() {
  const g = U.groups(); let h = '';
  for (const k of ['over', 'today', 'tomorrow', 'week', 'later', 'none', 'done']) {
    if (!g[k].length) continue; keep(g[k]);
    h += `<div class="grp g-${k}"><div class="gh ${S.shut[k] ? 'shut' : ''}"><button class="gh" style="width:auto" data-a="fold" data-v="${k}" aria-expanded="${!S.shut[k]}">${I.down}${U.GN[k]} <span class="n">${g[k].length}</span></button>${k === 'over' ? '<button class="lnk" data-a="roll">都挪到今天</button>' : ''}</div>${S.shut[k] ? '' : g[k].map(i => row(i, { date: !/^(today|tomorrow)$/.test(k) })).join('')}</div>`;
  }
  return h || `<div class="empty"><b>没有要做的事</b>${wide ? '在上面输入一句话，回车就记下' : '点下面的话筒，说一句就记下'}</div>`;
}

// ---------- 日历 ----------
const w0 = d => C.add(d, -((C.wd(d) - P().weekStart + 7) % 7)), wkn = () => [0, 1, 2, 3, 4, 5, 6].map(i => C.WK[(i + +P().weekStart) % 7]);
const cell = (d, o = {}) => { const s = P().lunar ? C.sub(d) : { t: '' }, r = P().holiday ? C.rest(d) : ''; return `<div class="dy ${d === N.today() ? 'today' : ''} ${o.out ? 'out' : ''} ${o.sel ? 'sel' : ''} ${o.dot ? 'dot' : ''}" data-day="${d}" data-a="${o.a || 'day'}" data-v="${d}" role="button" tabindex="0" aria-label="${U.md(d)} ${U.wk(d)}"><span class="c"><b>${+d.slice(8)}</b>${s.t ? `<small class="${s.f ? 'f' : ''}">${s.t}</small>` : ''}${r ? `<i class="rb ${r === '班' ? 'w' : ''}">${r}</i>` : ''}</span></div>`; };
const evCls = i => (i.allDay || i.to > i.date ? 'all' : '') + (i.done ? ' done' : '');
function monthHtml(h) {
  const m = S.cur.slice(0, 7), a = w0(m + '-01'), rows = Math.ceil((C.diff(a, C.addMonth(m + '-01', 1))) / 7), rh = (h - 26) / rows, top = wide ? 36 : 45, lh = wide ? 24 : 18, max = Math.max(1, Math.floor((rh - top) / (lh + 2)));
  const all = keep(C.expand(N.list(), a, C.add(a, rows * 7 - 1))); let o = '';
  for (let r = 0; r < rows; r++) {
    const s = C.add(a, r * 7), e = C.add(s, 6), segs = all.filter(i => i.date <= e && i.to >= s).map(i => ({ i, x: Math.max(0, C.diff(s, i.date)), y: Math.min(6, C.diff(s, i.to)) })).sort((p, q) => (q.y - q.x) - (p.y - p.x) || p.i.done - q.i.done || C.order(p.i, q.i)), used = [];
    for (const g of segs) { let l = 0; while ((used[l] = used[l] || []).some(u => u.x <= g.y && u.y >= g.x)) l++; g.l = l; used[l].push(g); }
    const more = [0, 0, 0, 0, 0, 0, 0], over = g => { g.hide = 1; for (let c = g.x; c <= g.y; c++) more[c]++; }; segs.filter(g => g.l >= max).forEach(over);
    for (let again = 1; again;) { again = 0; for (const g of segs) if (!g.hide && g.l === max - 1 && more.slice(g.x, g.y + 1).some(Boolean)) { over(g); again = 1; } }   // 放不下时，最后一行让给“+几”
    o += `<div class="wr">${[0, 1, 2, 3, 4, 5, 6].map(c => { const d = C.add(s, c); return cell(d, { out: d.slice(0, 7) !== m }); }).join('')}<div class="evs" style="--lh:${lh}px">${segs.filter(g => !g.hide).map(g => `<div class="ev ${evCls(g.i)} ${g.i.date < s ? 'pre' : ''} ${g.i.to > e ? 'post' : ''}" style="grid-column:${g.x + 1}/${g.y + 2};grid-row:${g.l + 1}" data-a="${wide ? 'open' : 'evday'}" data-k="${g.i.key}" data-drag>${wide && !g.i.allDay ? `<i>${U.time(g.i.start)}</i>` : ''}${esc(g.i.title)}</div>`).join('')}${more.map((n, c) => n ? `<div class="more" style="grid-column:${c + 1};grid-row:${max}">+${n}</div>` : '').join('')}</div></div>`;
  }
  return `<div class="wkh">${wkn().map(x => `<span>${x}</span>`).join('')}</div><div class="mon">${o}</div>`;
}
const it = i => `<div class="it ${evCls(i)}" data-a="open" data-k="${i.key}" data-drag>${ck(i)}<span>${i.allDay ? '' : `<i>${U.time(i.start)}</i>`}${esc(i.title)}</span></div>`;
function weekHtml() {
  const s = w0(S.cur), e = C.add(s, 6), all = keep(C.expand(N.list(), s, e)), m = S.cur.slice(0, 7), a = w0(m + '-01'), t = N.today(); let mini = `<div class="w">${wkn().map(x => `<span>${x}</span>`).join('')}</div>`;
  for (let r = 0; r < 6; r++) { const b = C.add(a, r * 7); if (r === 5 && b.slice(0, 7) !== m && s !== b) continue; mini += `<div class="${b === s ? 'cur' : ''}">${[0, 1, 2, 3, 4, 5, 6].map(c => { const d = C.add(b, c); return `<button class="${d.slice(0, 7) !== m ? 'o' : ''} ${d === t ? 't' : ''}" data-a="cur" data-v="${d}" aria-label="${U.md(d)}">${+d.slice(8)}</button>`; }).join('')}</div>`; }
  return `<div class="week"><div class="wd mini">${mini}</div>${[0, 1, 2, 3, 4, 5, 6].map(c => {
    const d = C.add(s, c), l = P().lunar ? C.sub(d) : { t: '' }, r = P().holiday ? C.rest(d) : '';
    return `<div class="wd ${d === t ? 'now' : ''}" data-day="${d}" data-a="day" data-v="${d}"><div class="h"><b>${U.wk(d)}</b><span>${+d.slice(8)}</span>${r ? `<i class="rb ${r === '班' ? 'w' : ''}">${r}</i>` : ''}<small class="${l.f ? 'f' : ''}">${l.t}</small></div><div class="l">${all.filter(i => i.date <= d && i.to >= d).sort((x, y) => x.done - y.done || C.order(x, y)).map(it).join('')}</div></div>`;
  }).join('')}</div>`;
}
const HH = 56;
function dayHtml() {
  const d = S.cur, s = w0(d), wk = C.expand(N.list(), s, C.add(s, 6)), all = keep(C.expand(N.list(), d, d)), flat = all.filter(i => i.allDay || i.to > i.date).sort((a, b) => a.done - b.done || C.order(a, b)), tim = all.filter(i => !flat.includes(i)).map(i => ({ i, a: C.min(i.start), b: Math.max(C.min(i.end), C.min(i.start) + 25) }));
  let grp = [], end = -1; const lay = () => { const cols = []; for (const x of grp) { let c = 0; while (cols[c] > x.a) c++; x.c = c; cols[c] = x.b; } grp.forEach(x => x.n = cols.length); grp = []; };
  for (const x of tim) { if (x.a >= end) { lay(); end = -1; } grp.push(x); end = Math.max(end, x.b); } lay();
  const now = C.min(N.now());
  return `<div class="wkh strip" style="padding-bottom:0">${wkn().map(x => `<span style="padding:0">${x}</span>`).join('')}</div><div class="strip">${[0, 1, 2, 3, 4, 5, 6].map(c => { const x = C.add(s, c); return cell(x, { a: 'cur', sel: x === d, dot: wk.some(i => !i.done && i.date <= x && i.to >= x) }); }).join('')}</div>${flat.length ? `<div class="allday">${flat.map(it).join('')}</div>` : ''}
  <div class="tl" id="tl" style="--hh:${HH}px"><div class="in">${[...Array(24)].map((_, h) => `<span class="hr" style="top:${h * HH}px">${P().timeFmt === '12' ? U.time(C.pad(h) + ':00').replace(':00', '点') : C.pad(h) + ':00'}</span>`).join('')}<div class="ar" id="ar" data-day="${d}" data-a="slot">${tim.map(x => `<div class="bl ${x.i.done ? 'done' : ''} ${x.b - x.a < 45 ? 'tiny' : ''}" style="top:${x.a / 60 * HH}px;height:${Math.max(22, (x.b - x.a) / 60 * HH - 2)}px;left:${x.c / x.n * 100}%;width:calc(${100 / x.n}% - 3px)" data-a="open" data-k="${x.i.key}" data-drag>${esc(x.i.title)}<small>${U.clock(x.i)}</small></div>`).join('')}${d === N.today() ? `<div class="nowl" style="top:${now / 60 * HH}px"></div>` : ''}</div></div></div>`;
}
const move = n => { const c = P().cal; S.cur = c === 'month' ? C.addMonth(S.cur, n) : C.add(S.cur, c === 'week' ? 7 * n : n); S.scroll = null; draw(); };

// ---------- 画面 ----------
function draw() {
  if (!N.me) { $('app').hidden = true; $('gate').hidden = false; if (!$('gate').firstChild || S.gate !== gate) drawGate(); return; }
  $('gate').hidden = true; $('gate').innerHTML = ''; $('app').hidden = false; wide = isWide(); root.classList.toggle('wide', wide); U.theme(P().theme); sxa && sxa.bar(P().theme === 'dark'); document.querySelector('meta[name=theme-color]').content = P().theme === 'dark' ? '#1D1B18' : '#FBF9F5';
  if (drag) return; K = new Map(); const b = $('body'), tl = $('tl'), top = tl ? tl.scrollTop : null, st = b.scrollTop, tab = wide && S.tab === 'list' ? 'cal' : S.tab; b.className = 'body ' + (tab === 'cal' ? 'fix' : '');
  const busy = N.dirty.size && !N.online ? '没联网，联网后自动同步' : '';
  $('hd').innerHTML = tab === 'cal' ? `<div class="grow"><h2>${P().cal === 'day' ? U.md(S.cur) : `${S.cur.slice(0, 4)}年${+S.cur.slice(5, 7)}月`}</h2></div>${wide ? `<button class="ib" data-a="prev" aria-label="往前">${I.l}</button><button class="ib" data-a="next" aria-label="往后">${I.r}</button>` : ''}${S.cur !== N.today() ? '<button class="btn q s" data-a="now">今天</button>' : ''}${seg('view', P().cal, [['month', '月'], ['week', '周'], ['day', '日']])}` : tab === 'list' ? `<div class="grow"><h2>清单</h2></div><small>${U.md(N.today())} ${U.wk(N.today())}　${P().lunar ? C.lunarName(N.today()).slice(2) : ''}</small>` : `<div class="grow"><h2>我的</h2></div>${wide ? '<button class="btn q s" data-a="tab" data-v="cal">返回日历</button>' : ''}`;
  if (tab === 'cal') { const c = P().cal; b.innerHTML = c === 'week' ? weekHtml() : c === 'day' ? dayHtml() : monthHtml(b.clientHeight - 4); if (c === 'day') { const t = $('tl'); t.scrollTop = top != null && S.scroll === S.cur ? top : Math.max(0, ((S.cur === N.today() ? Math.min(C.min(N.now()) / 60 - 1.5, 15) : 8) * HH)); S.scroll = S.cur; } }
  else { b.innerHTML = tab === 'list' ? (busy ? `<p class="soft sm">${busy}</p>` : '') + listHtml() : meHtml(); b.scrollTop = st; }
  $('dock').innerHTML = [['list', '清单', I.list], ['cal', '日历', I.cal]].map(tabBtn).join('') + `<button class="mic" id="mic" aria-label="说一句">${I.mic}</button><button data-a="type">${I.pen}打字</button>` + tabBtn(['me', '我的', I.me]);
  if (wide) drawSide(busy); plan();
}
const tabBtn = ([v, t, i]) => `<button data-a="tab" data-v="${v}" class="${S.tab === v ? 'on' : ''}">${i}${t}</button>`;
function drawSide(busy) {
  const s = $('side'), sc = s.querySelector('.sc'), y = sc ? sc.scrollTop : 0;
  if (!sc) s.innerHTML = `<div class="top"><h2>清单</h2></div><form class="quick" id="quick"><button type="button" class="mic" data-a="mic" aria-label="说一句">${I.mic}</button><input id="q" autocomplete="off" maxlength="500" placeholder="说一句或打一句，回车记下" aria-label="添加日程"></form><div class="sc"></div><div class="ft"></div>`;
  s.querySelector('.sc').innerHTML = listHtml(); s.querySelector('.sc').scrollTop = y;
  s.querySelector('.ft').innerHTML = `<button class="ava" data-a="tab" data-v="me" aria-label="我的">${face()}</button><span class="grow" style="padding-left:8px">${busy || (N.busy ? '同步中' : N.online ? '已同步' : '没连上服务器')}</span>${desk ? `<button class="ib" data-a="widget" aria-label="找到桌面小部件" title="找到桌面小部件">${I.win}</button>` : ''}<button class="ib" data-a="sync" aria-label="同步" title="同步">${I.sync}</button>`;
}
function drawGate() {
  S.gate = gate; const r = gate === 'reg'; $('gate').innerHTML = `<form id="gf"><h1>省心</h1><p>说一句，日程就记好了</p>${r ? '<input id="gc" placeholder="邀请码" autocomplete="off" autocapitalize="characters" aria-label="邀请码"><input id="gn" placeholder="怎么称呼你" autocomplete="name" aria-label="称呼">' : ''}<input id="ga" placeholder="手机号或邮箱" autocomplete="username" autocapitalize="off" aria-label="手机号或邮箱"><input id="gp" type="password" placeholder="${r ? '设个密码，至少 8 位' : '密码'}" autocomplete="${r ? 'new-password' : 'current-password'}" aria-label="密码"><p class="err" id="ge" role="alert"></p><button class="btn">${r ? '注册并登录' : '登录'}</button><button type="button" class="lnk" data-a="gate">${r ? '已经有账号，去登录' : '第一次用，去注册'}</button></form>`;
}

// ---------- 弹层 ----------
const show = (h, still) => { $('sheet').innerHTML = `<div class="veil" data-a="veil"><div class="sheet ${still ? 'still' : ''}" role="dialog" aria-modal="true">${h}</div></div>`; };
const head = (t, extra = '') => `<div class="sh"><h3>${t}</h3>${extra}<button class="ib" data-a="close" aria-label="关闭">${I.x}</button></div>`;
const close = () => { if (sheet === 'rec') Voice.cancel(); sheet = null; D = null; S.res = null; $('sheet').innerHTML = ''; };
function pop(still) {
  const s = sheet; if (!s) return; if (s === 'edit') return drawEdit(still); if (s === 'res') return drawRes(still); if (s === 'day') return drawDay(still);
}
function drawDay(still) { const l = keep(C.expand(N.list(), D.day, D.day)).sort((a, b) => a.done - b.done || C.order(a, b)); show(head(`${U.day(D.day)}　${U.wk(D.day)}<div class="soft sm" style="font-weight:400">${C.lunarName(D.day)}${C.rest(D.day) ? '　' + { 休: '放假', 班: '调休上班' }[C.rest(D.day)] : ''}</div>`) + (l.map(i => row(i)).join('') || '<p class="soft" style="padding:10px 0 4px">这天没有安排</p>') + `<div class="acts"><button class="btn q" data-a="todayview" data-v="${D.day}">看这天</button><button class="btn" data-a="new" data-v="${D.day}">在这天加一条</button></div>`, still); }

// 编辑
const RT = [0, 5, 10, 15, 30, 60, 1440], RA = [0, 1440], FQ = [['', '不重复'], ['daily', '每天'], ['weekly', '每周'], ['monthly', '每月'], ['yearly', '每年'], ['lunar', '每年农历'], ['workday', '每个工作日']];
function edit(i, o) {
  D = i ? { i, title: i.title, notes: i.notes, date: i.date, endDate: i.to > i.date ? i.to : '', allDay: !i.date || i.allDay, start: i.start, end: i.end, remind: [...i.remind], repeat: U.copy(i.t.repeat) } : { i: null, title: '', notes: '', date: '', endDate: '', allDay: true, start: '09:00', end: '10:00', remind: [], repeat: null, ...o };
  D.was = JSON.stringify({ ...D, i: 0 }); sheet = 'edit'; pop(); if (!i && !inApp) $('eT').focus();
}
function drawEdit(still) {
  const d = D, t = N.today(), r = d.repeat, box = document.querySelector('.sheet'), y = still && box ? box.scrollTop : 0, qs = [[t, '今天'], [C.add(t, 1), '明天'], [C.add(t, ((8 - C.wd(t)) % 7 || 7)), '下周一'], ['', '不定日期']], list = d.allDay ? RA : RT;
  show(head(d.i ? '改日程' : '加一条') + `<form id="ef"><textarea class="tt" id="eT" rows="1" maxlength="500" placeholder="要做什么" aria-label="要做什么">${esc(d.title)}</textarea>
  <div class="fd"><span>哪天${d.date ? `<b class="grow" style="color:var(--ink)">${U.md(d.date)} ${U.wk(d.date)}${d.endDate ? ` 到 ${U.md(d.endDate)} ${U.wk(d.endDate)}` : ''}</b>` : ''}</span><div class="chips">${qs.map(([v, n]) => `<button type="button" data-a="eq" data-v="${v}" class="${v === d.date && !d.endDate ? 'on' : ''}">${n}</button>`).join('')}</div></div>
  <div class="two fd"><label><input type="date" id="eD" value="${d.date}" aria-label="开始日期"></label><label>${d.date ? `<input type="date" id="eE" value="${d.endDate || d.date}" min="${d.date}" aria-label="结束日期">` : ''}</label></div>
  ${d.date ? sw('eall', d.allDay, '全天') + (d.allDay ? '' : `<div class="two"><input type="time" id="eS" value="${d.start}" aria-label="开始时间"><input type="time" id="eN" value="${d.end}" aria-label="结束时间"></div>`) + `
  <div class="fd"><span>提醒（可以多选）</span><div class="chips">${[...new Set([...list, ...d.remind])].sort((a, b) => a - b).map(n => `<button type="button" data-a="erem" data-v="${n}" class="${d.remind.includes(n) ? 'on' : ''}">${U.remind(n, d.allDay)}</button>`).join('')}</div></div>
  <label class="fd"><span>重复</span><select id="eR">${FQ.map(([v, n]) => `<option value="${v}" ${(r ? r.freq : '') === v ? 'selected' : ''}>${v === 'lunar' && C.lunar(d.date) ? n + ' ' + C.lunarName(d.date).slice(2) : n}</option>`).join('')}</select></label>
  ${r ? `${r.freq === 'weekly' ? `<div class="chips" style="margin-top:8px">${[1, 2, 3, 4, 5, 6, 0].map(n => `<button type="button" data-a="ewd" data-v="${n}" class="${r.byweekday.includes(n) ? 'on' : ''}" aria-label="周${C.WK[n]}">${C.WK[n]}</button>`).join('')}</div>` : ''}<div class="two" style="margin-top:8px">${/lunar|workday/.test(r.freq) ? '' : `<label class="sm soft">每隔几${{ daily: '天', weekly: '周', monthly: '个月', yearly: '年' }[r.freq]}<input type="number" id="eI" min="1" max="99" value="${r.interval || 1}"></label>`}<label class="sm soft">到哪天为止（不填就一直重复）<input type="date" id="eU" value="${r.end && r.end.type === 'until' ? r.end.until : ''}" min="${d.date}"></label></div><p class="soft sm" style="margin-top:6px">${U.repeat({ ...d })}</p>` : ''}` : ''}
  <label class="fd"><span>备注</span><textarea id="eM" rows="2" maxlength="10000" placeholder="地点、电话、要带的东西">${esc(d.notes)}</textarea></label>
  <div class="acts">${d.i ? '<button type="button" class="btn red" data-a="edel">删除</button>' : ''}<button class="btn">保存</button></div></form>`, still);
  const x = $('eT'); const fit = () => { x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px'; }; fit(); x.oninput = () => { D.title = x.value.replace(/\n/g, ' '); fit(); }; document.querySelector('.sheet').scrollTop = y;
}
const norm = d => { const o = { title: d.title.trim(), notes: d.notes.trim(), date: d.date, endDate: d.endDate > d.date ? d.endDate : '', allDay: !d.date || d.allDay, start: '', end: '', remind: d.date ? d.remind : [], repeat: d.date ? d.repeat : null }; if (!o.allDay) { o.start = d.start || '09:00'; o.end = d.end || ''; if (!o.endDate && o.end <= o.start) o.end = C.hm(C.min(o.start) + 60); } if (o.repeat && o.repeat.freq === 'weekly' && !o.repeat.byweekday.length) o.repeat.byweekday = [C.wd(o.date)]; return o; };
const scope = (t, one, all) => { sheet = 'ask'; S.ask = { one, all }; show(head(t) + '<div class="acts" style="flex-direction:column;margin-top:8px"><button class="btn" data-a="one">只这一次</button><button class="btn q" data-a="all">整个重复都这样</button></div>'); };
function saveEdit() {
  const p = norm(D), i = D.i; if (!p.title) { toast('先写要做什么'); $('eT').focus(); return; }
  if (!i) { const t = N.fresh(p); N.put(t); close(); jump(p.date); return toast(p.date ? `已加到${U.day(p.date)}` : '已加到清单'); }
  const old = U.copy(i.t), run = all => { close(); U.change(i, all || !i.t.repeat ? p : { ...p, repeat: undefined }, all); toast('已保存', '撤销', () => U.back(old)); };
  if (!i.t.repeat) return run(true); if (JSON.stringify(p.repeat) !== JSON.stringify(i.t.repeat)) return run(true);
  scope('这是重复的日程，改哪些？', () => run(false), () => run(true));
}
function del(i) { const old = U.copy(i.t), run = all => { close(); U.remove(i, all); toast('已删除', '撤销', () => U.back(old)); }; i.t.repeat ? scope('这是重复的日程，删哪些？', () => run(false), () => run(true)) : run(true); }
const jump = d => { if (d && !wide && S.tab === 'cal') { S.cur = d; S.scroll = null; draw(); } };

// ---------- 说一句 ----------
let recAt = 0, holding = false, lim;
async function rec() {
  if (sheet === 'rec') return; close(); sheet = 'rec'; recAt = Date.now();
  show(`<div class="rec"><h3 id="rT">在听</h3><p id="rN">比如：下周三下午三点跟顺德开会，提前十分钟叫我</p><button class="big" id="rB" data-a="recend" aria-label="说完了">${I.mic}</button><button class="lnk" data-a="close">取消</button></div>`);
  try { await Voice.start(v => { const b = $('rB'); if (b) b.style.setProperty('--v', Math.min(1, v * 2.2).toFixed(2)); }); navigator.vibrate && navigator.vibrate(18); if (sheet !== 'rec') Voice.cancel(); clearTimeout(lim); lim = setTimeout(() => sheet === 'rec' && recEnd(), 60000); }
  catch (e) { close(); toast(e.message); }
}
function recEnd() { clearTimeout(lim); if (sheet !== 'rec') return; const r = Voice.stop(); if (r.why) { close(); return toast(r.why); } say(r.wav); }
async function say(x, quiet) {
  if (!quiet) { sheet = 'wait'; show(`<div class="rec"><h3>${typeof x === 'string' ? '在记' : '在听写'}</h3><p>${typeof x === 'string' ? esc(x) : '马上就好'}</p><div class="big wait">${I.mic}</div><button class="lnk" data-a="close">算了</button></div>`, true); }
  const mine = S.turn = (S.turn || 0) + 1; let j;
  try { j = await N.say(x); } catch (e) {
    if (!quiet && sheet !== 'wait' || mine !== S.turn) return; if (e.code === 401) return;
    sheet = 'fail'; S.again = x; return show(head(e.code === 424 && /还没配置/.test(e.message) ? '语音还没开通' : '没记上') + `<p class="soft">${esc(e.message)}${/还没配置/.test(e.message) ? (N.admin ? '。到“我的”里填一次就行，打字不受影响。' : '。请管理员在“我的”里填一次，打字不受影响。') : ''}</p><div class="acts"><button class="btn q" data-a="type">改打字</button><button class="btn" data-a="again">再试一次</button></div>`);
  }
  if (!quiet && sheet !== 'wait' || mine !== S.turn) return;
  if (!j.items.length) { sheet = 'none'; return show(head({ edit: '改日程请点开那一条', ask: '安排在日历里看', quiet: '没听清' }[j.other] || '没听出要做什么') + `<p class="said ${j.said.length > 40 ? 'long' : ''}">${esc(j.said)}</p><p class="soft">${{ edit: '说一句只用来加新的。改时间可以按住那一条拖到别的日子。', ask: '', quiet: '离近一点再说一次。' }[j.other] ?? '说清楚做什么、哪天就行。'}</p><div class="acts"><button class="btn q" data-a="type">改打字</button><button class="btn" data-a="mic">再说一次</button></div>`); }
  const l = j.items.map(i => ({ i, t: N.make(i), ask: i.maybe && i.maybe.length > 1 || !!i.unsure, on: false }));
  l.filter(x => !x.ask).forEach(x => { x.on = true; N.put(x.t); });
  if (quiet && l.every(x => x.on)) { const t = l[0].t; toast(l.length > 1 ? `记下了 ${l.length} 件` : t.date ? `${U.day(t.date)} ${U.wk(t.date)}${t.allDay ? '' : ' ' + U.time(t.start)}　${t.title}` : `记下了：${t.title}`, '撤销', () => l.forEach(x => N.put({ ...x.t, deleted: true }))); if (j.why) S.why = j.why; return; }
  sheet = 'res'; S.res = { said: j.said, l, local: j.local, why: j.why }; pop();
}
function drawRes(still) {
  const r = S.res; if (!r) return;
  show(head(r.l.some(x => !x.on && !x.gone) ? '你看看哪天对' : r.l.every(x => x.gone) ? '已撤销' : r.l.length > 1 ? `记下了 ${r.l.filter(x => x.on).length} 件` : '记下了') + `<p class="said ${r.said.length > 40 ? 'long' : ''}">${esc(r.said)}</p>` + r.l.map((x, n) => {
    const t = x.on && N.tasks.get(x.t.id) || x.t, i = C.inst(t, t.date), m = x.i.maybe || []; if (x.gone) return '';
    return `<div class="slip ${x.on ? '' : 'ask'}"><div class="w">${!t.date ? '没定日期' : i.to > i.date ? `${U.md(i.date)}到${U.md(i.to)}<small>${U.wk(i.date)}到${U.wk(i.to)}</small>` : `${U.md(i.date)} ${U.wk(i.date)}<small>${[U.day(i.date) === U.md(i.date) ? '' : U.day(i.date), U.clock(i)].filter(Boolean).join('　')}</small>`}</div><div class="n">${esc(t.title)}</div><div class="m">${[t.repeat ? U.repeat(t) : '', t.date ? t.remind.map(k => U.remind(k, t.allDay) + '提醒').join('、') || '不提醒' : '', esc(t.notes)].filter(Boolean).map(k => `<span>${k}</span>`).join('')}</div>${x.on ? '' : `<div class="m late"><span>${esc(x.i.unsure || '两种理解，点对的那个')}</span></div><div class="chips">${m.length > 1 ? m.map(d => `<button data-a="pick" data-n="${n}" data-v="${d}">${U.md(d)} ${U.wk(d)}</button>`).join('') : `<button class="on" data-a="pick" data-n="${n}" data-v="${t.date}">就这样，记下</button>`}</div>`}<div class="o"><button class="lnk" data-a="resedit" data-n="${n}">改一下</button><button class="lnk" data-a="resdel" data-n="${n}">不要</button></div></div>`;
  }).join('') + (r.why ? `<p class="soft sm">${esc(r.why)}，这句是按手机里的规则识别的，核对一下。</p>` : '') + '<div class="acts"><button class="btn q" data-a="mic">再说一句</button><button class="btn" data-a="close">好了</button></div>', still);
}
const typeBox = (v = '') => { close(); sheet = 'type'; show(head('打一句') + `<form id="tf"><textarea class="tt" id="tx" rows="2" maxlength="500" placeholder="比如：周五下午两点去石岩支行" enterkeyhint="done">${esc(v)}</textarea><div class="acts"><button type="button" class="btn q" data-a="new" data-v="${S.tab === 'cal' && P().cal === 'day' ? S.cur : ''}">逐项填写</button><button class="btn">记下</button></div></form>`); $('tx').focus(); };

// ---------- 我的 ----------
function meHtml() {
  const p = P(), m = S.info, a = S.app;
  return `<div class="set"><div class="box"><div class="who"><button class="ava" data-a="ava" aria-label="换头像">${face()}</button><div class="grow"><b style="font-size:19px">${esc(N.me.name || '没填称呼')}</b><div class="soft sm">${esc(N.account())}</div></div><button class="btn q s" data-a="name">改称呼</button></div><input type="file" id="fA" accept="image/*" hidden></div>
  <h3>日历</h3><div class="box"><div class="sw"><span class="grow">颜色</span>${seg('theme', p.theme === 'dark' ? 'dark' : 'light', [['light', '米白'], ['dark', '深色']])}</div><div class="sw"><span class="grow">一周从哪天开始</span>${seg('ws', p.weekStart, [[0, '周日'], [1, '周一']])}</div><div class="sw"><span class="grow">时间</span>${seg('tf', p.timeFmt === '12' ? '12' : '24', [['24', '15:00'], ['12', '下午3:00']])}</div>${sw('lunar', p.lunar, '显示农历和节气')}${sw('hol', p.holiday, '显示放假和调休')}<label class="sw"><span class="grow">有钟点的事，默认什么时候提醒</span><select id="dR">${[-1, 0, 5, 10, 15, 30, 60].map(n => `<option value="${n}" ${+p.defRemind === n ? 'selected' : ''}>${n < 0 ? '不提醒' : U.remind(n)}</option>`).join('')}</select></label>${sndSw('done', '打勾时响一声', '只管这台设备')}</div>
  ${sxa ? permHtml() : ''}${desk ? deskHtml() : ''}
  ${N.admin ? `<h3>大模型接口</h3><div class="box"><div class="pad">${!m ? `<p class="soft">${N.ready.text ? '文字识别已开通' : '文字识别还没开通'}，${N.ready.voice ? '语音已开通' : '语音还没开通'}</p><button class="btn q s" style="margin-top:8px" data-a="api">${N.ready.text && N.ready.voice ? '查看和修改' : '去填写'}</button>` : apiHtml(m)}</div></div>` : ''}
  ${N.admin ? invHtml() : ''}
  ${!inApp && !desk && a ? `<h3>安装</h3><div class="box">${a.apk ? `<a class="sw" style="color:inherit;text-decoration:none" href="shengxin.apk" download><span class="grow">安卓手机安装包<small>华为、荣耀都用这个</small></span><span class="lnk">下载</span></a>` : ''}${a.win ? `<a class="sw" style="color:inherit;text-decoration:none" href="shengxin-setup.exe" download><span class="grow">Windows 电脑版<small>带桌面小部件和到点弹窗</small></span><span class="lnk">下载</span></a>` : ''}</div>` : ''}
  <h3>其他</h3><div class="box"><button class="sw" data-a="csv"><span class="grow">从滴答清单导入<small>滴答清单网页版：设置，账户与安全，生成备份</small></span><span class="lnk">选文件</span></button><input type="file" id="fC" accept=".csv,text/csv" hidden>${S.imp ? `<div class="pad"><p>读到 ${S.imp.l.length} 条${S.imp.dup ? `，另有 ${S.imp.dup} 条已经有了` : ''}${S.imp.old ? `，${S.imp.old} 条早就做完的不导入` : ''}</p><p class="soft sm">${S.imp.l.slice(0, 4).map(t => esc(t.title) + (t.date ? ' ' + U.md(t.date) : '')).join('；')}</p><div class="acts" style="margin-top:10px"><button class="btn q s" data-a="impno">算了</button><button class="btn s" data-a="impok" ${S.imp.l.length ? '' : 'disabled'}>导入</button></div></div>` : ''}<button class="sw" data-a="pw"><span class="grow">改密码</span></button>${S.ver ? `<button class="sw" data-a="update"><span class="grow">检查更新<small>现在是 2.0.${S.ver}${S.fresh ? `，有新版 2.0.${S.fresh.code}` : ''}</small></span></button>` : ''}<button class="sw" data-a="out"><span class="grow late">退出登录</span></button></div></div>`;
}
// 邀请别人用：一人一个码
const invHtml = () => { const l = S.inv; return `<h3>邀请别人用</h3><div class="box"><div class="pad"><p class="sm">一个邀请码只能注册一个账号，用过就失效。每个人的日程各存各的，互相看不到。</p><form id="iv" class="ivn"><input id="ivt" maxlength="40" autocomplete="off" placeholder="给谁用，比如：小王" aria-label="给谁用"><button class="btn s">生成邀请码</button></form></div>${!l ? '' : l.map(x => `<div class="inv"><div class="grow"><b class="${x.usedAt ? 'soft' : ''}">${x.code}</b><small>${esc(x.note) || '没写给谁'}　${x.usedAt ? `${esc(x.who)} 在${U.md(day(x.usedAt))}用掉了` : '还没用'}</small></div>${x.usedAt ? '' : `<button class="lnk" data-a="ivcopy" data-v="${x.code}">复制</button><button class="lnk late" data-a="ivoff" data-v="${x.id}">作废</button>`}</div>`).join('')}</div>`; };
const day = ms => { const d = new Date(ms); return C.ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); }, invLoad = () => N.admin && N.invites().then(l => { S.inv = l; if (S.tab === 'me' && document.activeElement.id !== 'ivt') draw(); }, () => { });
const invText = c => { const b = N.bases[0] || location.origin; return `送你一个“省心”的邀请码：${c}\n只能注册一个账号，别转给别人。\n\n安卓手机安装包：${b}/shengxin.apk\nWindows 电脑版：${b}/shengxin-setup.exe\n苹果手机和其他电脑直接用网页：${b}\n\n打开后点“第一次用，去注册”，填上邀请码。手机和电脑登录同一个账号，日程自动同步。`; };
const clip = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } x.remove(); return ok; } };
const permHtml = () => { let q = {}; try { q = JSON.parse(sxa.perms()); } catch { } return `<h3>到点提醒</h3><div class="box">${[['notify', q.notify, '允许通知', '不允许就看不到提醒'], ['exact', q.exact, '允许准时闹钟', '不允许可能晚几分钟']].map(([k, ok, t, s]) => `<button class="sw" data-a="perm" data-v="${k}"><span class="grow">${t}<small>${ok ? '已经打开' : s}</small></span><span class="lnk">${ok ? '好' : '去打开'}</span></button>`).join('')}<div class="pad"><p class="sm">手机开着铃声时，到点响铃加震动；调成静音或震动时只震动；开了勿扰就只弹通知。</p><p class="sm" style="margin-top:8px">华为和荣耀会关掉后台应用，这两处要手动放行，提醒才准：</p><ol class="steps"><li>设置，应用启动管理（或应用和服务里的“启动管理”），找到省心，关掉自动管理，三个开关都打开</li><li>最近任务里把省心往下拉一下锁住，一键清理时不会被关掉</li></ol><button class="btn q s" data-a="perm" data-v="app">打开省心的系统设置</button> <button class="btn q s" data-a="perm" data-v="test">10 秒后试响一次</button></div></div>`; };
const sndSw = (k, t, sub) => sw('snd', Snd.on(k), t, sub).replace('data-a="snd"', `data-a="snd" data-v="${k}"`);
const deskHtml = () => { const q = desk.conf(); return `<h3>电脑版</h3><div class="box">${sw('dwidget', q.widget, '桌面小部件')}${sndSw('remind', '到点响铃')}${sw('dauto', q.auto, '开机自动启动', '关掉窗口后还在右下角，提醒照常弹出')}<button class="sw" data-a="dtest"><span class="grow">弹一次提醒看看</span></button></div>`; };
const apiHtml = m => ['text', 'voice'].map(k => `<form class="api" data-slot="${k}" style="${k === 'voice' ? 'margin-top:22px' : ''}"><b>${k === 'text' ? '文字识别' : '语音识别'}</b><span class="soft sm">　${m[k].tail ? '已填，尾号 ' + esc(m[k].tail) : '还没填'}</span>${k === 'voice' ? `<label class="fd"><span>用哪家</span><select name="type"><option value="deepseek" ${m[k].type !== 'qwen' ? 'selected' : ''}>DeepSeek 语音识别</option><option value="qwen" ${m[k].type === 'qwen' ? 'selected' : ''}>阿里云 qwen3-asr-flash</option></select></label>` : ''}<label class="fd"><span>密钥</span><input name="key" type="password" autocomplete="off" placeholder="${m[k].tail ? '不改就留空' : 'sk- 开头的那串'}"></label>${k === 'text' ? sw('both', S.both !== false, '语音也用这个密钥') : ''}<details style="margin-top:8px"><summary class="soft sm">接口地址和模型</summary><label class="fd"><span>接口地址</span><input name="url" value="${esc(m[k].url)}"></label><label class="fd"><span>模型</span><input name="model" value="${esc(m[k].model)}" placeholder="${k === 'voice' ? 'DeepSeek 语音不用填' : ''}"></label><label class="fd"><span>附加参数</span><input name="extra" value="${esc(m[k].extra)}"></label></details><div class="acts" style="margin-top:12px"><button class="btn s">保存</button>${k === 'text' ? '<button type="button" class="btn q s" data-a="apitry">试八句</button>' : ''}</div></form>`).join('') + (S.check ? `<div class="res">${S.check === 1 ? '<p class="soft">在试，大约二十秒</p>' : `<b>${S.check.filter(x => x.ok).length} 句对，共 ${S.check.length} 句</b>` + S.check.map(x => `<div class="${x.ok ? '' : 'bad'}">${esc(x.text)}<br><span class="soft">${x.ok ? '识别对了' : `应该是 ${esc(x.want)}，识别成 ${esc(x.got || '空')}`}</span></div>`).join('')}</div>` : '');
// 滴答清单的备份
function ticktick(txt) {
  const rows = []; let r = [''], q = false; txt = txt.replace(/^\ufeff/, '');
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (q) { if (c === '"') { if (txt[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else q = false; } else r[r.length - 1] += c; } else if (c === '"') q = true; else if (c === ',') r.push(''); else if (c === '\n') { rows.push(r); r = ['']; } else if (c !== '\r') r[r.length - 1] += c; } rows.push(r);
  const h = rows.findIndex(x => x.includes('Title') && (x.includes('Due Date') || x.includes('Start Date'))); if (h < 0) throw new Error('这不是滴答清单的备份文件');
  const at = n => rows[h].indexOf(n), get = (x, n) => at(n) < 0 ? '' : (x[at(n)] || '').trim(), day = (s, z) => { if (!s) return null; const d = new Date(s.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); if (isNaN(d)) return null; let f; try { f = new Intl.DateTimeFormat('sv-SE', { timeZone: z || undefined, dateStyle: 'short', timeStyle: 'short' }).format(d); } catch { f = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'short' }).format(d); } return { d: f.slice(0, 10), t: f.slice(11, 16), at: +d }; };
  const has = new Set(N.list().map(t => t.title + '|' + t.date)), out = { l: [], dup: 0, old: 0 }, F = { DAILY: 'daily', WEEKLY: 'weekly', MONTHLY: 'monthly', YEARLY: 'yearly' };
  for (const x of rows.slice(h + 1)) {
    const title = get(x, 'Title'); if (!title) continue; const z = get(x, 'Timezone'), all = get(x, 'Is All Day').toLowerCase() === 'true', a = day(get(x, 'Start Date') || get(x, 'Due Date'), z), b = day(get(x, 'Due Date'), z), st = get(x, 'Status'), done = st === '1' || st === '2', fin = day(get(x, 'Completed Time'), z);
    if (done && !(fin && Date.now() - fin.at < 30 * 864e5)) { out.old++; continue; } const date = a ? a.d : ''; if (has.has(title + '|' + date)) { out.dup++; continue; } has.add(title + '|' + date);
    const t = N.fresh({ title, notes: get(x, 'Content'), date, allDay: !a || all, done, doneAt: fin ? fin.at : 0 }); if (a && b && b.d > a.d) t.endDate = all && b.t === '00:00' && a.t === '00:00' && C.diff(a.d, b.d) === 1 ? '' : b.d;
    if (a && !all) { t.start = a.t; t.end = b && b.at > a.at ? b.t : C.hm(C.min(a.t) + 60); }
    const rr = get(x, 'Repeat').toUpperCase(); if (rr && a) { const g = k => (rr.match(new RegExp(k + '=([^;\\s]+)')) || [])[1] || '', f = /LUNAR/.test(rr) ? 'lunar' : /WORKDAY|TT_SKIP=HOLIDAY/.test(rr) ? 'workday' : F[g('FREQ')]; if (f) { const u = g('UNTIL'), n = +g('COUNT'); t.repeat = { freq: f, interval: +g('INTERVAL') || 1, byweekday: f === 'weekly' ? (g('BYDAY') ? g('BYDAY').split(',').map(k => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].indexOf(k.slice(-2))).filter(k => k >= 0).sort() : [C.wd(a.d)]) : [], end: u ? { type: 'until', until: `${u.slice(0, 4)}-${u.slice(4, 6)}-${u.slice(6, 8)}` } : n ? { type: 'count', count: n } : { type: 'never' } }; } }
    for (const k of get(x, 'Reminder').split(',')) { const m = k.match(/TRIGGER:(-?)P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/); if (m && a) { const n = (+m[2] || 0) * 1440 + (+m[3] || 0) * 60 + (+m[4] || 0); t.remind.push(all ? m[1] && n >= 540 ? 1440 : 0 : m[1] ? n : 0); } } t.remind = [...new Set(t.remind)];
    out.l.push(t);
  }
  return out;
}

// ---------- 提醒 ----------
let planT; const plan = () => { clearTimeout(planT); planT = setTimeout(() => { if (!N.me) return; if (sxa) { const t = N.today(); sxa.plan(JSON.stringify({ me: N.me.id, bases: N.bases, base: N.base, token: N.token, list: C.reminders(N.list(), t + 'T' + N.now(), C.add(t, 14) + 'T23:59').slice(0, 120) })); } }, 800); };
const rung = new Set(), late = [];
const ring = () => { if (sxa || !N.me) return; const t = N.today(), now = t + 'T' + N.now(), m = C.shift(t, C.min(N.now()) - 3); for (const r of C.reminders(N.list(), m.d + 'T' + C.hm(m.m), now)) { const k = r.k + r.at; if (rung.has(k)) continue; rung.add(k); pushRing(r); } for (const x of late.splice(0)) Date.now() >= x.at ? pushRing(x.r) : late.push(x); };
const pushRing = r => { const sub = r.allDay ? U.day(r.date) : `${r.date === N.today() ? '' : U.day(r.date) + ' '}${U.time(r.start)}`; if (desk) desk.remind({ k: r.id + (r.orig ? '@' + r.orig : ''), title: r.title, sub, r }); else if (window.Notification && Notification.permission === 'granted') { const n = new Notification(r.title, { body: sub, tag: r.k }); Snd.play('remind'); n.onclick = () => { focus(); openKey(r.id, r.orig); }; } else Snd.play('remind'), toast(`${sub}　${r.title}`); };
const act = (id, orig, a, r) => { const t = N.tasks.get(id); if (!t) return; if (a === 'done') { const i = C.inst(t, orig || t.date); if (!i.done) { U.check(i); if (!sxa) Snd.play('done'); } } else if (a === 'later') late.push({ at: Date.now() + 6e5, r }); else openKey(id, orig); };
const openKey = (id, orig) => { const t = N.tasks.get(id); if (t && !t.deleted) edit(C.inst(t, orig || t.date)); };
setInterval(ring, 10000);
async function fresh(tell) { if (!S.ver && tell) return; try { const j = await (await fetch(N.base + '/app.json?t=' + Date.now(), { cache: 'no-store' })).json(); S.app = j; const v = j[desk ? 'win' : 'apk']; S.fresh = S.ver && v && v.code > S.ver ? v : null; if (tell) S.fresh ? install() : toast('已经是最新版'); if (S.tab === 'me') draw(); else if (S.fresh && !fresh.told) { fresh.told = 1; toast('省心有新版', '更新', install); } } catch { if (tell) toast('没连上服务器'); } }
const install = () => { const v = S.fresh; toast('在下载新版，下完会自动安装'); if (desk) desk.update(N.base + '/shengxin-setup.exe', v.sha256).then(ok => ok || toast('新版没装成，稍后再试')); else if (sxa) sxa.update(N.base + '/shengxin.apk?c=' + v.code, v.sha256); };

// ---------- 点击 ----------
const ACT = {
  gate: () => { gate = gate === 'reg' ? 'login' : 'reg'; draw(); }, tab: v => { if (sheet) close(); S.tab = v; if (v === 'me') { fresh(); invLoad(); } if (v !== 'me') { S.info = null; S.check = null; S.imp = null; } $('body').scrollTop = 0; draw(); },
  view: v => { S.scroll = null; N.setPref({ cal: v }); }, prev: () => move(-1), next: () => move(1), now: () => { S.cur = N.today(); S.scroll = null; draw(); }, cur: v => { S.cur = v; S.scroll = null; draw(); },
  day: v => { D = { day: v }; sheet = 'day'; pop(); }, evday: (v, e, el) => { const c = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset && x.dataset.day); ACT.day(c ? c.dataset.day : K.get(el.dataset.k).date); },
  todayview: v => { close(); S.tab = 'cal'; S.cur = v; S.scroll = null; N.setPref({ cal: 'day' }); }, slot: (v, e) => { const m = Math.max(0, Math.min(23, Math.floor((e.clientY - $('ar').getBoundingClientRect().top) / HH))); edit(null, { date: S.cur, allDay: false, start: C.pad(m) + ':00', end: C.hm(m * 60 + 60), remind: +P().defRemind >= 0 ? [+P().defRemind] : [] }); },
  open: (v, e, el) => { const i = K.get(el.dataset.k); i && edit(i); }, new: v => edit(null, { date: v || '' }),
  check: (v, e, el) => { const i = K.get(el.dataset.k); if (!i) return; const old = U.copy(i.t); if (U.check(i)) Snd.play('done'), toast('做完了', '撤销', () => U.back(old)); pop(true); },
  fold: v => { S.shut[v] = !S.shut[v]; draw(); }, roll: () => { const t = N.today(), l = U.groups().over, old = l.map(i => U.copy(i.t)); l.forEach(i => U.change({ ...i, t: N.tasks.get(i.id) }, { date: t, endDate: i.to > i.date ? C.add(t, C.diff(i.date, i.to)) : '' }, false)); toast(`${l.length} 条挪到今天`, '撤销', () => old.forEach(U.back)); },
  mic: () => rec(), recend: () => recEnd(), again: () => say(S.again), type: () => typeBox(), close, veil: (v, e) => { if (e.target.dataset.a === 'veil' && sheet !== 'wait') { if (sheet === 'edit' && JSON.stringify({ ...D, i: 0 }) !== D.was) return toast('改动还没保存'); close(); } },
  one: () => S.ask.one(), all: () => S.ask.all(), edel: () => del(D.i),
  eq: v => { D.date = v; D.endDate = ''; if (D.repeat && D.repeat.freq === 'weekly' && v && !(D.i && D.i.t.repeat)) D.repeat.byweekday = [C.wd(v)]; pop(true); }, eall: () => { D.allDay = !D.allDay; D.remind = D.allDay ? D.remind.length ? [0] : [] : D.remind.length ? [+P().defRemind >= 0 ? +P().defRemind : 0] : []; if (!D.allDay && !D.start) { D.start = '09:00'; D.end = '10:00'; } pop(true); },
  erem: v => { v = +v; D.remind = D.remind.includes(v) ? D.remind.filter(x => x !== v) : [...D.remind, v]; pop(true); }, ewd: v => { const b = D.repeat.byweekday; v = +v; D.repeat.byweekday = b.includes(v) ? b.filter(x => x !== v) : [...b, v].sort(); pop(true); },
  pick: (v, e, el) => { const x = S.res.l[+el.dataset.n]; if (v && v !== x.t.date) { const n = x.t.endDate ? C.diff(x.t.date, x.t.endDate) : 0; x.t.date = v; if (n) x.t.endDate = C.add(v, n); } x.on = true; N.put(x.t); pop(true); }, resdel: (v, e, el) => { const x = S.res.l[+el.dataset.n]; if (x.on) N.put({ ...N.tasks.get(x.t.id), deleted: true }); x.gone = true; x.on = false; S.res.l.every(y => y.gone) ? close() : pop(true); },
  resedit: (v, e, el) => { const x = S.res.l[+el.dataset.n]; if (x.on) edit(C.inst(N.tasks.get(x.t.id) || x.t, x.t.date)); else edit(null, { ...x.t, start: x.t.start || '09:00', end: x.t.end || '10:00' }); },
  sync: () => N.sync().then(() => toast('已同步'), e => toast(e.message)), widget: () => { const on = desk.conf().widget; desk.peek(); toast(on ? '小部件在桌面上，正在闪的那个' : '桌面小部件打开了'); if (!on) setTimeout(draw, 300); }, theme: v => N.setPref({ theme: v }), ws: v => N.setPref({ weekStart: +v }), tf: v => N.setPref({ timeFmt: v }), lunar: () => N.setPref({ lunar: !P().lunar }), hol: () => N.setPref({ holiday: !P().holiday }),
  ava: () => $('fA').click(), csv: () => $('fC').click(), impno: () => { S.imp = null; draw(); }, impok: () => { const l = S.imp.l; S.imp = null; N.put(...l); toast(`导入了 ${l.length} 条`); },
  name: () => { sheet = 'name'; show(head('改称呼') + `<form id="nf"><input id="nn" maxlength="20" value="${esc(N.me.name)}" aria-label="称呼"><div class="acts"><button class="btn">保存</button></div></form>`); $('nn').focus(); },
  pw: () => { sheet = 'pw'; show(head('改密码') + '<form id="pf" style="display:grid;gap:10px"><input id="p1" type="password" placeholder="原密码" autocomplete="current-password"><input id="p2" type="password" placeholder="新密码，至少 8 位" autocomplete="new-password"><p class="soft sm">改完后，其他设备要重新登录。</p><button class="btn">保存</button></form>'); },
  out: () => { sheet = 'out'; show(head('退出登录？') + `<p class="soft">${N.dirty.size ? `有 ${N.dirty.size} 条还没同步到服务器，退出会丢掉。` : '日程都在服务器上，重新登录就能看到。'}</p><div class="acts"><button class="btn q" data-a="close">不退</button><button class="btn" data-a="outok">退出</button></div>`); }, outok: () => { const k = 'sx2.data.' + N.me.id; close(); if (sxa) sxa.plan('{"list":[]}'); N.logout(); N.ls.set(k, null); },
  ivcopy: v => clip(invText(v)).then(ok => toast(ok ? '复制好了，发给对方就行' : `没复制上，邀请码是 ${v}`)), ivoff: v => { sheet = 'ivoff'; S.off = v; show(head('作废这个邀请码？') + '<p class="soft">作废后别人就不能用它注册了。</p><div class="acts"><button class="btn q" data-a="close">不作废</button><button class="btn" data-a="ivoffok">作废</button></div>'); }, ivoffok: () => { const i = S.off; close(); N.offInvite(i).then(() => { toast('作废了'); invLoad(); }, e => { toast(e.message); invLoad(); }); },
  api: () => N.call('GET', '/api/sx/models').then(m => { S.info = m; draw(); }, e => toast(e.message)), both: () => { S.both = S.both === false; const b = document.querySelector('[data-a=both]'); b.setAttribute('aria-checked', S.both !== false); },
  apitry: () => { S.check = 1; draw(); N.call('POST', '/api/sx/check', {}, { timeout: 180000 }).then(j => S.check = j.list, e => { S.check = null; toast(e.message); }).then(draw); }, update: () => S.fresh ? install() : fresh(true),
  perm: v => { sxa.ask(v); if (v === 'test') toast('锁上屏幕等 10 秒'); }, dwidget: () => { desk.widget(!desk.conf().widget); setTimeout(draw, 200); }, snd: v => { Snd.set(v, !Snd.on(v)); Snd.play(v); draw(); }, dauto: () => { desk.auto(!desk.conf().auto); setTimeout(draw, 200); }, dtest: () => desk.remind({ k: '', title: '跟顺德农商行开会', sub: '下午 3:00', r: null }),
};
let muted = 0;
document.addEventListener('click', e => { if (performance.now() < muted) return e.preventDefault(); const el = e.target.closest('[data-a]'); if (!el) return; const f = ACT[el.dataset.a]; if (f && !(el.dataset.a === 'veil' && e.target !== el)) { f(el.dataset.v, e, el); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = i => $(i).value.trim(), lock = p => { const b = f.querySelector('.btn:not([type])') || f; b.disabled = true; return p.finally(() => b.disabled = false); };
  if (f.id === 'gf') { const a = v('ga'), p = $('gp').value; if (!a || !p) return $('ge').textContent = '账号和密码都要填'; lock(gate === 'reg' ? N.register(v('gc'), v('gn'), a, p) : N.login(a, p)).catch(x => $('ge') && ($('ge').textContent = x.message)); }
  else if (f.id === 'ef') saveEdit(); else if (f.id === 'tf') { const t = v('tx'); if (t) say(t); } else if (f.id === 'quick') { const t = v('q'); if (t) { $('q').value = ''; say(t, true); } }
  else if (f.id === 'iv') lock(N.newInvite(v('ivt'))).then(async j => { $('ivt') && ($('ivt').value = ''); document.activeElement.blur(); await invLoad(); toast(`邀请码 ${j.code}`, '复制', () => ACT.ivcopy(j.code)); }, x => toast(x.message));
  else if (f.id === 'nf') lock(N.profile({ name: v('nn') })).then(close, x => toast(x.message)); else if (f.id === 'pf') lock(N.password($('p1').value, $('p2').value)).then(() => { close(); toast('密码改好了'); }, x => toast(x.message));
  else if (f.dataset.slot) { const g = n => f.elements[n] ? f.elements[n].value.trim() : ''; lock(N.call('POST', '/api/sx/models', { slot: f.dataset.slot, type: g('type'), key: g('key'), url: g('url'), model: g('model'), extra: g('extra'), both: S.both !== false })).then(j => { N.ready = j.ready; toast('保存好了'); return ACT.api(); }).catch(x => toast(x.message)); }
});
document.addEventListener('change', async e => {
  const t = e.target, v = t.value; if (t.id === 'dR') return N.setPref({ defRemind: +v });
  if (t.name === 'type' && t.form.dataset.slot === 'voice') { const q = v === 'qwen'; t.form.elements.url.value = q ? 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions' : 'https://api.deepseek.com/v1/tools/asr'; t.form.elements.model.value = q ? 'qwen3-asr-flash' : ''; t.form.elements.key.placeholder = '换一家要重新填'; return; }
  if (t.id === 'fA' && t.files[0]) { try { const b = await createImageBitmap(t.files[0]), n = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 240; c.getContext('2d').drawImage(b, (b.width - n) / 2, (b.height - n) / 2, n, n, 0, 0, 240, 240); const f = new FormData(); f.append('avatar', await new Promise(r => c.toBlob(r, 'image/jpeg', .88)), 'avatar.jpg'); await N.profile(f); } catch (x) { toast(x.code != null ? x.message : '这张图打不开'); } return; }
  if (t.id === 'fC' && t.files[0]) { try { S.imp = ticktick(await t.files[0].text()); } catch (x) { toast(x.message); } return draw(); }
  if (sheet !== 'edit') return;
  if (t.id === 'eT' || t.id === 'eM') { D[t.id === 'eT' ? 'title' : 'notes'] = v; return; }
  if (t.id === 'eD') { const n = D.endDate ? C.diff(D.date, D.endDate) : 0; D.date = v; D.endDate = n && v ? C.add(v, n) : ''; if (D.repeat && D.repeat.freq === 'weekly' && v && !(D.i && D.i.t.repeat)) D.repeat.byweekday = [C.wd(v)]; } else if (t.id === 'eE') D.endDate = v > D.date ? v : ''; else if (t.id === 'eS') { const n = Math.max(15, C.min(D.end || '10:00') - C.min(D.start || '09:00')); D.start = v || D.start; D.end = C.hm(C.min(D.start) + n); } else if (t.id === 'eN') D.end = v || D.end;
  else if (t.id === 'eR') D.repeat = v ? { freq: v, interval: 1, byweekday: v === 'weekly' ? [C.wd(D.date)] : [], end: { type: 'never' } } : null; else if (t.id === 'eI') D.repeat.interval = Math.max(1, Math.min(99, +v || 1)); else if (t.id === 'eU') D.repeat.end = v ? { type: 'until', until: v } : { type: 'never' }; pop(true);
});
document.addEventListener('input', e => { if (e.target.id === 'eM') D.notes = e.target.value; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return sheet ? close() : 0; const f = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && (e.target.id === 'eT' || e.target.id === 'tx')) { e.preventDefault(); e.target.form.requestSubmit(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.dy')) { e.preventDefault(); e.target.click(); }
  if (f || sheet || !N.me || e.ctrlKey || e.metaKey || e.altKey || S.tab === 'me') return; if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1);
});

// ---------- 话筒：点一下开始，再点一下说完；按住说，松手就完 ----------
document.addEventListener('pointerdown', e => { if (e.target.closest('#mic')) { e.preventDefault(); holding = true; recAt = Date.now(); rec(); } });
document.addEventListener('click', e => { if (e.detail === 0 && e.target.closest('#mic')) rec(); });
document.addEventListener('pointerup', () => { if (holding && sheet === 'rec' && Date.now() - recAt > 600) recEnd(); holding = false; });

// ---------- 拖动改期和左右滑 ----------
let drag = null, press = null;
document.addEventListener('pointerdown', e => {
  if (e.button || sheet || S.tab === 'me' && !wide) return; const el = e.target.closest('[data-drag]'), i = el && !e.target.closest('.ck') && K.get(el.dataset.k), touch = e.pointerType !== 'mouse';
  press = { x: e.clientX, y: e.clientY, el, i, touch, body: !!e.target.closest('#body.fix'), t: Date.now() };
  if (i && touch) press.wait = setTimeout(() => press && lift(press.x, press.y), 360);
});
function lift(x, y) { const { el, i } = press, c = under(x, y); drag = { i, el, x0: c ? c.dataset.day : i.date, grab: el.classList.contains('bl') ? (y - el.getBoundingClientRect().top) / HH * 60 : 0, g: document.createElement('div') }; drag.g.className = 'ghost'; drag.g.textContent = i.title; document.body.append(drag.g); el.classList.add('held'); navigator.vibrate && press.touch && navigator.vibrate(22); carry(x, y); }
const under = (x, y) => document.elementsFromPoint(x, y).find(q => q.dataset && q.dataset.day);
function carry(x, y) {
  const d = drag, c = under(x, y); d.g.style.left = Math.max(80, Math.min(innerWidth - 80, x)) + 'px'; d.g.style.top = Math.max(60, y) + 'px'; document.querySelectorAll('.drop').forEach(q => q.classList.remove('drop')); d.to = null;
  if (!c) return; if (c.id === 'ar') { const m = Math.max(0, Math.min(1425, Math.round(((y - c.getBoundingClientRect().top) / HH * 60 - d.grab) / 15) * 15)); d.to = { date: d.i.date, min: m }; d.g.textContent = U.time(C.hm(m)) + '　' + d.i.title; const t = $('tl').getBoundingClientRect(); if (y > t.bottom - 40) $('tl').scrollTop += 10; else if (y < t.top + 40) $('tl').scrollTop -= 10; }
  else { c.classList.add('drop'); const n = C.diff(d.x0, c.dataset.day); d.to = { date: C.add(d.i.date, n) }; d.g.textContent = `${U.md(d.to.date)} ${U.wk(d.to.date)}　${d.i.title}`; }
}
document.addEventListener('pointermove', e => { if (drag) return carry(e.clientX, e.clientY); if (!press) return; const far = Math.hypot(e.clientX - press.x, e.clientY - press.y); if (press.i && !press.touch && far > 5) lift(e.clientX, e.clientY); else if (press.touch && far > 9) clearTimeout(press.wait); });
document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
const end = e => {
  if (press) clearTimeout(press.wait); const p = press, d = drag; press = null;
  if (d) {
    drag = null; muted = performance.now() + 350; d.g.remove(); const i = d.i, to = e.type === 'pointercancel' ? null : d.to; draw();
    if (!to || to.date === i.date && (to.min == null || C.hm(to.min) === i.start && !i.allDay)) return;
    const len = Math.max(15, C.min(i.end) - C.min(i.start)), q = { date: to.date, endDate: i.to > i.date ? C.add(to.date, C.diff(i.date, i.to)) : '', ...(to.min != null ? { allDay: false, start: C.hm(to.min), end: C.hm(to.min + (i.allDay ? 60 : len)) } : {}) }, old = U.copy(i.t), run = all => { close(); U.change(i, q, all); toast(`挪到${U.day(q.date)}${q.start ? ' ' + U.time(q.start) : ''}`, '撤销', () => U.back(old)); };
    return i.t.repeat ? scope('这是重复的日程，挪哪些？', () => run(false), () => run(true)) : run(true);
  }
  if (p && p.touch && p.body && e.type === 'pointerup' && !sheet) { const x = e.clientX - p.x; if (Math.abs(x) > 55 && Math.abs(x) > 1.6 * Math.abs(e.clientY - p.y) && Date.now() - p.t < 700) { muted = performance.now() + 350; move(x < 0 ? 1 : -1); } }
};
document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end); document.addEventListener('contextmenu', e => { if (e.target.closest('[data-drag],#mic')) e.preventDefault(); });
let ry = 0; $('body').addEventListener('wheel', e => { if (S.tab === 'me' || P().cal !== 'month' || sheet) return; ry += e.deltaY; if (Math.abs(ry) > 90) { move(ry > 0 ? 1 : -1); ry = 0; } }, { passive: true });

// ---------- 开始 ----------
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (N.me && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) draw(); }, 120); });
let day0 = N.today(); setInterval(() => { if (N.today() !== day0) { if (S.cur === day0) S.cur = N.today(); day0 = N.today(); draw(); } else if (N.me && !sheet && P().cal === 'day' && S.tab === 'cal' && $('ar')) { const l = $('ar').querySelector('.nowl'); if (l) l.style.top = C.min(N.now()) / 60 * HH + 'px'; } }, 30000);
let dt; N.on = k => { if (k === 'auth') { gate = 'login'; S.inv = null; S.tab = 'cal'; close(); S.info = null; } clearTimeout(dt); const f = () => { if (k === 'state' && N.me && !wide) return; const a = document.activeElement, id = a && a.id; if (S.tab === 'me' && a && a.closest('.api,.ivn') && k !== 'auth') return; draw(); if (sheet === 'day') pop(true); if (id === 'q' && $('q')) $('q').focus(); }; k === 'auth' ? f() : dt = setTimeout(f, 30); };
// 通知上点过“做完了”的，本机也勾上
const took = () => { if (!sxa || !N.me) return; try { for (const d of JSON.parse(sxa.takeDone())) act(d.id, d.orig, 'done'); } catch { } };
window.sxApp = {
  back() { if (sheet) { close(); return true; } if (S.tab !== 'cal') { ACT.tab('cal'); return true; } if (S.cur !== N.today()) { ACT.now(); return true; } return false; },
  rec() { N.me && rec(); }, open(id, orig) { N.sync().catch(() => { }).then(() => openKey(id, orig)); }, act, resumed() { took(); N.sync().catch(() => { }); if (S.tab === 'me') draw(); }, share(t) { N.me && typeBox(t.slice(0, 500)); },
};
if (desk) desk.on((k, a, r) => { const [id, orig] = (k || '').split('@'); if (id) act(id, orig || '', a, r); });
if (!inApp && !desk && window.Notification && Notification.permission === 'default') document.addEventListener('click', () => N.me && Notification.requestPermission(), { once: true });
U.theme(N.prefs.theme); draw(); N.start(); took(); setTimeout(() => fresh(), 4000); setInterval(() => fresh(), 6 * 3600e3); window.sxReady = true;
}
