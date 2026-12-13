// The top, bottom and rear details are drawn in their own local surface frames.
import {shape,PI,sides,assembly,moving,rubber,graphite,black,
 shadow,steel,silver,copper,gold,scarlet,pcb,epoxy,dark,box,rect,disk,torus,
 wire,outline,poly,extrude,pill,text,screw,ic,chipline,battery,mat,bar,hole} from "./core.mjs";
import {curves,loft} from "./surfaces.mjs";
import {at,join,skin,sample,inset,normalAt} from "./skin.mjs";
import {old,ds4,sense,edge,ps,duke,classic,series,one,wired,shell,triggers,
 power,board,haptics,grey,china,lacquer,cyan,carbon,onyx,body,trim,grips,finish,
 span,centerY,stickX,stickY,faceKey,stickAt,back,mount,lineOn} from "./pad-shell.mjs";

const top=(owner,x,y,z,draw)=>assembly(owner,draw,[0,0,0],[-PI/2,0,0],[x,y,z]);
const rear=(owner,x,y,draw,height=back,offset=0)=>mount(owner,x,y,draw,height,offset,true);
const bottom=(owner,x,y,z,draw)=>assembly(owner,draw,[0,0,0],[PI/2,0,0],[x,y,z]);
const knurl=finish("trigger / fine stipple","#313237",.41,{normalMap:"grip-stipple",normalScale:.47});

// The shoulders share a cradle. Each key has a rolled perimeter and a
// separate contact face. Only the rear key pivots around the hinge.
function shoulder(s){
 const x=s*(old?47:duke?49:classic?46:ps?46.3:45),y=old?32:ds4?36:duke?31:ps?38:40;
 const dual=shape==="ds1"||shape==="ds2",wide=!ps&&!duke;
 const rearEdge=dual?23.6:old?30:ds4?32:duke?37:34.8;
 const w=old?11.2:wide?14.1:12.68,split=old?5.8:wide?6.65:5.76;
 const mark=classic?"#54565a":"#aaacb2",letter=s<0?"L":"R";
 // Stations run along the thickness of the pad, from back to front.
 assembly(triggers,t=>{
  loft(t,sense||old?body:ps?trim:classic?grey:onyx,[
   [-rearEdge+2,0,6,2,1],[-rearEdge+4,0,4,w*.63,4],
   [-22,s*.4,5,w*.87,4.71],[-12,0,4,w+.26,5.23],
   [-2,0,3,w+.42,5],[6,-s*.54,3,w*.97,4],[9.8,-s*.54,3,w*.73,3],
   [10.54,0,3,.1,.1]].filter((p,i)=>(i!==2||!dual)&&(!duke||i<4)),.55);
 },[0,0,0],[PI/2,0,-.058*s],[x,y,0]);
 const movingKey=moving(triggers,s<0?"left":"right",[x,y-2,-split],{rotation:[1,0,0,dual?-.16:-.31]});
 function cap(owner,m,outline,height,base,legend,labelY){
  top(owner,x,y,0,t=>{
   const a=sample(outline,.71),b=inset(a,.39),c=inset(a,1.08);
   join(t,m,[at(b,base),at(a,(u,v)=>height(u,v)-1.51),
    at(b,(u,v)=>height(u,v)-.33),at(c,height)]);
   skin(t,m,c,height,{pitch:.95,normal:(u,v)=>normalAt(height,u,v)});
   skin(t,shadow,b,base,{pitch:2.4,back:true});
   if(legend)mount(t,0,labelY,k=>text(k,legend,0,0,.42,3.38,mark),height);
  });
 }
 // The Xbox bumper extends inwards toward the centre bridge.
 if(!duke){
  const inner=wide?21:w-.8,outer=w-.68,front=old?-6.34:-8.15;
  const path=curves([0,split-.5],[outer*s,split-.51,outer*s,split-4.1],
   [outer*s,-2],[outer*s,front,6*s,front],[-(inner-3)*s,front+.53],
   [-inner*s,front+.53,-inner*s,-3.02],[-inner*s,split-2.9],
   [-inner*s,split-.53,-(inner-3.1)*s,split-.53]);
  const bump=(u,v)=>(old?8.21:wide?6.39:7.7)-s*.075*u-.012*u*u-.026*(v+1.1)**2;
  cap(triggers,classic?china:ps?onyx:carbon,path,bump,()=>-1.42,letter+(ps?"1":"B"),-.8);
 }
 const r=duke?10.6:w-1.21,start=duke?10:split+.31,end=rearEdge;
 const path=curves([0,start],[s*r,start,s*(r+.46),start+4],
  [s*(r+.89),end-6,s*(r-1.01),end-1.6,s*(r-3.68),end-.68],
  [s*(r-6),end+.19,-s*(r-5.86),end+.66,-s*(r-3),end-.82],
  [-s*(r+1.2),end-2.9,-s*(r+.21),start+8,-s*r,start+3.7],
  [-s*r,start+.11,-s*(r-3),start]);
 const contact=(u,v)=>{
  const t=(v-start)/(end-start);
  return (duke?3.8:wide?6.78:7.87)-.055*s*u-.0138*u*u+
   (dual?-.34*t:(wide?4.7:3.74)*t-(wide?4.7:4.27)*Math.sin(t*PI));
 };
 cap(movingKey,classic?china:series?knurl:edge?lacquer:carbon,path,contact,
  (u,v)=>-3.86-.19*(v-start),duke?"":letter+(ps?"2":"T"),(start+end)*.5);
 if(!dual){
  disk(triggers,dark,x,y-2,-split,1.72,w*1.82,"x");
  for(let i=0;i<5;i++)torus(triggers,steel,x+i*.53-1.1,y-2,-split,2.1,.23,[0,PI/2,0],20);
 }
}

