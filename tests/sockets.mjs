// Exercise the four real ZIF assemblies from two viewpoints.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as T from "../static/vendor/three/three.module.min.js";
import {fittings} from "../static/service.js";
import {boardSockets} from "../static/service-map.js";
import {boardLayout,within} from "../static/pcb-layout.js";

async function load(file){
 const url=name=>JSON.stringify(new URL("../static/"+name,import.meta.url).href);
 const src=readFileSync(new URL("../static/"+file,import.meta.url),"utf8")
  .replace('"three"',url("vendor/three/three.module.min.js")).replace('"./service-map.js"',url("service-map.js"));
 return import("data:text/javascript;base64,"+Buffer.from(src).toString("base64"));
}
const {addSockets}=await load("sockets.js"),{socketPractice}=await load("socket-practice.js");
const model=new T.Group();
for(const name of ["daughter","board"]){
 const node=new T.Group();node.name=name;model.add(node);
}
const sockets=addSockets(model);
model.updateMatrixWorld(true);
assert.equal(sockets.size,4);
const camera=new T.PerspectiveCamera(26,1,.014,200);
let frame,stage;
globalThis.requestAnimationFrame=f=>{frame=f;return 1};
globalThis.cancelAnimationFrame=()=>{frame=null};
const events={};
const canvas={focus(){},setPointerCapture(){},getBoundingClientRect:()=>({width:480,height:480}),
 addEventListener:(name,f)=>events[name]=f,removeEventListener:name=>delete events[name]};
const control=socketPractice(canvas,camera,sockets,e=>({object:{userData:e}}),()=>{},()=>{});
for(const {ref,key,x,y,owner} of boardSockets){
 const joint=sockets.get(key),{housing,hinge,tail}=joint;
 assert.ok(fittings("hdh").locks.some(l=>l.key===key&&l.x===x&&l.y===y));
 const layout=boardLayout(owner==="board"?"hdh":"sub");
 for(const n of housing.children.filter(n=>n.isMesh)){
  const a=n.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const v=n.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).multiplyScalar(28);
   assert.ok(within(layout.region,v.x,v.y),ref+" outside board");
   for(const [u,w,r] of layout.holes)assert.ok(Math.hypot(u-v.x,w-v.y)>r,ref+" over cutout");
  }
 }
 function dispatch(type,handle,dx=0,dy=0){
  events[type]({type,handle,clientX:dx,clientY:dy,button:0,pointerId:1,socket:key,stopImmediatePropagation(){}});
  if(frame){const f=frame;frame=null;f(performance.now()+220)}
 }
 function tap(handle){dispatch("pointerdown",handle);dispatch("pointerup",handle)}
 for(const offset of [[.22,.19,-1],[-.65,-.42,-1]]){
  const center=housing.getWorldPosition(new T.Vector3());
  camera.position.copy(center).add(new T.Vector3(...offset));camera.lookAt(center);camera.updateMatrixWorld();
  control.select(key,s=>stage=s);
  tap("tail");assert.equal(stage,0);assert.equal(Math.abs(tail.position.y),0);
  tap("hinge");assert.equal(stage,1);assert.equal(hinge.rotation.x,1.39);
  const a=housing.localToWorld(new T.Vector3(0,-1,-.38)).project(camera);
  const b=housing.localToWorld(new T.Vector3(0,-3.9,-.38)).project(camera);
  const axis=new T.Vector2(b.x-a.x,a.y-b.y).normalize().multiplyScalar(115);
  function drag(sign,event="pointerup"){
   dispatch("pointerdown","tail");
   dispatch("pointermove","tail",sign*axis.x,sign*axis.y);
   dispatch(event,"tail",sign*axis.x,sign*axis.y);
  }
  drag(-1);assert.equal(stage,1);
  drag(1,"pointercancel");assert.equal(Math.abs(tail.position.y),0);assert.equal(stage,1);
  drag(1);assert.equal(stage,2);assert.equal(tail.position.y,-2.9);
  tap("hinge");assert.equal(stage,2);
  drag(-1);assert.equal(stage,3);assert.equal(Math.abs(tail.position.y),0);
  tap("hinge");assert.equal(stage,4);assert.equal(hinge.rotation.x,0);
 }
}
control.dispose();
assert.deepEqual(events,{});
