from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import pandas as pd
from pathlib import Path


# Create FastAPI app
app = FastAPI(title="AI Payment Risk Manager")


# =========================
# CORS CONFIGURATION
# =========================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5177",
        "http://127.0.0.1:5177",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://ai-payment-risk-manager.vercel.app",
        "https://ai-payment-risk-manager-git-main-riaw2230-6528s-projects.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# LOAD TRAINED MODEL
# =========================
BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "backend" / "model" / "fraud_model.pkl"

model = joblib.load(MODEL_PATH)


# =========================
# TRANSACTION INPUT MODEL
# =========================
class Transaction(BaseModel):
    amount: float
    oldbalanceOrg: float
    newbalanceOrig: float
    oldbalanceDest: float
    newbalanceDest: float


# =========================
# HOME ROUTE
# =========================
@app.get("/")
def home():
    return {
        "message": "AI Payment Risk Manager API is running!"
    }


# =========================
# PREDICTION ROUTE
# =========================
@app.post("/predict")
def predict(transaction: Transaction):

    data = pd.DataFrame([{
        "amount": transaction.amount,
        "oldbalanceOrg": transaction.oldbalanceOrg,
        "newbalanceOrig": transaction.newbalanceOrig,
        "oldbalanceDest": transaction.oldbalanceDest,
        "newbalanceDest": transaction.newbalanceDest
    }])

    prediction = model.predict(data)[0]
    probability = model.predict_proba(data)[0][1]

    # Risk classification
    if probability >= 0.70:
        risk = "HIGH"
    elif probability >= 0.30:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    return {
        "fraud_prediction": int(prediction),
        "fraud_probability": round(float(probability), 4),
        "risk_level": risk
    }