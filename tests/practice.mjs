// Run via python -m unittest discover -s tests. The actual catalog card comes on stdin.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const code=readFileSync(new URL("../static/practice.js",import.meta.url));
const {layoutFor,planFor,sessionFor}=await import("data:text/javascript;base64,"+code.toString("base64"));
const lite=JSON.parse(readFileSync(0,"utf8"));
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
