import os
from datetime import datetime, timezone

from pymongo import ASCENDING, DESCENDING, MongoClient
import mongomock

_client = None
_database = None


def init_db():
    global _client, _database

    try:
        client = MongoClient(
            os.getenv("MONGO_URI", "mongodb://localhost:27017"),
            tz_aware=True,
            serverSelectionTimeoutMS=3000,
        )
        client.admin.command("ping")
    except Exception:
        client = mongomock.MongoClient()

    database = client[os.getenv("MONGO_DB_NAME", "reviewdb")]
    reviews = database["reviews"]
    reviews.create_index(
        [("user_id", ASCENDING), ("product_id", ASCENDING)],
        unique=True,
    )
    reviews.create_index([
        ("product_id", ASCENDING),
        ("created_at", DESCENDING),
        ("_id", DESCENDING),
    ])

    if reviews.count_documents({}) == 0:
        now = datetime.now(timezone.utc)
        reviews.insert_many([
            {
                "product_id": 1,
                "user_id": 1,
                "rating": 5,
                "comment": "Produk bagus, kemasannya rapi dan sesuai gambar.",
                "created_at": now,
                "updated_at": now,
            },
            {
                "product_id": 1,
                "user_id": 2,
                "rating": 4,
                "comment": "Pengirimannya cepat dan rasanya enak.",
                "created_at": now,
                "updated_at": now,
            },
            {
                "product_id": 2,
                "user_id": 1,
                "rating": 5,
                "comment": "Sangat cocok untuk camilan harian.",
                "created_at": now,
                "updated_at": now,
            },
        ])

    _client = client
    _database = database


def get_collection():
    if _database is None:
        raise RuntimeError("Database belum diinisialisasi")
    return _database["reviews"]
