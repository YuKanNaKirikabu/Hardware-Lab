import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {keyboard} from "./keybed.mjs";

if(d.profile==="keyboard"){
 keyboard({base:separate("case",-62),caps:separate("caps",126),switches:separate("switches",66),
  plate:separate("plate",20),board:separate("board",-23),stabs:separate("stabs",39),cable:separate("cable",-8,0,21)});
}else{
 const base=separate("base",-10),top=separate("top",14),stem=separate("stem",6),
 contact=separate("contact",-6,-5),spring=separate("spring",-1);
 const cap=resin("nylon","#28292c"),m=resin("POM",({red:"#ef2e36",brown:"#a16038",blue:"#2688db"})[shape],.31);
 opts.camera=[.68,-1.16,1.12];opts.roll=.17;opts.exploded=[.84,-1,.54];
 rect(base,black,0,0,-1.24,13.89,13.89,1.7,.58,.21);
 ring(base,black,0,0,-.17,13.88,13.88,1.29,.44,.89,.12);
 disk(base,black,0,0,-3.35,1.96,4.27);
 for(const s of sides){
  disk(base,black,s*5.08,0,-3.28,.83,3.98);
  rect(base,graphite,4.72*s,0,.72,1.18,7.44,2.52,.27);
  for(const a of sides)rect(base,black,s*6.66,a*4.85,.13,1.11,1.84,2.68,.22);
 }
 // Upper retention rim, pitched walls, light opening and four moulded latches.
 ring(top,cap,0,0,1.37,15.46,15.46,1.13,.63,1.46,.17);
 ring(top,cap,0,0,2.41,13.87,13.87,1.51,.64,1.58,.17);
 ring(top,cap,0,0,4.25,10.43,10.72,2.38,.49,1.42,.16);
 for(const s of sides){
  rect(top,cap,s*5.81,0,3.37,1.55,10.21,3.85,.46,.17);
  for(const a of sides){
   rect(top,cap,s*6.79,a*3.84,1.67,1.08,2.49,4.08,.24);
   rect(top,black,s*7.31,a*3.84,.85,.53,2.58,1.7,.18);
   rect(top,cap,s*4.87,a*5.79,3.52,2.07,1.67,2.47,.36);
  }
  box(top,cap,s*5.7,0,4.14,1.35,10.16,3.27,[0,s*(-.55),0]);
  rect(top,cap,0,s*4,5.08,8.35,1.4,.95,.18);
 }
 rect(top,cap,0,5.49,4.43,8.79,2.31,2.29,.32,.11);
 text(top,"CHERRY",0,5.43,5.6,1.11,"#77797a");
 rect(top,cap,0,-5.78,3.8,7.63,2.54,1.96,.28);
 rect(top,shadow,0,-5.83,4.79,5.33,1.58,.13,.29);
 for(const s of sides)disk(top,steel,s*1.17,-5.85,4.89,.51,.08);

 const slider=moving(stem,"slider",[0,0,5.4],3.7);
 // The slider floor and rails move with the cruciform post.
 rect(slider,m,0,0,3.81,6.99,5.91,2.98,.49,.21);
 for(const s of sides){
  rect(stem,graphite,s*3.83,0,3.57,.54,4.22,3.73,.14);
  rect(slider,m,s*3.07,0,5.72,.8,4.01,2.18,.19);
 }
 const cross=poly([[-.54,1.96],[.54,1.96],[.54,.56],[1.97,.56],[1.97,-.56],[.54,-.56],[.54,-1.96],[-.54,-1.96],[-.54,-.56],[-1.97,-.56],[-1.97,.56],[-.54,.56]]);
 extrude(slider,m,cross,7.14,4.82,.095);
 disk(slider,m,0,0,1.4,1.23,4);
 if(shape==="blue"){
  const jacket=separate("jacket",2.5);
  ring(jacket,white,0,0,1.81,7,6.4,1.49,.62,1,.1);
  const tab=moving(jacket,"click",[0,0,2],2.1,["stem"]);
  rect(tab,white,0,2.76,1.59,6.6,1.88,2,.22);
 }else for(const s of sides)assembly(slider,o=>{
  extrude(o,m,shape==="red"?poly([[0,0],[1.44,.4],[0,2.86]]):poly([[0,0],[1.41,.4],[1.61,1.4],[.86,1.86],[0,3.1]]),0,1,.09);
 },[0,0,0],[PI/2,0,PI/2],[2.5*s,2.17,.54]);
 const helix=[];
 for(let i=0;i<=176;i++){
  const t=i/176,a=t*TAU*8;
  helix.push([1.66*Math.cos(a),1.66*Math.sin(a),-.32+3.31*t]);
 }
 wire(spring,silver,helix,.126,7);
 for(const [x,y] of [[-3.81,2.54],[2.54,5.08]]){
  rect(contact,gold,x,y,-2.36,.98,.38,6.51,.095);
  rect(contact,copper,x,y,1.58,2,.27,4.4,.11);
  disk(contact,gold,x,y-.22,2.49,.48,.41,"y");
 }
 wire(contact,gold,[[-3.81,2.54,.31],[-3.69,4.3,1.3],[-.35,4.18,3.87],[2.54,4.42,2.49]],.22);
}
