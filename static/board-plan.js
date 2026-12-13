import {esc} from "./common.js";
import {boardSockets} from "./service-map.js";
import {boardLayout,hdhPackages} from "./pcb-layout.js";
import {gameBoyLayout} from "./gameboy-layout.js";

const kinds={lead:"Микросхема",bga:"Микросхема",R:"Резистор",C:"Конденсатор"};
export const notes={
 zif:"В этой тренировке четыре действия. Откройте тёмный фиксатор, выньте шлейф, вставьте его обратно и опустите фиксатор. Тяните за детали в 3D или нажимайте на них. Клавиша Enter выполняет шаг, когда в фокусе модель.",
 lead:"Выводы выходят из боковых граней корпуса, изгибаются и ложатся на площадки. Поверните модель, чтобы рассмотреть припой у основания и на концах выводов.",
 bga:"Контакты находятся снизу. Шарики припоя соединяют подложку микросхемы с платой. Нажмите «Площадки», чтобы рассмотреть их расположение под корпусом.",
 R:"Резистор ограничивает ток. На модели видны тёмный корпус и два металлизированных торца. Припой соединяет каждый торец с отдельной площадкой.",
 C:"Это керамический конденсатор. Он накапливает электрический заряд. Поверните плату и сравните светлую керамику в центре с металлическими выводами по краям."
};
const connectorPads=[["usb",0,-41.24,10.8,8.65,"USB"],["microSD",48.5,-38.9,14.65,10.32,"SD"]];
const round=v=>Math.round(v*1000)/1000;

export function makePlan(code,name){
 const layout=boardLayout(code),sub=code==="sub",hdh=code==="hdh";
 const owner=sub?"daughter":"board";
 const spec=sub?[]:hdh?[...hdhPackages,...connectorPads]:gameBoyLayout(code).pads;
 const extras=spec.slice(hdh?hdhPackages.length:3);
 const refs=new Map();
 for(const p of layout.parts){
  const major=p.id!==owner;
  const label=major?spec.find(([id])=>id===p.id)[5]:"";
  refs.set(p.ref,{...p,major,label,title:p.ref+" · "+(major?name(p.id):kinds[p.type])});
 }
 const sockets=code==="hdh"||sub?boardSockets.filter(s=>s.owner===owner):[];
 for(const s of sockets){
  const sideways=Math.abs(Math.sin(s.angle))>.5;
  const w=sideways?3.2:s.width+.48,h=sideways?s.width+.48:3.2;
  refs.set(s.ref,{...s,id:owner,type:"zif",w,h,foot:{x:s.x,y:s.y,w,h},title:s.ref+" · "+s.label});
 }
 const ids=new Set([owner,...spec.map(([id])=>id)]);
 function at(id,{x,y},socket){
  if(socket)return [...refs.values()].find(p=>p.key===socket);
  for(const p of refs.values()){
   const b=p.foot;
   if(p.id===id&&Math.abs(b.x-x)<=b.w/2&&Math.abs(b.y-y)<=b.h/2)return p;
  }
 }
 // The camera is behind the device, so both axes are inverted in SVG.
 function svg(){
  const view=sub?"68 -31 34 66":hdh?"-100 -42 112 90":code==="agb"?"-74 -44 148 88":"-44 -63 88 128";
  const path=layout.region.map(([x,y])=>[-x,-y].join(",")).join(" ");
  let s='<svg viewBox="'+view+'" role="group" aria-label="'+esc(name(owner))+' со стороны крышки">'+
   '<polygon points="'+path+'" data-chip="'+owner+'" fill="#d0e0d9" stroke="#497065" stroke-width=".38"/>';
  for(const [x,y,r] of layout.holes){
   s+='<circle pointer-events="none" cx="'+(-x)+'" cy="'+(-y)+'" r="'+(r-.34)+'" fill="#eef0ec" stroke="'+(r>4?"#497065":"#bc904a")+'" stroke-width=".66"/>';
  }
  function item(id,x,y,w,h,label,p){
   const chip=!p||p.major,title=p?.title||name(id);
   const attrs=(p?' data-ref="'+p.ref+'"':'')+(chip?' tabindex="0" role="button" aria-label="'+esc(title)+'" data-chip="'+id+'"':'');
   s+='<g transform="translate('+round(-x)+' '+round(-y)+')"'+attrs+'><title>'+esc(title)+'</title>';
   if(p?.type==="lead"){
    for(const [u,v,dx,dy] of p.pads){
     s+='<path stroke="#b37c43" stroke-width=".36" d="M'+round(x-u+dx*.94)+' '+round(y-v+dy*.94)+'l'+round(-dx*1.35)+' '+round(-dy*1.35)+'"/>';
    }
   }
   if(chip){
    s+='<rect class="package" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="'+(id==="speaker"?9:.52)+'" fill="#27423f" stroke="#f3f5ef" stroke-width=".25"/>'+
     '<text fill="white" text-anchor="middle" y=".72" font-size="'+(id==="soc"?3:2)+'">'+label+'</text>';
   }else{
    const passive=p.type!=="lead";
    s+='<rect class="package" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx=".1" fill="'+(p.type==="C"?"#b58a54":"#38514e")+'"/>';
    if(passive)for(const [u,v,dx] of p.pads){
     s+='<path stroke="#849591" stroke-width="'+(dx?h:w)+'" d="M'+round(x-u-(dx?.26:0))+' '+round(y-v-(dx?0:.26))+(dx?"h":"v")+'.52"/>';
    }
    else s+='<circle cx="'+(w/2-.6)+'" cy="'+(h/2-.6)+'" r=".24" fill="#a2b9ad"/>';
    s+='<rect x="'+(-p.foot.w/2)+'" y="'+(-p.foot.h/2)+'" width="'+p.foot.w+'" height="'+p.foot.h+'" fill="transparent"/>';
   }
   s+='</g>';
  }
  for(const p of refs.values()){
   if(p.type!=="zif"){item(p.id,p.x,p.y,p.w,p.h,p.label,p);continue}
   const half=p.width/2;
   s+='<g data-ref="'+p.ref+'" transform="translate('+(-p.x)+' '+(-p.y)+') rotate('+(p.angle*180/Math.PI)+')"><title>'+esc(p.title)+'</title>'+
    '<rect x="'+(-half+.34)+'" y="0" width="'+(p.width-.68)+'" height="'+Math.min(3.35,p.length)+'" fill="#d28742"/>'+
    '<rect class="package" x="'+(-half)+'" y="-1.56" width="'+p.width+'" height="2.64" rx=".26" fill="#fffdf3" stroke="#69847c" stroke-width=".19"/>'+
    '<rect x="'+(-half+.26)+'" y="-.36" width="'+(p.width-.52)+'" height="1.1" rx=".14" fill="#3c354c"/></g>';
  }
  for(const row of extras)item(...row);
  return s+'<rect class="pcb-target" pointer-events="none" visibility="hidden" rx=".36" fill="none" stroke="#8731d1" stroke-width=".45"/></svg>';
 }
 return {owner,layout,refs,ids,at,svg};
}
