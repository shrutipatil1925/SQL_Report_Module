
import os

import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    """
    Create a PostgreSQL database connection.
    Credentials are loaded from the backend .env file.
    """

    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        database=os.getenv("DB_NAME", "geoinfrasys_db"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT", "5432")
    )


def fetch_all(query, params=None):
    """
    Execute a SELECT query and return all rows
    as dictionary records.
    """

    connection = get_connection()

    try:
        with connection.cursor(
            cursor_factory=RealDictCursor
        ) as cursor:

            cursor.execute(query, params)
            return cursor.fetchall()

    finally:
        connection.close()
