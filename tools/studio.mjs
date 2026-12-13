// Orthographic, depth-tested product views for the catalogue. No browser/GPU required.
import * as T from "../static/vendor/three/three.module.min.js";
import fs from "node:fs";
import path from "node:path";
import {materials,parts} from "./mesh-kit.mjs";
const W=1920,H=1200,N=W*H;
const srgb=Float32Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(
   new T.Color(i/255,i/255,i/255),T.SRGBColorSpace).r);
const gamma=Uint8Array.from({length:4096},(_,i)=>Math.min(255,Math.round(255*Math.pow(i/4095,1/2.2))));
function film(v){return gamma[Math.min(4095,Math.round(4095*Math.max(0,v>.81?.81+.19*(1-Math.exp((.81-v)/.19)):v)))]}
export function preview(mode,options={}){
  const front=!mode||mode.startsWith("-finish-"),exploded=mode==="-parts";
  const rgba=Buffer.alloc(4*N),depth=new Float32Array(N).fill(-1e5);
  const stack=[],bounds=new T.Box3(),q=new T.Vector3(),v=new T.Vector3();
  const camera=new T.Vector3(...(options.camera||(front?[.33,.47,1]:exploded?[1.15,.62,-1]:[.02,.18,-1])));
  const pose=new T.Matrix4().lookAt(camera,new T.Vector3(),new T.Vector3(0,1,0)).invert();
  pose.premultiply(new T.Matrix4().makeRotationZ(options.roll??(front?-.115:exploded?.03:.039)));
  for(const o of parts.values()){
    if(!front&&["cover","shield"].includes(o.role))continue;
    for(const [name,b] of o.batches){
      const ps=new Float32Array(b.pos.length),normals=new Float32Array(b.normal.length);
      for(let i=0;i<ps.length;i+=3){
        q.fromArray(b.pos,i);
        if(exploded){
          const owner=parts.get(o.parent)||o;
          q.x+=owner.dx||0;q.y+=owner.dy||0;q.z+=owner.z*.94;
        }
        q.applyMatrix4(pose).toArray(ps,i);bounds.expandByPoint(q);
        v.fromArray(b.normal,i).transformDirection(pose).toArray(normals,i);
      }
      stack.push({ps,normals,uv:b.uv,idx:b.idx,m:materials.get(name)});
    }
  }
  const extent=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const scale=Math.min(W*.923/extent.x,H*.938/extent.y);
  const detailed=stack.some(b=>b.m.reliefTexture);
  const surface=detailed?new Float32Array(N*3):null;
  for(const {ps,normals,uv,idx,m} of stack){
    for(let i=0;i<ps.length;i+=3){
      ps[i]=(ps[i]-center.x)*scale+W*.5;ps[i+1]=(center.y-ps[i+1])*scale+H*.5;
    }
    const {w,h,pixels}=m.texture,{metallic:metal,roughness:r}=m;
    for(let k=0;k<idx.length;k+=3){
      const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3,ia=idx[k]*2,ib=idx[k+1]*2,ic=idx[k+2]*2;
      const ax=ps[a],ay=ps[a+1],bx=ps[b],by=ps[b+1],cx=ps[c],cy=ps[c+1];
      const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(area>=-1e-6)continue;
      const du=(by-cy)/area,dv=(cy-ay)/area;
      // Triangle tangent frame in view space, including mirrored UV islands.
      const relief=m.reliefTexture;
      let tx,ty,tz,btx,bty,btz,valid=false;
      if(relief){
        const u1=uv[ib]-uv[ia],u2=uv[ic]-uv[ia],v1=uv[ib+1]-uv[ia+1],v2=uv[ic+1]-uv[ia+1];
        const sign=Math.sign(u1*v2-u2*v1);
        const z1=(ps[b+2]-ps[a+2])*scale,z2=(ps[c+2]-ps[a+2])*scale;
        tx=(bx-ax)*v2-(cx-ax)*v1;ty=(ay-by)*v2-(ay-cy)*v1;tz=z1*v2-z2*v1;
        btx=(cx-ax)*u1-(bx-ax)*u2;bty=(ay-cy)*u1-(ay-by)*u2;btz=z2*u1-z1*u2;
        const tLen=Math.hypot(tx,ty,tz),bLen=Math.hypot(btx,bty,btz);
        if(sign&&tLen>1e-7&&bLen>1e-7){
          const a=sign*(m.normalScale??1)/(127*tLen),b=sign*(m.normalScale??1)/(127*bLen);
          tx*=a;ty*=a;tz*=a;btx*=b;bty*=b;btz*=b;valid=true;
        }
      }
      const xmin=Math.max(0,Math.floor(Math.min(ax,bx,cx))),xmax=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)));
      const ymin=Math.max(0,Math.floor(Math.min(ay,by,cy))),ymax=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
      for(let y=ymin;y<=ymax;y++){
        let u=du*(xmin+.5-cx)+(cx-bx)*(y+.5-cy)/area;
        let v=dv*(xmin+.5-cx)+(ax-cx)*(y+.5-cy)/area;
        for(let x=xmin;x<=xmax;x++,u+=du,v+=dv){
          const l=1-u-v;
          if(u<-.00001||v<-.00001||l<-.00001)continue;
          const i=y*W+x,z=u*ps[a+2]+v*ps[b+2]+l*ps[c+2];
          if(z<=depth[i])continue;
          let nx=u*normals[a]+v*normals[b]+l*normals[c],ny=u*normals[a+1]+v*normals[b+1]+l*normals[c+1];
          let nz=u*normals[a+2]+v*normals[b+2]+l*normals[c+2];
          const U=u*uv[ia]+v*uv[ib]+l*uv[ic], V=u*uv[ia+1]+v*uv[ib+1]+l*uv[ic+1];
          const ci=(Math.floor((V-Math.floor(V))*h)*w+Math.floor((U-Math.floor(U))*w))*3;
          if(m.map==="legend"&&pixels[ci]<107)continue;
          depth[i]=z;
          if(surface){
            surface[3*i]=nx;surface[3*i+1]=ny;surface[3*i+2]=nz;
            if(valid){
              const j=3*(Math.floor((U-Math.floor(U))*relief.w)+Math.floor((V-Math.floor(V))*relief.h)*relief.w);
              const s=relief.pixels[j]-128,t=relief.pixels[j+1]-128;
              nx+=tx*s+btx*t;ny+=ty*s+bty*t;nz+=tz*s+btz*t;
            }
            const inv=1/Math.sqrt(Math.max(1e-8,nx*nx+ny*ny+nz*nz));
            nx*=inv;ny*=inv;nz*=inv;
          }
          const sun=Math.max(0,-nx*.54+ny*.56+nz*.63);
          const fill=Math.max(0,nx*.8+ny*.17+nz*.36);
          const bright=.21+.15*ny+.24*fill+.91*sun;
          const fresnel=Math.pow(1-Math.min(1,Math.abs(nz)),4);
          const highlight=Math.pow(Math.max(0,-.25*nx+.29*ny+.919*nz),10/(r*r+.055));
          const strip=Math.exp(-Math.pow((ny-.071*nx-.358)/(r*.195+.035),2));
          const reflection=.21+Math.abs(ny)*.38+Math.abs(nx)*.23+strip*.94+highlight*1.6;
          const spec=(.023+fresnel*.14)*(strip+highlight*4+.24*fill)*(1-r*.72)
            +(m.coat||0)*(.038*strip+.19*highlight+.045*fresnel);
          const glare=Math.exp(-Math.pow((x+y*.52-W*.345)/W,2)/.019);
          const display=m.map==="display"||m.map==="touch",glass=display||m.name==="glass";
          const glareAmount=glass?(.013+.053*glare):0;
          const intensity=display?1.06:bright*(1-metal)+reflection*metal+(m.glow||0);
          rgba[4*i]=film(m.color.r*srgb[pixels[ci]]*intensity+spec+glareAmount*.84);
          rgba[4*i+1]=film(m.color.g*srgb[pixels[ci+1]]*intensity+spec+glareAmount);
          rgba[4*i+2]=film(m.color.b*srgb[pixels[ci+2]]*intensity+spec+glareAmount*1.15);
          rgba[4*i+3]=255;
        }
      }
    }
  }
  // Small-scale ambient occlusion and a soft contact shadow in view space.
  const samples=[];
  if(surface)for(let k=0;k<44;k++){
    const a=2.39996323*k,r=2+38*((k+.5)/44)**1.5,dx=Math.round(Math.cos(a)*r),dy=Math.round(Math.sin(a)*r);
    samples.push({dx,dy,delta:dy*W+dx,d2:dx*dx+dy*dy});
  }
  for(let i=0;i<N;i++){
    if(depth[i]<-1e4)continue;
    let occlusion=0;
    if(surface){
      // Reject neighbours that lie on the same local tangent. A depth
      // threshold alone incorrectly darkens sloped handles in broad bands.
      const nx=surface[i*3],ny=surface[i*3+1],nz=surface[i*3+2];
      for(const {dx,dy,delta,d2} of samples){
        const dz=(depth[i+delta]-depth[i])*scale;
        if(!Number.isFinite(dz)||Math.abs(dz)>72)continue;
        const d=Math.sqrt(d2+dz*dz);
        const facing=(nx*dx-ny*dy+nz*dz)/d;
        if(facing>.052)occlusion+=(facing-.052)*(1-d/94)*.034;
      }
      const factor=Math.max(.42,1-occlusion);
      for(let c=0;c<3;c++)rgba[4*i+c]*=factor;
      continue;
    }
    for(const r of [2,6,14,27]){
      for(const delta of [r,-r,r*W,-r*W,(W+1)*r,(1-W)*r,(W-1)*r,-(1+W)*r]){
        const dz=(depth[i+delta]-depth[i])*scale;
        if(dz>r*.38&&dz<5*scale+r*.8)occlusion+=.018;
      }
    }
    for(const r of [3,9,16,24,34]){
      const dz=(depth[i-r*W-r]-depth[i])*scale;
      if(dz>r*.8&&dz<r*3+12)occlusion+=.058;
    }
    const factor=Math.max(.44,1-occlusion);
    for(let c=0;c<3;c++)rgba[4*i+c]*=factor;
  }
  fs.writeFileSync(path.join(process.argv[2],"view"+mode+".rgba"),rgba);
}
