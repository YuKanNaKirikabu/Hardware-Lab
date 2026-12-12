"""Draw the LCD, silkscreen, legends and die labels for the HDH study scene."""
from pathlib import Path
import math
import random
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).resolve().parents[1]
ASSETS = BASE / "static" / "assets"
SLUG = "nintendo-switch-lite"


def font(px, heavy=False, mono=False):
    candidates = ("consola.ttf", "DejaVuSansMono.ttf") if mono else (
        ("arialbd.ttf", "DejaVuSans-Bold.ttf") if heavy else ("arial.ttf", "DejaVuSans.ttf"))
    for name in candidates:
        try:
            return ImageFont.truetype(name, px)
        except OSError:
            pass
    raise RuntimeError("Install DejaVu Sans and DejaVu Sans Mono or the Windows system fonts")


def lcd():
    # The scene is original artwork at the panel's native aspect ratio.
    w, h = 1280, 720
    y, x = np.indices((h, w), dtype=float)
    t = np.clip(y / 470, 0, 1)
    glow = np.exp(-((x - 878) ** 2 + (y - 327) ** 2) / 96000)
    sky = (np.array((29, 42, 99)) + np.array((112, 145, 128))*t[..., None]
           + glow[..., None]*np.array((116, 48, 0)))
    rng = random.Random(331)
    scene = Image.fromarray(np.uint8(np.clip(sky, 0, 255)))
    d = ImageDraw.Draw(scene)
    for i in range(130):
        xx, yy = rng.randrange(w), rng.randrange(260)
        r = 1 if i % 11 else 2
        d.ellipse((xx-r, yy-r, xx+r, yy+r),fill=(191, 215, 244))
    d.ellipse((764, 133, 960, 329), fill="#fff3d4")
    for band, (base, c) in enumerate([(321, "#9290bb"), (387, "#62699b"), (437, "#404f80"),
                                      (487, "#233964"), (555, "#112746")]):
        heights = []
        for xx in range(w):
            yy = base + 52*math.sin(xx/154 + band*2) + 32*math.sin(xx/56 + band*1.14)
            yy -= abs(700-xx)*.09
            yy += 10*math.cos(xx/18+band) + 4*math.sin(xx/6+band) + rng.uniform(-2, 2)
            heights.append((xx,yy))
        d.polygon(heights+[(w,h),(0,h)], fill=c)
        if band >= 3:
            for xx in range(0,w,4):
                yy = heights[xx][1]
                size = rng.randint(8,44)*(band-2)
                for k in range(4):
                    w2 = size*(.047+.017*k)
                    y2 = yy-size*(.74-.25*k)
                    d.polygon(((xx-w2,y2),(xx+w2,y2),(xx,y2-size*.41)), fill=c)
    d.rectangle((0,532,w,h), fill="#306999")
    for j in range(532,720):
        d.line((0,j,w,j),fill=(98-int((j-532)*.36),157-int((j-532)*.5),187-int((j-532)*.4)))
        for k in range(14):
            xx = rng.randrange(w)
            d.line((xx,j,xx+rng.randint(3,60),j),fill="#90d5d9" if xx<735 or xx>980 else "#ffe9ca")
    for flip in (False, True):
        for xx in range(360):
            xx1 = w-xx if flip else xx
            yy = 477+xx*.50+28*math.sin(xx/75+int(flip))
            d.line((xx1,yy,xx1,h),fill="#0b1831",width=2)
            if xx%8==0:
                height=rng.uniform(30,228)*(1-xx/360)
                for k in range(5):
                    b=yy-k*height*.17
                    d.polygon(((xx1-height*.17,b),(xx1+height*.17,b),(xx1,b-height*.39)),fill="#0b1831")
    return scene


