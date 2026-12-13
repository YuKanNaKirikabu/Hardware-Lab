"""Rebuild catalogue GLBs and all their gallery images, in isolation per product."""
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from lite import ASSETS, BASE, font

sys.path.insert(0, str(BASE))
from hardwarelab.catalog import seed_devices

DETAILED = {"nintendo-switch-lite", "game-boy-advance", "game-boy-color"}


def controller_surfaces(save):
    """Periodic height fields in a 12 mm tile. Tangent-space maps survive GLB export."""
    size = 384
    y, x = np.indices((size, size))
    def normal(name, height):
        slopes = [(np.roll(height, 1, i) - np.roll(height, -1, i)) * .5 for i in [1, 0]]
        v = np.stack([*slopes, np.ones_like(height)], axis=-1)
        v /= np.linalg.norm(v, axis=-1, keepdims=True)
        save(name, Image.fromarray(np.uint8(np.round(v * 127 + 128))))
    # Fine, staggered dimples with rounded shoulders for textured grips.
    u = (x + (y//24 % 2)*12) % 24 - 12
    v = y % 24 - 12
    normal("grip-stipple", 2.45 * np.exp(-((u*u+v*v) / 37)**1.62))
    u = (x + (y//32 % 2)*16) % 32 - 16
    v = y % 32 - 16
    kind = (x//32 + (y//32)*3) % 4
    rings = abs(np.hypot(u, v)-8)
    square = abs(np.maximum(abs(u), abs(v))-7.2)
    cross = np.hypot(abs(abs(u)-abs(v))*.707, np.maximum(0,(abs(u)+abs(v)-14)*.707))
    tri = abs(np.maximum(v-6, abs(u)*.866-v*.5-5))
    height = np.choose(kind, [rings, cross, square, tri])
    normal("grip-symbols", 1.65*np.exp(-height**2/1.94))
    weave = ((x+y) % 16-8)**2 + ((x-y) % 16-8)**2
    normal("rubber-weave", 1.15*np.exp(-weave/23))


def maps(folder, device):
    def save(name, pic):
        pic.save(folder / (name + ".png"), compress_level=5)
        raw = pic.getchannel("A") if pic.mode == "RGBA" else pic
        (folder / (name + ".rgb")).write_bytes(raw.convert("RGB").tobytes())

    save("plain", Image.new("RGB", (2, 2), "white"))
    # White glyphs on clear film. The same atlas is used by GLB and the offline renderer.
    atlas = Image.new("RGBA", (16*80, 6*96), (255, 255, 255, 0))
    draw = ImageDraw.Draw(atlas)
    face = font(68, True)
    widths = {}
    for i in range(95):
        c = chr(32+i)
        widths[c] = face.getlength(c)
        draw.text((40+(i%16)*80, 72+(i//16)*96), c, anchor="ms", font=face, fill="white")
    save("legend", atlas)
    rng = np.random.default_rng(451)
    y, x = np.indices((384, 384))
    noise = rng.normal(0, 1, x.shape)
    def grain(a):
        return Image.fromarray(np.uint8(a.clip(0, 255)))
    save("grain", grain(247+2.6*noise))
    save("brush", grain(237+noise*2.7+rng.normal(0, 5, (384, 1))))
    if device["profile"] == "pad":
        controller_surfaces(save)
    if device["profile"] == "guitar":
        x, y = x / 384, y / 384
        waves = x*28+np.sin(y*math.tau)*.45+np.sin(2*math.tau*x)*1.3+np.sin(19*x+9*y)*.24
        pattern = np.sin(waves*math.tau)+.54*np.sin(waves*math.tau*2.1)
        save("wood", grain(225+pattern*12+noise*4+rng.normal(0, 6, (1, 384))))
        flame = np.sin(y*96+3*np.cos(x*13)+np.sin(y*50+x*21))
        burst = (x-.5)**2+(.89*y-.42)**2
        save("top", grain(237+pattern*3+flame*14-burst**2*605+noise*3))
    if device["profile"] in ("hybrid","fold","battery") or device["shape"] in ("monitor","tower"):
        # Original no-character landscape, with a different palette per display.
        mono = device["shape"] in ("gb", "pocket")
        w, h = (160,144) if mono else (896,504)
        pal = (["#adbc72","#99ac61","#718946","#516a3a","#263f2e"] if device["shape"]=="gb" else
               ["#cdcdbd","#adada2","#93958b","#696d68","#383f3d"]) if mono else (
               ["#20235b","#ff986c","#a55181","#423f7a","#162347"] if device["shape"] in ("switch2","3ds","new3ds-xl","monitor") else
               ["#1465a5","#ffdf98","#55aeb9","#137798","#0e335a"])
        colors = np.array([Image.new("RGB",(1,1),c).getpixel((0,0)) for c in pal])
        a = np.linspace(0,1,h)[:,None,None]
        sky = (1-a)*colors[0]+a*colors[1]
        pixels = np.tile(sky,(1,w,1)) if not mono else np.full((h,w,3),colors[0])
        panel = Image.fromarray(np.uint8(pixels))
        d = ImageDraw.Draw(panel)
        u,v=int(w*.68),int(h*.38)
        for i in range(45):
            cx,cy=int(rng.uniform()*w),int(rng.uniform()*.46*h)
            d.point((cx,cy),fill=pal[3]) if mono else d.ellipse((cx,cy,cx+2,cy+2),fill="#ffe9c9")
        r=round(h*.15)
        d.ellipse((u-r,v-r,u+r,v+r),fill=pal[1] if mono else "#fff4bf")
        for i in range(3):
            ridge=[(int(w*j/16),int(h*(.49+i*.122+math.sin(j*.72+i)*.10+rng.uniform(-.077,.077)))) for j in range(17)]
            d.polygon(ridge+[(w,h),(0,h)],fill=pal[2+i])
            if not mono:
                for (ax,ay),(bx,by) in zip(ridge,ridge[1:]):
                    if by<ay:
                        d.polygon([(ax,ay),(bx,by),(bx-24,by+37)],fill=pal[i+1])
        for i in range(220):
            px=int(rng.uniform()*w)
            py=int(rng.uniform(.82,1.0)*h)
            size=int((.03+.13*abs(px/w-.46))*rng.uniform(.3,1)*h)
            d.polygon([(px-size//4,py),(px,py-size),(px+size//4,py)],fill=pal[-1])
        if mono:
            panel=panel.resize((800,720),Image.Resampling.NEAREST)
            d=ImageDraw.Draw(panel)
            for x0 in range(0,800,5):d.line((x0,0,x0,720),fill=pal[1])
            for y0 in range(0,720,5):d.line((0,y0,800,y0),fill=pal[1])
        save("display",panel)
        touch=Image.new("RGB",(640,480),"#d9e8ef")
        d=ImageDraw.Draw(touch)
        d.rectangle((0,0,640,45),fill="#283a50")
        d.text((24,23),"12:45",font=font(22,True),anchor="lm",fill="white")
        for row in range(3):
            for col in range(5):
                x0,y0=37+col*116,80+row*114
                d.rounded_rectangle((x0,y0,x0+98,y0+98),17,fill="white",outline="#b2c7d2",width=2)
                center=(x0+49,y0+49)
                d.regular_polygon((*center,30),3+(col+row)%5,rotation=12,fill=["#49b0aa","#f69962","#8f71b8","#4486bb","#e4606f"][(col+row*2)%5])
        save("touch",touch)
    (folder/"device.json").write_text(json.dumps({**device,"widths":widths}),encoding="utf-8")


def build_one(device, assets=ASSETS):
    slug=device["slug"]
    with tempfile.TemporaryDirectory() as temp:
        directory=Path(temp)
        maps(directory,device)
        subprocess.run(["node", str(BASE/"tools"/"products"/"export.mjs"), temp], cwd=BASE, check=True)
        for p in directory.glob("view*.rgba"):
            image=Image.frombytes("RGBA",(1920,1200),p.read_bytes()).resize((1280,800),Image.Resampling.LANCZOS)
            shadow=Image.new("RGBA",image.size)
            alpha=image.getchannel("A").filter(ImageFilter.GaussianBlur(12)).point(lambda n:n*.30)
            shadow.paste((8,11,19,255),(3,13),alpha)
            shadow.alpha_composite(image)
            shadow.save(directory/(slug+p.stem[4:]+".webp"),quality=94,method=4)
        for file in directory.glob("*.webp"):
            (assets/"covers"/file.name).write_bytes(file.read_bytes())
        (assets/"models"/(slug+".glb")).write_bytes((directory/"device.glb").read_bytes())


def build(selected=()):
    for folder in ("models","covers"):
        (ASSETS/folder).mkdir(parents=True,exist_ok=True)
    devices=[d for d in seed_devices() if d["slug"] not in DETAILED]
    if selected:
        # Exact slug wins, and profiles take priority over a short shape name.
        # E.g. "switch" selects key switches, "nintendo-switch" the console.
        matched=set()
        for value in selected:
            for field in ("slug","profile","shape"):
                choices={d["slug"] for d in devices if d[field]==value}
                if choices:
                    matched.update(choices)
                    break
            else:
                raise ValueError(f"No matching device or family: {value}")
        devices=[d for d in devices if d["slug"] in matched]
    for d in devices:
        print(d["slug"],flush=True)
        build_one(d)


if __name__=="__main__":
    build(sys.argv[1:])
