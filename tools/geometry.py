"""Small offline mesh authoring toolkit for the educational scenes (Y up, front at +Z)."""
import io
import json
import math
import struct
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

def turn(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])


def triangulate(points):
    order=list(range(len(points)))
    area=sum(x*points[(i+1)%len(points)][1]-y*points[(i+1)%len(points)][0] for i,(x,y) in enumerate(points))
    if area<0:
        order.reverse()
    triangles=[]
    while len(order)>2:
        for i,b in enumerate(order):
            a,c=order[i-1],order[(i+1)%len(order)]
            if turn(points[a],points[b],points[c])<1e-8:
                continue
            if any(min(turn(points[a],points[b],points[j]),turn(points[b],points[c],points[j]),
                       turn(points[c],points[a],points[j])) >= -1e-8 for j in order if j not in (a,b,c)):
                continue
            triangles.append((a,b,c))
            order.pop(i)
            break
        else:
            raise ValueError(f"Invalid outline: {points}")
    return triangles


def rgb(color):
    return tuple(int(color[i:i+2],16)/255 for i in (1,3,5))


def normal(a,b,c):
    u=[b[i]-a[i] for i in range(3)]
    v=[c[i]-a[i] for i in range(3)]
    n=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
    length=math.sqrt(sum(i*i for i in n)) or 1
    return tuple(i/length for i in n)


