import asyncio
import hashlib
import hmac
import json
import os
import re
import secrets
import struct
import tempfile
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import Body, Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .catalog import ROOT, card, matches, public_device, read_content, seed_devices
from .models import Device
from .store import Store

db=Store()
cookie="hardwarelab_session"
attempts=defaultdict(deque)
login_lock=threading.Lock()
MEDIA_TYPES={"glb":"model/gltf-binary","gltf":"model/gltf+json","webp":"image/webp","jpg":"image/jpeg","png":"image/png","wav":"audio/wav","mp3":"audio/mpeg","ogg":"audio/ogg"}


@asynccontextmanager
async def startup(app):
    devices = seed_devices()
    db.seed({
        "categories": {c["id"]: c for c in read_content("categories")},
        "devices": {d["slug"]: d for d in devices},
        "brands": {d["brand"].casefold(): {"name": d["brand"]} for d in devices},
    })
    yield


app=FastAPI(title="Hardware Lab",lifespan=startup)


@app.middleware("http")
async def same_origin(request,call_next):
    origin=request.headers.get("origin")
    if request.method not in ("GET","HEAD","OPTIONS") and origin and urlsplit(origin).netloc!=request.headers.get("host"):
        return Response(status_code=403)
    result=await call_next(request)
    result.headers["X-Content-Type-Options"]="nosniff"
    result.headers["Referrer-Policy"]="same-origin"
    if request.url.path.startswith("/media/") and result.status_code in (301,302,307,308):
        result.headers["Cache-Control"]="private, max-age=300"
    elif request.url.path.startswith(("/media/","/vendor/")):
        result.headers["Cache-Control"]="public, max-age=86400"
    elif request.url.path.startswith("/assets/"):
        result.headers["Cache-Control"]="public, no-cache"
    elif request.url.path.startswith("/api/"):
        result.headers["Cache-Control"]="no-store"
    else:
        # Browsers can otherwise keep old JS and CSS for hours based on Last-Modified.
        result.headers["Cache-Control"]="no-cache"
    return result


def error(code,msg):
    raise HTTPException(status_code=code,detail=msg)


def device(slug):
    doc=db.get("devices",slug)
    if not doc or not doc["published"]:error(404,"Устройство не найдено")
    return doc


def token_id(raw):
    return hashlib.sha256(raw.encode()).hexdigest()


def current(request:Request):
    raw=request.cookies.get(cookie,"")
    ses=db.get("sessions",token_id(raw)) if raw else None
    if not ses or ses["expires"]<=time.time():return None
    return db.get("users",ses["user"])


def member(user=Depends(current)):
    if not user:error(401,"Войдите в профиль")
    return user


def admin(user=Depends(member)):
    if user["role"]!="admin":error(403,"Нужна роль администратора")
    return user


def public_user(u):
    return None if u is None else {k:u[k] for k in ("username","role")}


class Account(BaseModel):
    username:str=Field(min_length=2,max_length=40)
    password:str=Field(min_length=8,max_length=256)


def password_hash(password,salt):
    return hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1).hex()


def make_account(name,password,role):
    if not re.fullmatch(r"[\w.-]{2,40}",name) or len(password)<8:
        raise ValueError("Ник — 2–40 букв, цифр или ._-. Пароль — от 8 символов.")
    salt=secrets.token_hex(16)
    return dict(username=name,key=name.casefold(),role=role,salt=salt,digest=password_hash(password,salt))


def setup_admin(name,password):
    existing=db.get("users",name.casefold())
    if existing:
        if not hmac.compare_digest(existing["digest"],password_hash(password,existing["salt"])):
            raise SystemExit("Incorrect account password")
        existing["role"]="admin";db.put("users",existing["key"],existing)
    else:
        user=make_account(name,password,"admin")
        if not db.put("users",user["key"],user,create=True):raise SystemExit("Account already exists")
    print("Administrator ready:",name)


