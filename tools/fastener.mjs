import * as T from "../static/vendor/three/three.module.min.js";
import {drivePath} from "../static/service-map.js";
import {parts,mat,disk,add} from "./mesh-kit.mjs";
const PI=Math.PI;
export function fastener(s,dark){
  const o=parts.get(s.owner);
  const finish=mat(s.key,s.tool.startsWith("y")?"#646c73":"#d6d9d9",.25,.84);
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
