import {T,shape,mat,separate,opts,PI,resin,black,graphite,shadow,
 disk,wire,assembly,V} from "./core.mjs";
import {materials} from "../mesh-kit.mjs";
import {curves} from "./surfaces.mjs";
import {at,circle,edgeDistance,inset,join,normalAt,skin} from "./skin.mjs";

export const old=["ds1","ds2","ds3"].includes(shape),ds4=shape==="ds4",
 edge=shape==="edge",sense=edge||shape==="sense",ps=old||ds4||sense,
 duke=shape==="duke",classic=shape==="x360",series=shape==="series",one=shape==="xone",
 wired=duke||shape==="ds1"||shape==="ds2";

export const shell=separate("shell",-62),buttons=separate("buttons",66),sticks=separate("sticks",38),
 triggers=separate("triggers",17,0,25),power=separate("power",-43),board=separate("board",-8),
 haptics=separate("haptics",-24,0,-12);
opts.camera=[.26,.39,1];opts.roll=-.12;
opts.exploded=[1.29,.49,1];

export function finish(name,color,roughness,props={},metal=.028){
 const id=mat(name,color,roughness,metal,"grain");
 Object.assign(materials.get(id),props);return id;
}
export const grey=resin("cool grey","#a7a5a1"),china=finish("ABS / pearl white","#edece7",.38),
 lacquer=finish("black lacquer","#14151b",.20,{coat:.62,coatRoughness:.14}),
 polished=finish("clear key resin","#d7dade",.19,{coat:.89,coatRoughness:.12}),
 cyan=finish("diffuser / blue","#308dff",.21,{glow:.93}),
 lime=finish("diffuser / green","#83d341",.28,{glow:.66}),
 led=finish("light pipe","#e2f4ff",.27,{glow:.9}),
 carbon=finish("ABS / graphite","#282a30",.415),onyx=finish("ABS / onyx","#18191c",.36),
 satin=finish("ABS / ceramic","#e3e3e1",.43),
 body=({ds1:grey,ds2:finish("ABS / basalt","#272731",.38),ds3:finish("ABS / smoked","#19191e",.25),
  ds4:carbon,sense:satin,edge:satin,duke:finish("ABS / slate","#242928",.41),
  x360:china,xone:finish("ABS / ash","#2e2f33",.44),series:finish("ABS / charcoal","#252629",.48)})[shape],
 trim=shape==="ds1"?graphite:classic?grey:sense?onyx:old?body:black,
 grips=finish("matte palm texture",edge?"#303134":sense?"#dededb":classic?"#e2dfd9":ps?"#202125":"#202125",.58,
  {normalMap:sense?"grip-symbols":"grip-stipple",normalScale:sense?.69:.64});
export const span=old?48.8:ds4?50:sense?50:duke?52:classic?50:48.2,
 centerY=old?13:ds4?12.4:sense?11.8:duke?8:classic?10:10.1,
 stickX=old?22.5:ds4?23.5:sense?23:duke?31:classic?25:25.7,
 stickY=old?-10:ds4?-9.6:sense?-10.96:duke?-10.7:classic?-8.24:series?-7.96:-8.72;
export const stickAt=s=>s<0&&!ps?[-span,centerY]:[s*stickX,stickY];
export const faceKey=i=>{
 const a=i*PI/2+(duke?.25:0);
 return [span+Math.cos(a)*(ps?12.54:duke?11:10.44),centerY+Math.sin(a)*(ps?12.52:duke?10:10.32)];
};

