# ml-service/main.py
# FastAPI ML service: Express server isi ko call karega.
# Chalao (ml-service folder se):  uvicorn main:app --reload --port 8000
# Docs / testing page:            http://localhost:8000/docs

from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from text_utils import clean_text  # training wali hi cleaning, taaki input same format mein ho

MODEL_PATH = Path(__file__).parent / "models" / "scam_model.joblib"

app = FastAPI(title="UPI Scam Detector - ML Service")

# Model server start hote hi ek baar load hota hai (har request pe dobara nahi)
model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None


class CheckRequest(BaseModel):
    # min_length / max_length: khaali ya bahut lamba text server pe aane hi nahi dena
    text: str = Field(..., min_length=1, max_length=2000)


def level_from_score(score: int) -> str:
    """Risk bands (UI ke saath same): 0-30 Safe, 31-69 Suspicious, 70-100 Scam"""
    if score >= 70:
        return "Scam"
    if score >= 31:
        return "Suspicious"
    return "Safe"


@app.get("/")
def home():
    return {"message": "ML service chal rahi hai", "model_loaded": model is not None}


@app.post("/predict")
def predict(req: CheckRequest):
    if model is None:
        # Model file nahi mili: pehle `python train_model.py` chalao
        raise HTTPException(status_code=503, detail="Model not trained yet. Run train_model.py")

    cleaned = clean_text(req.text)
    if not cleaned:
        raise HTTPException(status_code=422, detail="Text is empty after cleaning")

    prob = float(model.predict_proba([cleaned])[0][1])   # scam hone ki probability (0 se 1)
    score = round(prob * 100)                              # 0-100 risk score

    return {
        "risk_score": score,
        "level": level_from_score(score),
        "probability": round(prob, 4),
        "reasons": [],   # Day 5 mein yahan explainability (top words, URL signals) aayegi
    }
