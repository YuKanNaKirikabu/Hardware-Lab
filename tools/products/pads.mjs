import {T,shape,mat,add,moving,assembly,black,white,rubber,graphite,scarlet,
 shadow,steel,silver,dark,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,
 button,dpad,extrude,outline,poly,turn,V} from "./core.mjs";
import {curves,loft} from "./surfaces.mjs";
import {at,circle,join,skin,sample,inset,normalAt} from "./skin.mjs";
import {old,ds4,sense,edge,ps,duke,classic,series,shell,buttons,sticks,
 grey,china,lacquer,polished,cyan,lime,led,carbon,onyx,body,trim,finish,
 span,centerY,stickX,stickY,faceKey,stickAt,face,bore,mould,mount,lineOn} from "./pad-shell.mjs";
import {hardware} from "./pad-hardware.mjs";

// Average adjacent bevel normals, keeping the large planar faces planar.
function clamshell(o,m,q,z,depth,bevel){
 const g=new T.ExtrudeGeometry(q,{depth:depth-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:8,curveSegments:18});
 const {position,normal}=g.attributes,shared=new Map(),groupsByIndex=[];
 for(let i=0;i<position.count;i++){
  const key=V().fromBufferAttribute(position,i).toArray().map(a=>Math.round(a*1000)).join("/");
  if(!shared.has(key))shared.set(key,V());
  const avg=shared.get(key);
  avg.add(V().fromBufferAttribute(normal,i));groupsByIndex.push(avg);
 }
 groupsByIndex.forEach((v,i)=>{v.normalize();normal.setXYZ(i,v.x,v.y,v.z)});
 add(o,m,g,0,0,z-depth/2+bevel,undefined,undefined,p=>[p.x*.05,p.y*.05]);
}
if(old){
 // Classic circular face towers, lower analogue shoulders and rounded palm grips.
 clamshell(shell,body,outline(0,11,95,32,4),-.35,26.5,5);
 for(const s of sides){
  loft(shell,body,[[-51,64,-15,.08,.08],[-49,64,-15,7,7],[-42,62,-14,12,12],[-26,59,-11,15,16],
    [-6,54,-8,18,19],[15,49,-7,21,19],[29,48,-8,17,14],[34,47,-10,8,7],[35,47,-10,0,0]].map(([y,x,...a])=>[y,x*s,...a]),.86);
  turn(shell,body,s*span,centerY,0,[[0,-18],[20,-17],[23,-12],[23.52,10],[23,12],[22,13],[0,13]],72);
  turn(shell,body,s*stickX,stickY,0,[[0,-17],[13,-16],[16,-11],[16,10],[15,12],[13,13],[0,13]],52);
  torus(shell,trim,s*span,centerY,13.03,20.36,.34);
 }
}
for(const s of sides)bore(...stickAt(s),11.37,8,true);
for(let i=0;i<4;i++)bore(...faceKey(i),ps?5.33:5.15);
if(!ps)bore(-stickX,stickY,series?14.1:13.33);
if(!old)mould();

if(!ps&&!duke&&!series){
 const top=classic?34.41:39.09;
 const cap=curves([-44,top-5],[-27,top-7,-21,23,-14,18],[-7,12,7,12,14,18],
 [21,23,27,top-7,44,top-5],[31,top+2.67,15,top,0,top],[-15,top,-31,top+2.67,-44,top-5]);
 const loop=sample(cap,.92),height=(x,y)=>face(x,y)+.41;
 skin(shell,classic?china:lacquer,loop,height,{pitch:1.2});
 join(shell,shadow,[at(loop,face),at(loop,height)]);
}

