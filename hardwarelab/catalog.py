import json
import random
from copy import deepcopy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read_content(name):
    return json.loads((ROOT / "content" / f"{name}.json").read_text(encoding="utf-8"))


def assessment(device):
    rng = random.Random(device["slug"])
    parts, steps = device["parts"], device["steps"]
    first = parts[0]
    target = parts[min(2, len(parts) - 1)]
    conn = device["connections"][0]
    # A full assembly may have dozens of nodes. Keep answer lists usable.
    required = {target["id"], conn["a"], conn["b"], first["id"]}
    choices = parts
    if len(parts) > 15:
        choices = [p for p in parts if p["id"] in required] + [p for p in parts if p["id"] not in required][:4]
    names = {p["id"]: p["name"] for p in choices}

    questions = []

    def question(kind, prompt, choices, answers, explanation, labels=None):
        unique = list(dict.fromkeys(choices))
        rng.shuffle(unique)
        questions.append(dict(id=f"q{len(questions)+1}", kind=kind, prompt=prompt,
                              options=unique, answer=[unique.index(a) for a in answers],
                              explanation=explanation, labels=labels or []))

    question("single", f"Какую функцию выполняет {target['name'].lower()}?",
             [p["description"] for p in choices], [target["description"]], target["description"])
    question("multiple", "Какие два узла показаны в этой сцене?",
             [first["name"], target["name"], "Оптоволоконный делитель", "Радиолокационная антенна"],
             [first["name"], target["name"]], f"{first['name']} и {target['name']} присутствуют в перечне деталей.")
    match = parts[:min(3, len(parts))]
    question("match", "Сопоставьте назначение с деталью.", [p["name"] for p in match],
             [p["name"] for p in match], " ".join(p["description"] for p in match), [p["description"] for p in match])
    seq = [s["install"] for s in reversed(steps)][:3]
    if len(seq) > 1:
        question("order", "В каком порядке выполняются эти действия при сборке на стенде?",
                 seq, seq, " → ".join(seq))
    question("connection", f"С каким узлом связан элемент «{names[conn['a']]}» на пути «{conn['label']}»?",
             list(names.values()), [names[conn["b"]]], conn["label"])
    question("model", f"Укажите деталь на 3D-модели. {target['description']}", list(names), [target["id"]], target["name"])
    fault = device["faults"][0]
    question("scenario", fault["symptom"], [fault["action"], *fault["alternatives"]],
             [fault["action"]], fault["cause"])
    return questions


