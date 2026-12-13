import {screws,handhelds,sources} from "./service-map.js";

// Batches are ordered top-to-bottom for teardown. Positions are shared by
// the station and its close-up. The reverse route inverts every operation.
const locks=[
 ["shell","clip",0,44,"Верхний край"],["shell","clip",0,-44,"Нижний край"],
 ["shell","clip",101,0,"Правая рукоятка"],["shell","clip",-101,0,"Левая рукоятка"],
 ["harness","socket",-3.84,-15.58,"Разъём аккумулятора"],
 ["duct","zif",22,13,"Шлейф вентилятора"],
 ["slot","zif",34,25,"Шлейф считывателя"],
 ["antenna","coax",12,-35,"Антенна · чёрный кабель"],["antenna","coax",12,-34,"Антенна · белый кабель"],
 ["flex","zif",-77,-28.21,"Шлейф на левой плате"],["harness","zif",-2,-29.54,"Межплатный шлейф · основная плата"],
 ["lcdFlex","zif",22,-29.56,"Шлейф дисплея"],["lcdFlex","zif",-2.7,-9,"Шлейф сенсора"],
 ["speakerL","socket",-66,-28,"Левый динамик"],["speakerR","socket",66,-28,"Правый динамик"],
 ["board","zif",71,-5,"Шлейф правого стика"],["daughter","zif",-78,5,"Шлейф левого стика"],
 ["daughter","zif",-75,22,"Шлейф громкости"],["daughter","zif",-88,-27,"Шлейф экрана · левая плата"]
].map(([owner,kind,x,y,label])=>({key:[owner,kind,x,y].join("_"),owner,kind,x,y,label}));
export const verbs={
 loosen:"Выкрутить",tighten:"Закрутить",open:"Поднять фиксатор",close:"Опустить фиксатор",
 unclip:"Разомкнуть",clip:"Защёлкнуть",unplug:"Отсоединить",plug:"Подключить",
 out:"Вынуть шлейф",into:"Вставить шлейф",replace:"Взять исправный модуль"
};
const inverse={loosen:"tighten",open:"close",unclip:"clip",unplug:"plug",out:"into",remove:"install"};
const operations=(list,op,tool)=>list.map(pt=>({...pt,op,tool:tool||pt.tool}));

export const fittings=kind=>handhelds[kind]||{screws,locks,sources};
function slideSequence(locks){
 const [left,right,cable]=locks;
 const release=operations([left,right],"open","blade");
 return [...release,...operations([cable],"out","tweezer")];
}
function batches(group,kit){
 const {screws,locks}=kit;
 const owns=point=>group.some(p=>p.id===point.owner);
 const bolts=screws.filter(owns),ports=locks.filter(owns);
 const fasten=operations(bolts,"loosen");
 const zif=ports.filter(p=>p.kind==="zif");
 const leads=ports.filter(p=>["socket","coax"].includes(p.kind)).map(p=>({...p,op:"unplug",tool:p.owner.startsWith("speaker")?"tweezer":"blade"}));
 const clips=operations(ports.filter(p=>p.kind==="clip"),"unclip","pick");
 const stages=zif[0]?.sliding?slideSequence(zif).map(a=>[a]):
  [operations(zif,"open","blade"),operations(zif,"out","tweezer")];
 if(group[0].id==="slot")stages.splice(1,0,fasten);
 else if(group[0].id==="antenna")stages.push(...leads.map(a=>[a]));
 else stages.push(leads,fasten);
 stages.push(clips,group.map(p=>({kind:"piece",key:p.id,owner:p.id,op:"remove"})));
 return stages.filter(stage=>stage.length);
}

export function servicePlan(plan,assembly,target){
 const kit=fittings(plan.kind);
 const repair=plan.pieces.find(p=>p.members.includes(target));
 const source=plan.assembly?[...plan.groups].reverse():plan.groups;
 const groups=repair?source.slice(0,source.findIndex(g=>g.includes(repair))+1):source;
 const steps=groups.map(group=>{
  const members=group.includes(repair)?[repair]:group;
  return {stage:group[0].stage,assembly:false,batches:batches(members,kit)};
 });
 const reverse=[...steps].reverse().map(step=>{
  const batches=[...step.batches].reverse().map(batch=>batch.map(a=>({...a,op:inverse[a.op]})));
  // Leave the battery unplugged until the interconnect is seated and latched.
  if(batches[0][0].owner==="harness"){
   const plug=batches.findIndex(b=>b[0].op==="plug");
   if(plug>=0)batches.push(...batches.splice(plug,1));
  }
  return {stage:step.stage,assembly:true,batches};
 });
 const passes=repair?[...steps,{assembly:false,stage:-1,batches:[[
  {kind:"exchange",key:"replace",owner:repair.id,op:"replace",tool:"hand"}
 ] ]},...reverse]:assembly?reverse:steps;
 const timeline=passes.flatMap((step,i)=>step.batches.map(batch=>({batch,assembly:step.assembly,stage:i})));
 const total=timeline.reduce((n,b)=>n+b.batch.length,0);
 return {kit,timeline,total,repair,initial:assembly&&!repair,groups:passes.length,pieces:plan.pieces};
}

