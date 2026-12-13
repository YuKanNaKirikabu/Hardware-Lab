import * as THREE from "three";

// Rectangular softboxes in an equirectangular studio environment. No remote HDR file.
export function studioLight(renderer,scene,key,rim){
  if(!renderer.isWebGLRenderer)return ()=>{};
  const w=256,h=128,texels=new Float32Array(w*h*4);
  const panel=(a,size,power=8)=>Math.exp(-Math.pow(Math.abs(a/size),power));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(y*w+x)*4;
    const overhead=panel(u-.25,.185)*panel(v-.82,.085)*3.1;
    const left=panel(u-.405,.058)*panel(v-.595,.18)*4.2;
    const right=panel(u-.845,.061)*panel(v-.59,.145)*3.4;
    const strip=panel(u-.66,.118)*panel(v-.69,.038)*5.2;
    const floor=panel(v-.16,.19)*.36;
    const grey=.055+.32*v+floor;
    texels[i]=grey+overhead+left+right*.84+strip;
    texels[i+1]=grey+overhead+left*.978+right*.92+strip;
    texels[i+2]=grey*1.08+overhead+left*.91+right+strip;
    texels[i+3]=1;
  }
  const env=new THREE.DataTexture(texels,w,h,THREE.RGBAFormat,THREE.FloatType);
  env.mapping=THREE.EquirectangularReflectionMapping;
  env.needsUpdate=true;
  const filter=new THREE.PMREMGenerator(renderer);
  const target=filter.fromEquirectangular(env);
  filter.dispose();env.dispose();
  scene.environment=target.texture;
  scene.environmentIntensity=.69;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.09;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  for(const light of [key,rim]){
    light.shadow.mapSize.set(1024,1024);
    Object.assign(light.shadow.camera,{left:-5.5,right:5.5,top:5.5,bottom:-5.5,near:.25,far:34});
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.bias=-.00015;light.shadow.normalBias=.007;light.shadow.radius=2.2;
  }
  return ()=>{target.dispose();key.shadow.dispose();rim.shadow.dispose()};
}

const handheld={shell:-1.22,shield:-.85,power:-.5,board:-.12,cooling:-.67,slot:.18,
  screen:.62,buttons:.62,joycons:.62};
export function movement(device,part,node,point,index,radius){
  const offset=node.userData.offset;
  if(["hdh","agb","cgb","catalog"].includes(node.userData.assembly)&&Array.isArray(offset)&&offset.length===3&&
     offset.every(x=>Number.isFinite(x)&&Math.abs(x)<12))return new THREE.Vector3(...offset);
  if(["hybrid","fold","battery"].includes(device.profile)&&Object.hasOwn(handheld,part.id)){
    // Controls and display stay registered to the same face without lateral drift.
    return new THREE.Vector3(0,0,radius*handheld[part.id]);
  }
  const z=(index/Math.max(1,device.parts.length-1)-.5)*radius*2.7;
  const result=new THREE.Vector3(point.x*.65,point.y*.72,z);
  if(result.length()<.05)result.set(0,0,1);
  return result.clampLength(radius*.45,radius*1.55);
}
export function fitsView(role,mode){
  if(mode==="board")return role==="electronics"||role==="silicon";
  if(mode==="inside"||mode==="exploded"||mode==="connections"||mode==="faults")
    return role!=="cover"&&role!=="shield";
  return true;
}
export function autoDirection(mode,amount,dir){
  if(mode==="inside")return dir.set(.047,.105,-1).normalize();
  if(mode==="board")return dir.set(.02,.05,-1).normalize();
  if(mode==="steps")return dir.set(.57,.48,-1).normalize();
  if(mode==="connections"||mode==="faults")return dir.set(.35,.5,-1).normalize();
  if(mode==="exploded")return dir.set(.14+amount*1.66,.25+amount*.36,-1).normalize();
  return dir.set(.29,.32,1).normalize();
}

