#!/bin/bash
# 升级服务器上的省心。用法：sudo bash deploy/update.sh
# 只动 /opt/shengxin 和 shengxin 这个服务；先整库备份，起不来或账号数对不上就自动退回。
set -euo pipefail
{
APP=/opt/shengxin; SRC=$(cd "$(dirname "$0")/.." && pwd); REL=https://github.com/zhenlin-001/shengxin-server/releases/latest/download; T=$(date +%Y%m%d%H%M%S); N=$APP/new-$T; OLD=$APP/before-$T
[ "$(id -u)" = 0 ] || { echo "请用 sudo 运行"; exit 1; }
[ -x $APP/pocketbase ] && [ -d $APP/pb_data ] || { echo "没找到现有的省心"; exit 1; }
others() { ps -eo pid,comm,lstart --sort=pid | grep -E 'caddy|python|node|docker|mysqld|postgres|nginx' | grep -v grep || true; }
count() { python3 - "$APP/pb_data/data.db" <<'P'
import sqlite3, sys
c = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True); print(c.execute("SELECT count(*), group_concat(id) FROM (SELECT id FROM users ORDER BY id)").fetchone())
P
}
git -C "$SRC" pull -q --ff-only
mkdir -p "$N"; trap 'rm -rf "$N"' EXIT
curl -fsSL -m 60 -o "$N/app.json" $REL/app.json; curl -fsSL -m 300 -o "$N/shengxin.apk" $REL/shengxin.apk; curl -fsSL -m 900 -o "$N/shengxin-setup.exe" $REL/shengxin-setup.exe
python3 - "$N" <<'P'
import hashlib, json, sys
d = sys.argv[1]; j = json.load(open(d + "/app.json"))
for k, f in (("apk", "shengxin.apk"), ("win", "shengxin-setup.exe")):
    if hashlib.sha256(open(f"{d}/{f}", "rb").read()).hexdigest() != j[k]["sha256"]: sys.exit(f + " 校验不通过，停止，线上没有动")
print("安装包校验通过，版本", j["apk"]["code"])
P
CODE=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["apk"]["code"])' "$N/app.json")
cp -r "$SRC/server/pb_hooks" "$SRC/server/pb_migrations" "$N/"; cp "$SRC/web/cal.js" "$SRC/web/when.js" "$N/pb_hooks/"; cp -r "$SRC/web" "$N/pb_public"; mv "$N/app.json" "$N/shengxin.apk" "$N/shengxin-setup.exe" "$N/pb_public/"
sed -i -E "s/(src|href)=\"([a-z]+\.(js|css))\"/\1=\"\2?v=$CODE\"/g" "$N/pb_public/index.html"; chmod -R u=rwX,go=rX "$N"
grep -q '^SX_SECRET=' $APP/env || { umask 077; printf '\nSX_SECRET=%s\n' "$(openssl rand -hex 16)" >> $APP/env; umask 022; }
B4=$(count); O4=$(others); echo "升级前账号数：$(echo "$B4" | grep -oE '[0-9]+' | head -1)"
systemctl stop shengxin; mkdir -p "$OLD" $APP/backups; chmod 700 "$OLD" $APP/backups; tar czf "$OLD/pb_data.tgz" -C $APP pb_data; for d in pb_hooks pb_migrations pb_public; do mv "$APP/$d" "$OLD/"; mv "$N/$d" "$APP/"; done
back() { echo "没起来，正在退回"; systemctl stop shengxin || true; for d in pb_hooks pb_migrations pb_public; do rm -rf "${APP:?}/$d"; mv "$OLD/$d" "$APP/"; done; mv $APP/pb_data "$OLD/pb_data.bad"; tar xzf "$OLD/pb_data.tgz" -C $APP; systemctl start shengxin; exit 1; }
systemctl start shengxin; for _ in $(seq 20); do curl -fs -m 2 http://127.0.0.1:8091/api/health >/dev/null && UP=1 && break; sleep 1; done
[ "${UP:-}" ] || { journalctl -u shengxin -n 20 --no-pager; back; }
[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8091/api/sx/me)" = 401 ] || { echo "新接口没起来"; journalctl -u shengxin -n 20 --no-pager; back; }
[ "$(count)" = "$B4" ] || { echo "账号对不上"; back; }
echo "升级后账号数：$(count | grep -oE '[0-9]+' | head -1)，和之前一致"
[ "$(others)" = "$O4" ] && echo "其他程序没有动过" || { echo "注意：其他程序有变化"; diff <(echo "$O4") <(others) || true; }
ls -1dt $APP/before-* | tail -n +4 | xargs -r rm -rf
echo "装好了，版本 2.0.$CODE。旧版和旧数据备份在 $OLD"
exit
}
