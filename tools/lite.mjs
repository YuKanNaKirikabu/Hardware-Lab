// HDH-001. Original dimensional study of the first Switch Lite hardware revision.
// Positions are approximate. The solder mask and component markings are illustrative.
import * as T from "../static/vendor/three/three.module.min.js";
import {screws,drivePath} from "../static/service-map.js";
import {parts,add,mat,part,box,disk,outline,poly,hole,extrude,rounded,ring,turn,torus,wire,decal,exportGLB} from "./mesh-kit.mjs";
import {preview} from "./studio.mjs";

const mint=mat("PC·ABS / turquoise","#24c2bc",.47,.016,"matte"),
  edge=mat("edge / teal","#169790",.40), seam=mat("gasket","#163737",.72),
  white=mat("PBT / ivory","#faf9f2",.32,.02,"matte"), chalk=mat("rubber / light grey","#e3e3da",.76,0,"matte"),
  black=mat("insulator","#14161e",.6), graphite=mat("graphite","#34373b",.45,.31),
  dark=mat("grommet","#0d171c",.81), ink=mat("legends","#545959",.46),
  chrome=mat("nickel","#dce2e7",.22,.91), steel=mat("brushed steel","#a4adb1",.34,.82,"matte"),
  alloy=mat("magnesium","#697279",.5,.57), gold=mat("plated gold","#ffce68",.26,.83),
  copper=mat("copper","#e18b4d",.29,.82), ochre=mat("flex","#df8b21",.47,.38),coating=mat("polyimide","#9d4c16",.42),
  green=mat("solder mask","#126449",.48,.24),silk=mat("silkscreen","#ebeee5",.65),
  solder=mat("solder","#c6cccd",.30,.72), ceramic=mat("MLCC","#b49a7b",.56,.16),
  pcb=mat("FR4","#ffffff",.48,.15,"board"), glass=mat("glass","#101827",.105,.18),
  panel=mat("LCD","#cad3e5",.19,0,"display"), label=mat("cell label","#ffffff",.55,.09,"battery"),
  resin=mat("epoxy","#272b30",.54,.06,"matte"), tealDark=mat("soft feet","#12746e",.53),
  red=mat("wire / positive","#c8443b",.44), blue=mat("wire / data","#4672aa",.47);
