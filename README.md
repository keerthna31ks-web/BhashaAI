# BhashaAI – Bilingual Regional Language Chatbot

BhashaAI is a full-stack AI chatbot that replies in Tamil or English, matching the language of your message.

**Live demo:** https://bhasha-ai-omega.vercel.app

> The backend runs on a free plan, so the first request after a quiet period can take about a minute.
> This is a demo without user login. Chats are visible to every visitor, so do not enter private information.

## Features

- Tamil and English conversations with automatic language detection
- Conversation context (last 12 messages)
- Saved conversation history
- Automatic chat titles
- Rename and delete conversations
- Copy and regenerate responses
- Local model (Ollama) or hosted model (Gemini API)

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL (Neon) |
| AI (local) | Gemma through Ollama |
| AI (cloud) | Gemini API |
| Hosting | Vercel (frontend), Render (backend) |

## Architecture

```mermaid
flowchart LR
    A[React app<br>Vercel] --> B[FastAPI<br>Render]
    B --> C[(PostgreSQL<br>Neon)]
    B --> D{LLM_PROVIDER}
    D -->|gemini| E[Gemini API]
    D -->|ollama| F[Local Ollama]
```

## Run locally

You need Python 3.13, Node.js, a PostgreSQL database, and either Ollama or a Gemini API key.

### 1. Clone the project

```powershell
git clone https://github.com/keerthna31ks-web/BhashaAI.git
cd BhashaAI
```

### 2. Create the database tables

Run this SQL on your database:

```sql
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
ON messages(conversation_id);
```

### 3. Add environment variables

Create a `.env` file in the project root. Never commit this file.

```env
DB_HOST=your_database_host
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_SSLMODE=require

LLM_PROVIDER=ollama
# Needed only when LLM_PROVIDER=gemini
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
```

For a local database without SSL, remove the `DB_SSLMODE` line.

### 4. Start the backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
ollama pull gemma4:e2b
python -m uvicorn backend.api:app --reload
```

Skip `ollama pull` if you use Gemini. API documentation is at http://127.0.0.1:8000/docs

### 5. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Health message |
| POST | `/chat` | Generate a reply |
| POST | `/chat/regenerate` | Regenerate the last reply |
| GET | `/conversations` | List conversations |
| GET | `/conversations/{id}/messages` | Get messages |
| PATCH | `/conversations/{id}` | Rename a conversation |
| DELETE | `/conversations/{id}` | Delete a conversation |

## Deployment

| Service | Settings |
|---|---|
| Render | Build: `pip install -r requirements.txt`<br>Start: `uvicorn backend.api:app --host 0.0.0.0 --port $PORT`<br>Variables: database settings, `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FRONTEND_URL` |
| Vercel | Root directory: `frontend`<br>Variable: `VITE_API_URL` (backend address) |

## Planned improvements

- User authentication and private conversations
- Replace the old reply when regenerating
- Hindi, Telugu, Malayalam and Kannada support

## Screenshots

# BhashaAI – Multilingual Regional Language Chatbot

BhashaAI is a full-stack AI chatbot that replies in Tamil or English, matching the language of your message.

**Live demo:** https://bhasha-ai-omega.vercel.app

> The backend runs on a free plan, so the first request after a quiet period can take about a minute.
> This is a demo without user login. Chats are visible to every visitor, so do not enter private information.

## Features

- Tamil and English conversations with automatic language detection
- Conversation context (last 12 messages)
- Saved conversation history
- Automatic chat titles
- Rename and delete conversations
- Copy and regenerate responses
- Local model (Ollama) or hosted model (Gemini API)

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL (Neon) |
| AI (local) | Gemma through Ollama |
| AI (cloud) | Gemini API |
| Hosting | Vercel (frontend), Render (backend) |

## Architecture

```mermaid
flowchart LR
    A[React app<br>Vercel] --> B[FastAPI<br>Render]
    B --> C[(PostgreSQL<br>Neon)]
    B --> D{LLM_PROVIDER}
    D -->|gemini| E[Gemini API]
    D -->|ollama| F[Local Ollama]
```

## Run locally

You need Python 3.13, Node.js, a PostgreSQL database, and either Ollama or a Gemini API key.

### 1. Clone the project

```powershell
git clone https://github.com/keerthna31ks-web/BhashaAI.git
cd BhashaAI
```

### 2. Create the database tables

Run this SQL on your database:

```sql
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
ON messages(conversation_id);
```

### 3. Add environment variables

Create a `.env` file in the project root. Never commit this file.

```env
DB_HOST=your_database_host
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_SSLMODE=require

LLM_PROVIDER=ollama
# Needed only when LLM_PROVIDER=gemini
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
```

For a local database without SSL, remove the `DB_SSLMODE` line.

### 4. Start the backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
ollama pull gemma4:e2b
python -m uvicorn backend.api:app --reload
```

Skip `ollama pull` if you use Gemini. API documentation is at http://127.0.0.1:8000/docs

### 5. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Health message |
| POST | `/chat` | Generate a reply |
| POST | `/chat/regenerate` | Regenerate the last reply |
| GET | `/conversations` | List conversations |
| GET | `/conversations/{id}/messages` | Get messages |
| PATCH | `/conversations/{id}` | Rename a conversation |
| DELETE | `/conversations/{id}` | Delete a conversation |

## Deployment

| Service | Settings |
|---|---|
| Render | Build: `pip install -r requirements.txt`<br>Start: `uvicorn backend.api:app --host 0.0.0.0 --port $PORT`<br>Variables: database settings, `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FRONTEND_URL` |
| Vercel | Root directory: `frontend`<br>Variable: `VITE_API_URL` (backend address) |

## Planned improvements

- User authentication and private conversations
- Replace the old reply when regenerating
- Hindi, Telugu, Malayalam and Kannada support

## Screenshots



## Author

Keerthana – [GitHub](https://github.com/keerthna31ks-web)

## Author

Keerthana – [GitHub](https://github.com/keerthna31ks-web)
