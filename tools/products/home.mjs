import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {rotor} from "./rotor.mjs";
const mini=shape==="wii-mini",u=shape==="wii-u",original=!mini&&!u;
const [w,h,l]=original?[44,157,215]:mini?[160,44,193]:[172,46,269];
const shell=separate("shell",-125),drive=separate("drive",82),ports=separate("ports",155),
 board=separate("board",0),power=separate("power",-35,0,-58),fan=separate("fan",-45,0,65);
const enamel=mat("ABS / polished ivory","#f3f4f4",.23,.04,"grain"),piano=mat("piano black","#1b1b20",.155,.12);
const ice=mat("light guide","#4dbdff",.17,.23),red=resin("crimson","#dc1921"),grey="#929397";
const f=l/2,b=-f;
opts.roll=0;opts.camera=original?[.81,.46,1]:mini?[.57,.96,.93]:[-.76,.49,1];
function top(o,callback,y){assembly(o,callback,[0,0,0],[-PI/2,0,0],[0,y,0])}
function sw(o,x,y,w,h,z,label,m=white){
 rect(o,shadow,x,y,z,w+.68,h+.68,.21,h*.25);
 rect(o,m,x,y,z+.23,w,h,.77,h*.205,.15);
 text(o,label,x,y,z+.64,1.56,grey,0,w*.85);
}
if(original){
 rect(shell,enamel,0,0,-2,w,h,l-5,3,1.2,8);
 rect(shell,steel,0,0,f-4.8,w-.9,h-.9,1,3);
 rect(shell,enamel,0,0,f-2.1,w,h,4.2,3,.43);
 rect(shell,steel,0,0,b+.9,w-.35,h-.35,1.8,3);
 rect(shell,white,0,0,b-.2,w-.87,h-.77,1.3,3);
 rect(drive,ice,9,0,f+.21,7.3,133,.6,3,.19);
 rect(drive,graphite,9,0,f+.45,5.2,129,.48,2);
 pill(drive,shadow,9,0,f+.71,125,2.4,.15,PI/2);
 sw(shell,-10,65,13.8,7.9,f,"POWER");disk(shell,led,-10,70.6,f+.14,1,.4);
 sw(shell,-10,44,12,5,f,"RESET");sw(shell,-10,-42,12,5,f,"EJECT");
 rect(shell,steel,-9,1,f+.04,16,62,.13,1.25);
 rect(shell,enamel,-9,1,f+.14,15.38,61.32,.19,1);
 text(shell,"SD",-9,-22,f+.27,2.8,grey);
 text(shell,"Wii",-5,-64,f+.04,9,grey);
 top(shell,o=>{
  for(const [z,len] of [[-21,126],[61,37]]){
   rect(o,steel,-4,z,0,29,len,.34,1.8);
   rect(o,enamel,-4,z,.22,28.34,len-.68,.33,1.48);
  }
  for(let i=0;i<7;i++)box(o,dark,14,87+i*2,0,10,1,.32);
 },h/2);
 for(const side of sides)assembly(shell,o=>{
  for(let i=0;i<20;i++)rect(o,dark,-73+i*3.4,-70,0,1.67,9,.23,.74,.08,2);
  for(const x of [-85,85])for(const y of [-62,62])if(side<0)disk(o,rubber,x,y,.3,4,1);
 },[0,0,0],[0,side*PI/2,0],[side*w/2,0,0]);
 rect(shell,steel,0,-89,-2,65,12,174,3,1.65);
 rect(shell,silver,0,-82.8,-2,64,5.7,172,2.4,1.4);
 for(const s of sides)rect(shell,steel,26*s,-77,-2,7,10,168,2,1.32);
}else if(mini){
 rect(shell,red,0,0,0,w,h-6,l,6,3.8,8);
 top(shell,o=>{
  rect(o,black,0,0,0,w-7,l-7,8,7,2);
  rect(o,shadow,0,4,4,143,143,1,8);
  rect(o,graphite,0,4,4.52,141.55,141.55,1.15,7.5,.46);
  text(o,"Wii",0,3,5.12,15,"#eeeeef");
  for(const s of sides){
   rect(o,red,64*s,-79,4.9,22,12,2.69,1.92,.5);
   text(o,s<0?"POWER":"OPEN",64*s,-79,6.3,2.42,"#411416");
  }
  disk(o,ice,-47,-79,4.35,1.21,.59);
 },19);
 rect(shell,black,0,-19.5,0,w-9,6,l-8,2.5,1.9);
 for(let i=0;i<30;i++)box(shell,shadow,(i-14.5)*4,0,f,2.25,22,.45);
 for(const s of sides)for(let i=0;i<28;i++)box(shell,shadow,s*w/2,0,-68+i*4,.5,20,2);
}else{
 rect(shell,piano,0,0,-3,w,h,l-6,13,1.9,12);
 rect(shell,black,0,0,f-6,w-.59,h-.54,1.32,12.5);
 rect(shell,piano,0,0,f-2.8,w,h,5.6,13,.77,10);
 pill(drive,shadow,4.2,9,f+.14,130,4,.63);
 pill(drive,dark,4.2,9,f+.36,125,1.73,.42);
 rect(shell,dark,-7,-9,f+.096,83,17,.22,2);
 rect(shell,piano,-7,-9,f+.25,82.04,16.3,.28,1.8);
 for(const y of [10,-10]){
  sw(shell,-72,y,11.4,5.9,f,y<0?"POWER":"EJECT",graphite);
  disk(shell,ice,-63,y,f+.14,.9,.42);
 }
 button(shell,scarlet,-56,-9,f,2.4,.44);text(shell,"SYNC",-56,-14,f+.11,1.63);
 text(shell,"Wii",57,-8,f+.05,8.2);text(shell,"U",70,-6,f+.05,6,"#43b6e4");
 for(const s of sides)for(let i=0;i<31;i++)box(shell,shadow,s*w/2,0,-109+i*4,.3,20,2.15);
 top(shell,o=>{for(let i=0;i<13;i++)for(let j=0;j<4;j++)box(o,shadow,-53+j*14,71+i*4,0,12,2.1,.14)},h/2);
}
// Rear I/O, fan, power inlet and optical assembly.
const fx=original?0:48,fy=original?47:0;
assembly(fan,o=>{
 disk(o,shadow,0,0,-3,17.4,1);rotor(o,0,0,-.8,15.2,7);
 for(let i=-6;i<=6;i++)box(o,original?white:graphite,0,i*2.52,2.6,2*Math.sqrt(300-(i*2.52)**2),1.2,1.43);
 for(const s of sides)for(const a of sides)screw(o,s*15,a*15,1,1.06);
},[0,0,0],[0,PI,0],[fx,fy,b-4.3]);
const inlet=(o,x,y,name,W,H,m)=>{
 rect(o,m,x,y,b-1.6,W,H,3.65,1.3);
 rect(o,shadow,x,y,b-3.54,W-2,H-2,.49,.79);
 box(o,steel,x,y-.5,b-3.81,W*.72,1,.25);
 labelBack(o,name,x,y-H/2-2,b-2.2,1.8,original?"#56575a":"#ececee");
};
inlet(power,original?0:-62,original?-60:0,"DC IN",18,11,resin("yellow","#e7c238"));
inlet(ports,original?0:-34,original?-37:0,"AV OUT",21,9,graphite);
inlet(ports,original?0:-7,original?-14:0,"SENSOR",12,7,scarlet);
if(!mini)inlet(ports,original?0:15,original?9:0,"USB",15,7,silver);
if(u)inlet(ports,-34,14,"HDMI",15,6,silver);
assembly(board,o=>electronics(o,0,0,0,130,170),[0,0,0],original?[0,-PI/2,0]:[-PI/2,0,0],original?[-9,0,0]:[0,-8,0]);
assembly(drive,o=>{
 rect(o,steel,0,0,0,136,140,10,5,1);
 disk(o,dark,0,0,5.1,62,.39,"z",72);
 disk(o,silver,0,0,5.36,60,.28,"z",72);
 disk(o,graphite,0,0,5.8,13,1.28);
 torus(o,steel,0,0,6.6,8.4,.92);
 for(const s of sides)for(const a of sides)screw(o,s*61,a*63,5.12,1.48);
},[0,0,0],original?[0,PI/2,0]:[-PI/2,0,0],original?[7,0,20]:[0,7,mini?0:45]);
