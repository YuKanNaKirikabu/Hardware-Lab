import {$,$$,esc,option,icon,modesLink} from "./common.js";
import {gameBoyLayout} from "./gameboy-layout.js";
import {handhelds} from "./service-map.js";
import {modelKind} from "./practice.js";
import {makeViewer} from "./viewer.js";

// Centres and footprints in millimetres, in the same frame as tools/lite.mjs.
// Copper fan-out is an illustration, not a reconstruction of board traces.
const footprints=[
 ["soc",40,3.8,18,18,"Tegra"],["ram",55.89,10.36,9.6,14.4,"RAM"],["ram",55.89,-5.27,9.6,14.46,"RAM"],
 ["flash",38.77,-21.5,12.7,16.9,"eMMC"],["pmic",14.75,-17,9.1,9.1,"PMIC"],["codec",56.12,-26.44,6.8,6.8,"DAC"],
 ["radio",15.6,-31.92,8.5,9.7,"RF"],["usb",0,-41,10,7,"USB"],["microSD",48.5,-39,14,7,"SD"]
];
const ink={"Питание":"#d78b41","Данные":"#5092b6","Сигнал":"#9173d1","Механика":"#58ad94","Тепло":"#e97751","Воздух":"#60bcc6"};
function plan(board,chosen,related){
 const outline="M108 83H35V74H30V60H25.1V43.69H5V60H3V14H29V3H75V39H108Z";
 const tint=(id)=>id===chosen?"active":related.has(id)?"linked":"";
 let svg='<svg viewBox="0 0 112 89" role="group" aria-label="Топология основной платы, вид сзади"><defs>'+
  '<clipPath id="outline"><path d="'+outline+'"/></clipPath><pattern id="grid" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3V0H3" fill="none" stroke="#799691" stroke-width=".08"/></pattern></defs>'+
  '<rect width="112" height="89" fill="#eef0ec"/><rect width="112" height="89" fill="url(#grid)"/>'+
  '<path data-chip="board" class="'+tint("board")+'" d="'+outline+'" fill="#d0e0d9" stroke="#497065" stroke-width=".35"/>'+
  '<g clip-path="url(#outline)" pointer-events="none" fill="none">';
 for(let i=0;i<66;i++){
  const x=2+i*1.63,y=8+(i*19)%72,dx=i%3?7:-6;
  svg+='<path stroke="'+(i%3?"#317d9466":"#c8794670")+'" stroke-width=".21" d="M'+x+' '+y+'v-3.1l'+dx+' -6H'+(28+i%27)+'l3 3v'+(5+i%13)+'"/>';
  svg+='<circle cx="'+x+'" cy="'+y+'" r=".35" stroke="#4b8c83" stroke-width=".2"/>';
 }
 for(const [x,y,n,v] of [[27.7,-13,15,1],[29.6,-11.2,11],[32.5,-8.84,10],[25,-34.9,22],[28,-31.65,14],[23.41,-28,9,1],[5,-26,10,1],[9,-24,8],[9,-10,10],[6,-6.84,13],[6,-4.41,12],[48,-29,9,1],[62,-15,17,1],[71,-3,3],[71,1,13],[71,4,13],[78,11,10],[78,15.1,10],[78,19,10],[69,-11,4],[53,-18.54,7],[32,15.5,9],[31,18,10]]){
  svg+='<g transform="translate('+(100-x)+' '+(42-y)+') rotate('+(v?90:0)+')">';
  for(let i=0;i<n;i++)svg+='<rect x="'+(-1.64*i-.4)+'" y="-.9" width=".86" height="1.8" fill="#c38b54"/><path stroke="#5d716e" stroke-width=".87" d="M'+(-1.64*i)+' -.42v.84"/>';
  svg+='</g>';
 }
 for(const [x,y] of [[65,-22],[27,-22],[-4,-22],[93,24],[67,34],[28,35],[0,-36]])
  svg+='<circle cx="'+(100-x)+'" cy="'+(42-y)+'" r="1.64" fill="#f3f5ef" stroke="#c7923b" stroke-width=".8"/>';
 svg+='</g>';
 for(const [id,x,y,w,h,label] of footprints){
  const name=board.parts.find(p=>p.id===id)?.name;
  svg+='<g transform="translate('+(100-x)+' '+(42-y)+')" tabindex="0" role="button" aria-label="'+esc(name)+'" data-chip="'+id+'" class="'+tint(id)+'"><title>'+esc(name)+'</title>';
  for(const s of [-1,1])for(let i=1;i<Math.floor(w);i++)
   svg+='<rect x="'+(i-w/2-.2)+'" y="'+(s*h/2-.74)+'" width=".42" height="1.48" fill="#ba773b"/>';
  svg+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx=".48" fill="#27423f" stroke="#e8f4eb" stroke-width=".3"/>'+
    '<circle cx="'+(-w/2+1)+'" cy="'+(-h/2+1)+'" r=".32" fill="#d3b680"/>'+
    '<text text-anchor="middle" y=".7" font-size="'+(id==="soc"?3:2)+'" fill="white">'+label+'</text></g>';
 }
 return svg+'<text x="79" y="11" fill="#354541" font-size="3.1">HDH-001</text><text x="79" y="15" font-size="2.2" fill="#58716e">MAIN PCB</text></svg>';
}

