"""手机和电脑互相同步。手机端按安装包的顺序来：先被系统叫醒（resumed），再登录。"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *
from playwright.sync_api import sync_playwright
p, B, M, data = start(8199); t = setup(B, M); import datetime as dt; T = str(dt.date.today() + dt.timedelta(1)); STATE["heard"] = "明天给揭东报价"; STATE["script"]["明天给揭东报价"] = {"items": [item("给揭东报价", T)]}; n = 0
def login(g): time.sleep(3.2); g.fill("#ga", "lin"); g.fill("#gp", "password1"); g.click("#gf .btn"); g.wait_for_selector("#app:not([hidden])")
try:
    with sync_playwright() as w:
        b = w.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]); a = b.new_context(viewport={"width": 393, "height": 830}, has_touch=True, permissions=["microphone"]).new_page(); c = b.new_context(viewport={"width": 1300, "height": 800}).new_page()
        for g in (a, c): g.goto(B); g.wait_for_selector("#ga")
        a.evaluate("sxApp.resumed()"); a.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); a.evaluate("window.dispatchEvent(new Event('online'))"); a.wait_for_timeout(500); login(a); login(c); c.wait_for_timeout(800)
        a.click("#mic"); a.wait_for_selector("#rB"); a.wait_for_timeout(1300); a.click("#rB"); a.wait_for_selector(".slip:has-text('给揭东报价')"); c.wait_for_selector(".row:has-text('给揭东报价')", timeout=6000); print("手机说一句，电脑几秒内看到 ok")
        c.click(".row:has-text('给揭东报价') .ck"); a.wait_for_function("Net.list().find(t=>t.title=='给揭东报价').done", timeout=6000); print("电脑上勾掉，手机跟着勾掉 ok")
        a.click(".acts [data-a=close]"); a.click("[data-v=me]"); a.click("[data-a=out]"); a.click("[data-a=outok]"); a.wait_for_selector("#ga"); a.evaluate("sxApp.resumed()"); a.wait_for_timeout(300); login(a); a.evaluate("Net.put(Net.fresh({title:'换账号后再加'}))"); c.wait_for_selector(".row:has-text('换账号后再加')", timeout=6000); print("退出再登录后还能同步 ok"); b.close()
finally: p.kill()
