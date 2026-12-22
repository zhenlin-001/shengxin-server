// 把网页文件和小部件页面放进 app/，写入服务器地址和版本号：node stage.js 主地址 备用地址 版本号
const fs = require('fs'), path = require('path'), [base = '', spare = '', code = '0'] = process.argv.slice(2), out = path.join(__dirname, 'app'), ok = u => !u || /^https:\/\/[A-Za-z0-9.:-]+$/.test(u) || process.env.SX_TEST;
if (!ok(base) || !ok(spare) || !/^\d+$/.test(code)) throw new Error('地址或版本号写得不对');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
for (const d of ['../web', 'ui']) for (const f of fs.readdirSync(path.join(__dirname, d))) if (/\.(html|js|css|svg)$|^holidays\.json$/.test(f)) fs.copyFileSync(path.join(__dirname, d, f), path.join(out, f));
fs.writeFileSync(path.join(out, 'config.js'), `window.SX_BASE = '${base}'; window.SX_SPARE = '${spare}'; window.SX_CODE = ${code};\n`);
const p = path.join(__dirname, 'package.json'), j = JSON.parse(fs.readFileSync(p)); j.version = `2.0.${code}`; fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
