import {T,TAU,add} from "./core.mjs";

export function curves(start,...steps){
 const shape=new T.Shape();shape.moveTo(...start);
 for(const args of steps){
  if(args.length===6)shape.bezierCurveTo(...args);
  else if(args.length===4)shape.quadraticCurveTo(...args);
  else shape.lineTo(...args);
 }
 shape.closePath();return shape;
}

// Smooth loft with an elliptical or a rounded rectangular section per station.
// Stations describe [y, x, z, radiusX, radiusZ] from the bottom to the top.
export function loft(o,m,stations,power=1,segments=40){
 const g=new T.BufferGeometry(),pos=[],uv=[],idx=[];
 const curves=stations[0].map((_,k)=>new T.SplineCurve(stations.map((row,j)=>new T.Vector2(j,row[k]))));
 const shape=t=>Math.sign(t)*Math.pow(Math.abs(t),power), rows=(stations.length-1)*4;
 for(let j=0;j<=rows;j++){
  const [y,x,z,w,d]=curves.map(c=>c.getPoint(j/rows).y);
  for(let i=0;i<segments;i++){
   const a=TAU*i/segments,X=x+Math.max(w,.001)*shape(Math.cos(a)),Z=z+Math.max(d,.001)*shape(Math.sin(a));
   pos.push(X,y,Z);uv.push((X+Z)*.064,y*.064);
   if(j===rows)continue;
   const k=j*segments+i,q=j*segments+(i+1)%segments;
   idx.push(k,k+segments,q,q,k+segments,q+segments);
  }
 }
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();add(o,m,g,0,0,0);
}
