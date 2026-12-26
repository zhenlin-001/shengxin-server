{
const C = Cal, N = Net, U = UI, I = U.ICON, esc = U.esc, $ = i => document.getElementById(i), SC = { all: '全部', today: '今天', week: '七天内' };
let conf = desk.conf(), K = new Map(), shut = {}, live = false, mt;
const w = () => conf.w;
function draw() {
  const c = w(); document.documentElement.dataset.theme = c.theme; $('w').style.setProperty('--a', Math.max(.05, c.opacity / 100)); $('w').classList.toggle('locked', c.locked); $('q').hidden = !c.input || !N.me; $('mic').innerHTML = I.mic;
  $('hd').innerHTML = `<button class="ttl" data-a="scope">${SC[c.scope] === '全部' ? '清单' : SC[c.scope]}${I.down}</button><div class="sp"></div><span class="st">${!N.online ? '没联网' : ''}</span><button class="ib" data-a="menu" aria-label="更多">${I.dots}</button>`;
  if (!N.me) { $('ls').innerHTML = '<div class="empty">还没登录<button data-a="login">去登录</button></div>'; return; }
  const g = U.groups({ sort: c.sort }), ks = { all: ['over', 'today', 'tomorrow', 'week', 'later', 'none'], today: ['over', 'today'], week: ['over', 'today', 'tomorrow', 'week'] }[c.scope]; K = new Map(); if (!c.hideDone) ks.push('done');
  const row = (i, k) => { K.set(i.key, i); return `<div class="row ${i.done ? 'done' : ''} ${k === 'over' ? 'over' : ''}"><button class="ck" data-a="check" data-k="${i.key}" aria-label="${i.done ? '取消完成' : '完成'}"></button><button class="t" data-a="open" data-k="${i.key}"><b>${esc(i.title)}</b><span>${!i.date ? '' : (k === 'today' || k === 'tomorrow') && c.group === 'time' ? (i.allDay ? '' : U.time(i.start)) : U.day(i.date) + (i.allDay ? '' : ' ' + U.time(i.start))}</span></button></div>`; };
  const m = $('ls'), y = m.scrollTop; let h = '';
  if (c.group === 'none') { let l = ks.filter(k => k !== 'done').flatMap(k => g[k].map(i => [i, k])); if (c.sort === 'title') l.sort((a, b) => a[0].title.localeCompare(b[0].title, 'zh')); if (c.sort === 'new') l.sort((a, b) => b[0].t.cu - a[0].t.cu); h = l.concat(ks.includes('done') ? g.done.map(i => [i, 'done']) : []).map(x => row(...x)).join(''); }
  else for (const k of ks) if (g[k].length) h += `<button class="gh ${shut[k] ? 'shut' : ''}" data-a="fold" data-v="${k}">${I.down}${U.GN[k]} <span>${g[k].length}</span></button>` + (shut[k] ? '' : g[k].map(i => row(i, k)).join(''));
  m.innerHTML = h || '<div class="empty">没有要做的事</div>'; m.scrollTop = y;
}
const msg = (t, btns = [], keep) => { const m = $('msg'); m.innerHTML = `<span>${esc(t)}</span>` + btns.map((b, n) => `<button data-n="${n}">${esc(b[0])}</button>`).join(''); m.hidden = false; [...m.querySelectorAll('button')].forEach((b, n) => b.onclick = () => { m.hidden = true; btns[n][1](); }); clearTimeout(mt); if (!keep) mt = setTimeout(() => m.hidden = true, 7000); };
const said = t => t.date ? `${U.day(t.date)} ${U.wk(t.date)}${t.allDay ? '' : ' ' + U.time(t.start)}　${t.title}` : t.title;
async function say(x) {
  msg(typeof x === 'string' ? '在记' : '在听写', [], true); let j; try { j = await N.say(x); } catch (e) { return msg(e.message, typeof x === 'string' ? [['再试一次', () => say(x)]] : []); }
  if (!j.items.length) return msg({ edit: '改日程请点开那一条', ask: '安排在省心里看', quiet: '没听清，再说一次' }[j.other] || '没听出要做什么');
  const sure = [], ask = []; for (const i of j.items) (i.maybe && i.maybe.length > 1 || i.unsure ? ask : sure).push([i, N.make(i)]); sure.forEach(x => N.put(x[1]));
  if (ask.length) { const [i, t] = ask[0]; return msg((i.unsure || '哪天对') + '：' + t.title, [...(i.maybe.length > 1 ? i.maybe : [t.date]).map(d => [d ? U.md(d) + ' ' + U.wk(d) : '就这样', () => { t.date = d; N.put(t); msg('记下了：' + said(t)); }]), ['不要', () => { }]], true); }
  msg(sure.length > 1 ? `记下了 ${sure.length} 件` : '记下了：' + said(sure[0][1]), [['撤销', () => sure.forEach(x => N.put({ ...x[1], deleted: true }))]]);
}
const stop = () => { if (!live) return; live = false; $('q').classList.remove('live'); $('t').placeholder = '说一句或打一句，回车记下'; const r = Voice.stop(); r.why ? msg(r.why) : say(r.wav); };
$('mic').onclick = async () => { if (live) return stop(); try { await Voice.start(v => $('q').style.setProperty('--v', Math.min(1, v * 2.2))); live = true; $('q').classList.add('live'); $('t').placeholder = '在听，说完再点一下'; clearTimeout(stop.t); stop.t = setTimeout(stop, 60000); } catch (e) { msg(e.message); } };
$('q').onsubmit = e => { e.preventDefault(); const t = $('t').value.trim(); if (t) { $('t').value = ''; say(t); } };
const menu = (h, left) => { const m = $('menu'); m.className = 'menu' + (left ? ' lt' : ''); m.innerHTML = h; m.hidden = false; };
const A = {
  menu: () => menu([['sync', '同步', I.sync], ['opts', '选项', I.gear], ['lock', w().locked ? '解锁' : '锁定', w().locked ? I.open : I.lock], ['off', '关闭', I.off]].map(([a, t, i]) => `<button data-a="${a}">${i}${t}</button>`).join('')),
  scope: () => menu(Object.entries(SC).map(([k, t]) => `<button data-a="pick" data-v="${k}" class="${k === w().scope ? 'on' : ''}">${t}</button>`).join(''), true), pick: v => desk.set({ scope: v }),
  sync: () => N.sync().then(() => msg('已同步'), e => msg(e.message)), opts: () => desk.opts(), lock: () => { const l = !w().locked; desk.set({ locked: l }); msg(l ? '锁住了，拖不动也拉不大' : '可以拖动和拉大小了'); }, off: () => desk.widget(false), login: () => desk.open(''), fold: v => { shut[v] = !shut[v]; draw(); },
  check: (v, k) => { const i = K.get(k), old = U.copy(i.t); if (U.check(i)) Snd.play('done'), msg('做完了：' + i.title, [['撤销', () => U.back(old)]]); }, open: (v, k) => desk.open(k),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'), m = $('menu'); if (!m.hidden) { m.hidden = true; if (!b || b.dataset.a === 'menu' || b.dataset.a === 'scope') return; } if (b) A[b.dataset.a](b.dataset.v, b.dataset.k); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('menu').hidden = true; if (live) { live = false; Voice.cancel(); $('q').classList.remove('live'); } } });
let g = null; $('grip').onpointerdown = e => { g = { x: e.screenX, y: e.screenY, w: innerWidth, h: innerHeight }; $('grip').setPointerCapture(e.pointerId); }; $('grip').onpointermove = e => g && desk.size(g.w + e.screenX - g.x, g.h + e.screenY - g.y); $('grip').onpointerup = () => g = null;
desk.onConf(c => { conf = c; draw(); }); desk.onPeek(() => { const b = $('w'); b.classList.remove('peek'); void b.offsetWidth; b.classList.add('peek'); }); let dt; N.on = () => { clearTimeout(dt); dt = setTimeout(draw, 40); if (N.me && !N.started) { N.started = 1; N.start(); } if (!N.me) N.started = 0; };
let d0 = N.today(); setInterval(() => { if (N.today() !== d0) { d0 = N.today(); draw(); } }, 30000);
draw(); if (N.me) { N.started = 1; N.start(); }
}
