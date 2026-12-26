import json, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *
p, B, M, data = start(); n = 0
def ok(c, why=""):
    global n; n += 1
    if not c: p.kill(); print(open(data + "/log").read()[-3000:]); raise AssertionError(why)
try:
    ok(call(B, "POST", "/api/sx/register", {"code": "x", "email": "a@sx.local", "password": "password1"})[0] == 403); ok(call(B, "GET", "/api/sx/me")[0] == 401)
    a = setup(B, M); reg = lambda code, who, pw="password1": call(B, "POST", "/api/sx/register", {"code": code, "email": who + "@sx.local", "password": pw, "name": who}); inv = lambda body, tok=a: call(B, "POST", "/api/sx/invites", body, tok)
    ok(reg("abc123", "x1")[0] == 403, "有了账号以后通用码就不能用"); ok(reg("", "x1")[0] == 403 and reg("AAAA-AAAA", "x1")[0] == 403)
    c = inv({"note": "爱人"})[1]["code"]; ok(len(c) == 9 and c[4] == "-", c); ok(reg(c, "x1", "short")[0] == 400 and reg(c, "lin")[0] == 409, "填错了不浪费这个码"); b = setup(B, None, "wife", code=" " + c.lower().replace("-", " ") + " ")
    r = reg(c, "x1"); ok(r[0] == 403 and "用过" in r[1]["message"], r); ok(inv({"note": "x"}, b)[0] == 403 and call(B, "GET", "/api/sx/invites", token=b)[0] == 403 and call(B, "GET", "/api/sx/invites")[0] == 401)
    ok(call(B, "GET", "/api/collections/invites/records", token=b)[0] == 403 and call(B, "GET", "/api/collections/invites/records", token=a)[0] == 403)
    d = inv({"note": "小王"})[1]["code"]; l = call(B, "GET", "/api/sx/invites", token=a)[1]["list"]; g = {x["code"]: x for x in l}; ok(g[c]["who"] == "wife" and g[c]["usedAt"] and g[d]["note"] == "小王" and not g[d]["usedAt"], l)
    ok(inv({"off": g[c]["id"]})[0] == 400 and inv({"off": g[d]["id"]})[0] == 200 and reg(d, "x1")[0] == 403 and len(call(B, "GET", "/api/sx/invites", token=a)[1]["list"]) == 1)
    e = inv({})[1]["code"]; import concurrent.futures as cf; q = list(cf.ThreadPoolExecutor(8).map(lambda i: reg(e, f"race{i}")[0], range(8))); ok(sorted(q) == [200] + [403] * 7, q)
    me = call(B, "GET", "/api/sx/me", token=a)[1]; ok(me["admin"] and me["ready"] == {"text": True, "voice": True} and me["invite"] == "", me)
    w = call(B, "GET", "/api/sx/me", token=b)[1]; ok(not w["admin"] and w["invite"] == "" and w["ready"]["text"], w)
    ok(call(B, "GET", "/api/sx/models", token=b)[0] == 403 and call(B, "POST", "/api/sx/models", {"slot": "text"}, b)[0] == 403 and call(B, "POST", "/api/sx/check", {}, b)[0] == 403)
    m = call(B, "GET", "/api/sx/models", token=a)[1]; ok(m["text"]["tail"] == "5678" and "sk-1" not in json.dumps(m), m); ok(b"sk-12345678" not in open(data + "/pb_data/data.db", "rb").read() + (open(data + "/pb_data/data.db-wal", "rb").read() if os.path.exists(data + "/pb_data/data.db-wal") else b""), "密钥明文落盘")
    ok(call(B, "GET", "/api/collections/conf/records", token=a)[0] == 403 and call(B, "GET", "/api/collections/conf/records", token=b)[0] == 403)
    r = call(B, "POST", "/api/sx/models", {"slot": "text", "url": "https://evil.example.com/x"}, a); ok(r[0] == 400 and "重新填" in r[1]["message"], r); ok(call(B, "POST", "/api/sx/models", {"slot": "text", "url": "http://10.0.0.1/x", "key": "k"}, a)[0] == 400)
    # 说一句
    say = lambda t, tok=a, **k: call(B, "POST", "/api/sx/say", {"text": t, "day": "2026-12-23", "now": "10:00", **k}, tok); S = STATE["script"]
    S["开会"] = {"items": [item("开会", "2026-12-30", start="15:00", remind=[10])]}; r = say("开会"); i = r[1]["items"][0]; ok(r[0] == 200 and (i["date"], i["start"], i["end"], i["allDay"], i["remind"]) == ("2026-12-30", "15:00", "16:00", False, [10]), r)
    f = STATE["seen"][-1][3].decode(); f = json.loads(f)["messages"][1]["content"]; ok("下周周三 2026-12-30" in f and "本周周三 2026-12-23（今天）" in f and "下下周周一 2027-01-04" in f, f)
    for md in ("flaky", "blank", "fence"): STATE["mode"] = md; ok(say("开会")[1]["items"][0]["title"] == "开会", md)
    STATE["mode"] = "ok"
    S["下周三开会"] = {"items": [item("开会", "2027-01-06")]}; ok(say("下周三开会")[1]["items"][0]["maybe"] == ["2027-01-06", "2026-12-30"])
    S["下周三见客户"] = {"items": [item("见客户", "2026-12-30")]}; ok(say("下周三见客户")[1]["items"][0]["maybe"] == [])
    S["下周一到周五面试"] = {"items": [item("面试", "2026-12-28", endDate="2027-01-01")]}; i = say("下周一到周五面试")[1]["items"][0]; ok(i["endDate"] == "2027-01-01" and i["maybe"] == [], i)
    S["昨天的会"] = {"items": [item("会", "2026-12-22")]}; ok("过去" in say("昨天的会")[1]["items"][0]["unsure"])
    S["生日"] = {"items": [item("吴妈妈生日", "", lunar={"m": 8, "d": 15}, repeat={"freq": "lunar"})]}; i = say("生日")[1]["items"][0]; ok(i["date"] == "2027-09-15" and i["repeat"]["freq"] == "lunar", i)
    S["周报"] = {"items": [item("发周报", "2026-12-23", start="9:00", repeat={"freq": "weekly", "byweekday": [1], "interval": 1})]}; i = say("周报")[1]["items"][0]; ok(i["date"] == "2026-12-28" and i["start"] == "09:00", i)
    S["乱来"] = {"items": [item("x" * 900, "2026-02-31", endDate="1", start="25:99", remind=["a", -5, 10, 10], repeat={"freq": "hourly"}), {"title": ""}, "垃圾", None]}; i = say("乱来")[1]["items"]; ok(len(i) == 1 and len(i[0]["title"]) == 200 and i[0]["date"] == "" and i[0]["start"] == "" and i[0]["repeat"] is None, i)
    S["把会改到后天"] = {"items": [], "other": "edit"}; ok(say("把会改到后天")[1]["other"] == "edit"); ok(say("嗯嗯")[1]["other"] == "none")
    wav = b"RIFF" + b"\0" * 4000; STATE["heard"] = "开会"; v = lambda q="?day=2026-12-23&now=10:00": call(B, "POST", "/api/sx/say" + q, raw=wav, ctype="audio/wav", token=a); r = v(); ok(r[1]["said"] == "开会" and r[1]["items"][0]["start"] == "15:00", r); ok(wav in [x for x in STATE["seen"] if x[0] == "/asr"][-1][3], "录音原样送到")
    STATE["heard"] = ""; ok(v()[1]["other"] == "quiet"); ok(v("")[0] == 400)
    STATE["heard"] = "开会"; ok(call(B, "POST", "/api/sx/models", {"slot": "voice", "type": "qwen", "url": M + "/chat", "model": "q"}, a)[0] == 200); ok(v()[1]["said"] == "开会"); import base64; ok(base64.b64encode(wav).decode() in [x[3].decode() for x in STATE["seen"] if b"input_audio" in x[3]][-1])
    for c, t in ((401, "密钥不对"), (402, "余额不足"), (500, "500")): STATE["mode"] = c; r = say("开会"); ok(r[0] == 424 and t in r[1]["message"], r)
    STATE["mode"] = "ok"
    # 同步
    T = lambda i, **k: {"id": i * 15, "title": "t" + i, "notes": "", "date": "2026-12-24", "endDate": "", "allDay": False, "start": "10:00", "end": "11:00", "remind": [10], "repeat": None, "done": False, "doneAt": 0, "ex": {}, "deleted": False, "cu": 100, **k}
    sync = lambda tok, since="", *push: call(B, "POST", "/api/sx/sync", {"since": since, "push": list(push)}, tok)
    r = sync(a, "", T("a"), T("b", endDate="2026-12-26")); ok(r[0] == 200 and len(r[1]["tasks"]) == 2 and [t for t in r[1]["tasks"] if t["id"][0] == "b"][0]["endDate"] == "2026-12-26" and r[1]["tasks"][0]["remind"] == [10], r); at = r[1]["at"]
    ok(sync(b)[1]["tasks"] == [], "看不到别人的"); sync(b, "", T("a", title="改别人的", cu=999)); ok([t["title"] for t in sync(a)[1]["tasks"] if t["id"][0] == "a"] == ["ta"], "改不了别人的")
    sync(a, "", T("a", title="旧的", cu=50)); ok("旧的" not in json.dumps(sync(a)[1], ensure_ascii=False), "旧改动不盖新的"); r = sync(a, at, T("a", title="新的", cu=200)); ok([t["title"] for t in r[1]["tasks"] if t["id"][0] == "a"] == ["新的"], r)
    r = sync(a, r[1]["at"], T("b", deleted=True, cu=300)); ok(any(t["deleted"] for t in r[1]["tasks"])); ok(len(sync(a)[1]["tasks"]) == 1); ok(sync(a, "", {"id": "bad"}, T("c", date="2026-13-45"))[0] == 200 and len(sync(a)[1]["tasks"]) == 1)
    r = call(B, "GET", "/api/sx/due?from=2026-12-24T08:00", token=a)[1]["list"]; ok([x["at"] for x in r] == ["2026-12-24T09:50"], r); ok(call(B, "GET", "/api/sx/due?from=2026-12-24T09:51", token=a)[1]["list"] == [])
    sync(a, "", T("d", repeat={"freq": "daily", "interval": 1, "end": {"type": "never"}}, cu=100)); ok(call(B, "POST", "/api/sx/done", {"id": "d" * 15, "orig": "2026-12-25"}, b)[0] == 404); ok(call(B, "POST", "/api/sx/done", {"id": "d" * 15, "orig": "2026-12-25"}, a)[0] == 200)
    d = [t for t in sync(a)[1]["tasks"] if t["id"][0] == "d"][0]; ok(d["ex"]["2026-12-25"]["done"] and not d["done"], d); ok(call(B, "GET", "/api/collections/tasks/records", token=b)[1]["items"] == [])
    # 限速
    k = [say("开会")[0] for _ in range(22)]; ok(429 in k, k)
    # 改密码后旧登录失效，新密码能登录
    uid = json.loads(base64.b64decode(b.split(".")[1] + "=="))["id"]; ok(call(B, "PATCH", "/api/collections/users/records/" + uid, {"oldPassword": "password1", "password": "password2", "passwordConfirm": "password2"}, b)[0] == 200); ok(call(B, "GET", "/api/sx/me", token=b)[0] == 401)
    c = call(B, "POST", "/api/sx/check", {}, a)[1]["list"]; ok(len(c) == 8 and all("ok" in x for x in c))
finally: p.kill()
print(f"接口：{n} 项通过")
