import {$,esc,icon,api,ctx,option,heading,toast,empty} from "./common.js";

const sets={
 parts:["Компоненты",{id:"ID детали",name:"Название",node:"Узел GLB",description:"Назначение",internal:"Внутренняя деталь"}],
 steps:["Шаги разборки по порядку",{part:"Деталь",also:"Сопутствующие детали (ID по одному на строку)",remove:"Действие при разборке",install:"Действие при сборке",tool:"Инструмент",warning:"Предупреждение",clip:"Название клипа GLB"}],
 connections:["Соединения",{a:"Начальный узел",b:"Конечный узел",kind:"Тип связи",label:"Описание пути"}],
 faults:["Неисправности",{title:"Название",part:"Затронутая деталь",symptom:"Симптомы",cause:"Вероятная причина",action:"Правильная проверка",alternatives:"Другие действия (по одному на строку)",difficulty:"Сложность",warning:"Меры предосторожности",followup_options:"Действия после диагностики (по одному на строку)",followup:"Верное действие после диагностики",verification:"Как проверить результат"}],
 quiz:["Тест",{id:"ID вопроса",kind:"Формат",prompt:"Вопрос",options:"Варианты (по одному на строку)",answer:"Номера правильных вариантов по порядку (начиная с 1)",labels:"Подписи для сопоставления (по одной на строку)",explanation:"Объяснение"}],
 colors:["Варианты отделки",{name:"Название",hex:"Цвет HEX",preview:"Обложка в этом цвете"}],
 audio:["Аудио",{name:"Название",url:"Файл аудио"}],
 gallery:["Галерея",{name:"Подпись",url:"Изображение"}]
};
const lines=v=>v.split("\n").map(x=>x.trim()).filter(Boolean);
export async function openAdmin(main,alive){
 if(ctx.user?.role!=="admin"){main.innerHTML=empty("Для редактирования нужна учётная запись администратора.");return}
 let meta=await api("/admin/content");if(!alive())return;
 main.innerHTML=heading("Управление контентом","Редактор")+'<div class="panel"><div class="actions"><label>Устройство<select id="adminpick"><option value="">Выберите карточку</option>'+meta.devices.map(d=>option(d.slug,(d.published?"":"Черновик · ")+d.title,"")).join("")+'</select></label><button class="btn" id="newdevice">Создать по образцу</button></div><p class="hint">Для новой карточки выберите близкую модель как образец. Отдельно задаются узлы GLB, этапы сборки и проверка знаний.</p></div><details class="panel"><summary>Категории и бренды</summary><form id="cat"><label>ID категории<input name="id" required pattern="[a-z0-9-]+"></label><label>Название<input name="name" required></label><label>Описание<input name="description"></label><button class="btn">Сохранить категорию</button></form><form id="brand"><label>Бренд<input name="name" required></label><button class="btn">Сохранить бренд</button></form></details><div id="editor"></div>';
 const pick=$("#adminpick");let doc=null,creating=false;
 const load=async fresh=>{const slug=pick.value||meta.devices[0]?.slug;if(!slug)return;doc=await api("/admin/devices/"+slug);if(!alive())return;creating=fresh;if(fresh){doc.slug="";doc.title="";doc.revision=0;doc.published=false}draw()};
 pick.onchange=()=>load(false);$("#newdevice").onclick=()=>load(true);
 for(const [id,path] of [["cat","categories"],["brand","brands"]]){
  $("#"+id).onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;await api("/admin/"+path,"PUT",Object.fromEntries(new FormData(form)));meta=await api("/admin/content");if(!alive())return;form.reset();if(doc)draw();toast("Сохранено")}
 }
 const input=(v,field,k,group)=>{
  if(k==="internal"||typeof v==="boolean")return '<input type="checkbox" '+(v?"checked":"")+'>';
  if(group==="quiz"&&k==="kind")return '<select>'+["single","multiple","match","order","connection","model","scenario"].map(t=>option(t,t,v)).join("")+'</select>';
  if(group!=="parts"&&["part","a","b"].includes(k))return '<select>'+doc.parts.map(p=>option(p.id,p.name+" · "+p.id,v)).join("")+'</select>';
  if(k==="hex")return '<input type="color" value="'+esc(v||"#888888")+'">';
  if(["answer","options","labels","alternatives","followup_options","also","explanation","description","warning","cause","symptom"].includes(k))return '<textarea rows="2">'+esc(Array.isArray(v)?(k==="answer"?v.map(n=>n+1).join(", "):v.join("\n")):v)+'</textarea>';
  return '<input value="'+esc(v)+'">';
 };
 function fileField(path,accept){return '<label class="file-input">Загрузить файл<input type="file" accept="'+accept+'" data-upload="'+esc(path)+'"></label>'}
 function draw(){
  doc.gallery ||= [];
  const basic={title:"Название",slug:"Адрес (slug)",series:"Серия / поколение",year:"Год первого выпуска",platform:"Платформа",summary:"Краткое описание",description:"Полное описание",fact:"Исторический факт",level:"Сложность",cover:"Обложка",model:"Модель GLB или встроенный glTF",aliases:"Альтернативные названия",features:"Особенности",sources:"Источники",care:"Советы по уходу"};
  const root=$("#editor");root.innerHTML='<form class="panel admin-form"><h2>'+(creating?"Новая карточка":esc(doc.title))+'</h2><div class="fields">'+Object.entries(basic).map(([k,label])=>'<label>'+label+(["description","summary","fact","care","aliases","features","sources"].includes(k)?'<textarea data-basic="'+k+'" rows="2">'+esc(Array.isArray(doc[k])?doc[k].join("\n"):doc[k])+'</textarea>':'<input data-basic="'+k+'" value="'+esc(doc[k]??"")+'" '+(k==="slug"&&!creating?"readonly":"")+'>')+((k==="model"||k==="cover")?fileField(k,k==="model"?".glb,.gltf":".webp,.jpg,.png"):"")+'</label>').join("")+'<label>Бренд<select data-basic="brand">'+meta.brands.map(b=>option(b.name,b.name,doc.brand)).join("")+'</select></label><label>Категория<select data-basic="category">'+meta.categories.map(c=>option(c.id,c.name,doc.category)).join("")+'</select></label></div><details open><summary>Характеристики</summary><div id="specs"></div><button type="button" class="text-btn" id="addspec">Добавить характеристику</button></details><div id="collections"></div><label class="answer"><input type="checkbox" id="published" '+(doc.published?"checked":"")+'>Опубликовано в каталоге</label><p class="form-error" id="adminerror" role="alert"></p><button class="btn primary">Сохранить карточку</button></form>';
  const specRoot=$("#specs",root);
  function addSpec(key="",value=""){const row=document.createElement("div");row.className="spec-row";row.innerHTML='<input aria-label="Характеристика" value="'+esc(key)+'"><input aria-label="Значение" value="'+esc(value)+'"><button type="button" class="iconbtn" aria-label="Убрать строку">×</button>';row.querySelector("button").onclick=()=>row.remove();specRoot.append(row)}
  Object.entries(doc.specs).forEach(([k,v])=>addSpec(k,v));$("#addspec",root).onclick=()=>addSpec();
  const collect=()=>{for(const el of root.querySelectorAll("[data-basic]")){const k=el.dataset.basic;doc[k]=["features","care","aliases","sources"].includes(k)?lines(el.value):k==="year"?(el.value?Number(el.value):null):el.value}doc.published=$("#published",root).checked;
   doc.specs=Object.fromEntries([...specRoot.children].map(r=>[r.children[0].value.trim(),r.children[1].value]).filter(r=>r[0]));
   for(const el of root.querySelectorAll("[data-field]")){const [key,index,k]=el.dataset.field.split("/");let v=el.value;
    if(k==="internal")v=el.checked;else if(k==="answer")v=v.split(/[,;\s]+/).filter(Boolean).map(n=>Number(n)-1);else if(["options","labels","alternatives","followup_options","also"].includes(k))v=lines(v);doc[key][index][k]=v}
  };
  for(const [key,[title,fields]] of Object.entries(sets)){
   const section=document.createElement("details");section.dataset.group=key;
   section.innerHTML='<summary>'+title+' · '+doc[key].length+'</summary>'+doc[key].map((obj,i)=>'<fieldset><legend>'+esc(obj.title||obj.name||obj.prompt||obj.remove||("Запись "+(i+1)))+'</legend><div class="fields">'+Object.entries(fields).map(([k,label])=>'<label>'+esc(label)+input(obj[k]??"",label,k,key).replace(/<(input|textarea|select)/,'<$1 data-field="'+key+'/'+i+'/'+k+'"')+((k==="url"||k==="preview")?fileField(key+"/"+i+"/"+k,key==="audio"?".wav,.mp3,.ogg":".png,.webp,.jpg"):"")+'</label>').join("")+'</div><div class="actions"><button type="button" class="text-btn" data-up="'+i+'" '+(!i?"disabled":"")+'>Выше</button><button type="button" class="text-btn" data-remove="'+i+'">Убрать запись</button></div></fieldset>').join("")+'<button type="button" class="btn" data-add>Добавить запись</button>';$("#collections",root).append(section);
   section.onclick=e=>{const b=e.target.closest("[data-up],[data-remove],[data-add]");if(!b)return;collect();const arr=doc[key];if(b.hasAttribute("data-add"))arr.push(Object.fromEntries(Object.keys(fields).map(k=>[k,k==="internal"?false:["options","answer","labels","alternatives","followup_options","also"].includes(k)?[]:""])));else if(b.hasAttribute("data-remove"))arr.splice(Number(b.dataset.remove),1);else{const i=Number(b.dataset.up);[arr[i-1],arr[i]]=[arr[i],arr[i-1]]}draw();const n=root.querySelector('[data-group="'+key+'"]');n.open=true;n.scrollIntoView({block:"nearest"})};
  }
  for(const up of root.querySelectorAll("[data-upload]"))up.onchange=async()=>{if(!up.files[0])return;const file=up.files[0],parts=up.dataset.upload.split("/");try{const r=await fetch("/api/admin/media?name="+encodeURIComponent(file.name),{method:"POST",body:file});const out=await r.json();if(!r.ok)throw Error(out.detail);collect();if(parts.length===1){doc[parts[0]]=out.url;root.querySelector('[data-basic="'+parts[0]+'"]').value=out.url}else{doc[parts[0]][parts[1]][parts[2]]=out.url;root.querySelector('[data-field="'+up.dataset.upload+'"]').value=out.url}toast("Файл загружен")}catch(e){$("#adminerror",root).textContent=e.message}};
  $("form",root).onsubmit=async e=>{e.preventDefault();collect();try{doc=await api("/admin/devices/"+encodeURIComponent(doc.slug),"PUT",doc);creating=false;await ctx.refresh();meta=await api("/admin/content");if(!alive())return;pick.innerHTML=meta.devices.map(x=>option(x.slug,x.title,doc.slug)).join("");draw();toast("Карточка сохранена")}catch(err){$("#adminerror",root).textContent=err.message}}
 }
}
