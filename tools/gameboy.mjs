// Original AGB-001 and CGB-001 study meshes. +Z faces the player.
// These envelopes and copper patterns are illustrative, not fabrication data.
import * as T from "../static/vendor/three/three.module.min.js";
import {handhelds} from "../static/service-map.js";
import {gameBoyLayout} from "../static/gameboy-layout.js";
import {fastener} from "./fastener.mjs";
import {mat,part,add,box,disk,outline,poly,hole,extrude,rounded,ring,turn,torus,wire,decal,exportGLB} from "./mesh-kit.mjs";
import {preview} from "./studio.mjs";
const code=process.argv[3],agb=code==="agb",kit=handhelds[code];
const {region,groups,cy,ly,link,jack,speakerAt,speaker}=gameBoyLayout(code);
const ink=mat("grommet","#14171b",.73), plastic=mat("PC·ABS / resin",agb?"#594db4":"#24afac",.48,.01,"matte"),
 edge=mat("edge / teal",agb?"#342976":"#197876",.6),ivory=mat("PBT / porcelain","#eae9de",.37,.02,"matte"),
 key=agb?ivory:mat("PBT / coal","#3b3940",.39,.015,"matte"), lettering=mat("legends",agb?"#757681":"#a5a6ac",.48),
 rubber=mat("rubber / silicone",agb?"#b8b8b6":"#4d5158",.7), membrane=mat("rubber / pads","#c8cdc8",.72),
 glass=mat("glass","#171921",.16,.19), lcd=mat("LCD","#c3d2c4",.23,.035,"pixel"),
 chrome=mat("nickel","#dadcde",.23,.86),steel=mat("brushed steel","#adb1ad",.34,.83,"matte"),
 gold=mat("gold","#e7ba59",.3,.79),solder=mat("solder","#b5bec2",.32,.68),
 pcb=mat("FR4","#ffffff",.48,.14,"mask"),green=mat("solder mask","#175335",.52,.1),
 capac=mat("ceramic","#c8a772",.57,.14),epoxy=mat("epoxy","#28292a",.51,.02,"matte"),
 amber=mat("flex","#e29225",.44,.24),copper=mat("polyimide","#b85f1d",.46,.53),
 red=mat("positive","#ad2933",.39),black=mat("negative","#292b30",.45),
 silver=mat("AA / silver","#e0e0e2",.34,.46),blue=mat("cell label","#18609b",.36,.42),
 pigment=name=>mat(name,"#ffffff",.44,.01,name);
const PI=Math.PI, yLCD=agb?1.5:33, sw=agb?61.5:43.9,sh=agb?41:39.5,
  yBay=agb?-14.1:-39.8,dp=agb?[-53,4]:[-22,-14],buttons=agb?[[60,8],[46,1]]:[[28,-10],[14,-17]],
  menuAt=agb?[[-48,-15],[-44,-22]]:[[-6,-35],[6,-35]];
const [sx,sy]=speakerAt;
const cross=(x,y,r,w)=>poly([[-w,r],[w,r],[w,w],[r,w],[r,-w],[w,-w],[w,-r],[-w,-r],[-w,-w],[-r,-w],[-r,w],[-w,w]].map(([u,v])=>[x+u,y+v]));
function line(o,m,x,y,z,X,Y,t=.4,d=.1){
 box(o,m,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),t,d,[0,0,Math.atan2(Y-y,X-x)]);
}
function shape(m=0){
 const s=new T.Shape();
 if(agb){
  s.moveTo(0,40-m);
  s.bezierCurveTo(22,40-m,42,38-m,55-m,33-m);
  s.bezierCurveTo(79-m,22,82-m,-7,63-m,-22);
  s.bezierCurveTo(43,-38+m,23,-40+m,0,-40+m);
  s.bezierCurveTo(-23,-40+m,-43,-38+m,-63+m,-22);
  s.bezierCurveTo(-82+m,-7,-79+m,22,-55+m,33-m);
  s.bezierCurveTo(-42,38-m,-22,40-m,0,40-m);
 }else{
  s.moveTo(-32,66-m);s.lineTo(32,66-m);
  s.quadraticCurveTo(38.5-m,66-m,38.5-m,59);
  s.lineTo(38.5-m,-52);
  s.bezierCurveTo(38.5-m,-61+m,23,-66+m,0,-66+m);
  s.bezierCurveTo(-23,-66+m,-38.5+m,-61+m,-38.5+m,-52);
  s.lineTo(-38.5+m,59);s.quadraticCurveTo(-38.5+m,66-m,-32,66-m);
 }
 s.closePath();return s;
}
function wall(o,m,z,h){
 const frame=shape(.47);frame.holes.push(shape(2.4));
 extrude(o,m,frame,z,h,.36,20);
}
// Injection moulding, display lip and perforations are actual apertures.
const face=part("frame",38,"front"),shell=part("shell",-43,"cover"),
 door=part("door",-84,"cover"),board=part("board",-8,"electronics");
