// Curved moulds. Dimensions and all outline samples are in millimetres.
import {T,add,TAU} from "./core.mjs";

const dist2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
export const circle=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>
 [x+r*Math.cos(TAU*i/n),y+r*Math.sin(TAU*i/n)]);

function ccw(loop){
 const p=loop.slice();
 if(dist2(p[0],p.at(-1))<.000001)p.pop();
 const area=p.reduce((a,[x,y],i)=>a+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0);
 if(area<0)p.reverse();
 return p;
}
export function sample(path,pitch=1.3){
 const n=Math.max(16,Math.ceil(path.getLength()/pitch));
 return ccw(path.getSpacedPoints(n).map(p=>p.toArray()));
}
export function inset(loop,r){
 return loop.map(([x,y],i)=>{
  const a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length];
  const dx=b[0]-a[0],dy=b[1]-a[1],s=r/Math.hypot(dx,dy);
  return [x-s*dy,y+s*dx];
 });
}
function inside(x,y,loop){
 let hit=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const a=loop[i],b=loop[j];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }
 return hit;
}
export function edgeDistance(loop){
 const edges=loop.map(([x,y],i)=>{
  const p=loop[(i+1)%loop.length],dx=p[0]-x,dy=p[1]-y;
  return {x,y,dx,dy,k:1/(dx*dx+dy*dy)};
 });
 return (x,y)=>{
  let min=Infinity;
  for(let i=0;i<edges.length;i++){
   const e=edges[i],u=x-e.x,v=y-e.y,t=Math.max(0,Math.min(1,(u*e.dx+v*e.dy)*e.k));
   const a=u-t*e.dx,b=v-t*e.dy;
   min=Math.min(min,a*a+b*b);
  }
  return Math.sqrt(min);
 };
}

// Sorted incremental Delaunay triangulation. Seeding the perimeter more densely
// than the interior keeps circular apertures round on the double-curved skin.
function tessellate(border,cutouts,pitch){
 const loops=[border,...cutouts],p=loops.flat();
 const a=Math.min(...border.map(v=>v[0])),b=Math.max(...border.map(v=>v[0])),
       c=Math.min(...border.map(v=>v[1])),d=Math.max(...border.map(v=>v[1]));
 const within=(x,y)=>inside(x,y,border)&&!cutouts.some(q=>inside(x,y,q));
 const clearance=edgeDistance(border),voids=cutouts.map(edgeDistance);
 for(let y=c+.53*pitch,j=0;y<d;y+=pitch*.866,j++){
  for(let x=a+pitch*(.25+.5*(j%2));x<b;x+=pitch){
   if(within(x,y)&&clearance(x,y)>pitch*.69&&!voids.some(fn=>fn(x,y)<pitch*.6))p.push([x,y]);
  }
 }
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const start=p.length,len=Math.max(b-a,d-c)*12;
 p.push([a-len,c-len],[b+len,c-len],[a,d+len]);
 const live=[],out=[];
 function insert(i,j,k){
  const [x,y]=p[i],u=p[j][0]-x,v=p[j][1]-y,s=p[k][0]-x,t=p[k][1]-y;
  const det=2*(u*t-v*s);
  if(Math.abs(det)<1e-8)return;
  const f=u*u+v*v,g=s*s+t*t,dx=(t*f-v*g)/det,dy=(u*g-s*f)/det;
  live.push({i,j,k,x:x+dx,y:y+dy,r:dx*dx+dy*dy});
 }
 function finish({i,j,k}){
  if(Math.max(i,j,k)>=start)return;
  const A=p[i],B=p[j],C=p[k];
  if(!within((A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3))return;
  if((B[0]-A[0])*(C[1]-A[1])<(C[0]-A[0])*(B[1]-A[1]))out.push(i,k,j);
  else out.push(i,j,k);
 }
 insert(start,start+1,start+2);
 const edges=new Map();
 function edge(i,j){
  const key=Math.min(i,j)*(start+3)+Math.max(i,j);
  if(!edges.delete(key))edges.set(key,[i,j]);
 }
 for(let n=0;n<start;n++){
  const [x,y]=p[n];edges.clear();
  for(let i=live.length-1;i>=0;i--){
   const tr=live[i],dx=x-tr.x,dy=y-tr.y;
   if(dx>0&&dx*dx>tr.r+1e-7)finish(tr);
   else if(dx*dx+dy*dy<=tr.r+1e-7){edge(tr.i,tr.j);edge(tr.j,tr.k);edge(tr.k,tr.i)}
   else continue;
   live[i]=live.at(-1);live.pop();
  }
  for(const [i,j] of edges.values())insert(i,j,n);
 }
 live.forEach(finish);p.length=start;
 return [p,out];
}
export function surface(o,m,points,triangles,reverse=false,uv=([x,y])=>[x/12,-y/12],normals=null){
 const geom=new T.BufferGeometry();
 geom.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
 geom.setAttribute("uv",new T.Float32BufferAttribute(points.flatMap(uv),2));
 if(reverse)for(let i=0;i<triangles.length;i+=3){
  const temp=triangles[i];triangles[i]=triangles[i+1];triangles[i+1]=temp;
 }
 geom.setIndex(triangles);
 if(normals)geom.setAttribute("normal",new T.Float32BufferAttribute(normals.flat(),3));
 else geom.computeVertexNormals();
 add(o,m,geom,0,0,0);
}
export function skin(o,m,outline,height,{holes=[],pitch=1.7,back=false,uv,normal}={}){
 const [p,t]=tessellate(outline,holes,pitch);
 surface(o,m,p.map(([x,y])=>[x,y,height(x,y)]),t,back,uv,normal&&p.map(([x,y])=>normal(x,y)));
}
// Join equal-length counterclockwise contours, lower plane to upper plane.
export function join(o,m,rows,reverse=false,uv,normals,closed=true){
 const n=rows[0].length,idx=[];
 for(let j=1;j<rows.length;j++)for(let i=0;i<(closed?n:n-1);i++){
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
  idx.push(a,b,b+n,a,b+n,a+n);
 }
 surface(o,m,rows.flat(),idx,reverse,uv,normals?.flat());
}
export const at=(loop,fn)=>loop.map(([x,y])=>[x,y,fn(x,y)]);
export function normalAt(height,x,y,s=1){
 const a=height(x-.05,y)-height(x+.05,y),b=height(x,y-.05)-height(x,y+.05),r=s/Math.hypot(a,b,.1);
 return [a*r,b*r,.1*r];
}