def session(u,request,response):
    raw=secrets.token_urlsafe(32)
    previous=request.cookies.get(cookie)
    if previous:db.delete("sessions",token_id(previous))
    db.put("sessions",token_id(raw),dict(user=u["key"],expires=int(time.time())+86400*30))
    response.set_cookie(cookie,raw,max_age=86400*30,httponly=True,samesite="lax",secure=request.url.scheme=="https" or os.getenv("HARDWARE_LAB_HTTPS")=="1")
    return public_user(u)


@app.get("/api/health")
def health():
    return {"status":"ok","service":"hardware-lab"}


@app.get("/api/me")
def me(u=Depends(current)):
    return {"user":public_user(u)}


@app.post("/api/register",status_code=201)
def register(data:Account,request:Request,response:Response):
    try:u=make_account(data.username.strip(),data.password,"user")
    except ValueError as exc:error(422,str(exc))
    if not db.put("users",u["key"],u,create=True):error(409,"Ник уже занят")
    return session(u,request,response)


@app.post("/api/login")
def login(data:Account,request:Request,response:Response):
    key=request.client.host if request.client else "local"
    with login_lock:
        row=attempts[key]; now=time.monotonic()
        while row and row[0]<now-60:row.popleft()
        if len(row)>=20:error(429,"Повторите вход через минуту")
        row.append(now)
    u=db.get("users",data.username.strip().casefold())
    digest=password_hash(data.password,u["salt"] if u else "0"*32)
    if not u or not hmac.compare_digest(digest,u["digest"]):error(401,"Проверьте ник и пароль")
    return session(u,request,response)


@app.post("/api/logout")
def logout(request:Request,response:Response):
    db.delete("sessions",token_id(request.cookies.get(cookie,"")))
    response.delete_cookie(cookie)
    return {"ok":True}


@app.get("/api/categories")
def categories():
    return db.all("categories")


@app.get("/api/catalog")
def catalog(q:str="",category:str="",brand:str="",series:str="",feature:str="",platform:str="",switch_type:str="",shape:str="",sort:str="catalog"):
    cat_names={c["id"]:c["name"] for c in db.all("categories")}
    result=[]
    for d in db.all("devices"):
        if not d["published"] or any(value and d.get(field)!=value for field,value in
                [("category",category),("brand",brand),("series",series),("platform",platform),("shape",shape)]):continue
        if feature and feature not in d.get("features",[]):continue
        if switch_type and switch_type!=d["specs"].get("Тип свитча"):continue
        if q and not matches({**d,"aliases":[*d["aliases"],cat_names.get(d["category"],"")]},q):continue
        result.append(card(d))
    if sort=="name":result.sort(key=lambda d:d["title"].casefold())
    if sort=="year":result.sort(key=lambda d:-(d["year"] or 0))
    if sort=="old":result.sort(key=lambda d:d["year"] or 10000)
    return result


@app.get("/api/devices/{slug}")
def get_device(slug):
    return public_device(device(slug))


class Answers(BaseModel):
    answers:dict[str,list[int]]


class Repair(BaseModel):
    index:int
    part:str
    action:str
    followup:str=""


def event(user,kind,slug,fields):
    if user:
        db.put("attempts",secrets.token_hex(16),{"owner":user["key"],"kind":kind,"slug":slug,"time":int(time.time()),**fields})


@app.post("/api/devices/{slug}/quiz")
def grade(slug:str,body:Answers,u=Depends(current)):
    d=device(slug); rows=[]
    for q in d["quiz"]:
        response=body.answers.get(q["id"],[])
        correct=sorted(response)==sorted(q["answer"]) if q["kind"]=="multiple" else response==q["answer"]
        rows.append(dict(id=q["id"],correct=correct,answer=q["answer"],explanation=q["explanation"]))
    score=sum(x["correct"] for x in rows)
    event(u,"quiz",slug,{"score":score,"total":len(rows)})
    return {"score":score,"total":len(rows),"results":rows}