const top=shape(.85);
top.holes.push(outline(0,yLCD,sw+1.6,sh+1.6,1.3),cross(...dp,11,3.98));
for(const [x,y] of buttons)top.holes.push(hole(x,y,5.51));
for(const [x,y] of menuAt)top.holes.push(outline(x,y,8.52,4.52,2.2));
if(agb){
 for(let i=-2;i<=2;i++)top.holes.push(outline(sx,sy+i*2.7,15-Math.abs(i)*2.8,1.69,.84));
}else{
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)
  if(i*i+j*j<=11)top.holes.push(hole(sx+i*2.5,sy+j*2.5+i*.54,.89));
}
extrude(face,plastic,top,8.6,2,.48,18);
wall(face,plastic,4.06,7.88);
wall(face,edge,.03,.22);
const bezel=outline(0,yLCD-1,agb?77:67,agb?60:57,agb?5:6);
bezel.holes.push(outline(0,yLCD,sw+.6,sh+.6,1));
extrude(face,glass,bezel,9.86,.75,.19,12);
decal(face,pigment("legend"),0,yLCD-sh/2-4.9,10.26,agb?40:43,4.4);
const lightX=agb?44:-28,lightY=agb?20:36;
disk(face,ink,lightX,lightY,10.06,1.65,.43);
disk(face,mat("LED",agb?"#8fdb5c":"#f44236",.22),lightX,lightY,10.34,1.09,.29);
const display=part("screen",19,"internal");
rounded(display,steel,0,yLCD,5.46,sw+6,sh+6,4.78,1.7,.32);
ring(display,chrome,0,yLCD,7.97,sw+4.3,sh+4.3,.45,1.8,1.4);
rounded(display,glass,0,yLCD,8.65,sw+1,sh+1,1.72,.7,.27);
decal(display,lcd,0,yLCD,9.53,sw,sh);
rounded(display,black,0,yLCD,3,sw-6,sh-8,.27,1.4,.07);
for(const s of [-1,1]){
 for(const y of [yLCD-sh/2+2,yLCD+sh/2-2])
  rounded(face,edge,s*(sw/2+4.8),y,5.44,2.25,4,4.75,.65);
}
// Two individual cells, contact plates and an open-backed battery well.
const rear=shape(.85),slotY=agb?22:34;
rear.holes.push(outline(0,yBay+.5,56.6,34.4,2));
rear.holes.push(outline(0,slotY+4,58,agb?31:35,2.1));
for(const s of kit.screws.filter(s=>s.owner==="shell"&&s.z< -5))rear.holes.push(hole(s.x,s.y,2.72));
extrude(shell,plastic,rear,-7.42,2,.55,17);wall(shell,plastic,-3.45,6.69);
for(const s of kit.screws.filter(s=>s.owner==="shell"&&s.z< -5)){
 torus(shell,edge,s.x,s.y,-7.49,2.05,.31);
 disk(shell,ink,s.x,s.y,-7.19,2.51,.35);
 disk(shell,edge,s.x,s.y,-3.24,2.48,7.58);
}
rounded(shell,edge,0,slotY+4,-3.85,59,agb?32:36,1.29,2.9,.26);
rounded(shell,ink,0,slotY-7,-4.84,52.4,4.25,.84,.72);
for(let i=0;i<32;i++)box(shell,gold,(i-15.5)*1.44,slotY-7,-5.27,.64,3,.14);
for(const s of [-1,1])rounded(shell,edge,s*28.5,slotY+4,-5.9,2,agb?31:35,3.5,1.12);
rounded(shell,plastic,0,slotY-10.4,-8.4,61,3.3,1.45,1.32);
if(!agb)decal(shell,pigment("print"),0,2,-8.45,47,14.4,true);
rounded(shell,edge,0,yBay+.5,-3.25,58,35.6,1.1,2.1,.38);
ring(shell,plastic,0,yBay+.5,-10.7,60,37.5,14.6,3.4,2.25,.44);
for(const s of [-1,1]){
 const y=yBay+s*7.34;
 const cell=part(s===1?"aaTop":"aaBottom",s===1?-64:-61,"cover");
 disk(cell,blue,0,y,-11.03,7,48,"x",48);
 for(const side of [-1,1]){
  disk(cell,silver,side*23.35,y,-11.03,7.04,1.39,"x",48);
  disk(cell,chrome,side*24.16,y,-11.03,5.3,.51,"x");
  disk(cell,side===s?red:black,side*20.8,y,-11.03,7.02,3.75,"x",48);
  box(shell,steel,side*26.8,y,-10.5,.57,9.23,11);
 }
 disk(cell,chrome,s*24.95,y,-11.03,2.4,1.59,"x");
 box(cell,ivory,s*16,y,-18.05,3.76,.88,.087);box(cell,ivory,s*16,y,-18.05,.88,3.76,.087);
 box(cell,ivory,-s*16,y,-18.05,3.76,.88,.087);
 for(let i=0;i<4;i++)torus(shell,chrome,-s*(24.85+i*.51),y,-11.03,2.14+i*.36,.24,[0,PI/2,0],24);
}
rounded(door,plastic,0,yBay+.5,-19.05,59.9,37.53,2,3.37,.68,9);
for(let i=0;i<4;i++)rounded(door,edge,0,yBay+11-i*1.35,-20.11,18,.51,.23,.22,.07);
rounded(door,edge,0,yBay+17,-18.1,11,4.8,2.11,1.54);
for(const x of [-19,19])rounded(door,plastic,x,yBay-18.2,-17.5,6.5,2.1,2.68,.7);
if(agb)decal(door,pigment("print"),0,yBay-4,-20.08,36.3,11.3,true);