function gameBoyPlan(d,code,chosen,related){
 const {region,pads}=gameBoyLayout(code);
 const tint=id=>id===chosen?"active":related.has(id)?"linked":"";
 const bounds=code==="agb"?"-74 -44 148 88":"-44 -63 88 128";
 // Looking from the back reverses model X. SVG Y also points down the page.
 const path=region.map(([x,y])=>[-x,-y].join(",")).join(" ");
 let svg='<svg viewBox="'+bounds+'" role="group" aria-label="План платы '+code.toUpperCase()+' со стороны крышки">'+
  '<defs><pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4V0H4" fill="none" stroke="#799691" stroke-width=".08"/></pattern></defs>'+
  '<polygon points="'+path+'" data-chip="board" class="'+tint("board")+'" fill="#d0e0d9" stroke="#497065" stroke-width=".45"/>'+
  '<polygon points="'+path+'" pointer-events="none" fill="url(#grid)"/>';
 const [cpu,ram,power,slot,link,audio,spk,lcd]=pads;
 for(const [a,b,type,n] of [[cpu,ram,"Данные",5],[cpu,slot,"Данные",4],[cpu,lcd,"Данные",4],[power,cpu,"Питание",2],[cpu,link,"Сигнал",2],[audio,spk,"Сигнал",2]]){
  const stroke=ink[type];
  for(let i=0;i<n;i++){
   const k=i*.74,mid=-(a[2]+b[2])/2+k;
   svg+='<path pointer-events="none" fill="none" stroke="'+stroke+'" stroke-width=".33" d="M'+(-a[1]+k)+' '+(-a[2])+'V'+mid+'H'+(-b[1]+k)+'V'+(-b[2])+'"/>';
  }
 }
 for(const s of handhelds[code].screws.filter(s=>s.owner==="board")){
  svg+='<circle cx="'+(-s.x)+'" cy="'+(-s.y)+'" r="1.52" fill="#f3f5ef" stroke="#c7923b" stroke-width=".83"/>';
 }
 for(const [id,x,y,w,h,label] of pads){
  const name=d.parts.find(p=>p.id===id).name;
  svg+='<g transform="translate('+(-x)+' '+(-y)+')" tabindex="0" role="button" aria-label="'+esc(name)+'" data-chip="'+id+'" class="'+tint(id)+'"><title>'+esc(name)+'</title>';
  if(id!=="speaker")for(const side of [-1,1])for(let i=1;i<Math.floor(w);i++){
   svg+='<rect x="'+(i-w/2-.23)+'" y="'+(side*h/2-.83)+'" width=".46" height="1.66" fill="#ba773b"/>';
  }
  svg+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="'+(id==="speaker"?9:.7)+'" fill="#27423f" stroke="#e8f4eb" stroke-width=".3"/>'+
    '<text text-anchor="middle" y=".72" font-size="'+(id==="soc"?3:2)+'" fill="white">'+label+'</text></g>';
 }
 return svg+'</svg>';
}

