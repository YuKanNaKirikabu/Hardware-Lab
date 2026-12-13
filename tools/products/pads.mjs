import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {curves,loft} from "./surfaces.mjs";
const shell=separate("shell",-65),buttons=separate("buttons",66),sticks=separate("sticks",38),
 triggers=separate("triggers",15,0,24),power=separate("power",-43),board=separate("board",-8),
 haptics=separate("haptics",-24,0,-12);
const old=["ds1","ds2","ds3"].includes(shape),ps=old||["ds4","sense","edge"].includes(shape);
const ds4=shape==="ds4",sense=ps&&!ds4&&!old,edge=shape==="edge",duke=shape==="duke",
 classic=shape==="x360",series=shape==="series",wired=duke||shape==="ds1"||shape==="ds2";
const grey=resin("cool grey","#989aa0"),china=resin("ceramic","#e8e9ed",.29),
 lacquer=mat("black lacquer","#14171c",.15,.12),pearl=mat("pearl ABS","#cfd2da",.2,.18,"grain"),
 cyan=mat("blue LED","#3592ff",.17,.23),lime=mat("green LED","#9cdb32",.2);
const body=shape==="ds1"?grey:sense?white:classic?china:shape==="ds2"?resin("charcoal","#282933"):
 shape==="ds3"?resin("smoked","#1e1e23",.26):ds4?graphite:duke?resin("dusk","#292e32"):black;
