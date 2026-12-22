# 省心

自用的清单和日程。说一句话，日期、时间、提醒、重复就记好；手机和电脑同步。

- `web/` 界面。`cal.js` 是日历核心（农历、节气、节假日、重复、提醒），`when.js` 是不联网时的日期识别，服务器也用这两份
- `server/` 服务端：PocketBase 的接口（`pb_hooks`）和数据结构（`pb_migrations`）
- `desktop/` Windows 电脑版和桌面小部件（Electron）
- `android/` 安卓外壳，管录音和到点提醒
- `deploy/update.sh` 在服务器上升级，先备份，出错自动退回
- `tests/` 测试：`test_cal.js`、`test_api.py`、`test_ui.py`、`test_upgrade.py`、`test_desktop.py`、`phone.sh`

发新版：改完推到 `main`，在 Actions 里运行“打包发布”，GitHub 会打好安卓包和电脑版并建好发布页，然后在服务器上运行 `sudo bash deploy/update.sh`。

每年 11 月国务院公布放假安排后，在 `web/cal.js` 和 `web/holidays.json` 里加上新一年。

仓库里不放任何账号、日程、密码和密钥。大模型密钥在应用里“我的”页面填写，加密存在自己的服务器上。安卓签名在仓库 Secrets 的 `SX_SIGNING`。
