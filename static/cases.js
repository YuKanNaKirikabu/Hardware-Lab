import {$,$$,api,esc,icon,option,modesLink} from "./common.js";
import {makeViewer} from "./viewer.js";

export async function mountCases(root,d,params){
 const cases=d.faults,select=(id,label,arr)=>'<label>'+label+'<select id="'+id+'" required><option value="">Выберите вариант</option>'+
  arr.map(c=>option(c,c,"")).join("")+'</select></label>';
 const index=Number(params.get("case")),start=Number.isInteger(index)&&cases[index]?index:0;
 root.innerHTML='<section class="case-head"><label>Заявка<select id="ticket">'+cases.map((f,i)=>option(String(i),String(i+1).padStart(2,"0")+" · "+f.title,String(start))).join("")+
  '</select></label><button class="btn" id="random-case">Случайная заявка</button><span class="hint">Учебные показания стенда</span></section>'+
  '<div class="case-grid"><section class="panel investigation"><span class="eyebrow">Жалоба владельца</span><h2 id="symptom"></h2><h3>Проверки</h3>'+
  '<div id="probes"></div><div class="log" aria-live="polite"></div></section>'+
  '<section class="viewport-panel"><div class="presets"><button data-side="outside">Корпус</button><button data-side="inside">Под крышкой</button><button data-side="board">Платы</button><button data-side="exploded">Слои</button></div>'+
  '<div class="stage"><div class="stage-name" id="renderstate">Загружаем 3D…</div></div><div class="verdict"><form id="diagnose"></form><p id="diagnosis" aria-live="polite"></p></div></section></div>';
 const el=sel=>$(sel,root),form=el("#diagnose"),message=el("#diagnosis"),log=el(".log");
 let view,current=start,chosen="",mode="outside",checked=new Set(),confirmed=null,errors=0,stamp=0;
 const name=id=>d.parts.find(p=>p.id===id)?.name;
 function show(next=mode){
  mode=next;view?.state({mode,chosen,amount:mode==="exploded"?.83:0});
  $$("[data-side]",root).forEach(b=>b.setAttribute("aria-pressed",b.dataset.side===mode));
 }
 function pick(id,changeView=false){
  if(confirmed||!el("#suspect"))return;
  chosen=id;el("#suspect").value=id;
  if(changeView){
   const board=["board","soc","ram","flash","pmic","codec","radio","usb","microSD","daughter","ports","speaker"].includes(id)||id==="slot"&&d.profile==="battery";
   const inner=["pads","leftEncoder","rightEncoder","lcdFlex","flex","chassis","harness","padD","padAB","ribbon","aaTop","aaBottom"].includes(id);
   show(board?"board":inner?"exploded":d.parts.find(p=>p.id===id)?.internal?"inside":"outside");
   if(id==="shell")view?.setView("back");
  }else show();
 }
 $$("[data-side]",root).forEach(b=>b.onclick=()=>{show(b.dataset.side);view?.setView()});
 function open(i){
  stamp++;current=i;chosen="";confirmed=null;checked=new Set();errors=0;
  const f=cases[i];el("#ticket").value=String(i);
  el("#symptom").textContent=f.symptom;
  const entries=Object.entries(f.readings);
  el("#probes").innerHTML=entries.map(([key],j)=>'<button class="btn" data-probe="'+j+'">'+esc(key)+'</button>').join("");
  log.innerHTML='<p class="hint">Проведите хотя бы две проверки. Выберите подозреваемый узел на модели или в списке.</p>';
  form.innerHTML='<label>Предполагаемая причина<select id="suspect" required><option value="">Выберите узел</option>'+
   d.parts.map(p=>option(p.id,p.name,"")).join("")+'</select></label>'+select("act","Как обосновать диагноз",f.choices)+
   '<button class="btn primary" disabled>Проверить диагноз</button>';
  el("#suspect").onchange=e=>pick(e.target.value,true);
  $$("[data-probe]",root).forEach(b=>b.onclick=()=>{
   const [key,value]=entries[Number(b.dataset.probe)];
   if(!checked.size)log.replaceChildren();
   checked.add(key);b.disabled=true;b.classList.add("performed");
   log.insertAdjacentHTML("afterbegin",'<div><strong>'+esc(key)+'</strong><p>'+esc(value)+'</p></div>');
   if(!confirmed) $("button",form).disabled=checked.size<2;
  });
  message.textContent="";show("outside");view?.setView();
 }
 el("#ticket").onchange=e=>open(Number(e.target.value));
 el("#random-case").onclick=()=>open((current+1+Math.floor(Math.random()*(cases.length-1)))%cases.length);
 form.onsubmit=async e=>{
  e.preventDefault();
  const ticket=stamp,button=$("button",form);
  if(checked.size<2||!button||button.disabled)return;
  const data=confirmed?{...confirmed,followup:el("#replacement").value}:{part:chosen,action:el("#act").value,index:current};
  button.disabled=true;
  try{
   const result=await api("/devices/"+d.slug+"/repair","POST",data);
   if(ticket!==stamp||!root.isConnected)return;
   message.textContent=result.hint;
   if(!result.correct){errors++;button.disabled=false;return}
   if(!result.complete){
    confirmed=data;
    form.innerHTML='<h3>'+esc(name(chosen))+'</h3>'+select("replacement","Действие на стенде",result.choices)+'<button class="btn primary">Выполнить</button>';
    return;
   }
   form.innerHTML='<h3>Действие выполнено</h3><p>'+esc(result.action)+'</p><button class="btn primary" type="button" id="verify">Контрольный прогон</button>';
   message.textContent="";
   el("#verify").onclick=()=>{
    form.innerHTML='<h3>Неисправность устранена</h3><p>'+esc(result.hint)+'</p><p class="hint">Проверок · '+checked.size+' &nbsp; Ошибок · '+errors+'</p>'+
      '<div class="actions"><button type="button" id="next-case" class="btn primary">Следующая заявка</button>'+
      '<a class="btn" href="'+modesLink(d.slug,"steps")+'?direction=disassembly&mode=service&repair='+encodeURIComponent(chosen)+'">'+icon("tools")+' Отработать замену</a>'+
      '<a class="btn" href="'+modesLink(d.slug,"circuit")+'?part='+encodeURIComponent(chosen)+'">'+icon("chip")+' Связи узла</a></div>';
    el("#next-case").onclick=()=>open((current+1)%cases.length);
   };
  }catch(err){if(ticket===stamp){message.textContent=err.message;button.disabled=false}}
 };
 open(start);
 const status=el("#renderstate");
 try{view=await makeViewer(el(".stage"),d,id=>pick(id),s=>status.textContent=s);show()}
 catch(err){status.textContent=err.message}
 return ()=>{stamp++;view?.dispose()};
}