const trim=sense?black:classic?grey:shape==="ds1"?graphite:rubber;
const centerY=old?13:duke?8:16,span=old?49:duke?52:54;
const stickX=old?22.5:duke?31:classic?26:ps?23:27,stickY=old?-10:ps?-11:-7.9;
const faceZ=old?13:15;
opts.camera=[.17,.41,1];opts.roll=-.10;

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
}else{
 // A continuous clamshell with separate upper and lower fillets and a recessed seam.
 const contour=duke?curves([0,41],[50,41,58,33,65,13],[72,-9,80,-42,66,-47],[53,-54,45,-28,31,-22],[20,-20,-20,-20,-31,-22],[-45,-28,-53,-54,-66,-47],[-80,-42,-72,-9,-65,13],[-58,33,-50,41,0,41]):
 ps?curves([0,35],[35,35,51,43,61,28],[69,18,78,-42,69,-47],[57,-56,46,-26,34,-23],[20,-20,-20,-20,-34,-23],[-46,-26,-57,-56,-69,-47],[-78,-42,-69,18,-61,28],[-51,43,-35,35,0,35]):
 curves([0,35],[28,35,49,43,57,30],[68,14,79,-39,65,-46],[56,-52,45,-27,34,-21],[21,-16,-21,-16,-34,-21],[-45,-27,-56,-52,-65,-46],[-79,-39,-68,14,-57,30],[-49,43,-28,35,0,35]);
 clamshell(shell,sense?white:trim,contour,-12.5,21,8.35);
 extrude(shell,shadow,contour,-1.7,1.05,.21,18);
 clamshell(shell,body,contour,6.6,16.8,7.88);
 for(const s of sides){
  loft(shell,sense?white:trim,[[-55,65,-6,.05,.05],[-53,65,-6,8,9],[-46,64,-7,13,16],[-26,59,-7,16.9,21],
   [-6,54,-7,19,21],[14,50,-7,19,19],[28,49,-6,15,14],[35,48,-6,0,0]].map(([y,x,...a])=>[y,s*x,...a]),.86);
 }
 if(sense){
  const center=curves([0,33],[31,33],[30,14,29,5,32,1],[43,-8,44,-27,60,-45],[44,-35,35,-23,27,-23],
    [0,-19,-27,-23],[-35,-23,-44,-35,-60,-45],[-44,-27,-43,-8,-32,1],[-29,5,-30,14,-31,33]);
  extrude(shell,edge?lacquer:black,center,14.4,2.4,.74,12);
  for(const s of sides)wire(shell,cyan,[[31*s,33,16],[30*s,21,16.01],[27*s,10,16.01],[22*s,8,16]],.69);
 }
 if(!ps&&!duke){
  const cap=curves([-44,32],[-27,30,-21,23,-14,18],[-7,12,7,12,14,18],[21,23,27,30,44,32],[30,37,-30,37,-44,32]);
  if(!series)extrude(shell,classic?white:lacquer,cap,14.8,1.26,.38,12);
 }
}
for(const s of sides){
 const x=s*(s<0&&!ps?span:stickX),y=s<0&&!ps?centerY:stickY,z=faceZ+(sense?.74:0);
 const m=moving(sticks,s<0?"left":"right",[x,y,z],{rotation:[1,0,0,s*.34]});
 const R=old||duke?9.8:8.77;
 disk(sticks,trim,x,y,z,13.12,1.53);
 torus(sticks,edge?cyan:classic?silver:graphite,x,y,z+.78,R*1.35,.67);
 stick(m,x,y,z+.77,R,classic?steel:black,classic?grey:rubber,!old);
 if(old||duke&&s>0)turn(m,rubber,x,y,z+.77,[[0,R],[R*.99,R*1.26],[R*.89,R*1.41],[R*.57,R*1.51],[0,R*1.56]],48);
 if(classic)for(let k=0;k<4;k++)disk(m,grey,x+6.48*Math.cos(k*PI/2),y+6.48*Math.sin(k*PI/2),z+13.34,.71,.4);
 if(edge){
  rect(sticks,black,x,y-15,16,11,5.3,3.8,2,.75);
  text(sticks,"Fn",x,y-15,17.96,2);
 }
}
if(ps){
 disk(buttons,shadow,-span,centerY,faceZ+.09,14.42,.34,"z",56);
 disk(buttons,body,-span,centerY,faceZ+.27,13.8,.24,"z",56);
 for(let i=0;i<4;i++)assembly(buttons,o=>{
   const arrow=poly([[-3.4,12.5],[-3.4,6],[0,3.15],[3.4,6],[3.4,12.5]]);
   extrude(o,shadow,arrow,.3,.88,.4);
   extrude(o,sense?edge?lacquer:pearl:graphite,arrow,1.56,3.5,.38);
   bar(o,steel,-1.7,9,0,10.6,3.36,.55);bar(o,steel,1.7,9,0,10.6,3.36,.55);
 },[0,0,0],[0,0,i*PI/2],[-span,centerY,faceZ+.4]);
}else if(series){
 const o=buttons,x=-stickX,y=stickY;
 disk(o,shadow,x,y,15.2,15,.8,"z",48);
 turn(o,dark,x,y,15,[[0,0],[13.88,0],[13.87,4],[12,4],[5,1.8],[0,1.8]],8);
 for(let i=0;i<4;i++)assembly(o,t=>{
  box(t,graphite,0,8.38,3.3,8.53,10.56,1.89,[.19,0,0]);
 },[0,0,0],[0,0,i*PI/2],[x,y,15]);
}else dpad(buttons,-stickX,stickY,faceZ,12.5,classic?grey:graphite);
const colors=["#ff776e","#7de6bc","#f299cd","#8abfff"];
for(let i=0;i<4;i++){
 const a=i*PI/2+(duke?.25:0),x=span+Math.cos(a)*(ps?12.4:11.2),y=centerY+Math.sin(a)*(ps?12.4:10.45);
 const m=i===3?moving(buttons,"press",[x,y,faceZ],2.42):buttons,z=faceZ+3.46;
 const col=ps?sense?edge?"#dfdfdf":"#70757d":colors[i]:["#f14842","#f8cf3e","#59a8ff","#71d45e"][i];
 const keyColor=ps?sense?edge?lacquer:pearl:graphite:classic||duke?resin("jewel "+i,col,.16):lacquer;
 button(m,keyColor,x,y,faceZ,ps?5.04:5.17,3.4,ps?"":"BYXA"[i],classic||duke?"#20232c":col);
 if(!ps)continue;
 const paint=mat("legend symbol "+i,col,.3);
 if(i===0)torus(m,paint,x,y,z,2.89,.38);
 if(i===1)for(const [p,q,r,t] of [[-3.1,-2,0,3],[0,3,3.1,-2],[-3.2,-2,3.2,-2]])bar(m,paint,x+p,y+q,x+r,y+t,z,.73);
 if(i===2)for(const s of sides){box(m,paint,x+s*2.52,y,z,.74,5.68,.17);box(m,paint,x,y+s*2.52,z,5.68,.74,.17)}
 if(i===3)for(const s of sides)bar(m,paint,x-2.45,y+s*2.45,x+2.45,y-s*2.45,z,.79);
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
 const touch=ds4?black:edge?graphite:china;
 const panel=curves([-29,34],[-29,26,-27,13,-24,11],[-20,8,-12,8,0,8],[12,8,20,8,24,11],[27,13,29,26,29,34],[15,36,-15,36,-29,34]);
 extrude(buttons,ds4?shadow:cyan,panel,16.09,1.23,.54,8);
 extrude(buttons,touch,panel,17.09,1.5,.51,8);
 if(ds4)for(let y=0;y<8;y++)for(let x=0;x<17;x++)disk(buttons,graphite,(x-8)*2.77,12+y*2.7,17.86,.27,.078,"z",6);
 for(const s of sides){
  pill(buttons,shadow,s*35,24,15.12,9.3,4.7,.73,-1.57+s*.21);
  pill(buttons,sense?china:graphite,s*35,24,15.8,8.52,4.1,1.61,-1.57+s*.21);
  if(ds4)text(buttons,s<0?"SHARE":"OPTIONS",s*35,31,15.04,1.37);
  else for(let j=0;j<3;j++)bar(buttons,steel,35*s-2,30+j,35*s+2,30+j,15.1,.38);
 }
 const z=sense?15.7:15;
 holes(buttons,0,3.8,z+.08,9,3,1.71,.56,ds4?shadow:steel);
 button(buttons,lacquer,0,-6.8,z,5,1.31,"PS");
 if(sense)pill(buttons,steel,0,-15,z+.62,8,2.53,1.34);
}else if(duke){
 disk(buttons,steel,0,19,15.6,20.27,1.6,"z",72);
 disk(buttons,lacquer,0,19,16.34,19.1,1.4,"z",72);
 text(buttons,"X",0,22,17.12,18,"#98e031");
 text(buttons,"XBOX",0,10,17.12,3);
 for(const s of sides){button(buttons,s<0?white:black,41+s*6,33,15,4,2);pill(buttons,graphite,s*7,-11,16,9,5,3)}
}else{
 button(buttons,classic?silver:lacquer,0,classic?16:25,15.7,classic?8.78:6.48,2.63,"X",classic?"#71c629":"#fafafa");
 if(classic)torus(buttons,lime,0,16,18.3,7.61,.58);
 for(const s of sides)button(buttons,classic?grey:graphite,16*s,11,15,4.07,1.46,s<0?"<>":"=");
 if(series)pill(buttons,graphite,0,0,15.64,9,5.26,1.74);
}
for(const s of sides){
 const x=s*(old?47:48),y=old?36:40;
 const m=moving(triggers,s<0?"left":"right",[x,y,-11],{rotation:[1,0,0,-.36]});
 rect(triggers,trim,x,y,-4,old?22:29,13,23,5,3.8);
 rect(triggers,classic?white:black,x,y+5,3,old?20:25,9,12,4,3.19);
 rect(m,edge?steel:classic?white:graphite,x,y+4,-13,old?20:23,14,18,5,4.1);
 assembly(m,o=>text(o,s<0?ps?"L2":"LT":ps?"R2":"RT",0,0,0,3),[0,0,0],[-PI/2,0,0],[x,y+11.06,-13]);
 if(edge)rect(triggers,silver,33*s,-9,-24,7,23,4,3,1);
 if(!ps&&!duke){
  wire(shell,trim,[[s*60,-43,12.95],[s*55,-27,15.1],[s*51,-14,15.16],[s*51,-5,15.1]],.26);
  for(let i=0;i<5;i++)for(let j=0;j<10;j++)
   disk(shell,trim,(56+i*1.67+j*.35)*s,-13-j*1.85,15.02,.37,.075,"z",7);
 }
 disk(haptics,silver,s*53,-12,-6,9,22,"y");
 disk(haptics,dark,s*53,-25,-6,6,6,"y");
 for(const a of [-30,18])screw(shell,s*(a<0?61:49),a,-(old?27:28.2),1.53,true,dark);
}
electronics(board,0,12,-2,110,40);
if(wired){
 wire(power,rubber,[[0,31,-1],[0,49,-2],[7,62,-4],[23,68,-7],[39,67,-9],[54,67,-13]],2.12);
 rect(power,rubber,63,67,-13,20,duke?10:17,10,3,.94);
 rect(power,duke?silver:graphite,76,67,-13,9,duke?8:15,6,1,.48);
 for(let i=0;i<5;i++)box(power,black,57+i*2,67,-7.94,.8,duke?6:11,.34);
 for(let i=0;i<6;i++)disk(power,graphite,0,33+2.42*i,-1,3.45-.08*i,1.8,"y");
 disk(power,rubber,0,37,-1,3,22,"y");
}else if(!ps){
 rect(power,shadow,0,10,-22,62,43,9,5,3);
 rect(power,body,0,10,-25,61,42,classic?17:6,5,2);
 for(let i=0;i<4;i++)box(power,trim,0,22+i*1.52,classic?-33.52:-28.05,15,.53,.27);
}else{
 battery(power,0,9,-11,46,26);
 assembly(power,o=>{
   rect(o,steel,0,0,0,10,4,2,1.6,.41);rect(o,shadow,0,0,1.15,8.4,2.84,.6,1.18);box(o,steel,0,0,1.46,6,.52,.15);
 },[0,0,0],[-PI/2,0,0],[0,old?32:42,-2]);
 labelBack(shell,"WIRELESS  CONTROLLER",0,10,old?-13.72:-23.11,1.93,"#96999c",39);
}
