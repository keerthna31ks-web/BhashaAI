from backend.database import database_session


def create_conversation(conversation_id, title):
    with database_session() as cursor:
        cursor.execute("""
            INSERT INTO conversations (id, title)
            VALUES (%s, %s)
            ON CONFLICT (id) DO NOTHING
        """, (conversation_id, title))


def save_message(conversation_id, role, content):
    with database_session() as cursor:
        cursor.execute("""
            INSERT INTO messages
            (conversation_id, role, content)
            VALUES (%s, %s, %s)
        """, (conversation_id, role, content))


def get_messages(conversation_id):
    with database_session() as cursor:
        cursor.execute("""
            SELECT role, content
            FROM messages
            WHERE conversation_id = %s
            ORDER BY id
        """, (conversation_id,))

        rows = cursor.fetchall()

    return [
        {"role": role, "content": content}
        for role, content in rows
    ]


def get_conversations():
    with database_session() as cursor:
        cursor.execute("""
            SELECT id, title, created_at
            FROM conversations
            ORDER BY created_at DESC
        """)

        rows = cursor.fetchall()

    return [
        {
            "id": str(row[0]),
            "title": row[1],
            "created_at": row[2]
        }
        for row in rows
    ]


def rename_conversation(conversation_id, title):
    with database_session() as cursor:
        cursor.execute("""
            UPDATE conversations
            SET title = %s
            WHERE id = %s
        """, (title, conversation_id))


def delete_conversation(conversation_id):
    with database_session() as cursor:
        cursor.execute("""
            DELETE FROM messages
            WHERE conversation_id = %s
        """, (conversation_id,))

        cursor.execute("""
            DELETE FROM conversations
            WHERE id = %s
        """, (conversation_id,))

        deleted = cursor.rowcount > 0

    return deleted