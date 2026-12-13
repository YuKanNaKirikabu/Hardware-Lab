// HDH-001 study model. Pitch, radii, seat positions and the assignment of
// mixed lengths to individual holes are illustrative. Counts and lengths use
// iFixit guides 137365, 137376, 137369 and 137370. Coordinates in model mm.
export const sources=[
 ["Крышка и экран","137365","Shield+Plate"],
 ["Вентилятор","137369","Fan"],
 ["Картридж и аудио","137370","Game+Card+Reader+and+Headphone+Jack"],
 ["Дисплей и платы","137376","LCD"]
].map(([title,id,part])=>[title,"https://www.ifixit.com/Guide/Nintendo+Switch+Lite+"+part+"+Replacement/"+id]);

export const tools={
 y:"Y00",y0:"Y0",y1:"Y1",jis1:"JIS 1",ph1:"PH1",jis:"JIS 00",fine:"JIS 000",pick:"Медиатор",blade:"Лопатка",tweezer:"Пинцет · нейлон"
};
// Plan, training sequence and movable connector use one coordinate frame.
export const boardSockets=[
 ["J01","board",71,-5,5.2,7.8,Math.PI/2,5,"Шлейф правого стика"],
 ["J201","daughter",-76.1,5.2,4.8,5.6,-Math.PI/2,5,"Шлейф левого стика","daughter_zif_-78_5"],
 ["J202","daughter",-74.7,22.85,5,11,Math.PI,6,"Шлейф громкости","daughter_zif_-75_22"],
 ["J203","daughter",-88,-27,7.4,6.45,0,12,"Шлейф экрана · левая плата"]
].map(([ref,owner,x,y,width,length,angle,pins,label,savedKey])=>({
 // Preserve the keys of earlier workbench sessions when a seat moves.
 ref,owner,x,y,width,length,angle,pins,label,key:savedKey||[owner,"zif",x,y].join("_")
}));
export const screws=[];
function add(owner,tool,length,z,r,coords){
 for(const [x,y,side=0] of coords){
  const key="bolt_"+owner+"_"+(screws.filter(s=>s.owner===owner).length+1);
  screws.push({owner,key,kind:"screw",tool,length,x,y,z,r,side});
 }
}
add("shell","y",6.3,-6.61,1.39,[[-91,27.5],[91,27.5],[-94,-31.2],[94,-31.2]]);
add("shell","jis",3.6,-2.9,1.28,[[-62,45.1,1],[59,45.1,1],[-58,-45.1,-1],[58,-45.1,-1]]);
add("shield","jis",3.1,-5.24,1.61,[[-67,35.8],[66,36],[63,-35.9]]);
add("shield","jis",4.5,-5.24,1.61,[[-64.4,-35.2]]);
add("heatpipe","jis",3,-3.54,1.11,[[31,-4],[49,-4],[31,12]]);
add("duct","jis",4.8,-4.04,1.15,[[-5,30],[20,30],[19,8]]);
add("slot","fine",3.1,-4.05,1.02,[[41,38],[61,38],[41,27.7],[61,27.7]]);
add("slot","fine",3.1,-1.59,1.04,[[28.7,23.89],[36.3,25.89],[37.1,39.1]]);
add("board","fine",3.1,-.04,1.34,[[65,-22],[27,-22],[-4,-22]]);
add("board","fine",4.5,-.04,1.34,[[93,24],[67,34],[28,35]]);
add("daughter","fine",4.5,-.42,1.2,[[-96,24],[-73.15,17.4]]);
add("daughter","fine",6,-.42,1.2,[[-73,-28],[-95,-26]]);
add("leftEncoder","fine",3.5,-.93,.89,[[-92,20.4],[-78,20.4]]);
add("rightEncoder","fine",3.5,-.93,.89,[[78,-5.4],[92,-5.4]]);
add("leftShoulder","fine",4.5,-3.98,.98,[[-92.6,34],[-79.4,34]]);
add("rightShoulder","fine",4.5,-3.98,.98,[[79.4,34],[92.6,34]]);
add("speakerL","fine",4.5,-4.15,.88,[[-93,-36.69]]);
add("chassis","fine",2.5,1.1,1.36,[[-70,38],[70,38],[70,-38]]);
add("chassis","fine",6,1.1,1.36,[[-70,-38]]);


// CGB and AGB study coordinates, in millimetres. CGB lengths only set
// the displayed shank and gesture travel, so the tray identifies the group.
function handheld(advance){
 const screws=[];
 function seats(owner,tool,length,points){
  for(const [x,y,z] of points){
   const key="bolt_"+owner+"_"+(screws.filter(s=>s.owner===owner).length+1);
   screws.push({owner,key,kind:"screw",tool,length,x,y,z,r:1.75,side:0,nominal:!advance});
  }
 }
 if(advance){
  seats("shell","y0",9.4,[[-61,19,-7.42],[61,19,-7.42],[-35,34,-7.42],[35,34,-7.42],[-44,-28,-7.42],[44,-28,-7.42]]);
  seats("shell","jis1",8.5,[[0,1.65,-3.93]]);
  seats("board","jis1",7,[[47,18,.47],[-46,18,.47],[-17,-32,.47]]);
 }else{
  seats("shell","y1",9,[[-32.5,59,-7.42],[32.5,59,-7.42],[-32.5,-3,-7.42],[32.5,-3,-7.42],[-25,-54,-3.93],[25,-54,-3.93]]);
  seats("board","ph1",6,[[-33,-33,.47],[33,-33,.47],[0,-36,.47]]);
 }
 const y=advance?30:49;
 const locks=[[-1,16,"Левый язычок"],[1,-16,"Правый язычок"],[0,0,"Шлейф дисплея"]]
  .map(([tab,x,label])=>({owner:"board",kind:"zif",key:"lcd_"+(tab<0?"left":tab>0?"right":"tail"),x,y,z:-1.6,label,sliding:true,tab}));
 const sources=advance?[["Дисплей и корпус AGB","https://www.ifixit.com/Guide/Game+Boy+Advance+LCD+Screen+Replacement/2002"]]:
  [["Материнская плата CGB","https://www.ifixit.com/Guide/Game+Boy+Color+Motherboard+Replacement/12743"]];
 return {screws,locks,sources};
}
export const handhelds={agb:handheld(true),cgb:handheld(false)};
export function sizeLabel(s){
 return s.nominal?(s.owner==="shell"?"Корпус":"Плата"):String(s.length).replace(".",",")+" мм";
}

// Both the GLB and the tool close-up cut the same recessed drive.
export function drivePath(tool,radius){
 const arms=tool.startsWith("y")?3:4,points=[];
 for(let i=0;i<arms;i++){
  const a=i*2*Math.PI/arms+.28;
  for(const [r,offset] of [[.25,-Math.PI/arms],[.66,-.19],[.66,.19]]){
   points.push([radius*r*Math.cos(a+offset),radius*r*Math.sin(a+offset)]);
  }
 }
 return points;
}
