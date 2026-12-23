
import ollama

messages = [{
        "role": "system",
        "content": """You are BhashaAI, a multilingual conversational chatbot.

        1. Understand and respond in Tamil and English.
        2. Reply in the same language used by the user.
        3. Use natural, grammatically correct Tamil.
        4. Keep responses clear, friendly, and concise.
        5. Avoid unnecessary emojis.
        6. Do not translate unless requested.
        7. Remember the conversation context.
        """
    }]

while True:
    user_message = input("You: ")

    if user_message.lower() == "exit":
        print("BhashaAI: Goodbye!")
        break

    messages.append({
        "role": "user",
        "content": user_message
    })

    response = ollama.chat(
        model="qwen3:4b-instruct",
        messages=messages
    )

    bot_reply = response.message.content

    print("BhashaAI:", bot_reply)

    messages.append({
        "role": "assistant",
        "content": bot_reply
    })