// The pivot is below the dust dome. The bezel stays with the socket when
// the rubber cap, shaft and dome tilt together.
const thumb=finish("rubber / thumb centre",classic?"#8b8b86":"#25262a",.64,{normalMap:"rubber-weave",normalScale:.62});
const band=finish("rubber / knurled rim",classic?"#92938f":"#1c1d20",.69,{normalMap:"grip-stipple",normalScale:.85});
for(const s of sides){
 const [x,y]=stickAt(s),z=face(x,y);
 const m=moving(sticks,s<0?"left":"right",[x,y,z-3.5],{rotation:[1,0,0,s*.34]});
 // A conical socket transitions between the curved housing and the level stick.
 if(!old){
  const ring=(r,k)=>at(circle(x,y,r,64),(a,b)=>face(a,b)+k);
  join(sticks,edge?lacquer:classic?steel:carbon,[
   ring(13.45,-.22),ring(13.17,.23),ring(12.88,.57),ring(12.11,.96),
   ring(11.53,.99),ring(11.21,.88),ring(11.02,.58),ring(10.73,-.92)]);
  const ledge=ring(12.14,1.02);
  join(sticks,edge?cyan:dark,[ring(12.56,.84),ledge]);
 }else disk(sticks,trim,x,y,z,13.12,1.53);
 mount(m,x,y,o=>{
  const r=old||duke?9.38:ps?8.76:8.33;
  turn(o,old?graphite:onyx,0,0,0,[[0,-6],[11.3,-6],[11.3,-1.92],[10.23,.25],[9.1,1.58],[7.38,2.77],[5.01,3.8],[3.58,4.27],[3.48,9.3],[0,9.3]],56);
  torus(o,black,0,0,5.25,3.49,.18);
  if(old||duke&&s>0){
   turn(o,thumb,0,0,0,[[0,7.36],[r*.75,7.98],[r*.94,8.85],[r,9.56],[r,11.02],[r*.93,12.11],[r*.65,13.34],[r*.32,14.01],[0,14.24]],56,p=>[p.x/12,p.y/12]);
   return;
  }
  turn(o,band,0,0,0,[[0,7.7],[r*.73,7.84],[r*.9,8.6],[r,9.36],[r,11.37],[r*.955,12.12],[r*.86,12.52],[r*.75,12.5],[r*.69,12.28],[r*.62,11.58],[0,11.1]],64,(p,n,i,uv)=>[uv.getX(i)*4,p.z/12]);
  turn(o,thumb,0,0,0,[[0,11.22],[r*.63,11.39],[r*.635,11.71],[r*.58,11.86],[r*.34,ps?12.15:11.42],[0,ps?12.33:11.28]],56,p=>[p.x/12,p.y/12]);
  if(!ps&&!classic)for(let i=0;i<64;i++){
   const a=i*TAU/64;
   box(o,band,r*Math.cos(a),r*Math.sin(a),10.53,.29,.26,2.05,[0,0,a]);
  }
  if(classic)for(let k=0;k<4;k++)disk(o,grey,6.83*Math.cos(k*PI/2),6.83*Math.sin(k*PI/2),12.54,.74,.34);
 },face);
 if(edge){
  const u=x+s*1.6;
  rect(sticks,black,u,-25.1,10.36,12,10.24,6.7,3.4,1.22,6);
  rect(sticks,dark,u,-27.38,13.8,10.64,4.79,1.24,2.1,.38);
  text(sticks,"Fn",u,-27.38,14.52,2.13);
 }
}

