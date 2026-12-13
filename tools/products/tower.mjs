import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {case as enclosure,psu,fan,gpu,cooler} from "./cooling.mjs";
import {board,ssd,cpu,ram} from "./silicon.mjs";
import {monitor,keyboard,mouse} from "./peripherals.mjs";
function install(owner,build,pos,angle=[0,0,0]){
 assembly(owner,k=>build(k,k,true),[0,0,0],angle,pos);
}
const shell=separate("case",-390),main=separate("board",-95),cooling=separate("cooler",165);
const memory=separate("ram",110,82),supply=separate("psu",-44,0,-94);
const cables=separate("power",260),front=separate("front",185,104),desk=separate("peripherals",-24,-135);
enclosure(shell,shell,true);
install(shell,fan,[-186,132,22],[0,PI/2,0]);
install(supply,psu,[-125,-167,1],[PI/2,0,0]);
install(main,board,[-65,52,-65]);
install(separate("cpu",37),cpu,[-71,129,-56.1]);
install(cooling,cooler,[-71,129,-52]);
for(const x of [-1,19])install(memory,ram,[x,126,-41.24],[PI/2,PI/2,0]);
install(separate("ssd",77),ssd,[-87,62,-58.72]);
install(separate("gpu",222,0,-78),gpu,[-57,26,0],[PI/2,0,0]);
for(let i=0;i<8;i++){
 const x=(i-3.5)*3.76;
 wire(cables,i%2?rubber:graphite,[[43,139+x,-56],[43,139+x,-29],[62,139+x,-8],[90,139+x,-17],[96,139+x,-89]],1.73);
 wire(cables,rubber,[[-138+x*.52,196,-58],[-138+x*.52,200,-28],[-122+x,207,-21],[-102+x,207,-34],[-102+x,201,-89]],.97);
 wire(cables,i%2?graphite:rubber,[[55,17,60],[55,17,83],[71+x,7,88],[82+x,-56,57],[86+x,-111,33],[85+x,-157,27],[-50,-156,27+x]],1.28);
}
for(let i=0;i<4;i++){
 wire(front,i%2?rubber:graphite,[[11+3*i,-91,-58],[24+3*i,-98,-46],[83+3*i,-91,-49],[91+3*i,-51,-86],[113+3*i,95,-88],[165+3*i,211,-58]],1.15);
}
install(desk,monitor,[-527,6,-5]);
install(desk,keyboard,[-548,-204,236],[-PI/2+.116,0,0]);
install(desk,mouse,[-262,-222,221],[-PI/2,0,0]);
opts.camera=[.39,.33,1];opts.roll=0;opts.exploded=[.83,.41,1];
