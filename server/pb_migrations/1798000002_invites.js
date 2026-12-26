/// <reference path="../pb_data/types.d.ts" />
// 一人一个邀请码：用过就失效。通用邀请码从这一版起不再能注册。账号和日程不动。
migrate((app) => {
  app.save(new Collection({ type: "base", name: "invites", fields: [          // 不写规则，网页接口一律进不来
    { name: "code", type: "text", required: true, max: 20 }, { name: "note", type: "text", max: 40 },
    { name: "user", type: "text", max: 15 }, { name: "usedAt", type: "number" }, { name: "off", type: "bool" },
    { name: "created", type: "autodate", onCreate: true, onUpdate: false },
  ], indexes: ["CREATE UNIQUE INDEX idx_invites_code ON invites (code)"] }));
}, (app) => { app.delete(app.findCollectionByNameOrId("invites")); });