// Practice one joint in both directions, independently of the console.
export function jointDrill(kind,model){
 const {screws,locks}=fittings(model);
 if(kind==="zif"&&locks[0].sliding){
  const forward=slideSequence(locks);
  return [...forward,...[...forward].reverse().map(a=>({...a,op:inverse[a.op]}))];
 }
 const point=kind==="screw"?screws[0]:locks.find(p=>p.kind===kind);
 const sequence={
  zif:[["open","blade"],["out","tweezer"],["into","tweezer"],["close","blade"]],
  socket:[["unplug","blade"],["plug","blade"]],coax:[["unplug","blade"],["plug","blade"]],
  clip:[["unclip","pick"],["clip","pick"]],screw:[["loosen",point.tool],["tighten",point.tool]]
 }[kind];
 return sequence.map(([op,tool])=>({...point,op,tool,label:kind==="screw"?"Винт крышки":point.label}));
}

export function serviceSession(course,saved){
 const {locks,screws}=course.kit;
 const byId=new Map(course.pieces.map(p=>[p.id,p]));
 const history=[],loose=new Map(),turns=new Map(),secured=new Set(),fixed=new Set();
 const difficulties={},opened=new Set(),pulled=new Set();
 let index=0,waiting=[],mistakes=0,elapsed=0;
 function current(){return course.timeline[index]}
 function reset(){
  index=0;history.length=0;secured.clear();fixed.clear();opened.clear();pulled.clear();
  if(course.initial)for(const l of locks)if(l.kind==="zif"){
   if(!l.sliding||l.tab)opened.add(l.key);
   if(!l.sliding||!l.tab)pulled.add(l.key);
  }
  if(!course.initial){
   for(const p of course.pieces)fixed.add(p.id);
   for(const s of screws)secured.add(s.key);
  }
  waiting=[...current().batch];
 }
 function accept(key){
  const i=waiting.findIndex(a=>a.key===key);
  if(i<0)return false;
  const {kind,owner}=waiting[i],assembly=current().assembly;
  if(kind==="piece"){
   if(assembly)fixed.add(owner);else fixed.delete(owner);
   loose.delete(owner);turns.delete(owner);
  }
  if(kind==="zif"){
   const {op}=waiting[i];
   if(op==="open")opened.add(key);
   if(op==="close")opened.delete(key);
   if(op==="out")pulled.add(key);
   if(op==="into")pulled.delete(key);
  }
  if(kind==="screw"){
   if(assembly)secured.add(key);else secured.delete(key);
  }
  history.push(key);waiting.splice(i,1);
  if(!waiting.length){index++;waiting=[...(current()?.batch||[])]}
  return true;
 }
 function fail(type){
  mistakes++;difficulties[type]=(difficulties[type]||0)+1;return type;
 }
 reset();
 if(Array.isArray(saved?.history)){
  for(const key of saved.history)if(!accept(key))break;
  for(const id of byId.keys())if(!fixed.has(id)){
   const a=saved.loose?.[id],r=saved.turns?.[id];
   if(Array.isArray(a)&&a.length===2&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<32))loose.set(id,a);
   if([1,2,3].includes(r))turns.set(id,r);
  }
  if(Number.isFinite(saved.elapsed)&&saved.elapsed>=0)elapsed=saved.elapsed;
  for(const code of ["order","rotation","position","locked","driver","length","action"]){
   const count=saved.difficulties?.[code];
   if(Number.isSafeInteger(count)&&count>0){mistakes+=count;difficulties[code]=count}
  }
 }
 function drop(id,area,hit,xy){
  if(!byId.has(id))return "missing";
  const seated=fixed.has(id),assembly=current()?.assembly;
  if(!seated&&area==="mat"){loose.set(id,xy);return "move"}
  if(!seated&&area==="tray"){loose.delete(id);return "return"}
  if(!waiting.length||seated&&area==="body")return "stay";
  if(waiting[0].kind!=="piece")return fail("locked");
  if(!waiting.some(a=>a.owner===id))return fail("order");
  if(assembly&&turns.get(id))return fail("rotation");
  if(!hit)return fail("position");
  accept(id);return "ok";
 }
 function check(key,tool,op,length){
  const item=waiting.find(a=>a.key===key);
  if(!item||item.kind==="piece")return fail("order");
  if(tool!==item.tool)return fail("driver");
  if(item.op!==op)return fail("action");
  if(op==="tighten"&&item.length!==length)return fail("length");
  return "ok";
 }
 function work(key,tool,op,length){
  const result=check(key,tool,op,length);
  if(result==="ok")accept(key);
  return result;
 }
 function undo(){
  if(!history.length)return;
  const list=history.slice(0,-1);
  const oldLoose=new Map(loose),oldTurns=new Map(turns);
  reset();list.forEach(accept);
  loose.clear();turns.clear();
  for(const [id,xy] of oldLoose)if(!fixed.has(id))loose.set(id,xy);
  for(const [id,r] of oldTurns)if(!fixed.has(id))turns.set(id,r);
 }
 return {
  work,check,drop,undo,secured,opened,pulled,loose,turns,course,difficulties,
  get moves(){return history.length},
  get completed(){return current()?.stage??course.groups},
  get assembly(){return current()?.assembly??(!!course.repair||course.initial)},
  get actions(){return waiting[0]?.kind==="piece"?[]:waiting},
  get mistakes(){return mistakes},
  get elapsed(){return elapsed},
  attached:id=>fixed.has(id),
  next:()=>waiting.filter(a=>a.kind==="piece").map(a=>byId.get(a.owner)),
  tick(dt){if(waiting.length)elapsed+=dt},
  rotate(id){if(byId.has(id)&&!fixed.has(id))turns.set(id,((turns.get(id)||0)+1)%4)},
  snapshot(){return {history:[...history],loose:Object.fromEntries(loose),turns:Object.fromEntries(turns),difficulties:{...difficulties},elapsed}}
 };
}
