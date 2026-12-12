import sys
sys.path.insert(0, "scripts")
from analyze_climax import decode, TRACKS, SR
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

fig, axes = plt.subplots(2, 3, figsize=(18, 8), sharex=False)
for ax, name in zip(axes.ravel(), TRACKS):
    x=decode(name); dur=len(x)/SR
    sos=signal.butter(4, 150/(SR/2), btype="low", output="sos")
    low=signal.sosfilt(sos,x)
    sos2=signal.butter(4, [2000/(SR/2), 8000/(SR/2)], btype="band", output="sos")
    high=signal.sosfilt(sos2,x)
    win=int(2*SR); hop=int(1*SR)
    ts=[]; lbs=[]; hbs=[]
    for s in range(0,int(dur)-2,1):
        ts.append(s)
        lbs.append(20*np.log10(max(np.sqrt(np.mean(low[int(s*SR):int((s+2)*SR)].astype(np.float64)**2)),1e-8)))
        hbs.append(20*np.log10(max(np.sqrt(np.mean(high[int(s*SR):int((s+2)*SR)].astype(np.float64)**2)),1e-8)))
    ax.plot(ts,lbs,label="bass<150",lw=.8)
    ax.plot(ts,hbs,label="high2-8k",lw=.6,alpha=.7)
    ax.set_ylim(-45,-2); ax.set_title(name,loc="left"); ax.grid(alpha=.25); ax.legend(fontsize=7)
fig.tight_layout(); fig.savefig("scripts/bands-plot.png",dpi=110); print("ok")