const PI=Math.PI, RAD=PI/180;
function fastener(s){
  const o=parts.get(s.owner);
  const finish=mat(s.key,s.tool==="y"?"#646c73":"#d6d9d9",.25,.84);
  const face=new T.Shape();
  face.absarc(0,0,s.r-.045,0,2*PI,false);
  const recess=new T.Path(drivePath(s.tool,s.r).map(([x,y])=>new T.Vector2(x,y)));
  recess.closePath();face.holes.push(recess);
  const g=new T.ExtrudeGeometry(face,{depth:.30,bevelEnabled:true,bevelThickness:.062,
    bevelSize:.045,bevelSegments:2,curveSegments:12});
  // The black socket remains visible when this independently rendered
  // fastener is lifted from the parent module on the service bench.
  const {x,y,z,side}=s;
  disk(o,dark,x,y,z,s.r*1.075,.15,side?"y":"z",26);
  add(o,finish,g,x,y+side*.08,z-(side?0:.08),[side?-side*PI/2:PI,0,0]);
}
function mount(o,x,y,z,r=1.6){
  disk(o,gold,x,y,z,r,.09,"z",20);disk(o,dark,x,y,z-.07,r*.59,.1,"z",20);
}
function slash(o,m,x,y,z,X,Y,t=.57,d=.075){
  box(o,m,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),t,d,[0,0,Math.atan2(Y-y,X-x)]);
}
const cross=(x,y,r,w)=>poly([[-w,r],[w,r],[w,w],[r,w],[r,-w],[w,-w],[w,-r],[-w,-r],[-w,-w],[-r,-w],[-r,w],[-w,w]].map(([u,v])=>[x+u,y+v]));
const stickXY=[[-85,14.4],[85,-11.4]];
const keys=[["buttons","A",94.2,15.2],["keyB","B",85,6.1],["keyX","X",85,24.3],["keyY","Y",75.8,15.2]];
const front=part("frame",33,"front");
const face=outline(0,0,206.8,90,16.9);
face.holes.push(outline(0,0,136,80.5,2.25),cross(-85,-11.6,10.22,3.54));
for(const [x,y] of stickXY)face.holes.push(hole(x,y,9.3));
for(const [,,x,y] of keys)face.holes.push(hole(x,y,4.53));
face.holes.push(hole(76.4,-30.1,4.69),outline(-76.4,-30.1,8.6,8.6,1.3));
extrude(front,mint,face,5.6,2.4,.42,9);
ring(front,mint,0,0,2.18,207.3,90.4,4.55,17.1,2.05,.32,9);
ring(front,seam,0,0,-.18,207.35,90.52,.38,17.4,1.74,.06,8);
ring(front,edge,0,0,5.4,135.7,80.3,1.25,2.25,1.2,.1);
// The rear print is geometry so changing resin colour leaves the lettering intact.
const print=mat("shell legends","#677578",.52,.16);
const lettering={
 N:"06 00 46 40",I:"00 40|20 26|06 46",T:"00 40|20 26",
 E:"40 00 06 46|03 33",D:"06 00 30 41 45 36 06",O:"10 30 41 45 36 16 05 01 10",
 S:"40 10 01 02 13 33 44 45 36 06",W:"00 16 23 36 40",
 C:"40 10 01 05 16 46",H:"00 06|03 43|40 46","0":"10 30 41 45 36 16 05 01 10",
 "1":"11 20 26|06 46","-":"03 43",M:"06 00 23 40 46",R:"06 00 30 41 42 33 03|23 46",
 A:"06 20 46|14 34",L:"00 06 46",V:"00 26 40",U:"00 05 16 36 45 40",
 "+":"03 43|21 25",P:"06 00 30 41 42 33 03"
};
function stamp(o,word,x,y,z,height,width,weight,material=print){
 const pitch=width/word.length;
 for(const [j,g] of [...word].entries()){
  if(!lettering[g])continue;
  for(const path of lettering[g].split("|")){
   const p=path.split(" ").map(s=>[x+width/2-(j+.14+Number(s[0])*.18)*pitch,y+height*(.5-s[1]/6)]);
   for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[u,v]=p[i];
    slash(o,material,a,b,z,u,v,weight,.023);
   }
  }
 }
}
const shell=part("shell",-143,"cover");
const back=outline(0,0,205.9,89.2,16.6);
for(const x of [-31,31])for(let i=0;i<5;i++)back.holes.push(outline(x+(i-2)*2.65,-36,2.1,10.48,1.04));
const backBolts=screws.filter(s=>s.owner==="shell"&&!s.side);
for(const {x,y} of backBolts)back.holes.push(hole(x,y,2.1));
extrude(shell,mint,back,-5.95,1.9,.37,8);
ring(shell,mint,0,0,-3.04,206.9,90.1,5.35,17,1.9,.49,9);
ring(shell,edge,0,0,-.61,207.24,90.4,.52,17.2,2,.07,8);
for(const {x,y} of backBolts){
  disk(shell,edge,x,y,-4.76,2.43,1.3);
  torus(shell,edge,x,y,-6.76,1.86,.13);
}
for(const x of [-31,31]){
 box(shell,dark,x,-36,-4.91,14.18,11.02,.1);
 for(let i=0;i<15;i++)box(shell,graphite,x,-40.68+i*.67,-4.99,13,.11,.08);
}
for(const x of [-86,86]){
  rounded(shell,mint,x,-10,-7.3,25.6,39.6,2,11,.95,7);
  for(const y of [6,-26.3]){
   disk(shell,edge,x,y,-8.32,1.49,.18);
   disk(shell,tealDark,x,y,-8.41,1.21,.23);
  }
  for(const y of [-20,0,19])box(shell,edge,Math.sign(x)*100.6,y,-3.57,1.7,4.4,1.97);
}
for(const x of [-64,-43,-19,18,42,64]){
 for(const sign of [-1,1]){
  const y=sign*42.18;
  box(shell,mint,x,y,-3.77,3.8,1.14,2.93);
  box(shell,edge,x,y-sign*.63,-2.62,3.8,.74,.53);
 }
}
rounded(shell,edge,49.5,-38.9,-6.99,20.5,9.3,.27,1.5);
rounded(shell,mint,49.5,-38.95,-7.18,19.92,8.7,.24,1.3);
stamp(shell,"MICRO SD",49.5,-38.75,-7.34,1.26,12.5,.18);
rounded(shell,tealDark,49.5,-42.73,-7.3,4.2,.73,.11,.33,.06);
const inkZ=-6.93;
ring(shell,print,0,29,inkZ,22.34,5.75,.028,2.77,.43,.005,7);
stamp(shell,"NINTENDO",0,29,inkZ,2.18,16.4,.39);
ring(shell,print,4.51,6.85,inkZ,7.35,16.33,.034,3.57,1.46,.01,8);
box(shell,print,1.59,6.85,inkZ,1.46,15.95,.034);
disk(shell,print,4.45,10.26,inkZ,1.54,.034);
const emblem=outline(-4.51,6.85,7.35,16.33,3.57);
emblem.holes.push(hole(-4.45,5.65,1.77));
extrude(shell,print,emblem,inkZ,.034,0,9);
box(shell,print,-1.58,6.85,inkZ,1.46,15.95,.034);
stamp(shell,"NINTENDO",0,-4.74,inkZ,2.19,22.65,.46);
stamp(shell,"SWITCH",0,-9.6,inkZ,4.27,23.08,.87);
stamp(shell,"HDH-001",0,-32.1,inkZ,1.13,9.6,.19);
stamp(shell,"NINTENDO SWITCH LITE",0,-34.5,inkZ,.86,23.84,.12);


