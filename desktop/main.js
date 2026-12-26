// 省心电脑版：主窗口、桌面小部件、到点弹窗、托盘。界面文件都在安装包里，没网也能打开。
const { app, BrowserWindow, Tray, Menu, ipcMain, protocol, net, screen, shell, session, nativeImage } = require('electron'), path = require('path'), fs = require('fs'), crypto = require('crypto'), { spawn } = require('child_process'), { pathToFileURL } = require('url'), pin = require('./pin');
app.setPath('userData', process.env.SX_USERDATA || path.join(app.getPath('appData'), 'shengxin-v2'));   // 不能和旧版（蓝色图标）共用文件夹，否则旧版开着时新版打不开
if (!app.requestSingleInstanceLock()) app.exit(0);
app.setAppUserModelId('com.shuaxinzhixing.shengxin');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const HOME = 'app://sx/', ROOT = path.join(__dirname, 'app'), FILE = path.join(app.getPath('userData'), 'desk.json');
const W0 = { theme: 'light', opacity: 92, top: false, input: true, group: 'time', sort: 'time', hideDone: true, locked: false, scope: 'all', x: null, y: null, width: 340, height: 560 };
let conf = { widget: true, auto: false, w: { ...W0 } }, main, wid, opt, tray, quitting = false, cards = [], rang = 0;
try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); conf = { ...conf, ...j, w: { ...W0, ...j.w } }; } catch { }
let st; const save = () => { clearTimeout(st); st = setTimeout(flush, 300); }, flush = () => { clearTimeout(st); try { fs.writeFileSync(FILE + '.new', JSON.stringify(conf)); fs.renameSync(FILE + '.new', FILE); } catch { } };
const tell = () => { for (const w of [main, wid, opt]) if (w && !w.isDestroyed()) w.webContents.send('conf', conf); if (tray) menu(); };
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', webmanifest: 'application/manifest+json' };
const prefs = extra => ({ preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required', ...extra });
// 只能停在自己的页面上；外面的网址交给系统浏览器
const guard = w => { w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) e.preventDefault(); }); return w; };

function openMain(show = true) {
  if (!main || main.isDestroyed()) {
    main = guard(new BrowserWindow({ width: 1240, height: 800, minWidth: 400, minHeight: 560, show: false, backgroundColor: '#FBF9F5', title: '省心', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: prefs({ backgroundThrottling: false }) }));
    main.on('close', e => { if (!quitting) { e.preventDefault(); main.hide(); } }); main.loadURL(HOME + 'index.html');
  }
  if (show) { if (main.isMinimized()) main.restore(); main.show(); main.focus(); }
}
const onScreen = b => screen.getAllDisplays().some(d => b.x + b.width > d.workArea.x + 60 && b.x < d.workArea.x + d.workArea.width - 60 && b.y >= d.workArea.y - 10 && b.y < d.workArea.y + d.workArea.height - 60);
function openWidget() {
  if (wid && !wid.isDestroyed()) { wid.showInactive(); return; }
  const c = conf.w, a = screen.getPrimaryDisplay().workArea; if (c.x == null || !onScreen(c)) { c.x = a.x + a.width - c.width - 24; c.y = a.y + 24; } c.height = Math.min(c.height, a.height);
  wid = guard(new BrowserWindow({ x: c.x, y: c.y, width: c.width, height: c.height, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, show: false, title: '省心桌面小部件', webPreferences: prefs({ backgroundThrottling: false }) }));
  wid.loadURL(HOME + 'widget.html'); wid.once('ready-to-show', () => { wid.showInactive(); layer(); });
  wid.on('moved', () => { const b = wid.getBounds(); conf.w.x = b.x; conf.w.y = b.y; save(); }); wid.on('blur', () => { if (!conf.w.top) pin.sink(wid); });
  wid.on('closed', () => { wid = null; if (conf.widget && !quitting) setTimeout(() => conf.widget && openWidget(), 3000); });   // 资源管理器重启会连带关掉它，过几秒再开
}
function layer() { if (!wid || wid.isDestroyed()) return; const t = conf.w.top; wid.setAlwaysOnTop(!!t); pin.pin(wid, !t); if (!t) pin.sink(wid); wid.setMovable(!conf.w.locked); }
function openOpts() {
  if (opt && !opt.isDestroyed()) return opt.show(); const b = wid ? wid.getBounds() : { x: 400, y: 100, width: 0 }, a = screen.getDisplayMatching({ ...b, height: 10, width: Math.max(10, b.width) }).workArea, x = b.x - 416 > a.x ? b.x - 416 : Math.min(b.x + b.width + 16, a.x + a.width - 400);
  opt = guard(new BrowserWindow({ x, y: Math.max(a.y, Math.min(b.y, a.y + a.height - 620)), width: 400, height: 620, frame: false, resizable: false, maximizable: false, minimizable: false, skipTaskbar: true, alwaysOnTop: true, backgroundColor: '#FBF9F5', show: false, webPreferences: prefs() }));
  opt.loadURL(HOME + 'options.html'); opt.once('ready-to-show', () => opt.show()); opt.on('closed', () => opt = null);
}
const setWidget = on => { conf.widget = !!on; save(); if (on) openWidget(); else if (wid) wid.destroy(); if (!on && opt) opt.close(); tell(); };

