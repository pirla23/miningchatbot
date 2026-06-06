#!/usr/bin/env python3
"""
ZERELION AI MINING COMMAND CENTER
High-Performance Python FastAPI Server supporting Multi-Model AI Orchestration:
Grok -> Groq -> Hugging Face -> Ollama -> Rule-Based Fallbacks.
"""

import os
import json
import time
import asyncio
import traceback
import re
from typing import List, Optional, Any
from fastapi import FastAPI, HTTPException, Request, Body, APIRouter
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import httpx

# Load variables
load_dotenv()

app = FastAPI(
    title="ZERELION AI Mining Intelligence Server",
    description="Production-grade, offline-capable underground safety compliance & geological routing engine.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_FILE = "mining_local_db.json"

# In-Memory compliance database corresponding to DGMS standards
COMPLIANCE_KNOWLEDGE = [
    {
        "topic": "Mines Act 1952 - Section 22 Urgent Clearance",
        "law": "Inspectors are empowered to deliver immediate stop-work orders in writing if they consider underground workings in deep shafts to contain imminent hazard to employee safety and health. Power grids under CMR section 142 should be immediately de-energized."
    },
    {
        "topic": "Coal Mines Regulations 2017 - Gas Hazards Rules",
        "law": "Methane accumulation limits: Must remain below 0.75% in general body. Automatic machine cut-off trips must trigger at exactly 1.0% CH4. Carbon monoxide (CO) accumulation limit is 50 ppm (0.005%) maximum."
    },
    {
        "topic": "Mines Rules 1955 - Crew Welfare Standards",
        "law": "Mines with over 500 employees must appoint specialized physical Welfare Officers. Water supply: Cool purified drinking water must be kept easily accessible at at least 4.5 liters per employee per shift. Rest shelters and canteens must be maintained if personnel exceeds 250."
    }
]

DEFAULT_DATABASE = {
    "sessions": [
        {
            "id": "session-compliance-default",
            "title": "Mines Act Section 22 Compliance",
            "folder": "Law Audits",
            "isPinned": True,
            "role": "mining_engineer",
            "createdAt": "2026-06-01T00:00:00Z",
            "messages": [
                {
                    "id": "m1",
                    "role": "assistant",
                    "text": "Welcome to Zerelion Mining AI Command Center (Python Core). I have loaded Indian standard mining rules and geological datasets. How can I assist you today?",
                    "timestamp": "2026-06-01T00:00:00Z"
                }
            ]
        }
    ],
    "documents": [],
    "settings": {
        "theme": "cyber-gold",
        "assistantMode": "Hologram Geology-AI",
        "voiceEnabled": True,
        "voicePlayback": True,
        "aiEngine": "groq"
    }
}

def load_db() -> dict:
    if not os.path.exists(DB_FILE):
        with open(DB_FILE, "w") as f:
            json.dump(DEFAULT_DATABASE, f, indent=2)
        return DEFAULT_DATABASE
    try:
        with open(DB_FILE, "r") as f:
            return json.load(f)
    except:
        return DEFAULT_DATABASE

def save_db(db: dict):
    with open(DB_FILE, "w") as f:
        json.dump(db, f, indent=2)

def normalize_language_label(language: Optional[str]) -> str:
    if not language:
        return ""
    return re.sub(r"\s*\([^)]*\)\s*", " ", str(language)).strip()

class MessageModel(BaseModel):
    id: str
    role: str
    text: str
    timestamp: str

class SessionModel(BaseModel):
    id: str
    title: str
    folder: str
    isPinned: bool
    role: str
    createdAt: str
    messages: List[MessageModel]

class ChatSendRequest(BaseModel):
    sessionId: str
    message: str
    stream: Optional[bool] = True
    role: Optional[str] = "mining_engineer"
    attachments: Optional[List[dict]] = []
    aiEngine: Optional[str] = "groq"
    preferredLanguage: Optional[str] = None

# Rule-Based fallbacks library
def rule_based_response(prompt: str, role: str) -> str:
    query_lower = prompt.lower()
    act = ""
    gas = ""
    slope = ""
    mineral = ""

    if "mines act" in query_lower or "inspector" in query_lower or "section 22" in query_lower or "22" in query_lower:
        act = """
### Indian Mines Act 1952 - Section 22 Emergency Suspensions
- **Inspector Stop-Work Power**: Under **Section 22**, if an Inspector identifies urgent hazard to human life underground, they carry absolute authority to prohibit personnel entry to that shaft section immediately until compliance clearance is audited.
- **Employment Guard**: No individual under the age of 18 is legally permitted to perform works inside any underground mine under any condition.
- **Shift Duration Regulations**: Shift times are legally capped at 9 hours per day for surface staff and 8 hours per day underground, totaling max 48 hours per week with a mandatory rest cycle.
- **Welfare Safeguards**: Mandates clean, temperature-regulated drinking water output points (min 4.5 liters per employee per shift) and certified surgical first-aid packs."""

    if "coal" in query_lower or "gas" in query_lower or "methane" in query_lower or "ch4" in query_lower or "ventilation" in query_lower or "carbon" in query_lower:
        gas = """
### Coal Mines Regulations (CMR) 2017 - Gas safety thresholds
- **Safety Ventilating Threshold**: Working faces must sustain continuous ventilation keeping methane (CH₄) below **0.75%**. An automatic electrical power shutdown triggers instantly when concentration touches **1.0% CH₄**.
- **Carbon Monoxide (CO)**: Carbon monoxide must reside below **50 ppm** (0.005%) in all operational areas.
- **Mandatory Airflow**: Active underground zones require a minimum airflow of **6 m³/min** per worker, or **2.5 m³/min** per daily ton of coal generated (whichever is greater).
- **Flame/Dust Suppression**: Dictates installation of physical stone-dusting barrier zones in intervals to contain mine fire propagation."""

    if "slope" in query_lower or "pit" in query_lower or "opencast" in query_lower or "metalliferous" in query_lower:
        slope = """
### Metalliferous Mines Regulations (MMR) 1961 - Structural slope safety
- **Opencast Pit Walls**: Pit slopes in open cast operations require walls engineered to a safety factor index between **1.2 to 1.5** based on the local rock durability classification.
- **Shaft Inspections**: Winding gear, haulage ropes, guide tracks, and communication bell systems must be mechanically logged and certified every 24 hours.
- **Ground Support Density**: Mandates rigorous systematic rock bolt spacing inside tunnels to avert roof collapses."""

    if "mineral" in query_lower or "ore" in query_lower or "grading" in query_lower or "bauxite" in query_lower or "copper" in query_lower or "gold" in query_lower or "iron" in query_lower:
        mineral = """
### Mineral Exploration & Metallurgy Quality grading
- **Bauxite Metallurgy**: Primary grade bauxite requires alumina concentration **Al₂O₃ > 45%** and reactive silica **SiO₂ < 4%**.
- **Copper Chalcopyrite**: High-grade raw copper ores are evaluated at **Cu > 1.8%** standard density.
- **Hematite Iron Core**: Direct-shipping iron ore demands a target grade of **Fe > 62%** with phosphorus content capped below **0.05%**.
- **Coking Coal Premium**: Metallurgical grade coking coal should present ash index under **10%** and humidity under **5%** for iron blast furnaces."""

    role_label = "Chief Safety Auditor" if role == "compliance_officer" else "Senior Exploration Metallurgist" if role == "geologist" else "Senior Mining Operations Supervisor"
    specific_response = act + gas + slope + mineral

    if not specific_response:
        specific_response = """
### Active Command Center Status & Safety Indicators
- **Auxiliary Ventilation**: Active & operational. Atmospheric margins: O₂ 20.8%, CH₄ 0.22% (Critical boundary is 0.75%).
- **Onsite Gas limits**: Standard CO maximum 50 ppm, methane under 0.75%.
- **Crew Welfare**: Canteens, shelters, and first-aid networks are active. Hydration supplies normal.
- **DMF State Allocation**: Leases and environment permits are clearing normally.

*Would you like me to extract details regarding a specific act section (Section 22, Welfare rules), ventilation triggers (CO, CH₄ limits), pit-slope stability ratings, or coking coal metallurgy grading parameters?*"""

    return f"""### Zerelion Operations Support — Offline Compliance Core
*Operational Profile: {role_label}*

I am currently operating on the **local DGMS rule-matching engine**. My live cloud uplink is temporarily restricted, but I can still handle standard regulatory and safety queries.

{specific_response}

**Note**: For complex contextual analysis, please verify my response against the latest DGMS publications."""

# Router helpers
async def call_grok_ai(messages: list) -> str:
    key = os.getenv("GROK_API_KEY")
    if not key:
        raise Exception("Grok key not configured in environment.")
    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://api.x.ai/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "model": "grok-2",
                "messages": messages,
                "temperature": 0.3,
                "max_tokens": 2000
            },
            timeout=30.0
        )
        if res.status_code != 200:
            raise Exception(f"Grok returned status {res.status_code}")
        return res.json()["choices"][0]["message"]["content"]