for(let i=0;i<10;i++)box(shell,dark,7.5+i*2.15,45.68,-2.62,1.34,.12,3.7);
for(let i=0;i<7;i++)for(const x of [-77,77])box(shell,dark,x+(i-3)*1.76,-45.58,-1.7,.98,.15,3.4);
for(const x of [-56,-37])rounded(shell,white,x,45.76,1.6,x===-56?8:17,1.65,3,.75,.32);
for(const x of [-86,86]){
  const o=part(x<0?"leftShoulder":"rightShoulder",-45,"edge");
  rounded(o,graphite,x,40.5,-3.8,26,10,7.2,4.1,.9);
  // Retaining ears fasten inside the shell, beneath the white trigger.
  rounded(o,graphite,x,34.4,-3,19.5,4.65,1.05,1.74,.19);
  for(const s of [-1,1]){
   disk(o,alloy,x+s*6.6,34,-3.64,1.8,.51);
   torus(o,chrome,x+s*6.6,34,-3.91,1.42,.09);
  }
  rounded(o,white,x,42.4,2.87,24,8.5,5.34,3.86,1.03,6);
  rounded(o,chalk,x,42.2,-6.19,24.78,9.6,10,4.7,1.4,6);

}
const screen=part("screen",32,"front");
rounded(screen,alloy,0,0,3.76,134.4,78.6,2.1,2,.26,6);
rounded(screen,glass,0,0,5.6,135.48,80,2.07,2.4,.42,8);
decal(screen,panel,0,0,6.66,121.8,68.52);
const touch=part("touch",58,"front");
ring(touch,glass,0,0,6.83,134.9,79.7,.66,2.3,5.25,.13);
ring(touch,graphite,0,0,7.08,122.13,69,.13,.64,.26,.02);
const thumbMat=mat("thumb grip","#d8d8d1",.75,0,"matte");
for(const [x,y] of stickXY){
  const o=part(x<0?"leftStick":"rightStick",63,"front",{motion:"tilt",pivot:[x,y,4.8]});
  disk(front,seam,x,y,5.32,9.16,.5);
  torus(front,edge,x,y,6.57,9.03,.22);
  turn(o,dark,x,y,5,[[0,-.9],[8.65,-.9],[8.65,1.1],[7.6,1.32],[5.3,2.43],[3.6,2.63],[0,2.63]]);
  turn(o,white,x,y,6.6,[[0,.03],[4.3,.03],[4.24,2.42],[6.62,3.1],[7.93,3.88],[8.1,5.2],[0,5.2]]);
  turn(o,thumbMat,x,y,6.6,[[0,4.64],[8.1,4.64],[8.12,5.7],[7.8,6.18],[7.04,6.43],[6.42,6.45],[5.9,6.14],[5.6,5.82],[2.5,5.39],[0,5.36]]);
  torus(o,chalk,x,y,12.39,5.63,.18);
  for(let i=0;i<36;i++){
    const a=2*PI*i/36;
    box(o,white,x+7.86*Math.cos(a),y+7.86*Math.sin(a),11.97,.45,.17,.81,[0,0,a]);
  }
  const encoder=part(x<0?"leftEncoder":"rightEncoder",-17,"electronics");
  rounded(encoder,alloy,x,y,2,19,18.75,4.6,2.1,.28);
  disk(encoder,graphite,x,y,-.55,7.33,.68);disk(encoder,dark,x,y,-1,3.3,.6);

}
function glyph(o,l,x,y,z){
  const line=(u,v,a,b,t=.61)=>slash(o,ink,x+u,y+v,z,x+a,y+b,t);
  if(l==="A"){line(-1.88,-2.33,-.17,2.35);line(-.23,2.2,.23,2.2,.56);line(.17,2.35,1.88,-2.33);line(-1.22,-.72,1.22,-.72)}
  if(l==="B"){
    line(-1.42,-2.44,-1.42,2.44);
    for(const dy of [-1.1,1.1]){
      line(-1.42,dy+1.06,.43,dy+1.06);line(-1.42,dy-1.06,.43,dy-1.06);
      for(let j=0;j<9;j++){
        const a=-PI/2+j*PI/9,b=a+PI/9;
        line(.4+Math.cos(a)*1.11,dy+Math.sin(a)*1.06,.4+Math.cos(b)*1.11,dy+Math.sin(b)*1.06);
      }
    }
  }
  if(l==="X"){line(-1.67,-2.28,1.67,2.28);line(-1.67,2.28,1.67,-2.28)}
  if(l==="Y"){line(-1.8,2.34,0,0);line(1.8,2.34,0,0);line(0,.15,0,-2.34)}
}
for(const [id,l,x,y] of keys){
  const key=part(id,58,"front",{motion:.84});
  disk(front,seam,x,y,5.25,4.16,.78);
  turn(key,white,x,y,6.1,[[0,-.24],[3.76,-.24],[3.76,2.44],[3.53,2.87],[3.21,3.02],[0,3.02]],40);
  glyph(key,l,x,y,9.16);
}
const dpad=part("dpad",58,"front",{motion:.66});
extrude(front,dark,cross(-85,-11.6,10,3.46),5.6,.5);
extrude(dpad,white,cross(-85,-11.6,9.03,2.69),7.27,3.84,.39);
disk(dpad,chalk,-85,-11.6,9.23,2.12,.17);
for(let i=0;i<4;i++){
  const a=PI*i*.5;
  box(dpad,ink,-85+Math.cos(a)*6.92,-11.6+Math.sin(a)*6.92,9.2,2.46,.63,.1,[0,0,a]);
}
const menu=part("menu",54,"front",{motion:.48});
extrude(menu,white,cross(76.45,32.36,3.48,.87),7.43,1.75,.16);
rounded(menu,white,-76.45,32.36,7.43,7.1,2.16,1.75,.29);
for(const x of [-76.4,76.4]){
  if(x>0){
    disk(front,seam,x,-30.1,5.8,4.42,.58);
    disk(menu,chrome,x,-30.1,6.61,4.1,1.02);
    disk(menu,white,x,-30.1,7.34,3.68,1.02);
    const y=-30.1;
    for(const s of [-1,1]){
      slash(menu,ink,x,y+1.73,7.91,x+s*1.98,y-.07,.42);
      box(menu,ink,x+s*1.27,y-.65,7.91,.37,1.65,.085);
    }
    box(menu,ink,x,y-1.38,7.91,2.76,.36,.088);
  }else{
    rounded(front,seam,x,-30.1,5.7,8.1,8.1,.42,.97);
    rounded(menu,white,x,-30.1,6.95,7.37,7.37,1.76,.86,.27);
    disk(menu,ink,x,-30.1,7.85,2.09,.1);
  }
}

