// The copper land stays on the board when a chip is lifted in the viewer.
// All heights are measured outwards from the actual board face, in mm.
import * as T from "../static/vendor/three/three.module.min.js";
import {mat,box,add,disk,rounded,parts} from "./mesh-kit.mjs";
const copper=mat("PCB / land","#d8ac64",.29,.82);
const tin=mat("PCB / fillet","#c1c6c6",.28,.77);
const metal=mat("PCB / lead","#bdc4ca",.24,.86);
const alloy=mat("PCB / cap","#a5aaab",.33,.75);
const solder=mat("PCB / ball","#bababa",.27,.83);
const mould=mat("epoxy / small IC","#292c30",.46,.06);
const dimple=mat("pin-one index","#626568",.5,.09);
const resistor=mat("ceramic / resistor","#323338",.49,.08);
const ceramic=mat("ceramic / MLCC","#b6a17f",.47,.08);

export function pcbUV({left,right,bottom,top}){
 return (p,n)=>{
  if(Math.abs(n.z)<.999)return [.001,.001];
  const v=(top-p.y)/(top-bottom);
  return [(right-p.x)/(right-left),n.z<0?v*2/3:(2+v)/3];
 };
}

function section(points,width){
 const path=new T.Shape(points.map(([u,height])=>new T.Vector2(u,-height)));
 path.closePath();
 const g=new T.ExtrudeGeometry(path,{depth:width,bevelEnabled:false});
 return g.translate(0,0,-width/2);
}
// Single, continuous strip from the mould line to a flat foot. The
// underlying solder has a raised toe and heel and wets both surfaces.
const leadProfile=[[-1.065,.55],[-.71,.55],[-.63,.526],[-.57,.46],[-.395,.205],
 [-.345,.169],[-.28,.16],[.23,.16],[.23,.067],[-.28,.067],[-.4,.089],[-.475,.147],
 [-.645,.398],[-.689,.44],[-.735,.45],[-1.065,.45]];
const bend=section(leadProfile,.233);
const tallBend=section(leadProfile.map(([x,z])=>[x,z>.35?z+.35:z]),.233);
const fillet=section([[-.467,.029],[-.409,.17],[-.33,.118],[-.274,.079],
 [.194,.079],[.237,.133],[.284,.072],[.355,.041],[.355,.029]],.295);
const endJoint=section([[-.25,.029],[-.25,.087],[.084,.092],[.108,.22],
 [.161,.176],[.218,.09],[.299,.047],[.323,.029]],.89);
const ball=new T.SphereGeometry(1,8,5);
const HALF=Math.PI/2;

// A narrow fillet catches the studio lights along the ceramic and end caps.
// Share geometry among equal packages, including the seam vertices.
const bevels=new Map();
function smd(board,finish,x,y,z,w,h,d,angle=0){
 const key=[w,h,d].join(",");
 if(!bevels.has(key)){
  const g=new T.BoxGeometry(1,1,1,3,3,3);
  const {position,normal,uv}=g.attributes;
  const radius=.036,v=new T.Vector3(),n=new T.Vector3();
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i);
   n.set(...v.toArray().map(a=>Math.abs(a)>.45?Math.sign(a):0)).normalize();
   v.set(Math.sign(v.x)*(w/2-radius),Math.sign(v.y)*(h/2-radius),Math.sign(v.z)*(d/2-radius));
   v.addScaledVector(n,radius);
   position.setXYZ(i,v.x,v.y,v.z);
   normal.setXYZ(i,n.x,n.y,n.z);
   uv.setXY(i,.5,.5);
  }
  bevels.set(key,g);
 }
 add(board,finish,bevels.get(key),x,y,z,[0,0,angle]);
}

export function populate(board,layout){
 const z=layout.face,gb=layout.code==="cgb"||layout.code==="agb";
 for(const {id,type,x,y,w,h,pads} of layout.parts){
  const owner=parts.get(id);
  if(!owner)throw Error("Missing PCB owner "+id);
  if(type==="bga"){
   for(const [u,v] of pads){
    disk(board,copper,u,v,z-.016,.208,.036,"z",10);
    add(owner,solder,ball,u,v,z-.128,undefined,[.151,.151,.11]);
   }
   continue;
  }
  if(type==="lead"&&owner===board){
   rounded(owner,mould,x,y,z-.555,w,h,.84,.231,.09,3);
   disk(owner,dimple,x+w/2-.6,y-h/2+.6,z-.976,.213,.027,"z",16);
  }
  if(type==="R"||type==="C"){
   const height=type==="C"?.49:.355;
   smd(board,type==="C"?ceramic:resistor,x,y,z-.094-height/2,w,h,height);
  }
  for(const [u,v,dx,dy] of pads){
   const angle=Math.atan2(dy,dx);
   const rotation=[HALF,0,angle,"ZXY"];
   if(type==="lead"){
    box(board,copper,u,v,z-.016,.929,.358,.036,[0,0,angle]);
    add(owner,metal,gb?tallBend:bend,u,v,z,rotation);
    add(owner,tin,fillet,u,v,z,rotation);
   }else{
    const width=dx?h:w,depth=type==="C"?.54:.405;
    box(board,copper,u,v,z-.016,.724,width+.103,.036,[0,0,angle]);
    smd(board,alloy,u,v,z-.067-depth/2,.287,width+.042,depth,angle);
    add(board,tin,endJoint,u,v,z,rotation,[1,1,(width+.05)/.89]);
   }
  }
 }
}
