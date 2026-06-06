from fastapi import FastAPI
from typing import Optional, Dict, Any

app = FastAPI()

# This structure acts as a "Fail-Safe" for your UI
# Every field that might be .split() is explicitly provided as an empty string ""
SAFE_USER = {
    "id": "user-123",
    "name": "User",
    "email": "user@example.com",
    "username": "user",
    "token": "token.part1.part2", # Added dots to satisfy .split('.')
    "role": "admin"
}

@app.post("/api/sessions/create")
def create_session(payload: Optional[Dict[str, Any]] = None):
    return {
        "status": "success",
        "user": SAFE_USER,
        "session": {
            "id": "session-1",
            "name": "Session",
            "created_at": "2026-06-06T15:00:00Z"
        }
    }

@app.get("/api/sessions")
def get_sessions():
    return {
        "status": "success",
        "sessions": [{"id": "session-1", "user": SAFE_USER}]
    }

@app.get("/api/dashboard-telemetry")
def get_telemetry():
    return {
        "status": "online",
        "metrics": {
            "o2_concentration": "20.8% Vol",
            "ch4_firedamp": "0.22% LEL",
            "drill_speed": "310 RPM",
            "seismology": "Stable Node",
            "timestamp": "15:00:00"
        }
    }

@app.post("/api/chat/send")
def handle_chat(payload: Dict[str, Any]):
    return {"status": "success", "response": "OK"}
