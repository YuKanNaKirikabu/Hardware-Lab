import {$,$$,icon,esc,modesLink} from "./common.js";
import {makeInspection} from "./inspection.js";
import {tools,screws,sources} from "./service-map.js";
import {verbs,servicePlan} from "./service.js";

const mm=n=>String(n).replace(".",",")+" мм";
const outcomes={driver:"Инструмент не подходит. Проверьте профиль и размер.",length:"Длина не соответствует этому гнезду. Винт остался в лотке.",action:"Неверное движение. Проверьте текущее положение крепления.",locked:"Сначала освободите или закрепите узел.",order:"Нарушена последовательность действий.",rotation:"Деталь развёрнута.",position:"Посадочное место не совпадает."};
const stats={driver:"Инструмент",length:"Длина винта",action:"Движение",locked:"Крепление",order:"Порядок",rotation:"Поворот",position:"Положение"};
const names={screw:"Винт",clip:"Защёлка",zif:"Разъём ZIF",coax:"Коаксиал",socket:"Разъём",exchange:"Контрольная замена"};
const options={screw:["loosen","tighten"],clip:["unclip","clip"],zif:["open","close","out","into"],socket:["unplug","plug"],coax:["unplug","plug"],exchange:["replace"]};
const bins=[...new Set(screws.map(s=>s.length))].sort((a,b)=>a-b);

