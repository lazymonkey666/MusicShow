import sys
sys.path.insert(0, "scripts")
from analyze_climax import decode, TRACKS, SR
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy import signal

fig, axes = plt.subplots(2, 3, figsize=(20, 10))
for ax, name in zip(axes.ravel(), TRACKS):
    x = decode(name)
    f, t, Z = signal.stft(x, fs=SR, nperseg=2048, noverlap=1536)
    mag = 20*np.log10(np.abs(Z)+1e-8)
    ax.pcolormesh(t, f, mag, cmap="magma", vmin=-80, vmax=0, shading="auto")
    ax.set_ylim(0, 8000)
    ax.set_title(name, loc="left")
    ax.set_xlabel("sec")
fig.tight_layout()
fig.savefig("scripts/spectrograms.png", dpi=110)
print("ok")
