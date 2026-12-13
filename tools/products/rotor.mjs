import {T,add,PI,TAU,disk,turn,torus,black,dark,steel} from "./core.mjs";

// A pitched impeller. Each blade has two cambered surfaces plus its thin rim.
export function rotor(o,x,y,z,r,n=9,m=black,cap=dark){
 const vertices=[],faces=[],uv=[],R=9,C=7;
 for(const side of [-1,1])for(let a=0;a<=R;a++)for(let b=0;b<=C;b++){
  const u=a/R,v=b/C,rad=.35+.636*u-.12*u**6*(v-.52)**2;
  const angle=(v-.5)*TAU/n*(1.34-.50*u)+.62*u**1.7;
  vertices.push(Math.cos(angle)*rad,Math.sin(angle)*rad,(.47-v)*(.33-.13*u)+Math.sin(PI*v)*.052+side*.012);
  uv.push(u,v);
 }
 const half=(R+1)*(C+1);
 const quad=(a,b,c,d)=>faces.push(a,b,d,b,c,d);
 for(let a=0;a<R;a++)for(let b=0;b<C;b++){
  const i=a*(C+1)+b,j=i+C+1;
  quad(i,i+1,j+1,j);quad(i+half,j+half,j+1+half,i+1+half);
 }
 const rim=(i,j)=>quad(i,j,j+half,i+half);
 for(let a=0;a<R;a++){
  const i=a*(C+1);rim(i,i+C+1);rim(i+C*2+1,i+C);
 }
 for(let b=0;b<C;b++){rim(half-C-1+b,half-C+b);rim(b+1,b)}
 const blade=new T.BufferGeometry();
 blade.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
 blade.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 blade.setIndex(faces);blade.computeVertexNormals();
 for(let i=0;i<n;i++)add(o,m,blade,x,y,z,[0,0,i*TAU/n],[r,r,r]);
 turn(o,m,x,y,z,[[0,-.17*r],[.37*r,-.17*r],[.373*r,.158*r],[.36*r,.189*r],[.32*r,.2*r],[0,.2*r]],64);
 disk(o,cap,x,y,z+.202*r,.313*r,.016*r,"z",56);
 torus(o,steel,x,y,z+.21*r,.292*r,.006*r);
}