@app.post("/api/devices/{slug}/repair")
def repair(slug:str,body:Repair,u=Depends(current)):
    d=device(slug)
    if not 0<=body.index<len(d["faults"]):error(422,"Неизвестный сценарий")
    fault = d["faults"][body.index]
    diagnosed = (fault["part"], fault["action"]) == (body.part, body.action)
    if not diagnosed:
        hint = fault["cause"] if fault["part"] == body.part else "Сопоставьте симптом с назначением выбранной детали."
        event(u, "repair", slug, {"score": 0, "total": 1})
        return {"correct": False, "complete": False, "hint": hint, "action": ""}

    if fault.get("followup") and body.followup != fault["followup"]:
        return {
            "correct": not body.followup, "complete": False,
            "hint": fault["cause"] if not body.followup else "Выберите действие, которое устраняет найденную причину.",
            "action": fault["action"], "choices": fault["followup_options"],
        }

    event(u, "repair", slug, {"score": 1, "total": 1})
    return {"correct": True, "complete": True, "hint": fault.get("verification") or fault["cause"],
            "action": fault.get("followup") or fault["action"]}


@app.get("/api/profile")
def profile(u=Depends(member)):
    owner=u["key"]
    return {bucket:sorted(db.mine(bucket,owner),key=lambda d:d.get("time",0),reverse=True) for bucket in ("favorites","history","progress","attempts","comparisons")}


class Flag(BaseModel):
    enabled:bool


def save_record(bucket,u,key,fields):
    db.put(bucket,u["key"]+"/"+key,dict(owner=u["key"],time=int(time.time()),**fields))


@app.put("/api/favorites/{slug}")
def favorite(slug:str,body:Flag,u=Depends(member)):
    device(slug)
    if body.enabled:save_record("favorites",u,slug,{"slug":slug})
    else:db.delete("favorites",u["key"]+"/"+slug)
    return {"enabled":body.enabled}


@app.put("/api/history/{slug}")
def viewed(slug:str,u=Depends(member)):
    device(slug);save_record("history",u,slug,{"slug":slug})
    return {"ok":True}


class Progress(BaseModel):
    direction:str
    completed:int=Field(ge=0)


@app.put("/api/progress/{slug}")
def progress(slug:str,body:Progress,u=Depends(member)):
    d=device(slug)
    if body.direction not in ("assembly","disassembly") or body.completed>len(d["steps"]):error(422,"Недопустимый шаг")
    save_record("progress",u,slug+"/"+body.direction,{"slug":slug,**body.model_dump(),"total":len(d["steps"])})
    return {"ok":True}


class Pair(BaseModel):
    first:str
    second:str


@app.put("/api/comparisons")
def save_pair(body:Pair,u=Depends(member)):
    a,b=device(body.first),device(body.second)
    if a["slug"]==b["slug"] or a["category"]!=b["category"]:error(422,"Выберите разные модели одной категории")
    save_record("comparisons",u,"/".join(sorted([body.first,body.second])),body.model_dump())
    return {"ok":True}


@app.get("/api/admin/content")
def admin_content(u=Depends(admin)):
    return {"devices":[{"slug":d["slug"],"title":d["title"],"published":d["published"]} for d in db.all("devices")],"categories":db.all("categories"),"brands":db.all("brands")}


@app.get("/api/admin/devices/{slug}")
def edit_device(slug:str,u=Depends(admin)):
    return db.get("devices",slug) or error(404,"Устройство не найдено")


@app.put("/api/admin/devices/{slug}")
def save_device(slug:str,d:Device,u=Depends(admin)):
    if slug!=d.slug or not db.get("categories",d.category) or not db.get("brands",d.brand.casefold()):
        error(422,"Проверьте адрес модели, категорию и бренд")
    data=d.model_dump();data["revision"]+=1
    if not db.put("devices",slug,data,create=d.revision==0,expected=d.revision if d.revision else None):
        error(409,"Копия устарела. Откройте свежую версию перед сохранением.")
    return data


class Category(BaseModel):
    id:str=Field(pattern=r"^[a-z0-9-]{1,60}$")
    name:str=Field(min_length=1,max_length=90)
    description:str=Field(max_length=1000,default="")
    icon:str="chip"


@app.put("/api/admin/categories")
def category(body:Category,u=Depends(admin)):
    db.put("categories",body.id,body.model_dump());return body


