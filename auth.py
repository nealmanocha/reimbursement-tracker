from db import get_connection   # must be first: importing db runs load_dotenv()
import os
import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

bearer = HTTPBearer()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")


def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    # authorization looks like: "Bearer eyJhbGciOi..."
    token = creds.credentials

    # Ask Supabase: "whose token is this?"
    response = httpx.get(
        f"{SUPABASE_URL}/auth/v1/user",
        headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {token}"},
    )

    # TODO 1: if response.status_code is not 200, raise an HTTPException
    #         with status_code=401 and detail="Invalid or expired token"

    if response.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    email = response.json()["email"]

    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, name, role FROM users WHERE email = %s", (email,)
        ).fetchone()

    # TODO 2: if row is None, raise an HTTPException
    #         with status_code=403 and detail="Not a registered family member"
    # TODO 3: unpack row and return a dict with keys "id", "name", "role"

    if not row:
        raise HTTPException(status_code=403, detail="Not a registered family member")
    
    user_id, name, role = row
    return({"id": user_id, "name": name, "role": role})
