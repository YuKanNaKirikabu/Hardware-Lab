import * as T from "three";

const clamp=T.MathUtils.clamp;
const rad=Math.PI/180;
const defaults=()=>({x:0,y:0,yaw:0,tilt:0,zoom:1});
const hud='<div class="table-camera">'+
 '<button type="button" class="btn" id="orbit-mode" aria-pressed="false" title="Вращать левой кнопкой. Правая кнопка вращает всегда">Вращать</button>'+
 '<button type="button" class="btn" id="inspect-part" aria-pressed="false" title="Осмотреть выбранную деталь или корпус со всех сторон (F)">Осмотр 360°</button>'+
 '<button type="button" class="btn" id="flip-part" hidden>Перевернуть</button>'+
 '<button type="button" class="btn" id="zoom-out" aria-label="Отдалить">−</button><button type="button" class="btn" id="zoom-reset" title="Вернуть исходный ракурс">100%</button><button type="button" class="btn" id="zoom-in" aria-label="Приблизить">+</button></div>'+
 '<div class="orbit-tip" hidden></div>';

export function tableCamera({mat,camera,canvas,render,focus,release,abortDrag,dragging}){
 const orientation=new T.Quaternion(),delta=new T.Quaternion();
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
 // Table picking and HTML labels both use the same orthographic transform.
 // The inverse maps a client point onto the requested depth, even after orbit.
 function world(x,y,z=0){
  v.set((x-w/2)/scale,(h/2-y)/scale,0);
  const local=(z-center.z-v.y*Math.sin(current.tilt))/Math.cos(current.tilt);
  v.z=local;v.applyQuaternion(camera.quaternion).add(center);
  return [v.x,v.y];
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
  const c=Math.cos(table.yaw),s=Math.sin(table.yaw),t=Math.cos(table.tilt);
  el.style.transform="translate(-50%,-50%) matrix("+[c,s*t,-s,t*c].join(",")+")";
 }
 function update(){
  if(!layout)return;
  const {zoom,tilt,yaw}=current;
  if(subject){
   const {box}=subject;
   box.getCenter(center);
   const m=new T.Matrix4().makeRotationFromQuaternion(orientation).transpose();
   const size=box.clone().applyMatrix4(m).getSize(v);
   scale=zoom*Math.min(w*.85/Math.max(size.x,.13),h*.80/Math.max(size.y,.13),Math.min(w,h)*5);
   center.add(new T.Vector3(current.x,current.y,0).applyQuaternion(orientation));
  }else{
   scale=w/layout.width*zoom;
   const ex=layout.width*.5,ey=layout.height*.5;
   table.x=clamp(table.x,-ex,ex);table.y=clamp(table.y,-ey,ey);
   center.set(table.x,table.y+layout.shift,0);
   mat.style.backgroundSize=[scale/4,scale/4,scale,scale].map(k=>k+"px "+k+"px").join(",");
   mat.style.backgroundPosition=(w/2-center.x*scale)+"px "+(h/2+center.y*scale)+"px";
   mat.classList.toggle("tilted",!!(tilt||yaw));
  }
  if(subject)camera.quaternion.copy(orientation);
  else camera.rotation.set(tilt,0,yaw,"ZXY");
  camera.position.set(0,0,22).applyQuaternion(camera.quaternion).add(center);
  Object.assign(camera,{left:-w/scale/2,right:w/scale/2,top:h/scale/2,bottom:-h/scale/2});
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  $("#zoom-reset").textContent=Math.round(100*zoom)+"%";
  render(scale,!!subject);
 }
 function magnify(k,event){
  if(dragging()||!layout)return;
  if(!k){Object.assign(current,defaults());orientation.identity();update();return}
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
  tip.hidden=!subject&&!rotate;
  tip.textContent=subject?subject.name+" · тяните для вращения · Esc — к столу":"Тяните для вращения. Выключите «Вращать», чтобы перемещать детали.";
 }
 function inspect(){
  if(dragging())abortDrag();
  pointer=pan=pinch=null;rotate=false;
  if(subject){subject=null;current=table;release()}
  else{
   subject=focus();current=view;Object.assign(view,defaults());
   orientation.setFromEuler(new T.Euler(.28,-.14,0,"ZXY"));
  }
  mode();update();
 }
 function start(e){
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
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:current.yaw,tilt:current.tilt,orientation:orientation.clone()};
   if(e.button===1||e.shiftKey)startPan();
  }
 }
 const distance=()=>{
  const [a,b]=touches.values();
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
 };
 function startPan(){pan={x:current.x,y:current.y}}
 function shift(dx,dy){
  const a=dx/scale,b=-dy/scale/(subject?1:Math.cos(current.tilt));
  const c=subject?1:Math.cos(current.yaw),s=subject?0:Math.sin(current.yaw);
  current.x=pan.x-c*a+s*b;current.y=pan.y-s*a-c*b;update();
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
   if(subject){
    const distance=Math.hypot(dx,dy);
    orientation.copy(pointer.orientation);
    if(distance)orientation.multiply(delta.setFromAxisAngle(v.set(-dy,-dx,0).normalize(),distance*.009)).normalize();
   }else{
    current.yaw=pointer.yaw+dx*.009;
    current.tilt=clamp(pointer.tilt+dy*.009,-68*rad,68*rad);
   }
   update();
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
  orientation.multiply(delta.setFromAxisAngle(v.set(0,1,0),Math.PI)).normalize();
  current.x=current.y=0;update();
 };
 return {
  place,point,startPan,shift,update,inspect,
  resize(width,height,arrangement){w=width;h=height;layout=arrangement;update()},
  exit(){if(subject)inspect();else if(rotate){rotate=false;mode()}else return false;return true},
  reset(){if(subject)inspect();rotate=false;mode();magnify(0)},
  get inspecting(){return !!subject}
 };
}
