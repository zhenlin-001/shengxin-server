// 把小部件固定在桌面上：认“桌面”当主人，按“显示桌面”时就不会跟着收走。只在 Windows 上有用，失败就当普通窗口。
let u = null;
try { if (process.platform === 'win32') { const k = require('koffi').load('user32.dll'); u = { find: k.func('__stdcall', 'FindWindowW', 'intptr_t', ['str16', 'str16']), set: k.func('__stdcall', 'SetWindowLongPtrW', 'intptr_t', ['intptr_t', 'int', 'intptr_t']), pos: k.func('__stdcall', 'SetWindowPos', 'bool', ['intptr_t', 'intptr_t', 'int', 'int', 'int', 'int', 'uint']) }; } } catch (e) { console.error('pin', e.message); }
const h = w => w.getNativeWindowHandle().readBigInt64LE();
exports.works = () => !!u;
exports.pin = (w, on) => { try { if (u) u.set(h(w), -8, on ? u.find('Progman', null) : 0); } catch (e) { console.error('pin', e.message); } };
exports.sink = w => { try { if (u) u.pos(h(w), 1, 0, 0, 0, 0, 0x13); } catch { } };      // 放到所有窗口下面，不抢焦点
