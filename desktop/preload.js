const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('desk', {
  conf: () => r.sendSync('conf'), set: p => r.send('set', p), widget: on => r.send('widget', on), auto: on => r.send('auto', on), opts: () => r.send('opts'), open: k => r.send('open', k),
  remind: o => r.send('remind', o), answer: a => r.send('answer', a), size: (w, h) => r.send('size', w, h), bye: () => r.send('bye'),
  update: (url, sha) => r.invoke('update', url, sha), on: f => r.on('act', (e, k, a, o) => f(k, a, o)), peek: () => r.send('peek'), onPeek: f => r.on('peek', () => f()), onConf: f => r.on('conf', (e, c) => f(c)), card: () => r.sendSync('card'),
});
