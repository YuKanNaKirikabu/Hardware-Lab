// The training unit is a removable module. A soldered IC is inspectable but
// stays with its PCB. Members of each independent group may be moved in any order.
const independent=new Set(["leftStick","leftEncoder","leftShoulder","speakerL","flex"]);
const handheldLabels={buttons:"A",keyB:"B",padAB:"Контакты A/B",padD:"Контакты D",aaTop:"AA верх",aaBottom:"AA низ",
 railL:"Боковина L",railR:"Боковина R",door:"Отсек",switchCap:"Ползунок",leftShoulder:"L",rightShoulder:"R",board:"Плата",shell:"Панель"};
const gameBoyLoose=new Set(["aaTop","leftShoulder","railL","padD","buttons"]);
export const modelKind=d=>d.model.match(/-(hdh|agb|cgb)\.glb$/)?.[1];
const compact={
 shell:"Крышка",shield:"Экран платы",harness:"Питание",heatpipe:"Теплотрубка",duct:"Вентилятор",slot:"Картридж",antenna:"Антенна",
 flex:"Шлейф плат",lcdFlex:"Шлейф ЖК",power:"Батарея",speakerL:"Динамик L",speakerR:"Динамик R",leftShoulder:"L / ZL",rightShoulder:"R / ZR",
 board:"Плата",daughter:"Плата L",leftEncoder:"Механизм L",rightEncoder:"Механизм R",pads:"Мембраны",chassis:"Рамка",
 leftStick:"Стик L",rightStick:"Стик R",dpad:"Крестовина",buttons:"A",keyB:"B",keyX:"X",keyY:"Y",menu:"Системные",touch:"Сенсор",screen:"Дисплей"
};
export function planFor(device,assembly){
 const kind=modelKind(device),lite=kind==="hdh",gb=kind==="agb"||kind==="cgb";
 const labels=lite?compact:gb?handheldLabels:{};
 const steps=assembly?[...device.steps].reverse():device.steps;
 const parts=new Map(device.parts.map(p=>[p.id,p]));
 const used=new Set();
 const groups=steps.map((step,stage)=>{
  const ids=[step.part,...step.also];
  return ((lite?independent.has(step.part):gb&&gameBoyLoose.has(step.part))?ids.map(id=>[id]):[ids]).map(members=>{
   const id=members[0],name=parts.get(id).name;
   for(const key of members){
    if(used.has(key))throw new Error("Повтор детали на столе");
    used.add(key);
   }
   return {id,members,stage,name,label:labels[id]||name,action:step[assembly?"install":"remove"]};
  });
 });
 const base=device.parts.filter(p=>!used.has(p.id)).map(p=>p.id);
 // A stable order avoids imposing a solution by the position of the trays.
 const order=["shell","shield","board","power","duct","heatpipe","slot","daughter","antenna","harness","flex",
 "chassis","screen","touch","pads","lcdFlex","menu","leftShoulder","rightShoulder","speakerL","speakerR","dpad",
 "leftStick","rightStick","leftEncoder","rightEncoder","keyX","buttons","keyY","keyB"];
 const pieces=groups.flat().sort((a,b)=>lite?order.indexOf(a.id)-order.indexOf(b.id):a.id.localeCompare(b.id));
 return {assembly,groups,base,pieces,lite,kind};
}

export function sessionFor(plan,saved={}){
 const byId=new Map(plan.pieces.map(p=>[p.id,p]));
 const history=[],done=new Set(),loose=new Map(),turns=new Map();
 let mistakes=0,elapsed=0;
 function current(){return plan.groups.findIndex(group=>group.some(p=>!done.has(p.id)))}
 function next(){return (plan.groups[current()]||[]).filter(p=>!done.has(p.id))}
 function install(id){
  if(!next().some(p=>p.id===id))return false;
  done.add(id);history.push(id);loose.delete(id);turns.delete(id);
  return true;
 }
 function attached(id){return plan.assembly===done.has(id)}
 if(Array.isArray(saved?.history)){
  for(const id of saved.history)if(!install(id))break;
  for(const id of byId.keys())if(!attached(id)){
   const xy=saved.loose?.[id],r=saved.turns?.[id];
   if(Array.isArray(xy)&&xy.length===2&&xy.every(n=>Number.isFinite(n)&&Math.abs(n)<=32))loose.set(id,xy);
   if([1,2,3].includes(r))turns.set(id,r);
  }
  if(Number.isSafeInteger(saved.mistakes)&&saved.mistakes>=0)mistakes=saved.mistakes;
  if(Number.isFinite(saved.elapsed)&&saved.elapsed>=0)elapsed=saved.elapsed;
 }
 function drop(id,area,hit,xy){
  if(!byId.has(id))return "missing";
  const fixed=attached(id);
  if(!fixed&&area==="mat"){loose.set(id,xy);return "move"}
  if(!fixed&&area==="tray"){loose.delete(id);return "return"}
  if(fixed&&(area==="body"||plan.assembly))return "stay";
  if(!fixed&&!plan.assembly)return "stay";
  let error;
  if(!next().some(p=>p.id===id))error="order";
  else if(plan.assembly&&turns.get(id))error="rotation";
  else if(!hit)error="position";
  if(error){mistakes++;return error}
  install(id);return "ok";
 }
 return {
  done,next,attached,drop,loose,turns,
  get completed(){return current()<0?plan.groups.length:current()},
  get mistakes(){return mistakes},
  get elapsed(){return elapsed},
  tick(delta){if(next().length)elapsed+=delta},
  rotate(id){if(byId.has(id)&&!attached(id))turns.set(id,((turns.get(id)||0)+1)%4)},
  undo(){const id=history.pop();if(id){done.delete(id);loose.delete(id);turns.delete(id)}return id},
  snapshot(){return {history,loose:Object.fromEntries(loose),turns:Object.fromEntries(turns),mistakes,elapsed}}
 };
}

// Orthographic table in the same coordinates as the model. Reserve a central
// opening, and use additional rows on portrait phones rather than tiny icons.
export function layoutFor(count,aspect,kind){
 const gap=kind==="cgb"?5.32:kind==="agb"?3.54:4.3;
 const narrow=aspect<1.17,side=!narrow&&count>=20?8:0;
 const rowCount=narrow?Math.ceil(count/6):2;
 const cols=Math.ceil((count-side)/rowCount);
 const width=narrow?10:kind==="cgb"?12:kind==="agb"?14:15.8;
 const cellW=width/cols,cellH=Math.max(1.52,Math.min(2.18,(width/aspect-gap)/rowCount));
 const height=gap+rowCount*cellH;
 const slots=Array.from({length:count},(_,i)=>{
  if(i>=count-side){
   const j=i-count+side,dx=(width/2-4.06)/2;
   return {x:(j<4?-1:1)*(4.06+dx*(.5+j%2)),y:Math.floor(j/2)%2?-1:1,w:dx,h:2};
  }
  const row=Math.floor(i/cols),half=Math.ceil(rowCount/2);
  return {x:-width/2+cellW*(i%cols+.5),y:row<half?gap/2+cellH*(half-row-.5):-gap/2-cellH*(row-half+.5),w:cellW,h:cellH};
 });
 const shift=(rowCount%2)*cellH/2;
 return {slots,width:Math.max(width,height*aspect),height:Math.max(height,width/aspect),shift};
}
