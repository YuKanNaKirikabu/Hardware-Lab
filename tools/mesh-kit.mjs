// Authoring helpers. Dimensions are millimetres. +Z points through the display.
import * as T from "../static/vendor/three/three.module.min.js";
import fs from "node:fs";
import path from "node:path";

export const materials = new Map(), parts = new Map();
const textures = new Map();
const SCALE = 1/28;
export function mat(name, hex, roughness=.53, metallic=0, map="plain") {
  const color = new T.Color(hex);
  materials.set(name,{name,color,roughness,metallic,map});
  return name;
}
export function part(name, z, role, opts={}) {
  if (parts.has(name)) throw new Error(name);
  const component = {name, z, role, ...opts, batches:new Map(), bounds:new T.Box3()};
  parts.set(name,component);
  return component;
}
const p=new T.Vector3(), n=new T.Vector3();
export function add(part,material,geom,x,y,z,rotation=[0,0,0],scale=[1,1,1],projection) {
  const m = new T.Matrix4().compose(
    new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(...scale));
  const norm = new T.Matrix3().getNormalMatrix(m);
  const {position, normal, uv}=geom.attributes;
  if (!materials.has(material)) throw new Error("Missing material "+material);
  if (!part.batches.has(material)) part.batches.set(material,{pos:[],normal:[],uv:[],idx:[]});
  const b=part.batches.get(material), base=b.pos.length/3, index=geom.index?.array;
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(m);
    n.fromBufferAttribute(normal,i).applyNormalMatrix(norm);
    part.bounds.expandByPoint(p);
    b.pos.push(p.x,p.y,p.z);b.normal.push(n.x,n.y,n.z);
    const [u,v] = projection ? projection(p,n,i,uv) : [uv.getX(i),1-uv.getY(i)];
    b.uv.push(u,v);
  }
  for(let i=0;i<(index?.length??position.count);i++) b.idx.push(base+(index?index[i]:i));
  return part;
}
const unit=new T.BoxGeometry(1,1,1), flat=new T.PlaneGeometry(1,1);
export const box=(o,m,x,y,z,w,h,d,rot)=>add(o,m,unit,x,y,z,rot,[w,h,d]);
export const decal=(o,m,x,y,z,w,h,rear=false)=>add(o,m,flat,x,y,z,[0,rear?Math.PI:0,0],[w,h,1]);
const disks=new Map();
export function disk(o,m,x,y,z,r,d,axis="z",segments=32){
  if(!disks.has(segments)) disks.set(segments,new T.CylinderGeometry(1,1,1,segments));
  return add(o,m,disks.get(segments),x,y,z,axis==="y"?[0,0,0]:axis==="x"?[0,0,Math.PI/2]:[Math.PI/2,0,0],[r,d,r]);
}
export function torus(o,m,x,y,z,r,t,rot=[0,0,0],segments=44){
  return add(o,m,new T.TorusGeometry(r,t,6,segments),x,y,z,rot);
}
export function turn(o,m,x,y,z,profile,segments=56,projection){
  const geom=new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),segments);
  return add(o,m,geom,x,y,z,[Math.PI/2,0,0],undefined,projection);
}
export function wire(o,m,pts,r,sides=8){
  const curve = new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
  return add(o,m,new T.TubeGeometry(curve,Math.max(8,pts.length*5),r,sides),0,0,0);
}
export function outline(x,y,w,h,r=.1){
  const q = new T.Shape(), a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2;
  r=Math.min(w/2,h/2,r);
  q.moveTo(a+r,l); q.lineTo(b-r,l); q.absarc(b-r,l+r,r,-Math.PI/2,0,false);
  q.lineTo(b,t-r);q.absarc(b-r,t-r,r,0,Math.PI/2,false);
  q.lineTo(a+r,t);q.absarc(a+r,t-r,r,Math.PI/2,Math.PI,false);
  q.lineTo(a,l+r);q.absarc(a+r,l+r,r,Math.PI,1.5*Math.PI,false);q.closePath();
  return q;
}
export function hole(x,y,r){
  const q=new T.Path();q.absarc(x,y,r,0,2*Math.PI,false);return q;
}
export function poly(coords){
  const q=new T.Shape(coords.map(v=>new T.Vector2(...v)));q.closePath();return q;
}
export function extrude(o,m,q,z,depth,bevel=0,steps=4,project){
  const b=Math.min(depth*.47,bevel);
  const g=new T.ExtrudeGeometry(q,{
    depth:depth-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:steps
  });
  const uv=project||((p,n)=>[Math.abs(n.x)>.85?p.z/8:p.x/8,Math.abs(n.y)>.85?p.z/8:p.y/8]);
  return add(o,m,g,0,0,z-depth/2+b,undefined,undefined,uv);
}
export function rounded(o,m,x,y,z,w,h,d,r=.7,bevel=.13,steps=3){
  const b=Math.min(d*.47,bevel);
  return extrude(o,m,outline(x,y,w-2*b,h-2*b,Math.max(.05,r-b)),z,d,b,steps);
}
export function ring(o,m,x,y,z,w,h,d,r,t,bevel=.09,steps=6){
  const q=outline(x,y,w,h,r);
  q.holes.push(outline(x,y,w-t*2,h-t*2,Math.max(.1,r-t)));
  return extrude(o,m,q,z,d,bevel,steps);
}
function getMap(key){
  if(!textures.has(key)){
    const png=fs.readFileSync(path.join(process.argv[2],key+".png"));
    textures.set(key,{png,w:png.readUInt32BE(16),h:png.readUInt32BE(20),
      pixels:fs.readFileSync(path.join(process.argv[2],key+".rgb"))});
  }
  return textures.get(key);
}
export function exportGLB(filename,assembly="hdh",scale=SCALE){
  const roots=new Map();
  const doc={asset:{version:"2.0",generator:"Hardware Lab / "+assembly.toUpperCase()+" study"},scene:0,scenes:[{nodes:[]}],
    nodes:[],meshes:[],materials:[],images:[],textures:[],bufferViews:[],accessors:[]};
  const blocks=[];let byteOffset=0;
  function put(chunk){
    const id=doc.bufferViews.push({buffer:0,byteOffset,byteLength:chunk.byteLength})-1;
    const pad=(4-chunk.byteLength%4)%4;
    byteOffset+=chunk.byteLength+pad;blocks.push(chunk,Buffer.alloc(pad));
    return id;
  }
  function acc(input,type,indices=false,bounds=false){
    const bytes=indices?(input.every(i=>i<65536)?new Uint16Array(input):new Uint32Array(input)):new Float32Array(input);
    const dim={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type];
    const a={type,count:bytes.length/dim,componentType:indices?(bytes.BYTES_PER_ELEMENT===2?5123:5125):5126,bufferView:put(Buffer.from(bytes.buffer))};
    if(bounds){
      a.min=Array(dim).fill(Infinity);a.max=Array(dim).fill(-Infinity);
      bytes.forEach((v,i)=>{a.min[i%dim]=Math.min(a.min[i%dim],v);a.max[i%dim]=Math.max(a.max[i%dim],v)});
    }
    return doc.accessors.push(a)-1;
  }
  const banks=new Map(),swatches=new Map(),clips=new Map();
  function textureIndex(key){
    if(!banks.has(key)){
      const bufferView=put(getMap(key).png);
      const source=doc.images.push({name:key,bufferView,mimeType:"image/png"})-1;
      banks.set(key,doc.textures.push({source})-1);
    }
    return banks.get(key);
  }
  function finish(id){
    if(swatches.has(id))return swatches.get(id);
    const m=materials.get(id);
    m.texture=getMap(m.map);
    const base=textureIndex(m.map);
    const pbrMetallicRoughness={baseColorFactor:[...m.color.toArray(),1],metallicFactor:m.metallic,
      roughnessFactor:m.roughness,baseColorTexture:{index:base}};
    const material={name:id,pbrMetallicRoughness};
    if(m.normalMap){
      m.reliefTexture=getMap(m.normalMap);
      material.normalTexture={index:textureIndex(m.normalMap),scale:m.normalScale??1};
    }
    if(m.coat){
      doc.extensionsUsed=["KHR_materials_clearcoat"];
      material.extensions={KHR_materials_clearcoat:{clearcoatFactor:m.coat,clearcoatRoughnessFactor:m.coatRoughness??.17}};
    }
    if(m.glow)material.emissiveFactor=m.color.clone().multiplyScalar(m.glow).toArray();
    if(m.map==="legend")Object.assign(material,{alphaMode:"MASK",alphaCutoff:.42});
    if(m.map==="display"||m.map==="touch"){
      material.emissiveFactor=[.52,.52,.52];material.emissiveTexture={index:banks.get(m.map)};
    }
    const result=doc.materials.push(material)-1;swatches.set(id,result);return result;
  }
  let tris=0;
  for(const [name,component] of parts){
    const pivot=component.pivot||component.bounds.getCenter(new T.Vector3()).toArray();
    const root=doc.nodes.length;
    const offset=[component.dx||0,component.dy||0,component.z].map(x=>x*scale);
    const parent=component.parent?roots.get(component.parent):null;
    if(component.parent&&!parent)throw Error("Missing assembly "+component.parent);
    (parent?doc.nodes[parent.root].children:doc.scenes[0].nodes).push(root);
    roots.set(name,{root,pivot});
    doc.nodes.push({name,translation:pivot.map((x,i)=>(x-(parent?parent.pivot[i]:0))*scale),children:[root+1],
      extras:{offset,role:component.role,assembly,...(component.photoView?{photoView:component.photoView}:{}),...(component.label?{legend:component.label}:{})}});
    const batch={name:name+"_body",primitives:[]};
    doc.nodes.push({name:name+"_geometry",mesh:doc.meshes.push(batch)-1});
    for(const [m,b] of component.batches){
      // Weld only vertices whose position, normal and texture seam all agree.
      const ps=[],normals=[],uv=[],indices=[],used=new Map();
      for(const i of b.idx){
        const z=3*i,t=2*i;
        const key=[b.pos[z],b.pos[z+1],b.pos[z+2],b.normal[z],b.normal[z+1],b.normal[z+2],
          b.uv[t],b.uv[t+1]].map(v=>Math.round(v*100000)).join("/");
        if(!used.has(key)){
          used.set(key,ps.length/3);
          for(let a=0;a<3;a++){
            ps.push((b.pos[z+a]-pivot[a])*scale);normals.push(b.normal[z+a]);
          }
          uv.push(b.uv[t],b.uv[t+1]);
        }
        indices.push(used.get(key));
      }
      const attributes={POSITION:acc(ps,"VEC3",false,true),NORMAL:acc(normals,"VEC3"),TEXCOORD_0:acc(uv,"VEC2")};
      batch.primitives.push({attributes,indices:acc(indices,"SCALAR",true),material:finish(m)});
      tris+=b.idx.length/3;
    }
    if(!batch.primitives.length)throw Error("Empty part: "+name);
    if(!component.motion)continue;
    const {motion}=component, spin=motion==="rotor",stick=motion==="tilt",steps=spin?48:6;
    const times=[],out=[];
    for(let i=0;i<=steps;i++){
      const phase=i/steps,t=Math.sin(phase*Math.PI)**2;
      times.push(phase*(spin?1.8:stick?1.15:.72));
      if(spin)out.push(0,0,Math.sin(phase*Math.PI*7),Math.cos(phase*Math.PI*7));
      else if(stick)out.push(0,Math.sin(t*.14),0,Math.cos(t*.14));
      else if(motion.rotation){
       const [x,y,z,angle]=motion.rotation,s=Math.sin(angle*t/2);
       out.push(x*s,y*s,z*s,Math.cos(angle*t/2));
      }else if(motion.travel)out.push(...motion.travel.map(v=>v*t*scale));
      else out.push(0,0,-t*motion*scale);
    }
    const turning=spin||stick||!!motion.rotation;
    const input=acc(times,"SCALAR",false,true),output=acc(out,turning?"VEC4":"VEC3");
    for(const key of [component.anim||component.parent||name,...(component.also||[])]){
      if(!clips.has(key))clips.set(key,{name:"mechanism-"+key,samplers:[],channels:[]});
      const clip=clips.get(key),sampler=clip.samplers.push({input,output})-1;
      clip.channels.push({sampler,target:{node:root+1,path:turning?"rotation":"translation"}});
    }
  }
  if(clips.size)doc.animations=[...clips.values()];doc.buffers=[{byteLength:byteOffset}];
  let payload=Buffer.from(JSON.stringify(doc));
  payload=Buffer.concat([payload,Buffer.alloc((4-payload.length%4)%4,32)]);
  const header=Buffer.alloc(20),bin=Buffer.alloc(8);
  header.write("glTF"); header.writeUInt32LE(2,4);header.writeUInt32LE(28+byteOffset+payload.length,8);
  header.writeUInt32LE(payload.length,12);header.write("JSON",16);
  bin.writeUInt32LE(byteOffset);bin.write("BIN",4);
  fs.writeFileSync(filename,Buffer.concat([header,payload,bin,...blocks]));
  console.log(parts.size+" parts, "+tris+" triangles, "+doc.materials.length+" finishes, "+byteOffset+" bytes");
}
