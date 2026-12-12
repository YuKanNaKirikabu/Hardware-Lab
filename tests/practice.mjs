// Run via python -m unittest discover -s tests. The actual catalog card comes on stdin.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const code=readFileSync(new URL("../static/practice.js",import.meta.url));
const {layoutFor,planFor,sessionFor}=await import("data:text/javascript;base64,"+code.toString("base64"));
const lite=JSON.parse(readFileSync(0,"utf8"));

const loadSource=name=>readFileSync(new URL("../static/"+name+".js",import.meta.url),"utf8");
const inline=text=>"data:text/javascript;base64,"+Buffer.from(text).toString("base64");
const spec=inline(loadSource("service-map"));
const {screws}=await import(spec);
const {servicePlan,serviceSession,jointDrill}=await import(inline(loadSource("service").replace("./service-map.js",spec)));
assert.equal(new Set(screws.map(s=>s.key)).size,48);
assert.deepEqual(screws.filter(s=>s.owner==="shield").map(s=>s.length),[3.1,3.1,3.1,4.5]);
assert.equal(screws.filter(s=>s.owner==="shell"&&!!s.side).length,4);
const {motionFor}=await import(inline(loadSource("motion")));
const center={x:100,y:100},up={x:0,y:-80};
assert.deepEqual(jointDrill("zif").map(a=>a.op),["open","out","into","close"]);
for(const a of jointDrill("screw")){
 const from={x:50,y:101},to={x:50,y:99};
 const d=motionFor(a,from,center,up);
 const delta=d(to);
 assert.ok(Math.abs(delta)<.01,"continuous rotation across the angle seam");
 assert.equal(delta>0,a.op==="tighten");
 const sign=a.op==="loosen"?-1:1;
 const spin=motionFor(a,{x:150,y:100},center,up);
 let t=0;
 for(let k=1;k<=64;k++){
  const theta=sign*k*Math.PI/16;
  t+=spin({x:100+50*Math.cos(theta),y:100+50*Math.sin(theta)});
 }
 assert.ok(t>=1);
}
const pull=motionFor(jointDrill("zif")[0],center,center,up);
assert.equal(pull({x:145,y:100}),0);
assert.equal(pull({x:145,y:60}),.5);
assert.equal(pull({x:145,y:100}),-.5);
const cases=[[true,""],[false,""],...lite.parts.filter(p=>p.id!=="frame").map(p=>[false,p.id])];
for(const [assembling,target] of cases){
 const p=planFor(lite,assembling),course=servicePlan(p,assembling,target);
 let state=serviceSession(course);
 if(!assembling){
  assert.equal(state.drop("shell","tray",true),"locked");
  assert.ok(state.attached("shell"));
  const head=state.actions[0];
  assert.equal(state.work(head.key,"fine","loosen"),"driver");
  assert.equal(state.work(head.key,"y","tighten"),"action");
  assert.equal(state.moves,0);
  assert.equal(state.secured.size,48);
 }
 let swaps=0,loose=0,insertions=0;
 while(state.moves<course.total){
  const n=state.moves;
  const a=state.actions.at(-1);
  if(a){
   assert.equal(state.check(a.key,a.tool,a.op,a.length),"ok");
   assert.equal(state.moves,n);
   if(a.op==="tighten"){
    assert.equal(state.work(a.key,a.tool,a.op,12),"length");
    assert.equal(state.moves,n);
    assert.ok(!state.secured.has(a.key));
    insertions++;
   }
   if(a.op==="loosen")loose++;
   if(a.op==="replace"){
    assert.ok(!state.attached(a.owner));
    assert.ok(course.repair.members.includes(target));swaps++;
   }
   assert.equal(state.work(a.key,a.tool,a.op,a.length),"ok");
  }else{
   const item=state.next().at(-1);
   assert.equal(state.drop(item.id,state.assembly?"body":"tray",true),"ok");
  }
  assert.equal(state.moves,n+1);
  if(a?.kind==="zif"){
   assert.equal(state.opened.has(a.key),a.op!=="close");
   assert.equal(state.pulled.has(a.key),a.op==="out");
  }
  const errors=state.mistakes,openSet=new Set(state.opened),outSet=new Set(state.pulled);
  state=serviceSession(course,JSON.parse(JSON.stringify(state.snapshot())));
  assert.equal(state.moves,n+1);
  assert.equal(state.mistakes,errors);
  assert.deepEqual(state.opened,openSet);assert.deepEqual(state.pulled,outSet);
 }
 assert.equal(swaps,target?1:0);
 if(target)assert.equal(loose,insertions);
 else {
  assert.equal(course.total,107);
  const ops=course.timeline.flatMap(stage=>stage.batch);
  const harness=ops.filter(a=>a.owner==="harness").map(a=>a.op);
  assert.deepEqual(harness,assembling?["install","into","close","plug"]:["open","out","unplug","remove"]);
  assert.equal(ops.filter(a=>a.kind==="coax").length,2);
  assert.equal(ops.filter(a=>a.op===(assembling?"into":"out")).length,10);
  if(!assembling){
   const slot=ops.filter(a=>a.owner==="slot").map(a=>a.op);
   assert.deepEqual(slot,["open",...Array(7).fill("loosen"),"out","remove"]);
  }
 }
 assert.equal(state.secured.size,assembling||target?48:0);
 for(const item of p.pieces)assert.equal(state.attached(item.id),!!(assembling||target));
 for(let k=course.total;k>0;k--)state.undo();
 assert.equal(state.secured.size,assembling?0:48);
 assert.equal(state.moves,0);
 assert.equal(state.completed,0);
}

