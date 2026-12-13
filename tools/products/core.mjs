// Front-facing model space. Subassemblies stay attached to their catalogue nodes.
import fs from "node:fs";
import path from "node:path";
import * as T from "../../static/vendor/three/three.module.min.js";
import {mat,part,parts,add,box,disk,torus,turn,wire,rounded,ring,outline,hole,extrude,poly,decal} from "../mesh-kit.mjs";
export {T,mat,part,parts,add,box,disk,torus,turn,wire,rounded,ring,outline,hole,extrude,poly,decal};
export const dir=process.argv[2],d=JSON.parse(fs.readFileSync(path.join(dir,"device.json"),"utf8"));
export const shape=d.shape,PI=Math.PI,TAU=PI*2,sides=[-1,1];
export const V=(...a)=>new T.Vector3(...a);
export const opts={camera:[.32,.37,1],roll:-.1};
export const resin=(name,color,r=.42)=>mat("ABS / "+name,color,r,.04,"grain");
export const metal=(name,color,r=.3)=>mat("brushed steel / "+name,color,r,.82,"brush");
export const black=resin("black","#191b20"),shadow=mat("deep slot","#07090c",.7),
 graphite=resin("graphite","#32353b"),ink=mat("ink","#262831",.58),white=resin("warm white","#e9e9e5"),
 rubber=mat("rubber","#25262a",.71,.015,"grain"),silver=metal("nickel","#d7dade",.26),
 steel=metal("steel","#828790",.36),gold=metal("gold","#f5c46e",.23),copper=metal("copper","#e39661"),
 dark=metal("oxide","#373a3f",.37),pcb=mat("FR4 / solder mask","#134e44",.45,.09,"grain"),
 glass=mat("glass","#0c0f17",.14,.24),epoxy=mat("epoxy","#202126",.54,.02,"grain"),
 scarlet=resin("signal red","#db383b"),blue=resin("signal blue","#3574cf"),
 led=mat("diode","#64ecac",.19),amber=mat("polyimide","#c97928",.33,.27);
