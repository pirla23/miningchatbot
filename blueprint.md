# Project Blueprint & Tech Stack Overview

## 🗂️ High‑Level Overview
- **Project Name**: Zerelion AI Command Center
- **Purpose**: An interactive AI‑assisted mining compliance and operations dashboard. Users can chat with a specialised AI, upload documents, query regulations, view live telemetry, and even trigger voice‑enabled interactions.

---

## 🔧 Tech Stack
| Layer | Technology | Version / Notes | Role / Purpose |
|-------|------------|----------------|----------------|
| **Backend** | **Python 3.11+** | Standard CPython | Core language for the server‑side logic. |
| | **FastAPI** | `0.115` (approx) | High‑performance ASGI web framework; defines REST endpoints, streaming responses, and request validation. |
| | **Uvicorn** | ASGI server | Runs the FastAPI app (`python -m uvicorn main:app --reload`). |
| | **httpx** | Async HTTP client | Makes calls to external LLM providers (Groq, Grok, HuggingFace, Ollama). |
| | **Pydantic** | Data‑validation models | Defines request/response schemas (`ChatSendRequest`, `MessageModel`, etc.). |
| | **python‑dotenv** | Loads `.env` variables | Centralised configuration of API keys, ports, etc. |
| | **JSON file** (`mining_local_db.json`) | Simple file‑based DB | Persists sessions, documents, and UI settings without a heavy DB. |
| **Frontend** | **HTML5** | `index.html` entry point | Minimal static shell that mounts the React root. |
| | **React** (with **TypeScript**) | Bundled via Vite (assumed) | UI components, state‑management, chat UI, telemetry widgets, voice controls. |
| | **Vite** (npm script `dev`) | Fast dev server & bundler | Provides HMR, ES module support, builds production assets. |
| | **CSS** (Vanilla / possibly Tailwind) | Styling for premium UI | Implements dark‑mode, glass‑morphism, micro‑animations per design guidelines. |
| | **Web Speech API** (via `utils.ts`) | Speech synthesis & STT | Enables "Vocalize" toggle for AI responses. |
| **Deployment / Dev Ops** | **Windows OS** | Local development environment. |
| | **npm** | Package manager for frontend dependencies. |
| | **Python virtual env** | Isolates backend dependencies. |

---

## 🏗️ Architecture Diagram
```mermaid
flowchart TD
    subgraph Frontend
        FE[React SPA] -->|fetch| BE[FastAPI Backend]
        FE -->|WebSocket / SSE| Stream[StreamingResponse]
        FE -->|Speech API| Voice[Browser Speech Synthesis]
    end
    subgraph Backend
        BE -->|httpx| LLM[External LLM Providers]
        BE -->|file I/O| DB[JSON DB (mining_local_db.json)]
        BE -->|env| Config[dotenv Config]
    end
    LLM -->|responses| BE
    DB -->|persist| BE
    style Frontend fill:#E0F7FA,stroke:#006064
    style Backend fill:#FFF3E0,stroke:#E65100
```

---

## 📂 Project Structure (key files)
```
/geopulse-ai-command-center (1)
│   .env                 # environment variables (API keys, ports)
│   main.py              # FastAPI server, all endpoints & LLM orchestration
│   mining_local_db.json # simple DB storing sessions, docs, settings
│   index.html           # static HTML entry point for React SPA
│   package.json         # npm dependencies (React, Vite, etc.)
│   vite.config.ts       # Vite configuration (if present)
└─ src/
   │   main.tsx         # React root entry point
   │   App.tsx          # UI layout, chat view, telemetry widgets
   │   utils.ts         # helpers – speech synth, markdown parsing
   │   components/…     # reusable UI components (buttons, cards, etc.)
```

---

## ⚙️ How the Pieces Work Together
1. **User Interaction** – The browser loads `index.html`, which boots the React app (`src/main.tsx`).
2. **Chat Flow** – When the user sends a message, the frontend POSTs to `/api/chat/send`. The backend:
   - Stores the user message in the JSON DB.
   - Builds a **system prompt** that includes persona, current date, language overrides, and the newly‑added *LATEST‑QUERY PRIORITY / CONVERSATION ISOLATION* directives.
   - Calls the first available LLM (Grok → Groq → HuggingFace → Ollama) via `httpx`. If all fail, falls back to a rule‑based response.
   - Persists the assistant reply, then streams it back to the UI using an SSE `StreamingResponse` for a typewriter effect.
3. **Telemetry & Data** – Endpoints like `/api/dashboard-telemetry`, `/api/minerals`, `/api/compliance` supply static or generated data that the UI visualises (charts, tables, alerts).
4. **Document Upload & Search** – `/api/upload` stores a document in the JSON DB, while `/api/search` scans both the built‑in compliance knowledge and uploaded docs.
5. **Voice** – The frontend can invoke `/api/voice` to trigger speech‑to‑text or play back synthesized speech using the browser’s `speechSynthesis` API.
6. **Settings** – `/api/settings` and `/api/settings/update` let the UI toggle features like dark‑mode, voice, or model selection, persisting them in the DB.

---

## 🚀 Running Locally
```bash
# Backend (Python)
python -m venv venv
source venv/Scripts/activate   # Windows
pip install -r requirements.txt   # fastapi, httpx, pydantic, python-dotenv, uvicorn
python -m uvicorn main:app --reload   # http://127.0.0.1:8000

# Frontend (Node)
npm install
npm run dev   # Vite dev server, typically http://localhost:5173
```
Both servers proxy API calls to `http://localhost:8000`.

---

## 📦 Production‑Ready Considerations
- Replace the flat JSON file with a proper DB (PostgreSQL / MongoDB) for scalability.
- Secure LLM API keys (use secret manager, not plain `.env`).
- Add rate‑limiting / authentication middleware.
- Deploy FastAPI via Docker/Kubernetes with a production ASGI server (e.g., **uvicorn‑workers**, **gunicorn**).
- Build the React app (`npm run build`) and serve the static assets via a CDN or the same FastAPI static mount.

---

*End of blueprint.*
