// Sample the exported mesh through the centre of every pad. Checking just
// the bounding box of a batch would miss a single floating or shifted pin.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makePlan} from "../static/board-plan.js";
import {within} from "../static/pcb-layout.js";

function surfaces(filename){
 const buf=readFileSync(new URL("../static/assets/models/"+filename+".glb",import.meta.url));
 const end=20+buf.readUInt32LE(12);
 const g=JSON.parse(buf.toString("utf8",20,end));
 const array=(index,n)=>{
  const a=g.accessors[index],v=g.bufferViews[a.bufferView];
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(buf.buffer,buf.byteOffset+end+8+v.byteOffset+(a.byteOffset||0),n*a.count);
 };
 const buckets=new Map(),key=(x,y)=>Math.floor(x)*1024+Math.floor(y);
 for(const node of g.nodes.filter(n=>n.extras&&["electronics","silicon"].includes(n.extras.role))){
  const mesh=g.meshes[g.nodes[node.children[0]].mesh];
  for(const p of mesh.primitives){
   const mat=g.materials[p.material].name;
   if(!/^(FR4|PCB \/|epoxy|solder mask|ceramic \/)/.test(mat))continue;
   const pos=array(p.attributes.POSITION,3),idx=array(p.indices,1);
   const v=i=>node.translation.map((t,j)=>(t+pos[3*idx[i]+j])*28);
   for(let i=0;i<idx.length;i+=3){
    const a=v(i),b=v(i+1),c=v(i+2);
    const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if(Math.abs(det)<1e-10)continue;
    const tri={a,b,c,det,layer:node.name+"/"+mat};
    for(let x=Math.floor(Math.min(a[0],b[0],c[0]));x<=Math.max(a[0],b[0],c[0]);x++){
     for(let y=Math.floor(Math.min(a[1],b[1],c[1]));y<=Math.max(a[1],b[1],c[1]);y++){
      const k=key(x,y);
      if(!buckets.has(k))buckets.set(k,[]);
      buckets.get(k).push(tri);
     }
    }
   }
  }
 }
 return (x,y,layer)=>{
  let min=Infinity,max=-Infinity;
  for(const {a,b,c,det,layer:id} of buckets.get(key(x,y))||[]){
   if(layer!==id)continue;
   const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;
   const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det;
   if(u< -1e-5||v< -1e-5||u+v>1.00001)continue;
   const z=u*a[2]+v*b[2]+(1-u-v)*c[2];
   min=Math.min(min,z);max=Math.max(max,z);
  }
  assert.ok(max>min,layer+" missing at "+x+", "+y);
  return [min,max];
 };
}

function check(code,cut){
 const {layout,refs,svg,at,owner}=makePlan(code,id=>id);
 const packages=[...refs.values()].filter(p=>p.type!=="zif");
 assert.equal(packages.length,layout.parts.length);
 assert.equal(svg().match(/data-ref=/g).length,refs.size);
 const blocked=layout.blocked.slice(0,-packages.length);
 let total=0;
 for(const p of packages){
  const a=p.foot;
  assert.equal(at(p.id,p)?.ref,p.ref);
  for(const b of blocked)assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2+.12||
    Math.abs(a.y-b.y)>=(a.h+b.h)/2+.12,code+" collision at "+p.ref);
  blocked.push(a);
  for(const [x,y,dx,dy] of p.pads){
   total++;
   const stamp=code+" "+p.ref+" ("+x+", "+y+")";
   assert.ok(within(layout.region,x,y),stamp);
   function stack(u,v,...layers){
    const spans=layers.map(key=>cut(u,v,key));
    for(let i=1;i<spans.length;i++){
     const [lo,hi]=spans[i-1],[next,end]=spans[i];
     assert.ok(lo<=end+.0001&&next<=hi+.0001,stamp+" gap "+layers[i-1]+" / "+layers[i]);
    }
    return spans[0][0];
   }
   const board=owner+(code==="sub"?"/FR4 / auxiliary":"/FR4"),land=owner+"/PCB / land";
   const lead=p.id+"/PCB / lead",terminal=p.id+"/PCB / "+(p.type==="lead"?"lead":"cap");
   const contacts=p.type==="bga"?[p.id+"/PCB / ball",p.id+"/solder mask"]:[p.id+"/PCB / fillet",terminal];
   assert.ok(Math.abs(stack(x,y,board,land,...contacts)-layout.face)<.0001,stamp);
   if(p.type==="lead")stack(x-dx,y-dy,lead,p.id+(owner===p.id?"/epoxy / small IC":"/epoxy"));
   else if(p.type!=="bga")stack(x,y,terminal,owner+"/ceramic / "+(p.type==="R"?"resistor":"MLCC"));
  }
 }
 return total;
}
const lite=surfaces("nintendo-switch-lite-hdh");
assert.equal(check("hdh",lite),1298);
assert.equal(check("sub",lite),208);
assert.equal(check("agb",surfaces("game-boy-advance-agb")),440);
assert.equal(check("cgb",surfaces("game-boy-color-cgb")),456);
