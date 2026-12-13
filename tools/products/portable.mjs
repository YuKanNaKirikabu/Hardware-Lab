import {T,d,shape,opts,separate,moving,assembly,resin,black,white,rubber,graphite,glass,scarlet,
 blue,shadow,steel,silver,led,dark,gold,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,
 labelBack,screen,button,stick,dpad,holes,screw,extrude,poly,electronics,battery} from "./core.mjs";

const shell=separate("shell",-47),buttons=separate("buttons",66),display=separate("screen",32),
 slot=separate("slot",-33),board=separate("board",0),power=separate("power",-19);
const pale="#d4d7da",grey="#919598",navy="#262b57";
const burgundy=resin("berry","#8e1645"),trim=resin("trim","#464952");
function frontKeys(x,y,z,r,span,colors,letters=["A","X","Y","B"],light=pale){
 for(let i=0;i<4;i++){
  const a=i*PI/2,u=x+span*Math.cos(a),v=y+span*Math.sin(a);
  const control=i?buttons:moving(buttons,"action",[u,v,z],.89);
  button(control,colors[i],u,v,z,r,1.93,letters[i],light);
 }
}
function vents(o,x,y,z,n,w,step,angle=0){
 for(let i=0;i<n;i++)pill(o,shadow,x+Math.cos(angle)*i*step,y+Math.sin(angle)*i*step,z,w,.73,.11,angle+PI/2);
}
function lens(o,x,y,z,r){
 disk(o,shadow,x,y,z,r,.22);torus(o,steel,x,y,z+.08,r*.78,.13);
 disk(o,glass,x,y,z+.19,r*.57,.21);disk(o,silver,x-r*.21,y+r*.24,z+.32,r*.12,.07);
}
function backPlate(w,h,z,code,col=graphite){
 rect(shell,col,0,0,z,w,h,4.4,4,1.26,7);
 for(const a of sides)for(const b of sides)screw(shell,a*(w*.5-5),b*(h*.5-5),z-2.22,1.29,true);
 labelBack(shell,code,0,-h*.34,z-2.24,2.1,grey,w*.52);
}
function hybrid(){
 const gen2=shape==="switch2",oled=shape==="oled",W=gen2?272:oled?242:239,H=gen2?116:102,w=gen2?200:oled?174:173;
 const sw=gen2?174.7:oled?155:137.2,sh=sw*9/16,joy=separate("joycons",1,0,34);
 const left=gen2?graphite:oled?white:resin("cyan","#00b5d7"),right=gen2?graphite:oled?white:resin("neon","#ff4434");
 const accents=[resin("orange","#ff642f"),resin("ice","#82d5f7")];
 opts.camera=[.255,.32,1];opts.roll=-.136;
 backPlate(w,H,-4.75,gen2?"BEE-001":oled?"HEG-001":"HAC-001",black);
 rect(shell,black,0,0,-.22,w,H,5.1,3.55,.38,7);
 rect(shell,trim,0,0,2.24,w-.36,H-.41,.46,3.29,.17);
 rect(shell,black,0,0,4.58,w-.35,H-.26,4.48,3.1,.38);
 rect(display,glass,0,0,6.83,w-3,H-3,.29,2.6,.105);
 screen(display,0,.27,7.02,sw,sh);
 for(const s of sides){
  const m=s<0?left:right,edge=accents[s<0?1:0],x=(w+W)*.25*s;
  const r=gen2?28:23,u=(W-w)*.5-1.09;
  function side(a,b){
   const f=new T.Shape(),left=w/2+.63+a,right=left+u-2*a,t=H/2-b;
   f.moveTo(s*left,-t);f.lineTo(s*(right-r),-t);f.quadraticCurveTo(s*right,-t,s*right,-t+r);
   f.lineTo(s*right,t-r);f.quadraticCurveTo(s*right,t,s*(right-r),t);f.lineTo(s*left,t);f.closePath();return f;
  }
  rect(joy,gen2?edge:dark,s*(w/2+.24),0,-.3,1.26,H-4,10.96,.5,.21);
  extrude(joy,m,side(.56,.82),-3.41,6.44,.55,16);
  extrude(joy,gen2?edge:shadow,side(.54,.78),-.15,.42,.1,12);
  extrude(joy,m,side(.74,.97),3.41,6.68,.73,16);
  const signX=s*(w/2+6.85),stickY=(s<0?21.8:-6.2)*H/102;
  bar(buttons,black,signX-3.1,H/2-9,signX+3.1,H/2-9,7.46,1.85,1.47);
  if(s>0)box(buttons,black,signX,H/2-9,7.46,1.85,6.2,1.48);
  stick(buttons,x,stickY,6.75,gen2?7.77:6.82,gen2?edge:graphite,rubber,false);
  if(s>0)frontKeys(x,21.6*H/102,6.75,3.62,8.35,[black,black,black,black]);
  else for(let j=0;j<4;j++){
   const a=j*PI/2,X=x+8.27*Math.cos(a),Y=-6.93+8.27*Math.sin(a);
   button(buttons,black,X,Y,6.75,3.67,1.66);
   assembly(buttons,o=>extrude(o,trim,poly([[-1,-1.34],[1.45,0],[-1,1.34]]),0,.085),[0,0,0],[0,0,a],[X,Y,8.45]);
  }
  const bx=signX+s*4.4;
  if(s<0){
   rect(buttons,graphite,bx,-24,7.3,8.15,8.15,1.21,1.36,.24);disk(buttons,black,bx,-24,7.94,2.93,.11);
  }else{
   button(buttons,silver,bx,-24,6.78,4.72,.59);button(buttons,black,bx,-24,7.33,4,.85);
   bar(buttons,paleMat,bx-2,-23.9,bx,-22.3,8.26,.53);bar(buttons,paleMat,bx,-22.3,bx+2,-23.9,8.26,.53);
   box(buttons,paleMat,bx,-24.86,8.26,2.67,2,.095);
   if(gen2){rect(buttons,black,bx,-38,7.34,8.24,8.24,1.38,1.34,.23);text(buttons,"C",bx,-38,8.07,3.79,pale)}
  }
  rect(buttons,black,x-s*3,H/2-.91,1.6,20.2,4.6,6.23,1.87,.72);
  rect(buttons,rubber,x-s*3,H/2-3.6,-7.2,20.5,11,11.3,4.04,1.58,9);
  rect(joy,m,x,26,-6.75,26,34,8.25,10,3.9,10);
  for(const yy of [-37,39])screw(joy,signX,yy,-6.67,1.07,true);
  pill(shell,shadow,s*(sw/2-11),-H/2+3.5,7.03,18,.98,.15);
  for(let i=0;i<2;i++)box(joy,black,x+s*(u/2-.5),-5+i*14,0,.74,6.7,2.4);
 }
 const rear=gen2?-7.41:-7.19;
 if(gen2){
  for(const s of sides)rect(shell,graphite,s*(w/2-6),-H*.23,rear,6,H*.47,1.03,1.13);
  rect(shell,graphite,0,-H*.457,rear,w-6,7,1.06,2.6);
 }else rect(shell,graphite,oled?0:64,-H*.237,rear,oled?w-5:21,H*.47,.88,1.04);
 labelBack(shell,"NINTENDO",0,16,-7.02,3.14,pale);labelBack(shell,gen2?"SWITCH  2":"SWITCH",0,8,-7.02,5,pale);
 for(let i=0;i<14;i++)box(shell,shadow,-21+i*2.7,H/2-.02,.34,1.75,.19,6.27);
 for(let i=0;i<3;i++)rect(buttons,rubber,-w/2+16+i*10,H/2+.33,.34,i?8:6.8,1.18,3.23,.56,.27);
 disk(shell,shadow,w*.242,H/2,.27,2.14,.32,"y");
 for(const s of gen2?sides:[-1]){
  box(shell,steel,0,s*H/2,.15,9.34,.25,3.57);box(shell,shadow,0,s*(H/2+.13),.15,8.72,.14,3);
  box(shell,graphite,0,s*(H/2+.21),.15,6.5,.075,.59);
 }
 rect(slot,black,w/2-17,H/2-4,.4,23,9.1,7.71,1,.28);
 for(let i=0;i<14;i++)box(slot,gold,w/2-26+i*1.35,H/2-6,4.29,.8,4,.14);
 const shield=separate("shield",-27),fan=separate("cooling",13);
 rect(shield,steel,0,1,-2.61,w*.92,H*.8,.69,3.5,.25);
 electronics(board,w*.17,4,-.54,w*.55,H*.73);
 battery(power,-w*.269,-4,-.25,w*.37,H*.64);
 disk(fan,black,7,24,1.43,14.4,2.66);
 for(let i=0;i<23;i++){
  const a=i*TAU/23;box(fan,graphite,7+8.8*Math.cos(a),24+8.8*Math.sin(a),3.03,9,.86,.75,[0,0,a+.35]);
 }
 disk(fan,steel,7,24,2.99,4.51,1.04);
}
const paleMat=resin("silk","#c6cbd3");
function classic(){
 const p=shape==="pocket",w=p?77.6:90,h=p?127.6:148,depth=p?25:32;
 const bone=resin("housing",p?"#a8acb2":"#d4d4c6"),dots=resin("lens frame",p?"#4a5056":"#55586a");
 opts.camera=[.36,.32,1];opts.roll=-.175;
 const body=(inset=0)=>{
  const x=w/2-inset,y=h/2-inset,r=p?14:22,f=new T.Shape();
  f.moveTo(-x+5,-y);f.lineTo(x-r,-y);f.quadraticCurveTo(x,-y,x,-y+r);f.lineTo(x,y-5);
  f.quadraticCurveTo(x,y,x-5,y);f.lineTo(-x+5,y);f.quadraticCurveTo(-x,y,-x,y-5);f.lineTo(-x,-y+5);f.quadraticCurveTo(-x,-y,-x+5,-y);return f;
 };
 extrude(shell,bone,body(1.6),-depth*.266,depth*.465,1.58,12);
 extrude(shell,trim,body(.47),-depth*.024,.75,.19,10);
 extrude(shell,bone,body(1.64),depth*.236,depth*.513,1.61,12);
 const z=depth*.4925,cy=p?32:34,gw=p?63:74,gh=p?50:57;
 rect(shell,dots,0,cy,z+.19,gw,gh,.53,p?3:6,.22,10);
 rect(display,black,.4,cy,z+.482,p?49:49,p?45:44,.4,1);
 screen(display,.4,cy,z+.81,p?46.3:45.8,p?41.7:41.2);
 disk(shell,scarlet,p?-27.42:-30,cy+4,z+.55,1.22,.35);
 if(!p){
  for(const s of sides)bar(shell,s>0?burgundy:blue,-33,cy+24+s*.76,33,cy+24+s*.76,z+.51,.66,.073);
  rect(shell,dots,7.6,cy+24,z+.57,35,3.2,.09,.1);
  text(shell,"DOT MATRIX WITH STEREO SOUND",7.6,cy+24,z+.636,1.35,"#dfdfdc",0,34);
  text(shell,"BATTERY",-30,cy+.6,z+.54,1.21,pale);
  bar(shell,trim,-44,64,44,64,z,.48,.21);
  for(const s of sides)box(shell,trim,32*s,68,z,.49,7.4,.15);
 }
 const line=p?2.36:-.5;
 text(shell,"Nintendo",-w*.311,line,z+.08,2.77,navy,0,17.4);
 text(shell,"GAME BOY",p?2:.3,line+.41,z+.08,4.71,navy,0,p?29.8:32.3);
 if(p)text(shell,"pocket",24.43,line+.14,z+.08,2.65,navy,0,12.76);
 const bY=p?-18:-23;
 dpad(buttons,-w*.269,bY,z,p?10:11.92);
 pill(shell,p?trim:paleMat,w*.261,bY,z+.12,p?33.5:37,p?14.5:15.67,.62,.47);
 for(const s of sides){
  const X=w*.261+s*8.15,Y=bY+s*4.14;
  button(s<0?buttons:moving(buttons,"A",[X,Y,z],1.2),p?black:burgundy,X,Y,z+.43,5.54,2.53);
  text(shell,s<0?"B":"A",X+3.84,Y-8,z+.07,3.1,navy,.45);
  pill(buttons,rubber,s*8,-h*.31,z+.64,13.55,3.74,2.53,.45);
  text(shell,s<0?"SELECT":"START",s*8+2,-h*.31-4.9,z+.08,1.79,navy,.45);
 }
 vents(shell,w*.211,-h*.419,z+.09,6,14.05,3.78,.53);
 for(const s of sides){
  disk(shell,graphite,s*(w/2-.17),h*.19,0,5.3,1.64,"x");
  for(let i=0;i<13;i++)box(shell,black,s*(w/2+.63),h*.19-4.58+i*.73,0,.3,.28,4.43);
 }
 rect(shell,black,-w*.29,h/2-.24,3,14,1.91,5,1.1);rect(buttons,bone,-w*.31,h/2+.52,3,7,2.14,4.6,.86);
 disk(shell,shadow,0,-h/2,1,2.12,.54,"y");
 rect(shell,trim,0,-h*.24,-depth/2,w*.78,h*.38,.59,2.5);
 rect(shell,bone,0,-h*.24,-depth/2-.41,w*.765,h*.372,.72,2);
 for(let j=0;j<7;j++)box(shell,bone,0,-h*.232-j*2.44,-depth/2-.86,w*.61,.97,.55);
 labelBack(shell,p?"MGB-001":"DMG-01",0,2,-depth/2-.17,2.82,navy);
 for(const s of sides)for(const v of [-1,1])screw(shell,s*(w/2-6),v*h*.361,-depth/2,1.54,true);
 electronics(board,0,0,0,w*.84,h*.73);
 rect(slot,black,0,h*.31,-depth/2,59,39,3,2);
 rect(slot,dots,0,h*.345,-depth/2-1.8,55,26,1.53,1.56);
 for(let i=0;i<32;i++)box(slot,gold,(i-15.5)*1.58,h*.166,-depth/2-.99,.73,3.54,.21);
 for(let i=0;i<(p?2:4);i++){
  const y=-h*.24+(i-(p?.5:1.5))*(p?11:12);
  disk(power,i%2?graphite:dark,0,y,-6.1,p?4.7:5.85,p?43:48,"x");
  disk(power,copperCap,0,y,-6.1,p?4.79:5.91,p?7:9,"x");
 }
}
const copperCap=resin("battery stripe","#b18852");
function fold(){
 const sp=shape==="sp",flat=shape==="2ds",first=shape==="ds",lite=shape==="ds-lite",i=shape==="dsi";
 const newer=shape.startsWith("new"),three=newer||flat||shape==="3ds",xl=shape==="new3ds-xl";
 const [W,H,sw,sh,bw,bh,color]=({
  sp:[84.6,82,61.3,40.86,0,0,"#495ba8"],ds:[149,84.7,61,45.75,61,45.75,"#9ca1aa"],
  "ds-lite":[133,73.9,61,45.75,61,45.75,"#d4e4eb"],dsi:[137,74.9,66,49.5,66,49.5,"#2c363d"],
  "3ds":[134,74,76.8,46.1,61,45.75,"#107c98"],"2ds":[144,63,76.8,46.1,61,45.75,"#35446a"],
  new3ds:[142,80.6,82.8,49.7,67,50.25,"#e9e9de"],"new3ds-xl":[160,93.5,106,63.6,84.7,63.5,"#3d4d69"]
 })[shape];
 const m=resin("housing",color,.34),light=(first||lite||(newer&&!xl)),face=three?black:m,key=light?paleMat:graphite;
 const z=5.96,mid=-H*.5;
 opts.camera=[.34,.49,1];opts.roll=-.134;
 if(flat){
  rect(shell,blue,0,0,-3,W,2*H,9,13,1.5,10);
  rect(shell,m,0,0,2,W-1,2*H-1,7.91,12,1,9);
 }else{
  rect(shell,m,0,mid,-2.43,W,H,7.75,first?11:5,1.52,10);
  rect(shell,trim,0,mid,1.24,W-.45,H-.52,1,5,.36);
  rect(shell,m,0,mid,3.76,W-.36,H-.31,4.4,first?10:4.7,.78,9);
  const r=sp?4.82:4.21;
  disk(shell,trim,0,.2,z,r,W-12,"x");
  for(const s of sides){
   disk(shell,m,s*(W*.5-13),.2,z,r+.23,17,"x");
   disk(shell,black,s*(W*.5-4.4),.2,z,r-.32,.45,"x");
   rect(buttons,key,s*(W*.5-12),.37,-1,18,3.02,5,1.5);
  }
  disk(shell,m,0,.2,z,r+.17,W-45.28,"x");disk(shell,led,W*.327,.15,z,r+.31,1.98,"x");
 }
 const top=(part,draw)=>assembly(part,draw,[0,0,0],[flat?0:sp?-.36:-.48,0,0],[0,flat?0:3.03,flat?0:3.92]);
 top(shell,o=>{
  const w=first?140:W;
  if(!flat){
   rect(o,m,0,H*.5,-1.16,w,H-2,7.4,sp?6:5,1.34,8);
   rect(o,face,0,H*.5,3.91,w-.58,H-2.5,4.09,4.73,.69,8);
   for(const a of sides)for(const b of sides)screw(o,a*(w/2-6),H*.5+b*(H*.5-7.5),-4.91,1.04,true);
  }
  rect(o,sp?black:three?glass:m,0,H*.5,6.05,sp?73:sw+8,sh+8,.51,2);
  if(i||three)lens(o,0,H-6.73,6.24,1.92);
  for(const s of sides){
   if(!sp&&(!flat||s===-1))holes(o,s*(w+sw)*.25,H*.5,6.01,first?5:3,first?5:4,2.51,.59);
   if(!flat)for(const k of sides)disk(o,sp?black:rubber,s*(w*.5-5.7),H*.5+k*(H*.5-8),6.02,1.53,.37);
  }
  if(sp)text(o,"GAME BOY ADVANCE SP",0,10,6.09,2.1,pale);
  if(!flat){
   labelBack(o,"Nintendo",0,H*.5,-4.89,3.84,pale);
   if(i||three)for(const x of three?[-16,16]:[0])disk(o,glass,x,H-9,-4.9,2.8,.4);
  }
 });
 top(display,o=>screen(o,0,H*.5,6.58,sw,sh));
 if(!sp){
  rect(shell,three?black:key,0,mid,z+.17,bw+5,bh+5,.57,1.45);
  screen(display,0,mid,z+.59,bw,bh,true);
 }else{
  holes(shell,0,-37,z+.035,5,5,3,.59);button(buttons,key,0,-13,z,3.13,1.24);
 }
 const px=sp?24.65:(W+bw)*.246,dy=flat?0:mid;
 if(three){
  disk(buttons,shadow,-px,dy+13,z+.07,11.22,.32);
  button(buttons,paleMat,-px,dy+13,z+.15,8.15,2.15);
  dpad(buttons,-px,dy-13,z,8.23,key);
 }else dpad(buttons,-px,dy,z,sp?10.3:9.51,key);
 if(sp){
  for(const s of sides){
   const x=px+6*s,y=mid+3*s;
   button(s>0?moving(buttons,"A",[x,y,z],.8):buttons,graphite,x,y,z,4.84,1.91);
   text(buttons,s>0?"A":"B",x,y,z+1.94,2.93,pale);
  }
 }else frontKeys(px,dy+(three?2:0),z,3.73,9.16,newer&&!xl?[scarlet,blue,resin("green","#39a15c"),resin("yellow","#e7c247")]:[key,key,key,key],undefined,light&&!newer?"#525966":pale);
 if(newer)button(buttons,paleMat,px-8,mid+19,z,3.95,1.83);
 for(const s of sides){
  const x=sp?s*9:newer||flat?px-5:s*15,Y=sp?-65:newer||flat?mid-23+(s>0?3:-4):-H+7.61;
  pill(buttons,key,x,Y,z+.59,sp?7:6.22,3.4,1.43);
  text(shell,s>0?"START":"SELECT",newer||flat?x+9:x,newer||flat?Y:Y-3.8,z+.06,1.41,light?navy:pale);
  screw(shell,s*(W*.5-7),-H+9,-6.34,1.47,true);
 }
 if(three)button(buttons,key,0,-H+6.4,z,3,.95);
 if(!sp)rect(shell,black,W*.5-2,-H*.4,-.61,3.64,H*.56,3,1.27);
 electronics(board,0,mid,-.49,W*.72,H*.64);battery(power,0,mid,-3.39,W*.43,H*.61);
 rect(slot,black,0,-H+4.1,-.38,sp?59:36,9.4,4.59,1.6);
 for(let j=0;j<18;j++)box(slot,gold,(j-8.5)*1.68,-H+5,1.97,.8,6,.22);
 rect(shell,m,0,mid,-6.61,W*.54,H*.72,.87,3.43);
 for(const s of sides)screw(shell,s*W*.22,mid+H*.27,-7.14,1.29,true);
}
if(d.profile==="hybrid")hybrid();else if(d.profile==="battery")classic();else fold();
