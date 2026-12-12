import sys, json
sys.path.insert(0, "scripts")
from analyze_climax import decode, curve, TRACKS, SR
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

fig, axes = plt.subplots(len(TRACKS), 1, figsize=(16, 16), sharex=False)
for ax, name in zip(axes, TRACKS):
    x = decode(name)
    t, db, smooth = curve(x)
    ax.plot(t, smooth, lw=0.8, color="#1f77b4")
    ax.set_title(name, loc="left", fontsize=11)
    ax.set_ylim(-40, -2)
    ax.grid(alpha=.25)
    ax.set_xlim(0, t[-1])
fig.tight_layout()
fig.savefig("scripts/climax-curves.png", dpi=110)
print("ok")
