// 两个提示音：打勾“叮”一声，到点响一段。现场合成，不用声音文件；安卓里的 done.ogg、remind.ogg 是用这份代码录出来的（tests/record.py）
(function () {
  const S = window.Snd = {}, N = {                                     // [第几秒, 音高, 响多久, 多大声]
    done: [[0, 1318.5, .35, .5], [.085, 1975.5, .85, .7]],
    remind: [0, 1.45].flatMap(t => [[t, 784, 1, .6], [t + .16, 1046.5, 1, .6], [t + .32, 1318.5, 1.3, .7]]),
  };
  const get = () => { try { return JSON.parse(localStorage.getItem('sx2.snd')) || {}; } catch { return {}; } };
  S.on = k => get()[k] !== false;                                      // 每台设备各自开关，不跟着账号走
  S.set = (k, v) => { try { localStorage.setItem('sx2.snd', JSON.stringify({ ...get(), [k]: v })); } catch { } };
  S.render = (ac, k, at) => {
    const out = ac.createGain(); out.gain.value = .42; out.connect(ac.destination);
    for (const [t, f, d, v] of N[k]) for (const [m, a, q] of [[1, 1, 1], [2, .28, .6], [3.01, .1, .35]]) {
      const o = ac.createOscillator(), g = ac.createGain(), s = at + t; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v * a, s + .005); g.gain.exponentialRampToValueAtTime(.0001, s + d * q); o.connect(g).connect(out); o.start(s); o.stop(s + d * q + .02);
    }
  };
  let ac; S.play = k => {
    if (!S.on(k)) return;
    if (window.SXA) { if (k === 'done') window.SXA.done(); return; }      // 安卓交给系统放，才能跟着响铃、静音走
    try { ac = ac || new AudioContext(); const go = () => S.render(ac, k, ac.currentTime + .02); ac.state === 'running' ? go() : ac.resume().then(go, () => { }); S.last = k; S.n = (S.n || 0) + 1; } catch { }
  };
})();
