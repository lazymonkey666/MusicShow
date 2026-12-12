import sys
sys.path.insert(0, "scripts")
from analyze_climax import decode, TRACKS, SR
import numpy as np
from scipy import signal

for name in TRACKS:
    x = decode(name)
    dur=len(x)/SR
    # bandpass 300-6000 Hz (melody / vocal presence)
    sos = signal.butter(4, [300/(SR/2), 6000/(SR/2)], btype="band", output="sos")
    y = signal.sosfilt(sos, x)
    win=int(4*SR); hop=int(2*SR)
    vals=[]
    for s in range(0,int(dur)-4,2):
        seg=y[int(s*SR):int((s+4)*SR)]
        rms=np.sqrt(np.mean(seg.astype(np.float64)**2))
        vals.append((s,20*np.log10(max(rms,1e-8))))
    print(f"\n## {name}")
    line=[]
    for s,db in vals:
        line.append(f"{int(s):3d}:{db:5.1f}")
        if len(line)==12:
            print("  "+"  ".join(line)); line=[]
    if line: print("  "+"  ".join(line))