class Scene:
    def __init__(self):
        self.parts=defaultdict(list)
        self.joints={}

    def joint(self, part, label, *, rotation=None, travel=None, also=None):
        key=part+"__"+label
        self.joints[key]=(part,rotation,travel,also)
        return key

    def owner(self,key):
        return self.joints[key][0] if key in self.joints else key

    def extrusion(self,part,points,z,depth,color):
        if sum(x*points[(i+1)%len(points)][1]-y*points[(i+1)%len(points)][0] for i,(x,y) in enumerate(points))<0:
            points=list(reversed(points))
        top=[(x,y,z+depth/2) for x,y in points]
        low=[(x,y,z-depth/2) for x,y in points]
        faces=self.parts[part]
        for a,b,c in triangulate(points):
            faces.append((color,top[a],top[b],top[c]))
            faces.append((color,low[c],low[b],low[a]))
        for i in range(len(points)):
            j=(i+1)%len(points)
            faces.extend([(color,low[i],low[j],top[j]),(color,low[i],top[j],top[i])])

    def box(self,part,x,y,z,w,h,d,color,r=0):
        r=min(r,w*.49,h*.49)
        if r:
            outline=[]
            for cx,cy,start in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
                for k in range(5):
                    a=math.radians(start+k*22.5)
                    outline.append((x+cx+r*math.cos(a),y+cy+r*math.sin(a)))
        else:
            outline=[(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)]
        self.extrusion(part,outline,z,d,color)

    def disc(self,part,x,y,z,r,d,col,ratio=1,n=20):
        self.extrusion(part,[(x+r*math.cos(t*2*math.pi/n),y+r*ratio*math.sin(t*2*math.pi/n)) for t in range(n)],z,d,col)

    def line(self,part,x1,y1,x2,y2,z,width,d,col):
        dx,dy=x2-x1,y2-y1
        length=math.hypot(dx,dy)
        a,b=-dy/length*width/2,dx/length*width/2
        self.extrusion(part,[(x1+a,y1+b),(x1-a,y1-b),(x2-a,y2-b),(x2+a,y2+b)],z,d,col)

    def tube(self, part, path, radius, color, sides=8):
        """Sweep a circular wire along the spring, whose axis is Y."""
        previous = None
        for i, center in enumerate(path):
            start = path[max(0, i - 1)]
            end = path[min(i + 1, len(path) - 1)]
            tangent = tuple(b - a for a, b in zip(start, end))
            radial = normal((0, 0, 0), (0, 1, 0), tangent)
            across = normal((0, 0, 0), tangent, radial)
            ring = []
            for j in range(sides):
                angle = math.tau * j / sides
                ring.append(tuple(c + radius * (math.cos(angle)*r + math.sin(angle)*a)
                                  for c, r, a in zip(center, radial, across)))
            if previous:
                for j in range(sides):
                    self.parts[part].extend([
                        (color, previous[j-1], previous[j], ring[j]),
                        (color, previous[j-1], ring[j], ring[j-1]),
                    ])
            previous = ring

    def glb(self,path,details):
        data=bytearray()
        gl={"asset":{"version":"2.0","generator":"Hardware Lab"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"materials":[],"buffers":[],"bufferViews":[],"accessors":[]}
        colors={}
        def buffer(raw,target=None):
            while len(data)%4: data.append(0)
            view={"buffer":0,"byteOffset":len(data),"byteLength":len(raw)}
            if target: view["target"]=target
            gl["bufferViews"].append(view)
            data.extend(raw)
            return len(gl["bufferViews"])-1
        def accessor(vals,kind,ctype,fmt,dimensions,animation=False):
            flat=[i for v in vals for i in v]
            target=None if animation else 34963 if kind=="SCALAR" else 34962
            view=buffer(struct.pack("<"+str(len(flat))+fmt,*flat),target)
            acc=dict(bufferView=view,componentType=ctype,count=len(vals),type=kind)
            if dimensions:
                acc.update(min=list(map(min,zip(*vals))),max=list(map(max,zip(*vals))))
            gl["accessors"].append(acc)
            return len(gl["accessors"])-1
        grain=Image.new("RGB",(32,32))
        grain.putdata([(252-((x*13+y*997+x*y*7)%7),)*3 for y in range(32) for x in range(32)])
        image=io.BytesIO()
        grain.save(image,format="PNG")
        gl["images"]=[{"name":"Surface grain","mimeType":"image/png","bufferView":buffer(image.getvalue())}]
        gl["textures"]=[{"source":0}]
        def material(col):
            if col not in colors:
                colors[col]=len(gl["materials"])
                linear=[((c+.055)/1.055)**2.4 if c>.04045 else c/12.92 for c in rgb(col)]
                gl["materials"].append({"name":col,"pbrMetallicRoughness":{"baseColorFactor":[*linear,1],"baseColorTexture":{"index":0},"metallicFactor":.11,"roughnessFactor":.55}})
            return colors[col]
        def center(vertices):
            return [(min(axis)+max(axis))/2 for axis in zip(*vertices)]
        all_vertices=defaultdict(list)
        for key,faces in self.parts.items():
            all_vertices[self.owner(key)].extend(point for _,*tri in faces for point in tri)
        roots={}
        for part in details["parts"]:
            key=part["id"]
            roots[key]=len(gl["nodes"])
            gl["scenes"][0]["nodes"].append(roots[key])
            gl["nodes"].append(dict(name=part["node"],translation=center(all_vertices[key]),extras={"component":key}))
        clips={}
        times=accessor([(0.,),(.35,),(.65,),(1.,)],"SCALAR",5126,"f",True,True) if self.joints else None
        for part,faces in self.parts.items():
            component=self.owner(part)
            root=gl["nodes"][roots[component]]
            pivot=root["translation"]
            if part in self.joints:
                pivot=center(point for _,*tri in faces for point in tri)
                relative=[p-o for p,o in zip(pivot,root["translation"])]
                node=len(gl["nodes"])
                root.setdefault("children",[]).append(node)
                gl["nodes"].append(dict(name=part,translation=relative))
                _,rotation,travel,also=self.joints[part]
                if rotation:
                    ax,ay,az,angle=rotation
                    sn=math.sin(angle/2)
                    rest=(0,0,0,1)
                    posed=(ax*sn,ay*sn,az*sn,math.cos(angle/2))
                    kind,channel="VEC4","rotation"
                else:
                    rest=tuple(relative)
                    posed=tuple(a+b for a,b in zip(rest,travel))
                    kind,channel="VEC3","translation"
                output=accessor([rest,posed,posed,rest],kind,5126,"f",False,True)
                for clip_name in [component]+([also] if also else []):
                    clip=clips.setdefault(clip_name,{"name":"mechanism-"+clip_name,"samplers":[],"channels":[]})
                    slot=len(clip["samplers"])
                    clip["samplers"].append({"input":times,"output":output,"interpolation":"LINEAR"})
                    clip["channels"].append({"sampler":slot,"target":{"node":node,"path":channel}})
            else:
                node=roots[component]
            groups=defaultdict(list)
            for col,a,b,c in faces:groups[col].append((a,b,c))
            prim=[]
            for col,tris in groups.items():
                points=[]; norms=[]; uvs=[]; idx=[]; seen={}
                for a,b,c in tris:
                    n=tuple(round(q,5) for q in normal(a,b,c))
                    for pos in (a,b,c):
                        key=(pos,n)
                        if key not in seen:
                            seen[key]=len(points)
                            points.append(tuple(pos[i]-pivot[i] for i in range(3)))
                            norms.append(n)
                            uvs.append(((pos[0]+4)/8,(pos[1]+4)/8))
                        idx.append((seen[key],))
                prim.append({"attributes":{"POSITION":accessor(points,"VEC3",5126,"f",True),"NORMAL":accessor(norms,"VEC3",5126,"f",False),"TEXCOORD_0":accessor(uvs,"VEC2",5126,"f",False)},"indices":accessor(idx,"SCALAR",5123,"H",False),"material":material(col)})
            gl["nodes"][node]["mesh"]=len(gl["meshes"])
            gl["meshes"].append({"name":part,"primitives":prim})
        if clips:
            gl["animations"]=list(clips.values())
        gl["buffers"]=[{"byteLength":len(data)}]
        payload=json.dumps(gl,separators=(",",":")).encode()
        payload+=b" "*(-len(payload)%4);data.extend(b"\0"*(-len(data)%4))
        path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(payload)+len(data))+struct.pack("<I4s",len(payload),b"JSON")+payload+struct.pack("<I4s",len(data),b"BIN\0")+data)

    def cover(self,path,hidden,*,spread=False,finish=None):
        width,height=1275,825
        ax,ay,az=(-.39,.70,-.06) if spread else (-.24,.38,-.085)
        owners=list(dict.fromkeys(self.owner(key) for key in self.parts))
        def rotate(p):
            x,y,z=p
            x,z=x*math.cos(ay)+z*math.sin(ay),-x*math.sin(ay)+z*math.cos(ay)
            y,z=y*math.cos(ax)-z*math.sin(ax),y*math.sin(ax)+z*math.cos(ax)
            return x*math.cos(az)-y*math.sin(az),y*math.cos(az)+x*math.sin(az),z
        faces=[]
        for part,tris in self.parts.items():
            owner=self.owner(part)
            if owner in hidden: continue
            layer=(owners.index(owner)-(len(owners)-1)/2)*.63 if spread else 0
            for col,a,b,c in tris:
                if spread:
                    a,b,c=((x,y+layer*.13,z+layer) for x,y,z in (a,b,c))
                if finish and owner=="body" and col==finish[0]:
                    col=finish[1]
                a,b,c=rotate(a),rotate(b),rotate(c)
                n=normal(a,b,c)
                if n[2]<.002: continue
                bright=.78+.27*max(0,-.45*n[0]+.65*n[1]+.65*n[2])
                faces.append(((a,b,c),tuple(min(255,round(v*255*bright)) for v in rgb(col))))
        coords=[p for points,_ in faces for p in points]
        x0,x1=min(p[0] for p in coords),max(p[0] for p in coords)
        y0,y1=min(p[1] for p in coords),max(p[1] for p in coords)
        scale=min(width*.90/(x1-x0),height*.83/(y1-y0))
        def xy(p):
            return ((p[0]-(x0+x1)/2)*scale+width/2,height/2-(p[1]-(y0+y1)/2)*scale-6)
        # Large faces intersect in projection. Compare depth at each covered pixel.
        pixels = np.zeros((height, width, 4), dtype=np.uint8)
        depth = np.full((height, width), -np.inf, dtype=np.float32)
        coords_x = np.arange(width, dtype=np.float32) + .5
        coords_y = np.arange(height, dtype=np.float32) + .5
        for points, color in faces:
            (ax, ay), (bx, by), (cx, cy) = map(xy, points)
            az, bz, cz = (p[2] for p in points)
            left = max(0, math.floor(min(ax, bx, cx)))
            right = min(width, math.ceil(max(ax, bx, cx)))
            top = max(0, math.floor(min(ay, by, cy)))
            bottom = min(height, math.ceil(max(ay, by, cy)))
            det = (by - cy)*(ax - cx) + (cx - bx)*(ay - cy)
            if abs(det) < 1e-8 or left >= right or top >= bottom:
                continue
            x = coords_x[left:right] - cx
            y = coords_y[top:bottom, None] - cy
            u = ((by - cy)*x + (cx - bx)*y) / det
            v = ((cy - ay)*x + (ax - cx)*y) / det
            z = cz + (az - cz)*u + (bz - cz)*v
            region = depth[top:bottom, left:right]
            visible = (u >= -1e-5) & (v >= -1e-5) & (u + v <= 1.00001) & (z > region)
            region[visible] = z[visible]
            pixels[top:bottom, left:right][visible] = (*color, 255)
        img = Image.fromarray(pixels).resize((850, 550), Image.Resampling.LANCZOS)
        shadow=Image.new("RGBA",img.size)
        shadow.paste((0,0,0,125),(0,14),img.getchannel("A"))
        shadow=shadow.filter(ImageFilter.GaussianBlur(12))
        shadow.alpha_composite(img)
        shadow.save(path,quality=88,method=3)
