export const $=(selector,root=document)=>root.querySelector(selector);
export const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
export const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const ctx={user:null,cards:[],cats:[],profile:{},refresh:null,auth:null};
const drawings={
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
 catalog:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
 layers:'<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 compare:'<path d="M4 5h11l-3-3m3 3-3 3M20 19H9l3 3m-3-3 3-3M5 10v5m14-6v5"/>',
 heart:'<path d="M20.5 4.7a5 5 0 0 0-7.1 0L12 6.1l-1.4-1.4a5 5 0 0 0-7.1 7.1L12 20l8.5-8.2a5 5 0 0 0 0-7.1z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 arrow:'<path d="M3 12h16m-6-6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".7"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>',
 gamepad:'<path d="M7 6h10c3 0 4 3 5 10 .4 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.4 1-4-2 1-7 2-10 5-10Z"/><path d="M5 10h5m-2.5-2.5v5M16 10h.1m3 2h.1"/>',
 guitar:'<path d="m14 11 5-6 2 1 1-3-2-1-2 2-6 6c-3-1-4 0-4 2-4-1-8 4-4 8s9 0 8-4c2 0 3-2 2-5Z"/><circle cx="9" cy="15" r="1.5"/>',
 keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1M8 16h8"/>',
 pc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8m-8 3h8"/><circle cx="12" cy="16" r="2"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1"/>',
 tools:'<path d="m3 21 9-9m4-8a5 5 0 0 0-6 6l4 4a5 5 0 0 0 6-6l-4 3-3-3z"/>',
 quiz:'<path d="M4 4h16v16H4zM7 10l3 3 7-7"/>', eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
 link:'<path d="m8 15 8-8M9 17l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 5-.5m4-1 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-5 .5"/>',
 focus:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/>',
 play:'<path d="m7 4 13 8-13 8z"/>', reset:'<path d="M4 9a8 8 0 1 1 0 6m0-12v6h6"/>',
 book:'<path d="M2 4c4 0 7 0 10 3 3-3 6-3 10-3v14c-4 0-7 0-10 3-3-3-6-3-10-3zM12 7v14"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-14h-7z"/>', audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>', check:'<path d="m3 13 6 6L21 5"/>', close:'<path d="m5 5 14 14m0-14L5 19"/>'
};
export function icon(name){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(drawings[name]||drawings.cube)+'</svg>'}
export async function api(path,method="GET",data){
 const res=await fetch("/api"+path,{method,headers:data===undefined?{}:{"Content-Type":"application/json"},body:data===undefined?undefined:JSON.stringify(data)});
 const body=await res.json().catch(()=>({}));
 if(!res.ok){const detail=Array.isArray(body.detail)?body.detail.map(e=>e.msg).join(" · "):body.detail;throw new Error(detail||"Сервер не ответил на запрос")}
 return body;
}
let timer;
export function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("on");clearTimeout(timer);timer=setTimeout(()=>el.classList.remove("on"),3200)}
export function cat(id){return ctx.cats.find(c=>c.id===id)||{id,name:id,icon:"chip"}}
export function lookup(slug){return ctx.cards.find(d=>d.slug===slug)}
export function option(value,label,current){return '<option value="'+esc(value)+'" '+(value===current?"selected":"")+'>'+esc(label)+'</option>'}
export function modesLink(slug,tab="overview"){return "#/device/"+encodeURIComponent(slug)+"/"+tab}
export function isFav(slug){return (ctx.profile.favorites||[]).some(f=>f.slug===slug)}
export async function favorite(slug){
 if(!ctx.user){ctx.auth();return}
 const enabled=!isFav(slug);
 await api("/favorites/"+slug,"PUT",{enabled});
 ctx.profile.favorites=(ctx.profile.favorites||[]).filter(f=>f.slug!==slug);
 if(enabled)ctx.profile.favorites.unshift({slug});
 for(const b of $$("[data-fav]"))if(b.dataset.fav===slug){b.classList.toggle("saved",enabled);b.setAttribute("aria-pressed",enabled);b.title=enabled?"Убрать из избранного":"В избранное"}
 toast(enabled?"Добавлено в избранное":"Удалено из избранного");
}
export function tile(d,tab="overview"){
 const detail=d.year||d.specs?.["Тип свитча"]||d.series;
 const subtitle=detail!==d.title&&detail!==d.brand?detail:"";
 const c=cat(d.category);return '<article class="card"><a class="thumb tone-'+esc(d.category)+'" href="'+modesLink(d.slug,tab)+'" tabindex="-1" aria-hidden="true"><img loading="lazy" src="'+esc(d.cover)+'" alt=""></a><button type="button" class="heart '+(isFav(d.slug)?"saved":"")+'" data-fav="'+esc(d.slug)+'" aria-label="Избранное — '+esc(d.title)+'" aria-pressed="'+isFav(d.slug)+'" title="В избранное">'+icon("heart")+'</button><div class="card-copy"><small>'+esc(c.name)+'</small><a class="card-title" href="'+modesLink(d.slug,tab)+'">'+esc(d.title)+'</a><div class="card-meta"><span>'+esc(d.brand)+'</span><span>'+esc(subtitle)+'</span></div></div></article>'
}
export function heading(kicker,title,text=""){return '<div class="page-head"><span class="eyebrow">'+esc(kicker)+'</span><h1>'+esc(title)+'</h1>'+(text?'<p>'+esc(text)+'</p>':'')+'</div>'}
export function empty(message,link="#/catalog",label="Открыть каталог"){return '<div class="empty"><p>'+esc(message)+'</p><a class="btn" href="'+link+'">'+esc(label)+'</a></div>'}
export function modal(markup){const d=$("#dialog");if(d.open)d.close();d.innerHTML='<button class="dialog-close iconbtn" aria-label="Закрыть">'+icon("close")+'</button>'+markup;$(".dialog-close",d).onclick=()=>d.close();d.showModal();return d}