// Chassis and rear electronics. Parts that share a substrate have the same normal motion.
const chassis=part("chassis",7,"chassis");
rounded(chassis,alloy,0,0,2.29,143,84,.58,2,.15);
ring(chassis,steel,0,0,1.81,141.65,83,1.05,2.6,.88,.17);

const board=part("board",-19,"electronics",{label:"PCB"});
const mainShape=poly([[-8,-41],[65,-41],[65,-32],[70,-32],[70,-18],[74.9,-18],[74.9,-1.69],[95,-1.69],[95,-18],[97,-18],[97,28],[71,28],
 [71,39],[25,39],[25,3],[-8,3]]);
for(const x of [65,27,-4])mainShape.holes.push(hole(x,-22,1.41));
const uvBoard=(p,n)=>[(99-p.x)/109,(40-p.y)/82];
extrude(board,pcb,mainShape,.89,1.1,.09,4,uvBoard);
const input=part("daughter",-19,"electronics",{label:"SUB"});
const inputOutline=outline(-85,-1.7,29,60,3);
inputOutline.holes.push(hole(-85,14.4,9.78));
extrude(input,pcb,inputOutline,.52,1.08,.09,5,p=>[(-69-p.x)/44,(29-p.y)/48]);
for(const [x,y] of [[65,-22],[27,-22],[-4,-22],[93,24],[67,34],[28,35],[0,-36]])mount(board,x,y,.3,1.9);


