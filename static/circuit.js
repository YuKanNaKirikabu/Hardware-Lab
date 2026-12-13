import {$,$$,esc,option,icon,modesLink} from "./common.js";
import {makePlan,notes} from "./board-plan.js";
import {modelKind} from "./practice.js";
import {makeViewer} from "./viewer.js";

const ink={"Питание":"#d78b41","Данные":"#5092b6","Сигнал":"#9173d1","Механика":"#58ad94","Тепло":"#e97751","Воздух":"#60bcc6"};

export async function mountCircuit(root,d,params){
 const code=modelKind(d),precise=!!code;
 const name=id=>d.parts.find(p=>p.id===id)?.name||id;
 const nodes=new Set(d.connections.flatMap(c=>[c.a,c.b]));
 const main=precise?makePlan(code,name):null,sub=code==="hdh"?makePlan("sub",name):null;
 const planFor=id=>main?.ids.has(id)?main:sub?.ids.has(id)?sub:null;
 const ref=params.get("ref")?.toUpperCase();
 const initial=main?.refs.get(ref)||sub?.refs.get(ref);
 let chosen=initial?.id||(d.parts.some(p=>p.id===params.get("part"))?params.get("part"):precise?"soc":d.connections[0]?.a||d.parts[0].id);
 let plan=planFor(chosen),detail=initial,view,exposed=false;
 root.innerHTML='<section class="case-head"><label>Выбранный узел<select id="net-node">'+d.parts.map(p=>option(p.id,p.name,chosen)).join("")+'</select></label>'+
  (precise?'<button class="btn" id="board-plan">'+(sub?"Основная плата":"План платы")+'</button>':'')+
  (sub?'<button class="btn" id="sub-plan">Дочерняя плата</button>':'')+
  '<button class="btn" id="net-plan">Связи узла</button><a id="open-node" class="btn">'+icon("cube")+' Открыть в 3D</a></section>'+
  '<div class="net-grid"><section class="viewport-panel"><div id="net-map"></div><div class="net-credit"></div></section>'+
  '<section class="viewport-panel"><div class="stage"><div class="stage-name" id="renderstate">Загружаем 3D…</div></div><div class="net-tools">'+
  '<button class="btn" id="focus-net">Приблизить узел</button><button class="btn" id="lands-net" hidden>Площадки</button><button class="btn" id="reset-net">Общий вид</button><button class="btn" id="train-net" hidden>Шлейф</button></div><div class="zif-hint" hidden aria-live="polite"></div></section></div>'+
  '<section class="panel net-list"><h3></h3><p></p><div id="net-links"></div></section>';
 const el=sel=>$(sel,root),host=el("#net-map"),credit=el(".net-credit");
 const button=id=>'<button class="net-node" data-link="'+esc(id)+'">'+esc(name(id))+'</button>';
 function mark(related){
  if(host.dataset.board!==plan.layout.code){
   host.dataset.board=plan.layout.code;
   host.className="layout-pcb";
   host.innerHTML=plan.svg();
   credit.innerHTML='<div class="pcb-controls"><select aria-label="Обозначение на плате" id="pcb-ref"><option value="">Выбрать деталь…</option>'+
    [["J","Разъёмы"],["U","Микросхемы"],["C","Конденсаторы"],["R","Резисторы"]].map(([prefix,label])=>{
     const items=[...plan.refs.values()].filter(p=>p.ref.startsWith(prefix));
     return items.length?'<optgroup label="'+label+'">'+items.map(p=>option(p.ref,p.title)).join("")+'</optgroup>':"";
    }).join("")+'</select><span>Учебная разметка. Выберите деталь на плане или в 3D.</span></div>';
   el("#pcb-ref").onchange=e=>{
    const p=plan.refs.get(e.target.value);
    focus(p?.id||plan.owner,true,p);
   };
  }
  el("#pcb-ref").value=detail?.ref||"";
  for(const node of $$("[data-chip],.active",host)){
   node.classList.toggle("active",!!node.dataset.chip&&node.dataset.chip===chosen&&!detail);
   node.classList.toggle("linked",related.has(node.dataset.chip));
  }
  const frame=el(".pcb-target");
  frame.setAttribute("visibility",detail?"visible":"hidden");
  if(detail){
   el('[data-ref="'+detail.ref+'"]').classList.add("active");
   const {x,y,w,h}=detail.foot;
   for(const [k,v] of Object.entries({x:-x-w/2-.33,y:-y-h/2-.33,width:w+.66,height:h+.66}))frame.setAttribute(k,v);
  }
 }
 function updateScene(){
  if(!view)return;
  const inner=["chassis","pads","leftEncoder","rightEncoder","lcdFlex","flex","harness","padAB","padD","ribbon","aaTop","aaBottom"].includes(chosen);
  const mode=!precise?"exploded":planFor(chosen)?"board":inner?"exploded":chosen==="shield"?"outside":d.parts.find(p=>p.id===chosen)?.internal?"inside":"outside";
  const hidden=plan?["leftEncoder","rightEncoder"]:chosen==="shield"?["shell"]:[];
  if(plan&&plan===main)hidden.push("daughter");
  if(exposed)hidden.push(chosen);
  view.state({mode,chosen:plan?"":chosen,amount:mode==="exploded"?.72:0,hidden,solo:plan&&plan===sub?"daughter":""});
  const hint=el(".zif-hint");
  hint.hidden=detail?.type!=="zif";
  view.trainSocket(detail?.key||"",(step,tip)=>{
   hint.textContent=(step<4?String(step+1)+" / 4 · ":"")+tip;
   hint.classList.toggle("done",step===4);
   el("#train-net").textContent=step===4?"Повторить":"Сначала";
  });
  if(detail)view.focusFootprint(detail,plan.layout.face,exposed);
  else view.setView(plan?"pcb":["shell","shield"].includes(chosen)?"back":"iso",true);
 }
 function focus(id,force=!!plan,part){
  chosen=id;
  plan=force?planFor(id):null;
  detail=plan&&part?.id===id?part:null;
  exposed=false;
  const incident=d.connections.filter(c=>c.a===id||c.b===id);
  const related=new Set(incident.map(c=>c.a===id?c.b:c.a));
  const links=incident.map(c=>'<button class="net-link" data-link="'+esc(id===c.a?c.b:c.a)+'" style="--wire:'+(ink[c.kind]||"#ad9cf2")+'"><small>'+esc(c.kind)+'</small><strong>'+esc(name(c.a))+' → '+esc(name(c.b))+'</strong><span>'+esc(c.label)+'</span></button>').join("");
  el("#net-node").value=id;
  el("#open-node").href=modesLink(d.slug,"viewer")+"?part="+encodeURIComponent(id);
  el(".net-list h3").textContent=detail?.title||name(id);
  const description=d.parts.find(p=>p.id===id).description;
  el(".net-list p").textContent=detail?(detail.major?description+" ":"")+notes[detail.type]:description;
  el("#net-links").innerHTML=detail&&!detail.major?"":links||'<p class="hint">Для этого элемента функциональные связи не заданы.</p>';
  el("#net-plan").setAttribute("aria-pressed",!plan);
  el("#board-plan")?.setAttribute("aria-pressed",plan===main);
  el("#sub-plan")?.setAttribute("aria-pressed",plan===sub);
  el("#train-net").hidden=!(plan&&code==="hdh"&&(!detail||detail.type==="zif"));
  el("#train-net").textContent="Шлейф";
  el("#lands-net").hidden=!detail?.major;
  el("#lands-net").setAttribute("aria-pressed","false");
  el("#lands-net").textContent="Площадки";
  el("#focus-net").textContent=detail?"Приблизить "+detail.ref:"Приблизить узел";
  if(plan)mark(related);
  else{
   delete host.dataset.board;
   host.className="logic-net";
   const lane=(incoming)=>'<div class="net-lane">'+incident.filter(c=>incoming?c.b===id:c.a===id).map(c=>
    '<div style="--wire:'+(ink[c.kind]||"#9f89ec")+'">'+button(incoming?c.a:c.b)+'<small>'+esc(c.kind)+'</small></div>').join("")+'</div>';
   host.innerHTML=incident.length?lane(true)+'<div class="hub">'+esc(name(id))+'</div>'+lane(false):
    '<div class="net-lane">'+[...nodes].map(button).join("")+'</div>';
   el(".net-credit").textContent=incident.length?"Функциональные связи. Выберите соседний узел, чтобы пройти дальше по цепи.":"Выберите узел со связями.";
  }
  $$("[data-link]",root).forEach(b=>b.onclick=()=>focus(b.dataset.link));
  updateScene();
 }
 function pick(e){
  const node=e.target.closest("[data-chip],[data-ref]");
  if(!node||!plan)return;
  e.preventDefault();
  const part=plan.refs.get(node.dataset.ref);
  focus(part?.id||node.dataset.chip,true,part);
 }
 host.onclick=pick;
 host.onkeydown=e=>{if(e.key==="Enter"||e.key===" ")pick(e)};
 el("#net-node").onchange=e=>focus(e.target.value);
 el("#net-plan").onclick=()=>focus(chosen,false);
 if(main)el("#board-plan").onclick=()=>focus(main.ids.has(chosen)?chosen:"soc",true);
 if(sub)el("#sub-plan").onclick=()=>focus("daughter",true);
 el("#focus-net").onclick=()=>detail?updateScene():view?.focus(chosen);
 el("#lands-net").onclick=()=>{
  if(!detail?.major)return;
  exposed=!exposed;
  el("#lands-net").setAttribute("aria-pressed",exposed);
  el("#lands-net").textContent=exposed?"Вернуть корпус":"Площадки";
  el(".net-list p").textContent=exposed?
   (chosen==="ram"&&code==="hdh"?"Оба корпуса памяти скрыты для осмотра. ":"Корпус скрыт для осмотра. ")+
   "В модели под "+detail.ref+" видно "+detail.pads.length+" контактных площадок. Расположение учебное, назначение контактов не задано.":
   d.parts.find(p=>p.id===chosen).description+" "+notes[detail.type];
  updateScene();
 };
 el("#train-net").onclick=()=>{
  const p=detail?.type==="zif"?detail:plan.refs.get(plan===main?"J01":"J201");
  view?.trainSocket("");
  focus(p.id,true,p);
 };
 el("#reset-net").onclick=()=>focus(chosen);
 focus(chosen,!!plan,initial);
 const status=el("#renderstate");
 try{
  view=await makeViewer(el(".stage"),d,(id,point,socket)=>focus(id,!!plan,plan&&point?plan.at(id,point,socket):null),s=>status.textContent=s);
  updateScene();
 }catch(e){status.textContent=e.message}
 return ()=>view?.dispose();
}
