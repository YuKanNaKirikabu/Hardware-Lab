// Deltas are expressed in CSS pixels. A drag inside a screw head can also be
// linear for a mouse with limited travel. Circular input unwraps at ±π.
export function motionFor(action,start,center,axis){
 const screw=action.kind==="screw",sign=action.op==="loosen"?-1:1;
 const travel=Math.max(1,Math.hypot(axis.x,axis.y));
 const angle=p=>Math.atan2(p.y-center.y,p.x-center.x);
 let prev=start;
 const linear=Math.hypot(start.x-center.x,start.y-center.y)<14;
 return point=>{
  const dx=point.x-prev.x,dy=point.y-prev.y;
  let amount;
  if(screw){
   const delta=angle(point)-angle(prev);
   const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
   // Input gain is intentionally larger than one. The illustrated thread
   // uses its own pitch and is not a measurement of required turns or torque.
   const turns=Math.max(.56,action.length/5);
   amount=sign*(linear?dx/155:arc/(2*Math.PI))/turns;
  }else{
   amount=(dx*axis.x+dy*axis.y)/(travel*Math.max(38,travel));
  }
  prev=point;
  return amount;
 };
}
