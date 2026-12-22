def tasks():
    n = 0; out = []
    def T(title, date="", **k):
        nonlocal n; n += 1
        t = {"id": f"{n:015d}", "title": title, "notes": "", "date": date, "endDate": "", "allDay": not k.get("start"), "start": "", "end": "", "remind": [], "repeat": None, "done": False, "doneAt": 0, "ex": {}, "deleted": False, "cu": 1000 + n}; t.update(k)
        if t["start"] and not t["end"]: t["end"] = f"{int(t['start'][:2]) + 1:02d}{t['start'][2:]}"
        out.append(t)
    E = {"type": "never"}
    T("顺德校招面试", "2026-12-28", endDate="2026-12-30"); T("顺德校招面试", "2027-01-11", endDate="2027-01-15"); T("吴妈妈生日", "2026-12-29", repeat={"freq": "yearly", "interval": 1, "end": E})
    T("发工资", "2026-09-10", repeat={"freq": "monthly", "interval": 1, "end": E}, remind=[1440], ex={"2026-12-10": {"done": True, "doneAt": 5}}); T("交社保", "2026-09-15", repeat={"freq": "monthly", "interval": 1, "end": E}, ex={"2026-12-15": {"done": True, "doneAt": 5}})
    T("处理发票和转账事宜", "2026-12-20"); T("打印揭西资料", "2026-12-21"); T("跟顺德农商行开会", "2026-12-23", start="15:00", end="16:30", remind=[10]); T("和杨行长吃饭", "2026-12-23", start="12:00", end="13:30"); T("石岩支行辅导", "2026-12-23", start="09:30", end="11:30"); T("改营业部报告", "2026-12-23")
    T("给揭东报价", "2026-12-24", start="10:00"); T("舒老师访谈马康", "2026-12-24", start="14:30"); T("周报", "2026-12-07", start="09:00", repeat={"freq": "weekly", "interval": 1, "byweekday": [1], "end": E}, ex={"2026-12-21": {"done": True, "doneAt": 5}, "2026-12-14": {"done": True, "doneAt": 5}})
    T("给顺德零售部报课程价格"); T("整理面试官手册"); T("出发去揭西", "2026-12-25", start="07:40", end="09:00"); T("电话会", "2026-12-23", start="15:30", end="16:00"); T("买机票", "2026-12-23", done=True, doneAt=1798000000000)
    return out
