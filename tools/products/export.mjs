import path from "node:path";
import {dir,d,groups,parts,opts,T} from "./core.mjs";
import {exportGLB,materials} from "../mesh-kit.mjs";
import {preview} from "../studio.mjs";
const family={battery:"portable",hybrid:"portable",fold:"portable",disc:"home",pad:"pads",guitar:"strings",keyboard:"keys",switch:"keys",module:"pc",tower:"pc"};
await import("./"+family[d.profile]+".mjs");
const bounds=new T.Box3();
for(const [key,p] of parts){
 if(p.bounds.isEmpty()||!Number.isFinite(p.bounds.min.x))throw Error("Empty part "+key);
 bounds.union(p.bounds);
}
const size=bounds.getSize(new T.Vector3()),span=Math.max(...size.toArray());
Object.values(groups)[0].photoView=opts.camera;
exportGLB(path.join(dir,"device.glb"),"catalog",5.95/span);
preview("",opts);
preview("-parts",{camera:opts.exploded||[1.16,.52,1],roll:opts.roll*.58});
for(const [i,finish] of d.colors.entries()){
 if(!i)continue;
 materials.get(d.color).color.set(finish.hex);
 preview("-finish-"+i,opts);
}
