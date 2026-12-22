/// <reference path="../pb_data/types.d.ts" />
// V1 里只有模拟的日程，标成已删除（各端同步后就不见了）。账号不动。部署脚本会先整库备份。
migrate((app) => {
  app.db().newQuery("UPDATE tasks SET deleted = TRUE, cu = {:t}, updated = strftime('%Y-%m-%d %H:%M:%fZ')").bind({ t: Date.now() }).execute();
}, () => {});
