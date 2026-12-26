// 账号、本机数据、同步。主窗口和桌面小部件各开一份，靠本机存储互通。
(function () {
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } } };
  const PREFS = { timeFmt: '24', weekStart: 0, lunar: true, holiday: true, defRemind: 10, theme: 'light', cal: 'month' };
  const N = window.Net = { base: '', token: '', me: null, tasks: new Map(), dirty: new Set(), since: '', prefs: { ...PREFS }, ready: { text: false, voice: false }, admin: false, invite: '', online: true, busy: false, last: 0, on: () => { }, ls };
  const J = s => { try { return JSON.parse(s); } catch { return null; } };
  class Fail extends Error { constructor(m, code) { super(m); this.code = code; } }

  // ---------- 主地址和备用地址：一个连不上就换另一个，12 小时后再回头试主地址 ----------
  const trim = b => String(b || '').replace(/\/+$/, ''), bases = [trim(window.SX_BASE), trim(window.SX_SPARE)].filter((b, i, a) => b && a.indexOf(b) === i);
  const [was, at0] = (ls.get('sx2.on') || '').split(' '); N.base = bases.includes(was) && Date.now() - at0 < 12 * 3600e3 ? was : bases[0] || ''; N.bases = bases;
  const alive = async b => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000); try { const r = await fetch(b + '/api/health', { signal: ac.signal, cache: 'no-store' }); return (await r.json()).code === 200; } catch { return false; } finally { clearTimeout(t); } };
  let hopping;
  const hop = () => hopping || (hopping = (async () => {
    if (bases.length < 2 || await alive(N.base)) return false;
    for (const b of bases) if (b !== N.base && await alive(b)) { N.base = b; ls.set('sx2.on', b === bases[0] ? null : `${b} ${Date.now()}`); live(); return true; }
    return false;
  })().finally(() => hopping = null));

  const once = async (method, path, body, o) => {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), o.timeout || 25000), raw = body instanceof Blob || body instanceof FormData;
    try {
      const r = await fetch(N.base + path, { method, signal: ac.signal, cache: 'no-store', headers: { ...(N.token && !o.anon ? { Authorization: N.token } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : body instanceof Blob ? { 'Content-Type': 'audio/wav' } : {}) }, body: body ? raw ? body : JSON.stringify(body) : undefined });
      const j = r.status === 204 ? {} : await r.json().catch(() => null);
      if (r.status >= 502 && r.status <= 504 || r.ok && !j) throw new Fail('服务器暂时连不上', 0);
      N.online = true;
      if (r.ok) return j;
      if (r.status === 401 && N.token && !o.anon) { N.logout(); throw new Fail('登录已过期，请重新登录', 401); }
      throw new Fail(j && /[\u4e00-\u9fff]/.test(j.message || '') ? j.message : '出错了，再试一次', r.status);
    } catch (e) {
      if (e instanceof Fail) { if (!e.code) N.online = false; throw e; }
      N.online = false; throw new Fail('没连上服务器', 0);
    } finally { clearTimeout(timer); }
  };
  // 每个请求都可以放心重发：日程带着编号和修改时间，重复提交结果一样
  N.call = async (method, path, body, o = {}) => { const b = N.base; try { return await once(method, path, body, o); } catch (e) { if (e.code || N.base === b && !await hop()) throw e; return once(method, path, body, o); } };

  // ---------- 本机数据 ----------
  const key = () => 'sx2.data.' + N.me.id, bc = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sx2') : null;
  let saving;
  const write = () => { clearTimeout(saving); saving = null; if (!N.me) return; if (!ls.set(key(), JSON.stringify({ tasks: [...N.tasks.values()], dirty: [...N.dirty], since: N.since, prefs: N.prefs, ready: N.ready, admin: N.admin, invite: N.invite }))) N.full = true; bc && bc.postMessage('data'); };
  const save = () => { saving = saving || setTimeout(write, 120); };
  const read = merge => {
    const d = J(ls.get(key())) || {};
    if (!merge) { N.tasks = new Map(); N.dirty = new Set(); }
    for (const t of d.tasks || []) { const o = N.tasks.get(t.id); if (!o || t.cu >= o.cu) N.tasks.set(t.id, t); }
    (d.dirty || []).forEach(i => N.dirty.add(i)); if (!merge) N.since = d.since || '';
    N.prefs = { ...PREFS, ...d.prefs }; if (d.ready) { N.ready = d.ready; N.admin = !!d.admin; N.invite = d.invite || ''; }
  };
  if (bc) bc.onmessage = e => { if (e.data === 'auth') { boot(); N.on('auth'); } else if (N.me) { read(true); N.on('data'); } };
  window.addEventListener('pagehide', () => saving && write());

  const boot = () => { const a = J(ls.get('sx2.auth')); N.token = a ? a.token : ''; N.me = a ? a.me : null; if (N.me) read(); };
  const enter = (j, fresh) => {
    const r = j.record; N.token = j.token; N.me = { id: r.id, name: r.name || '', email: r.email, avatar: r.avatar || '' };
    if (fresh) read();
    if (r.prefs && !N.prefDirty) N.prefs = { ...N.prefs, ...r.prefs };
    ls.set('sx2.auth', JSON.stringify({ token: N.token, me: N.me }));
  };
  const acc = a => { a = a.trim().toLowerCase(); return a.includes('@') ? a : a + '@sx.local'; };
  N.account = () => N.me ? N.me.email.replace(/@sx\.local$/, '') : '';
  N.login = async (a, pw) => {
    let j; try { j = await N.call('POST', '/api/collections/users/auth-with-password', { identity: acc(a), password: pw }, { anon: true }); } catch (e) { throw e.code === 400 ? new Fail('账号或密码不对', 400) : e.code === 429 ? new Fail('试得太快了，等几秒再试', 429) : e; }
    enter(j, true); write(); bc && bc.postMessage('auth'); start(); N.on('auth');
  };
  N.register = async (code, name, a, pw) => { await N.call('POST', '/api/sx/register', { code, name, email: acc(a), password: pw }, { anon: true }); return N.login(a, pw); };
  N.logout = () => { stop(); N.token = ''; N.me = null; N.tasks = new Map(); N.dirty = new Set(); N.since = ''; N.prefs = { ...PREFS, theme: N.prefs.theme }; ls.set('sx2.auth', null); bc && bc.postMessage('auth'); N.on('auth'); };
  N.profile = async f => { enter({ token: N.token, record: await N.call('PATCH', '/api/collections/users/records/' + N.me.id, f) }); N.on('data'); };
  N.password = async (old, pw) => { const a = N.me.email; try { await N.call('PATCH', '/api/collections/users/records/' + N.me.id, { oldPassword: old, password: pw, passwordConfirm: pw }); } catch (e) { throw e.code === 400 ? new Fail('原密码不对，或新密码不够 8 位', 400) : e; } await N.login(a, pw); };
  N.face = () => N.me && N.me.avatar ? `${N.base}/api/files/users/${N.me.id}/${N.me.avatar}?thumb=160x160` : '';
  let prefT; N.setPref = p => { N.prefs = { ...N.prefs, ...p }; N.prefDirty = true; save(); N.on('data'); clearTimeout(prefT); prefT = setTimeout(() => N.call('PATCH', '/api/collections/users/records/' + N.me.id, { prefs: N.prefs }).then(() => N.prefDirty = false, () => { }), 800); };

  // ---------- 改动和同步 ----------
  N.id = () => { const a = 'abcdefghijklmnopqrstuvwxyz0123456789', r = crypto.getRandomValues(new Uint8Array(15)); return [...r].map(x => a[x % 36]).join(''); };
  N.put = (...list) => { for (const t of list) { t.cu = Math.max(Date.now(), (t.cu || 0) + 1); N.tasks.set(t.id, t); N.dirty.add(t.id); } save(); N.on('data'); soon(500); };
  N.list = () => [...N.tasks.values()].filter(t => !t.deleted);
  let timer, running; const soon = ms => { clearTimeout(timer); timer = setTimeout(() => N.sync().catch(() => { }), ms); };
  N.sync = () => !N.me ? Promise.resolve() : running || (running = (async () => {      // 没登录不能占住 running，否则登录后再也不同步
    N.busy = true; N.on('state');
    try {
      const uid = N.me.id, sent = [...N.dirty].map(i => N.tasks.get(i)).filter(Boolean), stamp = new Map(sent.map(t => [t.id, t.cu]));
      const j = await N.call('POST', '/api/sx/sync', { since: N.since, push: sent }, { timeout: 60000 }); if (!N.me || N.me.id !== uid) return soon(100);
      for (const [i, cu] of stamp) if ((N.tasks.get(i) || {}).cu === cu) N.dirty.delete(i);
      for (const t of j.tasks) { const o = N.tasks.get(t.id); if (o && N.dirty.has(t.id) && o.cu > t.cu) continue; t.deleted ? N.tasks.delete(t.id) : N.tasks.set(t.id, t); }
      for (const [i, t] of N.tasks) if (t.deleted && !N.dirty.has(i)) N.tasks.delete(i);
      N.since = j.at; N.last = Date.now(); save(); if (N.dirty.size) soon(300);
    } finally { N.busy = false; running = null; N.on(N.online ? 'data' : 'state'); }
  })());
  N.invites = () => N.call('GET', '/api/sx/invites').then(j => j.list); N.newInvite = note => N.call('POST', '/api/sx/invites', { note }); N.offInvite = id => N.call('POST', '/api/sx/invites', { off: id });
  N.info = async () => { const j = await N.call('GET', '/api/sx/me'); N.ready = j.ready; N.admin = j.admin; N.invite = j.invite; save(); N.on('data'); };
  let es, tick;
  const live = () => {
    if (es) es.close(); es = null; if (!N.me || typeof EventSource !== 'function') return;
    es = new EventSource(N.base + '/api/realtime');
    es.addEventListener('PB_CONNECT', e => { N.call('POST', '/api/realtime', { clientId: J(e.data).clientId, subscriptions: ['tasks/*'] }).then(() => soon(100), () => { }); });
    es.addEventListener('tasks/*', () => soon(250));
  };
  const stop = () => { if (es) es.close(); es = null; clearInterval(tick); clearTimeout(timer); };
  const start = N.start = () => {
    if (!N.me) return; stop(); live(); soon(0); N.info().catch(() => { });
    tick = setInterval(() => document.visibilityState !== 'hidden' && soon(0), 60000);
    const t = J(atob((N.token.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/') || 'e30=')) || {};
    N.call('POST', '/api/collections/users/auth-refresh').then(j => { if (t.exp * 1000 - Date.now() > 330 * 864e5) j.token = N.token; enter(j); save(); N.on('data'); }, () => { });
    fetch(N.base + '/holidays.json', { cache: 'no-cache' }).then(r => r.json()).then(h => { Cal.holidays(h); ls.set('sx2.hol', JSON.stringify(h)); N.on('data'); }).catch(() => { });
  };
  const h = J(ls.get('sx2.hol')); if (h) try { Cal.holidays(h); } catch { }
  window.addEventListener('online', () => soon(200)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(100); });
  boot();

  // ---------- 一句话变日程 ----------
  const p2 = Cal.pad;
  N.today = () => { const d = new Date(); return Cal.ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  N.now = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  const local = text => { const o = When.parse(text, N.today(), Cal.min(N.now())); return { said: text, items: [{ ...o, notes: '', unsure: '', maybe: [] }], other: '', local: true }; };
  N.say = async x => {
    const day = N.today(), now = N.now();
    if (typeof x !== 'string') { const j = await N.call('POST', `/api/sx/say?day=${day}&now=${now}`, x, { timeout: 90000 }); return j.items ? j : local(j.said); }
    if (!N.ready.text) return local(x);
    try { return await N.call('POST', '/api/sx/say', { text: x, day, now }, { timeout: 60000 }); } catch (e) { if (e.code === 401) throw e; return { ...local(x), why: e.message }; }
  };
  N.fresh = o => ({ id: N.id(), title: '', notes: '', date: '', endDate: '', allDay: true, start: '', end: '', remind: [], repeat: null, done: false, doneAt: 0, ex: {}, deleted: false, cu: 0, ...o });
  N.make = i => { const d = +N.prefs.defRemind; return N.fresh({ title: i.title, notes: i.notes || '', date: i.date, endDate: i.endDate || '', allDay: i.allDay, start: i.start || '', end: i.end || '', repeat: i.repeat, remind: Array.isArray(i.remind) ? i.remind : !i.date ? [] : i.allDay ? i.remind ? [0] : [] : d >= 0 ? [d] : [] }); };
})();
