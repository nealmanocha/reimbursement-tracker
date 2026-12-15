import os
import psycopg
from dotenv import load_dotenv

load_dotenv()  # reads .env and loads its lines as environment variables

DATABASE_URL = os.getenv("DATABASE_URL")  # returns None if the variable is missing

# TODO 1: if DATABASE_URL is missing, raise an error with a clear message
#         so you know immediately what's wrong
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL not set. Check your .env file")

def get_connection():
    # TODO 2: return a connection, using psycopg.connect(...)
    #         Hint: it takes the connection string as its argument
    return psycopg.connect(DATABASE_URL)