export async function mountCircuit(root,d,params){
 const code=modelKind(d),gb=code==="agb"||code==="cgb",precise=!!code;
 const name=id=>d.parts.find(p=>p.id===id)?.name||id;
 const nodes=new Set(d.connections.flatMap(c=>[c.a,c.b]));
 const isBoard=id=>gb?gameBoyLayout(code).pads.some(([key])=>key===id):["board","daughter",...footprints.map(p=>p[0])].includes(id);
 let chosen=d.parts.some(p=>p.id===params.get("part"))?params.get("part"):precise?"soc":d.connections[0]?.a||d.parts[0].id;
 let map=precise&&isBoard(chosen)&&chosen!=="daughter",view;
 root.innerHTML='<section class="case-head"><label>Выбранный узел<select id="net-node">'+d.parts.map(p=>option(p.id,p.name,chosen)).join("")+'</select></label>'+
  (precise?'<button class="btn" id="board-plan">План платы</button>':'')+'<button class="btn" id="net-plan">Связи узла</button><a id="open-node" class="btn">'+icon("cube")+' Открыть в 3D</a></section>'+
  '<div class="net-grid"><section class="viewport-panel"><div id="net-map"></div><div class="net-credit"></div></section>'+
  '<section class="viewport-panel"><div class="stage"><div class="stage-name" id="renderstate">Загружаем 3D…</div></div><div class="net-tools"><button class="btn" id="focus-net">Приблизить узел</button><button class="btn" id="reset-net">Общий вид</button></div></section></div>'+
  '<section class="panel net-list"><h3></h3><p></p><div id="net-links"></div></section>';
 const el=sel=>$(sel,root);
 const button=id=>'<button class="net-node" data-link="'+esc(id)+'">'+esc(name(id))+'</button>';
 function focus(id,force){
  chosen=id;
  map=force??(map&&isBoard(id)&&id!=="daughter");
  const incident=d.connections.filter(c=>c.a===id||c.b===id);
  const related=new Set(incident.map(c=>c.a===id?c.b:c.a));
  const links=incident.map(c=>'<button class="net-link" data-link="'+esc(id===c.a?c.b:c.a)+'" style="--wire:'+(ink[c.kind]||"#ad9cf2")+'"><small>'+esc(c.kind)+'</small><strong>'+esc(name(c.a))+' → '+esc(name(c.b))+'</strong><span>'+esc(c.label)+'</span></button>').join("");
  el("#net-node").value=id;
  el("#open-node").href=modesLink(d.slug,"viewer")+"?part="+encodeURIComponent(id);
  el(".net-list h3").textContent=name(id);
  el(".net-list p").textContent=d.parts.find(p=>p.id===id).description;
  el("#net-links").innerHTML=links||'<p class="hint">Для этого элемента функциональные связи не заданы.</p>';
  el("#net-plan").setAttribute("aria-pressed",!map);
  el("#board-plan")?.setAttribute("aria-pressed",map);
  const host=el("#net-map");
  host.className=map?"layout-pcb":"logic-net";
  if(map){
   host.innerHTML=gb?gameBoyPlan(d,code,id,related):plan(d,id,related);
   el(".net-credit").textContent="Основная плата со стороны крышки. Корпуса привязаны к 3D-модели. Разводка условная.";
  }else{
   const lane=(incoming)=>'<div class="net-lane">'+incident.filter(c=>incoming?c.b===id:c.a===id).map(c=>
    '<div style="--wire:'+(ink[c.kind]||"#9f89ec")+'">'+button(incoming?c.a:c.b)+'<small>'+esc(c.kind)+'</small></div>').join("")+'</div>';
   host.innerHTML=incident.length?lane(true)+'<div class="hub">'+esc(name(id))+'</div>'+lane(false):
    '<div class="net-lane">'+[...nodes].map(button).join("")+'</div>';
   el(".net-credit").textContent=incident.length?"Функциональные связи. Выберите соседний узел, чтобы пройти дальше по цепи.":"Выберите узел со связями.";
  }
  $$("[data-chip],[data-link]",root).forEach(b=>{
   const linked=b.dataset.chip||b.dataset.link;
   b.onclick=()=>focus(linked);
   if(b.dataset.chip)b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();focus(linked)}};
  });
  const inner=["chassis","pads","leftEncoder","rightEncoder","lcdFlex","flex","harness","padAB","padD","ribbon","aaTop","aaBottom"].includes(id);
  const mode=!precise?"exploded":isBoard(id)?"board":inner?"exploded":id==="shield"?"outside":d.parts.find(p=>p.id===id)?.internal?"inside":"outside";
  view?.state({mode,chosen,amount:mode==="exploded"?.72:0,hidden:map?["daughter","leftEncoder","rightEncoder"]:id==="shield"?["shell"]:[]});
  view?.setView(map?"pcb":["shell","shield"].includes(id)?"back":"iso",true);
 }
 el("#net-node").onchange=e=>focus(e.target.value);
 el("#net-plan").onclick=()=>focus(chosen,false);
 if(precise)el("#board-plan").onclick=()=>focus(isBoard(chosen)&&chosen!=="daughter"?chosen:"soc",true);
 el("#focus-net").onclick=()=>view?.focus(chosen);
 el("#reset-net").onclick=()=>focus(chosen);
 focus(chosen);
 const status=el("#renderstate");
 try{view=await makeViewer(el(".stage"),d,id=>focus(id),s=>status.textContent=s);if(view)focus(chosen)}
 catch(e){status.textContent=e.message}
 return ()=>view?.dispose();
}