def seed_devices():
    profiles = read_content("profiles")
    devices = []
    for source in read_content("devices"):
        d = {**source, **deepcopy(profiles[source["profile"]])}
        p, shape = d["profile"], d["shape"]
        if p=="hybrid" and shape!="lite":
            magnetic=shape=="switch2"
            d["parts"].append(dict(id="joycons",node="joycons",name="Joy-Con 2" if magnetic else "Joy-Con",
                                   description="Съёмные модули ввода удерживаются магнитами." if magnetic else "Съёмные модули ввода сдвигаются по боковым направляющим.",internal=False))
            d["steps"].insert(0,dict(part="joycons",also=["buttons"],remove="Отсоединить боковые контроллеры",
                                     install="Присоединить боковые контроллеры",tool="Руки",
                                     warning="Удерживайте кнопку отсоединения и отведите контроллер в сторону." if magnetic else "Удерживайте кнопку фиксатора и сдвиньте контроллер вверх."))
            d["connections"].append(dict(a="joycons",b="board",kind="Данные",label="Контроллеры передают состояния кнопок и наклон стиков консоли."))
        if p=="switch" and shape=="blue":
            d["parts"].append(dict(id="jacket",node="jacket",name="Щёлкающая втулка",
                                   description="Подвижная втулка срывается с уступа и ударяет о корпус, создавая характерный щелчок.",internal=True))
            d["steps"].insert(2,dict(part="jacket",remove="Отделить втулку от штока",install="Совместить втулку и шток",tool="Пинцет",warning="Сохраните ориентацию втулки."))
            d["connections"].append(dict(a="stem",b="jacket",kind="Механика",label="На прямом ходе шток перемещает втулку щелчкового механизма."))
        if p == "pad":
            powered = d["specs"]["Питание"]
            power = next(part for part in d["parts"] if part["id"] == "power")
            power["name"] = {"От консоли":"Кабель питания и данных","Встроенный аккумулятор":"Аккумулятор"}.get(powered,"Батарейный блок AA")
            if powered == "Встроенный аккумулятор":
                d["steps"].insert(1, dict(part="power", remove="Отключить аккумулятор от платы", install="Подключить аккумулятор", tool="Пластиковая лопатка", warning="Захватывайте штекер за корпус."))
            elif powered != "От консоли":
                d["steps"].insert(0, dict(part="power", remove="Извлечь элементы AA", install="Вернуть элементы AA", tool="Руки", warning="Выключите контроллер."))
            if shape in ("sense", "edge"):
                next(x for x in d["parts"] if x["id"] == "triggers")["name"] = "Адаптивные триггеры"
        if p == "guitar":
            if shape == "lespaul":
                d["connections"].insert(1,dict(a="pickups",b="controls",kind="Сигнал",label="Каждый хамбакер связан со своей парой громкость / тон."))
                d["connections"][2] = dict(a="controls",b="selector",kind="Сигнал",label="Сигналы после регуляторов поступают на переключатель.")
                d["connections"][-1] = dict(a="selector",b="jack",kind="Сигнал",label="Общий выход переключателя ведёт к гнезду.")
            else:
                d["connections"].insert(2,dict(a="selector",b="controls",kind="Сигнал",label="Выбранная комбинация проходит через цепь регуляторов."))
        if p == "module":
            d["parts"][0].update(name=d["title"],description=d["fact"])
            d["parts"][1].update(name=d["specs"]["Интерфейс"],description="Точка установки или подключения для этого модуля.")
            d["connections"][0]["label"] = d["fact"]
        if p == "battery":
            next(x for x in d["parts"] if x["id"]=="power")["name"]="Батарейный отсек"
        d.update(id=d["slug"], published=True, revision=1, seed_version=3, model=f"/assets/models/{d['slug']}.glb",
                 cover=f"/assets/covers/{d['slug']}.webp", quiz=[], audio=[],
                 summary=d["fact"], description=source.get("description", d["fact"]),
                 level="Средний" if p in ("tower","hybrid","fold") else "Базовый")
        if p in ("guitar","keyboard","switch"):
            if p == "guitar":
                positions = {"strat":["Бридж","Бридж + середина","Середина","Середина + гриф","Гриф"],
                             "tele":["Бридж","Бридж + гриф","Гриф"],"lespaul":["Бридж","Оба хамбакера","Гриф"]}[shape]
                d["audio"]=[dict(name=label,url=f"/assets/audio/{shape}-{i}.wav") for i,label in enumerate(positions)]
            else:
                types=[shape] if p=="switch" else ["red","brown","blue"]
                d["audio"]=[dict(name="MX "+typ.title(),url="/assets/audio/mx-"+typ+".wav") for typ in types]
        d.setdefault("aliases",[])
        d.setdefault("colors",[])
        d["gallery"] = [{"name": "Узлы в разнесённом виде", "url": f"/assets/covers/{d['slug']}-parts.webp"}]
        for i, finish in enumerate(d["colors"]):
            finish["preview"] = d["cover"] if i == 0 else f"/assets/covers/{d['slug']}-finish-{i}.webp"
        if p == "keyboard":
            d["faults"][0].update(
                followup="Отключить USB и установить исправный совместимый свитч в исходную позицию.",
                followup_options=["Заменить кейкап.", "Отключить USB и установить исправный совместимый свитч в исходную позицию.", "Переставить стабилизаторы."],
                verification="Дефект переместился со старым свитчем. После замены серия одиночных нажатий регистрируется без повторов.",
            )
        if shape == "edge":
            d["sources"].append("https://www.playstation.com/en-us/support/hardware/edge-replace-stick/")
            d["faults"][0].update(
                followup="Выключить контроллер, отключить USB, снять переднюю накладку и заменить модуль через рычаг.",
                followup_options=["Изменить усилие задних кнопок.", "Выключить контроллер, отключить USB, снять переднюю накладку и заменить модуль через рычаг.", "Открутить мотор вибрации."],
                verification="Контрольный сменный модуль возвращается к центру. Рычаг опущен, накладка защёлкнута до включения.",
            )
        if p == "module":
            d["description"]=d["title"]+" подключается через "+d["specs"]["Интерфейс"]+". На сцене можно отдельно выбрать узел и ответную часть соединения."
        if d["slug"] == "nintendo-switch-lite":
            from .lite import enrich
            enrich(d)
        elif d["slug"] in ("game-boy-advance","game-boy-color"):
            from .gameboy import enrich as enrich_gameboy
            enrich_gameboy(d)
        d["quiz"]=assessment(d)
        devices.append(d)
    return devices


def public_device(device):
    d = dict(device)
    d["quiz"] = [{k:v for k,v in q.items() if k not in ("answer","explanation")} for q in d["quiz"]]
    faults = []
    for i, fault in enumerate(d["faults"]):
        choices = [fault["action"], *fault["alternatives"]]
        random.Random(f"{d['slug']}/{i}").shuffle(choices)
        faults.append({k:v for k,v in fault.items() if k not in ("action","alternatives","followup","followup_options","verification")}
                      | {"choices":choices})
    d["faults"]=faults
    return d


def card(d):
    return {k:d.get(k) for k in ("slug","title","brand","category","series","year","profile","shape","cover","summary","features","level","specs","colors","platform","aliases","revision")} | {"part_count":len(d["parts"]), "step_count":len(d["steps"])}


def matches(d, query):
    fields = [d["title"],d["brand"],d["series"],d["category"],*d["aliases"],*d.get("features",[]),
              *d["specs"].values(),*(part["name"] for part in d["parts"])]
    haystack = " ".join(map(str,fields)).casefold().replace("ё","е")
    return all(token in haystack for token in query.casefold().replace("ё","е").split())