def board():
    # An illustrative two-tone solder mask. No claim to reproduce a factory netlist.
    img=Image.new("RGB",(1152,1024),"#0d5549")
    d=ImageDraw.Draw(img)
    rng=random.Random(9217)
    for i in range(95):
        x,y=rng.randint(50,1080),rng.randint(25,970)
        s,sy=rng.choice((-1,1)),rng.choice((-1,1))
        a,b,c=rng.randrange(18,122),rng.randrange(23,100),rng.randrange(32,171)
        for k in range(rng.randint(2,7)):
            j=y+8*k
            p=[(x,j),(x+s*a,j),(x+s*(a+b),j+sy*b),(x+s*(a+b),j+sy*(b+c))]
            d.line(p,fill="#0a433a",width=6)
            d.line(p,fill=rng.choice(("#277564","#22745f","#34826d","#196654")),width=3)
            u,v=p[-1]
            d.ellipse((u-3,v-3,u+3,v+3),fill="#aa9560",outline="#307858")
            d.ellipse((u-1,v-1,u+1,v+1),fill="#03261f")
    for i in range(80):
        x,y=rng.randrange(1050),rng.randrange(980)
        d.rectangle((x,y,x+53,y+26),outline="#78a691",width=2)
        d.text((x+4,y+3),rng.choice("CRDU")+str(100+i),font=font(15,mono=True),fill="#a5cead")
    d.text((49,12),"HDH   /   MAIN    ·    01",fill="white",font=font(26,mono=True))
    return img


def battery():
    im=Image.new("RGB",(650,850),"#252631")
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((24,26,626,824),radius=11,outline="#737781",width=2)
    d.text((54,51),"Li-ion",font=font(53,True),fill="#efeff1")
    d.text((591,62),"HDH-003",font=font(34,mono=True),anchor="ra",fill="white")
    d.line((54,136,592,136),"#aeb1b9",3)
    d.text((54,166),"3.8 V     3570 mAh",font=font(48,True),fill="white")
    d.text((55,232),"13.6 Wh",font=font(35,mono=True),fill="#e3e3ed")
    d.text((55,318),"RECHARGEABLE BATTERY",font=font(31,True),fill="white")
    for j,word in enumerate(("LITHIUM-ION CELL    /    1S", "Do not disassemble or puncture.",
                             "Do not expose to heat or fire.", "Recycle at a collection point.",
                             "Rechargeable Li-ion battery pack.", "EDUCATIONAL MODEL   /   HDH")):
        d.text((54,386+40*j),word,font=font(22,mono=True),fill="#c9cad3")
    rng=random.Random(17)
    x=56
    while x<515:
        width=rng.randint(2,7)
        d.rectangle((x,664,x+width,747), fill="#eeeef4")
        x+=width+rng.randint(3,8)
    d.text((54,767),"H D H   0 0 3   •   3 5 7 0",font=font(19,mono=True),fill="#dddde3")
    d.polygon(((537,723),(573,661),(609,723)),outline="#efeff3",width=4)
    d.text((573,702),"!",anchor="mm",font=font(33,True),fill="white")
    return im


def make_maps(directory):
    def save(name,img):
        rgb=img.convert("RGB")
        rgb.save(directory/(name+".png"),compress_level=7)
        (directory/(name+".rgb")).write_bytes(rgb.tobytes())
    save("display",lcd())
    save("battery",battery())
    save("board",board())
    noise=np.random.default_rng(998).normal(235,6,(128,128))
    save("matte",Image.fromarray(np.uint8(np.clip(noise,192,255))))
    save("plain",Image.new("RGB",(2,2),"white"))
    for name, a,b in (("soc","NVIDIA","ODNX10-A1"),("dram","SAMSUNG","K4U6E3S4AM"),
                      ("flash","eMMC","32 GB"),("poweric","MAXIM","77620"),("audio","ALC","5639"),("wifi","CYW","4356X")):
        pic=Image.new("RGB",(384,274),"#22242a")
        d=ImageDraw.Draw(pic)
        d.ellipse((18,18,33,33),fill="#808189")
        d.text((192,109),a,font=font(42,True),anchor="mm",fill="#b1b5b4")
        d.text((192,164),b,font=font(28,mono=True),anchor="mm",fill="#8d9395")
        d.text((192,210),"·   HDH  01   ·",font=font(17,mono=True),anchor="mm",fill="#676a6b")
        save(name,pic)


def build():
    with tempfile.TemporaryDirectory() as temp:
        directory=Path(temp)
        make_maps(directory)
        subprocess.run(["node",str(BASE/"tools"/"lite.mjs"),temp],cwd=BASE,check=True)
        for suffix in ("","-parts","-open"):
            path=directory/("view"+suffix+".rgba")
            if path.exists():
                img=Image.frombytes("RGBA",(1920,1200),path.read_bytes())
                img.resize((1280,800),Image.Resampling.LANCZOS).save(
                    ASSETS/"covers"/(SLUG+suffix+".webp"),quality=95,method=4)


if __name__=="__main__":
    build()
