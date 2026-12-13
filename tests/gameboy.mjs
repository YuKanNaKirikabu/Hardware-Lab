// Catalog and generated assets must agree with the exact fasteners offered in the UI.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {servicePlan,serviceSession,jointDrill} from "../static/service.js";
import {planFor,layoutFor} from "../static/practice.js";
import {gameBoyLayout} from "../static/gameboy-layout.js";

for(const device of JSON.parse(readFileSync(0,"utf8"))){
 const advance=device.slug==="game-boy-advance";
 const code=advance?"agb":"cgb";
 const model=readFileSync(new URL("../static"+device.model,import.meta.url));
 const gltf=JSON.parse(model.toString("utf8",20,20+model.readUInt32LE(12)));
 const names=gltf.materials.map(m=>m.name);
 const allParts=device.parts.map(p=>p.id);
 assert.deepEqual(gltf.nodes.filter(n=>n.extras?.assembly===code).map(n=>n.name).sort(),allParts.sort());
 assert.ok(gameBoyLayout(code).pads.every(([id])=>allParts.includes(id)));
 const bolts=names.filter(name=>name.startsWith("bolt_"));
 assert.equal(bolts.length,advance?10:9);
 for(const key of ["lcd_left","lcd_right","lcd_tail"])assert.ok(names.includes(key));
 assert.deepEqual(jointDrill("zif",code).map(a=>a.op),["open","open","out","into","close","close"]);
 for(const assembly of [false,true]){
  const p=planFor(device,assembly),route=servicePlan(p,assembly);
  assert.deepEqual(p.base,["frame"]);
  assert.equal(p.pieces.length,advance?17:13);
  assert.equal(route.total,advance?30:25);
  assert.deepEqual(route.kit.screws.map(s=>s.key).sort(),bolts.sort());
  for(const aspect of [.52,1,1.77,2.4]){
   const {slots,width,height,shift}=layoutFor(p.pieces.length,aspect,p.kind);
   for(const {x,y,w,h} of slots){
    assert.ok(Math.abs(x)+w/2<=width/2+.001);
    assert.ok(Math.abs(y-shift)+h/2<=height/2+.001);
    assert.ok(Math.abs(y)-h/2>(advance?1.67:2.52));
   }
  }
  let s=serviceSession(route);
  for(const {batch} of route.timeline)for(const a of batch){
   const before=s.moves;
   if(a.kind==="piece")assert.equal(s.drop(a.owner,assembly?"body":"tray",true),"ok");
   else{
    if(a.op==="out"||a.op==="into")assert.equal(s.opened.size,2);
    if(a.op==="close")assert.ok(!s.pulled.size);
    if(a.op==="tighten")assert.equal(s.check(a.key,a.tool,a.op,1),"length");
    assert.equal(s.work(a.key,a.tool,a.op,a.length),"ok");
   }
   assert.equal(s.moves,before+1);
   const copy=serviceSession(route,s.snapshot());
   assert.deepEqual(copy.opened,s.opened);
   assert.deepEqual(copy.pulled,s.pulled);
   assert.deepEqual(copy.secured,s.secured);
   s=copy;
  }
  assert.equal(s.moves,route.total);
  assert.equal(s.secured.size,assembly?bolts.length:0);
  assert.equal(s.opened.size,assembly?0:2);
  assert.equal(s.pulled.size,assembly?0:1);
  for(const p of route.pieces)assert.equal(s.attached(p.id),assembly);
 }
}
