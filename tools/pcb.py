"""Print the study boards from the same package and pad data used in Three.js."""
import json
from pathlib import Path
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PPM = 22  # pixels per millimetre on the component side


def layouts(*codes):
    script = ("import {boardLayout} from './static/pcb-layout.js';"
              "console.log(JSON.stringify(process.argv.slice(1).map(boardLayout)))")
    return json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", script, *codes], cwd=ROOT))


def draw_board(board, font):
    """Rear side in the upper 2/3 of the atlas, unprinted reverse below."""
    code = board["code"]
    w = (board["right"] - board["left"]) * PPM
    h = (board["top"] - board["bottom"]) * PPM
    gb = code in ("agb", "cgb")
    base = "#165538" if gb else "#095449"
    img = Image.new("RGB", (w, h), base)
    ink = ImageDraw.Draw(img)

    def xy(x, y):
        return round((board["right"] - x)*PPM), round((board["top"] - y)*PPM)

    def bounds(rect, extra=0):
        x, y = rect["x"], rect["y"]
        u, v = rect["w"]/2 + extra, rect["h"]/2 + extra
        return (*xy(x+u, y+v), *xy(x-u, y-v))

    # White pixels are available for printing. Cutouts, drill edges and all
    # package envelopes include a margin so text never lands under a body.
    inside = Image.new("L", (w, h))
    border = ImageDraw.Draw(inside)
    outline = [xy(x, y) for x, y in board["region"]]
    border.polygon(outline, fill=255)
    border.line(outline + [outline[0]], fill=0, width=round(PPM*.9))
    for x, y, r in board["holes"]:
        u, v = xy(x, y)
        t = round((r+.32)*PPM)
        border.ellipse((u-t,v-t,u+t,v+t),fill=0)
    free = inside.copy()
    occupied = ImageDraw.Draw(free)
    shade = Image.new("L",(w,h))
    contact = ImageDraw.Draw(shade)
    for rect in board["blocked"]:
        occupied.rectangle(bounds(rect,.16),fill=0)
        contact.rounded_rectangle(bounds(rect,.01),radius=4,fill=87)

    # Short, separate fan-outs terminate at through vias. A via is an endpoint
    # here, not a claim about a hidden signal or a specific electrical net.
    lanes = ImageChops.invert(inside)
    lane = ImageDraw.Draw(lanes)
    vias = []
    for part in board["parts"]:
        for index, pin in enumerate(part["pads"]):
            if len(pin)==2:
                x,y = pin
                dx,dy = x-part["x"], y-part["y"]
                if min(part["w"]/2-abs(dx),part["h"]/2-abs(dy))>1.36:
                    continue
                if part["w"]/2-abs(dx) < part["h"]/2-abs(dy):
                    dx,dy = (1 if dx>0 else -1),0
                else:
                    dx,dy = 0,(1 if dy>0 else -1)
            else:
                x,y,dx,dy = pin
            start = xy(x,y)
            for length in (4.7,2.85,1.81,1.12,.87):
                # Stop before reaching a different footprint, including any
                # exposed copper pads of an adjoining package.
                bend = min(.61, length*.21) * (1 if index%6<3 else -1)
                mid = xy(x+dx*length*.64, y+dy*length*.64)
                end = xy(x+dx*length+dy*bend, y+dy*length-dx*bend)
                u,v = end
                test = free.crop((u-5,v-5,u+6,v+6))
                if test.getextrema()[0] != 255:
                    continue
                px,py = start
                rect = (min(px,u)-5,min(py,v)-5,max(px,u)+6,max(py,v)+6)
                if lanes.crop(rect).getbbox():
                    continue
                steps = max(3,round(length*5))
                skip = max(.38, (part["foot"]["w" if dx else "h"]/2 -
                            abs(x-part["x"] if dx else y-part["y"]))+.22)
                if any(free.getpixel(xy(x+dx*i*length/steps, y+dy*i*length/steps))==0
                       for i in range(1,steps) if i*length/steps>skip):
                    continue
                path = [start,mid,end]
                lane.line(path,fill=255,width=6)
                lane.ellipse((u-5,v-5,u+5,v+5),fill=255)
                occupied.ellipse((u-6,v-6,u+6,v+6),fill=0)
                ink.line(path,fill="#0b4334",width=5)
                ink.line(path,fill="#29744b" if gb else "#216f60",width=3)
                vias.append((u,v))
                break
    back = Image.new("RGB",(w,h),base)
    rear = ImageDraw.Draw(back)
    for draw in (ink,rear):
        for u,v in vias:
            draw.ellipse((u-4,v-4,u+4,v+4),fill="#8d8a56",outline="#38755e")
            draw.ellipse((u-2,v-2,u+2,v+2),fill="#082a26")
    img = Image.composite(Image.new("RGB",img.size,"#061b1b"),img,shade.filter(ImageFilter.GaussianBlur(6)))
    ink = ImageDraw.Draw(img)
    legend = "#d5e4ce"
    # Small corner marks on the actual package envelope. The letters have
    # their own measured footprint, including font overhang and a clear gap.
    for p in board["parts"]:
        if p["type"] not in ("lead","bga"):
            continue
        x1,y1,x2,y2 = bounds(p["foot"],.045)
        for x,sx in [(x1,1),(x2,-1)]:
            for y,sy in [(y1,1),(y2,-1)]:
                ink.line([(x+sx*12,y),(x,y),(x,y+sy*12)],width=2,fill=legend)
    labels=[]
    fonts=[font(20,mono=True),font(16,mono=True)]
    for part in board["parts"]:
        ref=part["ref"]
        a,b,c,d=bounds(part["foot"])
        X,Y=(a+c)//2,(b+d)//2
        for face in fonts:
            l,t,r,m=ink.textbbox((0,0),ref,font=face)
            W,H=r-l,m-t
            spots=[(X-W//2,b-H-7),(X-W//2,d+7),(a-W-7,Y-H//2),(c+7,Y-H//2)]
            for x,y in spots:
                box=(x-2,y-2,x+W+3,y+H+3)
                if free.crop(box).getextrema()[0]!=255:
                    continue
                occupied.rectangle(box,fill=0)
                ink.text((x-l,y-t),ref,font=face,fill=legend)
                labels.append((ref,box))
                break
            else:
                continue
            break
    # The reverse has its own artwork, with the same via locations.
    atlas=Image.new("RGB",(w,h+h//2),base)
    atlas.paste(img)
    atlas.paste(back.resize((w,h//2),Image.Resampling.LANCZOS),(0,h))
    return atlas,labels,len(vias)


def make_boards(save,font,*codes):
    for board in layouts(*codes):
        atlas,labels,vias=draw_board(board,font)
        print(board["code"],len(board["parts"]),"packages,",len(labels),"legends,",vias,"vias")
        save("mask-"+board["code"],atlas)
