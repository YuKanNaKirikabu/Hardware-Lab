import * as THREE from "three";
import {autoDirection,fitsView,movement,studioLight,finishSurfaces} from "./studio.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";

import {modelKind} from "./practice.js";
import {paintShell,controllerPaint} from "./finishes.js";
import {addSockets} from "./sockets.js";
import {socketPractice} from "./socket-practice.js";

const clamp=THREE.MathUtils.clamp;
const cameraViews={iso:[.41,.25,1],front:[0,0,1],back:[0,0,-1],side:[1,.04,.05],top:[0,1,.05]};
const connColors={"Питание":0xffbe70,"Сигнал":0xb69aff,"Данные":0x6abbd3,"Механика":0x71d2ae,"Тепло":0xf57946,"Воздух":0x5bc8e3};

function softwareRenderer(canvas) {
 const context = canvas.getContext("2d");
 if(!context) throw new Error("Браузер не предоставляет контекст для 3D");
 const vec=new THREE.Vector3(),world=new THREE.Matrix4(),screen=new THREE.Matrix4();
 const normalMatrix=new THREE.Matrix3(),normal=new THREE.Vector3(),viewWorld=new THREE.Matrix4();
 let frame, depth;

 // Visibility is determined per pixel, including broad faces of thin enclosures.
 const maps=new WeakMap();
 function bitmap(mat){
  const source=mat.map?.image;
  if(!source||!(/^(display|touch|legends |#|maple|mahogany|rosewood)/.test(mat.name)||mat.alphaTest>0))return null;
  if(maps.has(source))return maps.get(source);
  let img=source.data?source:null;
  if(!img)try{
   const temp=document.createElement("canvas");
   temp.width=source.width;temp.height=source.height;
   const ctx=temp.getContext("2d");
   ctx.drawImage(source,0,0);
   img=ctx.getImageData(0,0,temp.width,temp.height);
  }catch{img=null}
  maps.set(source,img);return img;
 }
 function triangle(a,b,c,material,tex,cutoff){
  const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(area>=-1e-6)return;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
  const right=Math.min(frame.width,Math.ceil(Math.max(a[0],b[0],c[0])));
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
  const bottom=Math.min(frame.height,Math.ceil(Math.max(a[1],b[1],c[1])));
  const color=material;
  const du=(b[1]-c[1])/area,dv=(c[1]-a[1])/area;
  for(let y=top;y<bottom;y++){
   let u=du*(left+.5-c[0])+(c[0]-b[0])*(y+.5-c[1])/area;
   let v=dv*(left+.5-c[0])+(a[0]-c[0])*(y+.5-c[1])/area;
   for(let x=left;x<right;x++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const i=y*frame.width+x;
    const z=c[2]+(a[2]-c[2])*u+(b[2]-c[2])*v;
    if(z< -1||z>1||z>=depth[i])continue;
    let r=255,g=255,blue=255;
    if(tex){
     const s=c[3]+u*(a[3]-c[3])+v*(b[3]-c[3]),t=c[4]+u*(a[4]-c[4])+v*(b[4]-c[4]);
     const at=4*(Math.floor((s-Math.floor(s))*tex.width)+Math.floor((t-Math.floor(t))*tex.height)*tex.width);
     if(tex.data[at+3]<cutoff*255)continue;
     r=tex.data[at];g=tex.data[at+1];blue=tex.data[at+2];
    }
    depth[i]=z;
    const light=c[5]+u*(a[5]-c[5])+v*(b[5]-c[5]);
    const shine=c[6]+u*(a[6]-c[6])+v*(b[6]-c[6]);
    frame.data[4*i]=color.r*r*light+shine;
    frame.data[4*i+1]=color.g*g*light+shine;
    frame.data[4*i+2]=color.b*blue*light+shine;
    frame.data[4*i+3]=255;
   }
  }
 }
 return {
  setSize(w,h){
   canvas.width=w;canvas.height=h;
   frame=context.createImageData(w,h);
   depth=new Float64Array(w*h);
  },
  dispose(){frame=null;depth=null},
  render(scene,camera){
   depth.fill(Infinity);frame.data.fill(0);
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   screen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   const lines=[];
   scene.traverseVisible(mesh=>{
    if(!mesh.isMesh&&!mesh.userData.signal)return;
    const geom=mesh.geometry,pos=geom.getAttribute("position");
    world.multiplyMatrices(screen,mesh.matrixWorld);
    const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    const uv=geom.getAttribute("uv"),tex=uv&&bitmap(mat);
    if(!tex&&mat.alphaTest>0&&mat.name.startsWith("legends "))return;
    const points=[],normals=geom.getAttribute("normal");
    normalMatrix.getNormalMatrix(viewWorld.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld));
    const bright=mat.name==="display"||mat.name==="touch";
    const metal=mat.metalness||0,smooth=1-(mat.roughness??1);
    for(let i=0;i<pos.count;i++){
     let light=1,shine=0;
     if(normals&&!bright){
      const {x,y,z}=normal.fromBufferAttribute(normals,i).applyNormalMatrix(normalMatrix);
      const key=Math.max(0,-x*.48+y*.57+z*.669);
      const fill=Math.max(0,x*.74+y*.18+z*.44);
      const strip=Math.max(0,1-Math.abs(y-.31-.12*x)*5);
      light=Math.sqrt(Math.max(.12,.22+.13*y+.21*fill+.85*key));
      shine=(smooth*.72+metal)*(.1+strip**2)*28+Math.max(0,1-Math.abs(z))**4*12;
     }
     vec.fromBufferAttribute(pos,i).applyMatrix4(world);
     points.push([(vec.x+1)*frame.width/2,(1-vec.y)*frame.height/2,vec.z,tex?uv.getX(i):0,tex?uv.getY(i):0,light,shine])
    }
    if(mesh.userData.signal){lines.push([points,mesh.material.color.getStyle()]);return}
    const indices=geom.index?.array;
    const color=mat.color.clone();
    if(mat.emissive&&!bright)color.add(mat.emissive.clone().multiplyScalar(mat.emissiveIntensity));
    color.convertLinearToSRGB();
    for(let i=0;i<(indices?.length??pos.count);i+=3){
     triangle(points[indices?indices[i]:i],points[indices?indices[i+1]:i+1],points[indices?indices[i+2]:i+2],color,tex,mat.alphaTest);
    }
   });
   context.putImageData(frame,0,0);
   for(const [pts,color] of lines){
    context.strokeStyle=color;context.lineWidth=2;context.beginPath();
    pts.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.stroke();
   }
  }
 }
}

// The same HDH scene is opened by the bench, diagrams and investigations.
// Keep only its immutable source in memory. Each view parses its own scene,
// materials and mixer and can dispose them without invalidating the next view.
let liteSource;
export async function sceneSource(url,signal){
 async function read(options){
  const resp=await fetch(url,options);
  if(!resp.ok)throw new Error("Файл модели недоступен");
  return resp.arrayBuffer();
 }
 if(url!=="/assets/models/nintendo-switch-lite-hdh.glb")return read({signal});
 if(!liteSource)liteSource=read({}).catch(e=>{liteSource=null;throw e});
 return liteSource;
}

export function createRenderer(canvas){
 canvas.tabIndex=0;

 let renderer;
 try{
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
  if(!gl)throw new Error("WebGL2");
  renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.setClearColor(0,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;canvas.dataset.renderer="webgl";
 }catch(e){if(canvas.getContext("2d")){renderer=softwareRenderer(canvas);canvas.dataset.renderer="canvas"}else{canvas.remove();throw new Error("Не удалось создать графический контекст")}}
 return renderer;
}

export async function makeViewer(host,d,onPick,onStatus){
 const canvas=document.createElement("canvas");canvas.setAttribute("aria-label","Трёхмерная модель "+d.title);
 host.prepend(canvas);
 const renderer=createRenderer(canvas);
 const kind=modelKind(d),precision=!!kind;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(precision?26:36,1,.014,200),controls=new OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.15;controls.maxDistance=60;controls.minDistance=.5;
 scene.add(new THREE.HemisphereLight(0xfffaf7,0xb7c5dd,precision?.52:.78));
 const light=new THREE.DirectionalLight(0xfff5eb,precision?1.88:2.22);light.position.set(-6,9,10);scene.add(light);
 const rim=new THREE.DirectionalLight(0xe4f0ff,precision?2.08:2.37);rim.position.set(7,8,-11);scene.add(rim);
 const disposeStudio=studioLight(renderer,scene,light,rim);
 if(renderer.isWebGLRenderer){light.castShadow=true;rim.castShadow=true;if(precision)renderer.toneMappingExposure=.86}
 const edgeLight=new THREE.DirectionalLight(0xfff8ef,1.15);
 edgeLight.position.set(-10,-2,-4);scene.add(edgeLight);
 const loader=new GLTFLoader(), ray=new THREE.Raycaster(), pointer=new THREE.Vector2(),nodes=new Map(),home=new Map(),vectors=new Map(),mats=[];
 const links=new THREE.Group();scene.add(links);
 const aborter=new AbortController();let disposed=false,frame=0,last=0,mode="outside",amount=0,chosen="",hidden=new Set(),removed=new Set(),staged=new Set(),activeConn="",fault="",animPart="",animStart=0,model,radius=2,mixer,clips=[],activeClip=null,camGoal=null,targetGoal=null;
 let disposeFinish=()=>{},practice=null;
 let product=false,ready=false,preset="iso",solo="",firstState=true;
 const corners=[];
 function wake(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
 function paint(){
  for(const m of mats){
   const selected=m.id===chosen,bad=mode==="faults"&&m.id===fault;
   if(!m.mat.emissive)continue;
   m.mat.emissive.copy(m.glow);
   m.mat.emissiveIntensity=m.intensity;
   if(bad||selected){
    m.mat.emissive.setHex(bad?0xfa5021:0x8841f8);
    m.mat.emissiveIntensity=bad?.55:.32;
   }
  }
 }
 function updateLinks(){
  if(!links.visible)return;
  for(const line of links.children){
   const {a,b}=line.userData;const p=nodes.get(a)?.getWorldPosition(new THREE.Vector3()),q=nodes.get(b)?.getWorldPosition(new THREE.Vector3());if(!p||!q)continue;
   const arr=line.geometry.attributes.position;
   arr.setXYZ(0,p.x,p.y,p.z+.05);arr.setXYZ(1,(p.x+q.x)/2,(p.y+q.y)/2,Math.max(p.z,q.z)+.31);arr.setXYZ(2,q.x,q.y,q.z+.05);arr.needsUpdate=true;
  }
 }
 function draw(now){
  frame=0;if(disposed)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  let moving=false;
  for(const [id,n] of nodes){
   const base=home.get(id),removedNow=removed.has(id);
   const target=base.clone().addScaledVector(vectors.get(id),amount+(removedNow?1.65:staged.has(id) ? .65 : 0));
   if(translations.has(id))target.add(translations.get(id));
   if(animPart===id&&now-animStart<1150){
    const phase=Math.sin(Math.PI*(now-animStart)/1150)**2,profile=d.profile;
    if(id==="tuners"||id==="controls"||id==="selector")n.rotation.z=n.userData.rot.z+phase*.32;
    else if(id==="sticks"||id==="triggers"||id==="bridge")n.rotation.x=n.userData.rot.x+phase*.26;
    else if(profile==="switch")target.y-=.40*phase;
    else target.z-=.16*phase;
    moving=true;
   }else if(!activeClip)n.rotation.copy(n.userData.rot);
   if(n.position.distanceToSquared(target)>.00002){n.position.lerp(target,.22);moving=true}else n.position.copy(target);
   const info=n.userData.info;
   n.visible=!hidden.has(id)&&(!removedNow||n.position.distanceToSquared(target)>.008);
   if(solo)n.visible=solo===id;
   else if(precision&&!fitsView(n.userData.role,mode))n.visible=false;
   else if(!precision&&mode==="inside"&&!info.internal&&["shell","case","body","top","caps"].includes(id))n.visible=false;
  }
  if(camGoal&&targetGoal){
   // Move round the model when switching faces. A linear path cuts through it.
   const from=camera.position.clone().sub(controls.target),to=camGoal.clone().sub(targetGoal);
   const length=THREE.MathUtils.lerp(from.length(),to.length(),.2);
   const delta=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
   const arc=new THREE.Quaternion().slerp(delta,.2);
   controls.target.lerp(targetGoal,.2);camera.position.copy(from.applyQuaternion(arc)).multiplyScalar(length).add(controls.target);
   moving=true;
   const tolerance=mode==="board"?.000001:.0003;
   if(camera.position.distanceToSquared(camGoal)<tolerance&&controls.target.distanceToSquared(targetGoal)<tolerance){
    camera.position.copy(camGoal);controls.target.copy(targetGoal);camGoal=null;targetGoal=null;
   }
  }
  if(activeClip){
   mixer.update(dt);
   if(!activeClip.isRunning()){activeClip.stop();activeClip=null}
   moving=true
  }
  controls.update();
  if(product){
   // A screen print may be only 0.02 mm above the glass on a metre-wide desk.
   // Preserve the depth precision at overview scale and relax it on approach.
   const near=clamp(camera.position.distanceTo(controls.target)*.028,.014,.48);
   if(Math.abs(camera.near-near)>.0005){camera.near=near;camera.updateProjectionMatrix()}
  }
  scene.updateMatrixWorld(true);updateLinks();renderer.render(scene,camera);
  if(moving)wake();
 }
 controls.addEventListener("change",wake);
 controls.addEventListener("start",()=>{camGoal=null;targetGoal=null});
 canvas.addEventListener("wheel",()=>{preset=null},{passive:true});
 canvas.addEventListener("pointermove",e=>{
  if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5){preset=null;start=null}
 });
 function resize(){const w=Math.max(2,host.clientWidth),h=Math.max(2,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(ready&&preset)setView(preset,true);wake()}
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 function setView(view="iso",instant=false){
  preset=view;
  if(view==="pcb"&&nodes.has("board")){
   const box=new THREE.Box3();
   for(const id of solo?[solo]:["board","microSD","usb","speaker","ports","slot"]){
    const node=nodes.get(id);
    if(!node||hidden.has(id)||!fitsView(node.userData.role,"board"))continue;
    const bounds=new THREE.Box3().setFromObject(node);
    box.union(bounds.translate(home.get(id).clone().sub(node.position)));
   }
   const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const distance=Math.max(size.x/camera.aspect,size.y)*.535/Math.tan(camera.fov*Math.PI/360)+size.z/2;
   camGoal=targetGoal=null;controls.target.copy(center);
   camera.position.copy(center);camera.position.z-=distance;camera.lookAt(center);controls.update();
   wake();return;
  }
  const dir=new THREE.Vector3(...(cameraViews[view]||cameraViews.iso)).normalize();
  // Look across the separated layers instead of through the front layer.
  if(product&&view==="iso"&&amount===0){
   const direction=model.userData.photoView;
   if(direction)dir.fromArray(direction).normalize();
  }else if(precision&&view==="iso")autoDirection(mode,amount,dir);
  else if(view==="iso"&&nodes.size>2){
   const side=new THREE.Vector3(2.65,.88,1).normalize();
   dir.lerp(side,THREE.MathUtils.smoothstep(amount,0,.92)).normalize();
  }
  // Fit each part's target bounds to the perspective frustum, including depth.
  const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize();
  const up=new THREE.Vector3().crossVectors(dir,right);
  const height=Math.tan(camera.fov*Math.PI/360)*(precision||product?.92:.83);
  const width=height*camera.aspect,point=new THREE.Vector3();
  let dist=Math.max(controls.minDistance,radius*1.7);
  for(const {corner,offset,role} of corners){
   if(precision&&role&&!fitsView(role,mode))continue;
   point.copy(corner).addScaledVector(offset,amount);
   const fit=Math.max(Math.abs(point.dot(right))/width,Math.abs(point.dot(up))/height);
   dist=Math.max(dist,point.dot(dir)+fit);
  }
  controls.maxDistance=Math.max(60,dist*2);
  camera.far=Math.max(200,controls.maxDistance+radius*5);
  camera.updateProjectionMatrix();
  const pos=dir.multiplyScalar(dist);const target=new THREE.Vector3();
  if(instant){camGoal=targetGoal=null;controls.target.copy(target);camera.position.copy(pos);camera.lookAt(target);controls.update()}else{camGoal=pos;targetGoal=target}
  wake()
 }
 function pointerPos(e){
  const rect=canvas.getBoundingClientRect();pointer.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 }
 let start=null;
 // A drag is constrained to the camera-facing plane through the grabbed
 // surface, with the original contact offset retained. Panning empty space
 // and orbiting remain available while the move tool is selected.
 const translations=new Map();
 let grabbing=null,moveEnabled=false;
 const hitAt=e=>{
  pointerPos(e);ray.setFromCamera(pointer,camera);
  const objects=[];model.traverseVisible(n=>{if(n.isMesh&&n.userData.part)objects.push(n)});
  return ray.intersectObjects(objects,false)[0];
 };
 canvas.addEventListener("pointerdown",e=>{
  if(!ready||!moveEnabled||e.button!==0||grabbing||!e.isPrimary)return;
  const hit=hitAt(e);if(!hit)return;
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);
  const id=hit.object.userData.part,n=nodes.get(id);
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),hit.point);
  camGoal=targetGoal=null;start=null;
  grabbing={pointer:e.pointerId,id,n,plane,point:n.parent.worldToLocal(hit.point.clone()),original:translations.get(id)?.clone()||new THREE.Vector3()};
  onPick(id);
 },true);
 canvas.addEventListener("pointermove",e=>{
  if(grabbing?.pointer!==e.pointerId||!grabbing)return;
  const {id,n,point,original,plane}=grabbing;
  pointerPos(e);ray.setFromCamera(pointer,camera);
  const now=ray.ray.intersectPlane(plane,new THREE.Vector3());
  if(now){
   const delta=n.parent.worldToLocal(now).sub(point).add(original).clampLength(0,3*radius);
   translations.set(id,delta);preset=null;
   n.position.copy(home.get(id)).addScaledVector(vectors.get(id),amount).add(delta);
   wake();
  }
 });
 function release(e){
  if(!grabbing||e&&e.pointerId!==grabbing.pointer)return;
  const id=grabbing.pointer;grabbing=null;
  if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
 }
 for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,release,true);
 function clearMoves(){release();translations.clear();wake()}
 canvas.addEventListener("pointerdown",e=>{start=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{if(!ready||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;start=null;pointerPos(e);ray.setFromCamera(pointer,camera);
  const hit=hitAt(e);if(hit)onPick(hit.object.userData.part,model.worldToLocal(hit.point.clone()).multiplyScalar(28),hit.object.userData.socket);
 });
 canvas.addEventListener("keydown",e=>{if(e.key==="Home"){setView();e.preventDefault()}});
 function clear(){
  disposed=true;practice?.dispose();aborter.abort();cancelAnimationFrame(frame);observer.disconnect();controls.dispose();mixer?.stopAllAction();
  scene.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose?.()}});
  disposeFinish();disposeStudio();renderer.dispose();renderer.forceContextLoss?.();canvas.remove()
 }
 try{
  const source=await sceneSource(d.model,aborter.signal);
  if(!host.isConnected){clear();return null}
  const asset=await loader.parseAsync(source,"");if(!host.isConnected){clear();return null}
  model=asset.scene;
  if(kind==="hdh"){
   const sockets=addSockets(model);
   practice=socketPractice(canvas,camera,sockets,hitAt,wake,()=>{camGoal=targetGoal=null;start=null});
  }
  clips=asset.animations;scene.add(model);if(clips.length)mixer=new THREE.AnimationMixer(model);
  const box=new THREE.Box3().setFromObject(model);if(box.isEmpty())throw new Error("Сцена без геометрии");
  const center=box.getCenter(new THREE.Vector3());radius=Math.max(.35,box.getBoundingSphere(new THREE.Sphere()).radius);
  const wrapper=new THREE.Group();scene.add(wrapper);wrapper.add(model);wrapper.position.copy(center).multiplyScalar(-1);
  wrapper.updateMatrixWorld(true);
  function frameBounds(bounds,offset,role){
   if(bounds.isEmpty())return;
   for(const x of [bounds.min.x,bounds.max.x])
    for(const y of [bounds.min.y,bounds.max.y])
     for(const z of [bounds.min.z,bounds.max.z])
      corners.push({corner:new THREE.Vector3(x,y,z),offset,role});
  }
  frameBounds(new THREE.Box3().setFromObject(model),new THREE.Vector3());
  for(const [i,p] of d.parts.entries()){
   const n=model.getObjectByName(p.node);if(!n)continue;
   nodes.set(p.id,n);home.set(p.id,n.position.clone());n.userData.info=p;n.userData.rot=n.rotation.clone();
   const bounds=new THREE.Box3().setFromObject(n);
   const c=bounds.getCenter(new THREE.Vector3());
   const direction=movement(d,p,n,c,i,radius);

   vectors.set(p.id,direction);
   const scale=new THREE.Matrix3().setFromMatrix4(n.parent.matrixWorld);
   frameBounds(bounds,direction.clone().applyMatrix3(scale),n.userData.role);
  }
  model.traverse(n=>{if(!n.isMesh)return;let a=n;while(a&&!a.userData.info)a=a.parent;
    if(!a)return;const id=a.userData.info.id;n.userData.part=id;
    n.castShadow=n.receiveShadow=true;
    const clone=m=>{const mat=m.clone();
     if(mat.map)mat.map.anisotropy=4;
     mats.push({id,mat,paint:controllerPaint(d,id,mat),glow:mat.emissive?.clone(),intensity:mat.emissiveIntensity,body:(id==="body"&&(m.name.toLowerCase()===d.color.toLowerCase()||!m.name))});return mat};
    n.material=Array.isArray(n.material)?n.material.map(clone):clone(n.material)
  });
  product=model.children.some(n=>n.userData.assembly==="catalog");
  if(product){
   const authored=model.children.find(n=>n.userData.photoView);
   model.userData.photoView=authored?.userData.photoView;
   camera.fov=27;camera.updateProjectionMatrix();
   if(renderer.isWebGLRenderer)renderer.toneMappingExposure=.86;
  }
  if(precision||product)disposeFinish=finishSurfaces(model,renderer);
  for(const [index,c] of d.connections.entries()){
   if(!nodes.has(c.a)||!nodes.has(c.b))continue;
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(9),3));
   const line=new THREE.Line(g,new THREE.LineBasicMaterial({color:connColors[c.kind]||0xbca7ef,depthTest:false}));
   line.renderOrder=10;line.frustumCulled=false;line.userData={...c,index,signal:true};links.add(line)
  }
  links.visible=false;ready=true;setView("iso",true);
  onStatus(nodes.size===d.parts.length?(canvas.dataset.renderer==="canvas"?"3D · программный рендер":"3D · GLB"):"В модели сопоставлено деталей: "+nodes.size+" / "+d.parts.length);
 }catch(e){clear();throw e}
 function state(s){
  const before=amount,prev=mode,wasSolo=solo;
  solo=s.solo||"";
  mode=s.mode||"outside";amount=s.amount??0;chosen=s.chosen||"";fault=s.fault||"";hidden=new Set(s.hidden||[]);removed=new Set(s.removed||[]);staged=new Set(s.staged||[]);
  controls.minDistance=precision&&mode==="board"?.14:.5;
  if(precision&&prev!==mode&&preset===null)preset="iso";
  if(wasSolo&&!solo)preset="iso";
  if(preset&&(before!==amount||prev!==mode||wasSolo!==solo))setView(preset,firstState);
  firstState=false;
  activeConn=s.conn??"";links.visible=mode==="connections"&&!solo;
  for(const line of links.children)line.visible=activeConn===""||Number(activeConn)===line.userData.index;
  paint();wake()
 }
 return {dispose:clear,state,setView,clearMoves,move(enable){moveEnabled=enable;if(!enable)release()},zoom(f){preset=null;const dir=camera.position.clone().sub(controls.target).multiplyScalar(f);camGoal=controls.target.clone().add(dir.clampLength(controls.minDistance,controls.maxDistance));targetGoal=controls.target.clone();wake()},
 trainSocket(key,onChange){practice?.select(key,onChange)},
 focusFootprint(part,face,overhead=false){
  if(mode!=="board"||!part)return;
  preset=null;
  const {x,y,w,h}=part.foot;
  // Measurements in the shared PCB frame. The GLB is centred in a wrapper.
  const zif=part.type==="zif",origin=new THREE.Vector3(x,y,face-(overhead?.02:.43));
  if(zif)origin.add(new THREE.Vector3(1.37*Math.sin(part.angle),-1.37*Math.cos(part.angle),-.24));
  targetGoal=model.localToWorld(origin.multiplyScalar(1/28));
  const size=zif?Math.max(7.7,(Math.max(7.7,w+.8))/camera.aspect):Math.max(h,w/camera.aspect);
  const distance=Math.max(.31,1.42*size/(56*Math.tan(camera.fov*Math.PI/360)));
  const dir=overhead?new THREE.Vector3(0,0,-1):new THREE.Vector3(.83,.41,-1).normalize();
  if(zif)dir.set(.33,-.74,-1).applyAxisAngle(new THREE.Vector3(0,0,1),part.angle).normalize();
  camGoal=dir.multiplyScalar(distance).add(targetGoal);
  wake();
 },
 focus(id){
  const n=nodes.get(id);if(!n)return;preset=null;
  const box=new THREE.Box3().setFromObject(n);
  const p=box.getCenter(new THREE.Vector3()).add(home.get(id)).addScaledVector(vectors.get(id),amount).sub(n.position);
  if(translations.has(id))p.add(translations.get(id));
  const extent=box.getBoundingSphere(new THREE.Sphere()).radius;
  const distance=Math.max(.68,extent*(solo?1.06:1.55)/(Math.sin(camera.fov*Math.PI/360)*Math.min(1,camera.aspect)));
  const dir=camGoal?camGoal.clone().sub(targetGoal):camera.position.clone().sub(controls.target);
  targetGoal=p;camGoal=dir.normalize().multiplyScalar(distance).add(p);wake()
 },
 color(hex){
  for(const x of mats){
   if(precision)paintShell(x.mat,hex);
   else if(x.paint)x.paint(hex);
   else if(x.body)x.mat.color.set(hex);
  }
  wake();
 },
 animate(id,clip){const item=clips.find(c=>c.name===(clip||"mechanism-"+id));
   activeClip?.stop();activeClip=null;animPart="";
   if(item&&mixer){activeClip=mixer.clipAction(item);activeClip.reset().setLoop(THREE.LoopOnce,1).play()}
 else {animPart=id;animStart=performance.now()}wake()},clips:clips.map(c=>c.name)};
}
