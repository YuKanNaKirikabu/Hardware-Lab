import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";
import {curves} from "./surfaces.mjs";
const strat=shape==="strat",lp=shape==="lespaul",tele=shape==="tele";
const body=separate("body",-146),neck=separate("neck",-64),fret=separate("fretboard",18),
 tuners=separate("tuners",55,0,45),nut=separate("nut",70),strings=separate("strings",225),
 pickups=separate("pickups",88),bridge=separate("bridge",138),jack=separate("jack",97,44),
 selector=separate("selector",170),controls=separate("controls",104,0,-28);
const length=lp?628.65:648,bottom=length*2**(-22/12)-9;
const ivory=resin("parchment","#f8efda",.3),maple=mat("maple","#fcd295",.32,.04,"wood"),
 rose=mat("rosewood","#6d4430",.44,0,"wood"),mahogany=mat("mahogany","#8e4333",.32,.01,"wood"),
 amberKnob=mat("amber knobs","#cf8237",.19,.24),nickel=metal("polished nickel","#f3f5f8",.19),
 coat=mat(d.color,d.color,.233,.088,lp?"top":tele?"wood":"grain");
const frontUV=(p,n)=>[(p.x+171)/342,(p.y+193)/490];
const cut=strat?
 curves([0,-179],[-98,-178,-153,-129,-153,-57],[-153,6,-107,48,-117,104],
 [-129,159,-160,208,-132,248],[-116,270,-97,286,-77,284],[-52,284,-70,239,-54,218],
 [-44,204,-31,208,-26,222],[26,222],[37,188,68,170,89,195],[113,226,137,209,127,173],
 [118,141,91,115,98,73],[107,36,154,6,154,-65],[154,-144,80,-179,0,-179]):
 tele?curves([0,-177],[-116,-177,-154,-119,-154,-64],[-154,19,-102,28,-108,97],
 [-109,144,-142,192,-107,228],[-77,261,-27,247,0,229],[27,224],
 [36,165,83,151,111,203],[118,213,130,202,130,181],[130,145,98,117,105,73],
 [113,27,155,15,155,-62],[155,-137,91,-177,0,-177]):
 curves([0,-175],[-92,-175,-157,-117,-157,-40],[-157,31,-106,61,-107,111],
 [-108,139,-132,160,-118,197],[-98,242,-58,245,0,245],[25,245],
 [33,155,97,177,106,223],[113,201,133,173,108,124],[84,78,157,48,157,-38],[157,-120,95,-175,0,-175]);
if(lp){
 extrude(body,mahogany,cut,-28,43,4,22,frontUV);
 extrude(body,ivory,cut,-5.7,5.6,2.1,22,frontUV);
 extrude(body,coat,cut,-2.5,5,1.77,22,frontUV);
}else extrude(body,coat,cut,-22.3,44.6,strat?11:4,24,frontUV);
const guard=(path,screws,material=ivory)=>{
 extrude(body,black,path,.94,2,.56,14);
 extrude(body,material,path,2.17,1.21,.34,14);
 for(const [x,y] of screws)screw(body,x,y,2.87,2.18);
};
if(strat)guard(curves([-36,180],[-61,201,-81,251,-87,266],[-117,259,-132,222,-112,153],[-98,103,-103,83,-80,47],
 [-55,8,-51,7,-38,8],[-36,17],[36,17],[36,-11],[83,-74,114,-56,121,-32],[142,27,77,73,83,133],
 [89,162,112,175,114,192],[83,162,47,158,29,181],[28,211],[-28,211]),
 [[-89,250],[-101,166],[-91,91],[-50,18],[-35,169],[34,169],[90,172],[81,75],[117,3],[103,-38],[44,6]]);
