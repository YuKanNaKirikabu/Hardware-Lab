import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {createRenderer,sceneSource} from "./viewer.js";
import {studioLight,finishSurfaces} from "./studio.js";
import {planFor,sessionFor,layoutFor} from "./practice.js";
import {servicePlan,serviceSession} from "./service.js";
import {serviceControls} from "./service-ui.js";
import {$,$$,ctx,esc,icon,modesLink} from "./common.js";

import {tableCamera} from "./table-camera.js";
import {paintShell,finishPicker} from "./finishes.js";
import {addSockets} from "./sockets.js";

const clamp=T.MathUtils.clamp;
const clock=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,"0")).join(":");
const messages={
 locked:"Деталь удерживается креплением. Сначала завершите операцию.",
 order:"Сейчас этот модуль нельзя переместить. Проверьте порядок слоёв.",
 rotation:"Разверните деталь. Ориентация не совпадает с посадочным местом.",
 position:"Контуры не совпали. Проверьте сторону и центр детали.",
 move:"Деталь оставлена на коврике.",return:"Деталь в своей ячейке."
};
export async function mountBench(root,d,params,onProgress){
 const guided=params.get("guide")!=="off",service=params.get("mode")!=="quick";
 const repair=service&&d.parts.some(p=>p.id!=="frame"&&p.id===params.get("repair"))?params.get("repair"):"";
 let assembly=!repair&&params.get("direction")!=="disassembly";
 const direction=assembly?"assembly":"disassembly",plan=planFor(d,assembly);
 const course=service?servicePlan(plan,assembly,repair):null;
 const storage=[service?"hw.service.1."+(course.repair?.id||""):"hw.table.2",ctx.user?.key||ctx.user?.name||ctx.user?.username||"guest",d.slug,d.revision,d.seed_version,direction,guided].join("/");
 let saved,storageError=false;
 try{
  saved=JSON.parse(localStorage.getItem(storage));
  // The graph was expanded in v6. The layout and practice stages did not change.
  if(!service&&!saved&&d.seed_version===6){
   for(const v of [5,4]){
    saved=JSON.parse(localStorage.getItem(storage.replace("/6/"+direction+"/","/"+v+"/"+direction+"/")));
    if(saved)break;
   }
  }
 }catch{storageError=true}
 function fresh(data){
  const practice=service?serviceSession(course,data):sessionFor(plan,data);
  if(plan.assembly&&!guided&&!data){
   // Only asymmetric modules start turned. Avoid invisible orientation
   // constraints on round caps or unmarked symmetrical pads.
   for(const id of ["heatpipe","board","slot","power","daughter","lcdFlex"]){
    for(let i=1+Math.floor(Math.random()*3);i>0;i--)practice.rotate(id);
   }
  }
  return practice;
 }
 let state=fresh(saved),started=false;
 function begin(){if(!started){started=true;last=performance.now()}}
 let mountedService;
 const url=modesLink(d.slug,"steps")+"?direction=";
 const mode=service?"&mode=service":"&mode=quick",hintMode=guided?"":"&guide=off";
 const repairParam=repair?"&repair="+encodeURIComponent(repair):"";
 const link=(dir,title)=>'<a class="btn '+(!repair&&direction===dir?"primary":"")+'" href="'+url+dir+mode+hintMode+'">'+title+'</a>';
 root.innerHTML='<section class="workbench"><div class="work-tools"><div class="work-nav">'+link("assembly","Сборка")+link("disassembly","Разборка")+
  '<a class="btn fastener-toggle" aria-pressed="'+service+'" title="Включить или отключить работу с крепежом и шлейфами" href="'+url+direction+hintMode+(service?"&mode=quick":"&mode=service")+'">'+(service?"✓ Крепёж":"Крепёж")+'</a>'+
  '<a class="btn" href="'+url+direction+'&mode=demo">Показ</a></div>'+
  '<a class="guide-switch" role="switch" aria-checked="'+guided+'" href="'+url+direction+mode+repairParam+'&guide='+(guided?"off":"on")+'"><i></i>'+(guided?"С подсказками":"Без подсказок")+'</a>'+
  '<div class="work-nav"><button id="rotate-piece" class="btn" title="Повернуть деталь (R)">↻ 90°</button><button id="undo-work" class="btn">Отменить</button>'+
  '<button class="btn" id="restart-work">Заново</button><button class="iconbtn" id="full-table" aria-label="Развернуть стол" aria-pressed="false">'+icon("focus")+'</button></div></div>'+
  '<div class="work-track"><i style="width:0"></i></div><div class="work-caption"><div><strong id="objective"></strong><p id="feedback" aria-live="polite">Загрузка деталей…</p></div><div class="work-score"><b id="total-work"></b><span id="errors"></span><time></time></div></div>'+
  '<div class="work-mat"><div class="work-slots"></div><canvas aria-label="Стол сборки, вид со стороны задней крышки"></canvas><div class="landing" hidden></div><div class="pick-tag" hidden></div></div>'+
  '<div class="work-foot"><span id="piece-name"></span><div class="work-nav"><button class="btn" id="rack">В ячейку</button></div></div></section>'+
  '<p class="hint table-note">Перетащите модуль или нажмите на него и укажите место. ПКМ вращает стол, колесо или два пальца меняют масштаб. Пустое место или Shift сдвигает стол. F открывает осмотр выбранной детали или корпуса. '+(service?'Метки открывают крепления. В лотке доступны снятые винты и статистика ошибок. Места установки и последовательность учебные.':'Включите «Крепёж», чтобы потренироваться с отвёртками и разъёмами.')+' У каждого режима своя тренировка в этом браузере.</p>';
 const $b=sel=>$(sel,root),bench=$b(".workbench"),mat=$b(".work-mat"),canvas=$b("canvas");
 const feedback=$b("#feedback"),target=$b(".landing"),tag=$b(".pick-tag");
 const source=await sceneSource(d.model);
 if(!bench.isConnected)return;
 const asset=await new GLTFLoader().parseAsync(source,"");
 if(!bench.isConnected)return;
 const renderer=createRenderer(canvas),scene=new T.Scene();
 const camera=new T.OrthographicCamera(-8,8,4,-4,.1,80);
 camera.position.set(0,0,22);
 const light=new T.DirectionalLight(0xfff6e8,2.08),rim=new T.DirectionalLight(0xc9dfff,1.18);
 light.position.set(-6,7,11);rim.position.set(8,-5,5);
 scene.add(light,rim,new T.HemisphereLight(0xf6faff,0x69768b,.79));
 let floor;
 const disposeStudio=studioLight(renderer,scene,light,rim);
 if(renderer.isWebGLRenderer){
  light.castShadow=true;
  light.shadow.mapSize.set(2048,2048);
  Object.assign(light.shadow.camera,{left:-10,right:10,bottom:-10,top:10});
  light.shadow.camera.updateProjectionMatrix();
  floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.34}));
  floor.receiveShadow=true;floor.position.z=-.49;scene.add(floor);
 }
 if(renderer.isWebGLRenderer){renderer.toneMappingExposure=.84;scene.environmentIntensity=.59}
 const sockets=plan.lite?addSockets(asset.scene):[],colors=new Set();
 const lcdParts=[];
 if(!plan.lite)asset.scene.traverse(n=>{
  const name=n.material?.name;
  if(!name?.startsWith("lcd_"))return;
  const tab=["lcd_left","lcd_right"].includes(name);
  lcdParts.push({mesh:n,y:n.position.y,key:tab?name:"lcd_tail",tab});
 });
 asset.scene.traverse(n=>{if(n.isMesh)for(const m of [].concat(n.material))colors.add(m)});
 const cleanFinish=finishSurfaces(asset.scene,renderer);
 const parts=new Map(d.parts.map(p=>[p.id,asset.scene.getObjectByName(p.node)]));
 const entries=new Map(),ray=new T.Raycaster(),ndc=new T.Vector2();
 const base=new T.Group();scene.add(base);base.rotation.y=Math.PI;
 for(const id of plan.base)base.add(parts.get(id));
 // Center each pivot for turning on the mat. Keep its absolute rest coordinates
 // separately, including true depth, so the final fit restores every transform.
 for(const [i,p] of plan.pieces.entries()){
  const pivot=new T.Group(),rig=new T.Group();
  scene.add(pivot);pivot.add(rig);rig.rotation.y=Math.PI;
  for(const id of p.members)rig.add(parts.get(id));
  const box=new T.Box3().setFromObject(rig),home=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  rig.position.sub(home);
  const slot=document.createElement("button");
  slot.className="work-slot";slot.dataset.piece=p.id;slot.title=p.name;
  slot.innerHTML="<span>"+esc(p.label)+"</span>";
  $b(".work-slots").append(slot);
  const item={...p,i,pivot,home,size,slot};
  entries.set(p.id,item);
  slot.onclick=()=>select(item);
  pivot.traverse(m=>{if(m.isMesh)m.userData.handle=p.id});
 }
 base.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 for(const item of entries.values())item.pivot.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
 let selected=null,drag=null,layout,w,h,scale,frame=0,last=performance.now(),confirmUntil=0;
 const detached=item=>!state.attached(item.id);
 const orbit=tableCamera({mat,camera,canvas,render:projectTable,dragging:()=>!!drag,abortDrag:cancel,
  focus(){
   const solo=selected&&detached(selected)?selected:null;
   const box=new T.Box3();
   if(floor)floor.visible=false;
   base.visible=!solo;
   if(base.visible)box.expandByObject(base);
   for(const item of entries.values()){
    const show=solo?item===solo:!detached(item);
    item.pivot.visible=show;
    if(show)box.expandByObject(item.pivot);
   }
   return {box,name:solo?.name||"Корпус в текущем состоянии"};
  },
  release(){
   base.visible=true;if(floor)floor.visible=true;
   for(const item of entries.values())item.pivot.visible=true;
  }
 });
 const {place,point}=orbit;
 finishPicker($b(".table-camera"),hex=>{for(const m of colors)paintShell(m,hex);draw()},plan.kind);
 const hint=()=>guided?entries.get(state.next()[0]?.id):null;
 function pose(item){
  const {pivot,home,size,id,slot}=item,s=layout.slots[item.i],xy=state.loose.get(id);
  const picked=drag?.item===item&&drag.moved,loose=detached(item);
  const inTray=loose&&!xy&&!picked;
  const quarter=(state.turns.get(id)||0)%2;
  const factor=inTray?Math.min(3.2,(s.w-.23)/(quarter?size.y:size.x),(s.h-.56)/(quarter?size.x:size.y)):1;
  pivot.scale.setScalar(factor);
  const face=inTray&&["leftStick","rightStick","dpad","buttons","keyB","keyX","keyY","menu","screen","touch"].includes(id);
  pivot.rotation.set(inTray?.19:0,inTray?(face?Math.PI-.13:-.13):0,(state.turns.get(id)||0)*Math.PI/2,"ZXY");
  if(picked)pivot.position.set(drag.x,drag.y,1.1);
  else if(!loose)pivot.position.copy(home);
  else pivot.position.set(xy?.[0]??s.x,xy?.[1]??s.y+.095,-.45+size.z*factor*.5+(inTray?.115:0));
  slot.classList.toggle("occupied",inTray);
  slot.classList.toggle("select",selected===item);
  slot.classList.toggle("suggest",hint()===item);
  slot.tabIndex=inTray||(!assembly&&!loose)?0:-1;
 }
 function draw(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;renderer.render(scene,camera)});
 }
 function align(){
  mountedService?.align();
  const item=hint(),show=guided&&item;
  target.hidden=!show;tag.hidden=!selected||!!drag?.moved;
  if(show){
   const h=selected&&state.next().some(p=>p.id===selected.id)?selected:item;
   place(target,h.home.x,h.home.y,Math.max(h.size.x+.07,.33),Math.max(h.size.y+.07,.33),h.home.z);
   target.classList.toggle("extract",!assembly);
  }
  if(!tag.hidden){
   const v=selected.pivot.position;
   place(tag,v.x,v.y,Math.max(.35,selected.size.x*selected.pivot.scale.x+.09),Math.max(.35,selected.size.y*selected.pivot.scale.y+.09),v.z);
  }
 }
 function projectTable(newScale,inspecting){
  scale=newScale;
  if(inspecting){draw();return}
  for(const item of entries.values()){
   const s=layout.slots[item.i];
   place(item.slot,s.x,s.y,s.w-.075,s.h-.085);pose(item);
  }
  align();draw();
 }
 function resize(){
  w=Math.max(2,mat.clientWidth);h=Math.max(2,mat.clientHeight);
  layout=layoutFor(entries.size,w/h,plan.kind);
  renderer.setSize(w,h,false);orbit.resize(w,h,layout);
 }

 let lastStage=state.completed;
 function save(report=false){
  try{localStorage.setItem(storage,JSON.stringify(state.snapshot()))}catch{storageError=true}
  if(report&&!repair&&(!service||lastStage!==state.completed)){
   lastStage=state.completed;onProgress(direction,lastStage);
  }
 }
 function tick(){
  const now=performance.now();
  if(started&&!document.hidden&&!orbit.inspecting&&!mountedService?.paused())state.tick(Math.min(2,(now-last)/1000));
  last=now;$b("time").textContent=clock(state.elapsed);
 }
 function info(message=""){
  if(service)assembly=state.assembly;
  const next=state.next(),id=next[0]?.id,n=service?state.moves:state.done.size;
  const total=service?course.total:entries.size,finished=n===total;
  const instruction=mountedService?.caption();
  $b("#total-work").textContent=n+" / "+total;
  $b("#errors").textContent="Ошибки · "+state.mistakes;
  $b(".work-track i").style.width=(n*100/total)+"%";
  $b("#objective").textContent=instruction?instruction.heading:finished?(assembly?"Консоль собрана":"Разборка завершена"):
    guided?next[0].action+(next.length>1?" · осталось "+next.length:""):(assembly?"Соберите консоль по памяти":"Разберите консоль по памяти");
  feedback.textContent=finished?"Время "+clock(state.elapsed)+" · ошибок "+state.mistakes+". "+(guided?"Попробуйте пройти без подсказок.":"Тренировка завершена."):
   message||instruction?.note||(guided?(assembly?"Установите «"+hint().name+"» в пунктирный контур.":"Переместите «"+hint().name+"» в свободную ячейку."):(assembly?"Некоторые модули повёрнуты. Клавиша R меняет ориентацию.":"Переместите детали с корпуса на коврик."));
  feedback.classList.toggle("incorrect",Object.values(messages).slice(0,4).includes(message));
  $b("#piece-name").textContent=selected?selected.name+(selected.members.length>1?" · в модуле "+selected.members.length+" узлов":"")+
   (state.turns.get(selected.id)?" · "+state.turns.get(selected.id)*90+"°":""):storageError?"Локальное сохранение недоступно":service?"":"Вид сзади · "+d.parts.length+" узла · "+entries.size+" модулей";
  $b("#rotate-piece").disabled=!selected||!detached(selected);
  $b("#rack").disabled=!selected||!detached(selected)||!state.loose.has(selected.id);
  $b("#undo-work").disabled=!n;
  mountedService?.update();
  if(service)for(const {mesh,y,key,tab} of lcdParts){
   const active=(tab?state.opened:state.pulled).has(key);
   mesh.position.y=y+(active?(tab?1.54:2.55)/28:0);
  }
  if(service)for(const [key,{hinge,tail}] of sockets){
   hinge.rotation.x=state.opened.has(key)?1.39:0;
   tail.position.y=state.pulled.has(key)?-2.9:0;
  }
  for(const item of entries.values())pose(item);
  align();draw();
 }
 function select(item,message){
  selected=item;info(message);
 }
 function hitTray(x,y){
  return [...entries.values()].find(item=>{
   const s=layout.slots[item.i];return Math.abs(x-s.x)<s.w/2&&Math.abs(y-s.y)<s.h/2;
  });
 }
 function findAt(x,y,e){
  const cell=hitTray(x,y);
  if(cell&&detached(cell)&&!state.loose.has(cell.id))return cell;
  // Rings, membranes and wires can have empty space at the centre of
  // their bounding box. Keep the centre handle usable for these shapes.
  if(!assembly){
   const near=state.next().map(p=>entries.get(p.id)).find(item=>
    Math.hypot(x-item.home.x,y-item.home.y)<=clamp(11/scale,.11,.24));
   if(near)return near;
  }
  const rect=canvas.getBoundingClientRect();
  ndc.set((e.clientX-rect.left)*2/w-1,1-(e.clientY-rect.top)*2/h);
  ray.setFromCamera(ndc,camera);scene.updateMatrixWorld(true);
  const hits=ray.intersectObjects([...entries.values()].filter(item=>!assembly||detached(item)).map(item=>item.pivot),true);
  if(hits.length){
   // The front glass is seen through the display from this side. Let the
   // learner lift a layer underneath by its exposed edge or highlighted area.
   if(!assembly){
    const active=state.next().find(p=>hits.some(hit=>hit.object.userData.handle===p.id));
    if(active)return entries.get(active.id);
   }
   return entries.get(hits[0].object.userData.handle);
  }
  if(!assembly){
   return [...entries.values()].find(item=>state.attached(item.id)&&
    Math.hypot(x-item.home.x,y-item.home.y)<Math.max(.13,8/scale));
  }
 }
 const [halfWidth,halfHeight]=plan.kind==="cgb"?[1.55,2.52]:plan.kind==="agb"?[2.82,1.67]:[3.92,1.9];
 const inBody=(x,y)=>Math.abs(x)<halfWidth&&Math.abs(y)<halfHeight;
 function drop(item,x,y){
  begin();
  const tray=hitTray(x,y),body=inBody(x,y),{id,home,size}=item;
  const tolerance=clamp(Math.min(size.x,size.y)*.28,.145,.55);
  const hit=assembly?Math.hypot(x-home.x,y-home.y)<=Math.max(tolerance,Math.min(.24,9/scale)):!body;
  // Empty slots are a sorting aid, not a way to make small parts unreachable.
  const area=body?"body":(tray&&(!detached(item)||tray===item))?"tray":"mat";
  const result=state.drop(id,area,hit,[clamp(x,-layout.width/2+.24,layout.width/2-.24),clamp(y,layout.shift-layout.height/2+.24,layout.shift+layout.height/2-.24)]);
  if(result==="ok"){
   tick();save(true);select(null);
  }else{
   if(result==="move"&&tray&&detached(tray)&&!state.loose.has(tray.id)){
    state.loose.delete(id);select(item,"Ячейка занята. Выберите свободное место.");
   }else select(item,messages[result]);
   save();
  }
 }
 function cancel(){drag=null;mat.classList.remove("holding");info()}
 canvas.addEventListener("pointerdown",e=>{
  if(e.button!==0||drag)return;
  const [x,y]=point(e),item=findAt(x,y,e);
  if(service&&state.actions.length&&item&&state.attached(item.id)){
   begin();state.drop(item.id,"tray",true);select(null,messages.locked);save();return;
  }
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,item,x,y,px:e.clientX,py:e.clientY,moved:false};
  if(!item)orbit.startPan();
  if(item)select(item);
 });
 canvas.addEventListener("pointermove",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;
  if(!drag.item){orbit.shift(dx,dy);return}
  [drag.x,drag.y]=point(e,1.1);mat.classList.add("holding");
  pose(drag.item);align();draw();
 });
 canvas.addEventListener("pointerup",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {moved,item}=drag;drag=null;
  mat.classList.remove("holding");
  if((moved&&item)||(!item&&!moved&&selected))drop(item||selected,...point(e,assembly?(item||selected).home.z:0));
  else info();
 });
 canvas.addEventListener("pointercancel",cancel);
 canvas.addEventListener("lostpointercapture",()=>{if(drag)cancel()});
 $b("#rotate-piece").onclick=()=>{if(selected){begin();state.rotate(selected.id);save();info()}};
 $b("#rack").onclick=()=>{if(selected){state.loose.delete(selected.id);save();info()}};
 $b("#undo-work").onclick=()=>{state.undo();save(true);select(null,"Последнее действие отменено.")};
 let resetTimeout;
 $b("#restart-work").onclick=e=>{
  clearTimeout(resetTimeout);
  const btn=e.currentTarget;
  if(performance.now()>confirmUntil&&((service?state.moves:state.done.size)||state.loose.size||state.mistakes||state.turns.size)){
   confirmUntil=performance.now()+3600;btn.textContent="Сбросить?";
   resetTimeout=setTimeout(()=>btn.textContent="Заново",3700);return;
  }
  confirmUntil=0;btn.textContent="Заново";drag=null;
  state=fresh();started=false;save(true);tick();orbit.reset();select(null);
 };
 $b("#full-table").onclick=e=>{
  const active=bench.classList.toggle("full-table");
  e.currentTarget.setAttribute("aria-pressed",active);
  e.currentTarget.setAttribute("aria-label",active?"Свернуть стол":"Развернуть стол");
 };
 function keys(e){
  if(e.ctrlKey||e.altKey||e.metaKey||$("dialog[open]")||e.target.matches("input,textarea,select"))return;
  if(mountedService?.key(e)){e.preventDefault();return}
  if(e.code==="KeyF"){e.preventDefault();orbit.inspect();return}
  if(e.key==="Escape"&&orbit.exit())return;
  if(orbit.inspecting)return;
  if(e.code==="KeyR")$b("#rotate-piece").click();
  if(e.key==="Escape"){
   if(drag||selected){selected=null;cancel()}
   else if(bench.classList.contains("full-table"))$b("#full-table").click();
  }
 }
 if(service){
  bench.classList.add("service-mode");
  mountedService=serviceControls({bench,entries,d,plan,guided,get:()=>state,place,scene,camera,orbit,draw,
   begin,
   changed(report,message){tick();save(report);select(null,message)}
  });
 }
 const observer=new ResizeObserver(resize);observer.observe(mat);
 resize();info();tick();
 if(params.has("drill"))mountedService?.practice(params.get("drill"));
 const ticker=window.setInterval(tick,1000),persist=()=>save();
 document.addEventListener("keydown",keys);window.addEventListener("pagehide",persist);
 return ()=>{
  mountedService?.dispose();orbit.dispose();save();observer.disconnect();cancelAnimationFrame(frame);window.clearInterval(ticker);clearTimeout(resetTimeout);
  document.removeEventListener("keydown",keys);window.removeEventListener("pagehide",persist);
  scene.traverse(m=>{m.geometry?.dispose();for(const a of [].concat(m.material||[])){a.map?.dispose();a.dispose()}});
  cleanFinish();disposeStudio();renderer.dispose();renderer.forceContextLoss?.();
 };
}