class Brand(BaseModel):
    name:str=Field(min_length=1,max_length=90)


@app.put("/api/admin/brands")
def brand(body:Brand,u=Depends(admin)):
    db.put("brands",body.name.casefold(),body.model_dump());return body


def validate_gltf(doc):
    if doc.get("asset",{}).get("version")!="2.0" or not doc.get("scenes"):error(422,"Требуется glTF 2.0 со сценой")
    for item in [*doc.get("buffers",[]),*doc.get("images",[])]:
        uri=item.get("uri","")
        if uri and not uri.startswith(("data:application/octet-stream;base64,","data:application/gltf-buffer;base64,","data:image/png;base64,","data:image/jpeg;base64,","data:image/webp;base64,")):
            error(422,"Встройте текстуры и буферы в файл GLB/glTF")


def validate_media(ext,data):
    if ext=="glb":
        if len(data)<20 or data[:4]!=b"glTF" or struct.unpack_from("<II",data,4)!=(2,len(data)) or data[16:20]!=b"JSON":error(422,"Некорректный GLB")
        size=struct.unpack_from("<I",data,12)[0]
        if size>len(data)-20:error(422,"Повреждён заголовок GLB")
        validate_gltf(json.loads(data[20:20+size]))
    elif ext=="gltf":validate_gltf(json.loads(data))
    else:
        valid={"png":data.startswith(b"\x89PNG\r\n\x1a\n"),"jpg":data.startswith(b"\xff\xd8\xff"),"webp":data[:4]==b"RIFF" and data[8:12]==b"WEBP","wav":data[:4]==b"RIFF" and data[8:12]==b"WAVE","ogg":data.startswith(b"OggS"),"mp3":data.startswith(b"ID3") or data[:1]==b"\xff"}
        if not valid.get(ext):error(422,"Содержимое не соответствует формату файла")


def bucket_client():
    import boto3
    return boto3.client("s3",endpoint_url=os.getenv("HARDWARE_LAB_S3_ENDPOINT"),region_name=os.getenv("AWS_DEFAULT_REGION"))


@app.post("/api/admin/media")
async def upload(request:Request,name:str,u=Depends(admin)):
    ext=Path(name.lower()).suffix.lstrip(".")
    if ext not in MEDIA_TYPES:error(415,"Неподдерживаемый тип медиа")
    data=bytearray()
    async for chunk in request.stream():
        if len(data)+len(chunk)>32*1024*1024:error(413,"Лимит файла — 32 МБ")
        data.extend(chunk)
    try:validate_media(ext,bytes(data))
    except (ValueError,TypeError,AttributeError,KeyError,IndexError):error(422,"Не удалось прочитать медиа")
    filename=hashlib.sha256(data).hexdigest()+"."+ext
    bucket=os.getenv("HARDWARE_LAB_S3_BUCKET")
    if bucket:
        await asyncio.to_thread(bucket_client().put_object,Bucket=bucket,Key="hardware-lab/"+filename,Body=bytes(data),ContentType=MEDIA_TYPES[ext])
    else:
        folder=db.home/"media";folder.mkdir(exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:
            tmp.write(data)
        os.replace(tmp.name,folder/filename)
    return {"url":"/media/"+filename}


@app.get("/media/{filename}")
def media(filename:str):
    if not re.fullmatch(r"[0-9a-f]{64}\.(glb|gltf|jpg|webp|png|wav|mp3|ogg)",filename):error(404,"Медиа не найдено")
    local=db.home/"media"/filename
    if local.is_file():return FileResponse(local,media_type=MEDIA_TYPES[filename.rsplit(".",1)[1]])
    bucket=os.getenv("HARDWARE_LAB_S3_BUCKET")
    if not bucket:error(404,"Медиа не найдено")
    url=bucket_client().generate_presigned_url("get_object",Params={"Bucket":bucket,"Key":"hardware-lab/"+filename},ExpiresIn=3600)
    return RedirectResponse(url,headers={"Cache-Control":"private, max-age=300"})


app.mount("/",StaticFiles(directory=ROOT/"static",html=True),name="web")