const keyResin=finish("smoked key resin","#303238",.31,{coat:.24,coatRoughness:.29});
const letterInk=finish("symbols / smoke","#656978",.28);
if(ps){
 const x=-span,y=centerY;
 if(old){
  disk(buttons,shadow,x,y,13.09,14.42,.34,"z",56);
  disk(buttons,body,x,y,13.27,13.8,.24,"z",56);
 }
 for(let i=0;i<4;i++){
  const a=i*PI/2,X=x-8.6*Math.sin(a),Y=y+8.6*Math.cos(a);
  mount(buttons,X,Y,t=>assembly(t,o=>{
   const arrow=curves([0,-6],[-4.37,-2.14],[-4.37,3.49],[-4.37,5.38,-2.77,5.9],
      [-1,6.34,1,6.34,2.77,5.9],[4.37,5.38,4.37,3.49],[4.37,-2.14]);
   extrude(o,shadow,arrow,-.38,1.91,.73,7);
   extrude(o,sense?edge?lacquer:polished:graphite,arrow,1.49,3.72,.38,8);
   const paint=edge?silver:letterInk;
   bar(o,paint,-1.98,.02,0,1.91,3.41,.63);bar(o,paint,1.98,.02,0,1.91,3.41,.63);
  },[0,0,0],[0,0,a]),face,old?.43:0);
 }
}else if(series){
 const x=-stickX,y=stickY;
 mount(buttons,x,y,o=>{
  disk(o,shadow,0,0,-1.67,14.12,2.53,"z",48);

  // Radiused octagonal dish and four raised facets on the hybrid D-pad.
  const bowl=poly(Array.from({length:8},(_,j)=>{
   const a=PI*(j+.5)/4;return [13.37*Math.cos(a),13.37*Math.sin(a)];
  }));
  const rim=sample(bowl,1.09);
  const surface=(a,b)=>1.53+.0119*(a*a+b*b);
  join(o,dark,[at(rim,()=>-4),at(rim,surface)]);
  skin(o,dark,rim,surface,{pitch:1.04});
  for(let i=0;i<4;i++)assembly(o,t=>{
   const arm=sample(curves([-4.15,4.15],[-4.15,11.21],[-4.15,12.33,-3,12.33],
     [3,12.33],[4.15,12.33,4.15,11.21],[4.15,4.15]),.42);
   const inner=inset(arm,.29),slope=(a,b)=>2.23+(b-4.15)*.264;
   join(t,carbon,[at(arm,()=>.28),at(arm,(a,b)=>slope(a,b)-.32),at(inner,slope)]);
   skin(t,carbon,inner,slope,{pitch:.87});
  },[0,0,0],[0,0,i*PI/2]);
  rect(o,carbon,0,0,1.15,8.36,8.36,2.16,.41,.19);
 });
}else mount(buttons,-stickX,stickY,o=>{
 disk(o,shadow,0,0,-1.07,13.56,2.26);
 dpad(o,0,0,0,11.36,classic?grey:graphite);
});
const colors=["#ff685f","#61ceb4","#f68ebe","#87bbff"];
for(let i=0;i<4;i++){
 const [x,y]=faceKey(i),n=normalAt(face,x,y);
 const m=i===3?moving(buttons,"press",[x,y,face(x,y)],{travel:n.map(k=>-2.37*k)}):buttons;
 const col=ps?sense?edge?"#dfdfdf":"#666974":colors[i]:["#f14842","#f8cf3e","#59a8ff","#71d45e"][i];
 const key=ps?sense?edge?lacquer:polished:keyResin:classic||duke?finish("jewel "+i,col,.18,{coat:.86}):lacquer;
 mount(m,x,y,o=>{
  const r=ps?4.94:4.79,z=3.63;
  if(old)disk(o,shadow,0,0,.03,5.37,.34);
  turn(o,key,0,0,0,[[0,-4],[r,-4],[r,2.5],[r-.09,2.95],[r-.31,3.28],[r-.68,3.5],[r-1.11,3.59],[0,3.59]],56);
  if(sense&&!edge)torus(o,china,0,0,3.45,r-.65,.117,undefined,52);
  if(!ps){
   text(o,"BYXA"[i],0,0,z,4.59,classic||duke?"#20232c":col,0,5.94);
   return;
  }
  const paint=mat("legend symbol "+i,col,.3);
  if(i===0)torus(o,paint,0,0,z,2.78,.321);
  if(i===1)for(const [p,q,r,t] of [[-3.1,-2,0,3],[0,3,3.1,-2],[-3.2,-2,3.2,-2]])bar(o,paint,p,q,r,t,z,.62);
  if(i===2)for(const s of sides){box(o,paint,s*2.52,0,z,.62,5.68,.083);box(o,paint,0,s*2.52,z,5.68,.62,.083)}
  if(i===3)for(const s of sides)bar(o,paint,-2.28,s*2.28,2.28,-s*2.28,z,.71);
 });
}
if(old){
 text(shell,"SONY",0,26,13,4.92,shape==="ds1"?"#444449":"#dadad6");
 text(shell,"PlayStation",0,19,13,2.1);
 rect(buttons,rubber,-13,11,14,9,4,3.8,.8,.42);
 extrude(buttons,rubber,poly([[9,8],[9,14],[16,11]]),14,3.8,.38);
 for(const s of sides)text(shell,s<0?"SELECT":"START",s*13,16,13,1.67);
 if(shape==="ds3")button(buttons,lacquer,0,3,13,5.75,2,"PS");
 else{
  rect(buttons,rubber,0,3.8,13.8,10,4,2.4,1,.43);
  text(buttons,"ANALOG",0,4,15.08,1.27);
  pill(buttons,scarlet,0,-.8,13,5.86,1.68,.78);
 }
}else if(ps){
 // Laminated touch surface, translucent side guides and narrow player light.
 const path=ds4?curves([-29,35.6],[-29,26,-27,13,-24,11],[-20,8,-12,8,0,8],
 [12,8,20,8,24,11],[27,13,29,26,29,35.6],[15,37,-15,37,-29,35.6]):
 curves([-31.37,38.94],[-30.62,31.16,-28.76,16.85,-25.71,11.31],
 [-24.11,8.94,-19,8.18,0,8.18],[19,8.18,24.11,8.94,25.71,11.31],
 [28.76,16.85,30.62,31.16,31.37,38.94],[22,40.31,-22,40.31,-31.37,38.94]);
 const rim=sample(path,.77),keytop=inset(rim,.52);
 const h=(x,y)=>19.69-.00141*x*x-.0034*(y-12)**2;
 const touch=ds4?finish("touch pad / black","#24252a",.51,{normalMap:"grip-stipple",normalScale:.35}):
  edge?finish("touch pad / Edge","#24252a",.49,{normalMap:"grip-symbols",normalScale:.37}):finish("touch pad / ice","#e1e2e7",.45);
 const skirt=inset(rim,1.56);
 join(buttons,shadow,[at(skirt,()=>2.8),at(rim,()=>8.2),at(rim,(x,y)=>h(x,y)-.86)]);
 skin(buttons,shadow,skirt,()=>2.8,{back:true,pitch:2.41});
 join(buttons,touch,[at(rim,(x,y)=>h(x,y)-.86),at(inset(rim,.12),(x,y)=>h(x,y)-.23),at(keytop,h)]);
 skin(buttons,touch,keytop,h,{pitch:1.04});
 if(ds4)lineOn(buttons,cyan,[[-21,33.24],[0,33.24],[21,33.24]],h,.32);
 for(const s of sides){
  const x=s*35.74,y=24.56;
  if(sense)lineOn(buttons,cyan,[[31.79*s,37.66],[30.94*s,29],[29.24*s,19.1],[26.24*s,11.78],[24.13*s,9.23],[20.86*s,8.06]],h,.6,-.87);
  mount(buttons,x,y,o=>{
   pill(o,shadow,0,0,.01,9.05,4.59,1.08,-1.57+s*.21);
   pill(o,sense?china:graphite,0,0,.91,8.21,3.8,2.1,-1.57+s*.21);
   if(ds4)text(o,s<0?"SHARE":"OPTIONS",0,6.52,.04,1.54);
   else for(let j=0;j<3;j++){
    if(s>0)bar(o,letterInk,-1.69,5.9+j,1.69,5.9+j,.04,.47);
    else bar(o,letterInk,(j-1)*1.13,5.78,(j-1)*1.94,7.88,.18,.52);
   }
  });
 }
 for(let row=0;row<4;row++){
  const n=ds4?9:10-row;
  for(let i=0;i<n;i++){
   const x=(i-(n-1)*.5)*1.86,y=5.41-row*1.72;
   mount(buttons,x,y,o=>{
    disk(o,ds4?shadow:carbon,0,0,.05,.69,.14,"z",14);
    disk(o,shadow,0,0,.129,.56,.05,"z",14);
   },face);
  }
 }
 if(sense)pill(buttons,led,0,7.38,face(0,7.38)+.08,4.7,.76,.44);
 mount(buttons,0,-6.96,o=>{
  if(ds4)button(o,lacquer,0,0,0,5.67,1.74);
  const mark=ds4?white:finish("metallic print","#95969d",.33),z=ds4?1.82:1.38;
  const logo=[
   curves([-1.75,4.37],[1.44,3.49,3.3,3.34,3.25,.78],[3.22,-1.02,2.18,-1.49,1.09,-1.05],
    [1.09,1.47],[1.09,2.18,.29,2.32,.29,1.48],[.29,-4.11],[-1.75,-3.44]),
   curves([.86,-2.14],[2.65,-1.38,4.49,-1.34,5.21,-1.85],[6.68,-2.7,3.52,-3.24,.86,-4.09],
    [.86,-3.26],[1.86,-2.95,4.09,-2.32,3.34,-2.11],[2.83,-1.95,1.71,-2.33,.86,-2.72]),
   curves([-2.23,-.81],[-3.72,-1.4,-5.75,-1.84,-5.41,-2.49],[-4.86,-3.27,-3.37,-3.32,-2.23,-3.13],
    [-2.23,-2.49],[-3.82,-2.56,-4.05,-2.2,-2.23,-1.77])];
  for(const a of logo){
   if(sense)extrude(o,lacquer,a,.54,1.56,.19,7);
   extrude(o,mark,a,z,.137,.037,7);
  }
 },face);
 if(sense)mount(buttons,0,-15.08,o=>{
  pill(o,shadow,0,0,.21,10.52,3.3,.73);
  pill(o,carbon,0,0,.65,9.84,2.72,.87);
  pill(o,steel,0,0,1.14,4.32,.46,.13);
  bar(o,steel,-1.17,-2.08,1.16,-4.03,.22,.29);
  pill(o,steel,0,-2.79,.16,1.57,.79,.23,PI/2);
 },face);
}else if(duke){
 mount(buttons,0,17,o=>{
  disk(o,steel,0,0,.31,19.88,2.42,"z",72);
  disk(o,lacquer,0,0,1.36,19.1,1.4,"z",72);
  const enamel=finish("medallion / green","#92cb3b",.26,{coat:.7});
  for(const s of sides)extrude(o,enamel,curves([0,5.46],[s*3,8.23,s*8,12.59,s*13.68,13.63],
   [s*10.67,13.19,s*5.82,8.11,s*3.58,4.47],[s*8.46,1.58,s*11.06,-2.16,s*10.4,-5.1],
   [s*8.51,-2.39,s*4.04,.17,0,1.74]),2.16,.19,.04,9);
  text(o,"XBOX",0,-9,2.12,3.43,"#a0d44e");
 });
 for(const s of sides){
  mount(buttons,41+s*6,32,o=>button(o,s<0?white:black,0,0,0,4,2));
  mount(buttons,s*7,-11,o=>{
   pill(o,graphite,0,0,.71,9,5,3);
   text(o,s<0?"BACK":"START",0,0,2.27,1.12);
  });
 }
}else{
 mount(buttons,0,classic?14:26,o=>{
  const r=classic?8.15:6.37,coat=classic?silver:lacquer;
  button(o,coat,0,0,.38,r,2.12);
  if(classic)torus(o,lime,0,0,2.34,7.34,.53);
  disk(o,classic?lime:led,0,0,2.52,4.86,.12);
  for(const s of sides)extrude(o,coat,curves([0,.31],[s*1.28,1.42,s*3.07,3.55,s*3.66,3.31],
   [s*2.96,2.9,s*1.35,1.06,s*1.11,.36],[s*2.15,-1.02,s*3.87,-2.73,s*3.15,-3.82],
   [s*2.68,-2.81,s*1.56,-1.38,0,-.96]),2.64,.11);
 },face,.31);
 for(const s of sides)mount(buttons,s*15.25,10.67,o=>{
  button(o,classic?grey:graphite,0,0,.13,4.03,1.43);
  if(s>0)for(let i=-1;i<=1;i++)box(o,white,0,i*1.39,1.62,3.88,.41,.13);
  else for(let i=-1;i<=1;i+=2){
   const x=i*.72,y=-i*.64;
   box(o,white,x,y,1.61,2.91,2.34,.071);box(o,graphite,x,y,1.67,2.19,1.67,.074);
  }
 });
 if(series)mount(buttons,0,-.71,o=>{
  pill(o,shadow,0,0,.08,9.51,5.96,1.01);
  pill(o,graphite,0,0,.99,8.89,5.51,1.72);
  bar(o,white,0,-.11,0,1.74,1.88,.39);
  for(const s of sides){
   bar(o,white,0,1.76,s*.95,.94,1.88,.35);
   box(o,white,s*1.89,-.48,1.89,.39,1.93,.11);
  }
  box(o,white,0,-1.41,1.89,4.04,.39,.11);
 });
}
hardware();
