# 120 BPM, A minor (Am-F-C-G), 21 s. Music + SFX on one beat grid from frame 0.
import numpy as np, wave
SR, DUR, BPM = 44100, 21.0, 120
BEAT = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(7)
mixL = np.zeros(N); mixR = np.zeros(N)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t, g=1.0, pan=0.0, bus=None):
    i = int(round(t * SR)); j = min(N, i + len(sig))
    if i >= N: return
    s = sig[: j - i] * g
    (bus or [mixL, mixR])[0][i:j] += s * (1 - pan) ** .5 if bus is None else s
    if bus is None: mixR[i:j] += s * (1 + pan) ** .5
    else: bus[1][i:j] += s
def env(n, a=.004, d=.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)
def lp(x, a):  # one-pole lowpass
    y = np.empty_like(x); acc = 0.0
    for k in range(len(x)): acc += a * (x[k] - acc); y[k] = acc
    return y
def tone(m, dur, d=.25, harm=(1, .5, .25, .12), a=.004):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(h * np.sin(2 * np.pi * hz(m) * (i + 1) * t) * np.exp(-t * (i * 3)) for i, h in enumerate(harm))
    return s * env(n, a, d)

# instruments
def kick():
    n = int(.32 * SR); t = np.arange(n) / SR
    f = 45 + 85 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) + .15 * rng.standard_normal(n) * np.exp(-t * 250)
def clap():
    n = int(.22 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); x = x - lp(x, .25)
    return x * np.exp(-t * 22) * .6
def hat():
    n = int(.06 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); x = x - lp(x, .6)
    return x * np.exp(-t * 70) * .5
def whoosh(dur=.45):
    n = int(dur * SR); t = np.arange(n) / SR
    x = lp(rng.standard_normal(n), .08)
    return x * np.sin(np.pi * t / dur) ** 2 * 1.4

CH = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [55, 60, 64]), (55, [55, 59, 62])]  # Am F C G (root, voicing)
drums_on = lambda t: t >= 1.0 and t < 20.0
end = 20.0
for b in range(int(DUR / BEAT)):
    t = b * BEAT
    root, voice = CH[(b // 4) % 4]
    if drums_on(t):
        add(kick(), t, .85)
        if b % 2 == 1: add(clap(), t, .28, .1)
    for e in range(2):  # 8ths
        te = t + e * BEAT / 2
        if drums_on(te) and e == 1: add(hat(), te, .16, .35)
        if te < end and t >= 1.0:
            add(tone(root - 12, BEAT / 2 * .95, .18, (1, .35, .1)), te, .42)       # bass pulse
        # pluck arpeggio 8ths across the whole piece (quieter in hook)
        if te < end:
            note = voice[(b * 2 + e) % 3] + 12
            add(tone(note, .45, .16), te, .11 if t < 1 else .14, -.25 if e else .25)
# pad chord under the hook, then ring-out chord at outro
for t0, dur, g in [(0, 1.0, .05), (18, 3.0, .07)]:
    n = int(dur * SR); tt = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * hz(m) * tt) + .3 * np.sin(2 * np.pi * hz(m) * 2.003 * tt) for m in [57, 60, 64, 69])
    add(pad * np.minimum(1, tt / .08) * np.exp(-tt / (dur * .5)), t0, g)

# SFX (in key, under the music)
for t in [5.5, 7.0, 8.0, 9.0, 15.0]: add(tone(81, .12, .03, (1, .2)), t, .10, .2)           # click: A5 tick
for t, m in [(0.15, 76), (15.75, 76), (1.0, 69)]: add(tone(m, .3, .09, (1, .3)), t, .16)       # pops
for t, m in [(11.0, 69), (11.5, 72), (12.0, 76)]: add(tone(m, .3, .1, (1, .4, .1)), t, .14)    # board steps A C E
add(tone(88, .9, .35, (1, .3)), 9.5, .07); add(tone(84, .9, .35, (1, .3)), 9.5, .06)           # chime E6/C6 on total
for t in [3.0, 6.0, 10.5, 14.5, 18.0]: add(whoosh(), t - .4, .10)
add(kick(), 18.0, .9); add(tone(45, 1.6, .7, (1, .3)), 18.0, .35)                               # outro hit A1

# light reverb (stereo, short)
ir_n = int(.7 * SR); it = np.arange(ir_n) / SR
for ch in (mixL, mixR):
    ir = rng.standard_normal(ir_n) * np.exp(-it * 7) * .012
    wet = np.fft.irfft(np.fft.rfft(ch, N + ir_n) * np.fft.rfft(ir, N + ir_n))[:N]
    ch += wet
st = np.stack([mixL, mixR], 1)
fade = np.ones(N); fs = int(20.2 * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
st *= fade[:, None]
st = np.tanh(st * 1.1) ; st /= np.abs(st).max() / .89
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', st.shape)
