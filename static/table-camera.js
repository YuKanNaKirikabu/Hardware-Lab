import * as T from "three";

const clamp=T.MathUtils.clamp;
const rad=Math.PI/180;
const defaults=()=>({x:0,y:0,yaw:0,tilt:0,zoom:1});
const hud='<div class="table-camera">'+
 '<button type="button" class="btn" id="orbit-mode" aria-pressed="false" title="Режим вращения как в 3D-лаборатории. ПКМ сдвигает вид">Вращать</button>'+
 '<button type="button" class="btn" id="inspect-part" aria-pressed="false" title="Осмотреть выбранную деталь или корпус со всех сторон (F)">Осмотр 360°</button>'+
 '<button type="button" class="btn" id="flip-part" hidden>Перевернуть</button>'+
 '<button type="button" class="btn" id="zoom-out" aria-label="Отдалить">−</button><button type="button" class="btn" id="zoom-reset" title="Вернуть исходный ракурс">100%</button><button type="button" class="btn" id="zoom-in" aria-label="Приблизить">+</button></div>'+
 '<div class="orbit-tip" hidden></div>';

export function tableCamera({mat,camera,canvas,render,focus,release,abortDrag,dragging}){
 const orientation=new T.Quaternion();
 const right=new T.Vector3(),up=new T.Vector3(),scratch=new T.Vector3();
 let bolt=null,transition=0,damping=0,wanted=null;
 const reduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
 const table=defaults(),view=defaults(),center=new T.Vector3(),v=new T.Vector3();
 let current=table,subject=null,pointer=null,pan=null,rotate=false;
 let w,h,layout,scale,pinch=null;
 const touches=new Map();
 mat.insertAdjacentHTML("beforeend",hud);
 const bar=mat.querySelector(".table-camera");
 bar.insertAdjacentHTML("beforeend",'<span class="camera-legend">ПКМ — вращение · колесо — масштаб</span>');
 mat.before(bar);
 const $=q=>mat.parentElement.querySelector(q);
 const tip=$(".orbit-tip");
 const grid=document.createElement("div");grid.className="bench-grid";mat.prepend(grid);
 // Table picking and HTML labels both use the same orthographic transform.
 // The inverse maps a client point onto the requested depth, even after orbit.
 function planeOffset(x,y,z){
  // Invert the projected XY basis, including the offset of the picked layer.
  // This keeps the pointer centred on the part at compound camera angles.
  const a=x-z*right.z,b=y-z*up.z,det=right.x*up.y-up.x*right.y;
  return [(a*up.y-b*right.y)/det,(b*right.x-a*up.x)/det];
 }
 function world(x,y,z=0){
  const [dx,dy]=planeOffset((x-w/2)/scale,(h/2-y)/scale,z-center.z);
  return [center.x+dx,center.y+dy];
 }
 function point(e,z=0){
  const r=canvas.getBoundingClientRect();
  return world(e.clientX-r.left,e.clientY-r.top,z);
 }
 function place(el,x,y,a,b,z=0){
  v.set(x,y,z).project(camera);
  el.style.left=(v.x+1)*w/2+"px";el.style.top=(1-v.y)*h/2+"px";
  if(!a&&!b)return;
  el.style.width=a*scale+"px";el.style.height=b*scale+"px";
  el.style.transform="translate(-50%,-50%) matrix("+[right.x,-up.x,-right.y,up.y,0,0].join(",")+")";
 }
 function project(){
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  camera.position.set(0,0,22).applyQuaternion(camera.quaternion).add(center);
  Object.assign(camera,{left:-w/scale/2,right:w/scale/2,top:h/scale/2,bottom:-h/scale/2});
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(!subject&&!bolt){
   const unit=scale;
   grid.style.backgroundSize=[unit/4,unit/4,unit,unit].map(k=>k+"px "+k+"px").join(",");
   place(grid,0,0,Math.ceil(layout.width*3),Math.ceil(layout.height*3),-.49);
  }
  $("#zoom-reset").textContent=Math.round(100*(bolt?bolt.zoom:current.zoom))+"%";
  render(scale,!!subject||!!bolt);
  bolt?.onFrame(scale);
 }
 function update(){
  if(!layout)return;
  if(bolt){
   center.copy(bolt.target);
   camera.quaternion.copy(bolt.rotation);
   scale=bolt.zoom*Math.min(w,h)/bolt.span;
   project();return;
  }
  const {zoom,tilt,yaw}=current;
  // Same world-up convention as the 3D laboratory. Do not roll the table or
  // re-fit the axis-aligned bounding box every time its orientation changes.
  orientation.setFromEuler(new T.Euler(tilt,yaw,0,"YXZ"));
  if(subject){
   const {box}=subject;
   box.getCenter(center);
   const size=box.getSize(v);
   scale=zoom*Math.min(w*.81/Math.max(size.x,size.z,.15),h*.76/Math.max(size.y,size.z,.15),Math.min(w,h)*5);
   center.add(scratch.set(current.x,current.y,0).applyQuaternion(orientation));
  }else{
   scale=w/layout.width*zoom;
   table.x=clamp(table.x,-layout.width*.5,layout.width*.5);
   table.y=clamp(table.y,-layout.height*.5,layout.height*.5);
   center.set(table.x,table.y+layout.shift,0);
  }
  camera.quaternion.copy(orientation);
  project();
 }
 function settle(){
  cancelAnimationFrame(damping);damping=0;
  if(wanted){
   current.tilt=wanted.tilt;current.yaw=wanted.yaw;wanted=null;update();
  }
 }
 function ease(){
  damping=0;
  if(!wanted)return;
  if(reduced()||Math.abs(wanted.yaw-current.yaw)+Math.abs(wanted.tilt-current.tilt)<.001){settle();return}
  current.tilt+=(wanted.tilt-current.tilt)*.38;
  current.yaw+=(wanted.yaw-current.yaw)*.38;
  update();damping=requestAnimationFrame(ease);
 }
 function fly(from,to,finish){
  cancelAnimationFrame(transition);
  const start=performance.now(),duration=reduced()?0:370;
  function step(now){
   const t=duration?clamp((now-start)/duration,0,1):1;
   const f=t*t*(3-2*t);
   scale=from.scale*Math.pow(to.scale/from.scale,f);
   // Travel early on the way in, late on the way out. Otherwise a screw on
   // the edge of the housing would disappear until the last frame.
   const k=to.scale>from.scale?1-Math.pow(1-f,5):Math.pow(f,5);
   center.lerpVectors(from.target,to.target,k);
   camera.quaternion.slerpQuaternions(from.rotation,to.rotation,f);
   project();
   if(t<1)transition=requestAnimationFrame(step);
   else{transition=0;finish()}
  }
  step(start);
 }
 const pose=()=>({target:center.clone(),rotation:camera.quaternion.clone(),scale});
 function approach(target,rotation,span,onFrame){
  if(subject||bolt)return false;
  settle();pointer=null;pan=null;rotate=false;mode();
  const prior=pose();
  bolt={prior,target,rotation,span,zoom:1,onFrame};
  mat.classList.add("bolt-mode");
  fly(prior,{target,rotation,scale:Math.min(w,h)/span},update);
  return true;
 }
 function leave(instant=false){
  if(!bolt)return;
  bolt.onFrame=()=>{};
  const done=()=>{bolt=null;mat.classList.remove("bolt-mode");update()};
  if(instant){cancelAnimationFrame(transition);transition=0;done()}
  else fly(pose(),bolt.prior,done);
 }
 function magnify(k,event){
  if(dragging()||!layout)return;
  if(transition)return;
  if(bolt){bolt.zoom=k?clamp(bolt.zoom*k,.46,1.8):1;update();return}
  settle();
  if(!k){Object.assign(current,defaults());update();return}
  const before=current.zoom;
  current.zoom=clamp(before*k,subject?.35:.68,subject?10:12);
  if(event){
   const r=canvas.getBoundingClientRect();
   const x=(event.clientX-r.left-w/2)/scale,y=(h/2-event.clientY+r.top)/scale;
   if(subject){current.x+=x*(1-before/current.zoom);current.y+=y*(1-before/current.zoom)}
   else{
    const [a,b]=point(event);
    current.x+=(a-center.x)*(1-before/current.zoom);current.y+=(b-center.y)*(1-before/current.zoom);
   }
  }
  update();
 }
 function mode(){
  $("#orbit-mode").setAttribute("aria-pressed",rotate||!!subject);
  $("#orbit-mode").disabled=!!subject;
  $("#flip-part").hidden=!subject;
  $("#inspect-part").setAttribute("aria-pressed",!!subject);
  $("#inspect-part").textContent=subject?"К столу":"Осмотр 360°";
  mat.classList.toggle("inspect-mode",!!subject);
  mat.classList.toggle("orbiting",rotate||!!subject);
  $(".camera-legend").textContent=subject||rotate?"ЛКМ — вращение · ПКМ — сдвиг":"ПКМ — вращение · колесо — масштаб";
  tip.hidden=!subject&&!rotate;
  tip.textContent=subject?subject.name+" · тяните для вращения · Esc — к столу":"Тяните для вращения. Выключите «Вращать», чтобы перемещать детали.";
 }
 function inspect(){
  if(bolt)return;
  settle();
  if(dragging())abortDrag();
  pointer=pan=pinch=null;rotate=false;
  if(subject){subject=null;current=table;release()}
  else{
   subject=focus();current=view;Object.assign(view,defaults(),{tilt:.23,yaw:-.17});
  }
  mode();update();
 }
 function start(e){
  if(bolt)return;
  settle();
  if(e.pointerType==="touch"){
   touches.set(e.pointerId,e);
   if(touches.size>=2){
    e.stopImmediatePropagation();abortDrag();pointer=null;pan=null;
    canvas.setPointerCapture(e.pointerId);
    pinch=distance();return;
   }
  }
  if(pointer||pinch){e.stopImmediatePropagation();return}
  if(e.button===1||e.shiftKey||e.button===2||subject||rotate){
   e.stopImmediatePropagation();e.preventDefault();
   if(dragging())abortDrag();
   canvas.setPointerCapture(e.pointerId);
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:current.yaw,tilt:current.tilt};
   if(e.button===1||e.shiftKey||(e.button===2&&(rotate||subject)))startPan();
  }
 }
 const distance=()=>{
  const [a,b]=touches.values();
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
 };
 function startPan(){pan={x:current.x,y:current.y}}
 function shift(dx,dy){
  const [x,y]=subject?[dx/scale,-dy/scale]:planeOffset(dx/scale,-dy/scale,0);
  current.x=pan.x-x;current.y=pan.y-y;update();
 }
 function move(e){
  if(touches.has(e.pointerId))touches.set(e.pointerId,e);
  if(pinch&&touches.size>=2){
   e.stopImmediatePropagation();
   const d=distance(),[a,b]=touches.values();
   magnify(d/pinch,{clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2});
   pinch=d;return;
  }
  if(!pointer||pointer.id!==e.pointerId)return;
  e.stopImmediatePropagation();
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(pan)shift(dx,dy);
  else{
   const sensitivity=2*Math.PI/Math.max(820,h*1.6);
   const yaw=pointer.yaw-dx*sensitivity,tilt=pointer.tilt-dy*sensitivity;
   wanted={
    yaw:subject?yaw:clamp(yaw,-67*rad,67*rad),
    tilt:clamp(tilt,subject?-89*rad:-58*rad,subject?89*rad:58*rad)
   };
   if(!damping)ease();
  }
 }
 function end(e){
  touches.delete(e.pointerId);
  if(touches.size<2)pinch=null;
  if(pointer?.id===e.pointerId&&pointer){pointer=null;pan=null;e.stopImmediatePropagation()}
 }
 canvas.addEventListener("pointerdown",start,true);
 canvas.addEventListener("pointermove",move,true);
 for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,end,true);
 canvas.addEventListener("contextmenu",e=>e.preventDefault());
 mat.addEventListener("wheel",e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.00145),e)},{passive:false});
 $("#zoom-out").onclick=()=>magnify(.8);
 $("#zoom-in").onclick=()=>magnify(1.25);
 $("#zoom-reset").onclick=()=>magnify(0);
 $("#orbit-mode").onclick=()=>{rotate=!rotate;mode()};
 $("#inspect-part").onclick=inspect;
 $("#flip-part").onclick=()=>{
  if(!subject)return;
  settle();current.yaw+=Math.PI;current.tilt=-current.tilt;
  current.x=current.y=0;update();
 };
 return {
  place,point,startPan,shift,update,inspect,approach,leave,
  get focusing(){return !!bolt},get flying(){return !!transition},
  dispose(){cancelAnimationFrame(transition);cancelAnimationFrame(damping)},
  resize(width,height,arrangement){w=width;h=height;layout=arrangement;if(!transition)update()},
  exit(){if(subject)inspect();else if(rotate){rotate=false;mode()}else return false;return true},
  reset(){if(subject)inspect();rotate=false;mode();magnify(0)},
  get inspecting(){return !!subject}
 };
}
