import logging
import os
from uuid import UUID

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from backend.chatbot import get_response, generate_title
from backend.crud import (
    create_conversation,
    save_message,
    get_messages,
    get_conversations,
    rename_conversation,
    delete_conversation
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="BhashaAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", os.getenv("FRONTEND_URL", "")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)


# Request models
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: UUID

    @field_validator("message")
    @classmethod
    def validate_message(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Message cannot be empty.")

        return value


class RegenerateRequest(BaseModel):
    conversation_id: UUID


class RenameRequest(BaseModel):
    title: str = Field(min_length=1, max_length=100)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Title cannot be empty.")

        return value


@app.get("/")
def home():
    return {"message": "Welcome to BhashaAI API"}


# Normal chat endpoint
@app.post("/chat")
def chat(request: ChatRequest):
    conversation_id = str(request.conversation_id)

    try:
        messages = get_messages(conversation_id)

        if not messages:
            title = generate_title(request.message)
            create_conversation(conversation_id, title)

        messages.append({
            "role": "user",
            "content": request.message
        })

        reply = get_response(messages)

        save_message(
            conversation_id,
            "user",
            request.message
        )

        save_message(
            conversation_id,
            "assistant",
            reply
        )

        return {
            "conversation_id": conversation_id,
            "reply": reply
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Chat processing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to process the chat."
        )


# Regenerate response endpoint
@app.post("/chat/regenerate")
def regenerate_response(request: RegenerateRequest):
    conversation_id = str(request.conversation_id)

    try:
        messages = get_messages(conversation_id)

        if not messages:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

        last_user_index = next(
            (
                index
                for index in range(
                    len(messages) - 1, -1, -1
                )
                if messages[index]["role"] == "user"
            ),
            None
        )

        if last_user_index is None:
            raise HTTPException(
                status_code=400,
                detail="No user message found to regenerate."
            )

        messages = messages[:last_user_index + 1]

        new_reply = get_response(messages)

        save_message(
            conversation_id,
            "assistant",
            new_reply
        )

        return {
            "conversation_id": conversation_id,
            "reply": new_reply
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Response regeneration failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to regenerate the response."
        )


# Get all conversations
@app.get("/conversations")
def list_conversations():
    try:
        return get_conversations()

    except Exception:
        logger.exception("Conversation listing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve conversations."
        )


# Get conversation messages
@app.get("/conversations/{conversation_id}/messages")
def retrieve_messages(conversation_id: UUID):
    try:
        return get_messages(str(conversation_id))

    except Exception:
        logger.exception("Message retrieval failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve messages."
        )


# Rename conversation
@app.patch("/conversations/{conversation_id}")
def rename_chat(
    conversation_id: UUID,
    request: RenameRequest
):
    try:
        rename_conversation(
            str(conversation_id),
            request.title
        )

        return {
            "conversation_id": str(conversation_id),
            "title": request.title
        }

    except Exception:
        logger.exception("Conversation rename failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to rename the conversation."
        )


# Delete conversation
@app.delete("/conversations/{conversation_id}")
def delete_chat(conversation_id: UUID):
    try:
        deleted = delete_conversation(
            str(conversation_id)
        )

    except Exception:
        logger.exception("Conversation deletion failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to delete the conversation."
        )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    return {
        "conversation_id": str(conversation_id),
        "message": "Conversation deleted successfully."
    }