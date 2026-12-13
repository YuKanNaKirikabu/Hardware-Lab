import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Color} from "../static/vendor/three/three.module.min.js";
import {controllerKind,controllerPaint,currentFinish} from "../static/finishes.js";

// Check the names and linear colours in the shipped GLBs, including
// the secondary pieces that should keep a slightly different factory shade.
const keys=new Set();
for(const d of JSON.parse(readFileSync(0,"utf8"))){
 const key=controllerKind(d);
 assert.ok(key&&!keys.has(key),d.slug);
 keys.add(key);
 const file=readFileSync(new URL("../static"+d.model,import.meta.url));
 const gltf=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const paints=new Set();
 for(const mesh of gltf.meshes){
  const id=mesh.name.split("_")[0];
  for(const p of mesh.primitives){
   const {name,pbrMetallicRoughness:pbr}=gltf.materials[p.material];
   const color=new Color().fromArray(pbr.baseColorFactor);
   const original=color.clone();
   const paint=controllerPaint(d,id,{name,color});
   if(!paint)continue;
   assert.ok(!["board","sticks","haptics"].includes(id),name);
   assert.ok(!/rubber|metal|legend|steel|symbol|diffuser/.test(name),name);
   if(id==="shell"&&name.startsWith("ABS /"))assert.equal("#"+color.getHexString(),currentFinish(key));
   paint("#4ab28d");
   assert.ok(!color.equals(original),name);
   paint(currentFinish(key));
   assert.ok(color.equals(original),name);
   paints.add(id);
  }
 }
 assert.ok(paints.has("shell"),d.slug);
 if(d.shape==="sense")assert.ok(paints.has("buttons")&&paints.has("triggers"));
}