const membrane=part("pads",16,"chassis");
for(const [x,y] of [[-85,-11.6],[85,15.2]]){
  disk(membrane,graphite,x,y,3.54,12,.54);
  for(let i=0;i<4;i++){
    const a=PI*i/2,u=x+8.9*Math.sin(a),v=y+8.9*Math.cos(a);
    disk(membrane,dark,u,v,3.93,3.56,1.23);
    disk(membrane,gold,u,v,2.91,2.39,.42);
    disk(x<0?input:board,gold,u,v,1.63,2.64,.16);
  }
}
function connector(o,x,y,w,z=.01,pins=14,vertical=false){
  const u=vertical?2.54:w,h=vertical?w:2.54;
  box(o,white,x,y,z-.39,u,h,1);
  box(o,black,x+(vertical?.68:0),y+(vertical?0:.68),z-.99,vertical?1.1:w-.9,vertical?w-.9:1.1,.53);
  for(let i=0;i<pins;i++){
    const s=(i/(pins-1)-.5)*(w-1.42);
    box(o,gold,x+(vertical?-1:s),y+(vertical?s:-1),z-.96,vertical?1.72:.25,vertical?.25:1.72,.24);
  }
}
function chip(id,code,x,y,w,h,z=-.56,travel=-21){
  const c=part(id,travel,"silicon",{label:code.toUpperCase()});
  rounded(c,green,x,y,.06,w+.66,h+.66,.41,.5,.1);
  rounded(c,resin,x,y,z,w,h,.96,.46,.12);
  decal(c,mat("IC / "+code,"#ffffff",.53,.1,code),x,y,z-.5,w-.5,h-.48,true);
  for(let i=0;i<Math.floor(w-1);i++)for(const sy of [-1,1])
    box(c,solder,x-w/2+1+i,y+sy*(h/2+.24),z+.25,.38,.59,.22);
  return c;
}
const cpu=chip("soc","soc",40,3.8,18,18,-.55);
ring(cpu,chrome,40,3.8,-1.11,18.3,18.3,.42,.67,.67,.06);
const ram=chip("ram","dram",55.89,10.36,9.6,14.4);
rounded(ram,resin,55.89,-5.27,-.55,9.6,14.46,.98,.46,.12);
decal(ram,"IC / dram",55.89,-5.27,-1.06,9.12,13.94,true);
chip("flash","flash",38.77,-21.5,12.7,16.9);
chip("pmic","poweric",14.75,-17,9.1,9.1);
chip("codec","audio",56.12,-26.44,6.8,6.8);
chip("radio","wifi",15.6,-31.92,8.5,9.7);
function smd(o,x,y,w,h,tall=false){
  const m=tall?resin:ceramic,depth=tall?.72:.4;
  box(o,m,x,y,-.022,w,h,depth);
  for(const s of [-1,1])box(o,solder,x+(w>h?s*w*.43:0),y+(w<=h?s*h*.43:0),-.062,
      w>h?w*.21:w+.08,w>h?h+.08:h*.21,depth+.065);
}
function row(o,x,y,n,vertical=false,step=1.64){
  for(let i=0;i<n;i++)smd(o,x+(vertical?0:i*step),y+(vertical?i*step:0),vertical?1.74:.86,vertical?.86:1.74,i%4===0);
}
for(const [x,y,n,v] of [[27.7,-13,15,1],[29.6,-11.2,11],[32.5,-8.84,10],[25,-34.9,22],
    [28,-31.65,14],[23.41,-28,9,1],[5,-26,10,1],[9,-24,8],[9,-10,10],[6,-6.84,13],
    [6,-4.41,12],[48,-29,9,1],[62,-15,17,1],[71,-3,3],[71,1,13],[71,4,13],
    [78,11,10],[78,15.1,10],[78,19,10],[69,-11,4],[53,-18.54,7],[32,15.5,9],[31,18,10]]){
   row(board,x,y,n,v);
}
for(let i=0;i<4;i++){
  const y=-14-i*4;
  box(board,graphite,1.1,y,-.42,3.6,3.4,1.32);
  box(board,alloy,1.1,y,-1.13,2.98,2.6,.17);
}
for(const [x,y] of [[-95,-20],[-95,-18],[-95,-16],[-95,-7],[-95,-5],[-95,-3],[-95,-1],[-95,1]])
  row(input,x,y,12);
