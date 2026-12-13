import {$,$$,ctx,esc,icon,api,cat,option,modal,tile,toast,modesLink,isFav} from "./common.js";

import {modelKind} from "./practice.js";
import {currentFinish,finishPicker,controllerKind} from "./finishes.js";

const tabs={overview:["book","Обзор"],viewer:["cube","3D-лаборатория"],circuit:["chip","Схема"],steps:["layers","Разборка и сборка"],faults:["tools","Диагностика"],care:["book","Уход"],quiz:["quiz","Тест"]};
const views={outside:"Внешний вид",inside:"Изнутри",exploded:"Разнесённый вид",connections:"Соединения",faults:"Неисправности"};
const titleOf=(d,id)=>d.parts.find(p=>p.id===id)?.name||id;
export function openLab(main,d,requested,params){
 const kind=modelKind(d),finishKind=kind||controllerKind(d),precise=!!kind,gb=kind==="agb"||kind==="cgb";
 const tab=Object.hasOwn(tabs,requested)?requested:"overview";const category=cat(d.category);
 let view=null,alive=true,auto=null,player=null,audioContext=null,chosen="",hidden=new Set(),mode=tab==="faults"?"faults":"outside",amount=0,conn="",faultIndex=0,phase=0,qindex=0,answers={},score=null;
 let solo="",search="";
 if(precise&&tab==="viewer")mode="inside";
 const labels=precise?{outside:"Корпус",inside:"Под крышкой",board:"Плата",exploded:"Разнос",connections:"Соединения",faults:"Неисправности"}:views;
 const boardIds=new Set(["board","soc","ram","flash","pmic","codec","radio","usb","microSD","daughter"]);
 function reveal(id){
  if(!precise)return;
  if(gb&&["door","aaTop","aaBottom","shell"].includes(id)){
   mode="outside";$("#angle").value="back";amount=0;
   if(id!=="door")hidden.add("door");
   if(id==="shell"){hidden.add("aaTop");hidden.add("aaBottom")}
  }
  else if(id==="shell"){mode="outside";$("#angle").value="back";amount=0}
  else if(id==="shield"){mode="outside";hidden.add("shell");$("#angle").value="back";amount=0}
  else if(boardIds.has(id)||gb&&["slot","speaker","ports"].includes(id)){mode="board";amount=0;$("#angle").value="iso"}
  else if(["chassis","pads","leftEncoder","rightEncoder","padD","padAB","ribbon"].includes(id)||gb&&id==="screen"){mode="exploded";amount=.93;$("#angle").value="iso"}
  else{mode=d.parts.find(p=>p.id===id)?.internal?"inside":"outside";amount=0;$("#angle").value="iso"}
 }
 function switchMode(next){
  stopAuto();view?.clearMoves();solo="";mode=next;
  amount=({outside:0,inside:precise?0:.30,board:0,exploded:.90,connections:precise?.24:.68,faults:precise?.38:.68})[mode]??0;
  if(precise){hidden.clear();chosen="";$("#angle").value="iso";inspector()}
  if(mode==="connections"&&precise&&conn===""){conn="0";$("#connection").value=conn}
  syncToolbar();sync();if(precise)view?.setView();
 }
 let direction=params.get("direction")==="assembly"||(!params.has("direction")&&d.profile==="tower")?"assembly":"disassembly";
 const progress=ctx.profile.progress||[];
 const loadStep=()=>Math.min(d.steps.length,progress.find(x=>x.slug===d.slug&&x.direction===direction)?.completed||0);
 let completed=loadStep(),saveQueue=Promise.resolve(),color=d.colors[0]?.hex||d.color;
 let audioIndex=0,volume=.58,tone=.8,presentationPart="";
 const visibleSteps=()=>direction==="assembly"?[...d.steps].reverse():d.steps;
 const sourceLinks=d.sources.map((link,i)=>'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(link).hostname.replace(/^www\./,""))+' ↗</a>').join(" ");
 function saveStep(){
  if(!ctx.user)return;
  const entry={slug:d.slug,direction,completed,total:d.steps.length};
  const ix=progress.findIndex(x=>x.slug===d.slug&&x.direction===direction);
  if(ix>=0)progress[ix]=entry;else progress.push(entry);ctx.profile.progress=progress;
  saveQueue=saveQueue.then(()=>api("/progress/"+d.slug,"PUT",{direction:entry.direction,completed:entry.completed})).catch(e=>toast(e.message));
 }
 const goTab=id=>modesLink(d.slug,id);
 function top(){
  main.innerHTML='<header class="device-head"><div><a class="eyebrow" href="#/catalog?category='+encodeURIComponent(d.category)+'">'+icon(category.icon)+esc(category.name)+'</a><h1>'+esc(d.title)+'</h1><p>'+[d.brand,d.series,d.year].filter((x,i,a)=>x&&a.indexOf(x)===i).map(esc).join(" <span>·</span> ")+'</p></div><div class="actions"><button class="btn '+(isFav(d.slug)?"saved":"")+'" data-fav="'+esc(d.slug)+'" aria-pressed="'+isFav(d.slug)+'">'+icon("heart")+' Избранное</button><a class="btn" href="#/compare?first='+encodeURIComponent(d.slug)+'">'+icon("compare")+' Сравнить</a></div></header><nav class="tabs" aria-label="Разделы устройства">'+Object.entries(tabs).map(([id,[i,label]])=>'<a class="'+(id===tab?"sel":"")+'" href="'+goTab(id)+'">'+icon(i)+esc(label)+'</a>').join("")+'</nav><div id="lab-body"></div>';
 }
 function partsList(){return '<div class="part-list">'+d.parts.map(p=>'<div class="part-row"><button data-part="'+esc(p.id)+'" class="part '+(chosen===p.id?"sel":"")+'">'+icon(p.internal?"chip":"cube")+esc(p.name)+'</button><button class="visibility iconbtn" data-hide="'+esc(p.id)+'" aria-label="Видимость — '+esc(p.name)+'" aria-pressed="'+!hidden.has(p.id)+'">'+icon("eye")+'</button></div>').join("")+'</div>'}
 function choose(id,fromScene=false){
  if(!d.parts.some(p=>p.id===id))return;chosen=id;
  if(tab==="quiz"&&d.quiz[qindex]?.kind==="model"&&!score){const q=d.quiz[qindex],index=q.options.indexOf(id);if(index>=0){answers[q.id]=[index];quizBox()}}
  else if(tab==="faults"&&phase===1){const select=$("#suspect");if(select)select.value=id}
  if(interactions().includes(id))presentationPart=id;
  if(solo)solo=id;
  if(!fromScene&&tab==="viewer"&&precise){
   stopAuto();reveal(id);syncToolbar()
  }else if(!fromScene&&tab==="viewer"&&mode==="outside"&&d.parts.find(p=>p.id===id)?.internal){mode="exploded";amount=.72;syncToolbar()}
  hidden.delete(id);inspector();sync();
  if(!fromScene&&tab==="viewer"&&precise)view?.setView($("#angle").value);
  if(solo)view?.focus(id)
 }
 function interactions(){
  if(gb)return ["buttons","keyB","dpad","menu",...(kind==="agb"?["leftShoulder","rightShoulder"]:[])];
  if(precise)return ["cooling","buttons","keyB","keyX","keyY","dpad","leftStick","rightStick","menu"];
  const m=d.profile;
  const base={pad:["sticks","triggers","buttons"],guitar:["tuners","bridge","selector","controls"],keyboard:["caps","switches"],switch:["stem"],hybrid:["buttons","cooling"],fold:["buttons"],battery:["buttons"],disc:["drive"],tower:["gpu","power","ram"],module:["module"]}[m]||[];
  return base.filter(id=>d.parts.some(p=>p.id===id))
 }
 function inspector(){
  const el=$("#inspector");if(!el)return;
  const scroll=$(".part-list",el)?.scrollTop||0;
  const previous=$(".part.sel",el)?.dataset.part;
  const part=d.parts.find(p=>p.id===chosen);const inter=interactions();
  el.innerHTML='<div class="section-title compact"><h3>Компоненты</h3><span>'+d.parts.length+'</span></div>'+(d.parts.length>15?'<input id="part-search" type="search" aria-label="Поиск компонента" placeholder="Найти деталь" value="'+esc(search)+'">':'')+partsList()+(part?'<div class="detail-note"><strong>'+esc(part.name)+'</strong><p>'+esc(part.description)+'</p><button class="text-btn" id="focuspart">'+icon("focus")+' Приблизить</button>'+(tab==="viewer"?'<button class="text-btn" id="solo">'+(solo?"Вернуть всё":"Изолировать")+'</button>':'')+'</div>':'<p class="hint">Выберите деталь на модели или в списке.</p>')+(inter.length?'<label>Механика<select id="mechanism">'+inter.map(id=>option(id,titleOf(d,id),presentationPart||inter[0])).join("")+'</select></label><button class="btn full" id="animate">'+icon("play")+' Показать движение</button>':'');
  const list=$(".part-list",el),current=$(".part.sel",el);
  const finder=$("#part-search",el);
  if(finder){
   finder.oninput=()=>{
    search=finder.value;
    for(const row of $$(".part-row",list)){
     const part=$("[data-part]",row);
     row.hidden=!(part.textContent+" "+part.dataset.part).toLowerCase().includes(search.trim().toLowerCase());
    }
   };finder.oninput()
  }
  list.scrollTop=scroll;
  if(current&&chosen!==previous){
   const item=current.getBoundingClientRect(),box=list.getBoundingClientRect();
   if(item.bottom>box.bottom)list.scrollTop+=item.bottom-box.bottom;
   else if(item.top<box.top)list.scrollTop-=box.top-item.top;
  }
  $$("[data-part]",el).forEach(b=>b.onclick=()=>choose(b.dataset.part));$$("[data-hide]",el).forEach(b=>b.onclick=()=>{const id=b.dataset.hide;hidden.has(id)?hidden.delete(id):hidden.add(id);inspector();sync()});
  if($("#solo",el))$("#solo",el).onclick=()=>{
   solo=solo?"":chosen;inspector();sync();if(solo)view?.focus(chosen);else view?.setView($("#angle").value)
  };
  if($("#focuspart",el))$("#focuspart",el).onclick=()=>view?.focus(chosen);
  if($("#mechanism",el))$("#mechanism",el).onchange=e=>presentationPart=e.target.value;
  if($("#animate",el))$("#animate",el).onclick=()=>{const id=$("#mechanism",el).value;choose(id);
   if(precise&&tab==="viewer"&&!solo)view?.setView($("#angle").value,true);
   view?.animate(id);if(d.audio.length)playAudio()};
 }
 function sync(){
  const steps=visibleSteps();
  const group=step=>[step.part,...(step.also||[])];
  const assembling=direction==="assembly";
  const removed=tab==="steps"?(assembling?steps.slice(completed+1):steps.slice(0,completed)).flatMap(group):[];
  const staged=tab==="steps"&&assembling&&steps[completed]?group(steps[completed]):[];
  view?.state({chosen,hidden,solo,mode:precise&&tab==="steps"?"steps":mode,amount,removed,staged,fault:mode==="faults"?d.faults[faultIndex]?.part:"",conn});
  if(finishKind||d.colors.length)view?.color(color)
 }
 function syncToolbar(){
  const sel=$("#vmode");if(sel)sel.value=mode;
  for(const b of $$("[data-preset]",main))b.setAttribute("aria-pressed",b.dataset.preset===mode);
  const stage=$("#stage");
  if(stage)stage.dataset.mode=mode;
  const spread=$("#spread");if(spread)spread.value=Math.round(amount*100);
  if($("#connrow"))$("#connrow").hidden=mode!=="connections";
  if($("#faultrow")){$("#faultrow").hidden=mode!=="faults"||tab==="faults";$("#vfault").value=String(faultIndex)}
  const note=$("#link-note");if(note)note.textContent=mode==="connections"&&conn!==""?d.connections[Number(conn)]?.label||"":mode==="faults"?d.faults[faultIndex]?.symptom||"":"";
 }
 function stopAuto(){if(auto){clearInterval(auto);auto=null}const b=$("#auto");if(b)b.setAttribute("aria-pressed","false")}
 function toolbar(){
  const controls=$("#vcontrols");if(!controls)return;
  controls.innerHTML='<div class="v-toolbar"><select id="vmode" aria-label="Режим модели">'+Object.entries(labels).filter(([k])=>k!=="connections"||d.connections.length).map(([k,l])=>option(k,l,mode)).join("")+'</select><select id="angle" aria-label="Ракурс">'+[["iso","Авторакурс"],["front","Спереди"],["back","Сзади"],["side","Сбоку"],["top","Сверху"]].map(([k,l])=>option(k,l,"iso")).join("")+'</select><button class="iconbtn" id="minus" aria-label="Отдалить">−</button><button class="iconbtn" id="plus" aria-label="Приблизить">+</button><button class="iconbtn" id="vreset" aria-label="Сбросить вид">'+icon("reset")+'</button></div><div class="spread-row"><label for="spread">Разнос деталей</label><input id="spread" type="range" min="0" max="100" value="0"><button class="iconbtn" id="auto" title="Анимация разборки и сборки" aria-label="Анимация разборки и сборки" aria-pressed="false">'+icon("play")+'</button></div><label id="connrow" hidden>Цепь<select id="connection">'+option("","Все связи","")+d.connections.map((c,i)=>option(String(i),c.kind+" · "+titleOf(d,c.a)+" → "+titleOf(d,c.b),"")).join("")+'</select></label><label id="faultrow" hidden>Неисправность<select id="vfault">'+d.faults.map((f,i)=>option(String(i),f.title,String(faultIndex))).join("")+'</select></label><p class="hint" id="link-note"></p>';
  if(tab==="viewer"){
   const stage=$("#stage");
   stage.insertAdjacentHTML("beforeend",'<div class="move-tool"><button aria-pressed="false" id="move-part">Перемещать</button><button id="clear-moves" title="Вернуть детали на места" aria-label="Вернуть детали на места">'+icon("reset")+'</button></div>');
   $("#move-part").onclick=e=>{
    const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
    stopAuto();view?.move(active);e.currentTarget.setAttribute("aria-pressed",active);
    stage.classList.toggle("can-move",active);
   };
   $("#clear-moves").onclick=()=>{view?.clearMoves();view?.setView($("#angle").value)};
  }
  $("#vmode").onchange=e=>switchMode(e.target.value);
  for(const b of $$("[data-preset]",main))b.onclick=()=>switchMode(b.dataset.preset);
  $("#angle").onchange=e=>view?.setView(e.target.value);
  $("#minus").onclick=()=>view?.zoom(1.20);$("#plus").onclick=()=>view?.zoom(.83);
  $("#vreset").onclick=()=>{stopAuto();view?.clearMoves();hidden.clear();chosen="";solo="";search="";mode="outside";amount=0;conn="";$("#angle").value="iso";$("#connection").value="";syncToolbar();inspector();sync();view?.setView()};
  $("#spread").oninput=e=>{stopAuto();amount=Number(e.target.value)/100;if(precise&&tab==="viewer"){solo="";mode=amount?"exploded":"inside"}
   else if(mode==="outside"&&amount)mode="exploded";else if(mode==="exploded"&&!amount)mode="outside";syncToolbar();sync()};
  $("#auto").onclick=()=>{if(auto){stopAuto();return}mode="exploded";const started=performance.now();$("#auto").setAttribute("aria-pressed","true");solo="";auto=setInterval(()=>{const t=(performance.now()-started)/(precise?5200:3200);if(t>=1){stopAuto();amount=0;mode=precise?"inside":"outside"}else amount=(1-Math.cos(t*2*Math.PI))/2;syncToolbar();sync()},30)};
  $("#connection").onchange=e=>{conn=e.target.value;syncToolbar();sync()};
  $("#vfault").onchange=e=>{faultIndex=Number(e.target.value);if(tab==="faults"){phase=0;faultBox();return}chosen=d.faults[faultIndex].part;syncToolbar();inspector();sync()};
  syncToolbar()
 }
 function setSteps(){
  const steps=visibleSteps(),s=steps[completed],box=$("#exercise");if(!box)return;
  stopAuto();chosen=s?.part||"";mode=s?"exploded":"outside";amount=s ? .14 : 0;syncToolbar();inspector();sync();
  box.innerHTML='<div class="section-title compact"><h2>Учебная последовательность</h2><select id="direction" aria-label="Направление">'+option("disassembly","Разборка",direction)+option("assembly","Сборка",direction)+'</select></div><p class="hint">На стенде показаны крупные узлы. Для физического ремонта сверяйте ревизию и руководство в карточке.</p><progress value="'+completed+'" max="'+steps.length+'"></progress><p class="eyebrow">Пройдено '+completed+' из '+steps.length+'</p>'+(s?'<h3>'+esc(s[direction==="assembly"?"install":"remove"])+'</h3><p>Деталь · '+esc(titleOf(d,s.part))+'<br>Инструмент · '+esc(s.tool)+'</p>'+(s.warning?'<p class="warning">'+esc(s.warning)+'</p>':''):'<h3>Все шаги выполнены</h3>')+'<div class="actions"><button class="btn" id="prev" '+(!completed?"disabled":"")+'>Назад</button><button class="btn primary" id="next">'+(s?"Выполнить шаг":"Пройти заново")+'</button></div><details><summary>Все шаги</summary><ol>'+steps.map((s,i)=>'<li class="'+(i<completed?"done":i===completed?"current":"")+'">'+esc(s[direction==="assembly"?"install":"remove"])+(i<completed?" ✓":"")+'</li>').join("")+'</ol></details>';
  $("#direction").onchange=e=>{direction=e.target.value;completed=loadStep();setSteps()};
  $("#prev").onclick=()=>{completed=Math.max(0,completed-1);saveStep();setSteps()};
  $("#next").onclick=()=>{if(s?.clip)view?.animate(s.part,s.clip);completed=completed===steps.length?0:completed+1;saveStep();setSteps()};
 }
 function faultBox(){
  const f=d.faults[faultIndex],box=$("#exercise");if(!box)return;
  stopAuto();hidden.clear();
  if(!phase){mode="outside";amount=0;chosen=""}else{mode="exploded";amount=.65}
  syncToolbar();inspector();sync();
  box.innerHTML='<div class="eyebrow">Виртуальный ремонт</div><h2>'+esc(f.title)+'</h2><label>Сценарий<select id="scenario">'+d.faults.map((v,i)=>option(String(i),v.title,String(faultIndex))).join("")+'</select></label><p>'+esc(f.symptom)+'</p>'+(f.warning?'<p class="warning">'+esc(f.warning)+'</p>':'')+'<p class="hint">'+esc(f.difficulty)+' · '+esc(d.title)+'</p>'+(phase===0?'<button class="btn primary" id="inspect">Осмотреть устройство</button>':'<form id="diagnose"><label>Подозреваемый узел<select id="suspect" required><option value="">Выберите на модели или из списка</option>'+d.parts.map(p=>option(p.id,p.name,chosen)).join("")+'</select></label><label>Первое действие<select id="act" required><option value="">Выберите проверку</option>'+f.choices.map(c=>option(c,c,"")).join("")+'</select></label><button class="btn primary">Проверить диагноз</button></form><div id="diagnosis" aria-live="polite"></div>');
  $("#scenario").onchange=e=>{faultIndex=Number(e.target.value);phase=0;faultBox()};
  if(!phase){$("#inspect").onclick=()=>{phase=1;faultBox()};return}
  $("#suspect").onchange=e=>{chosen=e.target.value;sync();inspector()};
  const form=$("#diagnose"),resultBox=$("#diagnosis");
  let diagnosis;
  form.onsubmit=async e=>{
   e.preventDefault();
   const submit=$("button",form);
   submit.disabled=true;
   const data=diagnosis?{...diagnosis,followup:$("#replacement",form).value}:
      {index:faultIndex,part:$("#suspect").value,action:$("#act").value};
   try{
    const result=await api("/devices/"+d.slug+"/repair","POST",data);
    if(!alive||!form.isConnected)return;
    const heading=result.complete?"Задача решена":result.correct?"Причина найдена":"Проверьте ещё раз";
    resultBox.innerHTML='<div class="'+(result.correct?"success":"warning")+'"><strong>'+heading+'</strong><p>'+esc(result.hint)+'</p>'+esc(result.action)+'</div>';
    if(!result.correct)return;
    chosen=f.part;
    phase=2;
    if(result.complete){
     form.hidden=true;
     mode="outside";amount=0;
     view?.animate(f.part);
     resultBox.insertAdjacentHTML("beforeend",'<button class="btn" id="restart-case">Пройти снова</button>');
     $("#restart-case").onclick=()=>{phase=0;faultBox()};
    }else{
     diagnosis=data;
     mode="faults";amount=.55;
     box.insertBefore(resultBox,form);
     form.innerHTML='<label>Как устранить неисправность?<select id="replacement" required><option value="">Выберите действие</option>'+result.choices.map(c=>option(c,c,"")).join("")+'</select></label><button class="btn primary">Выполнить и проверить</button>';
    }
    syncToolbar();inspector();sync()
   }catch(error){if(form.isConnected)toast(error.message)}
   finally{submit.disabled=false}
  }
 }
 function quizBox(){
  const box=$("#exercise");if(!box)return;
  if(score){box.innerHTML='<div class="eyebrow">Результат теста</div><h2>'+score.score+' из '+score.total+'</h2>'+score.results.map((r,i)=>{const q=d.quiz[i];return '<details class="review"><summary>'+(r.correct?"✓ ":"× ")+esc(q.prompt)+'</summary><p>'+esc(r.explanation)+'</p><small>'+r.answer.map(j=>esc(q.kind==="model"?titleOf(d,q.options[j]):q.options[j])).join(" → ")+'</small></details>'}).join("")+'<button class="btn primary" id="retry">Пройти повторно</button>';$("#retry").onclick=()=>{qindex=0;score=null;answers={};quizBox()};return}
  const q=d.quiz[qindex],a=answers[q.id]||[],multi=q.kind==="multiple";
  let fields="";
  if(q.kind==="match"||q.kind==="order"){
   fields=(q.kind==="match"?q.labels:q.options.map((_,i)=>"Шаг "+(i+1))).map((label,i)=>'<label>'+esc(label)+'<select data-answer="'+i+'"><option value="">Выберите вариант</option>'+q.options.map((v,j)=>option(String(j),v,a[i]===undefined?"":String(a[i]))).join("")+'</select></label>').join("");
  }else{
   if(q.kind==="model")fields='<p class="hint">Выберите деталь на модели или воспользуйтесь списком ниже.</p>';
   fields+=q.options.map((v,j)=>'<label class="answer"><input name="pick" type="'+(multi?"checkbox":"radio")+'" value="'+j+'" '+(a.includes(j)?"checked":"")+'><span>'+esc(q.kind==="model"?titleOf(d,v):v)+'</span></label>').join("");
  }
  box.innerHTML='<div class="eyebrow">Вопрос '+(qindex+1)+' / '+d.quiz.length+'</div><progress value="'+qindex+'" max="'+d.quiz.length+'"></progress><h2>'+esc(q.prompt)+'</h2><div class="answer-set">'+fields+'</div><div class="actions"><button class="btn" id="qprev" '+(!qindex?"disabled":"")+'>Назад</button><button class="btn primary" id="qnext">'+(qindex===d.quiz.length-1?"Показать результат":"Дальше")+'</button></div><p id="qerror" class="form-error" role="alert"></p>';
  $$("[data-answer]",box).forEach(el=>el.onchange=()=>{answers[q.id]=$$("[data-answer]",box).map(s=>s.value===""?-1:Number(s.value))});
  $$("input[name=pick]",box).forEach(el=>el.onchange=()=>{answers[q.id]=$$("input[name=pick]:checked",box).map(v=>Number(v.value));if(q.kind==="model"){chosen=q.options[Number(el.value)];inspector();sync()}});
  $("#qprev").onclick=()=>{qindex--;quizBox()};
  $("#qnext").onclick=async()=>{const v=answers[q.id]||[];if(!v.length||v.includes(-1)||(q.kind==="match"&&v.length!==q.labels.length)||(q.kind==="order"&&new Set(v).size!==q.options.length)){$("#qerror").textContent="Заполните ответ. В последовательности каждый шаг используется один раз.";return}
   if(qindex<d.quiz.length-1){qindex++;if(d.quiz[qindex].kind==="model"){mode="exploded";amount=.75;syncToolbar();sync()}quizBox();return}
   $("#qnext").disabled=true;try{score=await api("/devices/"+d.slug+"/quiz","POST",{answers});if(alive)quizBox()}catch(err){if(alive){$("#qnext").disabled=false;$("#qerror").textContent=err.message}}
  }
 }
 async function playAudio(){
  const item=d.audio[audioIndex];if(!item)return;
  if(!player){player=new Audio();player.preload="auto";const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext=new AC();const filter=audioContext.createBiquadFilter();filter.type="lowpass";audioContext.createMediaElementSource(player).connect(filter);filter.connect(audioContext.destination);player.labFilter=filter}}
  player.pause();player.src=item.url;player.volume=volume;if(player.labFilter)player.labFilter.frequency.value=400+tone*10500;
  if(audioContext?.state==="suspended")await audioContext.resume();await player.play()
 }
 const currentCover=()=>d.colors.find(c=>c.hex===color)?.preview||d.cover;
 function gallery(){
  const photo=$(".overview-photo");
  const pictures=[{name:"Внешний вид",url:currentCover()},...(d.gallery||[])];
  const image=$("img",photo);
  image.src=pictures[0].url;
  const zoom=document.createElement("button");
  zoom.className="btn enlarge";
  zoom.innerHTML=icon("focus")+" Увеличить";
  zoom.onclick=()=>modal('<figure class="large-photo"><img src="'+esc(image.getAttribute("src"))+'" alt="'+esc(image.alt)+'"><figcaption>'+esc(image.alt)+'</figcaption></figure>');
  photo.append(zoom);
  if(pictures.length<2)return;
  const strip=document.createElement("div");
  strip.className="filmstrip";
  strip.innerHTML=pictures.map((item,i)=>'<button aria-pressed="'+(i===0)+'"><img src="'+esc(item.url)+'" alt="">'+esc(item.name)+'</button>').join("");
  const thumbnails=$$("button",strip);
  thumbnails.forEach((btn,i)=>btn.onclick=()=>{
    image.src=i?pictures[i].url:currentCover();
    image.alt=d.title+" · "+pictures[i].name;
    thumbnails.forEach(item=>item.setAttribute("aria-pressed",item===btn))
  });
  photo.after(strip)
 }
 function extras(){
  const box=$("#extras");
  if(!box)return;
  if(finishKind&&tab!=="overview"){
   finishPicker(box,hex=>{color=hex;view?.color(hex)},finishKind);
   return;
  }
  if(!d.colors.length&&!d.audio.length)return;
  box.innerHTML='<section class="panel"><h2>'+(d.profile==="guitar"?"Отделка и электроника":"Звучание переключателей")+'</h2>'+(d.colors.length?'<div class="swatches">'+d.colors.map(c=>'<button class="swatch" data-color="'+esc(c.hex)+'" aria-label="'+esc(c.name)+'" title="'+esc(c.name)+'" style="--swatch:'+esc(c.hex)+'" aria-pressed="'+(c.hex===color)+'"></button>').join("")+'</div>':'')+(d.audio.length?'<label>'+(d.profile==="guitar"?"Положение переключателя":"Переключатель")+'<select id="sample">'+d.audio.map((s,i)=>option(String(i),s.name,String(audioIndex))).join("")+'</select></label><div class="actions"><button class="btn" id="listen">'+icon("audio")+' Прослушать</button>'+(d.profile==="guitar"?'<label>Громкость<input id="vol" type="range" min="0" max="100" value="58"></label><label>Тембр<input id="tone" type="range" min="0" max="100" value="80"></label>':'')+'</div><p class="hint">Локальные синтезированные примеры. '+(d.profile==="guitar"?"Фраза одинакова, меняется спектр выбранной конфигурации.":"Тип хода описывает усилие. Звук также зависит от пластины, корпуса и кейкапа.")+'</p>':'')+'</section>';
  $$("[data-color]",box).forEach(btn=>btn.onclick=()=>{color=btn.dataset.color;sessionStorage.setItem("color-"+d.slug,color);view?.color(color);
  const photo=$(".overview-photo img");
  if(photo){
   photo.src=currentCover();photo.alt=d.title+" · "+btn.title;
   const thumb=$(".filmstrip img");
   if(thumb){thumb.src=currentCover();$$(".filmstrip button").forEach((item,i)=>item.setAttribute("aria-pressed",i===0))}
  }
  $$("[data-color]",box).forEach(b=>b.setAttribute("aria-pressed",b.dataset.color===color))});
  if($("#sample",box)){$("#sample").onchange=e=>{audioIndex=Number(e.target.value);view?.animate(d.profile==="guitar"?"selector":d.profile==="switch"?"stem":"caps");playAudio()};$("#listen").onclick=playAudio}
  if($("#vol",box)){$("#vol").oninput=e=>{volume=e.target.value/100;if(player)player.volume=volume};$("#tone").oninput=e=>{tone=e.target.value/100;if(player?.labFilter)player.labFilter.frequency.value=400+tone*10500}}
 }
 top();if(finishKind)color=currentFinish(finishKind);else if(d.colors.some(c=>c.hex===sessionStorage.getItem("color-"+d.slug)))color=sessionStorage.getItem("color-"+d.slug);
 const body=$("#lab-body");
 function exercise(module){
  let dispose;
  module.then(m=>alive?m(body,d,params,(dir,count)=>{direction=dir;completed=count;saveStep()}):null)
   .then(fn=>{if(alive)dispose=fn;else fn?.()})
   .catch(e=>{if(alive)body.innerHTML='<section class="panel"><h2>Не удалось открыть стенд</h2><p>'+esc(e.message)+'</p><a class="btn" href="'+goTab("viewer")+'">К модели</a></section>'});
  return ()=>{alive=false;dispose?.()};
 }
 if(tab==="circuit")return exercise(import("./circuit.js").then(m=>m.mountCircuit));
 if(tab==="faults"&&precise&&d.faults.every(f=>Object.keys(f.readings||{}).length>=2))
  return exercise(import("./cases.js").then(m=>m.mountCases));
 if(tab==="steps"&&precise&&params.get("mode")!=="demo")
  return exercise(import("./bench.js").then(m=>m.mountBench));
 if(tab==="overview"){
  body.innerHTML='<div class="overview-grid"><div class="overview-media"><div class="overview-photo tone-'+esc(d.category)+'"><img src="'+esc(currentCover())+'" alt="'+esc(d.title)+'"><a class="btn primary" href="'+goTab("viewer")+'">'+icon("cube")+' Открыть в 3D</a></div></div><section class="panel"><span class="eyebrow">Карточка устройства</span><h2>'+esc(d.title)+'</h2><p>'+esc(d.description)+'</p><dl>'+Object.entries(d.specs).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join("")+'</dl></section></div><div id="extras"></div><section class="panel">'+(d.fact!==d.description?'<h2>Факты и источники</h2><p>'+esc(d.fact)+'</p>':'<h2>Источники</h2>')+'<p class="source-links">'+sourceLinks+'</p></section><div class="section-title"><h2>Связанные модели</h2></div><div class="cards">'+ctx.cards.filter(v=>v.slug!==d.slug&&v.category===d.category).slice(0,4).map(v=>tile(v)).join("")+'</div>';
  gallery();extras()
 }else if(tab==="care"){
  body.innerHTML='<section class="panel"><h2>Обслуживание</h2><ul>'+d.care.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><h3>Инструменты стенда</h3><p>'+esc([...new Set(d.steps.map(x=>x.tool))].join(" · "))+'</p>'+d.steps.filter(x=>x.warning).map(s=>'<p class="warning">'+esc(s.warning)+'</p>').join("")+'<p class="source-links">'+sourceLinks+'</p></section>';
 }else{
  const presets=precise&&tab==="viewer"?'<div class="presets">'+Object.entries(labels).slice(0,4).map(([k,l])=>'<button type="button" data-preset="'+k+'">'+l+'</button>').join("")+'</div>':"";
  body.innerHTML='<div class="lab-grid '+(precise?"detail-scene":"")+'"><section class="viewport-panel">'+presets+'<div id="stage" class="stage"><button id="enlarge-stage" class="iconbtn" title="Развернуть модель" aria-label="Развернуть модель" aria-pressed="false">'+icon("focus")+'</button><div class="stage-name">'+icon("cube")+'<span id="renderstate">Загружаем 3D…</span></div></div><div id="vcontrols"></div><div class="stage-help">Вращение — перетаскивание · Масштаб — колесо или щипок · Сдвиг — правая кнопка или два пальца</div></section><aside id="inspector" class="panel inspector"></aside></div>'+(tab!=="viewer"?'<section class="exercise panel" id="exercise"></section>':'')+'<div id="extras"></div>';
  if(precise&&tab==="steps")body.insertAdjacentHTML("afterbegin",'<div class="actions"><a class="btn primary" href="'+goTab("steps")+'?direction=assembly">Собрать вручную</a><a class="btn" href="'+goTab("steps")+'?direction=disassembly">Разобрать вручную</a></div>');
  toolbar();inspector();extras();
  const expand=$("#enlarge-stage");
  expand.onclick=()=>{
   const large=$(".lab-grid",body).classList.toggle("expanded");
   expand.setAttribute("aria-pressed",large);
   expand.title=large?"Свернуть модель":"Развернуть модель";
   expand.setAttribute("aria-label",expand.title)
  };
  if(tab==="viewer"&&d.parts.some(p=>p.id===params.get("part")))choose(params.get("part"));
  if(tab==="steps")setSteps();if(tab==="faults")faultBox();if(tab==="quiz")quizBox();
  const host=$("#stage");import("./viewer.js").then(m=>alive?m.makeViewer(host,d,id=>choose(id,true),s=>{const el=$("#renderstate",host);if(el)el.textContent=s}):null).then(v=>{if(!alive){v?.dispose();return}view=v;view?.move($("#move-part")?.getAttribute("aria-pressed")==="true");sync();if($("#angle")?.value==="back")view?.setView("back",true)}).catch(e=>{if(alive){$("#renderstate",host).textContent="Предпросмотр модели";host.insertAdjacentHTML("beforeend",'<img class="stage-poster" src="'+esc(d.cover)+'" alt="'+esc(d.title)+'"><p class="stage-error">'+esc(e.message)+'</p>')}});
 }
 const escapeStage=e=>{if(e.key==="Escape"&&$(".lab-grid.expanded",body))$("#enlarge-stage").click()};
 document.addEventListener("keydown",escapeStage);
 return ()=>{document.removeEventListener("keydown",escapeStage);alive=false;stopAuto();view?.dispose();player?.pause();if(audioContext)audioContext.close().catch(()=>{})}
}
