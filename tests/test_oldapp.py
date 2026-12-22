"""旧版省心开着（占着自己的数据文件夹）时，新版照样能打开。"""
import os, subprocess, tempfile, json, time, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); E = ROOT + "/desktop/node_modules/electron/dist/electron"; old, home = tempfile.mkdtemp(), tempfile.mkdtemp()
json.dump({"name": "shengxin", "productName": "省心", "version": "1.0.0", "main": "m.js"}, open(old + "/package.json", "w")); open(old + "/m.js", "w").write("const{app,BrowserWindow}=require('electron');console.log('OLD lock',app.requestSingleInstanceLock(),app.getPath('userData'));app.on('second-instance',()=>console.log('OLD 被叫出来'));app.whenReady().then(()=>new BrowserWindow({show:false}));")
env = {k: v for k, v in os.environ.items() if k != "SX_USERDATA"} | {"XDG_CONFIG_HOME": home, "HOME": home}
subprocess.run(["node", "stage.js", "", "", "2"], cwd=ROOT + "/desktop", check=True)
x = subprocess.Popen(["Xvfb", ":77", "-screen", "0", "1400x900x24"], stderr=subprocess.DEVNULL); env["DISPLAY"] = ":77"; time.sleep(1)
a = subprocess.Popen([E, "--no-sandbox", "--disable-gpu", old], env=env, stdout=open(old + "/out", "w"), stderr=subprocess.DEVNULL); time.sleep(4)
b = subprocess.Popen([E, "--no-sandbox", "--disable-gpu", ROOT + "/desktop"], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(7); alive = b.poll() is None
out = open(old + "/out").read(); [q.terminate() for q in (a, b, x)]; print(out, "新版还开着：", alive, os.listdir(home)); assert "OLD lock true" in out and alive and "被叫出来" not in out; print("旧版开着时新版能打开 ok")
