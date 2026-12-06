# Polished: 96 BPM, D major (Dmaj7-Bm7-Gmaj7-A), 20 s. Soft keys + pad + sub; SFX in key on the beat grid.
import numpy as np, wave
SR, DUR, BPM = 44100, 20.0, 96
BEAT = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(3)
L = np.zeros(N); R = np.zeros(N)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(s, t, g=1.0, pan=0.0):
    i = int(round(t * SR)); j = min(N, i + len(s))
    if i >= N: return
    L[i:j] += s[: j - i] * g * np.sqrt(1 - pan) ; R[i:j] += s[: j - i] * g * np.sqrt(1 + pan)
def keys(m, dur, d=.7):  # soft electric-piano-ish
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2*np.pi*hz(m)*t) + .35*np.sin(2*np.pi*hz(m)*2*t)*np.exp(-t*4) + .12*np.sin(2*np.pi*hz(m)*3*t)*np.exp(-t*8)
    return s * np.minimum(1, t/.008) * np.exp(-t/d)
def pad(ms, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2*np.pi*hz(m)*t) + .5*np.sin(2*np.pi*hz(m)*1.004*t) for m in ms)
    a = np.minimum(1, t/.6) * np.minimum(1, (dur - t)/.6)
    return s * a
def sub(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2*np.pi*hz(m)*t) * np.minimum(1, t/.02) * np.exp(-t/.9)
def thump():
    n = int(.4*SR); t = np.arange(n)/SR; f = 40 + 50*np.exp(-t*20)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*7)
def shaker():
    n = int(.05*SR); t = np.arange(n)/SR; x = rng.standard_normal(n); x = np.diff(x, prepend=0)
    return x * np.exp(-t*90) * .4

CH = [(50, [62, 66, 69, 73]), (47, [62, 66, 69, 71]), (43, [62, 66, 71, 74]), (45, [61, 64, 69, 71])]  # D Bm G A
nb = int(DUR / BEAT)
for b in range(nb):
    t = b * BEAT; root, v = CH[(b // 4) % 4]
    if b % 4 == 0: add(pad([x - 12 for x in v[:3]], 4 * BEAT + .6), t, .018)
    for e in range(2):
        te = t + e * BEAT / 2
        if te >= 19.4: continue
        note = v[(b * 2 + e) % 4] + (12 if (b*2+e) % 8 >= 6 else 0)
        add(keys(note, 1.2, .55), te, .085 if t < 3.75 else .1, .3 if e else -.3)
    if 3.75 <= t < 19.4:
        if b % 4 == 0: add(sub(root - 12, 4*BEAT), t, .32)
        add(thump(), t, .22 if b % 2 == 0 else .12)
        add(shaker(), t + BEAT/2, .07, .4)

# SFX (soft, in key)
for t in [5.0, 6.25, 7.5]: add(keys(86, .2, .05), t, .05, .2)                          # muted clicks D6
for t, m in [(10.625, 66), (11.25, 69), (11.875, 74)]: add(keys(m + 12, .9, .4), t, .07)  # board steps F#-A-D
add(keys(81, 1.5, .6), 8.75, .045); add(keys(85, 1.5, .6), 8.75, .035)                    # shimmer on total
for t in [3.75, 10.0, 15.0]:                                                               # soft swell into cuts
    n = int(.6*SR); tt = np.arange(n)/SR; x = rng.standard_normal(n)
    for _ in range(3): x = np.convolve(x, np.ones(40)/40, 'same')
    add(x * np.sin(np.pi*tt/.6)**2 * 3, t - .45, .05)
add(sub(38, 4.0), 15.0, .4); add(pad([62, 66, 69, 73], 5.0), 15.0, .022)                   # outro low D

ir_n = int(1.6*SR); it = np.arange(ir_n)/SR
for ch in (L, R):
    ir = rng.standard_normal(ir_n) * np.exp(-it*3.2) * .01
    ch += np.fft.irfft(np.fft.rfft(ch, N+ir_n) * np.fft.rfft(ir, N+ir_n))[:N]
st = np.stack([L, R], 1)
f = np.ones(N); fs = int(19.0*SR); f[fs:] = np.linspace(1, 0, N - fs) ** 1.3
f[:int(.25*SR)] = np.linspace(0, 1, int(.25*SR))
st = np.tanh(st * f[:, None] * 1.2); st /= np.abs(st).max() / .89
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes())
print('ok')
