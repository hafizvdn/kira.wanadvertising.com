# usage: render.py stills t1 t2 ...   |   render.py video
import json, subprocess, sys, threading, functools, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright

W = Path(__file__).resolve().parent
FPS, DUR = 30, 20.0
html = (W / 'video.html').read_text(encoding='utf-8').replace('__BOXES__', (W / 'shots/boxes.json').read_text())
(W / 'video_built.html').write_text(html, encoding='utf-8')

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 5299), functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(W)))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()

def frame(pg, t):
    pg.evaluate(f'render({t})')
    pg.evaluate("Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))")
    return pg.screenshot(type='png')

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    pg.goto('http://127.0.0.1:5299/video_built.html'); pg.evaluate('ready()')
    if sys.argv[1] == 'stills':
        (W / 'stills').mkdir(exist_ok=True)
        for t in sys.argv[2:]:
            (W / 'stills' / f't{float(t):05.2f}.png').write_bytes(frame(pg, float(t)))
    else:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        out = W.parent / 'brag.mp4'
        cmd = [ff, '-y', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-',
               '-i', str(W / 'music.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
               '-pix_fmt', 'yuv420p', '-r', str(FPS), '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(out)]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
        n = int(DUR * FPS)
        for i in range(n):
            proc.stdin.write(frame(pg, i / FPS))
            if i % 60 == 0: print('frame', i, flush=True)
        proc.stdin.close(); proc.wait(); print('done', proc.returncode)
    b.close()
srv.shutdown()
