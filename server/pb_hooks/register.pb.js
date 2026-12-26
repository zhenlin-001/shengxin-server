/// <reference path="../pb_data/types.d.ts" />
// 邀请码注册。每个码只能开一个账号，由管理员在“我的”里生成。
// 服务器环境变量 SX_INVITE 只在一个账号都没有的时候有用：新装的服务器靠它开出第一个（管理员）账号。
routerAdd("POST", "/api/sx/register", (e) => {
  const L = require(`${__hooks}/lib.js`), body = e.requestInfo().body || {};
  const email = String(body.email || "").trim().toLowerCase(), password = String(body.password || ""), name = String(body.name || "").trim().slice(0, 40);
  let bad = null;
  e.app.runInTransaction((tx) => {                                    // 查码、开账号、作废这个码一起做完，两个人同时用也只有一个能成
    const boot = L.str($os.getenv("SX_INVITE"), 100), first = tx.countRecords("users") === 0 && boot && L.str(body.code, 100) === boot, inv = first ? null : L.invite(tx, body.code);
    if (!first && !inv) { bad = [403, "邀请码不对，或者已经被用过了"]; return; }
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) { bad = [400, "账号格式不正确"]; return; }
    if (password.length < 8) { bad = [400, "密码至少 8 位"]; return; }
    try { tx.findAuthRecordByEmail("users", email); { bad = [409, "这个账号已经存在，直接登录就行"]; return; } } catch (_) { }
    const rec = new Record(tx.findCollectionByNameOrId("users"));
    rec.set("email", email); rec.setPassword(password); rec.set("name", name); rec.set("verified", true); tx.save(rec);
    if (inv) { inv.set("user", rec.id); inv.set("usedAt", Date.now()); tx.save(inv); }
  });
  return bad ? e.json(bad[0], { message: bad[1] }) : e.json(200, { ok: true });
});

// 管理员：看、生成、作废
routerAdd("GET", "/api/sx/invites", (e) => {
  const L = require(`${__hooks}/lib.js`); L.needAdmin(e);
  return e.json(200, { list: $app.findRecordsByFilter("invites", "off = false", "-created", 300, 0).map((r) => {
    const o = { id: r.id, code: L.showCode(r.getString("code")), note: r.getString("note"), usedAt: r.getInt("usedAt"), who: "" };
    if (o.usedAt) try { const u = $app.findRecordById("users", r.getString("user")); o.who = u.getString("name") || u.getString("email").replace(/@sx\.local$/, ""); } catch (_) { o.who = "已注销的账号"; }
    return o;
  }) });
}, $apis.requireAuth("users"));
routerAdd("POST", "/api/sx/invites", (e) => {
  const L = require(`${__hooks}/lib.js`); L.needAdmin(e); const b = e.requestInfo().body;
  if (b.off) {
    const r = $app.findRecordById("invites", L.str(b.off, 15)); if (r.getInt("usedAt")) L.fail(400, "这个码已经用掉了，不用作废");
    r.set("off", true); $app.save(r); return e.json(200, { ok: true });
  }
  if ($app.countRecords("invites", $dbx.hashExp({ off: false, usedAt: 0 })) >= 100) L.fail(400, "没用掉的邀请码太多了，先作废几个");
  const r = new Record($app.findCollectionByNameOrId("invites")); r.set("code", $security.randomStringWithAlphabet(8, "ABCDEFGHJKMNPQRSTUVWXYZ23456789")); r.set("note", L.str(b.note, 40)); $app.save(r);
  return e.json(200, { ok: true, code: L.showCode(r.getString("code")) });
}, $apis.requireAuth("users"));