async def call_groq_ai(messages: list) -> str:
    key = os.getenv("GROQ_API_KEY")
    if not key or not key.startswith("gsk_"):
        raise Exception(f"[Groq] GROQ_API_KEY is missing or invalid. Value starts with: '{(key or '')[:8]}'")

    # Production-grade models only — deprecated models cause silent 400 failures
    models = ["llama-3.3-70b-versatile", "llama-3.1-70b-versatile", "llama-3.1-8b-instant"]
    last_err = None
    async with httpx.AsyncClient(timeout=30.0) as client:
        for m in models:
            try:
                print(f"[Groq Python] Attempting model: {m}")
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {key}",
                        "Content-Type": "application/json; charset=utf-8"
                    },
                    json={
                        "model": m,
                        "messages": messages,
                        "temperature": 0.3,
                        "max_tokens": 2000
                    }
                )
                if res.status_code == 200:
                    data = res.json()
                    content = data["choices"][0]["message"]["content"]
                    print(f"[Groq Python] SUCCESS with model {m}")
                    return content
                else:
                    err_body = res.text[:300]
                    print(f"[Groq Python] FAILED model {m} — HTTP {res.status_code}: {err_body}")
                    last_err = Exception(f"Groq {m} returned HTTP {res.status_code}: {err_body}")
                    if res.status_code in (401, 403):
                        break  # Bad key — no point trying other models
            except Exception as e:
                traceback.print_exc()
                last_err = e
    raise last_err or Exception("All Groq models exhausted.")

