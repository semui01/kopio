"""Turns two recordings into the app's background loops.
usage: python art/audio.py <kopi shop recording> <music track> [out folder]        needs numpy, scipy and ffmpeg

Both files come out as small MP3s without any tags (a phone recording names the device and the minute it was made). Each is periodic
around its loop points: audio(t) == audio(t + LENGTH) for a few tenths of a second either side, so the join stays silent and seamless
even though browsers disagree about the few milliseconds an MP3 decoder adds at the front.
"""
import pathlib, subprocess, sys
import numpy as np
from scipy import signal as sg

R = 48000
db = lambda v: 20 * np.log10(np.maximum(v, 1e-9)); amp = lambda d: 10 ** (d / 20)

def read(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-ac', str(ch), '-ar', str(R), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)

def write(x, path, kbps, rate=32000):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', str(x.shape[1]), '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-ar', str(rate), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-id3v2_version', '0', '-write_id3v1', '0', str(path)], input=x.astype(np.float32).tobytes(), check=True)

def loudness(x):
    """Integrated loudness in LUFS (BS.1770, gated)."""
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]
    y = sg.lfilter(b2, a2, sg.lfilter(b1, a1, x, axis=0), axis=0); w, h = int(.4 * R), int(.1 * R); c = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); p = (c[w::h] - c[:-w:h][:len(c[w::h])]) / w
    p = p[p > 10 ** ((-70 + .691) / 10)]; p = p[p > p.mean() * .1]; return -.691 + 10 * np.log10(p.mean())