for(const [x,y] of [[-85,-11],[-78,-25],[-92,-24],[82,9],[91,9],[62,21],[59,-34],[2,-7],[23,-22],[30,-36],[71,19],[91,23]]){
  const o=x<0?input:board;
  const r=x===-85?3.15:1.88;
  box(o,resin,x,y,-.66,r*2,r*2,.77);
  for(const s of [-1,1])for(let i=0;i<6;i++)box(o,solder,x+s*(r+.26),y+r*(i*.31-.78),-.33,.64,.25,.23);
  disk(o,ink,x+r*.6,y-r*.6,-1.08,.26,.04,"z",8);
}
const usb=part("usb",-19,"electronics");
rounded(usb,chrome,0,-41.24,-.88,10.8,8.65,3.26,1.54,.48);
rounded(usb,black,0,-45.42,-.8,9.52,.68,2.38,.25,.14);
box(usb,graphite,0,-45.8,-.81,7.77,.19,.68);
for(let i=-5;i<=5;i++)box(usb,gold,i*.61,-45.93,-.9,.26,.2,.29);
const sd=part("microSD",-19,"electronics");
rounded(sd,steel,48.5,-38.9,-.72,14.65,10.32,1.67,.67,.19);
box(sd,dark,48.5,-44.1,-.72,12,.23,1.07);
for(let i=0;i<8;i++)box(sd,gold,44.1+i*1.25,-34.38,-1.59,.67,2,.16);
const card=part("slot",-48,"module");
rounded(card,green,46,31.61,-1,38,19.65,.91,1,.13);
rounded(card,steel,51,32.78,-2.62,25,17.21,2.63,1.33,.34);
box(card,dark,51,41.27,-2.4,22.64,.61,1.86);
for(let i=0;i<14;i++){
  box(card,gold,41.35+1.47*i,23.21,-1.79,.76,2.85,.32);
  box(card,graphite,41.35+1.47*i,25.39,-3.96,.68,1.6,.08);
}