async def call_groq_vision_ai(messages: list) -> str:
    key = os.getenv("GROQ_API_KEY")
    if not key or not key.startswith("gsk_"):
        raise Exception(f"[Groq Vision] GROQ_API_KEY is missing or invalid.")

    models = ["llama-4-scout-17b-16e-instruct"]
    last_err = None
    async with httpx.AsyncClient(timeout=30.0) as client:
        for m in models:
            try:
                print(f"[Groq Vision] Attempting model: {m}")
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {key}",
                        "Content-Type": "application/json; charset=utf-8"
                    },
                    json={
                        "model": m,
                        "messages": messages,
                        "temperature": 0.3,
                        "max_tokens": 2000
                    }
                )
                if res.status_code == 200:
                    data = res.json()
                    content = data["choices"][0]["message"]["content"]
                    print(f"[Groq Vision] SUCCESS with model {m}")
                    return content
                else:
                    err_body = res.text[:300]
                    print(f"[Groq Vision] FAILED model {m} — HTTP {res.status_code}: {err_body}")
                    last_err = Exception(f"Groq {m} returned HTTP {res.status_code}: {err_body}")
                    if res.status_code in (401, 403):
                        break
            except Exception as e:
                traceback.print_exc()
                last_err = e
    raise last_err or Exception("All Groq vision models exhausted.")

async def call_huggingface_ai(messages: list) -> str:
    key = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_API_KEY")
    if not key:
        raise Exception("Hugging Face token not configured in environment.")
    # Standard chat completion endpoint
    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "messages": messages,
                "temperature": 0.3,
                "max_tokens": 1500
            },
            timeout=30.0
        )
        if res.status_code != 200:
            raise Exception(f"Hugging Face Inference returned status {res.status_code}")
        return res.json()["choices"][0]["message"]["content"]

