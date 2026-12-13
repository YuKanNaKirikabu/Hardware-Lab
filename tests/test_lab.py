import json
import os
import struct
import shutil
import subprocess
import tempfile
import unittest
from collections import Counter
from unittest.mock import patch

from fastapi.testclient import TestClient

from hardwarelab.catalog import ROOT, seed_devices
from hardwarelab.models import Device


class HardwareLabTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        scratch = tempfile.TemporaryDirectory()
        cls.addClassCleanup(scratch.cleanup)
        environment = patch.dict(os.environ, {
            "HARDWARE_LAB_DATA": scratch.name, "HARDWARE_LAB_MONGO_URI": "",
            "HARDWARE_LAB_S3_BUCKET": "", "HARDWARE_LAB_HTTPS": "0",
        })
        environment.start()
        cls.addClassCleanup(environment.stop)
        from hardwarelab import server
        from hardwarelab.store import Store

        cls.server = server
        database = patch.object(server, "db", Store())
        database.start()
        cls.addClassCleanup(database.stop)
        cls.devices = seed_devices()

    def test_assets_and_named_model_nodes(self):
        for d in self.devices:
            with self.subTest(device=d["slug"]):
                Device.model_validate(d)
                data = (ROOT / "static" / d["model"].lstrip("/")).read_bytes()
                magic, version, size, length, chunk = struct.unpack_from("<4sIII4s", data)
                self.assertEqual((magic, version, size, chunk), (b"glTF", 2, len(data), b"JSON"))
                gltf = json.loads(data[20:20 + length])
                names = {node.get("name") for node in gltf["nodes"]}
                self.assertFalse({p["node"] for p in d["parts"]} - names)
                self.assertTrue(gltf["meshes"] and gltf["textures"])
                for mesh in gltf["meshes"]:
                    for primitive in mesh["primitives"]:
                        self.assertTrue({"POSITION", "NORMAL", "TEXCOORD_0"} <= primitive["attributes"].keys())
                for animation in gltf.get("animations", []):
                    self.assertTrue(animation["channels"])
                    for channel in animation["channels"]:
                        self.assertLess(channel["target"]["node"], len(gltf["nodes"]))
                self.assertTrue(d["gallery"])
                paths = [d["cover"]] + [v["url"] for v in d["gallery"]]
                paths.extend(v["preview"] for v in d["colors"] if v.get("preview"))
                for path in paths:
                    self.assertEqual((ROOT / "static" / path[1:]).read_bytes()[8:12], b"WEBP")
                for sample in d["audio"]:
                    self.assertEqual((ROOT / "static" / sample["url"][1:]).read_bytes()[8:12], b"WAVE")

    def test_product_scenes(self):
        for d in self.devices:
            if d["shape"] in {"lite", "gba", "gbc"}:
                continue
            with self.subTest(device=d["slug"]):
                path = ROOT / "static" / d["model"].lstrip("/")
                self.assertLess(path.stat().st_size, 32 * 1024 * 1024)
                with path.open("rb") as stream:
                    length = struct.unpack_from("<I", stream.read(20), 12)[0]
                    scene = json.loads(stream.read(length))
                roots = [scene["nodes"][i] for i in scene["scenes"][0]["nodes"]]
                self.assertEqual({p["node"] for p in d["parts"]}, {n["name"] for n in roots})
                self.assertTrue(all(n["extras"]["assembly"] == "catalog" for n in roots))
                self.assertEqual(len(roots[0]["extras"]["photoView"]), 3)
                for n in roots:
                    self.assertEqual(len(n["extras"]["offset"]), 3)
                    mesh = scene["nodes"][n["children"][0]]["mesh"]
                    self.assertTrue(scene["meshes"][mesh]["primitives"])
                images = {img["name"] for img in scene["images"]}
                self.assertTrue(images.intersection({"grain", "brush"}))
                if d["profile"] in {"battery", "fold", "hybrid", "tower"} or d["shape"] == "monitor":
                    self.assertIn("display", images)
                if d["profile"] == "guitar":
                    self.assertIn(d["color"], {m["name"] for m in scene["materials"]})
                for material in scene["materials"]:
                    if material["name"].startswith("legends "):
                        self.assertEqual(material["alphaMode"], "MASK")

    def test_controller_surfaces_and_pivots(self):
        pads = [d for d in self.devices if d["profile"] == "pad"]
        self.assertTrue(pads)
        for d in pads:
            with self.subTest(device=d["slug"]):
                with (ROOT / "static" / d["model"].lstrip("/")).open("rb") as stream:
                    length = struct.unpack_from("<I", stream.read(20), 12)[0]
                    scene = json.loads(stream.read(length))
                maps = set()
                for material in scene["materials"]:
                    if "normalTexture" in material:
                        ref = material["normalTexture"]
                        source = scene["textures"][ref["index"]]["source"]
                        image = scene["images"][source]
                        self.assertEqual(image["mimeType"], "image/png")
                        self.assertGreater(ref.get("scale", 1), 0)
                        maps.add(image["name"])
                self.assertIn("rubber-weave", maps)
                if d["shape"] in {"sense", "edge"}:
                    self.assertIn("grip-symbols", maps)
                if d["shape"] not in {"ds1", "ds2", "ds3"}:
                    self.assertIn("grip-stipple", maps)
                ext = "KHR_materials_clearcoat"
                self.assertIn(ext, scene.get("extensionsUsed", []))
                self.assertTrue(any(ext in m.get("extensions", {}) for m in scene["materials"]))
                # Each trigger and joystick must still rotate about its own pivot.
                clips = {a["name"]: a for a in scene["animations"]}
                for group in ("sticks", "triggers"):
                    channels = clips["mechanism-" + group]["channels"]
                    targets = {scene["nodes"][c["target"]["node"]]["name"]
                               for c in channels if c["target"]["path"] == "rotation"}
                    self.assertEqual(targets, {group + "__" + side + "_geometry"
                                               for side in ("left", "right")})
                self.assertEqual(clips["mechanism-buttons"]["channels"][0]["target"]["path"], "translation")

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста отделки")
    def test_controller_finishes(self):
        pads = [d for d in self.devices if d["profile"] == "pad"]
        subprocess.run(["node", str(ROOT / "tests" / "finishes.mjs")],
                       input=json.dumps(pads).encode(), check=True, timeout=30)

    def test_lite_assembly_paths(self):
        lite = next(d for d in self.devices if d["slug"] == "nintendo-switch-lite")
        blob = (ROOT / "static" / lite["model"][1:]).read_bytes()
        length = struct.unpack_from("<I", blob, 12)[0]
        scene = json.loads(blob[20:20 + length])
        nodes = {n["name"]: n for n in scene["nodes"] if "extras" in n}
        self.assertEqual(set(nodes), {n["id"] for n in lite["parts"]})
        self.assertEqual(len(nodes), 42)
        seats = [m["name"] for m in scene["materials"] if m["name"].startswith("bolt_")]
        self.assertEqual(len(seats), 48)
        self.assertEqual(len(set(seats)), 48)
        for part_id, root in nodes.items():
            shape = scene["meshes"][scene["nodes"][root["children"][0]]["mesh"]]
            for primitive in shape["primitives"]:
                mat = scene["materials"][primitive["material"]]["name"]
                if mat.startswith("bolt_"):
                    self.assertTrue(mat.startswith("bolt_" + part_id + "_"))
                    seats.remove(mat)
        self.assertFalse(seats)
        linked = {link[k] for link in lite["connections"] for k in ("a", "b")}
        self.assertEqual(set(nodes), linked)
        self.assertGreaterEqual(len(scene["textures"]), 10)
        self.assertGreaterEqual(len(scene["materials"]), 30)
        self.assertGreaterEqual(len(lite["steps"]), 16)
        moves = [v for step in lite["steps"] for v in [step["part"], *step["also"]]]
        self.assertCountEqual(moves, set(nodes) - {"frame"})
        self.assertTrue({"mechanism-buttons", "mechanism-keyX", "mechanism-cooling"}
                        <= {a["name"] for a in scene["animations"]})
        # The full contact envelope must stay outside the glass throughout the stroke.
        def x_span(key):
            root = nodes[key]
            mesh = scene["meshes"][scene["nodes"][root["children"][0]]["mesh"]]
            bounds = [scene["accessors"][p["attributes"]["POSITION"]] for p in mesh["primitives"]]
            center = root["translation"][0]
            return center + min(b["min"][0] for b in bounds), center + max(b["max"][0] for b in bounds)
        left, right = x_span("screen")
        for key in ("buttons", "keyB", "keyY", "keyX", "rightStick", "leftStick", "dpad", "menu"):
            with self.subTest(key=key):
                self.assertEqual(nodes[key]["extras"]["offset"][:2], [0, 0])
                if key != "menu":  # System keys are a symmetric pair on opposite sides.
                    lo, hi = x_span(key)
                    self.assertTrue(lo > right or hi < left)

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста плат")
    def test_socket_movement(self):
        subprocess.run(["node", str(ROOT / "tests" / "sockets.mjs")], check=True, timeout=30)

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста плат")
    def test_exported_solder_joints(self):
        subprocess.run(["node", str(ROOT / "tests" / "pcb.mjs")], check=True, timeout=30)

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста разметки")
    def test_pcb_print(self):
        try:
            from tools import lite, pcb
        except ModuleNotFoundError as e:
            if e.name not in ("PIL", "numpy"):
                raise
            self.skipTest("Установите Pillow и NumPy для проверки текстур")
        for board in pcb.layouts("hdh", "sub", "agb", "cgb"):
            with self.subTest(board=board["code"]):
                atlas, labels, vias = pcb.draw_board(board, lite.font)
                self.assertGreater(vias, 0)
                self.assertGreater(len(labels), 10)
                by_name = {part["ref"] for part in board["parts"]}
                for i, (ref, (l, t, r, b)) in enumerate(labels):
                    by_name.remove(ref)
                    self.assertTrue(0 <= l < r < atlas.width and 0 <= t < b < atlas.height*2//3)
                    for other, (x, y, u, v) in labels[:i]:
                        self.assertTrue(r <= x or l >= u or b <= y or t >= v, (ref, other))

    def test_browser_revalidates_local_changes(self):
        with TestClient(self.server.app) as c:
            for path in ("/", "/styles.css", "/app.js", "/common.js", "/lab.js", "/viewer.js",
                         "/pcb-layout.js", "/board-plan.js", "/circuit.js"):
                with self.subTest(path=path):
                    response = c.get(path)
                    self.assertEqual(response.status_code, 200)
                    self.assertIn("no-cache", response.headers["cache-control"])
                    cached = c.get(path, headers={"If-None-Match": response.headers["etag"]})
                    self.assertEqual(cached.status_code, 304)
                    self.assertIn("no-cache", cached.headers["cache-control"])
            self.assertEqual(c.get("/api/health").headers["cache-control"], "no-store")

    def test_catalog_and_all_quizzes(self):
        with TestClient(self.server.app) as c:
            self.assertEqual(c.get("/").status_code, 200)
            self.assertEqual(c.get("/api/health").json()["status"], "ok")
            rows = c.get("/api/catalog").json()
            self.assertEqual(Counter(r["category"] for r in rows),
                             dict(nintendo=19, controllers=10, guitars=3, keyboards=5, pc=15))
            self.assertEqual(len(c.get("/api/catalog", params={"switch_type": "Linear"}).json()), 1)
            lite = c.get("/api/catalog", params={"q": "свитч лайт"}).json()
            self.assertIn("nintendo-switch-lite", [r["slug"] for r in lite])
            self.assertTrue(c.get("/api/catalog", params={"q": "мембраны"}).json())
            self.assertEqual(c.get("/api/catalog", params={"q": "no such device 000"}).json(), [])
            formats = set()
            for d in self.devices:
                path = "/api/devices/" + d["slug"]
                with self.subTest(device=d["slug"]):
                    public = c.get(path).json()
                    self.assertTrue(all("answer" not in q for q in public["quiz"]))
                    formats.update(q["kind"] for q in public["quiz"])
                    answers = {q["id"]: q["answer"] for q in d["quiz"]}
                    result = c.post(path + "/quiz", json={"answers": answers}).json()
                    self.assertEqual((result["score"], result["total"]), (len(d["quiz"]), len(d["quiz"])))
            self.assertEqual(len(formats), 7)

    def test_account_progress_and_isolation(self):
        account = {"username": "student-one", "password": "testing-only-123"}
        with TestClient(self.server.app) as c:
            self.assertEqual(c.post("/api/register", json=account).status_code, 201)
            self.assertEqual(c.post("/api/register", json=account).status_code, 409)
            self.assertEqual(c.get("/api/admin/content").status_code, 403)
            c.put("/api/favorites/desktop-am4", json={"enabled": True})
            c.put("/api/history/desktop-am4")
            c.put("/api/progress/desktop-am4", json={"direction": "assembly", "completed": 3})
            c.put("/api/comparisons", json={"first": "dualsense", "second": "dualsense-edge"})
            d = next(d for d in self.devices if d["slug"] == "desktop-am4")
            fault = d["faults"][0]
            payload = {"index": 0, "part": fault["part"], "action": fault["action"]}
            self.assertTrue(c.post("/api/devices/desktop-am4/repair", json=payload).json()["complete"])
            c.post("/api/logout")
            self.assertEqual(c.get("/api/profile").status_code, 401)
            self.assertEqual(c.post("/api/login", json=account).status_code, 200)
            profile = c.get("/api/profile").json()
            self.assertEqual(profile["progress"][0]["completed"], 3)
            self.assertEqual([x["slug"] for x in profile["favorites"]], ["desktop-am4"])
            for key in ["attempts", "comparisons", "history"]:
                self.assertEqual(len(profile[key]), 1)
            invalid = c.put("/api/progress/desktop-am4", json={"direction": "assembly", "completed": 999})
            self.assertEqual(invalid.status_code, 422)
        with TestClient(self.server.app) as other:
            other.post("/api/register", json={"username": "student-two", "password": "testing-only-456"})
            self.assertFalse(any(other.get("/api/profile").json().values()))

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста интерактивного стола")
    def test_practice(self):
        lite = next(d for d in self.devices if d["slug"] == "nintendo-switch-lite")
        subprocess.run(["node", str(ROOT / "tests" / "practice.mjs")],
                       input=json.dumps(lite).encode(), check=True, timeout=60)
        subprocess.run(["node", str(ROOT / "tests" / "camera.mjs")], check=True, timeout=30)

    @unittest.skipUnless(shutil.which("node"), "Требуется Node.js для теста консолей")
    def test_gameboy_workbenches(self):
        cards = [d for d in self.devices if d["slug"] in ("game-boy-advance", "game-boy-color")]
        self.assertEqual(len(cards), 2)
        for card in cards:
            with self.subTest(slug=card["slug"]):
                ids = {p["id"] for p in card["parts"]}
                self.assertEqual(ids, {c[k] for c in card["connections"] for k in ("a", "b")})
                self.assertTrue(all(len(f["readings"]) >= 3 for f in card["faults"]))
                self.assertEqual(len(card["faults"]), 6 if card["slug"] == "game-boy-advance" else 5)
        subprocess.run(["node", str(ROOT / "tests" / "gameboy.mjs")],
                       input=json.dumps(cards).encode(), check=True, timeout=30)

    def test_lite_diagnosis(self):
        d = next(d for d in self.devices if d["slug"] == "nintendo-switch-lite")
        self.assertEqual(len(d["faults"]), 14)
        self.assertEqual(len({case["part"] for case in d["faults"]}), 14)
        for case in d["faults"]:
            self.assertGreaterEqual(len(case["readings"]), 4)
            self.assertTrue(all(case["readings"].values()))
            self.assertNotIn(case["action"], case["alternatives"])
            self.assertTrue(case["followup"] and case["verification"])

    def test_two_stage_repair(self):
        with TestClient(self.server.app) as c:
            c.post("/api/register", json={"username": "repair-student", "password": "testing-only-789"})
            count = 0
            for d in self.devices:
                for index, fault in enumerate(d["faults"]):
                    if not fault.get("followup"):
                        continue
                    path = "/api/devices/" + d["slug"]
                    self.assertNotIn("followup", c.get(path).json()["faults"][index])
                    step = {"index": index, "part": fault["part"], "action": fault["action"]}
                    first = c.post(path + "/repair", json=step).json()
                    self.assertTrue(first["correct"])
                    self.assertFalse(first["complete"])
                    wrong = next(choice for choice in first["choices"] if choice != fault["followup"])
                    retry = c.post(path + "/repair", json={**step, "followup": wrong}).json()
                    self.assertFalse(retry["complete"])
                    self.assertEqual(len(c.get("/api/profile").json()["attempts"]), count)
                    final = c.post(path + "/repair", json={**step, "followup": fault["followup"]}).json()
                    self.assertTrue(final["correct"] and final["complete"])
                    count += 1
                    self.assertEqual(len(c.get("/api/profile").json()["attempts"]), count)
            self.assertEqual(count, 28)

    def test_editor_upload_and_revision(self):
        server = self.server
        server.setup_admin("test-editor", "only-for-tests")
        with TestClient(server.app) as editor:
            account = {"username": "test-editor", "password": "only-for-tests"}
            self.assertEqual(editor.post("/api/login", json=account).status_code, 200)
            source = editor.get("/api/admin/devices/dualsense").json()
            data = (ROOT / "static" / source["cover"][1:]).read_bytes()
            r = editor.post("/api/admin/media", params={"name": "cover.webp"}, content=data)
            self.assertEqual(r.status_code, 200, r.text)
            self.assertEqual(editor.get(r.json()["url"]).content, data)
            source.update(slug="test-controller", title="Test controller", revision=0,
                          published=False, cover=r.json()["url"])
            path = "/api/admin/devices/test-controller"
            public = "/api/devices/test-controller"
            result = editor.put(path, json=source)
            self.assertEqual(result.status_code, 200, result.text)
            self.assertEqual(editor.get(public).status_code, 404)
            first = result.json()
            changed = editor.put(path, json={**first, "published": True})
            self.assertEqual(changed.status_code, 200, changed.text)
            self.assertEqual(editor.get(public).json()["gallery"], source["gallery"])
            self.assertEqual(editor.put(path, json=first).status_code, 409)
            editor.put(path, json={**changed.json(), "published": False})
        with TestClient(server.app) as restarted:
            self.assertEqual(restarted.get(public).status_code, 404)


if __name__ == "__main__":
    unittest.main()
