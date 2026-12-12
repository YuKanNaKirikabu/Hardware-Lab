import re
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, Field, model_validator


class Part(BaseModel):
    id:str = Field(pattern=r"^[a-zA-Z0-9_-]+$")
    node:str = Field(min_length=1,max_length=150)
    name:str = Field(min_length=1)
    description:str = Field(min_length=1)
    internal:bool=False


class Step(BaseModel):
    part:str
    also:list[str]=Field(default_factory=list)
    remove:str = Field(min_length=1)
    install:str = Field(min_length=1)
    tool:str="Виртуальный стенд"
    warning:str=""
    clip:str=""


class Connection(BaseModel):
    a:str
    b:str
    kind:str
    label:str


class Fault(BaseModel):
    part:str
    title:str
    symptom:str
    cause:str
    action:str
    alternatives:list[str] = Field(min_length=1)
    difficulty:str="Базовая"
    warning:str=""
    followup:str=""
    followup_options:list[str]=Field(default_factory=list)
    verification:str=""
    readings:dict[str,str]=Field(default_factory=dict)


class Question(BaseModel):
    id:str
    kind:Literal["single","multiple","match","order","connection","model","scenario"]
    prompt:str
    options:list[str] = Field(min_length=2)
    answer:list[int] = Field(min_length=1)
    explanation:str
    labels:list[str]=Field(default_factory=list)


class MediaItem(BaseModel):
    name:str
    url:str


class Color(BaseModel):
    name:str
    hex:str=Field(pattern=r"^#[0-9a-fA-F]{6}$")
    preview:str=""


class Device(BaseModel):
    slug:str=Field(pattern=r"^[a-z0-9][a-z0-9-]{0,95}$")
    title:str=Field(min_length=1,max_length=150)
    brand:str=Field(min_length=1)
    category:str
    series:str
    year:int|None=None
    profile:str="module"
    shape:str="custom"
    color:str="#8290a4"
    specs:dict[str,str]
    fact:str
    summary:str
    description:str
    sources:list[str]=Field(default_factory=list)
    aliases:list[str]=Field(default_factory=list)
    features:list[str]=Field(default_factory=list)
    platform:str=""
    parts:list[Part]=Field(min_length=1)
    steps:list[Step]=Field(min_length=1)
    connections:list[Connection]=Field(default_factory=list)
    faults:list[Fault]=Field(min_length=1)
    care:list[str]
    colors:list[Color]=Field(default_factory=list)
    audio:list[MediaItem]=Field(default_factory=list)
    gallery:list[MediaItem]=Field(default_factory=list)
    quiz:list[Question]=Field(min_length=1)
    level:str="Базовый"
    model:str
    cover:str
    published:bool=False
    revision:int=0

    @model_validator(mode="after")
    def check_references(self):
        parts={p.id for p in self.parts}
        if len(parts)!=len(self.parts) or len({p.node for p in self.parts})!=len(parts):
            raise ValueError("ID и узлы деталей должны быть уникальными")
        refs=[v for s in self.steps for v in [s.part,*s.also]]+[f.part for f in self.faults]+[v for c in self.connections for v in (c.a,c.b)]
        if any(v not in parts for v in refs):
            raise ValueError("Неизвестная ссылка на деталь")
        if len({q.id for q in self.quiz})!=len(self.quiz):
            raise ValueError("ID вопросов должны различаться")
        for q in self.quiz:
            if len(set(q.options))!=len(q.options) or any(i<0 or i>=len(q.options) for i in q.answer):
                raise ValueError("Проверьте варианты и индексы правильных ответов")
            if q.kind=="match" and len(q.answer)!=len(q.labels):
                raise ValueError("Число пар должно совпадать")
            if q.kind=="model" and any(v not in parts for v in q.options):
                raise ValueError("Вопрос по модели должен ссылаться на ID деталей")
            if q.kind=="order" and sorted(q.answer)!=list(range(len(q.options))):
                raise ValueError("Порядок должен включать каждый вариант один раз")
        for fault in self.faults:
            if not (fault.followup or fault.followup_options or fault.verification):
                continue
            if (not fault.followup or not fault.verification or fault.followup not in fault.followup_options
                    or len(set(fault.followup_options)) < 2):
                raise ValueError("Для второго этапа укажите варианты, правильное действие и проверку результата")
        media=[self.model,self.cover,*[item.url for item in self.audio+self.gallery],*[c.preview for c in self.colors if c.preview]]
        if any(not re.fullmatch(r"/(?:assets/(?:audio|models|covers)|media)/[A-Za-z0-9_.-]+",v) for v in media):
            raise ValueError("Медиа должно быть загружено в проект")
        if any(urlsplit(url).scheme not in ("http","https") or not urlsplit(url).netloc for url in self.sources):
            raise ValueError("Укажите полный HTTP(S)-адрес источника")
        return self
