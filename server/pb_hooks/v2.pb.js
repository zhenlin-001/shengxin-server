/// <reference path="../pb_data/types.d.ts" />
// V2 接口。都要登录；接口配置只有管理员能动。
routerAdd("GET", "/api/sx/me", (e) => {
  const L = require(`${__hooks}/lib.js`), admin = L.isAdmin(e);
  return e.json(200, { ready: L.ready(), admin, invite: admin ? $os.getenv("SX_INVITE") : "", ok: true });
}, $apis.requireAuth("users"));

// 先收改动，再把上次之后变过的发回去
routerAdd("POST", "/api/sx/sync", (e) => {
  const L = require(`${__hooks}/lib.js`), b = e.requestInfo().body, since = L.str(b.since, 30), uid = e.auth.id, push = Array.isArray(b.push) ? b.push.slice(0, 2000) : [];
  if (push.length) $app.runInTransaction((tx) => { push.forEach((t) => L.apply(tx, uid, t)); });
  const rows = $app.findRecordsByFilter("tasks", since ? "owner = {:o} && updated >= {:s}" : "owner = {:o} && deleted = false", "updated", 0, 0, { o: uid, s: since });
  return e.json(200, { ok: true, tasks: rows.map(L.out), at: rows.length ? rows[rows.length - 1].getString("updated") : since || new DateTime().string() });
}, $apis.requireAuth("users"), $apis.bodyLimit(20 << 20));

// 说一句或打一句，返回识别出来的日程；存不存由手机端决定
routerAdd("POST", "/api/sx/say", (e) => {
  const L = require(`${__hooks}/lib.js`), m = L.models(); L.pace(e);
  let text, at;
  if ((e.request.header.get("content-type") || "").indexOf("audio/") === 0) {
    const q = e.request.url.query(); at = L.when({ day: q.get("day"), now: q.get("now") }); const bytes = toBytes(e.request.body, 12 << 20);
    if (bytes.length < 100) L.fail(400, "没收到录音");
    text = L.hear(m.voice, bytes, () => L.b64(bytes));
    if (!text) return e.json(200, { said: "", items: [], other: "quiet" });
  } else { const b = e.requestInfo().body; at = L.when(b); text = L.str(b.text, 500); if (!text) L.fail(400, "没有内容"); }
  if (!m.text.key) return e.json(200, { said: text, items: null, other: "" });          // 只配了语音：文字交给手机按本机规则识别
  return e.json(200, L.parse(m.text, text, at[0], at[1]));
}, $apis.requireAuth("users"), $apis.bodyLimit(12 << 20));

// 手机在后台来取接下来的提醒：电脑上加的日程，手机不打开也能响
routerAdd("GET", "/api/sx/due", (e) => {
  const L = require(`${__hooks}/lib.js`), q = e.requestInfo().query, from = String(q.from || "");
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(from)) L.fail(400, "缺少时间");
  return e.json(200, { list: L.Cal.reminders(L.mine(e.auth.id), from, L.Cal.add(from.slice(0, 10), 14) + "T23:59").slice(0, 120) });
}, $apis.requireAuth("users"));

// 通知上直接点“完成”
routerAdd("POST", "/api/sx/done", (e) => {
  const L = require(`${__hooks}/lib.js`), b = e.requestInfo().body, r = $app.findRecordById("tasks", L.str(b.id, 15));
  if (r.getString("owner") !== e.auth.id) L.fail(404, "没有这条");
  const t = L.out(r), now = Date.now(); t.cu = now;
  if (t.repeat && L.Cal.ok(b.orig)) { t.ex = t.ex || {}; t.ex[b.orig] = Object.assign({}, t.ex[b.orig], { done: true, doneAt: now }); } else { t.done = true; t.doneAt = now; }
  L.apply($app, e.auth.id, t); return e.json(200, { ok: true });
}, $apis.requireAuth("users"));

routerAdd("GET", "/api/sx/models", (e) => {
  const L = require(`${__hooks}/lib.js`); L.needAdmin(e);
  const m = L.models(), o = {}; for (const k in m) { const key = L.unseal(m[k].key); o[k] = { type: m[k].type, url: m[k].url, model: m[k].model, extra: m[k].extra, tail: key.length > 8 ? key.slice(-4) : key ? "已填" : "" }; }
  return e.json(200, o);
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/sx/models", (e) => {
  const L = require(`${__hooks}/lib.js`); L.needAdmin(e);
  const b = e.requestInfo().body, m = L.models(), k = b.slot, key = L.str(b.key, 400); if (!m[k]) L.fail(400, "没有这一项");
  const url = L.str(b.url, 300) || L.DEFAULTS[k].url; L.checkUrl(url);
  try { JSON.parse(L.str(b.extra, 2000) || "{}"); } catch (_) { L.fail(400, "附加参数不是合法的 JSON"); }
  if (m[k].key && !key && url.split("/")[2] !== m[k].url.split("/")[2]) L.fail(400, "换了接口地址，密钥要重新填一次");      // 免得旧密钥发到别家
  m[k] = { type: k === "voice" && b.type === "qwen" ? "qwen" : L.DEFAULTS[k].type, url, model: L.str(b.model, 100), extra: L.str(b.extra, 2000), key: key ? L.seal(key) : m[k].key };
  if (key && b.both) { const o = k === "text" ? "voice" : "text"; m[o] = Object.assign({}, m[o]); if (m[o].url.split("/")[2] === url.split("/")[2]) m[o].key = m[k].key; }
  L.put("models", m); return e.json(200, { ok: true, ready: L.ready() });
}, $apis.requireAuth("users"));

// 换了模型先试八句。今天固定按 2026-12-23 周三算，答案都是核对过的
routerAdd("POST", "/api/sx/check", (e) => {
  const L = require(`${__hooks}/lib.js`); L.needAdmin(e); const conf = L.models().text, out = [];
  const CASES = [["下周三下午三点跟顺德农商行开会，提前十分钟叫我", "2026-12-30 15:00 [10]"], ["周五交社保", "2026-12-25"], ["下周一到周五顺德校招面试", "2026-12-28~2027-01-01"], ["每月10号发工资，提前一天提醒", "2027-01-10 [1440] monthly"], ["吴妈妈生日是农历三月十六，每年提醒我", "2027-04-22 lunar"], ["给揭东农商行报个价", "没定日期"], ["明天上午九点半去石岩支行，下午两点半见杨行长", "2026-12-24 09:30 + 2026-12-24 14:30"], ["每周一早上九点发周报", "2026-12-28 09:00 weekly"]];
  const show = (i) => (i.date || "没定日期") + (i.endDate ? "~" + i.endDate : "") + (i.start ? " " + i.start : "") + (i.remind && i.remind.length && i.remind[0] ? " [" + i.remind + "]" : "") + (i.repeat ? " " + i.repeat.freq : "");
  CASES.forEach((c) => { let got; try { got = L.parse(conf, c[0], "2026-12-23", "10:00").items.map(show).join(" + "); } catch (x) { got = String(x.message || x); } out.push({ text: c[0], want: c[1], got, ok: got === c[1] }); });
  return e.json(200, { list: out });
}, $apis.requireAuth("users"));

// 空库第一次注册的人当管理员
onRecordAfterCreateSuccess((e) => { const L = require(`${__hooks}/lib.js`); if (!L.get("admin", null)) L.put("admin", { id: e.record.id }); e.next(); }, "users");