rounded(card,mint,50.6,44.52,-2.42,24.3,2.17,5,.79,.64);
const jack=part("jack",-48,"module");
rounded(jack,black,31.6,37.57,-1.93,8.87,14.77,4.87,1.12,.28);
disk(jack,chrome,31.6,44.77,-1.64,2.5,2,"y");
disk(jack,dark,31.6,45.83,-1.64,1.88,.21,"y");
for(let j=0;j<4;j++)box(jack,chrome,36.03,32+2.99*j,-1.8,1,1.26,1.2);
const power=part("power",-36,"module",{label:"HDH-003"});
rounded(power,graphite,-38.7,-.82,-.82,55.8,68.12,5.25,2.4,.93,6);
rounded(power,black,-38.7,-.82,-3.33,55.21,67.57,.82,2,.31);
decal(power,label,-38.7,-.82,-3.764,51.58,65.82,true);
box(power,black,-65.22,-.82,-3.84,1.8,65,.27);
const harness=part("harness",-66,"harness");
for(const [i,m] of [red,red,blue,black,black].entries()){
  const y=-15.3-i*.85;
  wire(harness,m,[[-12,y,-1],[-9.37,y+.45,-1.95],[-7,y+1,-2.23],[-4,y+1.56,-1.06]],.413);
}
connector(harness,-3.84,-15.58,7,-.96,5,true);
function ribbon(o,x,y,X,Y,z,w){
  const length=Math.hypot(X-x,Y-y),angle=Math.atan2(Y-y,X-x);
  const midX=(x+X)/2,midY=(y+Y)/2;
  box(o,coating,midX,midY,z,length,w,.27,[0,0,angle]);
  for(let i=0;i<Math.floor(w/.56);i++){
    const shift=-w/2+.34+i*.56;
    box(o,ochre,midX-Math.sin(angle)*shift,midY+Math.cos(angle)*shift,z-.164,length,.29,.08,[0,0,angle]);
  }
}
const flex=part("flex",-58,"harness");
ribbon(flex,-77,-35.54,-8,-35.54,-3.99,5.21);
ribbon(flex,-77,-35.54,-77,-28.21,-3.99,5.18);
ribbon(flex,-8,-35.54,-2,-29.54,-3.99,5.18);
connector(flex,-77,-28.21,6.6,-3.17,8);
connector(flex,-2,-29.54,6.88,-3.37,8);
const lcdFlex=part("lcdFlex",-58,"harness");
ribbon(lcdFlex,22,-42,22,-29.91,-2.18,13.9);
connector(lcdFlex,22,-29.56,15.53,-1.83,24);
ribbon(lcdFlex,-3,-9,-8,-9,-1.78,5);
connector(lcdFlex,-2.7,-9,6.8,-1.45,8,true);
for(const s of [-1,1]){
  const driver=part(s===1?"speakerR":"speakerL",-36,"module");
  const x=s*84;
  rounded(driver,dark,x,-36.74,-1.67,23.4,11.76,5,4.2,.65);
  rounded(driver,graphite,x,-36.74,-4.19,16.9,8.82,.33,3.1,.1);
  disk(driver,alloy,x,-36.74,-4.47,3.89,.59);
  disk(driver,steel,x,-36.74,-4.79,3.28,.13);

  for(let k=0;k<2;k++)wire(driver,k?red:black,[[x-7*s,-36+k,-3],[x-11*s,-36+k,-2.5],[x-14*s,-29+k,-2],[x-18*s,-28+k,-1]],.32);
}
const antenna=part("antenna",-62,"harness");
for(const i of [0,1]){
  const y=-39.5+i;
  wire(antenna,i?white:dark,[[12,-35+i,-1.66],[10,y,-2.63],[-13,y,-3.64],[-60,y,-3.64],[-70,-32+i,-2.81],[-71,26+i,-2.61],[-79,32+i,-2.93]],.38);
  disk(antenna,gold,12,-35+i,-1.97,.87,.61);
}
rounded(antenna,black,-83,32.3,-1.51,20.56,4.73,2.13,.91);
for(let i=0;i<3;i++)box(antenna,gold,-83,30.77+i*1.5,-2.64,16,.47,.12);

// Blower rotor, volute, heat spreader, flattened pipe and fin stack.
const duct=part("duct",-46,"module");
disk(duct,graphite,7.2,19.5,.87,15.77,1.22);
const cover=outline(7.21,19.5,32.2,32,14.12);
cover.holes.push(hole(7.2,19.5,13.54));
extrude(duct,steel,cover,-3.69,.67,.16,10);
torus(duct,chrome,7.2,19.5,-4.05,13.59,.18);

const fan=part("cooling",-46,"module",{motion:"rotor",pivot:[7.2,19.5,-2]});
disk(fan,dark,7.2,19.5,-.05,13.77,.57,"z",64);
disk(fan,black,7.2,19.5,-1.92,5.75,3.8);
disk(fan,graphite,7.2,19.5,-3.94,4.52,.46);
disk(fan,alloy,7.2,19.5,-4.18,1.65,.16);
for(let i=0;i<37;i++){
  const a=i/37*2*PI;
  const pts=[];
  for(const [r,t] of [[5.6,0],[9,.026],[13.31,.16],[13.34,.198],[9,.084],[5.6,.096]]){
    pts.push([7.2+r*Math.cos(a+t),19.5+r*Math.sin(a+t)]);
  }
  extrude(fan,graphite,poly(pts),-1.96,3.12,0,1);
}
const fins=part("fins",-69,"thermal");
box(fins,black,12.41,38.69,-1.82,23,7.5,4.14);
for(let i=0;i<37;i++)box(fins,i%6===0?copper:steel,1.67+i*.595,38.76,-1.82,.31,7.89,4.56);
const pipe=part("heatpipe",-69,"thermal");
rounded(pipe,copper,40,4,-2.31,23.4,22,1.19,3.6,.32);
rounded(pipe,alloy,40,4,-2.92,20.72,18.3,.51,2.1,.14);

