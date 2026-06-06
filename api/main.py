from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

@app.get("/api/sessions")
def get_sessions():
    return {"status": "success", "sessions": []}

@app.get("/api/dashboard-telemetry")
def get_telemetry():
    return {
        "status": "online",
        "metrics": {
            "o2_concentration": "20.8%",
            "ch4_firedamp": "0.22%",
            "drill_speed": "310 RPM",
            "seismology": "Stable"
        }
    }

@app.post("/api/chat/send")
def handle_chat(payload: dict):
    return {
        "status": "success",
        "response": "Backend connection established. Telemetry loops running sync."
    }
