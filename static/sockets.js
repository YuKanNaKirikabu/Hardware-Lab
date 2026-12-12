import * as T from "three";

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
 function comb(parent,x,y,z,w,h,num){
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
  const mesh=new T.Mesh(geometry,gold);mesh.position.set(x,y,z);parent.add(mesh);
 }
 function seat(owner,x,y,z,w,l,angle,pins){
  const node=root.getObjectByName(owner);
  if(!node)return;
  const housing=new T.Group(),hinge=new T.Group(),tail=new T.Group();
  node.add(housing);housing.add(hinge,tail);
  housing.scale.setScalar(1/28);housing.rotation.z=angle;
  housing.position.set(x/28,y/28,z/28).sub(node.position);
  block(housing,polymer,0,.62,0,w,1.96,.96);
  for(const s of [-1,1])block(housing,tin,s*w*.5,.1,0,.41,2.52,1);
  comb(housing,0,1.64,-.28,w,1.11,pins);
  hinge.position.set(0,.35,-.61);
  block(hinge,lever,0,-.55,0,w-.56,1.19,.47);
  block(tail,kapton,0,-l/2,-.33,w-.58,l,.14);
  comb(tail,0,-l/2,-.44,w,l-.21,pins);
  block(tail,polymer,0,-1.47,-.51,w-.56,.1,.05);
  block(tail,lever,0,-l+.34,-.51,w-.69,.51,.08);
  joints.set(owner+"_zif_"+x+"_"+y,{hinge,tail});
 }
 seat("daughter",-75,22,-.48,5,11,Math.PI,6);
 seat("daughter",-88,-27,-.8,7.4,6.45,0,12);
 seat("daughter",-78,5,-.51,5,5.6,-Math.PI/2,5);
 seat("board",71,-5,-.82,5.2,7.8,Math.PI/2,5);
 seat("duct",22,13,-2.14,4.6,5.8,-Math.PI/2,4);
 seat("slot",34,25,-2.51,6.7,6.94,0,12);
 return joints;
}
