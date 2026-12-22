{
const $ = i => document.getElementById(i); let c = desk.conf().w;
const sel = (k, l) => `<select data-k="${k}">${l.map(([v, t]) => `<option value="${v}" ${c[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`, sw = (k, t, on) => `<button class="sw" role="switch" aria-checked="${on}" data-k="${k}"><span class="grow">${t}</span><em></em></button>`, ln = (t, x) => `<label class="sw"><span class="grow">${t}</span>${x}</label>`;
const draw = () => $('b').innerHTML = `<h3>外观</h3><div class="box">${ln('主题', sel('theme', [['light', '浅色，深字'], ['dark', '深色，白字']]))}${ln('不透明度', `<input type="range" min="20" max="100" value="${c.opacity}" id="op" aria-label="不透明度"><span class="soft sm" id="on" style="width:42px;text-align:right">${c.opacity}%</span>`)}</div>
<h3>显示</h3><div class="box">${sw('top', '置于顶层', c.top)}${sw('input', '显示添加输入框', c.input)}${sw('locked', '锁定位置和大小', c.locked)}</div>
<h3>日程</h3><div class="box">${ln('分组', sel('group', [['time', '时间'], ['none', '不分组']]))}${ln('排序', sel('sort', [['time', '时间'], ['title', '标题'], ['new', '最近改的']]))}${sw('hideDone', '隐藏已完成', c.hideDone)}</div>`;
$('x').innerHTML = UI.ICON.x; $('x').onclick = () => desk.bye();
document.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) desk.set({ [b.dataset.k]: !c[b.dataset.k] }); }); document.addEventListener('change', e => e.target.dataset.k && desk.set({ [e.target.dataset.k]: e.target.value })); document.addEventListener('input', e => { if (e.target.id === 'op') { c.opacity = +e.target.value; $('on').textContent = c.opacity + '%'; desk.set({ opacity: c.opacity }); } });
document.addEventListener('keydown', e => e.key === 'Escape' && desk.bye());
desk.onConf(x => { const slide = document.activeElement && document.activeElement.id === 'op'; c = x.w; if (!slide) draw(); }); draw();
}
