import os
from contextlib import contextmanager

import psycopg2
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        connect_timeout=10
    )


@contextmanager
def database_session():
    conn = get_connection()

    try:
        with conn:
            with conn.cursor() as cursor:
                yield cursor
    finally:
        conn.close()


if __name__ == "__main__":
    conn = get_connection()
    print("PostgreSQL connected successfully!")
    conn.close()