const paths={
 sense:[[0,37.8],[16,38,33.5,40.5,48.5,40.8],[61,40.8,66,34.3,70.2,21],
  [76.3,1.5,81.7,-27.8,79.7,-43.1],[78.9,-51.8,74.9,-56.6,68.2,-56.6],
  [56.9,-56.6,51.2,-36,38.3,-29.4],[29,-24.4,18,-26,0,-25.1]],
 ds4:[[0,35.9],[16,36,32,38.8,48,38.8],[60,38.8,68,31,72.4,15],
  [77.1,-3,81.3,-22,80.8,-34],[80.4,-45.9,75,-51.5,66,-51.5],
  [55,-51.5,49,-34.5,42,-25],[35,-17,30,-25,19,-24],[13,-23,10,-20,0,-20]],
 duke:[[0,45],[36,45,63,38,71,18],[79,1,86,-32,82,-45],[79,-55,74,-57,66,-56],
  [54,-55,52,-34,41,-29],[29,-23,19,-29,0,-29]],
 x360:[[0,35],[25,35,37,42,50,42],[61,42,65,33,69,21],[74,7,79,-19,77,-40],
  [76,-50,71,-54,64,-54],[54,-54,47,-37,38,-30],[30,-24,14,-23,0,-23]],
 xbox:[[0,39.2],[15,39.2,27,42.9,46,42.9],[57,42.9,62.3,39,66.1,26.8],
  [73.9,2,78.4,-19,76.4,-38],[75.4,-48,71.8,-54.5,65,-54.5],[56,-54.5,49.8,-36.5,39.5,-29.4],
  [32.1,-24.4,21.5,-23.6,0,-23.5]],
};
function silhouette(){
 const [p,...segments]=paths[sense?"sense":ds4?"ds4":duke?"duke":classic?"x360":"xbox"];
 const q=new T.Shape();q.moveTo(...p);
 for(const args of segments)q.bezierCurveTo(...args);
 const n=Math.ceil(q.getLength()/1.37),right=q.getSpacedPoints(n).map(p=>p.toArray());
 return right.concat(right.slice(1,-1).reverse().map(([x,y])=>[-x,y])).reverse();
}
const boundary=silhouette(),distance=edgeDistance(boundary);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const shapeAt=(x,y)=>{
 const hand=smooth(27,58,Math.abs(x)),down=Math.max(0,(-y-3)/54);
 const sweep=(ds4?23:sense?21:classic?14:18)*down**1.62*hand;
 const centre=-2.83-sweep*.76-hand*(2+5*smooth(0,36,y));
 const zTop=16.78-.00085*x*x-.00169*(y-8)**2-sweep*.72+hand*1.72;
 const zBack=-14.84+.00099*y*y-hand*(12.7+6*smooth(-4,28,y))-sweep*.47;
 return [centre,zTop,zBack,hand];
};
function side(x,y,back=false,known){
 const [center,front,rear,hand]=shapeAt(x,y);
 const r=back?10.3+5.23*hand:7.7+5.54*hand;
 const k=Math.min(1,(known??distance(x,y))/r);
 const cap=Math.sqrt(Math.max(0,1-(1-k)**2));
 const z=back?rear:front;
 return center+(back?-1:1)*.34+(z-center)*(.17+.83*cap);
}
export const face=old?()=>13:(x,y)=>side(x,y);
export const back=(x,y)=>side(x,y,true);
const seam=(x,y)=>shapeAt(x,y)[0];
// Align hardware with the tangent plane of the moulded cap.
export function mount(o,x,y,draw,height=face,z=0,reverse=false){
 const n=V(...normalAt(height,x,y,reverse?-1:1)),u=V(reverse?-1:1,0,0);
 const v=n.clone().cross(u).normalize();u.crossVectors(v,n).normalize();
 const rot=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n));
 assembly(o,draw,[0,0,0],rot.toArray(),[x,y,height(x,y)+(reverse?-z:z)]);
}
// Blind wells follow the local curved skin. There is no full face under a cap.
const cutouts=[],insertHoles=[];
export function bore(x,y,r,depth=4,insert=false,n=48){
 if(old)return;
 const loop=circle(x,y,r,n);
 (sense&&insert?insertHoles:cutouts).push(loop);
 const lip=inset(loop,.27),z=Math.min(...loop.map(([u,v])=>face(u,v)))-depth;
 const bottom=at(lip,()=>z);
 join(shell,shadow,[bottom,at(lip,(a,b)=>face(a,b)-.21),at(loop,face)],true);
 disk(shell,shadow,x,y,z+.04,r-.12,.26,"z",n);
}
export function lineOn(o,m,points,h,r=.18,lift=.13){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)));
 const n=Math.max(6,Math.ceil(path.getLength()/2));
 const line=path.getPoints(n).map(p=>[p.x,p.y,h(p.x,p.y)+lift]);
 wire(o,m,line,r,6);
}
export function mould(){
 const contact=inset(boundary,1.72);
 for(const aperture of [...cutouts,...insertHoles]){
  if(aperture.some(([x,y])=>distance(x,y)<1.76))throw Error("Aperture crosses shell seam in "+shape+" at "+aperture[0]);
 }
 const uv=([x,y,z])=>[x/12,-(y+.23*z)/12];
 // Both colours share a single boundary. Splitting the rolled edge at
 // those same indices prevents the two moulds from poking through each other.
 const fascia=edge?lacquer:onyx;
 const end=s=>contact.reduce((k,[x,y],i)=>{
  const d=([a,b])=>(a-61*s)**2+(b+50)**2;
  return d([x,y])<d(contact[k])?i:k;
 },0);
 const l=end(-1),r=end(1);
 const inner=row=>row.slice(l,r+1),outer=row=>row.slice(r).concat(row.slice(0,l+1));
 if(sense){
  const [x,y]=contact[r];
  const curve=curves([-x,y],[-53.8,-39,-48.3,-27.5,-42.71,-16.3],
   [-37.79,-7,-36,-1,-31.8,5.23],[-28.28,13,-31.4,22,-31.6,34.45],[31.6,34.45],
   [31.4,22,28.28,13,31.8,5.23],[36,-1,37.79,-7,42.71,-16.3],[48.3,-27.5,53.8,-39,x,y]);
  curve.curves.pop(); // open seam between the two colours
  const seam=curve.getSpacedPoints(250).slice(1,-1).map(p=>p.toArray());
  const normal=(x,y)=>normalAt(face,x,y);
  skin(shell,body,outer(contact).concat(seam),face,{holes:cutouts,pitch:1.31,uv,normal});
  skin(shell,fascia,inner(contact).concat(seam.reverse()),face,{holes:insertHoles,pitch:1.31,uv,normal});
 }
 for(const bottom of [false,true]){
  const m=bottom?sense?satin:classic?china:duke?body:carbon:body;
  const h=bottom?back:face;
  if(bottom||!sense)skin(shell,m,contact,h,{holes:bottom?[]:cutouts,pitch:1.31,back:bottom,uv,normal:(x,y)=>normalAt(h,x,y,bottom?-1:1)});
  const s=bottom?-1:1;
  const rows=[.0,.07,.17,.28,.46,.74,1.12,1.45,1.72].map((r,i)=>{
   const q=inset(boundary,r);
   return q.map(([x,y])=>{
    const z=side(x,y,bottom,r);
    return [x,y,i===0?seam(x,y)+s*.49:i===1?seam(x,y)+s: i===2?seam(x,y)+s*2.6:i===8?h(x,y):z];
   });
  });
  const norms=rows.map((row,i)=>row.map(([x,y,z],j)=>{
   if(i===rows.length-1)return normalAt(h,x,y,s);
   const p=row[(j+row.length-1)%row.length],q=row[(j+1)%row.length];
   const plus=rows[i+1][j],minus=i?rows[i-1][j]:[x,y,seam(x,y)];
   return V(...q).sub(V(...p)).cross(V(...plus).sub(V(...minus))).normalize().multiplyScalar(s).toArray();
  }));
  if(sense&&!bottom){
   join(shell,m,rows.map(outer),false,uv,norms.map(outer),false);
   join(shell,fascia,rows.map(inner),false,uv,norms.map(inner),false);
  }else join(shell,m,rows,bottom,uv,norms);
 }
 const rings=[[0,-.55],[.32,-.27],[.32,.27],[0,.55]].map(([r,z])=>at(inset(boundary,r),(x,y)=>seam(x,y)+z));
 join(shell,shadow,rings);
}
