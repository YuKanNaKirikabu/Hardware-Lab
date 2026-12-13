"""Rebuild the original GLB scenes, WebP covers and illustrative audio locally."""
import math
import random
import struct
import sys
import wave
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from hardwarelab.catalog import ROOT, seed_devices
from geometry import Scene

DARK="#293345"; BLACK="#202735"; METAL="#9eacb8"; CREAM="#e5e3d7"; GREEN="#417b6b"; GOLD="#be9b60"


def pcb(s,part,x,y,z,w,h):
    s.box(part,x,y,z,w,h,.10,GREEN,.07)
    for i in range(5):
        cx=x+w*(i%3-1)*.26;cy=y+h*(i//3-.5)*.43
        s.box(part,cx,cy,z+.07,w*.16,h*.15,.055,DARK,.02)
        for k in range(4):
            s.box(part,cx+w*(k-1.5)*.036,cy+h*.085,z+.048,.018,h*.07,.015,METAL)
    for i in range(4):
        y1=y+h*(i-1.5)*.105
        s.line(part,x-w*.42,y1,x-w*.18,y1+h*.17,z+.055,.014,.006,GOLD)


def dpad(s,part,x,y,z,size,color=DARK):
    s.box(part,x,y,z,size,size*.33,.12,color,.045)
    s.box(part,x,y,z+.004,size*.33,size,.12,color,.045)


def face_buttons(s,part,x,y,z,span,r,colors):
    for i,(dx,dy) in enumerate([(0,1),(1,0),(0,-1),(-1,0)]):
        key=s.joint(part,"press",travel=(0,0,-.08)) if part=="buttons" and i==1 and part+"__press" not in s.joints else part
        s.disc(key,x+dx*span,y+dy*span,z,r,.12,colors[i%len(colors)])


def handheld(s,d):
    sh,p,col=d["shape"],d["profile"],d["color"]
    hybrid=p=="hybrid"; fold=p=="fold"; landscape=sh=="gba"
    if hybrid:
        w,h=5.8,2.52; sw,sy,shgt=3.75,0,2.18
    elif fold:
        w,h=(3.15 if sh!="new3ds-xl" else 3.55),3.38
        if sh=="sp": w=2.49
        sw,sy,shgt=w*.76,.82,1.20
    elif landscape:
        w,h,sw,sy,shgt=4.4,2.42,2.25,.17,1.53
    else:
        w,h=(2.65,4.0) if sh=="gb" else (2.43,3.8)
        sw,sy,shgt=w*.77,.82,1.45
    shell_width=w*.72 if hybrid and sh!="lite" else w
    s.box("shell",0,0,-.08,shell_width,h,.39,col,.29 if not fold else .16)
    if fold and sh!="2ds":
        s.box("shell",0,0,.14,w*.96,.14,.15,DARK,.06)
    s.box("screen",0,sy,.14,sw,shgt,.12,BLACK,.10)
    oled=sh in ("oled","switch2")
    iw,ih=sw*(.96 if oled else .90),shgt*(.92 if oled else .80)
    if sh in ("gb","pocket"):
        iw*=.78
    lcd="#a3ac6b" if sh=="gb" else "#b1bdac" if sh=="pocket" else "#54898d"
    s.box("screen",0,sy,.210,iw,ih,.022,lcd,.035)
    x0,x1=-iw*.49,iw*.49; y0,y1=sy-ih*.47,sy+ih*.47
    layers=["#798851","#657540","#465b36"] if sh in ("gb","pocket") else ["#74a4a4","#497b87","#315569"]
    for i,lc in enumerate(layers):
        base=sy+ih*(.03-i*.13)
        outline=[(x0,y0),(x1,y0),(x1,base+.14),(iw*.30,base+.28),(iw*.10,base+.02),(-iw*.11,base+.19),(-iw*.32,base-.07),(x0,base+.02)]
        s.extrusion("screen",outline,.226+i*.004,.003,lc)
    if hybrid:
        removable=sh!="lite"
        if removable:
            for x,c in [(-w*.421,"#59a9b5" if sh=="switch" else col),(w*.421,"#d77873" if sh=="switch" else col)]:
                s.box("joycons",x,0,.02,.92,h*.98,.40,c,.27)
                if sh=="switch2":
                    s.box("joycons",x*.84,0,-.02,.08,.72,.24,"#b77d63" if x>0 else "#71aabd",.03)
                else:
                    s.box("joycons",x*.83,0,-.03,.08,h*.80,.19,METAL,.03)
        for x,y in [(-w*.414,.52),(w*.411,-.50)]:
            s.disc("buttons",x,y,.258,.28,.14,DARK)
            s.disc("buttons",x,y,.339,.215,.04,"#5a6674")
        dpad(s,"buttons",-w*.414,-.46,.24,.55,CREAM if sh=="lite" else DARK) if sh=="lite" else face_buttons(s,"buttons",-w*.414,-.46,.24,.21,.08,[DARK])
        face_buttons(s,"buttons",w*.414,.52,.248,.246,.105,[CREAM if sh=="lite" else DARK])
        for x,y in [(-2.01,.92),(2.01,.92)]:s.box("buttons",x,y,.246,.16,.045,.04,CREAM)
        s.disc("buttons",1.98,-.84,.236,.09,.04,CREAM)
        s.box("shield",0,0,-.02,w*.76,h*.87,.055,METAL,.11)
        s.disc("cooling",.55,.29,.03,.40,.10,DARK)
        for i in range(9):
            a=i*math.tau/9
            s.line("cooling",.55,.29,.55+.30*math.cos(a),.29+.30*math.sin(a),.10,.06,.02,METAL)
    elif fold:
        if sh!="sp":
            s.box("screen",0,-.78,.16,sw*.66,.92,.11,BLACK,.07)
            s.box("screen",0,-.78,.23,sw*.60,.79,.02,"#91bbb6",.035)
        dpad(s,"buttons",-w*.35,-.65,.23,.55)
        face_buttons(s,"buttons",w*.35,-.63,.23,.19,.087,["#bd7280","#769cbd","#85a686","#be9e72"] if sh.startswith("new") else [DARK])
        if "3ds" in sh or sh=="2ds":s.disc("buttons",-w*.35,-.22,.23,.17,.1,METAL)
    elif landscape:
        dpad(s,"buttons",-1.56,0,.23,.68)
        for i in range(2):s.disc("buttons",1.41+i*.28,i*.17,.23,.14,.12,DARK)
    else:
        dpad(s,"buttons",-w*.258,-.54,.21,.73)
        for i in range(2):s.disc("buttons",w*(.18+i*.16),-.61+i*.17,.22,.21,.13,"#965675")
        for i in range(2):s.line("buttons",-.42+i*.48,-1.23,-.16+i*.48,-1.14,.20,.095,.07,DARK)
        for i in range(5):s.line("shell",.35+i*.13,-1.61,.49+i*.13,-1.39,.128,.045,.015,DARK)
    pcb(s,"board",-w*.13,.09,-.075,w*.52,h*.60)
    s.box("power",w*.20,-h*.19,-.03,w*.32,h*.40,.12,"#586169",.08)
    s.box("slot",0,h*.32,-.04,w*.34,.29,.18,METAL,.035)


def controller(s,d):
    sh,col=d["shape"],d["color"]; xbox=d["brand"]=="Microsoft"
    outline=[(-2.25,-.90),(-2.18,-.21),(-1.90,.80),(-1.57,1.18),(-.95,1.23),(-.62,.99),(.62,.99),(.95,1.23),(1.57,1.18),(1.90,.80),(2.18,-.21),(2.25,-.90),(2.08,-1.31),(1.76,-1.38),(1.46,-1.20),(.88,-.55),(.39,-.43),(-.39,-.43),(-.88,-.55),(-1.46,-1.20),(-1.76,-1.38),(-2.08,-1.31)]
    s.extrusion("shell",outline,0,.52,col)
    if sh in ("sense","edge"):
        s.extrusion("shell",[(-1.48,-.77),(-.92,-.39),(-.47,.40),(.47,.40),(.92,-.39),(1.48,-.77),(.91,-.55),(.37,-.43),(-.37,-.43),(-.91,-.55)],.27,.02,DARK)
    if sh in ("ds4","sense","edge"):s.box("buttons",0,.66,.29,1.32,.54,.07,"#a5adb9" if sh=="sense" else DARK,.16)
    elif sh=="duke":s.disc("buttons",0,.45,.30,.45,.05,"#708862",.67)
    else:s.box("buttons",0,.49,.30,.46,.13,.06,METAL,.05)
    for i,(x,y) in enumerate([(-1.29,.43) if xbox else (-.70,-.31),(.73,-.31)]):
        stick=s.joint("sticks","left" if i==0 else "right",rotation=(1,0,0,.40 if i==0 else -.28))
        s.disc(stick,x,y,.32,.35,.17,BLACK);s.disc(stick,x,y,.46,.265,.12,"#596475")
    dpad(s,"buttons",-.62 if xbox else -1.33,-.23 if xbox else .43,.33,.67)
    face_buttons(s,"buttons",1.33,.43,.33,.25,.13,["#d2ad60","#c16e6f","#7aa88b","#699ac3"] if xbox else ["#7d8caa"])
    for x in (-1.30,1.30):
        trigger=s.joint("triggers","left" if x<0 else "right",rotation=(1,0,0,-.39))
        s.box(trigger,x,1.13,-.03,.86,.43,.47,DARK,.14)
        s.disc("haptics",x*.98,-.51,0,.32,.28,METAL)
    pcb(s,"board",0,.17,.02,2.7,1.22)
    s.box("power",0,.15,-.13,1.17,.73,.27,"#778595",.09)


def guitar(s,d):
    sh,col=d["shape"],d["color"]
    if sh=="lespaul":
        outline=[(-.21,.52),(-.65,.60),(-.91,.37),(-.92,.05),(-.71,-.40),(-.86,-.76),(-1.02,-1.22),(-.91,-1.60),(-.55,-1.91),(-.08,-1.99),(.51,-1.91),(.85,-1.68),(.98,-1.25),(.85,-.83),(.53,-.42),(.50,-.13),(.67,.14),(.48,.08),(.30,.13),(.20,.49)]
    else:
        outline=[(-.25,.40),(-.46,.82),(-.62,.88),(-.72,.69),(-.77,.25),(-.63,-.26),(-.69,-.61),(-1.00,-1.08),(-.99,-1.52),(-.82,-1.81),(-.40,-1.97),(.29,-1.96),(.74,-1.83),(.98,-1.59),(1.02,-1.19),(.84,-.87),(.58,-.54),(.53,-.23),(.80,.22),(.76,.44),(.56,.28),(.37,.23),(.21,.41)]
        if sh=="tele":outline=[(-.21,.51),(-.66,.52),(-.85,.30),(-.83,-.18),(-.65,-.50),(-.88,-.90),(-.99,-1.39),(-.88,-1.72),(-.53,-1.93),(.34,-1.93),(.76,-1.77),(.91,-1.46),(.88,-1.02),(.58,-.55),(.53,-.18),(.74,.13),(.66,.27),(.40,.16),(.23,.48)]
    s.extrusion("body",outline,0,.28,col)
    if sh!="lespaul":
        s.extrusion("body",[(-.30,.26),(.17,.18),(.50,-.12),(.39,-.36),(.65,-.82),(.51,-1.22),(.12,-1.26),(-.33,-.99),(-.46,-.20)],.15,.023,CREAM)
    s.box("neck",0,1.08,0,.36,2.32,.18,"#b48761",.05)
    s.box("fretboard",0,1.05,.118,.355,2.30,.075,"#855e41" if sh!="tele" else "#bb9364",.025)
    for i in range(1,23):
        y=2.19-3.20*(1-2**(-i/12))
        s.box("fretboard",0,y,.163,.355,.018,.016,METAL)
        if i in (3,5,7,9,12,15,17,19,21):s.disc("fretboard",0,y+.045,.166,.026,.008,CREAM)
    s.box("nut",0,2.205,.15,.37,.065,.09,CREAM)
    s.extrusion("neck",[(-.17,2.22),(.16,2.22),(.27,2.51),(.30,2.92),(.12,3.05),(-.17,2.96),(-.23,2.53)],0,.17,"#c49d74")
    for i in range(6):
        x=(-.25 if i%2==0 else .27) if sh=="lespaul" else -.235
        y=2.34+(i//2 if sh=="lespaul" else i)*(.24 if sh=="lespaul" else .11)
        tuner=s.joint("tuners","peg-1",rotation=(1,0,0,1.40)) if i==0 else "tuners"
        s.box(tuner,x,y,0,.205,.075,.09,METAL,.03)
        s.disc("tuners",x*.50,y,.11,.047,.03,METAL)
    for i in range(3 if sh=="strat" else 2):
        y=-.12-i*(.32 if sh=="strat" else .54)
        s.box("pickups",0,y,.19,.56,.14 if sh!="lespaul" else .235,.085,CREAM if sh=="strat" else METAL,.045)
        for j in range(6):s.disc("pickups",(j-2.5)*.075,y,.239,.018,.012,DARK,n=8)
    s.box("bridge",0,-1.0,.206,.61,.22,.11,METAL,.035)
    if sh=="strat":s.line(s.joint("bridge","arm",rotation=(1,0,0,.45)),.22,-1.02,.52,-.65,.278,.043,.039,METAL)
    for i in range(6):
        x=(i-2.5)*.045
        s.line("strings",x*1.6,-1.03,x,2.23,.26,.009,.009,METAL)
    s.box(s.joint("selector","lever",rotation=(1,0,0,.65)),.48,-.62,.23,.07,.28,.07,CREAM,.029)
    for i in range(4 if sh=="lespaul" else 3 if sh=="strat" else 2):
        x,y=.49+(i%2)*.21,-.97-(i//2)*.28
        knob=s.joint("controls","volume",rotation=(0,0,1,1.3)) if i==0 else "controls"
        s.disc(knob,x,y,.234,.093,.092,GOLD if sh=="lespaul" else CREAM)
        s.line(knob,x,y,x+.047,y+.047,.284,.014,.006,DARK)
    s.disc("jack",.69,-1.52,.17,.11,.06,METAL,.65)


def keyboard(s,d):
    col=d["color"]; s.box("case",0,0,-.03,5.75,2.27,.39,col,.17)
    pcb(s,"board",0,0,0,5.35,1.93)
    s.box("plate",0,0,.095,5.4,1.95,.07,METAL,.05)
    for row,n in enumerate([16,16,15,14,14,9]):
        y=.83-row*.326; x=-2.56
        for i in range(n):
            wide=.30
            if row==5 and i==3:wide=1.64
            elif (row==3 and i==13) or (row==4 and i==0):wide=.49
            cx=x+wide/2
            active=row==2 and i==4
            switch=s.joint("switches","stem",travel=(0,0,-.10),also="caps") if active else "switches"
            cap=s.joint("caps","key",travel=(0,0,-.10),also="switches") if active else "caps"
            s.box(switch,cx,y,.17,.20,.20,.15,"#a17b78",.027)
            c="#c8cbd0" if (row==0 or i==0 or i==n-1) else "#707d94"
            if row==0 and i==0:c="#c47d68"
            s.box(cap,cx,y,.28,wide,.27,.15,c,.034)
            s.box(cap,cx-.048,y+.035,.36,.065,.015,.006,CREAM)
            x+=wide+.044
    for x in (-.87,.46):s.box("stabs",x,-.80,.16,.23,.25,.15,DARK,.03)
    s.box("cable",-1.99,1.25,-.01,.19,.49,.11,DARK,.06)


def keyswitch(s,d):
    s.box("base",0,-.67,0,2.10,.62,1.6,DARK,.15)
    for x in (-.62,.58):s.box("contact",x,-1.13,.14,.10,.68,.12,GOLD,.025)
    s.box("contact",.48,-.32,.16,.42,.67,.15,GOLD,.055)
    helix=[]
    for i in range(97):
        angle=i*math.tau/16
        helix.append((.29*math.cos(angle),-.58+i*.009,.29*math.sin(angle)))
    s.tube("spring",helix,.035,METAL)
    for x in (-.78,.78):s.box("top",x,-.03,0,.43,.87,1.49,"#929ba8",.07)
    for z in (-.6,.6):s.box("top",0,.14,z,1.43,.30,.26,"#b8c2c7",.06)
    stem=s.joint("stem","slider",travel=(0,-.37,0))
    s.box(stem,0,.48,0,.79,.54,.76,d["color"],.08)
    s.box(stem,0,.82,0,.73,.26,.23,d["color"],.035)
    s.box(stem,0,.82,0,.23,.26,.66,d["color"],.035)
    if d["shape"]=="blue":
        s.box(s.joint("jacket","click",travel=(0,-.20,0),also="stem"),0,.13,0,.89,.23,.74,CREAM,.08)
    elif d["shape"]=="brown":
        s.extrusion(stem,[(.28,.36),(.44,.30),(.50,.21),(.39,.17),(.28,.20)],.17,.11,d["color"])


def desktop(s,d):
    s.box("case",0,0,-.25,3.26,3.94,.48,"#465163",.11)
    for x in (-1.58,1.58):s.box("case",x,0,-.01,.16,3.89,.8,DARK,.045)
    for y in (-1.87,1.87):s.box("case",0,y,-.02,3.20,.17,.81,DARK,.06)
    pcb(s,"board",-.27,.33,.01,2.35,2.60)
    s.box("cpu",-.34,.75,.19,.65,.66,.13,METAL,.04)
    s.box("cooler",-.34,.75,.34,.81,.81,.22,DARK,.09)
    s.disc("cooler",-.34,.75,.51,.34,.09,METAL)
    for i in range(7):
        a=i*math.tau/7
        s.line("cooler",-.34,.75,-.34+.29*math.cos(a),.75+.29*math.sin(a),.58,.08,.04,DARK)
    for x in (.45,.64):s.box("ram",x,.68,.28,.12,1.24,.19,"#9c87a9",.035)
    s.box("ssd",-.03,-.12,.24,.81,.20,.12,METAL,.02)
    s.box("gpu",-.04,-.58,.43,2.38,.49,.49,"#67748c",.06)
    for x in (-.55,.46):s.disc("gpu",x,-.59,.70,.20,.05,DARK)
    s.box("psu",-.64,-1.43,.11,1.48,.65,.61,DARK,.08)
    s.line("power",.03,-1.46,1.15,.46,.37,.13,.12,"#a3895c")
    s.line("front",.94,-1.43,.63,-.86,.31,.06,.06,"#8cb4b2")
    s.box("peripherals",2.63,.47,.03,1.75,1.16,.19,DARK,.07)
    s.box("peripherals",2.63,.47,.16,1.58,.96,.04,"#729b9e",.025)
    s.box("peripherals",2.63,-.24,.02,.17,.47,.10,METAL)
    s.box("peripherals",2.63,-.47,.06,.79,.09,.31,METAL,.03)
    s.box("peripherals",2.56,-.92,.22,1.29,.38,.10,"#738297",.06)
    s.disc("peripherals",3.42,-.90,.22,.13,.13,METAL,1.4)


def module(s,d):
    sh=d["shape"];col=d["color"]; m="module"; iface="interface"
    if sh=="board":pcb(s,m,0,0,0,2.75,3.3);s.box(m,-.25,.54,.15,.77,.77,.18,METAL,.04)
    elif sh in ("gpu","fan","cooler","psu"):
        w=3.5 if sh=="gpu" else 2.2;h=1.35 if sh=="gpu" else 2.0
        s.box(m,0,0,0,w,h,.55,col,.13)
        for x in ([-.79,.79] if sh=="gpu" else [0]):
            rad=.50 if sh=="gpu" else .75
            s.disc(m,x,0,.31,rad,.07,DARK)
            for i in range(9):
                a=i*math.tau/9;s.line(m,x,0,x+rad*.84*math.cos(a),rad*.84*math.sin(a),.37,.12,.04,METAL)
    elif sh in ("ram","ssd"):
        pcb(s,m,0,0,0,3.45,.78 if sh=="ram" else 1.02)
        for i in range(22):s.box(m,-1.5+i*.14,-.38 if sh=="ram" else -.50,.05,.077,.15,.02,GOLD)
    elif sh=="cpu":
        s.box(m,0,0,0,1.92,1.92,.15,GREEN,.04);s.box(m,0,0,.12,1.62,1.62,.16,METAL,.09)
        for i in range(13):
            for j in (0,1):s.box(m,-.82+i*.135,-.86+j*1.72,-.12,.037,.04,.16,GOLD)
    elif sh in ("monitor","pc-keyboard","mouse"):
        if sh=="monitor":
            s.box(m,0,.17,0,3.15,1.83,.24,DARK,.11);s.box(m,0,.17,.16,2.94,1.62,.06,"#668d96",.04)
            s.box(m,0,-.91,-.02,.28,.48,.18,METAL);s.box(m,0,-1.15,0,1.12,.10,.45,METAL,.04)
        elif sh=="mouse":
            s.disc(m,0,0,0,.72,.44,col,1.58);s.box(m,0,.45,.28,.12,.43,.14,DARK,.045)
        else:
            s.box(m,0,0,0,3.6,1.25,.26,DARK,.10)
            for row in range(4):
                for i in range(13):s.box(m,-1.56+i*.26,.41-row*.26,.19,.23,.23,.1,col,.025)
    elif sh=="cable":
        s.line(m,-1.52,-.35,1.38,.37,.03,.15,.15,DARK)
        for x,y in [(-1.44,-.34),(1.38,.37)]:s.box(m,x,y,.07,.47,.43,.36,col,.04)
    elif sh=="case":
        s.box(m,0,0,-.12,2.38,3.09,.5,col,.09)
        for i in range(6):s.box(m,.56,.91-i*.32,.16,.57,.07,.035,DARK,.018)
    else:
        s.box(m,0,0,0,2.1,2.85,.42,METAL,.12);s.disc(m,0,.25,.24,.72,.08,col)
    s.box(iface,0,-1.83,.08,1.1,.24,.27,DARK,.04)
    for i in range(7):s.box(iface,(i-3)*.125,-1.77,.231,.06,.10,.024,GOLD)


def console(s,d):
    mini=d["shape"]=="wii-mini";col=d["color"]
    s.box("shell",0,0,-.12,3.4,2.64,.72,col,.13)
    if mini:
        s.disc("drive",0,0,.27,1.1,.14,DARK,.9)
    else:s.box("drive",-.32,.38,.269,2.14,.13,.06,BLACK,.042)
    s.box("ports",.67,-.76,.28,.62,.20,.10,DARK,.03)
    s.box("power",-.67,-.78,.28,.32,.19,.10,DARK,.025)
    pcb(s,"board",-.16,0,0,2.49,1.72)
    s.disc("fan",.85,.26,0,.37,.24,DARK)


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
    from gameboy import build as build_gameboys
    build_gameboys()
    for d in seed_devices():
        if d["slug"] in ("game-boy-advance", "game-boy-color"):
            continue
        if d["slug"]=="nintendo-switch-lite":
            from lite import build as build_lite
            build_lite()
            continue
        s=Scene();p=d["profile"]
        build={"hybrid":handheld,"fold":handheld,"battery":handheld,"disc":console,"pad":controller,"guitar":guitar,"keyboard":keyboard,"switch":keyswitch,"tower":desktop,"module":module}[p]
        build(s,d)
        assert {s.owner(key) for key in s.parts}=={x["id"] for x in d["parts"]},d["slug"]
        s.glb(root/"models"/(d["slug"]+".glb"),d)
        hidden={x["id"] for x in d["parts"] if x["internal"]} if p not in ("tower","switch") else set()
        s.cover(root/"covers"/(d["slug"]+".webp"),hidden)
        s.cover(root/"covers"/(d["slug"]+"-parts.webp"),set(),spread=True)
        for i,finish in enumerate(d["colors"][1:],1):
            s.cover(root/"covers"/f"{d['slug']}-finish-{i}.webp",hidden,finish=(d["color"],finish["hex"]))
    for typ in ("red","brown","blue"):make_audio(root/"audio"/f"mx-{typ}.wav","mx-"+typ)
    for shape,count in [("strat",5),("tele",3),("lespaul",3)]:
        for i in range(count):make_audio(root/"audio"/f"{shape}-{i}.wav",shape,i)


if __name__=="__main__":
    main()
