from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException, Depends, UploadFile
from extract import extract_receipt
from auth import get_current_user
from typing import Literal
from db import get_connection
from datetime import date
from decimal import Decimal
from pydantic import BaseModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class RequestCreate(BaseModel):
    item: str
    amount: Decimal
    purchase_date: date
    description: str | None = None


@app.get("/")
def home():
    return {"message": "hey"}


@app.get("/users")
def list_users(user: dict = Depends(get_current_user)):
    with get_connection() as conn:
        rows = conn.execute("SELECT id, name, role FROM users").fetchall()

    user_list = []
    for user_id, name, role in rows:
        user_list.append({"id": user_id, "name": name, "role": role})
    return user_list


@app.post("/requests")
def create_request(req: RequestCreate, user: dict = Depends(get_current_user)):
    submitted_by = user["id"]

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
def update_status(request_id: int, update: StatusUpdate, user: dict = Depends(get_current_user)):
    if user["role"] != "approver":
        raise HTTPException(status_code=403, detail="Only approvers can update requests")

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

    if not row:
        raise HTTPException(status_code=404, detail="Request not found or already resolved")

    request_id, status, resolved_at = row
    return {"id": request_id, "status": status, "resolved_at": resolved_at}


@app.get("/requests")
def list_requests(user: dict = Depends(get_current_user)):
    with get_connection() as conn:
        if user["role"] == "approver":
            rows = conn.execute(
                """
                SELECT r.id, r.item, r.amount, r.purchase_date, r.description,
                       r.status, r.submitted_by, u.name
                FROM requests r
                JOIN users u ON r.submitted_by = u.id
                ORDER BY r.created_at DESC
                """
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT r.id, r.item, r.amount, r.purchase_date, r.description,
                       r.status, r.submitted_by, u.name
                FROM requests r
                JOIN users u ON r.submitted_by = u.id
                WHERE r.submitted_by = %s
                ORDER BY r.created_at DESC
                """,
                (user["id"],),
            ).fetchall()

    result = []
    
    for request_id, item, amount, purchase_date, description, status, submitted_by, name in rows:
        result.append({
            "id": request_id,
            "item": item,
            "amount": amount,
            "purchase_date": purchase_date,
            "status": status,
            "submitted_by": submitted_by,
            "description": description,
            "submitted_by_name": name,
        })


    return result

@app.get("/me")
def me(user: dict = Depends(get_current_user)):
    return user

@app.post("/receipts/extract")
def extract(photo: UploadFile, user: dict = Depends(get_current_user)):
    if not photo.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed")
    image_bytes = photo.file.read()

    try:
        return extract_receipt(image_bytes, photo.content_type)
    except Exception as error:
        print("Gemini failed:", error)
        raise HTTPException(status_code=502, detail="Failed to extract receipt. Please fill the form in by hand.")
