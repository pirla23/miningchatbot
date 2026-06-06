# ZERELION AI MINING COMMAND CENTER - INSTALLATION & SETUP MANUAL

This project includes **two production-grade backend implementation stacks** (built side-by-side) to ensure immediate local deployment and containerized hosting versatility:
1. **Node.js (Express + Vite)**: Full-stack pipeline with native TypeScript lazy-loading client-bindings (pre-configured and compiled inside AI Studio container).
2. **Python (FastAPI + Uvicorn)**: Standalone robust backend mimicking identical RAG pipelines and multi-model fallbacks.

Both stacks connect automatically to the React HUD client interface.

---

## 🏗️ SYSTEM ARCHITECTURE & AI ROUTER CASCADE
The platform employs a hardware-resilient **Multi-Model Orchestrator** which resolves queries over the following cascade order based on criteria or latency limits:
1. **xAI Grok completions** (Primary) -> Checked when `GROK_API_KEY` is present.
2. **Groq Model API** (Secondary) -> Tries standard `gsk` credentials sequentially (Llama 3.3 70B, Llama 3.1 8B, or Gemma 2 9B).
3. **Hugging Face Inference Hub** (Tertiary) -> Utilizing `HF_TOKEN` geological Mistral/Qwen models.
4. **Local Ollama Model Engines** (Quaternary fallback) -> Connecting to `localhost:11434` for air-gapped site execution.
5. **Integrated DGMS compliance rule-engine** (Quinary offline safety valve) -> Locally matching keywords to safety acts (Mines Act 1952 Section 22 powers, ventilation parameters, opencast slope ratios, bauxite/copper metallurgy tolerances).

---

## 🛠️ PREREQUISITES
Ensure these tools are globally configured on the operational machine:
- **Node.js** v18.0.0 or higher (with `npm`)
- **Python** v3.9.0 or higher (with `pip`)
- **Ollama** (optional, for offline-first local inference fallback)

---

## ⚡ Option A: Launching via Node.js Stacks (Standard Workspace Stack)

### Step 1: Install Dependencies
Install packages defined in `package.json`:
```bash
npm install
```

### Step 2: Configure Environment Assets
Create `.env` based on `.env.example`:
```bash
cp .env.example .env
```
Fill out credentials corresponding to your keys:
```env
GROK_API_KEY="your-grok-api-key"
GROQ_API_KEY="your-groq-api-key"
HF_TOKEN="your-huggingface-token"
OLLAMA_BASE_URL="http://localhost:11434"
```

### Step 3: Start Node Development Servers
Launch both the Vite UI client asset pipeline and the Express multi-model backend concurrently:
```bash
npm run dev
```
The console will boot on `http://localhost:3000`.

---

## 🐍 Option B: Launching via Python FastAPI Stack (Alternative Port 8000 Server Mode)

If you prefer operating with the Python-centric backend ecosystem, follow this procedure:

### Step 1: Open Terminal and Install Backend dependencies
Install fast web server packages on the target system:
```bash
pip install -r requirements.txt
```

### Step 2: Configure `.env` file constants
Add API tokens to `.env` as guided above.

If you use Google sign-in, also set:
```bash
VITE_AUTH_REDIRECT_URL="http://localhost:3000/auth/callback"
```
Then add that exact redirect URL in your Supabase and Google OAuth allowlists.

### Step 3: Run the FastAPI Server
Launch the server using `uvicorn`:
```bash
uvicorn main:app --host 0.0.0.0 --port 3000 --reload
```
The backend routes will be initialized immediately with interactive docs accessible at `http://localhost:3000/docs`.

### Step 4: Run the React Frontend in Dev Mode
In a separate terminal tab, boot the frontend Vite dev server pointing to the FastAPI port:
```bash
npm install
npm run build
```
The static file builder maps all REST queries directly.

---

## 📋 ENDPOINT REFERENCE
The following production-level REST endpoints are fully functional across both backends:
- `POST /api/chat/send` (SSE event streaming and fallback resolver)
- `POST /api/upload` (Ingest regulatory plans, Excel telemetry sheets, or PDFs into local RAG systems)
- `GET /api/search` (Retrieve ranked matches from DGMS checklists or files)
- `GET /api/minerals` (Exploration profiles, density indices, coking coal vs chalcopyrite pricing)
- `GET /api/compliance` (Dynamic checklist covering Section 22 audit statuses)
- `POST /api/voice` (STT simulation and duplex audio coupled waveforms)
- `GET /api/settings` (Inspect initialized environment tokens and startup logs)
