from fastapi import FastAPI, HTTPException   # ← add HTTPException to this existing line
from typing import Literal                    # ← new line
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


class StatusUpdate(BaseModel):
    status: Literal["paid", "declined"]

@app.patch("/requests/{request_id}")
def update_status(request_id: int, update: StatusUpdate):
    with get_connection() as conn:
        row = conn.execute(
            """
            UPDATE requests
            SET status = %s, resolved_at = now()
            WHERE id = %s AND status = 'pending'
            RETURNING id, status, resolved_at
            """,
            (update.status, request_id),
        ).fetchone()

    # TODO 1: if row is None, raise an HTTPException with status_code=404
    #         and a detail message like "Request not found or already resolved"
    # TODO 2: unpack row and return a dictionary (same pattern as create_request)

    if not row:
        raise HTTPException(status_code=404, detail="Request not found or already resolved") 
    
    request_id, status, resolved_at = row
    return {"id": request_id, "status": status, "resolved_at": resolved_at}
    