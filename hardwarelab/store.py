"""Document storage. SQLite works offline. MongoDB uses the same keys and revisions."""
import json
import os
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from .catalog import ROOT


class Store:
    def __init__(self):
        self.home = Path(os.getenv("HARDWARE_LAB_DATA") or ROOT / ".runtime")
        self.home.mkdir(parents=True, exist_ok=True)
        self.file = self.home / "lab.sqlite3"
        self.mongo = None
        uri = os.getenv("HARDWARE_LAB_MONGO_URI")
        if uri:
            from pymongo import MongoClient
            self.mongo = MongoClient(uri, serverSelectionTimeoutMS=7000)[os.getenv("HARDWARE_LAB_DB","hardware_lab")]
        else:
            with self.connect() as db:
                db.execute("PRAGMA journal_mode=WAL")
                db.execute("CREATE TABLE IF NOT EXISTS docs (bucket TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(bucket,id))")

    @contextmanager
    def connect(self):
        # The sqlite3 context manager ends the transaction but leaves the file open.
        with closing(sqlite3.connect(self.file, timeout=15)) as connection, connection:
            yield connection

    def seed(self, buckets):
        """Insert missing content in a batch and preserve edits made in the CMS."""
        if self.mongo is not None:
            from pymongo import UpdateOne
            for bucket, items in buckets.items():
                changes = [UpdateOne({"_id": key}, {"$setOnInsert": doc}, upsert=True)
                           for key, doc in items.items()]
                if changes:
                    self.mongo[bucket].bulk_write(changes)
                if bucket == "devices":
                    upgrades = [UpdateOne({"_id": key, "id": key, "revision": 1,
                                          "$or": [{"seed_version": {"$exists": False}}, {"seed_version": {"$lt": doc["seed_version"]}}]},
                                         {"$set": doc}) for key, doc in items.items()]
                    if upgrades:
                        self.mongo[bucket].bulk_write(upgrades)
            return
        rows = [(bucket, key, json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
                for bucket, items in buckets.items() for key, doc in items.items()]
        with self.connect() as connection:
            connection.executemany(
                """INSERT INTO docs VALUES (?, ?, ?) ON CONFLICT(bucket,id) DO UPDATE SET body=excluded.body
                   WHERE docs.bucket='devices' AND json_extract(docs.body,'$.id')=docs.id
                   AND json_extract(docs.body,'$.revision')=1
                   AND coalesce(json_extract(docs.body,'$.seed_version'),0)<json_extract(excluded.body,'$.seed_version')""",
                rows,
            )

    def get(self, bucket, key):
        if self.mongo is not None:
            row = self.mongo[bucket].find_one({"_id":key},{"_id":0})
            return row
        with self.connect() as db:
            row = db.execute("SELECT body FROM docs WHERE bucket=? AND id=?",(bucket,key)).fetchone()
        return json.loads(row[0]) if row else None

    def all(self, bucket):
        if self.mongo is not None:
            return list(self.mongo[bucket].find({},{"_id":0}))
        with self.connect() as db:
            return [json.loads(row[0]) for row in db.execute("SELECT body FROM docs WHERE bucket=? ORDER BY rowid",(bucket,))]

    def put(self, bucket, key, doc, expected=None, create=False):
        if self.mongo is not None:
            from pymongo.errors import DuplicateKeyError
            if create:
                try:
                    self.mongo[bucket].insert_one({"_id":key,**doc})
                    return True
                except DuplicateKeyError:
                    return False
            query = {"_id":key}
            if expected is not None:
                query["revision"]=expected
            res=self.mongo[bucket].replace_one(query,doc,upsert=expected is None)
            return res.matched_count>0 or res.upserted_id is not None
        raw=json.dumps(doc,ensure_ascii=False,separators=(",",":"))
        with self.connect() as db:
            if create:
                cur=db.execute("INSERT OR IGNORE INTO docs VALUES(?,?,?)",(bucket,key,raw))
            elif expected is not None:
                cur=db.execute("UPDATE docs SET body=? WHERE bucket=? AND id=? AND json_extract(body,'$.revision')=?",(raw,bucket,key,expected))
            else:
                cur=db.execute("INSERT INTO docs VALUES(?,?,?) ON CONFLICT(bucket,id) DO UPDATE SET body=excluded.body",(bucket,key,raw))
            return cur.rowcount==1

    def delete(self,bucket,key):
        if self.mongo is not None:
            self.mongo[bucket].delete_one({"_id":key})
        else:
            with self.connect() as db:
                db.execute("DELETE FROM docs WHERE bucket=? AND id=?",(bucket,key))

    def mine(self,bucket,owner):
        if self.mongo is not None:
            return list(self.mongo[bucket].find({"owner":owner},{"_id":0}))
        with self.connect() as db:
            return [json.loads(row[0]) for row in db.execute("SELECT body FROM docs WHERE bucket=? AND json_extract(body,'$.owner')=?",(bucket,owner))]
