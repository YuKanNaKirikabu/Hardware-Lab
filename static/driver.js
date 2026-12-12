import * as T from "three";
import {motionFor} from "./motion.js";
import {drivePath,tools} from "./service-map.js";

const clamp=T.MathUtils.clamp;
const mm=n=>String(n).replace(".",",")+" мм";
const step=.4;

// The selected GLB mesh is temporarily parented to a spindle in the
// existing scene. Its local transform, owner and visibility are restored
// on exit. Only the concealed thread and the tool have to be generated.
function spindle(scene,head,a,unit){
 const parent=head.parent,saved=head.matrix.clone(),visible=head.visible;
 const root=new T.Group(),shaft=new T.Group(),bit=new T.Group();
 scene.add(root);root.add(shaft);
 root.position.set(-a.x/unit,a.y/unit,-a.z/unit);
 root.rotation.x=-a.side*Math.PI/2;
 scene.updateMatrixWorld(true);
 shaft.attach(head);head.visible=true;
 const extra=new T.Group();extra.scale.setScalar(1/unit);shaft.add(extra);
 extra.add(bit);bit.visible=false;
 const steel=new T.MeshStandardMaterial({color:0xbfc6cf,metalness:.89,roughness:.29});
 const recess=new T.MeshStandardMaterial({color:0x151b20,metalness:.15,roughness:.63});
 const bitMetal=new T.MeshStandardMaterial({color:0x778490,metalness:.87,roughness:.32});
 function add(obj,g,m,z){
  const n=new T.Mesh(g,m);n.position.z=z;n.castShadow=n.receiveShadow=true;obj.add(n);return n;
 }
 function post(obj,r,len,m,z,sides=48){
  add(obj,new T.CylinderGeometry(r,r,len,sides),m,z).rotation.x=Math.PI/2;
 }
 const r=a.r*.47,L=a.length;
 post(extra,a.r*.79,.04,recess,.085);
 post(extra,r*.84,L+.11,steel,-L*.5+.04);
 const helix=[];
 for(let i=0;i<=(L-.21)/step*24;i++){
  const t=i/24*Math.PI*2;
  helix.push(new T.Vector3((r-.035)*Math.cos(t),-(r-.035)*Math.sin(t),-.11-i*step/24));
 }
 add(extra,new T.TubeGeometry(new T.CatmullRomCurve3(helix),helix.length,.09,7,false),steel,0);
 const shape=new T.Shape(drivePath(a.tool,a.r*.94).map(([x,y])=>new T.Vector2(x,y)));
 shape.closePath();
 add(bit,new T.ExtrudeGeometry(shape,{depth:.93,bevelEnabled:false}),bitMetal,.15);
 post(bit,a.r*.6,1.43,bitMetal,1.74);
 post(bit,a.r*.73,6.1,steel,5.34,6);
 bit.rotation.z=a.side?0:Math.PI;
 return {
  root,bit,
  move(lift){
   shaft.position.z=lift*(L+.55)/unit;
   shaft.rotation.z=lift*L/step*2*Math.PI;
   return shaft.position.z+.4/unit;
  },
  dispose(){
   parent.add(head);
   saved.decompose(head.position,head.quaternion,head.scale);
   head.updateMatrix();head.visible=visible;
   scene.remove(root);extra.traverse(o=>o.geometry?.dispose());
   for(const m of [steel,recess,bitMetal])m.dispose();
  }
 };
}

