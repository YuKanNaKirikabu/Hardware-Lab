// Colour the injection-moulded pieces together while keeping display, masks,
// labels, rubber buttons and metal hardware in their original finishes.
export const finishes=[
 ["#24c2bc","Бирюзовый"],["#ffcf39","Жёлтый"],["#646971","Серый"],
 ["#fa7782","Коралловый"],["#4652a2","Синий"]
];
const palettes={
 hdh:finishes,
 agb:[["#594db4","Индиго"],["#e2e4e6","Снежный"],["#252930","Графит"],["#ef9149","Мандарин"],["#88bddd","Ледяной"]],
 cgb:[["#24afac","Бирюзовый"],["#a4c73a","Киви"],["#bd4262","Ягодный"],["#6549a6","Виноград"],["#f0cf43","Жёлтый"]]
};
// Device-specific moulds. Keep the catalogue colour as an exact reset,
// including the slightly different shades used on the touchpad and grips.
const controllers={
 ds1:["#a7a5a1","cool grey"],ds2:["#272731","basalt"],ds3:["#19191e","smoked"],
 ds4:["#282a30","graphite"],sense:["#e3e3e1","ceramic"],edge:["#e3e3e1","ceramic"],
 duke:["#242928","slate"],x360:["#edece7","pearl white"],xone:["#2e2f33","ash"],series:["#252629","charcoal"]
};
for(const [shape,[base]] of Object.entries(controllers)){
 const light=["sense","edge","x360","ds1"].includes(shape);
 palettes[shape]=[[base,"Исходный цвет"],light?["#21232c","Графит"]:["#e2e1db","Жемчужный"],
  ["#355ec2","Кобальт"],["#ac2148","Вишнёвый"],["#60c3b9","Мятный"]];
}
export const controllerKind=d=>d.profile==="pad"&&Object.hasOwn(controllers,d.shape)?d.shape:null;

export function controllerPaint(d,id,material){
 const kind=controllerKind(d);
 if(!kind)return null;
 const [base,finish]=controllers[kind],name=material.name;
 const body=name==="ABS / "+finish&&(id==="shell"||kind!=="ds4"&&["triggers","buttons","power"].includes(id));
 const grip=kind==="sense"&&id==="shell"&&name==="matte palm texture";
 const pad=kind==="sense"&&id==="buttons"&&name==="touch pad / ice";
 if(!body&&!grip&&!pad)return null;
 const original=material.color.clone();
 return hex=>{
  if(hex.toLowerCase()===base)material.color.copy(original);
  else material.color.set(hex).multiplyScalar(grip?.94:pad?.97:1);
 };
}

const storageKey=kind=>"hw."+kind+".finish.1";
export function currentFinish(kind="hdh"){
 const key=storageKey(kind);
 try{
  const c=localStorage.getItem(key);
  if(/^#[a-f0-9]{6}$/i.test(c))return c;
 }catch{}
 return palettes[kind][0][0];
}
export function paintShell(material,hex){
 const name=material.name;
 if(name==="PC·ABS / turquoise"||name==="PC·ABS / resin")material.color.set(hex);
 else if(name==="edge / teal")material.color.set(hex).multiplyScalar(.60);
 else if(name==="soft feet")material.color.set(hex).multiplyScalar(.34);
 else if(name==="gasket")material.color.set(hex).multiplyScalar(.068);
}
export function finishPicker(host,changed,kind="hdh"){
 const key=storageKey(kind),finishes=palettes[kind];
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
 pick(currentFinish(kind),false);
}
