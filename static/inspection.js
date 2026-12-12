import * as T from "three";
import {createRenderer} from "./viewer.js";
import {studioLight,finishSurfaces} from "./studio.js";
import {currentFinish} from "./finishes.js";
import {motionFor} from "./motion.js";
import {drivePath} from "./service-map.js";

// Millimetre-scale inspection window. The joint is framed separately so its
// small moving surfaces remain visible even when the entire table fits on screen.
export function makeInspection(canvas){
 const renderer=createRenderer(canvas),scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,5,-5,.05,95);
 const main=new T.DirectionalLight(0xfff3e5,1.93),edge=new T.DirectionalLight(0xc8eeff,1.03);
 main.position.set(-8,-6,9);edge.position.set(7,6,6);
 scene.add(main,edge,new T.HemisphereLight(0xfafaff,0x697584,.58));
 const release=studioLight(renderer,scene,main,edge);
 if(renderer.isWebGLRenderer){
  main.castShadow=true;main.shadow.mapSize.set(1536,1536);
  Object.assign(main.shadow.camera,{left:-8,right:8,bottom:-8,top:8});
  main.shadow.camera.updateProjectionMatrix();main.shadow.normalBias=.018;
  renderer.toneMappingExposure=.78;scene.environmentIntensity=.5;
 }
 let bit=null,frame=0,body=null,pose=()=>{},clean=()=>{},span=11,angle=0;
 const surface=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
 const metal=surface("nickel",0xbfc6cf,.92,.28),chrome=surface("steel",0xeff4fa,.82,.22);
 const brass=surface("gold",0xf4bc53,.78,.26),dark=surface("epoxy",0x162028,.05,.54);
 const plastic=surface("PBT",0xeceadb,.02,.43),pcb=surface("solder mask",0x0c4938,.08,.48);
 const caseMat=surface("ABS",0x28bfb9,.04,.47),amber=surface("polyimide",0xcf6116,.25,.4);
 const ceramic=surface("MLCC",0xad8562,.08,.54),trace=surface("solder mask",0x14654b,.1,.42);
 const nylon=surface("PBT",0x2a4664,.01,.46);
 const hole=surface("epoxy",0x080a0c,0,.92),copper=surface("copper",0xea8b45,.68,.32);
 function mesh(parent,g,m,x=0,y=0,z=0){
  const n=new T.Mesh(g,m);n.position.set(x,y,z);n.castShadow=n.receiveShadow=true;parent.add(n);return n;
 }
 function block(o,m,x,y,z,w,h,d){
  return mesh(o,new T.BoxGeometry(w,h,d),m,x,y,z);
 }
 function round(o,m,x,y,z,r,h){
  const n=mesh(o,new T.CylinderGeometry(r,r,h,56),m,x,y,z);
  n.rotation.x=Math.PI/2;return n;
 }
 function ring(o,m,z,r,t){
  return mesh(o,new T.TorusGeometry(r,t,10,64),m,0,0,z);
 }
 function board(){
  block(body,pcb,0,0,-.48,30,26,.92);
  // A single mesh for tented copper tracks, including diagonal fan-outs.
  const paths=[];
  function track(x,y,u,v,r=.055){
   const k=r/Math.hypot(u-x,v-y),a=(v-y)*k,b=(x-u)*k;
   paths.push(x-a,y-b,0,x+a,y+b,0,u+a,v+b,0,u+a,v+b,0,u-a,v-b,0,x-a,y-b,0);
  }
  for(const s of [-1,1])for(let i=0;i<6;i++){
   const x=s*(4.8+i*.56);
   track(x,3.8,x,.29,.098);track(x,-.3,x,-2-i*.47);
   track(x,-2-i*.47,x+2*s,-4-i*.47);
   track(x+2*s,-4-i*.47,x+2*s,-8);
   block(body,brass,x,.15,.025,.39,.39,.054);
   block(body,metal,x,.15,.13,.34,.29,.26);
   block(body,i%3?ceramic:dark,x,-.3,.15,.34,.6,.3);
   block(body,metal,x,-.75,.13,.34,.29,.26);
   round(body,brass,x,3.8,.015,.17,.045);
   round(body,hole,x,3.8,.04,.094,.05);
   if(i%3===0){
    block(body,plastic,x+s*.29,-.31,.012,.06,1.64,.04);
    block(body,plastic,x,-1.12,.012,.6,.06,.04);
   }
  }
  block(body,plastic,0,3.22,.018,8.4,.09,.04);
  for(let i=0;i<16;i++){
   const x=-3.75+.5*i,d=x<0?-1:1;
   block(body,brass,x,2.45,.036,.25,1.23,.09);
   track(x,2.4,x,3.65);
   track(x,3.65,x+d*2.7,6.35);
   track(x+d*2.7,6.35,x+d*2.7,12);
   if(i%4===0){
    round(body,trace,x,3.65,.018,.16,.052);
    round(body,hole,x,3.65,.06,.082,.043);
   }
  }
  const layer=new T.BufferGeometry();
  layer.setAttribute("position",new T.Float32BufferAttribute(paths,3));
  layer.computeVertexNormals();mesh(body,layer,trace);
 }
 function fastener(a){
  const r=a.r,L=a.length,shaft=r*.49;
  const carrier=a.owner==="shell"?caseMat:["board","slot","daughter"].includes(a.owner)?pcb:metal;
  if(carrier===pcb)board();
  else block(body,carrier,0,0,-.55,32,28,1.08);
  round(body,carrier,0,0,.06,r*1.72,.14);
  ring(body,carrier===pcb?brass:chrome,.12,r*1.19,.084);
  round(body,hole,0,0,.14,r*1.04,.04);
  ring(body,metal,.18,shaft+.14,.105);
  const bolt=new T.Group();body.add(bolt);
  const face=new T.Shape();
  face.absarc(0,0,r-.052,0,Math.PI*2,false);
  const path=new T.Path(drivePath(a.tool,r).map(([x,y])=>new T.Vector2(x,y)));
  path.closePath();face.holes.push(path);
  mesh(bolt,new T.ExtrudeGeometry(face,{depth:.47,bevelEnabled:true,bevelSegments:3,
   bevelThickness:.075,bevelSize:.052,curveSegments:26}),a.tool==="y"?metal:chrome,0,0,.05);
  round(bolt,hole,0,0,.06,r*.79,.04);
  round(bolt,metal,0,0,-L/2,shaft*.86,L);
  const helix=[],pitch=.4;
  for(let i=0;i<=Math.floor((L-.22)/pitch*21);i++){
   const t=i/21*Math.PI*2;helix.push(new T.Vector3((shaft-.03)*Math.cos(t),-(shaft-.03)*Math.sin(t),-.13-i*pitch/21));
  }
  mesh(bolt,new T.TubeGeometry(new T.CatmullRomCurve3(helix),helix.length,Math.min(.102,r*.091),6,false),chrome);
  // Visible bit keyed to the same drive path as the recess.
  bit=new T.Group();bolt.add(bit);bit.visible=false;
  const profile=new T.Shape(drivePath(a.tool,r*.91).map(([x,y])=>new T.Vector2(x,y)));
  profile.closePath();
  mesh(bit,new T.ExtrudeGeometry(profile,{depth:1.04,bevelEnabled:false}),chrome,0,0,.2);
  round(bit,metal,0,0,1.76,r*.61,1.24);
  mesh(bit,new T.CylinderGeometry(r*.78,r*.78,3.8,6),chrome,0,0,4.2).rotation.x=Math.PI/2;
  for(let i=0;i<3;i++)ring(bit,dark,2.88+i*.23,r*.76,.056);
  grip=bolt;anchor=new T.Vector3(0,0,.59);axis=new T.Vector3(1,0,0);
  const rise=L+.6;
  span=8.5;
  // Lower the camera as the screw comes out so that its thread and the
  // depth of the seat can be compared from the same view.
  return t=>{
   const lift=a.op==="loosen"?t:1-t;
   bolt.position.z=.19+rise*lift;
   bolt.rotation.z=lift*L/pitch*2*Math.PI;
   frameAt(.31+rise*lift*.52,0,.38+lift*.52);
  };
 }
 function socket(a){
  const zif=a.kind==="zif",coax=a.kind==="coax",clip=a.kind==="clip";
  const opening=["open","out","unplug","unclip"].includes(a.op);
  const hinged=zif&&(a.op==="open"||a.op==="close");
  const moving=new T.Group(),bar=new T.Group();body.add(moving,bar);
  if(clip){
   block(body,caseMat,0,-3.23,.25,18,6.1,.7);
   block(body,caseMat,0,-.58,1.15,18,.77,1.6);
   block(body,dark,0,-.54,1.15,3,.77,.9);
   block(moving,caseMat,0,3.33,1.82,18,6,.86);
   block(moving,caseMat,0,.56,.58,2.92,1.02,2);
   block(moving,caseMat,0,-.13,.53,2.92,.68,.48);
  }else if(coax){
   board();
   round(body,chrome,0,0,.26,1.68,.46);
   ring(body,brass,.58,1.14,.18);
   round(body,plastic,0,0,.54,.91,.35);round(body,brass,0,0,.79,.19,.55);
   round(moving,brass,0,0,.41,1.51,.49);
   ring(moving,metal,.061,1.27,.14);
   block(moving,brass,0,-1.44,.36,1.39,1.83,.63);
   mesh(moving,new T.CylinderGeometry(.42,.42,8,24),a.label?.includes("белый")?plastic:dark,0,-6,.36).userData.wire=true;
  }else if(zif){
   board();
   block(body,plastic,0,1.15,.42,8.46,2.1,.79);
   block(body,hole,0,.036,.55,7.68,.22,.59);
   for(const s of [-1,1]){
    block(body,plastic,s*4.02,.06,.5,.5,2.22,1.03);
    block(body,metal,s*4.27,.15,.36,.25,1.45,.7);
   }
   for(let i=0;i<16;i++){
    const x=-3.75+i*.5;
    block(body,brass,x,1.63,.88,.25,1,.24);
    block(moving,copper,x,-4.8,.35,.21,8.5,.055);
    block(moving,brass,x,-.35,.39,.33,1.26,.06);
   }
   block(moving,amber,0,-4.41,.25,8,9.45,.16);
   block(moving,plastic,0,-1.61,.39,8,.112,.046);
   block(bar,dark,0,-.6,.02,7.8,1.24,.4);
   block(bar,metal,0,-1.21,.17,7.61,.1,.11);
   bar.position.set(0,.28,.84);
  }else{
   board();
   block(body,dark,0,0,.42,7,3.85,.78);
   block(body,hole,0,-.1,.82,6.38,3.02,.1);
   for(let i=0;i<5;i++){
    const x=(i-2)*1.13;
    block(body,brass,x,.15,.96,.32,2.66,.25);
    block(moving,brass,x,.27,.54,.55,1.61,.18);
    mesh(moving,new T.CylinderGeometry(.41,.41,7,16),i<2?dark:i===2?plastic:amber,x,-4,.32).userData.wire=true;
   }
   block(moving,plastic,0,0,.12,6.78,2.97,.78);
   for(const s of [-1,1])block(moving,metal,3.3*s,0,.35,.18,2.89,.44);
  }
  grip=hinged?bar:moving;
  anchor=new T.Vector3(0,hinged?-1.12:zif?-1.81:clip?.52:0,hinged?.24:zif?.42:clip?1.42:.56);
  axis=hinged?new T.Vector3(0,.94,1.17):zif?new T.Vector3(0,-3.1,0):new T.Vector3(0,clip?.51:0,clip?2.5:3.53);
  if(!opening)axis.negate();
  if(zif){
   bit=new T.Group();grip.add(bit);bit.visible=false;
   // Show the nylon tool on the moving surface only during contact.
   if(hinged){
    const edge=new T.Shape();
    edge.moveTo(-.63,0);edge.lineTo(.63,0);edge.lineTo(1,-2.36);
    edge.lineTo(1,-9);edge.lineTo(-1,-9);edge.lineTo(-1,-2.36);edge.closePath();
    mesh(bit,new T.ExtrudeGeometry(edge,{depth:.28,bevelEnabled:true,bevelSize:.05,bevelThickness:.062,bevelSegments:2}),nylon);
    bit.position.set(1.47,-1.21,.04);
    bit.rotation.set(-.37,.1,.42);
   }else{
    for(const z of [-1,1]){
     const arm=block(bit,nylon,0,-3.3,z*.31,.53,6.61,.23);arm.rotation.x=-z*.055;
     block(bit,nylon,0,-.28,z*.164,.42,.55,.18);
    }
    bit.position.set(3.52,-1.95,.32);bit.rotation.z=.92;
   }
  }
  span=clip?9.5:zif?11.2:10.1;
  return t=>{
   const u=opening?t:1-t;
   if(zif){
    const hinge=a.op==="open"||a.op==="close";
    bar.rotation.x=-(hinge?u:1)*1.39;
    if(hinged&&bit)bit.rotation.x=-.37-bar.rotation.x*.86;
    moving.position.y=hinge?0:-u*3.1;
   }else if(clip)moving.position.set(0,.51*u,2.5*u);
   else moving.position.z=.87+u*3.53;
   frameAt(zif?.55:1.55,0,zif?.68:.88);
  };
 }
 function frameAt(z,rotation,tilt){
  const az=.18+angle+rotation;
  tilt=T.MathUtils.clamp(tilt+slant,.1,1.46);
  camera.position.set(23*Math.sin(az)*Math.sin(tilt),-23*Math.cos(az)*Math.sin(tilt),z+23*Math.cos(tilt));
  camera.up.set(-Math.sin(az),Math.cos(az),0);camera.lookAt(0,0,z);
 }
 let value=0,lastWidth=0,lastHeight=0;
 function render(){
  const w=Math.max(canvas.clientWidth,8),h=Math.max(canvas.clientHeight,8);
  const height=Math.max(span,span*1.1*h/w)/zoom;
  Object.assign(camera,{top:height/2,bottom:-height/2,left:-height*w/h/2,right:height*w/h/2});
  camera.updateProjectionMatrix();
  if(w!==lastWidth||h!==lastHeight){renderer.setSize(w,h,false);lastWidth=w;lastHeight=h}
  pose(value);renderer.render(scene,camera);tracker();
 }
 function clear(){
  cancelAnimationFrame(frame);clean();
  if(body){scene.remove(body);body.traverse(n=>n.geometry?.dispose());body=null}
 }
 const observer=new ResizeObserver(()=>{if(body&&canvas.clientWidth)render()});observer.observe(canvas);
 const marker=document.createElement("i");
 marker.className="joint-handle";marker.setAttribute("aria-hidden","true");canvas.after(marker);
 let active,callbacks,anchor,grip,axis,hand=null,busy=false,zoom=1,slant=0;
 const vec=new T.Vector3(),probe=new T.Raycaster();
 function screen(v){
  v.project(camera);
  return {x:(1+v.x)*lastWidth/2,y:(1-v.y)*lastHeight/2};
 }
 function position(){
  return screen(grip.localToWorld(vec.copy(anchor)));
 }
 function tracker(){
  const p=position();
  const end=screen(grip.localToWorld(vec.copy(anchor)).add(axis));
  const d={x:end.x-p.x,y:end.y-p.y};
  marker.style.left=p.x+"px";marker.style.top=p.y+"px";
  marker.style.setProperty("--dir",Math.atan2(d.y,d.x)+"rad");
  marker.style.setProperty("--done",value*360+"deg");
  callbacks.progress(value);
  return {p,d};
 }
 function local(e){
  const r=canvas.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 function onGrip(p){
  probe.setFromCamera(new T.Vector2(p.x*2/lastWidth-1,1-p.y*2/lastHeight),camera);
  return probe.intersectObject(grip,true).some(hit=>hit.object.visible&&hit.object.userData.wire!==true);
 }
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{
  e.preventDefault();if(!hand&&!busy&&body){zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0012),.65,3);render()}
 };
 canvas.addEventListener("pointerdown",e=>{
  if(hand||busy||!body)return;
  const start=local(e),{p,d}=tracker();
  const screw=active.kind==="screw",dist=Math.hypot(start.x-p.x,start.y-p.y);
  const target=e.button===0&&(dist<=(screw?Math.min(lastHeight,lastWidth)*.32:20)||onGrip(start));
  if(target&&!callbacks.check())return;
  canvas.setPointerCapture(e.pointerId);
  hand={id:e.pointerId,start,spin:angle,slant,initial:value,motion:target?motionFor(active,start,p,d):null,wrong:0};
  if(target){canvas.classList.add("acting");if(bit)bit.visible=true;render()}
 });
 canvas.addEventListener("pointermove",e=>{
  if(!hand||hand.id!==e.pointerId||busy)return;
  const p=local(e);
  if(hand.motion){
   const delta=hand.motion(p);
   if(value<=.001&&delta<0){
    hand.wrong+=delta;
    if(hand.wrong<-.12){callbacks.reject();hand.wrong=Infinity}
   }
   value=T.MathUtils.clamp(value+delta,0,1);
  }else{
   angle=hand.spin+(p.x-hand.start.x)*.011;
   slant=T.MathUtils.clamp(hand.slant+(p.y-hand.start.y)*.007,-.48,.57);
  }
  render();
 });
 function end(e){
  if(!hand||hand.id!==e.pointerId)return;
  const old=hand;hand=null;
  canvas.classList.remove("acting");
  if(!old.motion)return;
  if(e.type==="pointercancel")value=old.initial;
  if(bit)bit.visible=false;
  if(value>.972&&e.type==="pointerup"){
   value=1;render();callbacks.finish();return;
  }
  render();
 }
 for(const type of ["lostpointercapture","pointerup","pointercancel"])canvas.addEventListener(type,end);
 return {
  show(a,hooks){
   clear();body=new T.Group();scene.add(body);value=angle=slant=0;zoom=1;
   active=a;callbacks=hooks;hand=bit=null;busy=false;
   caseMat.color.set(currentFinish());
   pose=a.kind==="screw"?fastener(a):socket(a);
   marker.hidden=!hooks.guided;
   marker.classList.toggle("twist",a.kind==="screw");
   marker.textContent=a.op==="loosen"?"↶":a.op==="tighten"?"↷":"→";
   clean=finishSurfaces(body,renderer,28);render();
  },
  animate(end){
   busy=true;
   const start=performance.now(),from=value;
   const duration=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?0:from===1?150:660;
   function step(now){
    const t=duration?Math.min(1,(now-start)/duration):1;
    value=from+(1-from)*t*t*(3-2*t);render();
    if(t<1)frame=requestAnimationFrame(step);else end();
   }
   frame=requestAnimationFrame(step);
  },
  dispose(){
   clear();marker.remove();observer.disconnect();
   for(const m of [metal,chrome,brass,dark,plastic,pcb,caseMat,amber,hole,copper,ceramic,trace,nylon])m.dispose();
   release();renderer.dispose();renderer.forceContextLoss?.();
  }
 };
}
