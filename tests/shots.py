import sys, os, datetime; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *; import sample
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/shots"; os.makedirs(out, exist_ok=True); p, B, M, data = start(8193)
try:
    t = setup(B, M); call(B, "POST", "/api/sx/sync", {"since": "", "push": sample.tasks()}, t); STATE["script"]["下周三下午三点跟顺德农商行开会，提前十分钟叫我"] = {"items": [item("跟顺德农商行开会", "2026-12-30", start="15:00", end="16:00", remind=[10])]}; STATE["script"]["月底交报告"] = {"items": [item("交报告", "2026-12-30", unsure="")]}
    with sync_playwright() as w:
        b = w.chromium.launch(); errs = []
        for name, vp in (("m", (393, 830)), ("w", (1360, 820))):
            g = b.new_context(viewport={"width": vp[0], "height": vp[1]}, device_scale_factor=2 if name == "m" else 1, has_touch=name == "m").new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: m.type == "error" and errs.append(m.text)); g.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 10, 0)); g.goto(B); g.wait_for_selector("#ga"); g.screenshot(path=f"{out}/{name}-login.png"); g.fill("#ga", "lin"); g.fill("#gp", "password1"); g.click("#gf .btn"); g.wait_for_selector(".ev"); g.wait_for_timeout(400); s = lambda n: (g.wait_for_timeout(350), g.screenshot(path=f"{out}/{name}-{n}.png"))
            s("month"); g.click("[data-a=view][data-v=week]"); s("week"); g.click("[data-a=view][data-v=day]"); s("day")
            if name == "m": g.click("[data-a=tab][data-v=list]"); s("list"); g.click("[data-a=type]"); g.fill("#tx", "下周三下午三点跟顺德农商行开会，提前十分钟叫我"); g.click("#tf .btn:not([type])"); g.wait_for_selector(".slip"); s("result"); g.click("[data-a=resedit]"); s("edit"); g.click(".sheet [data-a=close]"); g.click("[data-a=type]"); g.fill("#tx", "月底交报告"); g.click("#tf .btn:not([type])"); g.wait_for_selector(".slip.ask"); s("ask"); g.click(".sheet [data-a=close]"); g.click("[data-a=tab][data-v=cal]"); g.click("[data-a=view][data-v=month]"); g.click(".dy[data-v='2026-12-28'] b"); s("daysheet"); g.click(".sheet [data-a=close]")
            g.click("[data-a=tab][data-v=me]"); s("me"); g.click("[data-a=theme][data-v=dark]"); g.click("[data-a=tab][data-v=cal]"); g.click("[data-a=view][data-v=month]") if name == "m" else 0; s("dark"); g.evaluate("Net.setPref({theme:'light',cal:'month'})"); g.wait_for_timeout(1000)
        b.close(); print("页面报错：", errs)
finally: p.kill()
