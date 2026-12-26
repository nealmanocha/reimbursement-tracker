from datetime import date
from decimal import Decimal

from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel

load_dotenv()
client = genai.Client(http_options={"timeout": 30000})  # milliseconds

PROMPT = """
You are reading a store receipt. Find these three things:

- merchant: the business that sold the items, usually printed large at the top near the address or phone number. Never use a slogan, a thank-you message or an item name.
- purchase_date: the purchase date, written as YYYY-MM-DD
- total: the final amount paid, including tax, as a number with no dollar sign

If something isn't on the receipt, write null. Do not guess.
"""


class Receipt(BaseModel):
    merchant: str | None
    purchase_date: date | None
    total: Decimal | None


def extract_receipt(image_bytes: bytes, mime_type: str) -> Receipt:
    photo = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=[photo, PROMPT],
        config={
            "response_mime_type": "application/json",
            "response_schema": Receipt,
        },
    )
    return response.parsed