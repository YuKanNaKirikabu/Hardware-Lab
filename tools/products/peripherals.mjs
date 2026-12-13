import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {keyboard as buildKeyboard} from "./keybed.mjs";
import {loft} from "./surfaces.mjs";
const satin=metal("stand","#484b52",.35),ice=mat("light guide","#4fd6ce",.23);
export function keyboard(o,p){
 buildKeyboard({base:o,caps:o,switches:o,plate:o,board:o,stabs:o,cable:p},true);
}
export function monitor(o,p){
 opts.camera=[.53,.29,1];opts.roll=0;
 rect(o,graphite,0,0,0,548,319,19,6,3.8,10);
 rect(o,black,0,3.2,8.73,545,309,6,4,1.67,8);
 screen(o,0,4,12.12,532,299.25,false,2);
 rect(o,satin,0,-153.5,10,547,14,7,2.38,1.4);
 text(o,"H A R D W A R E",0,-153.5,13.61,4.36);
 disk(o,ice,246,-153.5,13.73,1.66,.43);
 for(let i=0;i<5;i++)disk(o,rubber,167+13*i,-160.37,0,3.45,3.69,"y");
 rect(o,graphite,0,0,-17.87,474,255,21.5,25,9);
 for(let i=0;i<63;i++)box(o,shadow,(i-31)*6.3,96,-28.76,3.43,17,.67);
 for(const s of sides)for(const t of sides)screw(o,s*50,t*50,-28.78,4.4,true);
 disk(o,black,0,0,-37,53,27);
 rect(o,satin,0,-107,-59,45,238,29,8,5.4);
 rect(o,shadow,0,-174,-74,24,43,3.41,12,1.26);
 disk(o,satin,0,-224,-59,38,12,"y");
 for(const s of sides){
  assembly(o,a=>{
   rect(a,satin,0,0,0,190,20,13,9,2.53);
   rect(a,rubber,s*79,0,-7,26,13,4,5,1.9);
  },[0,0,0],[-PI/2,0,-s*.64],[s*73,-235,-7]);
 }
 rect(o,satin,0,-235,-116,39,13,125,6,3.8);
 assembly(p,k=>{
  rect(k,black,0,0,0,142,38,12,3,1);
  for(const [i,t] of ["HDMI 1","HDMI 2","DP","DC IN"].entries()){
   const x=-51+i*34;
   text(k,t,x,9,6.12,3.44);
   if(i===3)disk(k,shadow,x,-6,6.28,5.1,.86);
   else{
    rect(k,steel,x,-6,6.34,17,7.8,1,1.32);
    rect(k,shadow,x,-6,6.92,15,6,.45,1.02);
    box(k,gold,x,-6,7.22,10,1,.54);
   }
  }
 },[0,0,0],[0,PI,0],[117,-84,-31]);
}
export function mouse(o,p){
 opts.camera=[-.66,-.48,1];opts.roll=-.19;
 const body=resin("satin body","#37393e",.36),click=resin("satin keys","#43464a",.32);
 const rows=[[-60,0,0,.03,.03],[-58,-1,1,13,6],[-51,-2,4,24,12],[-34,-3,8,31,17],
 [-15,-2,10,30.88,19],[4,0,9,28.6,18],[23,1,6,29,15],[42,1,2.6,30,11.6],[52,0,1.8,28,10],[57,0,1,18,8],[59,0,1,.02,.02]];
 loft(o,rubber,rows,.76,64);
 loft(o,body,rows.slice(0,7).map(([y,x,z,w,t])=>[y,x,z+3,w*.99,t*.92]).concat([[28,1,10,15,7],[30,1,10,.1,.1]]),.74,64);
 for(const s of sides){
  const btn=[[2,14,19,0,0],[7,14,20,10.2,6.77],[16,15,17,12,8.1],[33,16,12,13,7.64],[48,15,7,13,7.53],[56,14,5,11,7.2],[59,13,4,7,4],[60,13,4,.02,.02]];
  loft(o,click,btn.map(([y,x,z,w,t])=>[y,s*x,z+(y<30?3.5:1.75),w,t]),.6);
  wire(o,ice,[[s*25,53,1.77],[s*30,39,2],[s*28.6,4,2],[-2+s*31,-21,2.5],[-3+s*29,-42,2],[-1+s*18,-55,.76],[0,-60,.5]],.71);
 }
 rect(o,shadow,0,32,19,10.3,31,6.1,5,1.18);
 disk(o,rubber,0,33,23,10.4,8.74,"x",48);
 for(let i=0;i<31;i++){
  const a=TAU*i/31;
  box(o,graphite,0,33+10.41*Math.cos(a),23+10.41*Math.sin(a),8.56,.54,.88,[a,0,0]);
 }
 for(const s of sides)disk(o,ice,s*4.44,33,23,9.42,.74,"x",40);
 pill(o,shadow,0,8,29.52,10,4.6,2.87,PI/2);
 text(o,"DPI",0,8,31.08,1.63,"#bbbfc2",PI/2);
 for(const s of sides)rect(o,satin,-31,s*9,8,4,14,5,1.83,.77);
 assembly(o,k=>text(k,"HL",0,0,.54,6.73,"#5bdccd"),[0,0,0],[.19,0,0],[-2,-28,28.23]);
 rect(o,black,0,0,-8.7,51,101,2.82,24,1.31);
 for(const s of sides)pill(o,steel,0,38*s,-10.07,30,7,1.74);
 disk(o,shadow,0,0,-10.2,7,1);disk(o,scarlet,0,0,-10.75,2,.42);
 labelBack(o,"OPTICAL    MOUSE",0,-20,-10.22,2.76);
 rect(p,rubber,0,60,1,8,15,7,2,1.4);
 wire(p,rubber,[[0,62,1],[0,79,0],[-17,91,0],[-39,82,0],[-47,58,-1],[-48,27,0]],1.79,12);
 rect(p,graphite,-48,19,0,15,25,7,2,1.26);
 rect(p,silver,-48,.42,0,12,13,4.39,.62);
 for(const s of sides)box(p,shadow,-48+s*3,-.93,2.21,2.07,2.39,.12);
}