if(tele)guard(curves([-110,201],[-104,237,-65,239,-34,223],[-29,185],[29,185],[49,153,83,147,109,186],
 [100,149,82,110,93,78],[73,74],[69,53],[-47,53],[-92,69,-79,122,-110,201]),
 [[-94,207],[-60,224],[-77,115],[-51,62],[53,63],[85,89],[91,150],[-35,172]],black);
if(lp)guard(poly([[38,167],[106,171],[78,76],[40,24],[40,65],[28,69],[28,117],[40,120]]),[[47,158],[70,92]]);
for(const [x,y] of [[0,lp?-177:-183],[strat?-84:lp?-58:-65,strat?284:lp?240:247]]){
 disk(body,nickel,x,y,-20,4,10,"y");disk(body,steel,x,y+Math.sign(y)*5,-20,7,3.8,"y");
}
if(!lp){
 rect(body,nickel,0,212,-45,52,62,2,5,.65);
 for(const s of sides)for(const t of sides)screw(body,19*s,212+24*t,-46.13,3.48,true);
 if(strat)rect(body,ivory,0,-24,-45,91,119,1.8,5,.48);
 if(strat)for(let i=0;i<6;i++)pill(body,shadow,(i-2.5)*10.4,-61,-46.04,9,4.4,.33,PI/2);
}else{
 disk(body,black,-80,171,-49.67,28,2.26);
 rect(body,black,85,-50,-49.82,82,98,2.42,32,.78);
}
// Fingerboard, graduated fret spacing, inlays and the two different headstocks.
const woodUV=(p,n)=>[p.x/81,p.y/373],neckMat=lp?mahogany:maple;
const outlineNeck=poly([[-26,176],[26,176],[19.1,length],[-19.1,length]]);
extrude(neck,neckMat,outlineNeck,-4.5,22,3.32,8,woodUV);
if(!lp)rect(neck,rose,0,442,-15.58,5.3,347,.48,2.5);
const fb=poly([[-28,bottom],[28,bottom],[21.21,length],[-21.21,length]]);
if(lp)extrude(fret,ivory,fb,8.75,4.53,1.17,6);
extrude(fret,tele?maple:rose,fb,9.3,5.5,.43,6,woodUV);
for(let i=1;i<=22;i++){
 const y=length*2**(-i/12),w=42.4+14*(length-y)/(length-bottom);
 disk(fret,nickel,0,y,12.27,1.13,w,"x",16);
 if(![3,5,7,9,12,15,17,19,21].includes(i))continue;
 const mid=y*(1+2**(1/12))*.5;
 if(lp){
  const half=7+i*.26,h=4;
  extrude(fret,ivory,poly([[-half-2,mid+h],[half+2,mid+h],[half,mid-h],[-half,mid-h]]),12.11,.16);
 }else for(const x of (i===12?[-10,10]:[0]))disk(fret,tele?black:ivory,x,mid,12.13,3.35,.2);
 disk(fret,lp||tele?black:ivory,-w/2,mid,9.25,1.24,1.6,"x",14);
}
rect(nut,ivory,0,length,13,43,4.7,5.86,1.17,.54);
const head=lp?curves([-20,0],[-20,18,-34,19,-34,32],[-28,76,-32,122,-38,165],
 [-19,166,-16,177,0,168],[16,177,19,166,38,165],[32,122,28,76,34,32],[34,19,20,18,20,0]):
 strat?curves([-20,0],[-20,12,-32,19,-32,33],[-9,157],[-6,191,41,194,44,163],[48,136,18,131,12,110],[-4,62,42,38,20,0]):
 curves([-20,0],[-24,16,-32,17,-32,31],[-9,153],[-2,174,25,176,25,148],[25,114,-8,109,11,71],[27,41,31,16,20,0]);
