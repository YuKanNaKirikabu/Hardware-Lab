import {$,$$,icon,esc,modesLink} from "./common.js";
import {driverStation} from "./driver.js";
import {makeInspection} from "./inspection.js";
import {tools,sizeLabel} from "./service-map.js";
import {verbs,servicePlan,jointDrill} from "./service.js";

const outcomes={driver:"Инструмент не подходит. Проверьте профиль и размер.",length:"Винт не подходит к этому гнезду. Винт остался в лотке.",action:"Неверное движение. Проверьте текущее положение крепления.",locked:"Сначала освободите или закрепите узел.",order:"Нарушена последовательность действий.",rotation:"Деталь развёрнута.",position:"Посадочное место не совпадает."};
const stats={driver:"Инструмент",length:"Длина винта",action:"Движение",locked:"Крепление",order:"Порядок",rotation:"Поворот",position:"Положение"};
const names={screw:"Винт",clip:"Защёлка",zif:"Разъём ZIF",coax:"Коаксиал",socket:"Разъём",exchange:"Контрольная замена"};
const options={clip:["unclip","clip"],zif:["open","close","out","into"],socket:["unplug","plug"],coax:["unplug","plug"],exchange:["replace"]};


export function serviceControls({bench,entries,d,plan,guided,get,changed,begin,place,scene,camera,orbit,draw}){
 const {screws,sources,locks}=get().course.kit;
 const bins=[...new Set(screws.map(s=>s.length))].sort((a,b)=>a-b);
 const mm=n=>sizeLabel(screws.find(s=>s.length===n));
 const mat=$(".work-mat",bench);
 mat.insertAdjacentHTML("beforeend",'<div class="service-marks"></div>');
 const layer=$(".service-marks",mat);
 const station=driverStation({mat,scene,camera,orbit,entries,draw,attached:id=>get().attached(id)});
 bench.insertAdjacentHTML("beforeend",'<dialog class="inspection"><header><div><small></small><h3></h3></div><button class="iconbtn" data-dismiss aria-label="Закрыть">'+icon("close")+'</button></header>'+
 '<div class="inspection-body"><div class="close-up"><canvas aria-label="Объёмная модель крепления"></canvas><span>ЛКМ — действие · ПКМ — вид · колесо — масштаб</span></div><div class="controls"></div></div></dialog>');
 const dlg=$(".inspection",bench),panel=$(".controls",dlg),canvas=$("canvas",dlg);
 const count=length=>screws.filter(s=>!get().secured.has(s.key)&&s.length===length).length;
 let scope=null,focus=null,driver=null,busy=false,independent=false;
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
 dlg.onclose=()=>{if(!dlg.open){focus=null;panel.replaceChildren()}};
 function openPanel(heading,sub,preview){
  independent=true;
  $("h3",dlg).textContent=heading;$("small",dlg).textContent=sub;
  dlg.classList.toggle("tray-only",!preview);
  if(!dlg.open)dlg.showModal();
 }
 function movementName(a,op){
  if(a.sliding&&a.tab)return op==="open"?"Выдвинуть язычок":"Задвинуть язычок";
  return verbs[op];
 }
 function instruction(a){
  const help=a.tool==="hand"?"":" · "+tools[a.tool]+(a.op==="tighten"?" · "+mm(a.length):"");
  return movementName(a,a.op)+help;
 }
 function tray(){
  return '<div class="lengths">'+bins.map(n=>
   '<button class="bin" disabled><i style="--size:'+Math.round(n*4.8)+'px"></i><b>'+mm(n)+'</b><span>× '+count(n)+'</span></button>').join("")+'</div>';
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
  panel.innerHTML=tray()+'<h4>Разбор ошибок</h4><div class="attempts">'+
   (errors.length?errors.map(([kind,n])=>'<span>'+stats[kind]+' · '+n+'</span>').join(""):"Ошибок пока нет")+'</div>'+
   '<p>'+(plan.kind==="cgb"?"Винты отмечены по узлу. Длина стержня в 3D условная.":"Координаты отверстий и распределение винтов разной длины приблизительные.")+'</p>'+
   '<div class="guide-refs">'+sources.map(([label,href])=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+label+' ↗</a>').join("")+'</div>';
 }
 const drillNames=locks[0].sliding?{zif:"Шлейф и два язычка",screw:"Винт и отвёртка"}:{zif:"Шлейф и фиксатор ZIF",screw:"Винт и отвёртка",coax:"Антенный кабель",socket:"Разъём питания",clip:"Защёлка крышки"};
 function drills(result){
  openPanel("Работа с креплениями","Отдельная тренировка",false);
  panel.innerHTML=(result?'<p class="work-message">'+esc(result)+'</p>':"")+
   '<p>Отсоедините и верните крепление. Эта тренировка не меняет состояние консоли.</p><div class="joint-list">'+
   Object.keys(drillNames).map(kind=>'<button class="btn" data-drill="'+kind+'">'+drillNames[kind]+'</button>').join("")+'</div>';
  for(const btn of $$("[data-drill]",panel))btn.onclick=()=>practice(btn.dataset.drill);
 }
 function practice(kind){
  if(!Object.hasOwn(drillNames,kind)||busy)return;
  const sequence=jointDrill(kind,plan.kind);
  open(sequence[0],{sequence,n:0,errors:0});
 }
 const hints={
  open:"Поднимите тёмный фиксатор за свободный край. Лента остаётся на месте.",
  out:"Потяните оранжевый шлейф вдоль платы, от разъёма. Фиксатор открыт.",
  into:"Задвиньте ленту ровно в паз. Ориентируйтесь по белой полоске.",
  close:"Прижмите тёмный фиксатор к шлейфу. Лента остаётся в пазу.",
  plug:"Совместите половины разъёма и прижмите штекер к плате.",
  unplug:"Приподнимите штекер перпендикулярно плате. Беритесь за корпус разъёма.",
  unclip:"Отведите верхнюю кромку корпуса, пока зацеп не освободится.",
  clip:"Опустите кромку до совмещения зацепа с пазом."
 };
 function open(a,drill=null){
  if(busy||(!drill&&!get().actions.includes(a)))return;
  if(!drill)begin();
  focus=a;
  const swap=a.kind==="exchange",help=guided||!!drill;
  const step=drill?"Практика "+(drill.n+1)+" / "+drill.sequence.length+" · ":"";
  if(a.kind==="screw"){
   if(dlg.open)dlg.close();
   station.open({a,drill,head:meshes.get(a.key),label:step+badge(a),help,
    choices:drill?[[a.length,1]]:bins.map(n=>[n,count(n),mm(n)]).filter(([,n])=>n),
    check(op,length){
     if(drill){if(op===a.op)return;drill.errors++;return outcomes.action}
     const error=get().check(a.key,a.tool,op,length);
     if(error!=="ok"){changed(false,outcomes[error]);return outcomes[error]}
    },
    done(length){
     if(drill){
      const next=drill.sequence[++drill.n];
      if(next)open(next,drill);
      else drills("Готово · "+drillNames[a.kind]+" · ошибок "+drill.errors);
      return;
     }
     const result=get().work(a.key,a.tool,a.op,length);
     changed(result==="ok",outcomes[result]);
    }
   });
   return;
  }
  openPanel(badge(a),step+names[a.kind],!swap);
  independent=!!drill;
  const ops=a.sliding?(a.tab?["open","close"]:["out","into"]):options[a.kind];
  const methods=ops.map(op=>
   '<button class="btn" data-op="'+op+'">'+movementName(a,op)+'</button>').join("");
  panel.innerHTML=swap?
   '<p>Снятый модуль отправится на проверку. На его место в лотке попадёт исправный модуль. Соберите устройство обратно.</p><div class="service-actions">'+methods+'</div>':
   '<h4>Инструмент</h4><div class="service-tools">'+Object.entries(tools).filter(([id])=>["pick","blade","tweezer"].includes(id)).map(([id,t])=>
    '<button data-tool="'+id+'" aria-pressed="'+(driver===id)+'">'+t+'</button>').join("")+'</div>'+
   '<div class="gesture-info"><strong>'+(help?instruction(a):"Ручная операция")+'</strong><p>'+
   (help?(a.sliding&&a.tab?(a.op==="open"?"Сдвиньте язычок параллельно плате к шлейфу. Не поддевайте его вверх.":"Верните язычок к корпусу разъёма, удерживая ленту ровно."):hints[a.op]):"Выберите инструмент и переместите крепление в нужную сторону.")+'</p>'+
   '<div class="gesture-track"><i></i></div></div>'+
   '<details class="alt-actions"><summary>Управление кнопками</summary><div class="service-actions">'+methods+'</div></details>';
  panel.insertAdjacentHTML("beforeend",'<p class="work-message" role="status"></p>');
  const message=$(".work-message",panel);
  const mark=(attr,b)=>{
   $$("["+attr+"]",panel).forEach(item=>item.setAttribute("aria-pressed",item===b));
   message.classList.remove("incorrect");message.textContent="";
  };
  for(const btn of $$("[data-tool]",panel))btn.onclick=()=>{driver=btn.dataset.tool;mark("data-tool",btn)};
  function validate(op,commit){
   if(busy||focus!==a)return false;
   if(!swap&&!driver){message.textContent="Выберите инструмент.";return false}
   const tool=swap?"hand":driver;
   const result=drill?(tool!==a.tool?"driver":a.op!==op?"action":"ok"):
    get()[commit?"work":"check"](a.key,tool,op);
   if(result==="ok"){message.classList.remove("incorrect");message.textContent="";return true}
   message.textContent=outcomes[result];message.classList.add("incorrect");
   if(drill)drill.errors++;else changed(false,outcomes[result]);
   return false;
  }
  function apply(op){
   if(!validate(op,true))return;
   busy=true;
   $$("button",panel).forEach(b=>b.disabled=true);
   message.textContent=swap?"Модуль заменён.":"Готово";
   if(!drill)changed(true);
   const finish=()=>{
    busy=false;
    if(!drill){dlg.close();return}
    const next=drill.sequence[++drill.n];
    if(next)open(next,drill);
    else drills("Готово · "+drillNames[a.kind]+" · ошибок "+drill.errors);
   };
   if(swap)finish();else scope.animate(finish);
  }
  for(const btn of $$("[data-op]",panel))btn.onclick=()=>apply(btn.dataset.op);
  if(!swap){
   if(!scope)scope=makeInspection(canvas);
   const meter=$(".gesture-track i",panel);
   scope.show(a,{guided:help,
    check:()=>validate(a.op,false),reject:()=>validate("",false),
    progress:t=>{meter.style.width=t*100+"%"},
    finish:()=>apply(a.op)
   });
  }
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
  for(const [key,m] of meshes)if(key!==station.keyId)m.visible=s.secured.has(key);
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
 $(".work-foot",bench).insertAdjacentHTML("afterbegin",'<div class="service-status"><span></span><button class="btn" data-joint hidden>Крепление</button><button class="btn" data-bin>Лоток</button><button class="btn" data-jobs>Заменить узел</button><button class="btn" data-drills>Тренажёр</button></div>');
 $("[data-jobs]",bench).onclick=jobs;
 $("[data-drills]",bench).onclick=()=>drills();
 $("[data-bin]",bench).onclick=report;
 $(".service-status [data-joint]",bench).onclick=()=>open(get().actions[0]);
 return {align,update,caption,practice,key:station.key,paused:()=>station.training||dlg.open&&independent,dispose(){station.dispose();scope?.dispose();if(dlg.open)dlg.close();dlg.remove()}};
}
