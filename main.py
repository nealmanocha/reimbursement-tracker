from fastapi import FastAPI
from db import get_connection
from datetime import date            
from decimal import Decimal          
from pydantic import BaseModel      

app = FastAPI()

class RequestCreate(BaseModel):     
    item: str
    amount: Decimal
    purchase_date: date
    description: str | None = None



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


@app.post("/requests")
@app.post("/requests")
def create_request(req: RequestCreate):
    submitted_by = 2  # TEMPORARY: hardcoded as Neal until we add login

    with get_connection() as conn:
        row = conn.execute(
            """
            INSERT INTO requests (item, amount, purchase_date, description, submitted_by)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, status, created_at
            """,
            (req.item, req.amount, req.purchase_date, req.description, submitted_by),
        ).fetchone()

    request_id, status, created_at = row
    return {"id": request_id, "status": status, "created_at": created_at}