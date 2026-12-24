import os
from types import SimpleNamespace

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemma-4-26b-a4b-it")


class GeminiClient:
    """Works like ollama.Client, but uses the Gemini API."""

    def __init__(self):
        self.client = genai.Client(
            api_key=os.getenv("GEMINI_API_KEY"),
            http_options=types.HttpOptions(timeout=120_000),
        )

    def chat(self, model, messages, think=False, options=None):
        options = options or {}

        system_prompt = "\n".join(
            m["content"] for m in messages if m["role"] == "system"
        )

        contents = [
            types.Content(
                role="model" if m["role"] == "assistant" else "user",
                parts=[types.Part(text=m["content"])],
            )
            for m in messages
            if m["role"] != "system"
        ]

        response = self.client.models.generate_content(
            model=GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=options.get("temperature"),
                max_output_tokens=max(options.get("num_predict", 1000), 200),
                thinking_config=types.ThinkingConfig(thinking_level="minimal"),
            ),
        )

        finish_reason = (
            response.candidates[0].finish_reason if response.candidates else None
        )
        usage = response.usage_metadata

        return SimpleNamespace(
            message=SimpleNamespace(content=response.text),
            done_reason=finish_reason,
            eval_count=usage.candidates_token_count if usage else None,
        )