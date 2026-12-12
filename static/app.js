import {$,$$,ctx,esc,icon,api,cat,option,lookup,tile,heading,empty,modal,toast,favorite,modesLink} from "./common.js";

const main=$("#main"),labels={home:"Главная",catalog:"Каталог",lab:"3D-лаборатория",steps:"Разборка и сборка",faults:"Неисправности",care:"Обслуживание",quiz:"Тесты",compare:"Сравнение",favorites:"Избранное",history:"История",profile:"Профиль",admin:"Редактор"};
const sections={lab:"viewer",steps:"steps",faults:"faults",care:"care",quiz:"quiz"};
let cleanup=null,epoch=0;
function nav(){
 const groups=[["Лаборатория",[["home","home"],["catalog","catalog"],["lab","cube"],["steps","layers"],["faults","tools"],["care","book"],["quiz","quiz"]]],["Коллекция",[["compare","compare"],["favorites","heart"],["history","clock"],["profile","user"]]]];
 if(ctx.user?.role==="admin")groups.push(["Контент",[["admin","tools"]]]);
 $("#navigation").innerHTML=groups.map(([name,items])=>'<div class="nav-group"><small>'+name+'</small>'+items.map(([id,n])=>'<a data-route="'+id+'" href="#/'+(id==="home"?"":id)+'">'+icon(n)+'<span>'+labels[id]+'</span></a>').join("")+'</div>').join("");
 $("#account").innerHTML=icon("user")+'<span>'+esc(ctx.user?.username||"Войти")+'</span>';
}
async function refresh(){[ctx.cards,ctx.cats,{user:ctx.user}]=await Promise.all([api("/catalog"),api("/categories"),api("/me")]);ctx.profile=ctx.user?await api("/profile"):{};nav()}
ctx.refresh=refresh;
function auth(register=false){
 const dialog=modal('<h2>'+(register?"Создать профиль":"Вход в Hardware Lab")+'</h2><p>Профиль хранит избранное, результаты тестов и пройденные шаги.</p><form id="authform"><label>Ник<input required minlength="2" maxlength="40" name="username" autocomplete="username"></label><label>Пароль<input required type="password" minlength="8" maxlength="256" name="password" autocomplete="'+(register?"new-password":"current-password")+'"></label><p class="form-error" role="alert"></p><button class="btn primary">'+(register?"Зарегистрироваться":"Войти")+'</button></form><button id="swap" class="text-btn">'+(register?"У меня есть профиль":"Создать профиль")+'</button>');
 $("#swap",dialog).onclick=()=>auth(!register);
 $("#authform",dialog).onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;try{const data=Object.fromEntries(new FormData(form));await api(register?"/register":"/login","POST",data);await refresh();dialog.close();await route();toast("Вы вошли в профиль")}catch(err){$(".form-error",form).textContent=err.message}};
}
ctx.auth=auth;
const deviceNoun=new Intl.PluralRules("ru");
function home(){
 const hero=lookup("nintendo-switch-lite")||ctx.cards[0];
 if(!hero){main.innerHTML=empty("Каталог пока пуст.");return}
 const featured=["dualsense","player-ii-stratocaster","keychron-q1","desktop-am4"].map(lookup).filter(Boolean);
 const newest=[...ctx.cards].reverse().slice(0,4);
 main.innerHTML='<section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="dash"></span> Интерактивная энциклопедия</div><h1>Техника<br><em>изнутри.</em></h1><p>Разберите устройство в 3D, проследите путь сигнала и проверьте себя на учебном стенде.</p><div class="actions"><a class="btn primary" href="'+modesLink(hero.slug,"viewer")+'">'+icon("cube")+' Открыть в 3D</a><a class="btn quiet" href="#/catalog">Каталог '+icon("arrow")+'</a></div></div><a class="hero-figure" href="'+modesLink(hero.slug,"viewer")+'" aria-label="Изучить '+esc(hero.title)+'"><span class="cross c1">+</span><span class="cross c2">+</span><img src="'+esc(hero.cover)+'" alt="'+esc(hero.title)+'"><span class="figure-caption"><span class="status-dot"></span>'+esc(hero.title)+'</span></a></section><section><div class="section-title"><h2>Категории</h2><span>'+ctx.cards.length+' '+({one:"устройство",few:"устройства",many:"устройств"}[deviceNoun.select(ctx.cards.length)]||"устройств")+'</span></div><div class="category-grid">'+ctx.cats.map(c=>'<a class="category cat-'+esc(c.id)+'" href="#/catalog?category='+encodeURIComponent(c.id)+'">'+icon(c.icon)+'<strong>'+esc(c.name)+'</strong><span>Моделей · '+ctx.cards.filter(d=>d.category===c.id).length+'</span></a>').join("")+'</div></section><section><div class="section-title"><h2>На учебном стенде</h2><a href="#/lab">Все модели '+icon("arrow")+'</a></div><div class="cards">'+(featured.length?featured:ctx.cards.slice(0,4)).map(d=>tile(d,"viewer")).join("")+'</div></section><section><div class="section-title"><h2>Последние добавления</h2></div><div class="cards">'+newest.map(d=>tile(d)).join("")+'</div></section>';
}
const extValues=(list,fn)=>[...new Set(list.flatMap(fn).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru"));
function catalog(key,params){
 let rid=0,localEpoch=epoch;const category=params.get("category")||"";
 const categoryLabel=category?cat(category):null;const tab=sections[key]||"overview";
 main.innerHTML=heading(categoryLabel?"Категория":"Библиотека устройств",categoryLabel?.name||labels[key],categoryLabel?.description||({lab:"Выберите модель для пространственного осмотра.",steps:"Выберите устройство и пройдите сборку или разборку по шагам.",faults:"Изучите симптомы и найдите причину на виртуальном стенде.",care:"Инструменты и правила ухода для каждой модели.",quiz:"Проверьте знание деталей, соединений и последовательности сборки."}[key]||""))+'<form class="filters" id="filters"><label class="searchbox">'+icon("search")+'<input name="q" type="search" aria-label="Поиск по каталогу" placeholder="Название, бренд или деталь" value="'+esc(params.get("q")||"")+'"></label><select name="category" aria-label="Категория">'+option("","Все категории",category)+ctx.cats.map(c=>option(c.id,c.name,category)).join("")+'</select><select name="sort" aria-label="Сортировка">'+[["catalog","По каталогу"],["name","По названию"],["year","Сначала новые"],["old","Сначала ранние"]].map(([v,l])=>option(v,l,params.get("sort")||"catalog")).join("")+'</select><details class="more-filters"><summary>Фильтры</summary><div id="facets"></div></details><div class="view-toggle"><button type="button" class="iconbtn" data-view="grid" aria-label="Сетка">'+icon("catalog")+'</button><button type="button" class="iconbtn" data-view="list" aria-label="Список">'+icon("list")+'</button></div></form><div class="result-count" aria-live="polite"></div><div id="results"></div>';
 const form=$("#filters");
 function facets(){
  const c=form.elements.category.value;const rows=ctx.cards.filter(d=>!c||d.category===c);
  const fields=[["brand","Бренд",extValues(rows,d=>[d.brand])],["series","Серия / поколение",extValues(rows,d=>[d.series])],["feature","Особенность",extValues(rows,d=>d.features||[])],["platform","Платформа",extValues(rows,d=>[d.platform])],["switch_type","Тип свитча",extValues(rows,d=>[d.specs?.["Тип свитча"]])],["shape","Форма гитары",rows.filter(d=>d.category==="guitars").map(d=>d.shape)]];
  $("#facets").innerHTML=fields.filter(f=>f[2].length).map(([field,label,vals])=>'<label>'+label+'<select name="'+field+'">'+option("","Все",params.get(field))+vals.map(v=>option(v,field==="shape"?rows.find(d=>d.shape===v)?.specs["Форма"]||v:v,params.get(field))).join("")+'</select></label>').join("")+'<button type="button" class="text-btn" id="clear">Сбросить фильтры</button>';
  $("#clear").onclick=()=>{location.hash="#/"+key; if(!location.hash.includes("?"))route()};
 }
 facets();
 let view=localStorage.getItem("hardwarelab-view")||"grid";
 async function update(){
  const n=++rid;const search=new URLSearchParams(new FormData(form));
  for(const [k,v] of [...search])if(!v||k==="sort"&&v==="catalog")search.delete(k);
  const path="#/"+key+(search.size?"?"+search:"");
  if(location.hash!==path)history.replaceState(null,"",path);
  try{
   const rows=await api("/catalog?"+search);if(n!==rid||localEpoch!==epoch)return;
   $(".result-count").textContent="Найдено моделей · "+rows.length;
   $("#results").className=view==="list"?"cards list-view":"cards";$("#results").innerHTML=rows.length?rows.map(d=>tile(d,tab)).join(""):'<div class="empty">По этому запросу ничего не найдено. Измените запрос или сбросьте фильтры.</div>';
   $$("[data-view]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.view===view));
  }catch(e){if(n===rid&&localEpoch===epoch)$("#results").textContent=e.message}
 }
 let timer;form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);update()};form.oninput=e=>{if(e.target.name==="q"){clearTimeout(timer);timer=setTimeout(update,160)}};
 form.onchange=e=>{if(e.target.name==="category"){const q=new URLSearchParams();if(e.target.value)q.set("category",e.target.value);if(form.elements.q.value)q.set("q",form.elements.q.value);location.hash="#/"+key+(q.size?"?"+q:"");return}update()};
 $$("[data-view]").forEach(b=>b.onclick=()=>{view=b.dataset.view;localStorage.setItem("hardwarelab-view",view);update()});update();
 cleanup=()=>{rid++;clearTimeout(timer)};
}
function compare(params){
 const a=lookup(params.get("first"))||ctx.cards[0];if(!a){main.innerHTML=empty("В каталоге пока нет моделей.");return}
 const peers=ctx.cards.filter(d=>d.category===a.category&&d.slug!==a.slug);
 const b=peers.find(d=>d.slug===params.get("second"))||peers[0];
 function pick(id,list,v){return '<label>'+id+'<select id="'+(id==="Первая модель"?"first":"second")+'">'+list.map(d=>option(d.slug,d.title,v)).join("")+'</select></label>'}
 main.innerHTML=heading("Рабочий стол","Сравнение устройств")+'<div class="compare-picks">'+pick("Первая модель",ctx.cards,a.slug)+pick("Вторая модель",peers,b?.slug)+'</div>';
 function set(x,y){location.hash="#/compare?first="+encodeURIComponent(x)+"&second="+encodeURIComponent(y||"")}
 $("#first").onchange=e=>set(e.target.value,"");$("#second").onchange=e=>set(a.slug,e.target.value);
 if(!b){main.insertAdjacentHTML("beforeend",empty("В этой категории пока одна модель."));return}
 const specs=[["Бренд",a.brand,b.brand],["Серия",a.series,b.series],["Год",a.year,b.year],...new Set([...Object.keys(a.specs),...Object.keys(b.specs)])].map(row=>Array.isArray(row)?row:[row,a.specs[row],b.specs[row]]);
 const differences=specs.filter(row=>String(row[1]??"")!==String(row[2]??""));
 main.insertAdjacentHTML("beforeend",'<div class="compare-pics">'+[a,b].map(d=>'<a href="'+modesLink(d.slug)+'"><img src="'+esc(d.cover)+'" alt=""><strong>'+esc(d.title)+'</strong></a>').join("")+'</div><div class="table-wrap"><table><thead><tr><th>Характеристика</th><th>'+esc(a.title)+'</th><th>'+esc(b.title)+'</th></tr></thead><tbody>'+specs.map(([k,x,y])=>'<tr class="'+(x!==y?"different":"")+'"><th>'+esc(k)+'</th><td>'+esc(x??"—")+'</td><td>'+esc(y??"—")+'</td></tr>').join("")+'</tbody></table></div><p class="muted">Различия по заполненным полям · '+differences.length+(differences.length?' ('+esc(differences.slice(0,4).map(x=>x[0].toLowerCase()).join(", "))+')':'')+'</p><button id="savepair" class="btn">'+icon("compare")+' Сохранить сравнение</button>');
 $("#savepair").onclick=async()=>{if(!ctx.user)return auth();await api("/comparisons","PUT",{first:a.slug,second:b.slug});toast("Сравнение сохранено")};
}
async function profile(key,version){
 if(!ctx.user){main.innerHTML=heading("Личный кабинет",labels[key])+'<div class="empty"><p>Войдите, чтобы сохранять устройства и продолжать занятия.</p><button class="btn primary" id="login">Войти в профиль</button></div>';$("#login").onclick=()=>auth();return}
 ctx.profile=await api("/profile");if(version!==epoch)return;
 const p=ctx.profile;
 if(key==="favorites"||key==="history"){const rows=p[key].map(item=>lookup(item.slug)).filter(Boolean);main.innerHTML=heading(ctx.user.username,labels[key])+(rows.length?'<div class="cards">'+rows.map(d=>tile(d)).join("")+'</div>':empty(key==="favorites"?"Здесь появятся устройства, отмеченные сердцем.":"Откройте карточку устройства, чтобы начать историю."));return}
 const format=time=>new Date(time*1000).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
 const stats=[["Избранное",p.favorites.length],["Изучено моделей",p.history.length],["Изучено категорий",new Set(p.history.map(x=>lookup(x.slug)?.category).filter(Boolean)).size],["Попыток",p.attempts.length]];
 function rows(title,records,render){return '<section class="panel"><h2>'+title+'</h2>'+(records.length?records.map(render).join(""):'<p class="muted">Пока нет записей.</p>')+'</section>'}
 main.innerHTML=heading("Личный кабинет",ctx.user.username)+'<div class="stat-grid">'+stats.map(([k,v])=>'<div><strong>'+v+'</strong><small>'+k+'</small></div>').join("")+'</div>'+rows("Разборка и сборка",p.progress,x=>'<a class="record" href="'+modesLink(x.slug,"steps")+'?direction='+x.direction+'">'+esc(lookup(x.slug)?.title||x.slug)+' · '+(x.direction==="assembly"?"Сборка":"Разборка")+'<span>'+x.completed+' / '+x.total+'</span></a>')+rows("Последние результаты",p.attempts.slice(0,30),x=>'<div class="record">'+esc(lookup(x.slug)?.title||x.slug)+' · '+(x.kind==="quiz"?"Тест":"Диагностика")+'<span>'+x.score+' / '+x.total+' · '+format(x.time)+'</span></div>')+rows("Сохранённые сравнения",p.comparisons,x=>'<a class="record" href="#/compare?first='+esc(x.first)+'&second='+esc(x.second)+'">'+esc(lookup(x.first)?.title||x.first)+' · '+esc(lookup(x.second)?.title||x.second)+icon("arrow")+'</a>')+'<button id="logout" class="btn">Выйти из аккаунта</button>';
 $("#logout").onclick=async()=>{await api("/logout","POST");await refresh();route()};
}
async function route(){
 const version=++epoch;if(cleanup){cleanup();cleanup=null}
 const [pathname,query=""]=location.hash.replace(/^#\/?/,"").split("?");const [key="home",slug,tab]=pathname.split("/");const page=key||"home",params=new URLSearchParams(query);
 $("#side").classList.remove("opened");$$(".nav-group a").forEach(a=>a.classList.toggle("active",a.dataset.route===(page==="device"?"lab":page)));
 const name=page==="device"?lookup(slug)?.title||"Устройство":labels[page]||"Страница";
 $("#crumb").innerHTML='<a href="#/">Hardware Lab</a>'+icon("chevron")+'<span>'+esc(name)+'</span>';document.title=name+" · Hardware Lab";window.scrollTo(0,0);
 try{
  if(page==="home")home();
  else if(page==="catalog"||sections[page])catalog(page,params);
  else if(page==="compare")compare(params);
  else if(["favorites","history","profile"].includes(page))await profile(page,version);
  else if(page==="device"){main.innerHTML='<p class="empty">Открываем устройство…</p>';const [d,lab]=await Promise.all([api("/devices/"+encodeURIComponent(slug)),import("./lab.js")]);if(version!==epoch)return;cleanup=lab.openLab(main,d,tab||"overview",params);if(ctx.user)api("/history/"+slug,"PUT").catch(e=>toast(e.message))}
  else if(page==="admin"){const mod=await import("./admin.js");if(version===epoch)await mod.openAdmin(main,()=>version===epoch)}
  else main.innerHTML=empty("Страница не найдена.");
 }catch(e){if(version===epoch)main.innerHTML=empty(e.message)}
}
$("#menu").onclick=()=>$("#side").classList.toggle("opened");
$("#account").onclick=()=>ctx.user?(location.hash="#/profile"):auth();
function quick(){const d=modal('<h2>Поиск по лаборатории</h2><form><label>Модель, бренд или деталь<input type="search" name="q" autofocus placeholder="Например, мембрана"></label><button class="btn primary">Найти</button></form>');$("form",d).onsubmit=e=>{e.preventDefault();const q=e.currentTarget.elements.q.value;d.close();location.hash="#/catalog?q="+encodeURIComponent(q)}}
$("#quick").onclick=quick;
document.addEventListener("keydown",e=>{if(e.key==="/"&&!$("#dialog").open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();quick()}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-fav]");if(b){try{await favorite(b.dataset.fav);if(ctx.user&&location.hash==="#/favorites")await route()}catch(err){toast(err.message)}}});
window.addEventListener("unhandledrejection",e=>{toast(e.reason?.message||"Действие не завершилось")});
window.addEventListener("hashchange",route);
try{await refresh();await route()}catch(e){main.innerHTML=empty(e.message,"#/","Главная")}
