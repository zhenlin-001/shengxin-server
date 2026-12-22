"""电脑版：真的 Electron + 临时服务器 + 假模型接口。Linux 上用虚拟屏幕，Windows 上在 Actions 里跑另一份。"""
import sys, os, subprocess, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *; import sample
p, B, M, data = start(8194); t = setup(B, M); call(B, "POST", "/api/sx/sync", {"since": "", "push": sample.tasks()}, t)
import datetime as dt; _t = dt.date.today(); fri = str(_t + dt.timedelta((4 - _t.weekday()) % 7)); mon = str(_t + dt.timedelta(7 - _t.weekday()))
STATE["script"]["周五下午两点去石岩支行"] = {"items": [item("去石岩支行", fri, start="14:00")]}; STATE["script"]["下周交报告"] = {"items": [item("交报告", mon, unsure="没说下周几")]}
env = {**os.environ, "SX_TEST": "1", "SX_USERDATA": tempfile.mkdtemp(), "SX_URL": B, "OUT": sys.argv[1] if len(sys.argv) > 1 else "/tmp/shots", "NO_PROXY": "127.0.0.1"}
subprocess.run(["node", "stage.js", B, "", "3"], cwd=ROOT + "/desktop", env=env, check=True)
try: r = subprocess.run(["xvfb-run", "-a", "-s", "-screen 0 1600x900x24", "node", "ci.js"], cwd=ROOT + "/desktop", env=env, timeout=150)
finally: p.kill()
sys.exit(r.returncode)