// A socket is recessed within a dark bezel. The mating tongue, insulating
// insert, bright stamped shell and contacts have independent depths.
function usb(o,type){
 const c=type==="c",mini=type==="mini",w=c?8.61:mini?7.34:7.49,h=c?3.08:mini?4.16:2.86;
 const contour=(u,v)=>c?outline(0,0,u,v,v*.49):poly([
  [-u*.5,v*.5],[u*.5,v*.5],[u*.5,-v*.14],[u*.37,-v*.5],[-u*.37,-v*.5],[-u*.5,-v*.14]]);
 rect(o,shadow,0,0,-.95,w+2.42,h+2.2,2.21,2.11,.22,6);
 const rim=contour(w,h);rim.holes.push(contour(w-.56,h-.58));
 extrude(o,silver,rim,.37,.45,.045,10);
 extrude(o,shadow,contour(w-.45,h-.55),.18,.16);
 const tw=c?6.73:5.4,v=c?0:.46;
 rect(o,graphite,0,v,.39,tw,.75,.32,.25,.06);
 const count=c?12:5;
 for(let i=0;i<count;i++)box(o,gold,(i-(count-1)/2)*(c?.5:.84),v-.2,.55,.18,.21,.062);
}
function bridge(){
 const y=old?32.18:ds4?35.98:sense?37.95:classic?35.14:duke?45:39.34;
 if(!wired)top(power,0,y,-2.36,o=>{
  if(classic){
   rect(o,grey,0,0,-2.1,23.28,8.85,4.7,2.85,.64);
   rect(o,shadow,0,0,.33,19.1,5.63,.65,1.8);
   rect(o,carbon,0,0,.67,15.2,3.24,.36,.91);
   for(let i=0;i<6;i++)box(o,gold,2.1*(i-2.5),0,.87,.82,1.79,.16);
  }else{
   if(ds4){
    const lens=curves([-19,2],[-16,6.7],[-13,8,-13,8,13,8],[16,6.7],[19,2],[9,1,1,1,-19,2]);
    extrude(o,carbon,lens,-.98,3.43,.57,8);
    extrude(o,cyan,lens,.74,.38,.12,8);
   }
   usb(o,old?"mini":sense||series?"c":"micro");
   if(old)for(let k=0;k<4;k++){
    const x=-23.5+k*4.64;
    rect(o,k?trim:scarlet,x,0,-.25,2.73,2.54,.9,.51);
    text(o,String(k+1),x,3.1,.04,1.7);
   }
  }
  if(!ps){
   pill(o,shadow,-18,0,.91,8.24,5.24,3.95);
   pill(o,classic?china:carbon,-18,0,2.34,7.46,4.39,2.7);
   if(!classic)for(let i=0;i<3;i++)torus(o,steel,-18+i*1.33-1.3,0,3.7,.73,.11,undefined,16);
  }
 });
 if(!old&&!duke){
  const Y=ds4?-20.14:sense?-25.25:classic?-23.18:-23.63;
  bottom(shell,0,Y,-2.65,o=>{
   const jack=sense?0:ds4?5.97:classic?0:-11.56;
   disk(o,black,jack,0,-.14,3.08,.94);
   torus(o,dark,jack,0,.38,2.17,.37);
   disk(o,shadow,jack,0,.4,1.91,.16);
   torus(o,steel,jack,0,.5,1.74,.083);
   if(sense||classic){
    for(const s of sides){
     pill(o,shadow,s*6.79,0,.01,4.4,2.1,.9);
     pill(o,sense?gold:carbon,s*6.79,0,.44,3.75,1.52,.32);
    }
   }else{
    const x=ds4?-4.47:4.35,w=ds4?10.94:14.5;
    rect(o,shadow,x,0,.05,w+1.54,4.64,1.05,1.42);
    rect(o,graphite,x,0,.59,w,2.72,.35,.76);
    for(let i=0;i<8;i++)box(o,gold,x+(i-3.5)*w/9,-.35,.8,.42,1.37,.11);
   }
  });
 }
 if(wired){
  const z=-2.93;
  wire(power,rubber,[[0,y,z],[0,y+14,z],[8,y+24,z-2],[24,y+27,z-4],[39,y+25,z-7],[48,y+24,z-7]],1.96,12);
  for(let i=0;i<6;i++)disk(power,graphite,0,y+1.71*i,z,3.74-i*.174,1.33,"y");
  disk(power,rubber,0,y+4.78,z,2.6,11.76,"y");
  assembly(power,t=>{
   const w=duke?16.1:24.11;
   rect(t,black,0,0,-11,w,10,22,3.26,1.16);
   rect(t,graphite,0,0,-.35,w+.51,10.48,2.64,3.2,.39);
   for(let i=0;i<5;i++){
    rect(t,rubber,0,0,-7.36-i*2.56,w+.55,10.48,1.16,3.36,.27);
    disk(t,carbon,0,0,-23-i*1.56,3.8-.22*i,1.19);
   }
   disk(t,rubber,0,0,-26,2.89,9);
   if(duke){
    disk(t,dark,0,0,5,4.86,8.52);
    disk(t,graphite,0,0,9.3,4.1,.22);
    for(const s of sides)for(const k of sides)disk(t,gold,s*1.57,k*1.46,9.78,.44,1.19);
   }else{
    rect(t,carbon,0,0,5.58,w-2.1,7.44,10,1.28,.44);
    for(let i=0;i<9;i++){
     const a=(i-4)*2.21;
     rect(t,shadow,a,0,10.58,1.54,3.01,.44,.28);
     box(t,gold,a,0,10.83,.56,1.61,.14);
    }
    for(const s of sides)box(t,black,s*3.3,0,5.6,.49,7.79,10.03);
   }
  },[0,0,0],[0,PI/2,0],[76,y+24,z-7]);
 }
}

