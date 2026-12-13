import * as T from "three";
import {boardSockets} from "./service-map.js";

// Secondary connector assemblies in the shared HDH measuring frame (mm).
// Separate hinges and flex ends allow the bench to retain their last posture.
// The contact counts and footprints illustrate the mechanism, not the pinout.
export function addSockets(root){
 const joints=new Map();
 const polymer=new T.MeshStandardMaterial({name:"PBT latch",color:0xe8e5d7,roughness:.43});
 const lever=new T.MeshStandardMaterial({name:"PBT lever",color:0x252731,roughness:.38});
 const kapton=new T.MeshStandardMaterial({name:"polyimide",color:0xc16e20,roughness:.41,metalness:.26});
 const gold=new T.MeshStandardMaterial({name:"plated gold",color:0xfdd076,roughness:.27,metalness:.8});
 const tin=new T.MeshStandardMaterial({name:"nickel",color:0xcdd1d1,roughness:.33,metalness:.82});
 function block(parent,m,x,y,z,w,h,d){
  const n=new T.Mesh(new T.BoxGeometry(w,h,d),m);
  n.position.set(x,y,z);parent.add(n);return n;
 }
 function comb(parent,x,y,z,w,h,num,material=gold){
  // Pack all contacts in one draw call.
  const g=new T.BoxGeometry((w-1)/num*.64,h,.07).toNonIndexed(),p=[],n=[];
  for(let i=0;i<num;i++){
   const shift=(i-(num-1)*.5)*(w-1)/num;
   const a=g.attributes.position;
   for(let j=0;j<a.count;j++)p.push(a.getX(j)+shift,a.getY(j),a.getZ(j));
   n.push(...g.attributes.normal.array);
  }
  g.dispose();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(p,3));
  geometry.setAttribute("normal",new T.Float32BufferAttribute(n,3));
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);
 }
 function seat(owner,x,y,z,w,l,angle,pins,key=owner+"_zif_"+x+"_"+y){
  const node=root.getObjectByName(owner);
  if(!node)return;
  const housing=new T.Group(),hinge=new T.Group(),tail=new T.Group();
  node.add(housing);housing.add(hinge,tail);
  housing.scale.setScalar(1/28);housing.rotation.z=angle;
  housing.position.set(x/28,y/28,z/28).sub(node.position);
  // Two jaws around the ribbon. Fingers disappear into the slot when seated.
  block(housing,polymer,0,.41,.145,w,2.1,.67);
  block(housing,polymer,0,1.08,-.32,w,1.15,.45);
  for(const s of [-1,1]){
   block(housing,polymer,s*(w/2-.155),-.19,-.37,.31,1.52,.62);
   block(housing,tin,s*w*.5,.1,0,.41,2.52,.96);
   block(housing,tin,s*(w/2-.12),.36,-.62,.39,.45,.21);
  }
  comb(housing,0,1.65,.445,w,.77,pins,tin);
  comb(housing,0,.47,-.235,w,.87,pins);
  hinge.position.set(0,.35,-.61);
  block(hinge,lever,0,-.55,0,w-.61,1.17,.41);
  block(hinge,lever,0,-1.11,-.19,w-.58,.19,.19);
  block(tail,kapton,0,-l/2-.24,-.31,w-.69,l-.48,.12);
  block(tail,kapton,0,.095,-.31,w-.69,1.23,.12);
  comb(tail,0,.13,-.403,w-.21,1.13,pins);
  comb(tail,0,-l/2-.41,-.347,w-.24,l-1.42,pins);
  block(tail,polymer,0,-1.47,-.413,w-.69,.099,.043);
  block(tail,lever,0,-l+.34,-.402,w-.69,.55,.09);
  housing.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.userData.socket=key;
   mesh.userData.handle=mesh.parent===hinge?"hinge":mesh.parent===tail?"tail":"body";
  });
  joints.set(key,{housing,hinge,tail});
 }
 for(const s of boardSockets)seat(s.owner,s.x,s.y,s.owner==="daughter"?-.5:-.14,s.width,s.length,s.angle,s.pins,s.key);
 seat("duct",22,13,-2.14,4.6,5.8,-Math.PI/2,4);
 seat("slot",34,25,-2.51,6.7,6.94,0,12);
 return joints;
}
