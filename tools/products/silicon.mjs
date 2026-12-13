import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
const mask=mat("FR4 / black solder mask","#26282e",.42,.16,"grain"),
 tracks=mat("PCB / traces","#3e4148",.4,.15),whitePrint="#deddda";
const imprint=(o,s,x,y,z,size,w,angle=0)=>text(o,s,x,y,z,size,"#474748",angle,w);
function barcode(o,x,y,z,w,h,m=ink){
 let k=0;
 while(k<w-1){
  const u=(Math.sin(k*167)+2)*.21;
  box(o,m,x+k+u/2-w/2,y,z,u,h,.031);k+=u+.28;
 }
}
export function cpu(o,p,reduced=false){
 rect(o,pcb,0,0,0,40,40,1.39,.76,.19,7);
 rect(o,black,0,0,.81,37.14,36.82,.38,1.95);
 rect(o,steel,0,0,1.41,37.31,37.31,1.12,1.5,.34);
 rect(o,silver,0,0,2.1,35.87,35.87,1.07,1.77,.36,9);
 extrude(o,gold,poly([[-19.64,-19.67],[-17.42,-19.67],[-19.64,-17.35]]),.73,.038);
 imprint(o,"AMD",0,12,2.67,2.54,10);
 imprint(o,"RYZEN",0,3.8,2.67,5.62,28.33);
 imprint(o,"AMD Ryzen 7 2700",0,-2.16,2.67,1.36,20);
 for(const [i,t] of ["YD2700BBM88AF","DIFFUSED IN USA","MADE IN CHINA"].entries())
  imprint(o,t,3.6,-7.91-1.6*i,2.67,1.04,18);
 for(let i=0;i<13;i++)for(let j=0;j<13;j++)
  if(i===0||j===0||Math.sin(i*31.7+j*16.5)>0)box(o,ink,-13+i*.42,-12.81+j*.42,2.67,.43,.43,.035);
 if(reduced){rect(p,gold,0,0,-1.47,36,36,1.6,.6);return}
 // PGA underside with the central keep-out and an orientation corner.
 const keys=new Set(["0,0","0,1","1,0","0,39","39,0","39,39","2,2","37,2","2,37","37,37","4,31","35,8","8,35"]);
 for(let i=0;i<40;i++)for(let j=0;j<40;j++){
  if((i>=12&&i<28&&j>=12&&j<28)||keys.has(i+","+j))continue;
  const x=(i-19.5)*.98,y=(j-19.5)*.98;
  disk(p,gold,x,y,-.728,.33,.13,"z",8);
  disk(p,gold,x,y,-1.68,.147,1.92,"z",8);
 }
 assembly(o,q=>{for(let i=-2;i<=2;i++)chipline(q,-5.51,i*2.52,0,7,1.82,.71)},[0,0,0],[0,PI,0],[0,0,-.7]);
 opts.camera=[.51,.64,1];opts.roll=-.25;
}
export function ram(o,p){
 const q=poly([[-66.7,15.65],[-66.7,-14],[-65.1,-15],[3.3,-15.58],[3.3,-11],[4.92,-11],[4.92,-15.58],[64,-14.9],[66.7,-13.7],[66.7,15.65]]);
 extrude(o,pcb,q,0,1.36,.1);
 for(const s of sides){
  for(let i=0;i<144;i++){
   const x=-64.42+i*.88+(i>77?2.16:0);
   box(p,gold,x,-13.38+.58*(x/66)**2,s*.73,.67,3.73,.13);
  }
  for(let i=0;i<8;i++){
   const x=(i-3.5)*14.93;
   rect(o,epoxy,x,2.28,s*1.41,12.11,15.76,1.39,.57,.17,3);
   if(s>0){
    text(o,"DDR4",x,4.32,2.14,1.49,"#868888");
    text(o,"SDRAM",x,1.35,2.14,.92,"#868888");
    disk(o,steel,x-4.9,-4.21,2.13,.37,.09,"z",8);
   }
  }
 }
 for(const i of [-1,1])for(let row=0;row<2;row++)chipline(o,i<0?-58:6,row?12.62:-8.77,.72,27,1.9,.75);
 rect(o,white,-25,2.47,2.23,51,16.55,.14,.56);
 imprint(o,"8GB    DDR4   1Rx8", -25,7.19,2.34,2.12,46);
 barcode(o,-25,2.07,2.35,43,4);
 imprint(o,"PC4-25600     1.2V     CE", -25,-3.11,2.35,1.54,42);
 opts.camera=[.43,.57,1];opts.roll=-.16;
}
export function ssd(o,p){
 const q=poly([[-40,11],[40,11],[40,6.36],[34.67,6.36],[34.67,5.12],[40,5.12],[40,-11],[-40,-11],[-40,-2],[-38,-1.5],[-38,1.5],[-40,2]]);
 extrude(o,mask,q,0,.85,.06);
 for(const s of sides){
  for(let i=0;i<32;i++){
   const y=(i-15.5)*.635;
   if(y>4.7&&y<6.56)continue;
   box(p,gold,38.52,y,s*.49,2.94,.47,.12);
  }
  assembly(o,t=>add(t,gold,new T.RingGeometry(2.07,3.48,24,1,-PI/2,PI),0,0,0),[0,0,0],[0,s<0?PI:0,0],[-40,0,s*.48]);
 }
 for(let i=0;i<3;i++){
  const x=i*17.53-25.91;
  rect(o,epoxy,x,0,1.03,16,14,1.15,.66,.17);
  chipline(o,x-6.5,8.48,.46,9,1.57,.79);
  chipline(o,x-6.5,-8.51,.46,9,1.56,.69);
 }
 ic(o,25,0,.47,10,10,"NVMe");chipline(o,20,7.8,.46,8,1.67,.88);
 rect(o,black,-8.7,0,1.69,52,15.9,.17,.68);
 text(o,"NVMe",-23,1.41,1.8,4.12);text(o,"M.2   2280",-23,-3.62,1.8,1.43);
 text(o,"1 TB",4,3.28,1.8,2.49,"#80c8e8");
 barcode(o,4,-2,1.8,18,3.65,white);
 opts.camera=[.31,.57,1];opts.roll=-.13;
}
export function hdd(o,p){
 rect(o,dark,0,0,0,101.6,146.99,24,4,1.8,8);
 rect(o,shadow,0,0,12,99.9,145.5,1.58,4);
 rect(o,silver,0,0,12.79,99,144.51,1.51,4,.37);
 disk(o,steel,0,20,13.8,46,.63,"z",80);
 disk(o,silver,0,20,14.18,43.91,.73,"z",80);
 torus(o,steel,0,20,14.61,40,.57);
 rect(o,white,0,6,14.82,82,91,.31,2);
 imprint(o,"HDD", -21,39,15.04,10.64,33);imprint(o,"2 TB",21,39,15.04,9.43,29);
 box(o,blue,0,27,15.1,80,5,.24);
 imprint(o,"SATA    /    6 Gb/s    /    3.5 inch",0,19,15.13,3.37,68);
 barcode(o,0,8,15.14,66,8.34);
 for(const [i,t] of ["MODEL    HL-2000    REV. A","DC     +5V        +12V","DO NOT COVER BREATHER HOLE","CE      RoHS       EAC"].entries())
  imprint(o,t,0,-3-8*i,15.13,2.73,66);
 for(const s of sides)for(const y of [-65,0,65])screw(o,45*s,y,13.6,2.18);
 disk(o,dark,-26,-55,13.8,10,1.46);screw(o,-26,-55,14.62,3.58);
 assembly(o,k=>electronics(k,0,0,0,92,55),[0,0,0],[0,PI,0],[0,-39,-12.45]);
 for(const [x,n] of [[-25,15],[9,7]])assembly(p,k=>{
  rect(k,black,0,0,0,10+n*1.43,8,8,1.48);
  box(k,shadow,0,0,4.12,6+n*1.43,5.38,.33);
  for(let i=0;i<n;i++)box(k,gold,(i-(n-1)/2)*1.43,0,4.52,.88,2.4,.67);
 },[0,0,0],[PI/2,0,0],[x,-72,-6]);
 opts.camera=[.42,-.57,1];opts.roll=.16;
}
export function header(o,x,y,z,n,m=black){
 box(o,m,x,y,z+3,n*4.21+1,9.5,6);
 for(let i=0;i<n;i++)for(const s of sides){
  const u=x+(i-(n-1)/2)*4.21;
  box(o,shadow,u,y+s*2.12,z+6.07,3.54,3.51,.19);
  box(o,steel,u,y+s*2.12,z+6.3,.91,.92,.41);
 }
 box(o,m,x,y+5.51,z+4,5.1,2.1,3.1);
}
export function board(o,p,reduced=false){
 opts.camera=[-.28,.47,1];opts.roll=.085;
 const q=outline(0,0,244,305,2.5);
 for(const x of [-113,-5,112])for(const y of [142,-10,-144])q.holes.push(hole(x,y,1.98));
 extrude(o,mask,q,0,1.69,.13,4);
 for(const x of [-113,-5,112])for(const y of [142,-10,-144]){
  for(const s of sides)torus(o,steel,x,y,s*.86,3,.97,undefined,16);
 }
 // Trace bundles and the diagonal print are below the components.
 for(let bank=0;bank<12;bank++)for(let i=0;i<(reduced?3:12);i++){
  const a=-132+22*bank+i*.69;
  bar(o,tracks,-96,a,-33,a,.867,.27,.04);
  bar(o,tracks,-33,a,-23,a+10,.867,.27,.04);
  bar(o,tracks,-23,a+10,107,a+10,.867,.27,.04);
 }
 for(let i=0;i<5;i++)bar(o,steel,-117+i*6,-147,-42+i*6,-72,.93,i?1.12:4,.062);
 for(let i=0;i<4;i++)bar(o,dark,28+i*8,12,105+i*3,89,.98,3.3,.1);
 // Socket, lever, cooler brackets and power stages.
 rect(p,graphite,-6,77,3.62,48,48,5.6,1.28);
 rect(p,black,-6,77,6.51,43,43,.86,.61);
 if(!reduced)for(let i=0;i<40;i++)for(let j=0;j<40;j++){
  if(i>=12&&i<28&&j>=12&&j<28)continue;
  box(p,steel,-6+(i-19.5)*.98,77+(j-19.5)*.98,6.98,.49,.49,.084);
 }
 text(p,"AM4",-6,77,7.1,3.54);
 wire(p,silver,[[18,99,5],[19.7,99,5],[19.7,54,5],[17,52,5]],.78);
 for(const s of sides){
  const y=77+27*s;
  rect(p,black,-6,y,5.19,96,7.8,8.52,2.71,.86);
  rect(p,graphite,-6,y,11.31,18,8,7.1,1);
  for(const t of sides)screw(p,-6+45*t,y,9.61,2.34);
 }
 for(let i=0;i<7;i++){
  const x=i<5?-49:-17+12*(i-5),y=i<5?59+9*i:119;
  rect(o,graphite,x,y,4.63,9.3,8.3,7.4,1.1,.42);
  text(o,"R22",x,y,8.37,1.9,"#969696");
  disk(o,steel,x+9,y,5.24,3.54,8.6,"z",16);
  disk(o,silver,x+9,y,9.62,3.11,.38,"z",16);
  box(o,black,x+10.91,y,9.86,1.1,4.1,.12);
 }
 for(const [x,y,w,h] of [[-71,84,29,100],[-9,137,69,18],[77,-80,55,50]]){
  rect(o,dark,x,y,8,w,h,14,2,1.16);
  for(let i=1;i<Math.floor(h/4.44);i++)box(o,steel,x,y-h/2+4.4*i,15,w-3,1.16,2.3);
  rect(o,graphite,x,y,16.3,w-7,h-8,2.28,1.58);
  if(x===-71)text(o,"TOMAHAWK",x,y,17.51,6.2,whitePrint,PI/2);
  if(x===77)text(o,"msi",x,y,17.51,9);
 }
 for(let k=0;k<4;k++){
  const x=54+k*10;
  box(p,k%2?graphite:black,x,74,6.21,7.4,141,10.48);
  box(p,shadow,x,74,11.53,2.73,134,.36);
  box(p,graphite,x,81,12.07,3.25,2.13,1.01);
  for(const s of sides)rect(p,black,x,74+s*68,13,6.91,7,5.62,1,.46,2);
  if(!reduced)for(let i=0;i<72;i++)box(p,steel,x-.89,10+i*1.77,11.76,.64,.65,.14);
  text(o,["A1","A2","B1","B2"][k],x,149,1.06,2.68);
 }
 assembly(p,k=>header(k,0,0,0,12),[0,0,0],[0,0,PI/2],[109,87,1]);
 header(p,-73,144,1,4);text(o,"CPU_PWR1",-73,136,1.1,2.09);
 // Rear I/O stack. Sockets face the rear of the case along -X.
 for(const [i,y] of [131,106,82,57,32,8].entries()){
  const w=i===5?26:20;
  rect(p,steel,-107,y,12,w,21,22,1.27,.53,3);
  assembly(p,a=>{
   if(i===5)for(const s of [-1,0,1])for(const t of sides){
    disk(a,[blue,led,scarlet][s+1],5*t,6.64*s,.26,3.16,1.35,"z",14);
    disk(a,shadow,5*t,6.64*s,1.09,1.91,.73,"z",14);
   }
   else for(const s of sides){
    box(a,shadow,s*4.54,0,.68,6.72,15.2,1.46);
    box(a,i%2?blue:black,s*4.54+1,0,1.52,2.38,12.01,.92);
   }
  },[0,0,0],[0,-PI/2,0],[-107-w/2,y,12]);
 }
 for(const [y,l] of [[-24,111],[-45,42],[-65,42],[-86,111],[-107,42]]){
  const x=-95+l/2;
  box(p,y===-24?silver:black,x,y,6.47,l,9,11.06);
  box(p,shadow,x,y,12.09,l-1.42,3.24,.32);
  box(p,graphite,-73,y,12.22,2.11,4,.66);
  for(let i=0;i<l-4;i+=reduced?6:1.75)box(p,steel,-93+i,y-1.37,12.32,.68,.71,.13);
  if(l>50)rect(p,graphite,x+l/2,y,13.43,10.82,8.96,5.14,1.33);
 }
 for(let i=0;i<6;i++)rect(p,black,111,-39-i*14,7.42,20,12.88,12.89,1,.57,2);
 text(o,"B450 TOMAHAWK MAX",26,-55,1.08,4.74,whitePrint,0,59);
 disk(o,black,21,-112,4,13.22,6.13,"z",44);
 disk(o,silver,21,-112,7.26,10.48,1,"z",40);
 imprint(o,"CR2032",21,-112,7.82,2.59,16);
 imprint(o,"+",21,-117,7.82,3,7);
 rect(p,black,18,10,3.97,7.57,23,5.85,.89);
 for(let i=0;i<3;i++)disk(p,gold,-62+i*10,10,2.61,2.66,3.83,"z",12);
 text(o,"M.2",-51,19,1.14,2.32);
 for(const [x,y,w] of [[-75,-126,12],[-17,-56,12],[70,-119,9],[42,-112,8],[-109,-77,9],[35,-26,11],[81,-34,9]])
  ic(o,x,y,1.1,w,w);
 for(const [x,y,n] of [[-92,-35,31],[-49,-99,18],[-13,-125,11],[32,-131,28],[33,-15,21],[-78,23,36],[23,-68,11],[35,123,7]])
  chipline(o,x,y,1.09,reduced?6:n,2.43,.97);
 for(let i=0;i<5;i++){
  const x=-69+i*38;
  box(p,black,x,-143,2.6,23,6,3.14);
  for(let j=0;j<9;j++)for(const s of sides)box(p,gold,x+(j-4)*2.54,-143+s*1.27,6.2,.69,.69,6.8);
 }
}