// Place the boundary of each grip directly on the lower mould. The texture
// repeats in physical units, independently of the size of a hand rest.
function palm(s){
 if(old||duke||classic)return;
 const x=ps?0:-2,low=ds4?-44:-47;
 const p=(u,v)=>[s*(u+x),v];
 const rim=sample(curves(p(46,8),[...p(46,19),...p(53,21),...p(61,14)],
  [...p(71,3),...p(77,-25),...p(73,low+3)],[...p(67,low-6),...p(59,low+2),...p(54,-29)],
  [...p(49,-18),...p(46,-8),...p(46,8)]),.89);
 const h=(a,b)=>back(a,b)-.32,lip=inset(rim,.36);
 const uv=([a,b,c])=>[(a+s*c*.23)/12,b/12];
 join(shell,edge||!ps?onyx:grips,[at(lip,h),at(rim,(a,b)=>back(a,b)-.14),at(rim,(a,b)=>back(a,b)+.25)],false,uv);
 skin(shell,grips,lip,h,{pitch:1.04,back:true,uv,normal:(a,b)=>normalAt(h,a,b,-1)});
 if(one||series){
  lineOn(shell,shadow,[p(50,27),p(45,18),p(44,-3),p(47,-20),p(55,-38)],back,.24,-.14);
 }
 if(edge){
  // Three-position stops, profiled metal lever blades and release catch.
  rear(shell,s*35,21,o=>{
   pill(o,shadow,0,0,.37,12.7,5.64,1.52,PI/2);
   pill(o,carbon,0,1.81,1.26,7.53,4.59,2.1,PI/2);
   for(let j=0;j<3;j++){
    box(o,steel,0,1.81+(j-1)*1.1,2.41,3.8,.33,.41);
    for(let i=0;i<=j;i++)box(o,dark,s*(4.78+i*.96),4-j*4,.43,.48,1.75,.48);
   }
  });
  rear(shell,s*36,-4,t=>{
   pill(t,onyx,0,0,.17,14.4,7.96,2.46,PI*.5);
   disk(t,steel,0,1,1.51,2.62,1.01);
   loft(t,silver,[[-17,-s*6,7,1,.41],[-16,-s*6,7,3.1,.95],[-13,-s*5.2,6.6,4.34,1.26],
    [-6,-s*2.7,5,3.61,1.13],[0,0,3.2,2.9,1.36],[3.6,.24*s,2.34,2,1.11],[4,.3*s,2.1,.1,.1]],.58);
  });
 }
}
function identification(){
 const id=({ds1:"SCPH-1200",ds2:"SCPH-10010",ds3:"CECHZC2",ds4:"CUH-ZCT2",sense:"CFI-ZCT1W",
  edge:"CFI-ZCP1",duke:"XBOX",x360:"XBOX 360",xone:"1708",series:"1914"})[shape];
 if(ps||duke){
  const y=old?11:7.8,m=old?()=>-13.6:back,color=sense?"#85858c":"#a6a7ab";
  rear(shell,0,y,t=>{
   if(!sense)rect(t,onyx,0,0,-.04,46.6,16.75,.82,1.2,.23);
   const z=sense?.16:.45;
   const name=duke?"XBOX CONTROLLER":old&&wired?"ANALOG CONTROLLER":"WIRELESS CONTROLLER";
   text(t,ps?"SONY":"Microsoft",0,5.33,z,2.64,color);
   text(t,name,0,1.95,z,1.45,color);
   text(t,"MODEL  "+id,0,-.7,z,1.44,color);
   text(t,duke?"XBOX":sense?edge?"DualSense Edge":"DualSense":old?"PlayStation":"DUALSHOCK 4",0,-4.87,z,2.12,color);
  },m);
  if(!wired)rear(shell,-24,18,t=>{
   torus(t,dark,0,0,.1,.98,.15,undefined,24);
   disk(t,shadow,0,0,.13,.89,.34);
  },m);
  if(edge)rear(shell,0,-12.56,t=>{
   pill(t,shadow,0,0,.08,16.7,4.9,1.24);
   pill(t,carbon,-2.76,0,.69,9.97,4.39,1.49);
   for(let i=-1;i<2;i++)box(t,steel,-2.76+1.35*i,0,1.53,.39,3,.43);
   text(t,"RELEASE",0,4,.09,1.56,"#76767b");
  });
 }else{
  const w=classic?49.6:58.56,h=classic?41.62:36.21,depth=classic?16.32:4.02;
  rear(power,0,9.36,t=>{
   rect(t,shadow,0,0,-2.67,w+1.4,h+1.49,6.37,4.26,.59);
   rect(t,classic?china:body,0,0,depth/2-.54,w,h,depth,3.89,1.05,6);
   const z=depth-.53;
   if(classic){
    pill(t,grey,0,h*.46,z-1.42,16.71,7.85,4.35);
    for(let i=0;i<4;i++)box(t,china,0,h*.46-1.88+1.22*i,z+.78,12.57,.48,.41);
   }else{
    for(let i=0;i<4;i++)pill(t,graphite,0,h*.5-5.67+i*1.14,z+.08,13.86,.68,.49);
    for(const s of sides)bar(t,steel,0,7.34,s*1.87,9.22,z+.036,.38);
   }
   text(t,"XBOX",0,-1.38,z+.05,3.76,classic?"#a4a39e":"#46474b");
  });
  rear(shell,0,-14.7,o=>text(o,"MODEL   "+id,0,0,.15,1.68,"#999a9a"));
 }
 // The modern shells hide their fasteners behind clips or trim.
 if(ds4||duke)for(const s of sides)for(const [x,y] of [[48,22],[59,-27]])
  rear(shell,x*s,y,o=>screw(o,0,0,.14,1.62,false,dark),back,y<0?.29:0);
 if(old){
  for(const s of sides){
   for(const [x,y,z] of [[48,21,-24.94],[59,-28,-26.98],[22,-10,-17.07]])
    screw(shell,s*x,y,z,1.54,true,dark);
   torus(shell,shadow,span*s,centerY,-3.14,23.51,.19,undefined,78);
   torus(shell,shadow,stickX*s,stickY,-3.14,15.92,.17);
  }
  box(shell,shadow,0,32.01,-3.14,80,.12,.43);
 }
}

