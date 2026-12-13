"""Rebuild the original GLB scenes, WebP covers and illustrative audio locally."""
import math
import random
import struct
import sys
import wave
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from hardwarelab.catalog import ROOT
from gameboy import build as build_gameboys
from lite import build as build_lite
from products import build as build_products


def make_audio(path,kind,position=0):
    rate=22050; rng=random.Random(kind+str(position))
    is_key=kind.startswith("mx-"); length=.48 if is_key else 1.45; samples=[]
    for i in range(int(rate*length)):
        t=i/rate
        if is_key:
            freq={"mx-blue":3100,"mx-red":1020,"mx-brown":1680}[kind]
            value=0
            for onset,amp in [(0,.75),(.16,.47)]+([(.034,.65)] if kind=="mx-blue" else []):
                dt=t-onset
                if dt>=0:value+=amp*math.exp(-dt*90)*(.48*math.sin(2*math.pi*freq*dt)+.43*rng.uniform(-1,1))
        else:
            value=0
            for k,f in enumerate((110.,164.81,220.)):
                dt=t-k*.048
                if dt<0:continue
                for n in range(1,12):
                    pickup=.12+position*.055
                    gain=math.sin(n*math.pi*pickup)/(n**(1.38 if kind=="lespaul" else 1.17))
                    value+=.35*gain*math.sin(2*math.pi*f*n*dt)*math.exp(-dt*(2.5+n*.52))*min(1,dt*310)
        samples.append(value)
    gain=19800/max(.01,max(abs(x) for x in samples))
    with wave.open(str(path),"wb") as stream:
        stream.setparams((1,2,rate,0,"NONE","not compressed"))
        stream.writeframes(struct.pack("<"+str(len(samples))+"h",*(int(v*gain) for v in samples)))


def main():
    root=ROOT/"static/assets"
    for folder in ("models","covers","audio"):(root/folder).mkdir(parents=True,exist_ok=True)
    build_gameboys()
    build_lite()
    build_products()
    for typ in ("red","brown","blue"):make_audio(root/"audio"/f"mx-{typ}.wav","mx-"+typ)
    for shape,count in [("strat",5),("tele",3),("lespaul",3)]:
        for i in range(count):make_audio(root/"audio"/f"{shape}-{i}.wav",shape,i)


if __name__=="__main__":
    main()
