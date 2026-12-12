import * as T from "three";
import {createRenderer} from "./viewer.js";
import {studioLight,finishSurfaces} from "./studio.js";
import {drivePath} from "./service-map.js";

// Millimetre-scale inspection window. The joint is framed separately so its
// small moving surfaces remain visible even when the entire table fits on screen.
export function makeInspection(canvas){
 const renderer=createRenderer(canvas),scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,5,-5,.05,95);
 const main=new T.DirectionalLight(0xfff3e5,2.1),edge=new T.DirectionalLight(0xc8eeff,1.3);
 main.position.set(-5,-5,13);edge.position.set(6,5,7);
 scene.add(main,edge,new T.HemisphereLight(0xfafaff,0x697584,.58));
 const release=studioLight(renderer,scene,main,edge);
 if(renderer.isWebGLRenderer){main.castShadow=true;main.shadow.mapSize.set(1024,1024)}
 let frame=0,body=null,pose=()=>{},clean=()=>{},span=11,angle=0;
 const surface=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
 const metal=surface("nickel",0xbfc6cf,.92,.28),chrome=surface("steel",0xeff4fa,.82,.22);
 const brass=surface("gold",0xf4bc53,.78,.26),dark=surface("epoxy",0x162028,.05,.54);
 const plastic=surface("PBT",0xeceadb,.02,.43),pcb=surface("solder mask",0x0d614c,.16,.48);
 const caseMat=surface("ABS",0x28bfb9,.04,.47),amber=surface("polyimide",0xcf6116,.25,.4);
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
  for(const s of [-1,1])for(let i=0;i<6;i++){
   const x=s*(4.8+i*.55);
   block(body,brass,x,1.5,.018,.28,2,.06);
   block(body,metal,x,.15,.13,.34,.29,.26);
   block(body,i%3?plastic:dark,x,-.3,.15,.34,.6,.3);
   block(body,metal,x,-.75,.13,.34,.29,.26);
   round(body,brass,x,3.8,.015,.17,.045);
   round(body,hole,x,3.8,.04,.094,.05);
   block(body,pcb,x,-4.95,.016,.27,7.3,.06);
  }
  block(body,plastic,0,3.22,.018,8.4,.09,.04);
  for(let i=0;i<16;i++)block(body,brass,-3.74+.5*i,2.45,.036,.25,1.23,.09);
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
   mesh(moving,new T.CylinderGeometry(.42,.42,8,24),dark,0,-6,.36);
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
    mesh(moving,new T.CylinderGeometry(.41,.41,7,16),i<2?dark:i===2?plastic:amber,x,-4,.32);
   }
   block(moving,plastic,0,0,.12,6.78,2.97,.78);
   for(const s of [-1,1])block(moving,metal,3.3*s,0,.35,.18,2.89,.44);
  }
  span=clip?9.5:10.1;
  return t=>{
   const u=["open","out","unplug","unclip"].includes(a.op)?t:1-t;
   if(zif){
    const hinge=a.op==="open"||a.op==="close";
    bar.rotation.x=-(hinge?u:1)*1.39;
    moving.position.y=hinge?0:-u*3.1;
   }else if(clip)moving.position.set(0,.51*u,2.5*u);
   else moving.position.z=.87+u*3.53;
   frameAt(zif?.61:1.55,0,zif?.67:.88);
  };
 }
 function frameAt(z,rotation,tilt){
  const az=.18+angle+rotation;
  camera.position.set(23*Math.sin(az)*Math.sin(tilt),-23*Math.cos(az)*Math.sin(tilt),z+23*Math.cos(tilt));
  camera.up.set(-Math.sin(az),Math.cos(az),0);camera.lookAt(0,0,z);
 }
 let value=0,lastWidth=0,lastHeight=0;
 function render(){
  const w=Math.max(canvas.clientWidth,8),h=Math.max(canvas.clientHeight,8);
  const height=Math.max(span,span*1.1*h/w);
  Object.assign(camera,{top:height/2,bottom:-height/2,left:-height*w/h/2,right:height*w/h/2});
  camera.updateProjectionMatrix();
  if(w!==lastWidth||h!==lastHeight){renderer.setSize(w,h,false);lastWidth=w;lastHeight=h}
  pose(value);renderer.render(scene,camera);
 }
 function clear(){
  cancelAnimationFrame(frame);clean();
  if(body){scene.remove(body);body.traverse(n=>n.geometry?.dispose());body=null}
 }
 const observer=new ResizeObserver(()=>{if(body&&canvas.clientWidth)render()});observer.observe(canvas);
 let x=null;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX};
 canvas.onpointermove=e=>{if(x!==null){angle+=(e.clientX-x)*.012;x=e.clientX;render()}};
 canvas.onlostpointercapture=canvas.onpointerup=()=>{x=null};
 return {
  show(a){
   clear();body=new T.Group();scene.add(body);value=angle=0;
   pose=a.kind==="screw"?fastener(a):socket(a);
   clean=finishSurfaces(body,renderer);render();
  },
  animate(end){
   const start=performance.now(),duration=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?0:660;
   function step(now){
    const t=duration?Math.min(1,(now-start)/duration):1;
    value=t*t*(3-2*t);render();
    if(t<1)frame=requestAnimationFrame(step);else end();
   }
   frame=requestAnimationFrame(step);
  },
  dispose(){
   clear();observer.disconnect();
   for(const m of [metal,chrome,brass,dark,plastic,pcb,caseMat,amber,hole,copper])m.dispose();
   release();renderer.dispose();renderer.forceContextLoss?.();
  }
 };
}
