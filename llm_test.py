from datetime import date
from decimal import Decimal
from pydantic import BaseModel

from dotenv import load_dotenv
from google import genai

load_dotenv()
client = genai.Client(http_options={"timeout": 30000})  # give up after 30 seconds

class Receipt(BaseModel):
    merchant: str | None
    purchase_date: date | None
    total: Decimal | None
    
prompt = """
You are reading a store receipt. Find these three things:

- merchant: the store's name
- purchase_date: the purchase date, written as YYYY-MM-DD
- total: the final amount paid, including tax, as a number with no dollar sign

If something isn't on the receipt, write null. Do not guess.

Receipt:
KROGER 12/20/2026 MILK 3.49 BREAD 2.99 TAX 0.45 TOTAL 6.93
"""

response = client.models.generate_content(
    model="gemini-3.5-flash-lite",
    contents=prompt,
    config={
        "response_mime_type": "application/json",
        "response_schema": Receipt,
    },
)
receipt = response.parsed
print(receipt)
print(receipt.total + 1)