export const groups={};
for(const [i,p] of d.parts.entries())groups[p.id]=part(p.node,(i-(d.parts.length-1)/2)*12,p.internal?"internal":"product");
export function separate(id,z,dx=0,dy=0){
 const o=groups[id];Object.assign(o,{z,dx,dy});return o;
}
export function moving(owner,name,pivot,motion,also=[]){
 return part(owner.name+"__"+name,owner.z,owner.role,{parent:owner.name,pivot,motion,also});
}
export function transform(o,center,rotation,shift=[0,0,0]){
 const c=V(...center),q=new T.Quaternion().setFromEuler(new T.Euler(...rotation)),v=V(),end=c.clone().add(V(...shift));
 o.bounds.makeEmpty();
 for(const b of o.batches.values())for(let i=0;i<b.pos.length;i+=3){
  v.fromArray(b.pos,i).sub(c).applyQuaternion(q).add(end).toArray(b.pos,i);o.bounds.expandByPoint(v);
  v.fromArray(b.normal,i).applyQuaternion(q).toArray(b.normal,i);
 }
 if(o.pivot)o.pivot=V(...o.pivot).sub(c).applyQuaternion(q).add(end).toArray();
}
export function assembly(owner,draw,center,rotation,shift){
 const scratch={batches:new Map(),bounds:new T.Box3()};
 draw(scratch);transform(scratch,center,rotation,shift);
 for(const [m,b] of scratch.batches){
  let a=owner.batches.get(m);
  if(!a){owner.batches.set(m,b);continue}
  const index=a.pos.length/3;
  for(const key of ["pos","normal","uv"])for(const n of b[key])a[key].push(n);
  for(const i of b.idx)a.idx.push(i+index);
 }
 owner.bounds.union(scratch.bounds);
}
export function rect(o,m,x,y,z,w,h,depth,r=.4,b=.095,steps=4){
 rounded(o,m,x,y,z,w,h,depth,r,Math.min(b,r*.87,w*.23,h*.23),steps);
}
export function bar(o,m,x,y,X,Y,z,w,depth=.12){
 box(o,m,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),w,depth,[0,0,Math.atan2(Y-y,X-x)]);
}
export function pill(o,m,x,y,z,l,w,h,angle=0){
 assembly(o,p=>rect(p,m,0,0,0,l,w,h,w*.498,Math.min(w,h)*.22,7),[0,0,0],[0,0,angle],[x,y,z]);
}
const paints=new Map();
export function text(o,string,x,y,z,size,color="#d7ddda",angle=0,maxWidth=Infinity){
 if(!paints.has(color))paints.set(color,mat("legends "+color,color,.54,.04,"legend"));
 const m=paints.get(color),letters=[...string],w=letters.reduce((n,c)=>n+(d.widths[c]||32),0);
 const sy=size/48,sx=Math.min(sy,maxWidth/w);
 let u=-w*.5;
 for(const c of letters){
  const k=c.charCodeAt(0)-32,a=d.widths[c]||32,t=(u+a/2)*sx;
  if(k>0&&k<95){
   const g=new T.PlaneGeometry(80*sx,96*sy);
   add(o,m,g,x+Math.cos(angle)*t,y+Math.sin(angle)*t,z,[0,0,angle],[1,1,1],
    (p,n)=>{const dx=p.x-x,dy=p.y-y;
     return [(k%16+.5+(dx*Math.cos(angle)+dy*Math.sin(angle)-t)/(80*sx))/16,
      (Math.floor(k/16)+.5+(dx*Math.sin(angle)-dy*Math.cos(angle))/(96*sy))/6]});
  }
  u+=a;
 }
}
export function labelBack(o,string,x,y,z,size,color,limit){
 assembly(o,p=>text(p,string,0,0,0,size,color,0,limit),[0,0,0],[0,PI,0],[x,y,z]);
}
export function screw(o,x,y,z,r=1,back=false,finish=steel){
 const s=back?-1:1;
 disk(o,shadow,x,y,z,r*1.14,.09,"z",20);
 disk(o,finish,x,y,z+s*.082,r,.13,"z",20);
 const a=(x*3.47+y*2.15)%PI;
 for(let i=0;i<2;i++)box(o,shadow,x,y,z+s*.153,r*1.35,r*.27,.025,[0,0,a+i*PI/2]);
}
export function button(o,m,x,y,z,r,height=2,letter="",color="#f4f4ef"){
 disk(o,shadow,x,y,z+.028,r+.43,.115);
 turn(o,m,x,y,z,[[0,-.3],[r,-.3],[r,height*.74],[r*.98,height*.88],[r*.91,height*.97],[r*.79,height],[0,height]],36);
 if(letter)text(o,letter,x,y,z+height+.03,r*.83,color,0,r*1.38);
}
export function dpad(o,x,y,z,r,m=black){
 const cross=size=>poly([[-1,3],[1,3],[1,1],[3,1],[3,-1],[1,-1],[1,-3],[-1,-3],[-1,-1],[-3,-1],[-3,1],[-1,1]].map(([u,v])=>[x+size*u/3,y+size*v/3]));
 disk(o,shadow,x,y,z+.02,r+.83,.155,"z",48);
 disk(o,graphite,x,y,z+.14,r+.42,.16,"z",48);
 extrude(o,shadow,cross(r+.26),z+.23,.22,.07);
 extrude(o,m,cross(r-.24),z+1.23,2.4,.29);
 for(let i=0;i<4;i++){
  const a=i*PI/2,u=Math.cos(a),v=Math.sin(a);
  for(const k of [.57,.72])bar(o,rubber,x+r*(k*u-.19*v),y+r*(k*v+.19*u),x+r*(k*u+.19*v),y+r*(k*v-.19*u),z+2.44,.36,.065);
 }
 disk(o,rubber,x,y,z+2.44,r*.24,.04);
}
export function stick(o,x,y,z,r=8,edge=graphite,m=rubber,grip=true){
 disk(o,shadow,x,y,z+.03,r*1.29,.21,"z",48);
 torus(o,edge,x,y,z+.19,r*1.19,r*.075);
 turn(o,black,x,y,z,[[0,-.29],[r*1.18,-.21],[r*1.09,r*.12],[r*.89,r*.36],[r*.36,r*.59],[r*.35,r*.94],[0,r]],48);
 turn(o,m,x,y,z,[[0,r*.78],[r*.86,r*.89],[r,r*1.03],[r,r*1.31],[r*.94,r*1.39],[r*.81,r*1.44],[r*.61,r*1.345],[r*.37,r*1.28],[0,r*1.26]],56);
 torus(o,black,x,y,z+r*1.412,r*.8,r*.02);
 if(grip)for(let i=0;i<46;i++){
  const a=i*TAU/46;
  box(o,m,x+r*Math.cos(a),y+r*Math.sin(a),z+r*1.17,.23,.37,r*.22,[0,0,a]);
 }
}
export function screen(o,x,y,z,w,h,touch=false,r=1){
 const key=touch?"touch":"display";
 rect(o,glass,x,y,z-.24,w+1,h+1,.5,r,.12,6);
 decal(o,mat(key,"#ffffff",.25,.04,key),x,y,z+.03,w,h);
}
export function holes(o,x,y,z,n,m,pitch,r=.43,col=shadow){
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)
  disk(o,col,x+(i-(n-1)/2)*pitch,y+(j-(m-1)/2)*pitch,z,r,.07,"z",10);
}
export function ic(o,x,y,z,w,h,mark=""){
 box(o,epoxy,x,y,z+.66,w,h,1.22);
 const n=Math.max(3,Math.floor(h/1.26));
 for(const side of sides)for(let i=0;i<n;i++){
  const a=y+(i-(n-1)/2)*1.12;
  box(o,silver,x+side*(w/2+.24),a,z+.24,.53,.42,.49);
  box(o,steel,x+side*(w/2+.69),a,z+.09,.48,.42,.2);
 }
 disk(o,steel,x-w*.38,y+h*.35,z+1.31,Math.min(.43,w*.075),.1,"z",12);
 if(mark)text(o,mark,x,y,z+1.31,Math.min(w*.16,h*.23),"#c1c2bc",0,w*.78);
}
export function chipline(o,x,y,z,n,step=2.15,s=1){
 for(let i=0;i<n;i++){
  const u=x+i*step;
  box(o,i%3?amber:epoxy,u,y,z+.33*s,s,1.94*s,.61*s);
  for(const side of sides)box(o,steel,u,y+side*.84*s,z+.34*s,1.06*s,.44*s,.69*s);
 }
}
export function electronics(o,x,y,z,w,h){
 rect(o,pcb,x,y,z,w,h,1.2,1.6,.15);
 const unit=Math.min(w*.19,h*.4),f=z+.61;
 ic(o,x-w*.16,y,f,unit,unit,"U1");
 ic(o,x+w*.17,y,f,unit*.68,unit*.76);
 for(const side of sides){
  const n=Math.floor(w*.61/2.2);
  chipline(o,x-(n-1)*1.1,y+side*h*.36,f,n,2.2,.88);
  for(const k of sides)disk(o,gold,x+side*(w/2-3),y+k*(h/2-3),f,1.27,.1);
 }
}
export function battery(o,x,y,z,w,h){
 rect(o,steel,x,y,z,w,h,3.8,1.8,.47);
 rect(o,black,x,y,z+.99,w-.41,h-.78,2.18,1.45,.38);
 text(o,"Li-ion",x,y,z+2.12,Math.min(4,w*.11),"#d0d1cb");
 for(let i=0;i<3;i++)box(o,gold,x-w*.25+3*i,y+h*.46,z+2.1,1.6,h*.06,.17);
}