// Conductive rubber is separable from the caps. The centre pivot and four
// stops make the D-pad readable when turned over on the work mat.
const pad=part("dpad",26,"front",{motion:1.04});
const [dx,dy]=dp;
extrude(pad,key,cross(dx,dy,9.98,3.04),8.56,6.83,.43,4);
disk(pad,edge,dx,dy,5.51,11.76,.92);
disk(pad,black,dx,dy,4.76,1.3,1.59);
disk(pad,lettering,dx,dy,11.97,1.81,.06);
const padD=part("padD",9,"internal"),padAB=part("padAB",9,"internal");
disk(padD,membrane,dx,dy,3.56,11.89,.94);
for(let i=0;i<4;i++){
 const a=i*PI/2,x=Math.cos(a),y=Math.sin(a);
 disk(padD,membrane,dx+x*7,dy+y*7,3.6,3.44,2.7);
 disk(padD,black,dx+x*7,dy+y*7,2.32,2.51,.45);
 box(pad,lettering,dx+x*6.66,dy+y*6.66,12.01,3.79,.52,.11,[0,0,a]);
}
const menu=part("menu",21,"front",{motion:.84});
const [[ax,ay],[bx,by]]=buttons;
line(padAB,membrane,ax,ay,3.42,bx,by,10.8,1.12);
for(const [i,[x,y]] of buttons.entries()){
 const cap=part(i?"keyB":"buttons",26,"front",{motion:1.21});
 turn(cap,key,x,y,0,[[0,5],[6.36,5],[6.47,5.72],[6.36,6.31],[5.01,6.31],[4.92,11.8],[4.73,12.31],[4.39,12.56],[3,12.36],[0,12.13]]);
 disk(padAB,membrane,x,y,3.58,6.64,1.1);disk(padAB,membrane,x,y,3.58,4.97,2.56);
 disk(padAB,black,x,y,2.27,3.32,.42);
 torus(face,edge,x,y,9.63,5.91,.267);
 const strokes=i?[[-1.3,-1.9,-1.3,1.9],[-1.3,1.9,.76,1.9],[.76,1.9,1.44,.95],[1.44,.95,.76,0],[.76,0,-1.3,0],[.76,0,1.44,-.92],[1.44,-.92,.76,-1.9],[.76,-1.9,-1.3,-1.9]]:
 [[-1.6,-2,0,2],[0,2,1.6,-2],[-1.03,-.66,1.03,-.66]];
 for(const [a,b,c,d] of strokes)line(cap,lettering,x+a,y+b,12.38,x+c,y+d,.54,.27);
}
for(const [x,y] of menuAt){
 rounded(menu,rubber,x,y,7.53,7.11,3.18,7.77,1.57,.48);
 rounded(menu,membrane,x,y,3.51,10.03,5.87,2.83,2.55,.47);
 disk(menu,black,x,y,2.32,2.04,.52);
}
line(menu,membrane,...menuAt[0],3.54,...menuAt[1],3.5,1.66);
if(!agb)decal(face,pigment("dots"),0,-40,9.68,22.2,2.54);
if(agb){
 for(const s of [-1,1]){
  const shoulder=part(s<0?"leftShoulder":"rightShoulder",-21,"control",{dx:s*14,motion:1.3});
  const rail=part(s<0?"railL":"railR",-24,"control",{dx:s*22});
  const cap=poly([[s*40,35],[s*41,38],[s*53,37],[s*63,34],[s*69,28],[s*71,23],[s*67,21],[s*56,31]]);
  extrude(shoulder,ivory,cap,.66,12.34,1.17);
  disk(shoulder,steel,s*43,33,.6,1.52,13.98);
  disk(shoulder,edge,s*43,33,7.66,.84,.14);
  for(let i=0;i<4;i++)line(shoulder,rubber,s*(54+i*2.7),34-i*1.35,6.91,s*(55+i*2.7),32.76-i*1.35,.35);
  wire(rail,ivory,[[s*67,21,0],[s*72,11,0],[s*73.2,1,0],[s*70,-11,0],[s*63,-21,0]],2.12,12);
  for(let i=-3;i<=3;i++)box(rail,rubber,s*(74.8-.127*i*i),i*2.95,.15,.41,1.22,2.53);
 }
}
const power=part("switchCap",-19,"control",{dx:agb?-12:11});
const [px,py]=agb?[-31,-35]:[37,33];
rounded(power,black,px,py,-.31,agb?11:6,agb?6:11,6.51,.75);
for(let i=-2;i<=2;i++)box(power,rubber,px+(agb?i*1.45:2.68),py+(agb?-2.68:i*1.45),-.31,agb?.77:2,agb?2:.77,5.97);
// Board outline, soldered ICs, castellated cartridge connector and I/O.
const plate=poly(region);
for(const s of kit.screws.filter(s=>s.owner==="board"))plate.holes.push(hole(s.x,s.y,1.05));
extrude(board,pcb,plate,1.37,1.19,.084,5,p=>[.5-p.x/(agb?138:72),.5-p.y/(agb?72:113)]);
for(const s of kit.screws.filter(s=>s.owner==="board")){
 disk(board,gold,s.x,s.y,.68,2.58,.12);
 disk(face,edge,s.x,s.y,4.85,2.8,5.68);disk(face,ink,s.x,s.y,1.97,1.13,.14);
}
for(const [x,y] of [...buttons,...menuAt,...[[-7,0],[7,0],[0,7],[0,-7]].map(([x,y])=>[x+dx,y+dy])]){
 for(let i=-3;i<=3;i++)box(board,gold,x+i*.59,y,2.01,.36,4.48-Math.abs(i)*.56,.08);
}
for(const [i,[id,x,y,w,h]] of groups.entries()){
 const ic=part(id,-8,"silicon");
 rounded(ic,epoxy,x,y,-.15,w,h,1.68,.73,.19);
 if(i<2)decal(ic,pigment(i?"memory":"processor"),x,y,-1.02,w-.8,h-.8,true);
 disk(ic,lettering,x+w/2-.93,y+h/2-.93,-1.07,.42,.13);
 for(const s of [-1,1]){
  for(let k=1;k<=Math.floor(h/.62)-2;k++){
   const Y=y-h/2+.63+k*.62;
   box(ic,solder,x+s*(w/2+.67),Y,.45,1.45,.31,.29);
   box(ic,chrome,x+s*w/2,Y,.16,.29,.26,.71);
  }
  if(i===0)for(let k=-11;k<=11;k++){
   box(ic,solder,x+k*.56,y+s*(h/2+.65),.45,.3,1.47,.29);
   box(ic,chrome,x+k*.56,y+s*h/2,.13,.24,.31,.71);
  }
 }
}
const cart=part("slot",-8,"electronics");
rounded(cart,epoxy,0,cy,-1.12,54.31,7.31,3.65,1.21,.34);
rounded(cart,ink,0,cy+1,-3.04,49.12,2.25,.25,.64);
for(let i=0;i<32;i++){
 const x=(i-15.5)*1.45;
 box(cart,gold,x,cy+.9,-3.16,.65,2.66,.23);
 box(cart,solder,x,cy-4.1,.56,.67,2.61,.3);
 box(cart,chrome,x,cy-3.68,-.08,.56,.36,1.54);
}
for(const s of [-1,1]){
 rounded(cart,ink,s*26,cy+3.03,-1,3.34,10.37,3.13,.74);
 disk(cart,chrome,s*26,cy-1,-2.98,1.13,.36);
 if(agb){
  box(board,steel,s*50,24,.21,7.5,4.15,5.61);
  disk(board,epoxy,s*50,27,.21,1.59,2.2,"y");
 }
}
const sound=part("speaker",-8,"electronics");
const [spx,spy]=speaker;
turn(sound,ink,spx,spy,0,[[0,7.43],[3.1,7.34],[7.2,6.42],[8.46,7.39],[9.63,7.38],[9.8,6.5],[9.8,.13],[9,-1.29],[0,-1.3]]);
torus(sound,steel,spx,spy,-1.53,8.43,.68);
disk(sound,steel,spx,spy,-1.77,6.24,2.08);disk(sound,black,spx,spy,-2.92,4.88,.27);
for(let i=0;i<8;i++)disk(sound,ink,spx+Math.cos(i*.7854)*7.41,spy+Math.sin(i*.7854)*7.41,-1.44,.68,.3);
for(const s of [-1,1]){
 const X=spx-13,Y=spy+s*2;
 wire(sound,s===1?red:black,[[spx-6,spy+2*s,-1.55],[spx-9.83,spy+s*4,-2.33],[X-3,spy+s*4,-2.43],[X,Y,.19]],.43);
 disk(sound,solder,X,Y,.29,.88,.57);
}
const ribbon=part("ribbon",19,"internal");
// Distinct draw calls let the two keeper ends and ribbon tip move independently.
rounded(board,ivory,0,ly,-.53,35.9,5.38,2.52,.62);
box(board,ink,0,ly+2.55,-.77,29,1,1.22);
for(let i=0;i<32;i++)box(board,solder,(i-15.5)*.88,ly-3,.29,.42,2.18,.75);
for(const side of kit.locks.slice(0,2)){
 const latch=mat(side.key,"#583928",.46);
 rounded(board,latch,side.x,ly,-1.71,2.71,5.29,1.38,.46);
 rounded(board,latch,side.x,ly+2.43,-1.73,3.18,1.28,1.56,.3);
}
const tail=mat("lcd_tail","#d48c2a",.46,.39);
box(ribbon,tail,0,ly+5.33,-1.38,28.76,7.75,.34);
const lines=[mat("lcd_line_0","#fcba71",.41,.4),mat("lcd_line_1","#f5c254",.41,.4)];
for(let i=0;i<32;i++)box(ribbon,lines[i%2],(i-15.5)*.87,ly+5.4,-1.57,.41,7.48,.065);
box(ribbon,amber,0,ly+8.8,.81,28.76,.48,4.62);
box(ribbon,copper,0,ly+2.44,2.96,28.72,13.13,.32);
const io=part("ports",-8,"electronics");
const [jx,jy]=jack;
rounded(io,epoxy,jx,jy,-1.58,11.74,9.44,5.81,.78);
disk(io,ink,jx,jy-4.69,-1.7,2.83,2.73,"y");
torus(io,chrome,jx,jy-6.1,-1.7,2.02,.37,[PI/2,0,0]);
const [lx,ly2]=link;
rounded(io,steel,lx,ly2,-1.34,10.17,8,4.46,1.45,.5);
box(io,black,lx,ly2,-3.61,8.29,3.6,.14);
for(let i=-3;i<=3;i++)box(io,gold,lx+i*1.12,ly2,-3.71,.42,2.01,.13);
const [vx,vy]=agb?[30,-34]:[-34,10];
disk(io,black,vx,vy,-1.86,5.31,3.1);
for(let i=0;i<28;i++){
 const a=i*PI/14;
 box(io,epoxy,vx+Math.cos(a)*5.3,vy+Math.sin(a)*5.3,-1.83,.76,.58,2.89,[0,0,a]);
}
rounded(io,steel,px+(agb?0:-4),py+(agb?3:0),-.35,8.62,5.5,2.6,.32);
for(const [x,y,n] of (agb?[[30,23,7],[-34,21,15],[31,-16,10],[-48,-18,14],[-25,19,17],[-23,-26,20],[-23,-16,22],[-22,-5,20],[45,3,7],[-61,-7,8]]:
 [[-25,41,17],[-26,37,19],[-21,-8,17],[-19,-19,18],[-18,-27,21],[-23,-41,12],[-7,20,11],[-8,2,11],[-25,-49,12]])){
 for(let i=0;i<n;i++){
  const X=x+i*1.89;
  box(board,i%3?capac:epoxy,X,y,.13,.93,1.43,.81);
  for(const s of [-1,1])box(board,solder,X,y+.95*s,.19,.92,.55,.72);
  if(i%3===0){disk(board,gold,X,y-2.27,.64,.4,.18,"z",10);disk(board,ink,X,y-2.27,.51,.22,.11,"z",10)}
 }
}
for(const [x,y] of (agb?[[58,1],[51,11],[-53,-7],[-43,-16]]:[[26,42],[-24,-12],[-22,-31],[28,-27]])){
 disk(board,black,x,y,-1.43,2.98,4.14);disk(board,steel,x,y,-3.57,2.92,.42);
 box(board,black,x+1.6,y,-3.82,.48,4.42,.09);
}
decal(board,pigment("boardid"),agb?14:7,agb?-23:-14,.69,12.48,8.13,true);
for(const s of kit.screws)fastener(s,ink);
exportGLB("static/assets/models/"+process.argv[4]+".glb",code);
for(const mode of ["","-parts","-open"])preview(mode);
