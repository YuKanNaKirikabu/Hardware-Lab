"""Generate original AGB and CGB study textures and bake the catalogue previews."""
import random
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from lite import ASSETS, BASE, font


def textures(folder, agb):
    def save(name, picture):
        rgb = picture.convert("RGB")
        rgb.save(folder / (name + ".png"), compress_level=6)
        (folder / (name + ".rgb")).write_bytes(rgb.tobytes())

    save("plain", Image.new("RGB", (2, 2), "white"))
    noise = np.random.default_rng(763).normal(240, 4, (192, 192))
    save("matte", Image.fromarray(np.uint8(noise.clip(198, 255))))
    code = "AGB" if agb else "CGB"
    # An original pixel panorama at the actual LCD's logical resolution.
    w, h = (240, 160) if agb else (160, 144)
    panel = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(panel)
    rng = random.Random(217)
    for i, col in enumerate(["#559cb0", "#78bcb7", "#94c8ab", "#e7d59e", "#f3bd81"]):
        d.rectangle((0, h*i//7, w, h), fill=col)
    cx = int(w*.67)
    d.ellipse((cx-22, 38, cx+22, 82), fill="#ffefae")
    for j in range(13):
        x, y = rng.randrange(w), rng.randrange(8, 63)
        d.rectangle((x, y, x+rng.randrange(9, 41), y+1), fill="#e1e3be")
    for j, col in enumerate(["#789593", "#527f87", "#32526c", "#233954"]):
        pts = [(x, rng.randint(55, 85)+j*13) for x in range(-10, w+35, 18)]
        d.polygon([(0,h), *pts, (w,h)], fill=col)
    for x in range(0, w, 5):
        y = rng.randrange(102, 122)
        for k in range(3):
            b = y+6*k
            d.polygon([(x,b),(x-3-k,b+10),(x+3+k,b+10)],fill="#233954")
    d.rectangle((0,h-31,w,h), fill="#335b70")
    for i in range(130):
        x, y = rng.randrange(w), rng.randrange(h-30,h)
        d.line((x,y,x+rng.randrange(2,12),y),fill="#87aaa1" if abs(x-cx)>17 else "#f2cb89")
    d.text((8, 8), "HL   /   "+code, fill="#233954",font=font(11,True))
    px = np.array(panel.resize((w*4,h*4),Image.Resampling.NEAREST))
    px[::4] = px[::4]*.78
    px[:,::4] = px[:,::4]*.83
    save("pixel", Image.fromarray(px))
    for name, line, sub, bg in [
        ("processor", "CPU "+code, "32 BIT" if agb else "8 BIT", "#282929"),
        ("memory", "WRAM", "U2   ·   01", "#242829"),
        ("print", "MODEL  "+code+"-001", "DC 3V    •    LR6 / AA × 2", "#2d303a"),
        ("legend", "GAME BOY  ADVANCE" if agb else "GAME BOY", "", "#171921"),
        ("dots", "START    SELECT" if agb else "SELECT     START", "", "#20212c"),
        ("boardid", code+"-CPU", "U1   ·    01", "#215835"),
    ]:
        size = (640,70) if name in ("legend","dots") else (448,138) if name=="print" else (330,270)
        im = Image.new("RGB", size, bg)
        d = ImageDraw.Draw(im)
        width, height = size
        if not sub:
            if name=="legend" and not agb:
                d.text((189,36),line,anchor="mm",font=font(55,True),fill="#dddae1")
                for i, c in enumerate("COLOR"):
                    d.text((385+i*44,36),c,anchor="mm",font=font(57,True),
                           fill=("#f44562","#886ac1","#7fd258","#fcc843","#58bbdc")[i])
            else:
                d.text((width//2,height//2),line,anchor="mm",font=font(50,True),fill="#d5d9df")
        else:
            d.ellipse((16,16,30,30), fill="#878888")
            d.text((width//2,int(height*.38)),line,font=font(38,True),fill="#c9cdc2",anchor="mm")
            d.text((width//2,int(height*.68)),sub,font=font(24,mono=True),fill="#adb5ad",anchor="mm")
        save(name,im)
    # Solder mask with fan-outs, vias and fine silkscreen outlines.
    im = Image.new("RGB", (1400, 1000), "#1b603e")
    d = ImageDraw.Draw(im)
    for _ in range(126):
        x,y = rng.randrange(1400),rng.randrange(1000)
        f = rng.choice((-1,1))
        for i in range(rng.randint(3,10)):
            a = x+6*i
            b = y+f*rng.choice([35,37])
            d.line([(a,y),(a,b),(a+36,b+36*f),(a+36,b+115*f)],fill="#27714b",width=3)
            d.ellipse((a+34,b+115*f-2,a+38,b+115*f+2),fill="#b39958")
    for i in range(90):
        x,y = rng.randrange(1400),rng.randrange(1000)
        d.rectangle((x,y,x+30,y+14),outline="#98bc9c",width=1)
        d.text((x+1,y-12),rng.choice("CRL")+str(i),font=font(10,mono=True),fill="#cedfc8")
    save("mask",im)


def build():
    for slug, code in [("game-boy-advance","agb"),("game-boy-color","cgb")]:
        stem = slug+"-"+code
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            textures(directory, code=="agb")
            subprocess.run(["node", str(BASE/"tools"/"gameboy.mjs"), tmp, code, stem], cwd=BASE, check=True)
            for suffix in ("","-open","-parts"):
                img = Image.frombytes("RGBA", (1920,1200), (directory/("view"+suffix+".rgba")).read_bytes())
                img.resize((1280,800),Image.Resampling.LANCZOS).save(
                    ASSETS/"covers"/(stem+suffix+".webp"),quality=94,method=4)


if __name__=="__main__":
    build()