assembly(neck,o=>{
 extrude(o,neckMat,head,-4.2,16,1.96,15,woodUV);
 if(lp)extrude(o,black,head,4,.78,.26,15);
 text(o,lp?"Gibson":"Fender",lp?0:8,lp?149:71,4.48,lp?9.8:10,lp?"#eadfae":"#4d3021",lp?0:-PI/2,53);
 if(lp)text(o,"Les Paul",0,95,4.48,7.23,"#d4b670",-PI/2);
 else text(o,strat?"STRATOCASTER":"TELECASTER",-2,73,4.48,3.86,"#402b20",-PI/2);
 disk(o,shadow,0,14,4.6,4.5,1.19);
},[0,0,0],[0,0,0],[0,length,0]);
for(let i=0;i<6;i++){
 const s=lp&&i>2?1:-1,k=s>0?5-i:i;
 const ty=length+(lp?40+36*k:32+23.95*k),tx=lp?s*20:(i-2.5)*7.08;
 const knob=i===0?moving(tuners,"peg-1",[tx,ty,-8],{rotation:[1,0,0,1.4]}):tuners;
 disk(tuners,nickel,tx,ty,3,7.32,4.2);disk(tuners,steel,tx,ty,10,3.97,16);
 torus(tuners,silver,tx,ty,6,5.77,1.06);
 rect(tuners,nickel,tx,ty,-14,18,17,8,3,1.36);
 disk(tuners,silver,tx+s*14,ty,-12,2.77,29,"x");
 rect(knob,lp?ivory:nickel,tx+s*25,ty,-12,9,16,7,4,2.47);
 const x=(i-2.5)*10.52,gauge=[.71,.56,.47,.35,.29,.23][i];
 const pts=[[x,lp?-33:-17,lp?11:7],[x,1,18],[(i-2.5)*7.1,length,16.28],[tx+s*4,ty,12.9]];
 for(let j=1;j<pts.length;j++){
  const a=V(...pts[j-1]),b=V(...pts[j]),q=b.clone().sub(a);
  const orient=new T.Quaternion().setFromUnitVectors(V(0,1,0),q.clone().normalize());
  add(strings,i<3?steel:nickel,new T.CylinderGeometry(gauge,gauge,q.length(),8),...a.lerp(b,.5).toArray(),new T.Euler().setFromQuaternion(orient).toArray());
 }
 for(let j=0;j<3;j++)torus(strings,silver,tx,ty,12.9-j*1.03,4.14,.49,undefined,16);
}
// Pickup surrounds, individual pole pieces, saddles, tremolo, knobs and socket.
for(const [y,angle] of (strat?[[48,-.17],[100,0],[153,0]]:tele?[[33,-.19],[150,0]]:[[49,0],[130,0]])){
 assembly(pickups,o=>{
  if(lp){
   rect(o,ivory,0,0,4,91,46,8,2,.75);
   rect(o,shadow,0,0,7.36,74,40,2,3);
   rect(o,nickel,0,0,9.3,70,37,8,3,1.31);
   for(const s of sides)for(const t of sides)screw(o,41*s,18*t,8,1.92);
  }else{
   rect(o,shadow,0,0,3.8,71,20,3.36,9.8);
   rect(o,strat?ivory:y<90?black:nickel,0,0,8.35,68,18,8.1,8.8,.93);
  }
  for(const s of sides)screw(o,39*s,0,lp?8.3:tele&&y<90?4.6:2.9,2.1);
  if(!tele||y<90)for(let i=0;i<6;i++){
   const x=(i-2.5)*10.07;
   if(lp)screw(o,x,y<80?-10:10,13.4,2.4);
   else disk(o,steel,x,0,12.44,2.56,.84);
  }
 },[0,0,0],[0,0,angle],[0,y,0]);
}
if(lp){
 rect(bridge,nickel,0,-33,9,92,14,9,6.6,2.74);
 rect(bridge,steel,0,0,10,87,12,10,4,1.4);
 for(const s of sides)for(const y of [0,-33])screw(bridge,s*(y?39:37),y,15,4.52);
}else{
 rect(bridge,nickel,0,tele?18:-3,2,tele?86:77,tele?89:41,4,4,.63);
 rect(bridge,steel,0,-20,7,67,4,10,1.82,.81);
 for(const s of sides)screw(bridge,34*s,11,4.15,3.66);
}
for(let i=0;i<6;i++){
 const x=(i-2.5)*10.52;
 rect(bridge,nickel,x,lp?0:-4,lp?15:10.47,9.5,lp?7:16,lp?4.5:12.4,1.45,.64);
 if(!lp){
  disk(bridge,dark,x,-16,10.4,1.35,11,"y",12);
  for(const s of sides)screw(bridge,x+3.1*s,-5,16.75,.97);
 }
}
if(strat){
 const arm=moving(bridge,"arm",[34,-12,8],{rotation:[0,0,1,.43]});
 wire(arm,nickel,[[34,-12,4],[36,-11,28],[39,-5,44],[83,62,47],[96,78,45]],2.42);
 wire(arm,ivory,[[81,59,47],[93,74,46],[102,86,44]],4.57);
}
if(tele)rect(controls,nickel,87,0,2.22,34,154,4.4,16.5,.7);
const knobs=strat?[[61,24],[81,-6],[96,-32]]:tele?[[87,-10],[87,-52]]:[[89,2],[65,-41],[114,-37],[90,-82]];
for(const [i,[x,y]] of knobs.entries()){
 const knob=i?controls:moving(controls,"volume",[x,y,4],{rotation:[0,0,1,1.3]});
 const finish=lp?amberKnob:strat?ivory:nickel;
 turn(knob,finish,x,y,0,[[0,3],[12,3],[12,6],[9,8],[9,18],[8,19],[0,19]]);
 for(let j=0;j<28;j++){
  const a=TAU*j/28;
  box(knob,finish,x+Math.cos(a)*9,y+Math.sin(a)*9,13,.83,.68,9,[0,0,a]);
 }
 if(strat)text(knob,i?"TONE":"VOLUME",x,y,19.12,2.33,"#846340",0,14.4);
 if(!tele)for(let j=0;j<10;j++){
  const a=PI*.77+j*.51;
  text(knob,String(j+1),x+10.56*Math.cos(a),y+10.56*Math.sin(a),6.12,2.32,lp?"#fff0c1":"#805430",a-PI/2);
 }
}
const [sx,sy]=lp?[-78,169]:tele?[87,43]:[88,45];
const lever=moving(selector,"lever",[sx,sy,5],{rotation:[1,0,0,.68]});
if(lp){
 disk(selector,ivory,sx,sy,1.44,17.92,2.64);
 disk(selector,nickel,sx,sy,3.88,9,3.7);
 for(const s of sides)text(selector,s<0?"TREBLE":"RHYTHM",sx,sy+13*s,2.87,3.16,"#836245");
}else pill(selector,shadow,sx,sy,tele?4.68:3,38,3.3,.57,tele?PI/2:1.04);
disk(lever,steel,sx,sy,11,2.1,18);
turn(lever,tele?black:ivory,sx,sy,13,[[0,1],[4,2],[4.3,11],[3.6,14],[0,14]]);
if(strat){
 pill(jack,nickel,68,-98,3,77,30,6,.86);
 pill(jack,dark,68,-98,6,56,22,1.03,.86);
 torus(jack,silver,75,-90,7,6,2);
 for(const t of sides)screw(jack,68+t*21,-98+t*24,6.3,2);
}else{
 const x=lp?149:151,y=lp?-59:-62;
 disk(jack,nickel,x,y,-20,12,13,"x");disk(jack,shadow,x+7,y,-20,4.24,2,"x");
 torus(jack,steel,x+8,y,-20,6.33,1.49,[0,PI/2,0]);
}
for(const p of parts.values())transform(p,[0,0,0],[0,0,-1.29]);
opts.camera=[.18,.39,1];opts.roll=.052;opts.exploded=[.44,1,1];
