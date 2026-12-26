"""V1 的数据库升级到 V2：账号、密码、登录都还在，模拟日程不见了，头像和偏好保留。"""
import sys, os, sqlite3; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *
V1 = "/home/claude/sx_x/shengxin-server"; data = tempfile.mkdtemp(); env = {**os.environ, "SX_INVITE": "abc123"}
p = subprocess.Popen([PB, "serve", "--http", "127.0.0.1:8195", "--dir", data + "/pb_data", "--migrationsDir", V1 + "/pb_migrations", "--hooksDir", V1 + "/pb_hooks", "--publicDir", V1 + "/pb_public"], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); B = "http://127.0.0.1:8195"; time.sleep(2.5)
for w in ("lin", "wife"): assert call(B, "POST", "/api/sx/register", {"code": "abc123", "email": w + "@sx.local", "password": "password1", "name": w})[0] == 200; time.sleep(.05)
j = call(B, "POST", "/api/collections/users/auth-with-password", {"identity": "lin@sx.local", "password": "password1"})[1]; t, uid = j["token"], j["record"]["id"]
for i in range(3): assert call(B, "POST", "/api/collections/tasks/records", {"id": f"{i:015d}", "owner": uid, "title": "模拟", "date": "2026-10-28", "allDay": True, "cu": 5}, t)[0] == 200
call(B, "PATCH", "/api/collections/users/records/" + uid, {"prefs": {"weekStart": 1}}, t); p.terminate(); p.wait()
q = lambda s: sqlite3.connect(data + "/pb_data/data.db").execute(s).fetchall(); before = q("SELECT id, email, password, tokenKey, created FROM users ORDER BY id")
p, B, M, _ = start(8196, data)
try:
    assert q("SELECT id, email, password, tokenKey, created FROM users ORDER BY id") == before; print("账号和密码一个字没变 ok")
    j = call(B, "POST", "/api/collections/users/auth-with-password", {"identity": "lin@sx.local", "password": "password1"}); assert j[0] == 200 and j[1]["record"]["prefs"]["weekStart"] == 1; t2 = j[1]["token"]; assert call(B, "GET", "/api/sx/me", token=t)[0] == 200; print("老密码能登录，旧登录也还有效 ok")
    me = call(B, "GET", "/api/sx/me", token=t2)[1]; assert me["admin"] is True; w = call(B, "POST", "/api/collections/users/auth-with-password", {"identity": "wife@sx.local", "password": "password1"})[1]["token"]; assert call(B, "GET", "/api/sx/me", token=w)[1]["admin"] is False; print("最早注册的是管理员 ok")
    r = lambda c: call(B, "POST", "/api/sx/register", {"code": c, "email": "new@sx.local", "password": "password1"})[0]; assert r("abc123") == 403; c = call(B, "POST", "/api/sx/invites", {"note": "x"}, t2)[1]["code"]; assert r(c) == 200; print("通用邀请码失效，新码能用 ok")
    assert call(B, "POST", "/api/sx/sync", {"since": "", "push": []}, t2)[1]["tasks"] == [] and q("SELECT count(*) FROM tasks WHERE deleted")[0][0] == 3; print("模拟日程清掉了 ok")
finally: p.kill()
