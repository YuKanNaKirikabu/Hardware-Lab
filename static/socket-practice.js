// Practice on the actual connector hierarchy, with the same end poses as the bench.
import * as T from "three";

const steps=[
 ["hinge","Поднимите тёмный фиксатор"],
 ["tail","Вытяните шлейф из разъёма"],
 ["tail","Вставьте шлейф до упора"],
 ["hinge","Опустите фиксатор"]
];
const clamp=T.MathUtils.clamp;
export function socketPractice(canvas,camera,joints,hitAt,wake,stopCamera){
 let joint=null,key="",step=0,grab=null,report=()=>{},animation=0;
 const vec=(...a)=>new T.Vector3(...a);
 function pose(t=0){
  if(!joint)return;
  joint.hinge.rotation.x=1.39*(step===0?t:step===3?1-t:step===4?0:1);
  joint.tail.position.y=-2.9*(step===1?t:step===2?1-t:0);
  wake();
 }
 function explain(error){
  if(joint)report(step,error||steps[step]?.[1]||"Готово. Шлейф вставлен, фиксатор закрыт.");
 }
 function animate(from,complete){
  const to=complete?1:0,started=performance.now();
  function frame(now){
   const f=clamp((now-started)/170,0,1);
   pose(from+(to-from)*f*f*(3-2*f));
   if(f<1){animation=requestAnimationFrame(frame);return}
   animation=0;
   if(complete){step++;pose();explain()}
  }
  animation=requestAnimationFrame(frame);
 }
 function end(){
  if(!grab)return;
  const id=grab.id;grab=null;
  if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
 }
 // Measure the on-screen direction anew after each orbit. The lever follows
 // an arc around its actual pivot, the tail slides parallel to the PCB.
 function direction(){
  const {housing,hinge}=joint;
  const tip=vec(0,-1.13,0);
  const a=step===0||step===3?tip.clone().add(hinge.position):vec(0,-1,-.38);
  const b=step===0||step===3?tip.applyAxisAngle(vec(1,0,0),1.39).add(hinge.position):vec(0,-3.9,-.38);
  const start=housing.localToWorld(a).project(camera),finish=housing.localToWorld(b).project(camera);
  const r=canvas.getBoundingClientRect();
  const axis=new T.Vector2((finish.x-start.x)*r.width/2,(start.y-finish.y)*r.height/2);
  if(step>=2)axis.negate();
  return {axis:axis.clone().normalize(),span:clamp(axis.length(),25,95)};
 }
 function down(e){
  if(!joint||step>=4||grab||e.button!==0||e.isPrimary===false)return;
  const hit=hitAt(e)?.object?.userData;
  if(hit?.socket!==key||!["tail","hinge"].includes(hit.handle))return;
  e.stopImmediatePropagation();
  if(animation)return;
  stopCamera();canvas.focus({preventScroll:true});
  if(hit.handle!==steps[step][0]){
   explain(["Шлейф зажат. Сначала поднимите фиксатор.","Фиксатор открыт. Потяните за ленту.","Сначала вставьте шлейф обратно.","Шлейф на месте. Закройте фиксатор."][step]);
   return;
  }
  explain();
  grab={id:e.pointerId,x:e.clientX,y:e.clientY,amount:0,moved:false,...direction()};
  canvas.setPointerCapture(e.pointerId);
 }
 function change(e){
  if(!grab||e.pointerId!==grab.id)return;
  const x=e.clientX-grab.x,y=e.clientY-grab.y;
  if(Math.hypot(x,y)>4)grab.moved=true;
  grab.amount=clamp((x*grab.axis.x+y*grab.axis.y)/grab.span,0,1);
  pose(grab.amount);
 }
 function finish(e){
  if(!grab||e.pointerId!==grab.id)return;
  e.stopImmediatePropagation();
  if(e.type==="pointerup")change(e);
  const pass=e.type==="pointerup"&&(!grab.moved||grab.amount>=.58);
  const t=grab.amount;end();
  if(!pass)explain("Движение не завершено. "+steps[step][1]+".");
  animate(t,pass);
 }
 function enter(e){
  if(e.key!=="Enter"||!joint||e.repeat||animation||grab||step>=4)return;
  e.preventDefault();stopCamera();animate(0,true);
 }
 const bindings={pointerdown:down,pointermove:change,pointerup:finish,pointercancel:finish,lostpointercapture:finish,keydown:enter};
 for(const [type,fn] of Object.entries(bindings))canvas.addEventListener(type,fn,true);
 function select(next,listener){
  if(key!==next||step===4){
   cancelAnimationFrame(animation);animation=0;end();step=0;pose();
   key=next;joint=joints.get(key);
  }
  report=listener;
  explain();
 }
 return {select,dispose(){
  cancelAnimationFrame(animation);end();
  for(const [type,fn] of Object.entries(bindings))canvas.removeEventListener(type,fn,true);
 }};
}
