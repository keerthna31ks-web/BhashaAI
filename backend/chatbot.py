import logging
import os
import time

import httpx
import ollama

from backend.gemini_client import GeminiClient
from datetime import datetime, timedelta, timezone

# Configuration
MODEL_NAME = os.getenv("MODEL_NAME", "gemma4:e2b")
MAX_HISTORY_MESSAGES = 12
MAX_RESPONSE_TOKENS = 1000

logger = logging.getLogger(__name__)

# Ollama client with request timeout
if os.getenv("LLM_PROVIDER", "ollama") == "gemini":
    client = GeminiClient()
else:
    client = ollama.Client(timeout=120.0)


SYSTEM_PROMPT = """
You are BhashaAI, a bilingual conversational assistant.

Language rules:
- Respond in the language of the latest user message.
- If the user writes in English, respond in English.
- If the user writes in Tamil, respond in Tamil.
- If the user explicitly requests both languages,
  respond in both Tamil and English.
- If the user requests a specific language, follow it.
- Do not let previous conversation languages override
  the latest user message.

Response rules:
- Give clear, meaningful and grammatically correct answers.
- Use natural and fluent Tamil.
- Keep answers concise unless details are requested.
- Avoid unnecessary greetings and emojis.
- Do not translate unless requested.
- Complete sentences before ending the response.
- Use conversation history when relevant.
"""


# Generate chatbot response
def get_response(messages):
    start = time.perf_counter()

    if not messages:
        raise ValueError("Conversation history cannot be empty.")

    latest_message = messages[-1]["content"]

    # Detect Tamil characters
    has_tamil = any(
        "\u0B80" <= char <= "\u0BFF"
        for char in latest_message
    )

    if has_tamil:
        language_instruction = (
            "Respond in natural, grammatically correct Tamil."
        )
    else:
        language_instruction = (
            "Respond in English."
        )

    # Limit history to improve generation performance
    model_messages = [
        message.copy()
        for message in messages[-MAX_HISTORY_MESSAGES:]
    ]

    # Add language instruction without changing saved history
    model_messages[-1] = {
        "role": "user",
        "content": (
            latest_message
            + "\n\n"
            + language_instruction
        )
    }
    ist = timezone(timedelta(hours=5, minutes=30))
    today = datetime.now(ist).strftime("%A, %d %B %Y")

    try:
        response = client.chat(
            model=MODEL_NAME,
            messages=[
                    {"role": "system", "content": SYSTEM_PROMPT + f"\nToday's date in India is {today}."},
                *model_messages
            ],
            think=False,
            options={
                "num_predict": MAX_RESPONSE_TOKENS,
                "temperature": 0.4
            }
        )

        reply = (response.message.content or "").strip()

        if not reply:
            raise RuntimeError("Ollama returned an empty response.")

        logger.info(
            "Generation time: %.2f seconds",
            time.perf_counter() - start
        )

        logger.info(
            "Finish reason: %s",
            response.done_reason
        )

        logger.info(
            "Generated tokens: %s",
            response.eval_count
        )

        return reply

    except httpx.TimeoutException:
        logger.exception("Ollama request timed out")
        raise RuntimeError("AI response timed out.")

    except Exception:
        logger.exception("Chatbot response generation failed")
        raise


# Generate conversation title
def generate_title(message):
    try:
        response = client.chat(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": """
Generate a short title for the conversation.

Rules:
- Use 2 to 5 words.
- Use the same language as the user.
- Return only the title.
- Do not include quotation marks.
- Do not include explanations.
"""
                },
                {
                    "role": "user",
                    "content": message
                }
            ],
            think=False,
            options={
                "num_predict": 30,
                "temperature": 0.2
            }
        )

        title = (response.message.content or "").strip()

        return title[:50] or message[:50]

    except Exception:
        logger.exception("Title generation failed")

        return message[:50]