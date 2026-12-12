"""分析每首歌的能量曲线，推测高潮 / Drop 时间点。"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
MUSIC = ROOT / "public" / "music"
TMP = ROOT / ".tmp-audio"
TMP.mkdir(exist_ok=True)

TRACKS = ["nevada", "monody", "endoftime", "higher", "fractures", "feelgood"]
SR = 22050
HOP = 0.10          # 100ms 一帧
WIN = 0.50          # 500ms 分析窗


def decode(name: str) -> np.ndarray:
    wav = TMP / f"{name}.wav"
    if not wav.exists():
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(MUSIC / f"{name}.mp3"),
             "-ac", "1", "-ar", str(SR), "-f", "wav", str(wav)],
            check=True,
        )
    with wave.open(str(wav), "rb") as f:
        data = f.readframes(f.getnframes())
        sr = f.getframerate()
    x = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
    assert sr == SR
    return x


def curve(x: np.ndarray):
    win = int(WIN * SR)
    hop = int(HOP * SR)
    n = max(1, 1 + (len(x) - win) // hop)
    idx = np.arange(n) * hop
    # 用 stride 取帧
    frames = np.lib.stride_tricks.sliding_window_view(x, win)[::hop][:n]
    rms = np.sqrt(np.mean(frames.astype(np.float64) ** 2, axis=1))
    db = 20 * np.log10(np.maximum(rms, 1e-8))
    # 1 秒平滑
    k = int(1.0 / HOP)
    ker = np.ones(k) / k
    smooth = np.convolve(db, ker, mode="same")
    return idx / SR, db, smooth


def candidates(t, smooth, duration):
    """在 20s ~ duration-30s 内，找能量跃升 + 持续高能量。"""
    k3 = int(3.0 / HOP)
    k8 = int(8.0 / HOP)
    out = []
    lo = int(20 / HOP)
    hi = max(lo + k8, int((duration - 30) / HOP))
    for i in range(lo, hi):
        before = smooth[max(0, i - k3):i].mean()
        after = smooth[i:i + k8].mean()
        jump = after - before
        out.append((t[i], jump, after, before))
    out.sort(key=lambda r: -r[1])
    return out


def peak_window(t, smooth, duration):
    k8 = int(8.0 / HOP)
    scores = []
    for i in range(0, max(1, len(smooth) - k8)):
        scores.append((smooth[i:i + k8].mean(), t[i]))
    scores.sort(key=lambda r: -r[0])
    return scores[:8]


def main():
    report = {}
    for name in TRACKS:
        x = decode(name)
        duration = len(x) / SR
        t, db, smooth = curve(x)
        cand = candidates(t, smooth, duration)
        peaks = peak_window(t, smooth, duration)
        print(f"\n=== {name}  {int(duration // 60)}:{duration % 60:05.2f} ===")
        print("  跃升候选:")
        seen = []
        for tt, jump, after, before in cand:
            if any(abs(tt - s) < 8 for s in seen):
                continue
            seen.append(tt)
            print(f"   {int(tt // 60)}:{tt % 60:05.2f}  jump={jump:5.1f}dB  "
                  f"before={before:6.1f} after={after:6.1f}")
            if len(seen) >= 6:
                break
        print("  最响 8s 窗口:")
        for sc, tt in peaks[:4]:
            print(f"   {int(tt // 60)}:{tt % 60:05.2f}  avg={sc:6.1f}dB")
        report[name] = {
            "duration": round(duration, 2),
            "jumps": [[round(tt, 2), round(jump, 1)] for tt, jump, _, _ in cand[:12]],
            "peaks": [[round(tt, 2), round(sc, 1)] for sc, tt in peaks[:8]],
        }
    (ROOT / "scripts" / "climax-analysis.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