async def call_ollama_ai(messages: list) -> str:
    base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    async with httpx.AsyncClient() as client:
        # Check installed tags
        model_to_use = "llama3"
        try:
            tags_res = await client.get(f"{base_url}/api/tags", timeout=3.0)
            if tags_res.status_code == 200:
                tags = tags_res.json()
                if tags.get("models"):
                    model_to_use = tags["models"][0]["name"]
        except:
            pass

        res = await client.post(
            f"{base_url}/api/chat",
            json={
                "model": model_to_use,
                "messages": [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"],
                "stream": False
            },
            timeout=30.0
        )
        if res.status_code != 200:
            raise Exception(f"Ollama returned status {res.status_code}")
        return res.json()["message"]["content"]

# --- ENDPOINTS ---

@app.get("/api/dashboard-telemetry")
async def get_dashboard_telemetry():
    return {
        "seismicAlertLevel": "Stable (1.1 Richter equivalent)",
        "ventilationO2": "20.8%",
        "ch4Accumulation": "0.22% (Safe Threshold)",
        "shaftDepthState": "Shaft B at 480 meters - Core Drilling Status: High Quality Ore",
        "recentSafetyHazards": [
            { "id": "h1", "location": "Sector-D Tunnel", "criticalLevel": "Low", "description": "Water dripping reported at roof support.", "date": "Today" },
            { "id": "h2", "location": "Conveyor Line 4", "criticalLevel": "Normal", "description": "Dust collection fan cleaning scheduled.", "date": "Yesterday" }
        ],
        "metalsPricing": [
            { "id": "coal", "name": "Coking Coal", "price": "248.50", "unit": "USD/Ton", "change": "+1.2%" },
            { "id": "copper", "name": "Grade A Copper", "price": "8950.00", "unit": "USD/Ton", "change": "-0.4%" },
            { "id": "iron", "name": "Iron Ore (62% Fe)", "price": "116.80", "unit": "USD/Dry Ton", "change": "+2.1%" },
            { "id": "gold", "name": "Refined Gold", "price": "2450.00", "unit": "USD/Oz", "change": "+0.85%" }
        ]
    }

@app.get("/api/sessions")
async def get_sessions():
    db = load_db()
    return db["sessions"]

@app.post("/api/sessions")
async def create_session(role: str = Body(default="mining_engineer")):
    db = load_db()
    new_id = f"session-py-{int(time.time())}"
    new_sess = {
        "id": new_id,
        "title": "New Extraction Audit Session",
        "folder": "Mining Logs",
        "isPinned": False,
        "role": role,
        "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "messages": [
            {
                "id": f"msg-a-{int(time.time() * 1000)}",
                "role": "assistant",
                "text": "System Ready. Direct specialized mining inquiry to start orchestration.",
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            }
        ]
    }
    db["sessions"].append(new_sess)
    save_db(db)
    return new_sess

@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: str):
    db = load_db()
    db["sessions"] = [s for s in db["sessions"] if s["id"] != session_id]
    save_db(db)
    return {"success": True}