def smooth(p, seconds):
    n = int(seconds * R); k = np.concatenate([np.full(n // 2, p[:n].mean()), p, np.full(n - n // 2, p[-n:].mean())]); c = np.concatenate([[0], np.cumsum(k)]); return (c[n:] - c[:-n])[:len(p)] / n

def level(x, seconds, up, down):
    """Ride the volume slowly, the way a hand on a fader would, to keep quiet and loud stretches closer together."""
    now = db(np.sqrt(smooth((x ** 2).mean(1), seconds))); gain = np.clip(np.median(now) - now, -down, up); return x * amp(smooth(gain, seconds / 2))[:, None]

def tame(x, over):
    """Round off peaks more than `over` dB above the average."""
    top = np.sqrt((x ** 2).mean()) * amp(over); e = np.abs(x).max(1); n = int(.004 * R); e = np.maximum.reduceat(e, np.arange(0, len(e), n)); e = np.repeat(np.maximum(e, np.maximum(np.roll(e, 1), np.roll(e, -1))), n)[:len(x)]
    g = np.minimum(1, top / np.maximum(e, 1e-9)); return x * np.minimum(g, smooth(g, .02))[:, None]

def unknock(x):
    """Replace the odd click or knock (a few milliseconds, far above everything near it) with the sound just before it."""
    n = R // 100; e = np.abs(x[:len(x) // n * n, 0]).reshape(-1, n).max(1); hit = np.where(e > 9 * sg.medfilt(e, 301))[0]; x = x.copy()
    for i in hit: a, b, w = (i - 1) * n, (i + 3) * n, np.ones(4 * n); w[:n // 2] = np.linspace(0, 1, n // 2); w[-n:] = np.linspace(1, 0, n); w = w[:, None]; x[a:b] = x[a:b] * (1 - w) + x[a - 6 * n:b - 6 * n] * w
    return x, len(hit)

def quieten(x, most):
    """Turn down what never changes (fans, frying, hum) by at most `most` dB and leave voices, cups and footsteps alone. Log-MMSE after Ephraim and Malah."""
    from scipy.special import exp1
    f, t, Z = sg.stft(x[:, 0], R, nperseg=2048, noverlap=1536); P = np.abs(Z) ** 2; still = np.percentile(sg.lfilter([.2], [1, -.8], P, axis=1), 12, axis=1)[:, None] * 1.5; low = amp(-most); G = np.ones_like(P); last = np.ones(len(f))
    post = np.minimum(P / still, 1000)
    for i in range(P.shape[1]): xi = np.maximum(.965 * last + .035 * np.maximum(post[:, i] - 1, 0), low ** 2); v = np.maximum(xi / (1 + xi) * post[:, i], 1e-6); g = np.clip(xi / (1 + xi) * np.exp(.5 * exp1(v)), low, 1); G[:, i] = g; last = g ** 2 * post[:, i]
    y = sg.istft(Z * G, R, nperseg=2048, noverlap=1536)[1][:len(x)]; return np.pad(y, (0, len(x) - len(y)))[:, None]

def tone(x, points):
    """Gentle equaliser through (Hz, dB) points."""
    f = np.fft.rfftfreq(8192, 1 / R); hz, d = np.array(points).T; h = np.fft.irfft(amp(np.interp(np.log(np.maximum(f, 20)), np.log(hz), d))); h = np.roll(h, 4096) * np.hanning(8192); return np.stack([sg.fftconvolve(x[:, c], h, 'same') for c in range(x.shape[1])], 1)

def loop(x, start, length, fade, before=0.0):
    """x from `before`, playing on to start+length and joining back to start. The last `fade` seconds melt into what came one length earlier."""
    a, n, m, tail = int(start * R), int(round(length * R)), int(fade * R), int(.5 * R); y = x[:a + n + tail].copy(); s = a + n - m - int(.2 * R); new, old = x[s - n:s - n + m], x[s:s + m]; th = np.linspace(0, np.pi / 2, m)[:, None]; g, h = np.cos(th), np.sin(th)
    rho = float((new * old).sum() / np.sqrt((new ** 2).sum() * (old ** 2).sum())); y[s:s + m] = (old * g + new * h) / np.sqrt(1 + 2 * max(rho, 0) * g * h); y[s + m:] = x[s + m - n:a + tail]; return y[int(before * R):], rho

def kopi_shop(path):
    x = read(path, 1)[R // 2:-R]; x, hits = unknock(x); x = sg.sosfiltfilt(sg.butter(3, 115, 'highpass', fs=R, output='sos'), x, axis=0); x = quieten(x, 9)
    # A warm murmur: the bright range from 1.5 kHz up is where the app's pouring sound lives, and a room full of hiss there sounds like a pour that never stops.
    x = tone(x, [(20, 0), (150, 6), (316, 8.5), (500, 8), (800, 6.3), (1265, -3), (2000, -13), (3160, -15), (5000, -13), (7900, -12), (12000, -16), (15000, -20)]); x = tame(level(x, 7, 7, 6), 15)
    f, t, Z = sg.stft(x[:, 0], R, nperseg=4096, noverlap=4096 - R // 10); A = np.abs(Z) ** 2; e = np.linspace(np.log(150), np.log(9000), 25); B = np.stack([10 * np.log10(A[(f >= np.exp(a)) & (f < np.exp(b))].mean(0) + 1e-12) for a, b in zip(e, e[1:])]); k = 40; c = np.cumsum(np.pad(B, ((0, 0), (1, 0))), 1); M = (c[:, k:] - c[:, :-k]) / k   # four-second averages, ten a second
    length = min(((np.abs(M[:, a] - M[:, b]).mean(), (b - a) / 10, a / 10) for a in range(10, 420, 5) for b in range(a + 880, min(a + 1050, M.shape[1]), 5)), key=lambda q: q[0]); print(f'kopi shop: {hits} knock patched, loops {length[1]} s, the two ends differ by {length[0]:.2f} dB')
    a = length[2]; y, _ = loop(x[int(a * R):], 4.4, length[1], 4.0, before=4.2); return y, .2, length[1]   # the melt needs four seconds of run-up, which are then cut off

def lily_pads(path):
    x = read(path, 2); m = x.mean(1); at = 48 * R; u = m[at:at + 6 * R]; near = range(-200, 201); L = 96 * R + max(near, key=lambda d: float((u * m[at + 96 * R + d:at + 102 * R + d]).sum()))   # the piece repeats itself every 96 s, to the sample
    x = tame(level(x, 8, 5, 1.5), 14); y, rho = loop(x, 53.2, L / R, 4.0); print(f'music: repeats every {L / R:.5f} s, the two passes match {rho:.2f}'); return y, 53.2, L / R

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[3] if len(sys.argv) > 3 else pathlib.Path(__file__).parent.parent / 'audio'); out.mkdir(parents=True, exist_ok=True)
    for name, make, src, kbps, lufs in [('kopi-shop', kopi_shop, sys.argv[1], 56, -23), ('lily-pads', lily_pads, sys.argv[2], 96, -20)]:
        y, start, length = make(src); y *= amp(lufs - loudness(y)); top = db(np.abs(y).max()); y *= min(1, amp(-1.5 - top)); write(y, out / f'{name}.mp3', kbps)
        print(f'{name}.mp3: {len(y) / R:.1f} s, from {start} to {start + length:.4f}, {loudness(y):.1f} LUFS, peak {db(np.abs(y).max()):.1f} dB, {(out / (name + ".mp3")).stat().st_size / 1000:.0f} kB')
