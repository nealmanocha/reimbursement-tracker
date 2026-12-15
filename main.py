from fastapi import FastAPI
from db import get_connection

app = FastAPI()

@app.get("/")
def home():
    return {"message": "hey"}

@app.get("/users")
def list_users():
    with get_connection() as conn:
        rows = conn.execute("SELECT id, name, role FROM users").fetchall()

    user_list = []
    for user_id, name, role in rows:
        user_list.append({"id": user_id, "name": name, "role": role})
    return user_list