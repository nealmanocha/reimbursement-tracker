import mimetypes
import os

from extract import extract_receipt

for name in os.listdir("receipts"):
    if name.startswith("."):
        continue

    path = os.path.join("receipts", name)

    with open(path, "rb") as f:
        image_bytes = f.read()

    mime_type = mimetypes.guess_type(path)[0]

    result = extract_receipt(image_bytes, mime_type)
    print(name, result)