for(const assembly of [true,false]){
 const plan=planFor(lite,assembly);
 assert.deepEqual(plan.base,["frame"]);
 assert.equal(plan.pieces.length,30);
 assert.equal(plan.pieces.find(p=>p.id==="board").members.length,9);
 let session=sessionFor(plan);
 const first=assembly?"screen":"shell";
 const area=assembly?"body":"tray";
 assert.equal(session.next()[0].id,first);
 assert.equal(session.drop(assembly?"shell":"screen",area,true),"order");
 if(assembly){
  session.rotate(first);
  assert.equal(session.drop(first,area,true),"rotation");
  assert.equal(session.drop(first,"mat",false,[4.1,0]),"move");
  session=sessionFor(plan,session.snapshot());
  assert.equal(session.turns.get(first),1);
  assert.deepEqual(session.loose.get(first),[4.1,0]);
  for(let i=0;i<3;i++)session.rotate(first);
  assert.equal(session.drop(first,area,false),"position");
 }
 const errors=session.mistakes;
 while(session.next().length){
  const piece=session.next().at(-1);
  assert.equal(session.attached(piece.id),!assembly);
  assert.equal(session.drop(piece.id,area,true),"ok");
  session=sessionFor(plan,JSON.parse(JSON.stringify(session.snapshot())));
  assert.equal(session.attached(piece.id),assembly);
 }
 assert.equal(session.mistakes,errors);
 assert.equal(session.done.size,30);
 assert.equal(session.completed,19);
 for(let i=0;i<30;i++)assert.ok(session.undo());
 assert.equal(session.completed,0);
 assert.equal(session.next()[0].id,first);
 assert.equal(sessionFor(plan,{history:["invalid",first]}).done.size,0);
}
for(const aspect of [.52,.95,1.3,1.8,2.4]){
 const {slots,width,height,shift}=layoutFor(30,aspect);
 for(const a of slots){
  assert.ok(Math.abs(a.x)+a.w/2<=width/2+1e-5);
  assert.ok(Math.abs(a.y-shift)+a.h/2<=height/2+1e-5);
  for(const b of slots)if(a!==b)assert.ok(
   Math.abs(a.x-b.x)+1e-5>=(a.w+b.w)/2 || Math.abs(a.y-b.y)+1e-5>=(a.h+b.h)/2
  );
 }
}