export function serviceControls({bench,entries,d,plan,guided,get,changed,begin,place}){
 const mat=$(".work-mat",bench);
 mat.insertAdjacentHTML("beforeend",'<div class="service-marks"></div>');
 const layer=$(".service-marks",mat);
 bench.insertAdjacentHTML("beforeend",'<dialog class="inspection"><header><div><small></small><h3></h3></div><button class="iconbtn" data-dismiss aria-label="Закрыть">'+icon("close")+'</button></header>'+
 '<div class="inspection-body"><div class="close-up"><canvas aria-label="Объёмная модель крепления"></canvas><span>Потяните для вращения</span></div><div class="controls"></div></div></dialog>');
 const dlg=$(".inspection",bench),panel=$(".controls",dlg),canvas=$("canvas",dlg);
 const count=length=>screws.filter(s=>!get().secured.has(s.key)&&s.length===length).length;
 let scope=null,focus=null,driver=null,length=null,busy=false;
 const pins=new Map(),meshes=new Map();
 for(const entry of entries.values())entry.pivot.traverse(m=>{
  if(m.isMesh&&m.material?.name?.startsWith("bolt_"))meshes.set(m.material.name,m);
 });
 const title=a=>a.label||entries.get(a.owner).name;
 const badge=a=>a.kind==="screw"?(a.side===1?"Верхняя грань":a.side===-1?"Нижняя грань":title(a))+" · № "+a.key.split("_").at(-1):title(a);
 function close(){
  if(!busy)dlg.close();
 }
 $("[data-dismiss]",dlg).onclick=close;
 dlg.oncancel=e=>{if(busy)e.preventDefault()};
 dlg.onclose=()=>{focus=null};
 function openPanel(heading,sub,preview){
  $("h3",dlg).textContent=heading;$("small",dlg).textContent=sub;
  dlg.classList.toggle("tray-only",!preview);
  if(!dlg.open)dlg.showModal();
 }
 function instruction(a){
  const help=a.tool==="hand"?"":" · "+tools[a.tool]+(a.op==="tighten"?" · "+mm(a.length):"");
  return verbs[a.op]+help;
 }
 function tray(interactive){
  return '<div class="lengths">'+bins.map(n=>{
   const qty=count(n);
   return '<button class="bin" data-mm="'+n+'" aria-pressed="'+(interactive&&length===n)+'" '+(!interactive||!qty?"disabled":"")+
    '><i style="--size:'+Math.round(n*4.8)+'px"></i><b>'+mm(n)+'</b><span>× '+qty+'</span></button>';
  }).join("")+'</div>';
 }
 function jobs(){
  const s=get(),base=modesLink(d.slug,"steps")+"?direction=disassembly&mode=service";
  openPanel("Замена модуля","Разборка · замена · сборка",false);
  const items=new Map();
  for(const f of d.faults){
   const part=s.course.pieces.find(p=>p.members.includes(f.part));
   if(!part)continue;
   if(!items.has(part.id)){
    const course=servicePlan(plan,false,part.id);
    items.set(part.id,{...part,count:course.total,labels:new Set()});
   }
   if(part.id!==f.part)items.get(part.id).labels.add(d.parts.find(p=>p.id===f.part)?.name||f.part);
  }
  panel.innerHTML='<p>Выберите модуль. Пройдите разборку до него, возьмите исправную деталь и соберите консоль. Припаянные компоненты меняются вместе с платой.</p>'+
   '<div class="service-jobs">'+[...items.values()].sort((a,b)=>a.count-b.count).map(p=>{
    const supplementary=p.labels.size?" · "+[...p.labels].join(", "):"";
    const source=p.id;
    return '<a href="'+base+'&repair='+encodeURIComponent(source)+(guided?"":"&guide=off")+'"><span>'+esc(p.name+supplementary)+'</span><b>'+p.count+' оп.</b></a>';
   }).join("")+'</div>';
  for(const a of $$("a",panel))a.onclick=close;
 }
 function report(){
  const s=get(),errors=Object.entries(s.difficulties);
  openPanel("Лоток крепежа","Снято · "+(screws.length-s.secured.size)+" из "+screws.length,false);
  panel.innerHTML=tray(false)+'<h4>Разбор ошибок</h4><div class="attempts">'+
   (errors.length?errors.map(([kind,n])=>'<span>'+stats[kind]+' · '+n+'</span>').join(""):"Ошибок пока нет")+'</div>'+
   '<p>По типу и длине крепёж подобран для учебной модели. Координаты отверстий и распределение винтов разной длины приблизительные.</p>'+
   '<div class="guide-refs">'+sources.map(([label,href])=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+label+' ↗</a>').join("")+'</div>';
 }
 function open(a){
  if(busy||!get().actions.includes(a))return;
  begin();focus=a;
  const swap=a.kind==="exchange",insert=a.op==="tighten";
  openPanel(badge(a),names[a.kind]+(a.kind==="screw"&&a.op==="loosen"&&guided?" · "+mm(a.length):""),!swap);
  if(!swap){
   if(!scope)scope=makeInspection(canvas);
   scope.show(a);
  }
  if(insert&&length&&!count(length))length=null;
  panel.innerHTML=(swap?'<p>Снятый модуль отправится на проверку. На его место в лотке попадёт исправный модуль. Соберите устройство обратно.</p>':
   '<h4>Инструмент</h4><div class="service-tools">'+Object.entries(tools).map(([id,t])=>
    '<button data-tool="'+id+'" aria-pressed="'+(driver===id)+'">'+t+'</button>').join("")+'</div>')+
   (insert?'<h4>Длина винта</h4>'+tray(true):"")+
   '<h4>Действие</h4><div class="service-actions">'+options[a.kind].map(op=>
    '<button class="btn" data-op="'+op+'">'+(op==="loosen"?"↶ ":op==="tighten"?"↷ ":"")+verbs[op]+'</button>').join("")+
   '</div><p class="work-message" role="status">'+(guided||swap?instruction(a):"Выберите инструмент и действие.")+'</p>';
  const message=$(".work-message",panel);
  const mark=(attr,b)=>$$("["+attr+"]",panel).forEach(item=>item.setAttribute("aria-pressed",item===b));
  for(const btn of $$("[data-tool]",panel))btn.onclick=()=>{driver=btn.dataset.tool;mark("data-tool",btn)};
  for(const btn of $$("[data-mm]",panel))btn.onclick=()=>{length=Number(btn.dataset.mm);mark("data-mm",btn)};
  for(const btn of $$("[data-op]",panel))btn.onclick=()=>{
   if(busy||a!==focus)return;
   if(!swap&&!driver){message.textContent="Выберите инструмент.";return}
   if(insert&&!length){message.textContent="Выберите винт из лотка.";return}
   const result=get().work(a.key,swap?"hand":driver,btn.dataset.op,length);
   if(result!=="ok"){
    message.textContent=outcomes[result];message.classList.add("incorrect");changed(false,outcomes[result]);return;
   }
   busy=true;
   $$("button",panel).forEach(b=>b.disabled=true);
   message.classList.remove("incorrect");message.textContent=swap?"Модуль заменён.":"Готово";
   changed(true);
   const finish=()=>{busy=false;dlg.close()};
   if(swap)finish();else scope.animate(finish);
  };
 }
 function align(){
  for(const {a,b} of pins.values()){
   if(a.kind==="exchange"){
    const v=entries.get(a.owner).pivot.position;place(b,v.x,v.y,0,0,v.z);
   }else place(b,-a.x/28,a.y/28,0,0,-(a.z??-2)/28);
  }
 }
 function update(){
  const s=get(),active=s.actions;
  for(const [key,m] of meshes)m.visible=s.secured.has(key);
  for(const [key,{a,b}] of pins)if(!active.includes(a)){b.remove();pins.delete(key)}
  for(const a of active){
   if(pins.has(a.key))continue;
   const b=document.createElement("button");
   b.className="service-pin "+a.kind;
   b.dataset.joint=a.key;
   b.setAttribute("aria-label",names[a.kind]+" · "+badge(a));
   b.title=badge(a);
   b.innerHTML='<span>'+(a.kind==="exchange"?"⇄":a.kind==="screw"?a.key.split("_").at(-1):a.kind==="clip"?"◇":"▤")+'</span>';
   b.onclick=()=>open(a);
   pins.set(a.key,{a,b});layer.append(b);
  }
  align();
  const first=active[0];
  const job=s.course.repair;
  const bar=$(".service-status",bench);
  bar.classList.toggle("engaged",!!first);
  const jobName=job?job.label+" · ":"";
  $("[data-bin]",bar).textContent="Лоток · "+(screws.length-s.secured.size)+" / "+screws.length;
  $("[data-joint]",bar).hidden=!first||!guided;
  $("span",bar).textContent=jobName+(first?names[first.kind]+" · осталось "+active.length:s.moves===s.course.total?"Работа завершена":s.assembly?"Установка":"Снятие");
 }
 function caption(){
  const s=get(),a=s.actions[0];
  if(a)return {
   heading:guided?badge(a):names[a.kind],
   note:guided?instruction(a)+". Нажмите на метку.":"Осмотрите крепление и выберите действие."
  };
  if(!s.next().length)return {heading:s.course.repair?"Замена и сборка завершены":s.assembly?"Консоль собрана":"Консоль разобрана"};
  const item=s.next()[0];
  return {heading:guided?(s.assembly?"Установите ":"Снимите ")+item.name.toLocaleLowerCase("ru"):(s.assembly?"Сборка по памяти":"Разборка по памяти"),
   note:guided?(s.assembly?"Совместите деталь с контуром на корпусе.":"Переместите модуль с корпуса в лоток."):"Переместите следующий модуль."};
 }
 $(".work-foot",bench).insertAdjacentHTML("afterbegin",'<div class="service-status"><span></span><button class="btn" data-joint hidden>Крепление</button><button class="btn" data-bin>Лоток</button><button class="btn" data-jobs>Заменить узел</button></div>');
 $("[data-jobs]",bench).onclick=jobs;
 $("[data-bin]",bench).onclick=report;
 $(".service-status [data-joint]",bench).onclick=()=>open(get().actions[0]);
 return {align,update,caption,dispose(){scope?.dispose();if(dlg.open)dlg.close();dlg.remove()}};
}