// Submillimetre grain in model space. Sampling the XY, YZ and ZX projections
// keeps the finish continuous over bevels, independently of printed label UVs.
export function finishSurfaces(root,renderer,units=1){
 if(!renderer.isWebGLRenderer)return ()=>{};
 const n=256,bytes=new Uint8Array(n*n*4);
 let seed=1877;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24);
 for(let y=0;y<n;y++){
  const streak=rand();
  for(let x=0;x<n;x++){
   const k=(y*n+x)*4;
   bytes[k]=rand();bytes[k+1]=rand();bytes[k+2]=.70*streak+.30*rand();bytes[k+3]=255;
  }
 }
 const tex=new THREE.DataTexture(bytes,n,n);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipMapLinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
 const authored=root.children.some(n=>n.userData.assembly==="catalog");
 const seen=new Set();
 root.traverse(node=>{
  if(!node.isMesh)return;
  for(const mat of [].concat(node.material)){
   if(!mat.isMeshStandardMaterial||seen.has(mat))continue;
   seen.add(mat);
   if(mat.map)mat.map.anisotropy=8;
   if(/glass|LCD|legends|silkscreen/.test(mat.name))continue;
   const metal=mat.metalness>.48,grip=/rubber|ABS|PBT|grommet|epoxy|grip|soft feet/.test(mat.name);
   if(!metal&&!grip&&!/FR4|cell label|solder mask|flex|polyimide/.test(mat.name))continue;
   const micro=/^PCB \/|^epoxy|^FR4|^pin-one|solder mask/.test(mat.name);
   const kind=(metal?2:grip?1:0)+(micro?3:0);
   // Catalogue assets carry individual roughness values for each finish. A grip and a
   // polished cap may use the same polymer but have different surface treatments.
   if(authored&&mat.normalMap)continue;
   if(!authored&&/brushed steel/.test(mat.name))mat.roughness=.32;
   if(!authored&&/rubber|thumb grip/.test(mat.name))mat.roughness=.78;
   if(!authored&&/ABS/.test(mat.name)){
    mat.roughness=.48;mat.metalness=.012;mat.envMapIntensity=.72;
   }
   if(!authored&&/solder mask|FR4/.test(mat.name)){
    mat.roughness=.48;mat.metalness=.065;mat.envMapIntensity=.56;
   }
   const scatter=micro?.042:metal?.094:authored?.066:.114;
   mat.customProgramCacheKey=()=>"hdh-finish-"+kind+"-"+units+"-"+scatter;
   mat.onBeforeCompile=shader=>{
    shader.uniforms.finishNoise={value:tex};
    shader.vertexShader="varying vec3 vSurface;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vSurface=position;");
    shader.fragmentShader="varying vec3 vSurface;\nuniform sampler2D finishNoise;\n"+shader.fragmentShader
     .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      vec3 grainCoord = vSurface * ${((micro?3.7:grip?1.22:1.56)/units).toFixed(6)};
      vec3 grain = texture2D(finishNoise,grainCoord.xy + grainCoord.z*vec2(.31,.53)).rgb - 0.5;
      float brush = texture2D(finishNoise,grainCoord.xy*vec2(.09,.54)+grainCoord.z*.18).b-.5;
      float fineBrush = texture2D(finishNoise,grainCoord.xy*vec2(.16,2.1)+grainCoord.z*.64).b-.5;
      brush += fineBrush*.48;
      roughnessFactor = clamp(roughnessFactor + ${micro?"grain.r*.095":metal?"brush*.26+grain.g*.12":"grain.r*.19"},.12,.98);
      diffuseColor.rgb *= 1.0 + ${micro?".034*grain.g":metal?".042*brush":".065*grain.g"};`)
     .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec3 scatter = vec3(grain.r,${metal?"brush":"grain.g"},grain.b);
      normal=normalize(normal+scatter*${scatter.toFixed(3)});`);
   };
  }
 });
 return ()=>tex.dispose();
}
