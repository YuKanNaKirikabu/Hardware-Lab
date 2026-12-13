import {T,d,shape,groups,parts,opts,mat,add,separate,moving,transform,assembly,resin,metal,black,white,rubber,graphite,glass,ink,scarlet,blue,shadow,steel,silver,led,dark,amber,gold,copper,pcb,epoxy,PI,TAU,sides,box,rect,disk,torus,bar,pill,text,labelBack,screen,button,stick,dpad,holes,screw,extrude,outline,poly,electronics,battery,turn,wire,hole,ring,ic,chipline,V} from "./core.mjs";

// Key tops are scooped across the width. The side walls taper independently of
// the dish, so a space bar or a two-unit key doesn't stretch the edge radius.
const cache=new Map();
function capGeometry(width,height){
 const id=width+"-"+height;
 if(cache.has(id))return cache.get(id);
 const points=[],uv=[],faces=[];
 let last=-1,ringSize=0;
 for(const [inset,z] of [[0,0],[.18,.71],[1.55,7.88],[1.94,8.48],[2.35,8.77],[2.72,8.78],[3.58,8.51],[5.41,8.18],[6.56,8.1]]){
  const a=width/2-inset,b=height/2-inset,r=Math.min(a,b,1.97-inset*.16);
  const offset=points.length/3,stage=[],lip=Math.min(1,z/8);
  for(let k=0;k<4;k++)for(let j=0;j<=3;j++){
   const angle=(k+j/3)*PI/2;
   const x=(a-r)*(k===0||k===3?1:-1)+Math.cos(angle)*r;
   const y=(b-r)*(k<2?1:-1)+Math.sin(angle)*r;
   stage.push([x,y,z+lip*(y*y*.0033)]);
  }
  for(const [x,y,t] of stage){points.push(x,y,t);uv.push(x*.085,y*.085)}
  ringSize=stage.length;
  if(last>=0)for(let i=0;i<ringSize;i++){
   const j=(i+1)%ringSize;
   faces.push(last+i,last+j,offset+j,last+i,offset+j,offset+i);
  }
  last=offset;
 }
 for(let i=1;i<ringSize-1;i++)faces.push(0,i+1,i,last,last+i,last+i+1);
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(points,3));
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 g.setIndex(faces);g.computeVertexNormals();cache.set(id,g);
 return g;
}
export function keyboard({base,caps,switches,plate,board,stabs,cable},pc=false){
 const q1=shape==="q1",step=19.05,w=pc?448:q1?327.5:328.5,h=pc?146:q1?145:148;
 const shell=q1?metal("navy aluminium","#43546e",.36):pc?graphite:resin("smoke","#33363c"),
 key=q1?resin("blue PBT","#314363"):pc?black:resin("PBT","#484c56"),
 mod=q1?resin("ice PBT","#8092aa"):pc?graphite:resin("charcoal PBT","#272936"),
 accent=resin("orange PBT",q1?"#43bfc1":"#eb6939"),pbt=resin("PBT stem","#c44434");
 opts.camera=[.18,.66,1];opts.roll=-.06;opts.exploded=[.49,1,1];
 rect(base,shell,0,0,-13,w,h,14,9,3.2,9);
 rect(base,shadow,0,0,-5.7,w-2,h-2,1.8,8,1.15);
 ring(base,shell,0,0,-1.7,w-1,h-1,8,8,7.7,.76,6);
 rect(board,pcb,0,0,-5,w-14,h-14,1.58,3);
 rect(plate,dark,0,0,-.8,w-15,h-15,1.51,3.19,.25);
 for(const s of sides)for(const t of sides){
  screw(plate,s*(w/2-13),t*(h/2-13),.04,1.73);
  pill(base,rubber,s*(w/2-21),t*(h/2-11),-20,25,7,3.42);
 }
 labelBack(base,q1?"Keychron   Q1":pc?"USB   KEYBOARD":"Keychron   V1",0,8,-20.07,5.25);
 labelBack(base,"5V    USB       CE     RoHS",0,-6,-20.07,2.4);
 const left=pc?-11.38:-8.125,Y=[2.92,1.61,.61,-.39,-1.39,-2.39],angles=[-.08,-.09,-.043,.005,.054,.084];
 function keyAt(col,row,label,units=1,tall=1){
  const x=(col+units*.5+left)*step,y=(Y[row]-(tall-1)*.5)*step,angle=angles[row];
  const active=!pc&&label==="R";
  const c=active?moving(caps,"key",[x,y,9],3.72,["switches"]):caps;
  const stem=active?moving(switches,"stem",[x,y,4],3.72,["caps"]):switches;
  const material=!pc&&(label==="Esc"||label==="Enter")?accent:
   (row===0&&col>=5&&col<=9||row>0&&row<5&&label.length===1||label==="")?key:mod;
  const width=units*step-1.11,height=tall*step-1.11;
  box(switches,black,x,y,1.58,14,14,6.6);
  box(stem,pbt,x,y,5.47,6.2,6.2,4.1);
  const z=5.1;
  add(c,material,capGeometry(width,height),x,y,z,[angle,0,0]);
  const glyph=label.length===1?3.07:label.length<4?2.16:1.75;
  if(label)assembly(c,o=>{
   if(["Up","Down","Left","Right"].includes(label)){
    const a=({Up:1,Down:-1,Right:0,Left:2})[label]*PI/2;
    const cs=Math.cos(a),sn=Math.sin(a);
    for(const s of sides)bar(o,white,2*cs,2*sn,-cs-2*s*sn,-sn+2*s*cs,0,.57,.126);
   }else text(o,label,0,0,0,glyph,"#f8f6f1",0,width-6);
  },[0,0,0],[angle,0,0],[x,y-8.47*Math.sin(angle),z+8.47*Math.cos(angle)]);
  if(label==="F"||label==="J")box(c,material,x,y-4.1,z+8.61,4,.78,.62);
  if(units>=2||tall===2){
   const b=units>5?49.95:11.86;
   assembly(stabs,o=>{
    for(const s of sides)box(o,black,s*b,0,2.16,5.54,10.48,7.41);
    disk(o,steel,0,-5.6,2.13,.77,2*b,"x",10);
   },[0,0,0],[0,0,tall===2?PI/2:0],[x,y,0]);
  }
 }
 const row=(i,arr,start=0)=>{
  let col=start;
  for(const a of arr){
   if(typeof a==="number"){col+=a;continue}
   const [label,w=1,h=1]=Array.isArray(a)?a:[a];
   keyAt(col,i,label,w,h);col+=w;
  }
 };
 const f=n=>Array.from({length:4},(_,i)=>"F"+(n+i));
 row(0,["Esc",pc?1:.5,...f(1),pc?.5:.25,...f(5),pc?.5:.25,...f(9),...(pc?[]:["Del"])]);
 row(1,["~",..."1234567890-=",["Back",2]]);
 row(2,[["Tab",1.5],..."QWERTYUIOP[]",["\\",1.5]]);
 row(3,[["Caps",1.75],..."ASDFGHJKL;'",["Enter",2.25]]);
 row(4,[["Shift",2.25],..."ZXCVBNM,./",["Shift",pc?2.75:1.75]]);
 row(5,[["Ctrl",1.25],["Win",1.25],["Alt",1.25],["",6.25],...(pc?[["Alt",1.25],["Win",1.25],["Menu",1.25],["Ctrl",1.25]]:["Alt","Fn","Ctrl"])]);
 if(!pc){
  ["Home","PgUp","PgDn"].forEach((a,i)=>keyAt(15.25,1+i,a));
  keyAt(14.25,4,"Up");row(5,["Left","Down","Right"],13.25);
  const x=7.625*step,y=Y[0]*step;
  disk(base,shadow,x,y,1,9.43,2,"z",56);
  turn(base,shell,x,y,0,[[0,0],[8.65,0],[8.65,14],[8,14.57],[0,14.57]],56);
  for(let i=0;i<48;i++){
   const a=TAU*i/48;
   box(base,dark,x+8.62*Math.cos(a),y+8.62*Math.sin(a),7.8,.51,.44,12,[0,0,a]);
  }
  torus(base,steel,x,y,14.61,7.93,.16);box(base,white,x,y+5.9,14.67,.61,2.83,.15);
 }else{
  row(0,["Prt","Scr","Pause"],15.5);row(1,["Ins","Home","PgUp"],15.5);
  row(2,["Del","End","PgDn"],15.5);keyAt(16.5,4,"Up");row(5,["Left","Down","Right"],15.5);
  [["Num","/","*","-"],["7","8","9",["+",1,2]],["4","5","6"],["1","2","3",["Ent",1,2]],[["0",2],"."]].forEach((a,i)=>row(i+1,a,18.75));
  for(let i=0;i<3;i++)disk(base,i?steel:led,162+16*i,54,.68,1.6,3);
 }
 const px=pc?0:-123;
 rect(cable,rubber,px,h/2+5,-10,11,18,6,2,.61);
 wire(cable,rubber,[[px,h/2+10,-10],[px,h/2+23,-10],[px+29,h/2+34,-12],[px+51,h/2+36,-11],[px+83,h/2+36,-11]],2.33);
 rect(cable,graphite,px+94,h/2+36,-11,24,14,7,2,1);
 box(cable,silver,px+112,h/2+36,-11,12,12,4.48);
 for(const s of sides)box(cable,shadow,px+112,h/2+36+s*3,-8.71,2.22,2,.09);
}