export function driverStation({mat,scene,camera,orbit,entries,draw,attached,unit=28}){
 const canvas=mat.querySelector("canvas");
 const strip=document.createElement("div");
 strip.className="bolt-hud";strip.hidden=true;
 strip.innerHTML='<div class="bolt-info"><strong></strong><span></span></div>'+
  '<button class="btn bolt-back" type="button">К столу · Esc</button>'+
  '<div class="bolt-ring" aria-hidden="true"><i></i></div>'+
  '<div class="bolt-bottom"><div class="bolt-parts"></div><div class="bolt-hint" role="status"></div></div>';
 mat.append(strip);
 const $=sel=>strip.querySelector(sel);
 const ring=$(".bolt-ring"),hint=$(".bolt-hint"),parts=$(".bolt-parts");
 const projected=new T.Vector3();
 let active=null,hand=null,value=0,tip=0,scale=0;
 const center={x:0,y:0};
 function align(s){
  if(!active)return;
  scale=s;
  const {joint,a}=active;
  projected.set(0,0,tip).applyQuaternion(joint.root.quaternion).add(joint.root.position).project(camera);
  center.x=(1+projected.x)*mat.clientWidth/2;
  center.y=(1-projected.y)*mat.clientHeight/2;
  const d=clamp(2*a.r*s/unit+32,56,Math.min(mat.clientWidth,mat.clientHeight)*.75);
  Object.assign(ring.style,{left:center.x+"px",top:center.y+"px",width:d+"px",height:d+"px"});
  ring.style.setProperty("--progress",value*360+"deg");
 }
 function show(t){
  if(!active)return;
  value=clamp(t,0,1);
  tip=active.joint.move(active.a.op==="loosen"?value:1-value);
  align(scale);draw();
 }
 function close(commit=false,dispose=false){
  if(!active)return;
  const {joint,done,restore,drill}=active;
  const activeLength=active.length;
  active=hand=null;strip.hidden=true;
  joint.dispose();restore();
  orbit.leave(dispose||!!drill);
  if(commit)done(activeLength);
  else if(!dispose)canvas.focus({preventScroll:true});
  draw();
 }
 function say(message,wrong=false){
  hint.classList.toggle("wrong",wrong);hint.textContent=message;
 }
 function ready(){
  if(!active||orbit.flying)return false;
  const {a,length,check,note}=active;
  if(a.op==="tighten"&&!length){say("Сначала выберите длину винта в лотке.",true);return false}
  const error=check(a.op,length);
  if(error){say(error,true);return false}
  say(note);return true;
 }
 function open({a,head,drill,label,help,choices,check,done}){
  if(!head||active||orbit.focusing)return;
  const item=entries.get(a.owner),hidden=[];
  const pos=item.pivot.position.clone(),q=item.pivot.quaternion.clone(),size=item.pivot.scale.clone();
  for(const entry of entries.values()){
   if(entry!==item&&!attached(entry.id)){
    hidden.push(entry.pivot);entry.pivot.visible=false;
   }
  }
  if(drill){item.pivot.position.copy(item.home);item.pivot.rotation.set(0,0,0);item.pivot.scale.setScalar(1)}
  const restore=()=>{
   for(const n of hidden)n.visible=true;
   item.pivot.position.copy(pos);item.pivot.quaternion.copy(q);item.pivot.scale.copy(size);
  };
  const joint=spindle(scene,head,a,unit);
  const out=a.op==="loosen",dir=out?"↶":"↷";
  const note=help?(out?"Крутите против часовой стрелки или тяните центр влево.":"Крутите по часовой стрелке или тяните центр вправо."):"Поверните винт в нужную сторону.";
  active={a,check,done,joint,restore,note,length:out||choices.length===1?a.length:null,drill};
  strip.hidden=false;
  $("strong").textContent=label;
  $(".bolt-info span").textContent=tools[a.tool]+(help?" · "+mm(a.length):"");
  $("i").textContent=help?dir:"";
  parts.replaceChildren();
  if(!out)for(const [n,qty] of choices){
   const b=document.createElement("button");
   b.className="btn";b.dataset.mm=n;b.textContent=mm(n)+" ×"+qty;
   b.setAttribute("aria-pressed",active.length===n);
   b.onclick=()=>{
    if(!active)return;
    active.length=n;
    for(const k of parts.children)k.setAttribute("aria-pressed",k===b);
    say(note);
   };
   parts.append(b);
  }
  say(active.length?note:"Выберите длину винта в лотке.");
  value=0;tip=joint.move(out?0:1);
  const offset=new T.Quaternion().setFromEuler(new T.Euler(a.side?(a.side===1?.26:-.26):.24,.19,0,"YXZ"));
  const rotation=joint.root.quaternion.clone().multiply(offset);
  const target=joint.root.position.clone().add(new T.Vector3(0,0,a.length*.4/unit).applyQuaternion(joint.root.quaternion));
  orbit.approach(target,rotation,Math.max(a.r*7.9,a.length*.96,8.5)/unit,align);
  canvas.focus({preventScroll:true});
 }
 function local(e){
  const r=canvas.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 function start(e){
  if(!orbit.focusing)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(!active||hand||e.button!==0)return;
  const p=local(e);
  if(Math.hypot(p.x-center.x,p.y-center.y)>Math.max(51,active.a.r*scale/unit+47)){
   say("Возьмитесь за головку винта.");return;
  }
  if(!ready())return;
  hand={id:e.pointerId,initial:value,motion:motionFor(active.a,p,{...center},{x:1,y:0}),reverse:0};
  canvas.setPointerCapture(e.pointerId);
  active.joint.bit.visible=true;draw();
 }
 function wrong(){
  const error=active.check("",active.length);
  say(error||"Проверьте направление вращения.",true);
 }
 function move(e){
  if(!hand||hand.id!==e.pointerId||!active)return;
  e.stopImmediatePropagation();
  const delta=hand.motion(local(e));
  if(value===0&&delta<0&&(hand.reverse+=delta)<-.15){wrong();hand.reverse=Infinity}
  if(delta>0&&hint.classList.contains("wrong"))say(active.note);
  show(value+delta);
 }
 function end(e){
  if(!hand||hand.id!==e.pointerId||!active)return;
  e.stopImmediatePropagation();
  if(e.type==="pointercancel")show(hand.initial);
  hand=null;active.joint.bit.visible=false;
  if(value>=.975&&e.type==="pointerup")close(true);else draw();
 }
 function key(e){
  if(!orbit.focusing)return false;
  if(e.key==="Escape"){close();return true}
  if(["ArrowLeft","ArrowRight"].includes(e.key)&&ready()){
   const delta=(e.key==="ArrowLeft")===(active.a.op==="loosen")?.125:-.125;
   if(value<=0&&delta<0&&!e.repeat)wrong();
   show(value+delta);
   if(value>=1)close(true);
  }
  return true;
 }
 canvas.addEventListener("pointerdown",start,true);
 canvas.addEventListener("pointermove",move,true);
 for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,end,true);
 $(".bolt-back").onclick=()=>close();
 return {open,key,get keyId(){return active?.a.key},get training(){return !!active?.drill},dispose(){close(false,true);strip.remove()}};
}
