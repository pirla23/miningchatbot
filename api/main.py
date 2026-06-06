from fastapi import FastAPI
from typing import Optional, Dict, Any

app = FastAPI()

# This structure covers the most common keys React apps look for during login/session checks
SAFE_USER = {
    "id": "user-123",
    "name": "User",
    "email": "user@example.com",
    "username": "user",
    "token": "mock.token.string"
}

@app.post("/api/sessions/create")
def create_session(payload: Optional[Dict[str, Any]] = None):
    # Returning comprehensive data to satisfy the frontend's 'split' logic
    return {
        "status": "success",
        "user": SAFE_USER,
        "session": {"id": "session-1", "user": SAFE_USER}
    }

@app.get("/api/sessions")
def get_sessions():
    return {
        "status": "success",
        "sessions": [{"id": "session-1", "user": SAFE_USER}]
    }

@app.get("/api/dashboard-telemetry")
def get_telemetry():
    # Providing full strings to prevent .split() crashes
    return {
        "status": "online",
        "metrics": {
            "o2_concentration": "20.8% Vol",
            "ch4_firedamp": "0.22% LEL",
            "drill_speed": "310 RPM",
            "seismology": "Stable"
        }
    }

@app.post("/api/chat/send")
def handle_chat(payload: Dict[str, Any]):
    return {"status": "success", "response": "Connected"}
