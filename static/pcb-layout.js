// Shared by the GLB generators, mask artwork and the board inspector.
// Coordinates are in mm looking through the screen. These are training
// footprints, not reference designators, dimensions or pinouts from a vendor.
import {gameBoyLayout} from "./gameboy-layout.js";
import {handhelds,screws,boardSockets} from "./service-map.js";

export const hdhPackages=[
 ["soc",40,3.8,18,18,"Tegra","soc"],["ram",55.89,10.36,9.6,14.4,"RAM","dram"],
 ["ram",55.89,-5.27,9.6,14.46,"RAM","dram"],["flash",38.77,-21.5,12.7,16.9,"eMMC","flash"],
 ["pmic",14.75,-17,9.1,9.1,"PMIC","poweric"],["codec",56.12,-26.44,6.8,6.8,"DAC","audio"],
 ["radio",9.78,-31.92,7.1,9.7,"RF","wifi"]
];
const main=[[-8,-41],[65,-41],[65,-32],[70,-32],[70,-18],[74.9,-18],[74.9,-1.69],[95,-1.69],
 [95,-18],[97,-18],[97,28],[71,28],[71,39],[25,39],[25,3],[-8,3]];
const daughter=[[-99.5,-31.7],[-70.5,-31.7],[-70.5,28.3],[-99.5,28.3]];
const arrays={
 hdh:[[27.7,-13,15,1],[29.6,-11.2,11],[32.5,-8.84,10],[25,-34.9,22],[28,-31.65,14],[23.41,-28,9,1],
  [5,-26,10,1],[9,-24,8],[9,-10,10],[6,-6.84,13],[6,-4.41,12],[48,-29,9,1],[62,-15,17,1],
  [71,1,13],[71,4,13],[78,11,10],[78,15.1,10],[78,19,10],[69,-11,4],[53,-18.54,7],[32,15.5,9],[31,18,10],
  [33,20.8,16],[42,18,11],[28,6,9,1],[63,-6,9,1],[26,-26,11],[32,-38,5],[6,-38,8],[67,-14,9,1]],
 sub:[-20,-17,-14,-7,-4,-1,2].map(y=>[-96,y,15]),
 agb:[[30,23,7],[-34,21,15],[31,-16,10],[-48,-18,14],[-25,19,17],[-23,-26,20],
  [-23,-16,22],[-22,-5,20],[45,3,7],[-61,-7,8],[-22,-11,20],[-23,0,23]],
 cgb:[[-25,41,17],[-26,37,19],[-21,-8,17],[-19,-19,18],[-18,-27,21],[-23,-41,12],
  [-7,20,11],[-8,2,11],[-25,-49,12],[-6,10,8],[-26,-3,26],[-23,-24,18]]
};
export function within(region,x,y){
 let hit=false;
 for(let i=0,j=region.length-1;i<region.length;j=i++){
  const [u,v]=region[i],[a,b]=region[j];
  if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)hit=!hit;
 }
 return hit;
}
const rect=(x,y,w,h)=>({x,y,w,h});
function corners(box){
 return [-1,1].flatMap(a=>[-1,1].map(b=>[box.x+a*box.w/2,box.y+b*box.h/2]));
}
function overlaps(a,b,gap=.13){
 return Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.y-b.y)<(a.h+b.h)/2+gap;
}
export function boardLayout(code){
 const sub=code==="sub",gb=code==="agb"||code==="cgb",agb=code==="agb";
 const spec=gb?gameBoyLayout(code):null;
 const region=gb?spec.region:sub?daughter:main;
 const face=gb?.775:sub?-.02:.34;
 const owner=sub?"daughter":"board";
 const screwsOnBoard=(gb?handhelds[code].screws:screws).filter(s=>s.owner===owner);
 const holes=screwsOnBoard.map(s=>[s.x,s.y,gb?2.61:sub?1.71:1.93]);
 if(sub)holes.push([-85,14.4,9.83]);else if(!gb)holes.push([0,-36,1.9]);
 const blocked=[],parts=[];
 const reserve=(...rows)=>rows.forEach(row=>blocked.push(rect(...row)));
 if(gb){
  for(const [id,x,y,w,h] of spec.pads.slice(3))reserve([x,y,w+1,h+(id==="slot"?7:3)]);
  const caps=agb?[[58,1],[51,11],[-53,-7],[-43,-16]]:[[26,42],[-24,-12],[-22,-31],[28,-27]];
  for(const [x,y] of caps)reserve([x,y,6.4,6.4]);
  reserve([agb?30:-34,agb?-34:10,11.55,11.55],[agb?-31:33,agb?-32:33,10,7],
   [agb?14:7,agb?-23:-14,12.8,8.5],[spec.speaker[0]-13,spec.speaker[1],10,10]);
  if(agb)reserve([50,24,8,6],[-50,24,8,6]);
 }else if(sub){
  reserve([-77,-28.21,7.5,3.7]);
 }else{
  reserve([0,-40,11.3,11.5],[48.5,-39,15.2,11.5],[-3.84,-15.58,4,8.4],
   [-2,-29.54,7.4,4],[22,-29.56,16,4],[-2.7,-9,4,7.2],[1.1,-20,4,16]);
 }
 if(!gb)for(const {owner:id,x,y,width,angle} of boardSockets){
  if(id!==owner)continue;
  const along=Math.abs(Math.sin(angle))>.5;
  reserve([x,y,along?4.7:width+1.1,along?width+1.1:4.7]);
 }
 const inBoard=b=>corners(b).every(([x,y])=>within(region,x,y))&&
  !holes.some(([x,y,r])=>Math.hypot(Math.max(0,Math.abs(b.x-x)-b.w/2),Math.max(0,Math.abs(b.y-y)-b.h/2))<r+.18);
 const clear=b=>inBoard(b)&&!blocked.some(c=>overlaps(c,b));
 const counts={U:sub?200:0,C:sub?200:0,R:sub?200:0};
 function put(type,id,x,y,w,h,foot,pads){
  const prefix=type==="C"||type==="R"?type:"U";
  const ref=prefix+String(++counts[prefix]).padStart(2,"0");
  parts.push({type,id,ref,x,y,w,h,foot,pads});
  blocked.push(foot);
 }
 if(code==="hdh")for(const [id,x,y,w,h] of hdhPackages){
  const pads=[];
  const nx=Math.floor((w-.9)/.89),ny=Math.floor((h-.9)/.89);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   if(Math.min(i,j,nx-1-i,ny-1-j)>=3)continue;
   pads.push([x+(i-(nx-1)/2)*.89,y+(j-(ny-1)/2)*.89]);
  }
  put("bga",id,x,y,w,h,rect(x,y,w+.65,h+.65),pads);
 }
 function ic(id,x,y,w,h,n,four=false){
  const foot=rect(x,y,w+2.64,h+(four?2.64:.14));
  if(!clear(foot))throw Error("IC does not fit: "+code+" "+x+" "+y);
  const pads=[],pitch=Math.min(.62,(h-.8)/(n-1));
  for(let side=0;side<(four?4:2);side++){
   const dx=[1,-1,0,0][side],dy=[0,0,1,-1][side];
   for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*pitch;
    pads.push([x+dx*(w/2+.92)+dy*u,y+dy*(h/2+.92)+dx*u,dx,dy]);
   }
  }
  put("lead",id,x,y,w,h,foot,pads);
 }
 if(gb)for(const [id,x,y,w,h] of spec.groups)
  ic(id,x,y,w,h,Math.floor(h/.62)-2,id==="soc");
 else for(const [x,y,r=1.88] of sub?[[-85,-11,3.15],[-78,-23.4],[-92,-21.6]]:
  [[82,9],[91,9],[62,21],[60.1,-34],[3.3,-7],[21.35,-24.3],[29.5,-36],[73,19],[87.4,23]])
   ic(owner,x,y,r*2,r*2,6);
 for(const [x,y,n,vertical] of arrays[code]){
  for(let i=0;i<n;i++){
   const dx=+!!vertical,dy=1-dx;
   const X=x+dy*i*(gb?1.89:1.64),Y=y+dx*i*1.64;
   const w=gb?.93:dx?1.74:.86,h=gb?2.19:dx?.86:1.74;
   const foot=rect(X,Y,w+dx*.53,h+dy*.53);
   if(!clear(foot))continue;
   const distance=(dx?w:h)*.436;
   const pads=[-1,1].map(s=>[X+dx*s*distance,Y+dy*s*distance,dx*s,dy*s]);
   put(i%(gb?3:4)?"C":"R",owner,X,Y,w,h,foot,pads);
  }
 }
 const xs=region.map(([x])=>x),ys=region.map(([,y])=>y);
 const left=Math.floor(Math.min(...xs))-1,bottom=Math.floor(Math.min(...ys))-1;
 const right=Math.ceil(Math.max(...xs))+1,top=Math.ceil(Math.max(...ys))+1;
 return {code,region,face,holes,parts,blocked,left,right,bottom,top};
}
