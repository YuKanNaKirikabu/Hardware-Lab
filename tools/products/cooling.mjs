import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {rotor} from "./rotor.mjs";
import {header} from "./silicon.mjs";
const chassis=metal("black steel","#363a43",.45),al=metal("aluminium","#b7bfc6",.28),
 teal=mat("light guide","#59d6cb",.22,.19),mesh=metal("mesh","#565b63",.42);
function vents(o,x,y,z,n,length,pitch=4.4){
 for(let i=0;i<n;i++)box(o,shadow,x,y+(i-(n-1)/2)*pitch,z,length,2.1,.42);
}
function headerLead(o,x,y,z,n=4){
 rect(o,black,x,y,z,4+n*2.52,10,5.7,1);
 for(let i=0;i<n;i++)box(o,steel,x+(i-(n-1)/2)*2.52,y+4.92,z,1.26,.59,2);
}
export function fan(o,p,installed=false){
 const q=outline(0,0,120,120,6);
 q.holes.push(hole(0,0,57.55));
 for(const x of [-52.5,52.5])for(const y of [-52.5,52.5]){
  q.holes.push(hole(x,y,2.4));
  for(const z of [-12.66,12.66]){
   const pad=outline(x,y,13,13,3.8);pad.holes.push(hole(x,y,2.57));
   extrude(o,rubber,pad,z,1.3,.24,3);
  }
  if(installed)screw(o,x,y,13.43,4,true);
 }
 extrude(o,graphite,q,0,24.7,.48,10);
 for(let i=0;i<4;i++){
  const a=i*PI/2+.63;
  bar(o,black,0,0,60*Math.cos(a),60*Math.sin(a),-10.95,6,2.88);
 }
 disk(o,black,0,0,-10.65,22.86,3.45);
 torus(o,teal,0,0,12.28,58.74,.81,undefined,88);
 rotor(o,0,0,0,56.59,9,black,chassis);
 text(o,"AIR",0,2,12.04,6.78);text(o,"120",0,-6,12.04,3.36,"#9fbdc4");
 if(installed)return;
 for(let i=0;i<4;i++)wire(p,rubber,[[55+i,17,-4],[60+i,3,-4],[68+i,-5,-4],[76+i,8,-3],[74+i,35,0]],.62);
 headerLead(p,75.44,38,0);opts.camera=[.56,.5,1];opts.roll=-.19;
}
export function cooler(o,p){
 disk(p,copper,0,0,1.25,22,3.41,"z",64);
 disk(o,al,0,0,16.56,23,29,"z",52);
 for(let i=0;i<88;i++){
  const a=TAU*i/88;
  box(o,al,34*Math.cos(a),34*Math.sin(a),16.69,26.67,.88,29.42,[0,0,a+.16]);
 }
 for(const s of sides)for(const t of sides){
  bar(p,steel,s*25,t*15,s*45,t*27,9,8.44,4);
  disk(p,steel,s*45,t*27,13.55,3.33,26.98);
  for(let k=0;k<7;k++)torus(p,dark,s*45,t*27,9+2.25*k,3.93,.7,undefined,13);
  screw(p,s*45,t*27,27.13,3.96);
 }
 const rim=hole(0,0,50.4);
 const circle=new T.Shape(rim.getPoints(72));circle.holes.push(hole(0,0,46.84));
 extrude(o,black,circle,41.42,22,.55,36);
 torus(o,dark,0,0,52.48,48.66,1.56,undefined,86);
 for(let i=0;i<4;i++){
  const a=i*PI/2+.29;
  bar(o,graphite,0,0,48*Math.cos(a),48*Math.sin(a),32,6,2.57);
 }
 rotor(o,0,0,42,45.8,7,graphite,black);
 text(o,"AMD",0,0,51.74,5.45);
 wire(p,rubber,[[43,-20,33],[54,-28,28],[55,-4,18],[51,36,11],[39,48,11],[31,55,12]],1.54);
 headerLead(p,31,57,12);
 opts.camera=[.39,-.64,1];opts.roll=.17;
}
export function gpu(o,p,reduced=false){
 rect(o,chassis,0,4,-5,275,111,4,5,1.22);
 rect(o,black,0,4,-1.62,273,110,1.58,2);
 for(let i=0;i<114;i++)box(o,al,-124+i*2.19,4,9,.92,101,17.74);
 for(const side of sides){
  wire(o,copper,[[-110,side*46,7],[-119,side*52,11],[-98,side*54+4,13],[87,side*54+4,13],[114,side*50,11],[115,side*35,9]],2.73);
  for(let i=0;i<8;i++)box(o,shadow,side*103,32-i*9,-7.11,43,4.7,.31,[0,0,side*.31]);
 }
 labelBack(o,"GRAPHICS",0,5,-7.1,10);
 // A machined shroud with circular apertures. The fins are visible through them.
 const q=poly([[-138,49],[-129,59],[125,59],[137,44],[137,-41],[126,-51],[-130,-51],[-138,-42]]);
 for(const x of [-89,0,89])q.holes.push(hole(x,4,43.2));
 extrude(o,graphite,q,27.5,19,.61,20);
 for(const x of [-89,0,89]){
  disk(o,shadow,x,4,17.03,42.59,.41,"z",56);
  torus(o,dark,x,4,37.14,43.41,.84,undefined,72);
  rotor(o,x,4,28,42.13,11,black,dark);
  text(o,"HL",x,4,37.02,6.39,"#ccd2da");
 }
 for(const s of sides)for(const t of sides){
  bar(o,steel,4*s,4+51*t,107*s,4+51*t,37.11,2.59,.46);
  bar(o,teal,107*s,4+51*t,126*s,4+34*t,37.18,2.46,.57);
  screw(o,s*131,4+t*41,37.21,1.99);
 }
 rect(p,steel,-140,0,15,3.05,125,43,1.2,.65);
 for(let i=0;i<4;i++)assembly(p,t=>{
  rect(t,silver,0,0,0,15.46,6.33,7,1.08);
  rect(t,shadow,0,0,3.68,13.2,4.77,.7,.74);
  box(t,gold,0,0,4.12,10.32,.82,.22);
 },[0,0,0],[0,-PI/2,PI/2],[-139,-31+i*20,7]);
 box(p,pcb,-66,-55,-1.62,91,9.3,1.58);
 for(let i=0;i<82;i++){
  const x=-108+i*1.04+(i>=11?1.32:0);
  for(const s of sides)box(p,gold,x,-55.89,-1.62+s*.83,.79,5.78,.11);
 }
 assembly(p,t=>header(t,0,0,0,4),[0,0,0],[-PI/2,0,0],[112,58,8]);
 assembly(o,t=>text(t,"GEFORCE   RTX",0,0,0,7.56),[0,0,0],[-PI/2,0,0],[-25,59.86,26]);
 opts.camera=[-.51,.53,1];opts.roll=.03;
}
export function psu(o,p){
 const boxProfile=outline(0,0,148,138,3.22);boxProfile.holes.push(hole(0,0,61.92));
 extrude(o,chassis,boxProfile,-1.5,83,.92,26);
 disk(o,shadow,0,0,14,62,.74,"z",72);
 rotor(o,0,0,28,57.72,7,graphite,black);
 for(let i=0;i<10;i++)torus(o,mesh,0,0,41.59,16+i*4.74,1.08,undefined,60);
 for(let i=0;i<4;i++){
  const a=PI*.25+i*PI*.5;
  bar(o,steel,0,0,86*Math.cos(a),86*Math.sin(a),41.67,2.23,1.84);
  screw(o,61*Math.sign(Math.cos(a)),61*Math.sign(Math.sin(a)),41.77,3.08);
 }
 disk(o,black,0,0,43.26,16.42,2.41);text(o,"650 W",0,0,44.54,4.88);
 assembly(o,k=>{
  rect(k,black,0,0,0,132,69,1,2);
  text(k,"650 W",24,8,.56,19.5);text(k,"ATX   POWER SUPPLY",21,-14,.56,5.4);
  box(k,teal,0,-27,.58,123,1.78,.13);text(k,"80", -43,6,.58,13,"#efc477");
 },[0,0,0],[PI/2,0,0],[0,-70,0]);
 assembly(p,k=>{
  for(let i=0;i<2;i++)header(k,-29,14-23*i,0,8);
  header(k,32,14,0,5);header(k,32,-9,0,5);
  text(k,"CPU / PCIe",0,-24,.54,4.24);
 },[0,0,0],[0,PI/2,0],[75,0,0]);
 assembly(p,k=>{
  vents(k,-12,0,0,15,49);
  rect(k,shadow,23,0,0,29,24,5,3);
  for(const s of [-1,0,1])box(k,steel,23+9*s,s===0?5:-4,3.6,2,5,4);
 },[0,0,0],[0,-PI/2,0],[-75,0,0]);
 opts.camera=[.56,-.92,1];opts.roll=.09;
}
export function cable(o,p){
 for(let i=0;i<8;i++){
  const u=(i%4-1.5)*4.22,v=i<4?-2.11:2.11;
  wire(o,i%2?graphite:rubber,[[-56+u,-25,v],[-56+u,0,v],[-42+u,24-u,7+v],[-4,34-u,9+v],[37+u,30+u,4+v],[54+u,6,v],[54+u,-21,v]],1.62,12);
 }
 for(const s of sides){
  const x=s>0?54:-56,y=s>0?-26:-30;
  rect(p,black,x,y,0,19,14,11,1.32,.33);
  for(let i=0;i<4;i++)for(const a of sides){
   const u=x+(i-1.5)*4.2;
   rect(p,graphite,u,y-10,2.11*a,3.91,8.2,3.88,i%2?.28:1.04,.18,2);
   box(p,shadow,u,y-14.14,a*2.11,2.64,.15,2.63);
   disk(p,gold,u,y-14.29,a*2.11,.75,.19,"y",12);
  }
  pill(p,graphite,x,y+1.6,6.52,13.11,5.46,2.24,PI/2);box(p,black,x,y-5.7,8,6,3,2);
  text(p,"CPU",x,y+5.23,5.57,1.47);
  for(let i=0;i<3;i++)rect(o,black,x,-18+i*2.49,0,18,1.82,9,1,.49,2);
 }
 opts.camera=[.28,-.85,1];opts.roll=-.1;
}
function enclosure(o,p,installed=false){
 opts.camera=[.85,.41,1];opts.roll=0;
 // Open left side. Motherboard datum is (-65,52,-67); the front stack faces +X.
 rect(o,chassis,0,0,-94,412,448,11,6,2.38);
 rect(o,graphite,-59,52,-82,274,339,13,7,1.23);
 for(const x of [-113,-5,112])for(const y of [142,-10,-144]){
  disk(o,gold,x-65,y+52,-71.24,3.54,9.87,"z",6);
  disk(o,shadow,x-65,y+52,-65.94,1.63,1.52,"z",12);
 }
 for(const s of sides){
  rect(o,chassis,0,s*219,0,417,13,207,3.2,2);
  rect(o,chassis,s*199,0,97,15,438,13,2.8,1.96);
  for(const a of sides){
   rect(o,rubber,s*163,-231,a*76,51,13,37,5,2);
   screw(o,s*199,a*203,103.57,3.37,true,dark);
  }
  rect(o,shadow,95,s*82,-87,34,81,4,14,.62);
 }
 for(const x of [-91,58])for(let i=0;i<27;i++)box(o,shadow,x,225.69,(i-13)*5.7,117,.37,2.81);
 for(const x of [-198,196])rect(o,chassis,x,0,-74,15,434,16,2,1.12);
 rect(o,chassis,-200,0,82,11,440,13,1.7,.76);
 rect(o,chassis,-200,-167,-10,5,85,157,2,.87);
 for(let i=0;i<7;i++){
  const y=25-i*20;
  rect(o,graphite,-203,y,6,5,17,152,1.7,.58,2);
  for(let j=0;j<3;j++)box(o,shadow,-205.6,y+(j-1)*4.2,4,.33,1.91,110);
  screw(o,-193,y,85,2.35);
 }
 for(let i=0;i<4;i++)rect(o,graphite,-202,63+i*37,9,7,8,157,2.16,.83);
 rect(o,chassis,-76,-118,6,243,9,189,2,.92);
 rect(o,black,-76,-165,95,243,94,5,3,.96);
 vents(o,-9,-167,97.61,12,74);
 for(const y of [-131,0,131])assembly(o,k=>fan(k,k,true),[0,0,0],[0,PI/2,0],[183,y,0]);
 assembly(p,k=>{
  for(const x of [-88,88])rect(k,black,x,0,0,23,422,24,4,2);
  for(const y of [-203,203])rect(k,black,0,y,0,183,17,24,4,1.54);
  for(let i=-9;i<=9;i++)box(k,chassis,i*8,0,9,1.54,390,2);
  for(const x of [-76,76])pill(k,teal,x,0,11,371,2,1.69,PI/2);
 },[0,0,0],[0,PI/2,0],[204,0,0]);
 assembly(p,k=>{
  button(k,dark,48,0,0,9,1.6);torus(k,teal,48,0,1.67,7.67,.67);
  for(const x of [-40,-18]){
   box(k,shadow,x,0,.4,15,7,1);box(k,blue,x,-1,.91,12,2.86,.52);
  }
  for(const x of [3,20])disk(k,shadow,x,0,.32,4,.77);
 },[0,0,0],[-PI/2,0,PI/2],[171,225.65,0]);
 if(!installed)assembly(o,k=>fan(k,k,true),[0,0,0],[0,PI/2,0],[-183,136,8]);
}
export {enclosure as case};