// 到点弹窗：右下角，一直在最前面，点了才走
function card(o) {
  const a = screen.getPrimaryDisplay().workArea, n = cards.length, w = new BrowserWindow({ width: 372, height: 168, x: a.x + a.width - 388, y: a.y + a.height - 184 - (n % 4) * 178, frame: false, transparent: true, resizable: false, minimizable: false, maximizable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false, webPreferences: prefs() });
  w.o = { ...o, quiet: Date.now() - rang < 4000 }; if (!w.o.quiet) rang = Date.now(); cards.push(w); w.setAlwaysOnTop(true, 'screen-saver'); w.loadURL(HOME + 'card.html'); w.once('ready-to-show', () => { w.showInactive(); }); w.on('closed', () => cards = cards.filter(x => x !== w));
}
// 主窗口左下角的小部件按钮：没开就打开；开着就拿到最前面闪几下，再放回桌面
let pk; function peek() {
  if (!conf.widget || !wid || wid.isDestroyed()) return setWidget(true); if (!onScreen(wid.getBounds())) { const a = screen.getPrimaryDisplay().workArea; wid.setPosition(a.x + a.width - conf.w.width - 24, a.y + 24); }
  pin.pin(wid, false); wid.setAlwaysOnTop(true, 'screen-saver'); wid.showInactive(); wid.webContents.send('peek'); clearTimeout(pk); pk = setTimeout(layer, 3200);
}
const of = e => BrowserWindow.fromWebContents(e.sender);
ipcMain.on('conf', e => e.returnValue = conf); ipcMain.on('card', e => { const w = of(e); e.returnValue = w && w.o || null; });
ipcMain.on('set', (e, p) => { for (const k of Object.keys(W0)) if (k in p && typeof p[k] === (W0[k] === null ? 'number' : typeof W0[k])) conf.w[k] = p[k]; save(); if ('top' in p || 'locked' in p) layer(); tell(); });
ipcMain.on('widget', (e, on) => setWidget(on)); ipcMain.on('opts', openOpts); ipcMain.on('peek', peek); ipcMain.on('bye', e => { const w = of(e); if (w && w !== main && w !== wid) w.close(); });
ipcMain.on('auto', (e, on) => { conf.auto = !!on; app.setLoginItemSettings({ openAtLogin: conf.auto, args: ['--hidden'] }); save(); tell(); });
ipcMain.on('size', (e, w, h) => { if (of(e) !== wid || conf.w.locked) return; const b = wid.getBounds(); conf.w.width = Math.max(240, Math.min(900, Math.round(w))); conf.w.height = Math.max(200, Math.min(1600, Math.round(h))); wid.setBounds({ x: b.x, y: b.y, width: conf.w.width, height: conf.w.height }); save(); });
ipcMain.on('open', (e, k) => { openMain(); if (k) main.webContents.send('act', k, 'open', null); });
ipcMain.on('remind', (e, o) => card({ k: String(o.k || ''), title: String(o.title || ''), sub: String(o.sub || ''), r: o.r || null }));
ipcMain.on('answer', (e, a) => { const w = of(e); if (!w || !w.o) return; if (a === 'open') openMain(); if (a !== 'close' && main) main.webContents.send('act', w.o.k, a, w.o.r); w.close(); });
// 下载新版，核对校验值再安装，装完自己重新打开
let updating = false;
ipcMain.handle('update', async (e, url, sha) => {
  if (updating || !/^[0-9a-f]{64}$/.test(sha || '') || !bases().some(b => url === b + '/shengxin-setup.exe')) return false; updating = true;
  try {
    const f = path.join(app.getPath('temp'), 'shengxin-setup-' + sha.slice(0, 8) + '.exe'), r = await net.fetch(url, { cache: 'no-store' }); if (!r.ok) return false;
    const h = crypto.createHash('sha256'), out = fs.createWriteStream(f); for await (const c of r.body) { h.update(c); if (!out.write(c)) await new Promise(k => out.once('drain', k)); } await new Promise(k => out.end(k));
    if (h.digest('hex') !== sha) { fs.unlinkSync(f); return false; }
    spawn(f, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); quitting = true; flush(); setTimeout(() => app.quit(), 300); return true;
  } catch { return false; } finally { updating = false; }
});
const bases = () => { try { return [...fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8').matchAll(/'(https:\/\/[^']+)'/g)].map(m => m[1]); } catch { return []; } };
const menu = () => tray.setContextMenu(Menu.buildFromTemplate([{ label: '打开省心', click: () => openMain() }, { label: '桌面小部件', type: 'checkbox', checked: conf.widget, click: i => setWidget(i.checked) }, { label: '锁定小部件', type: 'checkbox', checked: conf.w.locked, enabled: conf.widget, click: i => { conf.w.locked = i.checked; save(); layer(); tell(); } }, { type: 'separator' }, { label: '退出', click: () => { quitting = true; app.quit(); } }]));

app.on('second-instance', () => openMain()); app.on('before-quit', () => { quitting = true; flush(); }); app.on('window-all-closed', () => { });
app.whenReady().then(() => {
  const CSP = "default-src 'self'; connect-src 'self' https:" + (process.env.SX_TEST ? ' http://127.0.0.1:*' : '') + "; img-src 'self' https: blob: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'";
  protocol.handle('app', async q => {
    const u = new URL(q.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname))); if (u.host !== 'sx' || !f.startsWith(ROOT + path.sep)) return new Response('', { status: 404 });
    try { const b = await fs.promises.readFile(f); return new Response(b, { headers: { 'content-type': (TYPE[f.split('.').pop()] || 'application/octet-stream') + (/\.(html|js|css|json)$/.test(f) ? '; charset=utf-8' : ''), 'content-security-policy': CSP, 'cache-control': 'no-store' } }); } catch { return new Response('', { status: 404 }); }
  });
  const ok = (wc, p) => p === 'media' && (wc ? wc.getURL().startsWith(HOME) : false);
  session.defaultSession.setPermissionRequestHandler((wc, p, cb, d) => cb(ok(wc, p) && !(d.mediaTypes || []).includes('video'))); session.defaultSession.setPermissionCheckHandler((wc, p) => ok(wc, p));
  Menu.setApplicationMenu(null); tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16, quality: 'best' })); tray.setToolTip('省心'); tray.on('click', () => openMain()); menu();
  openMain(!process.argv.includes('--hidden')); if (conf.widget) openWidget();
  screen.on('display-removed', () => { if (wid && !onScreen(wid.getBounds())) { conf.w.x = null; conf.w.y = null; wid.close(); } });
  setInterval(() => { if (wid && !wid.isDestroyed() && !conf.w.top && !wid.isFocused()) pin.pin(wid, true); }, 60000);
});
