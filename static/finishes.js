// Colour the injection-moulded pieces together while keeping display, masks,
// labels, rubber buttons and metal hardware in their original finishes.
export const finishes=[
 ["#24c2bc","Бирюзовый"],["#ffcf39","Жёлтый"],["#646971","Серый"],
 ["#fa7782","Коралловый"],["#4652a2","Синий"]
];
const key="hw.hdh.finish.1";
export function currentFinish(){
 try{
  const c=localStorage.getItem(key);
  if(/^#[a-f0-9]{6}$/i.test(c))return c;
 }catch{}
 return finishes[0][0];
}
export function paintShell(material,hex){
 const name=material.name;
 if(name==="PC·ABS / turquoise")material.color.set(hex);
 else if(name==="edge / teal")material.color.set(hex).multiplyScalar(.60);
 else if(name==="soft feet")material.color.set(hex).multiplyScalar(.34);
 else if(name==="gasket")material.color.set(hex).multiplyScalar(.068);
}
export function finishPicker(host,changed){
 const strip=document.createElement("div");
 strip.className="hdh-finishes";
 strip.setAttribute("role","group");
 strip.setAttribute("aria-label","Цвет корпуса");
 strip.innerHTML='<span>Корпус</span>'+finishes.map(([color,name])=>
  '<button title="'+name+'" aria-label="'+name+'" data-finish="'+color+'" style="--finish:'+color+'"></button>').join("")+
  '<label title="Свой цвет"><input type="color" aria-label="Свой цвет корпуса"></label>';
 host.append(strip);
 const input=strip.querySelector("input"),presets=strip.querySelectorAll("button");
 function pick(color,persist=true){
  for(const b of presets)b.setAttribute("aria-pressed",b.dataset.finish===color);
  input.value=color;
  if(persist)try{localStorage.setItem(key,color)}catch{}
  changed(color);
 }
 for(const b of presets)b.onclick=()=>pick(b.dataset.finish);
 input.oninput=()=>pick(input.value);
 pick(currentFinish(),false);
}