const track=new T.CatmullRomCurve3([[48,4],[39,4],[32,5],[28,10],[26.5,22],[25,30],[21,35.9],[14,38.5],[3.1,38.5]].map(([x,y])=>new T.Vector3(x,y,0)));
const tube=new T.TubeGeometry(track,60,2.81,16);
tube.scale(1,1,.28);
add(pipe,copper,tube,0,0,-3.63);
for(const x of [3.1,48])disk(pipe,copper,x,x>20?4:38.5,-3.63,2.76,1.07);
const shield=part("shield",-104,"shield");
const plate=poly([[-70,41.6],[-19,41.6],[-14,39.4],[-5,39.4],[-4,34],[26,34],[27,41.8],[67,41.8],[71,38],
 [71,15],[68,13],[68,-6],[71,-10],[71,-38],[66,-42],[57,-42],[57,-33],[39,-33],[39,-42],
 [9,-42],[8,-35],[-9,-35],[-10,-42],[-68,-42],[-71,-39],[-71,-8],[-68,-5],[-68,14],[-71,18]]);
const shieldBolts=screws.filter(s=>s.owner==="shield");
for(const {x,y} of shieldBolts)plate.holes.push(hole(x,y,1.31));
for(const [x,y] of [[-21,37.4],[30,38.2],[-61,-37.4],[13,-38.9],[62,38]])plate.holes.push(hole(x,y,.91));
for(const x of [-31,31])for(let i=0;i<5;i++)plate.holes.push(outline(x+(i-2)*2.65,-36,1.92,9.64,.95));
extrude(shield,steel,plate,-4.86,.55,.13,7);
for(const {x,y} of shieldBolts){
 disk(shield,alloy,x,y,-5.22,2.77,.25);
 torus(shield,chrome,x,y,-5.31,2.27,.13);
}
for(const x of [-60,-53,-46,-39,-32,-25,-18]){
 const h=x===-60?53:61;
 rounded(shield,alloy,x,3,-5.19,3.8,h,.26,1.86,.11,5);
 rounded(shield,steel,x,3,-5.33,3.15,h-.44,.38,1.53,.17,5);
}
ring(shield,alloy,7.2,17.1,-5.19,32.2,30.5,.36,9,1.47,.12);
rounded(shield,steel,7.2,17.1,-5.39,29.3,28.1,.42,7.8,.18,7);
ring(shield,chrome,42,.61,-5.28,40.44,53.01,.36,4,1.01,.13);
for(const x of [18.75,65.75])rounded(shield,alloy,x,-10,-5.23,1.9,37,.34,.92,.16);
const film=mat("heat spreader / graphite","#282d32",.48,.24,"matte");
rounded(shield,film,38,5.21,-5.58,31.25,44.51,.19,1.9,.05);
rounded(shield,film,13.3,-4.12,-5.62,27.23,25.75,.19,1.32,.05);
rounded(shield,film,45.68,-19.35,-5.62,15.77,7.72,.21,.9,.09);
for(const [x,y] of [[-14.4,29],[27.91,31],[63,25.7],[-55,-30],[-16,-26],[23,-27],[58,-26]]){
 disk(shield,alloy,x,y,-5.26,1.16,.19);
 disk(shield,chrome,x,y,-5.38,.71,.12);
}
stamp(shield,"HDH",5,15,-5.65,1.36,5.77,.25,graphite);

for(const seat of screws)fastener(seat);

const stem="static/assets/models/nintendo-switch-lite-hdh";
exportGLB(stem+".glb");
for(const mode of ["","-parts","-open"])preview(mode);
