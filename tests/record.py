"""把 web/sound.js 里的两个提示音录成安卓用的文件。改了声音才要重跑：python3 tests/record.py"""
import base64, os, subprocess
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as w:
    b = w.chromium.launch(); g = b.new_page(); g.add_script_tag(path=R + "/web/sound.js")
    for k, sec in (("done", 1.1), ("remind", 3.2)):
        d = g.evaluate("""async ([k, sec]) => { const c = new OfflineAudioContext(1, 44100 * sec, 44100); Snd.render(c, k, .01); const f = (await c.startRendering()).getChannelData(0); let p = 0; for (const x of f) p = Math.max(p, Math.abs(x)); const i = new Int16Array(f.length); f.forEach((x, n) => i[n] = x / p * .89 * 32767); let s = ''; const u = new Uint8Array(i.buffer); for (let n = 0; n < u.length; n += 8192) s += String.fromCharCode(...u.subarray(n, n + 8192)); return [btoa(s), p]; }""", [k, sec]); print(k, "峰值", round(d[1], 2))
        out = f"{R}/android/app/src/main/res/raw/{k}.ogg"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "44100", "-ac", "1", "-i", "-", "-c:a", "libvorbis", "-q:a", "5", out], input=base64.b64decode(d[0]), check=True); print(out, os.path.getsize(out))
    b.close()
