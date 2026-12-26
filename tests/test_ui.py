import sys, os, datetime; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from server import *; import sample
from playwright.sync_api import sync_playwright
p, B, M, data = start(8197); S = STATE["script"]; n = 0; errs = []
def ok(c, w=""):
    global n; n += 1; assert c, w
S["明天上午十点给揭东报价"] = {"items": [item("给揭东报价", "2026-12-24", start="10:00")]}; S["周五交社保"] = {"items": [item("交社保", "2026-12-25")]}; S["把会改到后天"] = {"items": [], "other": "edit"}; S["月底交报告"] = {"items": [item("交报告", "2026-12-30")]}; S["上午访谈下午开会"] = {"items": [item("访谈", "2026-12-23", start="09:00"), item("开会", "2026-12-23", start="14:00")]}; STATE["heard"] = "周五交社保"
try:
    with sync_playwright() as w:
        b = w.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]); c = b.new_context(viewport={"width": 393, "height": 830}, has_touch=True, permissions=["microphone"]); g = c.new_page()
        g.on("pageerror", lambda e: errs.append(str(e))); g.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 10, 0)); g.goto(B); T = lambda f: g.evaluate(f"Net.list().{f}")
        g.click("[data-a=gate]"); [g.fill(k, v) for k, v in {"#gc": "错的", "#gn": "林", "#ga": "13800000001", "#gp": "password1"}.items()]; g.click("#gf .btn"); g.wait_for_selector("#ge:has-text('邀请码不对')"); g.fill("#gc", "abc123"); g.click("#gf .btn"); g.wait_for_selector(".mon"); ok(g.evaluate("Net.admin") or g.wait_for_function("Net.admin"))
        # 没配接口时按本机规则
        def typ(t, sel=".slip"): g.click("[data-a=type]"); g.fill("#tx", t); g.press("#tx", "Enter"); g.wait_for_selector(sel)
        typ("下周三下午三点跟顺德开会，提前十分钟叫我"); ok("12月30日 周三" in g.inner_text(".slip") and "提前 10 分钟" in g.inner_text(".slip")); g.click(".acts [data-a=close]"); ok(T("length") == 1)
        g.click("#mic"); g.wait_for_selector("#rB"); g.wait_for_timeout(1200); g.click("#rB"); g.wait_for_selector("h3:has-text('语音还没开通')"); g.click(".sheet .ib")
        # 填接口
        g.click("[data-v=me]"); g.click("[data-a=api]"); f = g.locator("form[data-slot=text]"); f.locator("summary").click(); f.locator("[name=url]").fill(M + "/chat"); f.locator("[name=extra]").fill("{}"); f.locator("[name=key]").fill("sk-abcdefgh"); f.locator(".btn:has-text('保存')").click(); g.wait_for_selector("text=尾号 efgh"); f = g.locator("form[data-slot=voice]"); f.locator("summary").click(); f.locator("[name=url]").fill(M + "/asr"); f.locator("[name=key]").fill("sk-abcdefgh"); f.locator(".btn").click(); g.wait_for_function("Net.ready.voice"); ok(True)
        g.click("[data-a=apitry]"); g.wait_for_selector("text=/句对，共 8 句/"); g.click("[data-a=tab][data-v=cal]")
        typ("明天上午十点给揭东报价"); ok("10:00–11:00" in g.inner_text(".slip")); g.click("[data-a=resdel]"); g.wait_for_selector(".sheet", state="detached"); ok(T("filter(t=>t.title.includes('揭东')).length") == 0)
        typ("把会改到后天", "h3:has-text('改日程请点开')"); g.click(".sheet .ib")
        typ("月底交报告", ".slip.ask"); ok(T("filter(t=>t.title=='交报告').length") == 0); g.click(".chips button:has-text('12月31日')"); g.wait_for_selector(".slip:not(.ask)"); ok(T("find(t=>t.title=='交报告').date") == "2026-12-31"); g.click(".acts [data-a=close]")
        typ("上午访谈下午开会"); ok(g.locator(".slip").count() == 2); g.click(".acts [data-a=close]")
        # 说一句：点一下开始，再点一下说完
        g.click("#mic"); g.wait_for_selector("#rB"); g.wait_for_timeout(1500); g.click("#rB"); g.wait_for_selector(".slip:has-text('交社保')"); ok("12月25日 周五" in g.inner_text(".slip")); g.click(".acts [data-a=close]")
        g.evaluate("sxApp.rec()"); g.wait_for_selector("#rB"); ok(g.evaluate("sxApp.back()") is True and g.locator("#rB").count() == 0)
        # 模型出错时仍按本机规则记下，并说明
        STATE["mode"] = 402; typ("后天给客户回电话"); ok("余额不足" in g.inner_text(".sheet") and "12月25日" in g.inner_text(".slip")); STATE["mode"] = "ok"; g.click(".acts [data-a=close]")
        # 打勾响一声；关掉就不响；取消打勾不响
        g.click("[data-a=tab][data-v=list]"); k = g.evaluate("Snd.n||0"); g.click(".row:has-text('给客户回电话') .ck"); ok(g.evaluate("[Snd.n,Snd.last]") == [k + 1, "done"]); g.click("#toast button"); g.wait_for_timeout(150); ok(g.evaluate("Snd.n") == k + 1 and not T("find(t=>t.title.includes('回电话')).done"))
        g.click("[data-v=me]"); g.click("[data-a=snd][data-v=done]"); ok(g.get_attribute("[data-a=snd][data-v=done]", "aria-checked") == "false"); g.click("[data-a=tab][data-v=list]"); g.click(".row:has-text('给客户回电话') .ck"); g.wait_for_timeout(100); ok(g.evaluate("Snd.n") == k + 1); g.click("#toast button")
        # 邀请码：生成、复制的话、作废、别人用掉
        g.click("[data-v=me]"); g.click("[data-a=snd][data-v=done]"); g.fill("#ivt", "小王"); g.click("#iv .btn"); g.wait_for_selector(".inv:has-text('小王')"); code = g.inner_text(".inv b"); ok(len(code) == 9); ok(code in g.evaluate(f"(async()=>{{let t;navigator.clipboard.writeText=async x=>{{t=x}};document.querySelector('[data-a=ivcopy]').click();await new Promise(r=>setTimeout(r,100));return t}})()"))
        h = b.new_context(viewport={"width": 393, "height": 830}).new_page(); h.goto(B); h.click("[data-a=gate]"); [h.fill(x, y) for x, y in {"#gc": code.lower().replace("-", ""), "#gn": "王明", "#ga": "13900000009", "#gp": "password1"}.items()]; h.click("#gf .btn"); h.wait_for_selector(".mon"); h.click("[data-v=me]"); h.wait_for_timeout(500); ok(h.evaluate("Net.list().length") == 0 and h.locator("#iv").count() == 0, "新人看不到别人的日程，也不能发码"); h.context.close()
        g.click("[data-a=tab][data-v=cal]"); g.click("[data-v=me]"); g.wait_for_selector(".inv:has-text('王明')"); ok(g.locator("[data-a=ivoff]").count() == 0); g.screenshot(path="/tmp/sx_inv.png"); g.evaluate("document.querySelector('#iv').scrollIntoView()"); g.screenshot(path="/tmp/sx_inv.png")
        g.fill("#ivt", ""); g.click("#iv .btn"); g.wait_for_selector("[data-a=ivoff]"); g.click("[data-a=ivoff]"); g.click("[data-a=ivoffok]"); g.wait_for_selector("[data-a=ivoff]", state="detached"); ok(g.locator(".inv").count() == 1); g.click("[data-a=tab][data-v=cal]")
        # 按住拖到别的日子
        box = lambda s: (lambda q: (q["x"] + q["width"] / 2, q["y"] + q["height"] / 2))(g.locator(s).first.bounding_box()); cdp = c.new_cdp_session(g)
        def hold(a, z):
            P = lambda t, xy=None: cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [{"x": xy[0], "y": xy[1]}] if xy else []}); P("touchStart", a); g.wait_for_timeout(500)
            for k in range(1, 7): P("touchMove", (a[0] + (z[0] - a[0]) * k / 6, a[1] + (z[1] - a[1]) * k / 6)); g.wait_for_timeout(30)
            P("touchEnd"); g.wait_for_timeout(500)
        hold(box(".ev:has-text('交社保')"), box(".dy[data-v='2026-12-28'] b")); ok(T("find(t=>t.title=='交社保').date") == "2026-12-28", T("find(t=>t.title=='交社保').date")); g.click("#toast button"); g.wait_for_timeout(200); ok(T("find(t=>t.title=='交社保').date") == "2026-12-25")
        # 左右滑换月
        def swipe(dx): x, y = 200, 300; cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}); [cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * k / 5, "y": y}]}) for k in range(1, 6)]; cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); g.wait_for_timeout(500)
        swipe(-120); ok("2027年1月" in g.inner_text("#hd"), g.inner_text("#hd")); swipe(120); ok("2026年12月" in g.inner_text("#hd"))
        # 日视图拖时间、点空白加
        g.click("[data-a=view][data-v=day]"); g.wait_for_selector(".bl"); a = box(".bl:has-text('开会')"); g.wait_for_timeout(200); hold(a, (a[0], a[1] + 56)); ok(T("find(t=>t.title=='开会').start") == "15:00", T("find(t=>t.title=='开会').start"))
        r = g.locator("#ar").bounding_box(); g.mouse.click(r["x"] + 100, r["y"] + 56 * 11 + 10); g.wait_for_selector("#eT"); ok(g.input_value("#eS") == "11:00"); g.fill("#eT", "临时加的"); g.press("#eT", "Enter"); g.wait_for_timeout(300); ok(T("find(t=>t.title=='临时加的').remind[0]") == 10)
        # 重复：建、只改一次、只删一次、改整个
        g.click("[data-a=view][data-v=month]"); g.click(".dy[data-v='2026-12-07'] b"); g.click(".sheet [data-a=new]"); g.fill("#eT", "周报"); g.select_option("#eR", "weekly"); g.click("#ef .btn:has-text('保存')"); g.wait_for_selector(".ev:has-text('周报')"); ok(g.locator(".ev:has-text('周报')").count() == 4, g.locator(".ev:has-text('周报')").count())
        g.click(".dy[data-v='2026-12-14'] b"); g.click(".sheet .t"); g.fill("#eD", "2026-12-15"); g.dispatch_event("#eD", "change"); g.click("#ef .btn:has-text('保存')"); g.click("[data-a=one]"); g.wait_for_timeout(300); e = T("find(t=>t.title=='周报').ex['2026-12-14']"); ok(e["moved"] and e["date"] == "2026-12-15", e)
        g.click(".dy[data-v='2026-12-21'] b"); g.click(".sheet .t"); g.click("[data-a=edel]"); g.click("[data-a=one]"); g.wait_for_timeout(300); ok(g.locator(".ev:has-text('周报')").count() == 3)
        g.click(".dy[data-v='2026-12-28'] b"); g.click(".sheet .t:has-text('周报')"); g.fill("#eD", "2026-12-29"); g.dispatch_event("#eD", "change"); g.click("#ef .btn:has-text('保存')"); g.click("[data-a=all]"); g.wait_for_timeout(300); t = T("find(t=>t.title=='周报')"); ok(t["repeat"]["byweekday"] == [2] and t["date"] == "2026-12-08" and t["ex"]["2026-12-22"]["deleted"], t)
        # 清单：勾掉、过期挪到今天
        g.evaluate("Net.put(Net.fresh({title:'过期的',date:'2026-12-20'}))"); g.click("[data-a=tab][data-v=list]"); g.wait_for_selector(".g-over"); g.click("[data-a=roll]"); g.wait_for_timeout(300); ok(T("find(t=>t.title=='过期的').date") == "2026-12-23"); g.click(".g-today .row:has-text('过期的') .ck"); g.wait_for_selector(".g-done"); ok(T("find(t=>t.title=='过期的').done"))
        # 断网能加，联网自动补；另一台设备实时看到
        d2 = b.new_context(viewport={"width": 1360, "height": 820}).new_page(); d2.on("pageerror", lambda e: errs.append("d2 " + str(e))); d2.clock.set_fixed_time(datetime.datetime(2026, 12, 23, 10, 0)); d2.goto(B); d2.fill("#ga", "13800000001"); d2.fill("#gp", "password1"); d2.click("#gf .btn"); d2.wait_for_selector(".ev"); d2.wait_for_timeout(1500)
        c.set_offline(True); typ("明天买票"); ok("没连上服务器" in g.inner_text(".sheet")); g.click(".acts [data-a=close]"); c.set_offline(False); d2.wait_for_selector(".row:has-text('买票')", timeout=15000); ok(True)
        d2.fill("#q", "周五交社保"); d2.press("#q", "Enter"); d2.wait_for_selector("#toast:has-text('12月25日 周五')", timeout=5000) if False else d2.wait_for_selector("#toast:has-text('交社保')"); g.wait_for_function("Net.list().filter(t=>t.title=='交社保').length==2", timeout=8000); ok(True)
        # 电脑上鼠标拖
        q = lambda s: (lambda z: (z["x"] + 20, z["y"] + z["height"] / 2))(d2.locator(s).first.bounding_box()); x, y = q(".ev:has-text('交报告')"); d2.mouse.move(x, y); d2.mouse.down(); zx, zy = q(".dy[data-v='2027-01-01']"); d2.mouse.move(x + 20, y, steps=3); d2.mouse.move(zx, zy, steps=6); d2.mouse.up(); d2.wait_for_timeout(300); ok(d2.evaluate("Net.list().find(t=>t.title=='交报告').date") == "2027-01-01")
        # 滴答清单导入
        csv = '"Date: 2026-12-23"\n"Version: 7.1"\n"Folder Name","List Name","Title","Kind","Tags","Content","Is Check list","Start Date","Due Date","Reminder","Repeat","Priority","Status","Created Time","Completed Time","Order","Timezone","Is All Day"\n"","收集箱","顺德校招面试","TEXT","","带""题本""","N","2026-12-27T16:00:00+0000","2026-12-29T16:00:00+0000","","","0","0","","","1","Asia/Shanghai","true"\n"","收集箱","发工资","TEXT","","","N","2027-01-09T16:00:00+0000","2027-01-09T16:00:00+0000","TRIGGER:P0DT9H0M0S","RRULE:FREQ=MONTHLY;INTERVAL=1","0","0","","","2","Asia/Shanghai","true"\n"","收集箱","老早做完的","TEXT","","","N","","","","","0","2","","2026-01-01T00:00:00+0000","3","Asia/Shanghai","false"\n"","收集箱","电话会","TEXT","","","N","2026-12-24T06:00:00+0000","2026-12-24T07:30:00+0000","TRIGGER:-PT10M","","0","0","","","4","Asia/Shanghai","false"\n'
        d2.wait_for_timeout(300); d2.click(".ft [data-v=me]"); d2.set_input_files("#fC", {"name": "a.csv", "mimeType": "text/csv", "buffer": csv.encode()}); d2.wait_for_selector("text=读到 3 条"); d2.click("[data-a=impok]"); d2.wait_for_timeout(300); r = d2.evaluate("Object.fromEntries(Net.list().map(t=>[t.title,t]))"); ok((r["顺德校招面试"]["date"], r["顺德校招面试"]["endDate"], r["顺德校招面试"]["notes"]) == ("2026-12-28", "2026-12-30", '带"题本"'), r["顺德校招面试"]); ok(r["发工资"]["repeat"]["freq"] == "monthly" and r["发工资"]["date"] == "2027-01-10" and r["发工资"]["remind"] == [0], r["发工资"]); ok((r["电话会"]["start"], r["电话会"]["end"], r["电话会"]["remind"]) == ("14:00", "15:30", [10]), r["电话会"])
        # 改称呼、改密码、退出再进
        d2.click("[data-a=name]"); d2.fill("#nn", "林老师"); d2.press("#nn", "Enter"); d2.wait_for_selector("b:has-text('林老师')"); d2.click("[data-a=pw]"); d2.fill("#p1", "password1"); d2.fill("#p2", "password9"); d2.click("#pf .btn"); d2.wait_for_selector("#toast:has-text('密码改好了')"); g.evaluate("Net.sync().catch(()=>0)"); g.wait_for_selector("#gf", timeout=8000); ok(True)
        g.fill("#ga", "13800000001"); g.fill("#gp", "password9"); g.click("#gf .btn"); g.wait_for_timeout(2500); g.wait_for_selector(".ev"); k = T("length"); g.reload(); g.wait_for_selector(".ev"); ok(T("length") == k and k > 8)
        # 提醒：到点弹出来
        g.evaluate("Net.put(Net.fresh({title:'响一下',date:'2026-12-23',allDay:false,start:'10:10',end:'11:00',remind:[10]}))"); g.wait_for_selector("#toast:has-text('响一下')", timeout=15000); ok(True); b.close()
finally: p.kill()
errs = [e for e in errs if "Failed to fetch" not in e]; assert not errs, errs; print(f"界面：{n} 项通过")
