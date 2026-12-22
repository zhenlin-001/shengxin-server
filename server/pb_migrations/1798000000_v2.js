/// <reference path="../pb_data/types.d.ts" />
// V2：跨天日程；大模型接口配置；登录保持一年。账号原样保留。
migrate((app) => {
  const tasks = app.findCollectionByNameOrId("tasks");
  tasks.fields.add(new TextField({ name: "endDate", max: 10 }));
  app.save(tasks);

  const users = app.findCollectionByNameOrId("users");
  users.authToken.duration = 31536000;
  app.save(users);

  // 只有服务器程序能读写，网页接口一律进不来
  app.save(new Collection({ type: "base", name: "conf", fields: [
    { name: "k", type: "text", required: true, max: 40 }, { name: "v", type: "json", maxSize: 200000 },
  ], indexes: ["CREATE UNIQUE INDEX idx_conf_k ON conf (k)"] }));

  // 最早注册的账号当管理员，能配置接口
  const first = app.findRecordsByFilter("users", "id != ''", "created", 1, 0);
  if (first.length) {
    const r = new Record(app.findCollectionByNameOrId("conf"));
    r.set("k", "admin"); r.set("v", { id: first[0].id });
    app.save(r);
  }
}, (app) => {
  app.delete(app.findCollectionByNameOrId("conf"));
  const tasks = app.findCollectionByNameOrId("tasks");
  tasks.fields.removeByName("endDate");
  app.save(tasks);
});