@app.post("/api/chat")
@app.post("/api/chat/send")
async def handle_chat_send(req: ChatSendRequest):
    db = load_db()
    session = next((s for s in db["sessions"] if s["id"] == req.sessionId), None)
    if not session:
        raise HTTPException(status_code=404, detail="Active mining session not identified.")

    # Save user message
    user_msg_id = f"msg-u-{int(time.time() * 1000)}"
    user_msg = {
        "id": user_msg_id,
        "role": "user",
        "text": req.message,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "attachments": req.attachments
    }
    session["messages"].append(user_msg)
    save_db(db)

    # Format history and construct system directions
    persona = "You are a professional Senior AI Agent specialized in Indian Mining laws, metallurgy, and industrial geology compliance guidelines."
    if req.role == "compliance_officer":
        persona = "You are an expert Chief Safety and Compliance Auditor under DGMS (Directorate General of Mines Safety) India."
    elif req.role == "geologist":
        persona = "You are a senior exploration metallurgist and mineralogist."

    # RAG lookup snippet
    context_snippet = ""
    query_lower = req.message.lower()
    for info in COMPLIANCE_KNOWLEDGE:
        if any(kw in query_lower for kw in ["safety", "law", "act", "ventilation", "rule", "water", "cmr"]):
            context_snippet += f"\n[LAW REF]: {info['law']}"

    preferred_language = normalize_language_label(req.preferredLanguage)
    response_language_directive = ""
    if preferred_language:
        response_language_directive = (
            f"\nRESPONSE LANGUAGE OVERRIDE:\n"
            f"- Reply fully and exclusively in {preferred_language}.\n"
            f"- Keep technical values, law references, and units intact.\n"
            f"- Language selection only controls the language of the new response. Language selection must never influence topic selection.\n"
        )
        if "english" not in preferred_language.lower():
            response_language_directive += f"- Do not switch back to English unless the user explicitly asks for English.\n"

    protocol_directives = """
LATEST-QUERY PRIORITY PROTOCOL & CONVERSATION ISOLATION PROTOCOL:
1. ALWAYS prioritize the latest user message. Determine its primary intent.
2. If the latest message is a Greeting, Farewell, Introduction, Simple Question, or Topic Change (e.g., "Good night", "My name is X", "Going to sleep"):
   - IGNORE all previous technical conversation history.
   - Generate a direct, fresh response only to the latest message.
   - NEVER trigger a technical summary or mention unrelated historical topics (like mining rules or bomb blasts).
3. Only use previous conversation context when the user explicitly requests to continue, elaborate, summarize, or refer to earlier discussion.
4. Perform final validation before responding: Ensure you are ONLY answering the latest message. Do not leak previous topics into the current response.
"""

    system_prompt = f"{persona}\nCurrent date: {time.strftime('%Y-%m-%d')} (India Standard Time).\n{response_language_directive}{context_snippet}\n{protocol_directives}"
    payload_messages = [{"role": "system", "content": system_prompt}]

    has_images = any(a.get("contentBase64") for a in req.attachments if "image/" in a.get("type", ""))

    for m in session["messages"][-8:]:
        if has_images and m["id"] == user_msg_id:
            # Format the latest message as multimodal for vision models
            content_list = [{"type": "text", "text": m["text"]}]
            for a in m.get("attachments", []):
                if "image/" in a.get("type", "") and a.get("contentBase64"):
                    content_list.append({
                        "type": "image_url",
                        "image_url": {"url": a["contentBase64"]}
                    })
            payload_messages.append({"role": m["role"], "content": content_list})
        else:
            payload_messages.append({"role": m["role"], "content": m["text"]})

    async def generate_response_chunks(text: str):
        words = text.split(" ")
        for word in words:
            yield f"data: {json.dumps({'text': word + ' '})}\n\n"
            await asyncio.sleep(0.008)
        yield "data: [DONE]\n\n"

    # Orchestrator execution cascade
    final_text = ""
    provider = ""
    model_name = ""

    # Priority 0: Groq Vision (if images present)
    if has_images:
        try:
            final_text = await call_groq_vision_ai(payload_messages)
            provider = "groq_vision"
            model_name = "llama-3.2-vision"
        except Exception as e:
            traceback.print_exc()
            print(f"[CASCADE WARNING] Groq Vision failed: {e}")

    # Priority 1: Grok
    if not final_text and os.getenv("GROK_API_KEY"):
        try:
            final_text = await call_grok_ai(payload_messages)
            provider = "grok"
            model_name = "grok-2"
        except Exception as e:
            print(f"[CASCADE WARNING] Grok failed: {e}")

    # Priority 2: Groq (primary live engine)
    if not final_text:
        try:
            final_text = await call_groq_ai(payload_messages)
            provider = "groq"
            model_name = "llama-3.3-70b-versatile"
        except Exception as e:
            traceback.print_exc()
            print(f"[CASCADE WARNING] Groq FAILED: {e}")

    # Priority 3: Hugging Face
    if not final_text and (os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_API_KEY")):
        try:
            final_text = await call_huggingface_ai(payload_messages)
            provider = "huggingface"
            model_name = "mistral-7b"
        except Exception as e:
            print(f"[CASCADE WARNING] Hugging Face failed: {e}")

    # Priority 4: Ollama
    if not final_text:
        try:
            final_text = await call_ollama_ai(payload_messages)
            provider = "ollama"
            model_name = "llama3-local"
        except Exception as e:
            print(f"[CASCADE WARNING] Ollama failed: {e}")

    # Priority 5: Rule-Based Fallback
    if not final_text:
        final_text = rule_based_response(req.message, req.role)
        provider = "rule-engine"
        model_name = "static-rules"

    # Save assistant message
    asst_msg_id = f"msg-a-{int(time.time() * 1000)}"
    asst_msg = {
        "id": asst_msg_id,
        "role": "assistant",
        "text": final_text,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    }
    session["messages"].append(asst_msg)
    save_db(db)

    if req.stream:
        return StreamingResponse(generate_response_chunks(final_text), media_type="text/event-stream")
    else:
        return JSONResponse({
            "success": True,
            "text": final_text,
            "ai_response": final_text,
            "provider": provider,
            "model": model_name
        })

@app.post("/api/upload")
async def handle_upload(name: str = Body(...), type: str = Body(default="text/plain"), rawText: str = Body(default="")):
    db = load_db()
    doc_id = f"doc-{int(time.time())}"
    new_doc = {
        "id": doc_id,
        "name": name,
        "type": type,
        "content": rawText or "Uploaded compliance file scan processed.",
        "uploadedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    }
    db["documents"].append(new_doc)
    save_db(db)
    return {
        "success": True,
        "document": new_doc,
        "aiAlert": f"Document '{name}' ingested into Python RAG system context."
    }

@app.get("/api/search")
async def get_search(q: str):
    db = load_db()
    results = []
    query_lower = q.lower()

    # Search compliance
    for info in COMPLIANCE_KNOWLEDGE:
        if query_lower in info["topic"].lower() or query_lower in info["law"].lower():
            results.append({
                "source": "DGMS Compliance Knowledge-Base",
                "title": info["topic"],
                "text": info["law"],
                "score": 50
            })

    # Search uploaded
    for doc in db["documents"]:
        if query_lower in doc["name"].lower() or query_lower in doc["content"].lower():
            results.append({
                "source": f"Uploaded File: {doc['name']}",
                "title": doc["name"],
                "text": doc["content"][:200] + "...",
                "score": 40
            })

    return {"success": True, "query": q, "results": results}

@app.get("/api/minerals")
async def get_minerals():
    return {
        "success": True,
        "minerals": [
            { "id": "coking_coal", "name": "Coking Coal", "formula": "C", "density": "1.3 g/cm³", "grading": "Ash < 10%, Moisture < 5%", "price": "248.50 USD/Ton", "application": "Steel production blast furnaces" },
            { "id": "bauxite", "name": "Bauxite Ore", "formula": "Al2H2O4", "density": "2.8 g/cm³", "grading": "Al2O3 > 45%, SiO2 < 4%", "price": "45.00 USD/Ton", "application": "Aluminium extraction" },
            { "id": "chalcopyrite", "name": "Chalcopyrite (Copper)", "formula": "CuFeS2", "density": "4.2 g/cm³", "grading": "Cu > 1.8%, Fe > 30%", "price": "8,950.00 USD/Ton", "application": "Electrical conductors" }
        ]
    }

@app.get("/api/compliance")
async def get_compliance():
    return {
        "success": True,
        "checklists": [
            {
                "act": "Mines Act 1952 - Section 22 Clearance",
                "items": [
                    { "check": "Stop-work analysis safety logs", "threshold": "Immediate power shutdown", "status": "Nominal" },
                    { "check": "Age restriction checks", "threshold": "Minimum 18 years age", "status": "Nominal" }
                ]
            }
        ]
    }

@app.post("/api/voice")
async def handle_voice(action: str = Body(...)):
    if action == "stt":
        return {"success": True, "text": "Check gas levels in Sector D", "message": "Voice command parsed successfully."}
    return {"success": True, "waveform": [23, 45, 67, 34, 56, 78, 12]}

@app.get("/api/settings")
async def get_settings():
    db = load_db()
    return {
        "success": True,
        "settings": db["settings"],
        "environmentKeysLoaded": {
            "grok": bool(os.getenv("GROK_API_KEY")),
            "groq": bool(os.getenv("GROQ_API_KEY")),
            "huggingface": bool(os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_API_KEY")),
            "ollama": True
        }
    }

@app.post("/api/settings/update")
async def update_settings(payload: dict = Body(...)):
    db = load_db()
    for k, v in payload.items():
        if k in db["settings"]:
            db["settings"][k] = v
    save_db(db)
    return {"success": True, "settings": db["settings"]}

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PYTHON_BACKEND_PORT", "8000"))
    print(f"Starting Python backend on port {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