// Representative internal stack, with joystick cans and switch contacts
// registered to the same XY coordinates as their controls.
function electronics(){
 const z=-2.43,f=z+.62,trace=mat("FR4 / tracks","#387867",.52,.23);
 const x=old?63:62,y=old?-5:-9;
 const contour=poly([[-x,22],[-x+5,27],[-31,27],[-27,30],[27,30],[31,27],[x-5,27],[x,22],
  [x,y+5],[x-5,y],[41,y],[35,-17],[16,-17],[11,-6],[-11,-6],[-16,-17],[-35,-17],[-41,y],[-x+5,y],[-x,y+5]]);
 const posts=[];
 for(const s of sides)for(const [a,b] of [[37,23],[12,26],[37,-3]]){
  contour.holes.push(hole(s*a,b,1.22));
  posts.push([s*a,b]);
 }
 extrude(board,pcb,contour,z,1.2,.09,6);
 for(const [a,b] of posts)torus(board,gold,a,b,f,1.65,.34,undefined,24);
 ic(board,0,10,f,12,12);
 ic(board,19,14,f,6,9);
 ic(board,-20,17,f,7,5.24);
 box(board,steel,-14,9,f+.96,6.39,3.54,1.94);
 for(const s of sides){
  chipline(board,s*18-4.1,5,f,6,1.58,.59);
  chipline(board,s*23-5,23,f,7,1.55,.65);
  chipline(board,s*9-1.6,18,f,3,1.41,.7);
  for(let i=0;i<5;i++){
   const k=i*.75;
   const path=[[s*7.31,7+k],[s*(10.42+k),7+k],[s*(14.3+k),10.88+k],
    [s*(27.79+k),10.88+k],[s*(31.4+k),14.49+k],[s*(36.52+k),14.49+k]];
   for(let j=1;j<path.length;j++)bar(board,trace,...path[j-1],...path[j],f,.25,.07);
   disk(board,gold,...path.at(-1),f,.38,.13,"z",10);
  }
  const [a,b]=stickAt(s);
  rect(board,steel,a,b,f+3.09,12.17,12.11,6.21,.93,.53,3);
  disk(board,shadow,a,b,f+6.26,4.14,.23);
  torus(board,silver,a,b,f+6.36,4.31,.48);
  disk(board,carbon,a,b,f+8.07,2.1,4.32);
  for(let i=0;i<2;i++)assembly(board,t=>{
   rect(t,pcb,0,7,3.84,8.94,2.7,7.23,.99,.31);
   disk(t,china,0,8.51,3.88,2.62,1.73,"y",20);
   for(let j=-1;j<2;j++)box(t,silver,j*2.39,7.45,.09,.53,2,1.43);
  },[0,0,0],[0,0,s*PI*i/2],[a,b,f]);
 }
 for(let i=0;i<4;i++){
  const [u,v]=faceKey(i),t=i*PI/2,r=ps?8.6:8;
  const axis=ps?[-span+r*Math.cos(t),centerY+r*Math.sin(t)]:[-stickX+r*Math.cos(t),stickY+r*Math.sin(t)];
  for(const [a,b] of [[u,v],axis]){
   if(Math.abs(a)>x-3.1||b>24.4||b< -14)continue;
   disk(board,epoxy,a,b,f+.08,3.05,.15,"z",22);
   for(let j=-2;j<3;j++)box(board,gold,a+j*.81,b+(j%2?.34:-.34),f+.18,.41,3.01,.07);
  }
 }
 if(!wired&&ps){
  battery(power,0,9,-9.41,43,24);
  for(const s of sides)wire(power,s>0?scarlet:rubber,[[21,14+s,-9],[26,15+s,-9],[27,19+s,-8],[25,20+s,-4]],.45);
 }
 for(const s of sides){
  // Separate actuator housings on DualSense. Earlier motors carry an
  // eccentric weight on the shaft, with different masses left and right.
  const axis=s*(old?56:55),r=sense?9.3:s<0?8.47:7;
  assembly(haptics,t=>{
   disk(t,steel,0,0,0,r,18.56,"y",36);
   for(const k of sides){
    disk(t,dark,0,k*9.39,0,r+.11,1.68,"y",36);
    disk(t,black,0,k*10.36,0,r*.73,.43,"y",28);
   }
   if(sense){
    for(let i=-1;i<=1;i++)disk(t,copper,0,i*1.14,0,r+.13,.84,"y",36);
    disk(t,silver,0,-10.51,0,4.09,2.13,"y",28);
   }else{
    disk(t,steel,0,-12.47,0,1.17,5.64,"y",24);
    for(let i=0;i<(s<0?4:2);i++)disk(t,silver,0,-12-1.29*i,2.35,r*.61,1.11,"y",22);
   }
  },[0,0,0],[.23,0,.24*s],[axis,-16.3,-10.17]);
  for(const k of sides)wire(haptics,k<0?rubber:scarlet,[
   [axis-2*s,-6.34,-8+k],[s*47,-5,-9+k],[42*s,-4.75,-8+k],[s*40,1.6+k,-3.42]],.44);
 }
}

export function hardware(){
 for(const s of sides){shoulder(s);palm(s)}
 identification();
 bridge();
 electronics();
}
