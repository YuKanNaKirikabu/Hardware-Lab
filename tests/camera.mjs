// Exercise the real table projection and picking with the vendored Three.js camera.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as T from "../static/vendor/three/three.module.min.js";
const three=new URL("../static/vendor/three/three.module.min.js",import.meta.url);
const source=readFileSync(new URL("../static/table-camera.js",import.meta.url),"utf8").replace('"three"',JSON.stringify(three.href));
const {tableCamera}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const listeners={},controls=new Map();
const el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},insertAdjacentHTML(){},setAttribute(){},addEventListener(){},
 querySelector(q){if(!controls.has(q))controls.set(q,el());return controls.get(q)}});
let grid;
const mat=Object.assign(el(),{before(){},parentElement:el(),prepend(n){grid=n}});
const canvas={setPointerCapture(){},getBoundingClientRect:()=>({left:18,top:51}),addEventListener:(k,fn)=>listeners[k]=fn};
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
globalThis.document={createElement:el};
globalThis.window={matchMedia:()=>({matches:true})};
globalThis.cancelAnimationFrame=()=>{};
let scale;
const orbit=tableCamera({mat,camera,canvas,render:s=>scale=s,dragging:()=>false,release(){},
 focus:()=>({name:"Shell",box:new T.Box3(new T.Vector3(-3,-1,-.2),new T.Vector3(3,1,.2))})});
orbit.resize(967,412,{width:16,height:7,shift:.2});
function rotate(){
 for(const [type,clientX,clientY] of [["down",100,110],["move",192,164],["up",192,164]])
  listeners["pointer"+type]({pointerId:5,button:0,clientX,clientY,preventDefault(){},stopImmediatePropagation(){}});
}
controls.get("#orbit-mode").onclick();
const base=scale;rotate();
assert.equal(scale,base);
assert.ok(Math.abs(camera.position.x)>1&&Math.abs(camera.position.y)>1);
assert.ok(Math.abs(new T.Vector3(1,0,0).applyQuaternion(camera.quaternion).y)<1e-8);
const slot=el();
for(const z of [-.49,0,.2,1.1]){
 orbit.place(slot,2.4,-1.7,1.2,1.5,z);
 const [x,y]=orbit.point({clientX:parseFloat(slot.style.left)+18,clientY:parseFloat(slot.style.top)+51},z);
 assert.ok(Math.abs(x-2.4)+Math.abs(y+1.7)<1e-7);
}
for(const {style} of [grid,slot]){
 const values=style.transform.match(/matrix\((.+)\)/)[1].split(",").map(Number);
 assert.ok(values.length===6&&values.every(Number.isFinite));
}
const prior=camera.matrixWorld.clone();
orbit.inspect();const close=scale;rotate();assert.equal(scale,close);
orbit.exit();assert.ok(prior.equals(camera.matrixWorld));
orbit.approach(new T.Vector3(1.3,1,.2),new T.Quaternion(),.38,()=>{});
assert.ok(orbit.focusing&&scale>10*base);
orbit.leave();assert.ok(prior.equals(camera.matrixWorld));assert.equal(scale,base);
orbit.dispose();
