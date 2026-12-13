import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
if(shape==="tower"){
 await import("./tower.mjs");
}else{
 const m=separate("module",-18),p=separate("interface",28);
 const name=["case","gpu","psu","fan","cooler","cable"].includes(shape)?"cooling":
  ["board","cpu","ssd","ram","hdd"].includes(shape)?"silicon":"peripherals";
 const build=await import("./"+name+".mjs");
 build[shape.replace("pc-","")](m,p);
}
