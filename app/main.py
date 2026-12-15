from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import joblib
import pandas as pd
from pathlib import Path


# =========================
# CREATE FASTAPI APP
# =========================
app = FastAPI(title="AI Payment Risk Manager")


# =========================
# CORS CONFIGURATION
# =========================
app.add_middleware(
    CORSMiddleware,
    # Allow local frontend + Vercel deployments
    allow_origin_regex=r"https://.*\\.vercel\\.app",
    allow_origins=[
        "http://localhost:5177",
        "http://127.0.0.1:5177",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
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
    # Reject negative, NaN, and infinite values before inference.
    amount: float = Field(ge=0, allow_inf_nan=False)
    oldbalanceOrg: float = Field(ge=0, allow_inf_nan=False)
    newbalanceOrig: float = Field(ge=0, allow_inf_nan=False)
    oldbalanceDest: float = Field(ge=0, allow_inf_nan=False)
    newbalanceDest: float = Field(ge=0, allow_inf_nan=False)


# =========================
# HOME ROUTE
# =========================
@app.get("/")
def home():
    return {"message": "AI Payment Risk Manager API is running!"}


# =========================
# PREDICTION ROUTE
# =========================
@app.post("/predict")
def predict(transaction: Transaction):
    # Keep inference feature names and order aligned with training.
    features = [
        "amount",
        "oldbalanceOrg",
        "newbalanceOrig",
        "oldbalanceDest",
        "newbalanceDest",
    ]
    data = pd.DataFrame(
        [[
            transaction.amount,
            transaction.oldbalanceOrg,
            transaction.newbalanceOrig,
            transaction.oldbalanceDest,
            transaction.newbalanceDest,
        ]],
        columns=features,
    )

    prediction = model.predict(data)[0]
    probabilities = model.predict_proba(data)[0]
    classes = list(model.classes_)
    if 1 not in classes:
        raise RuntimeError("Loaded model does not contain the fraud class (1).")
    fraud_probability = float(probabilities[classes.index(1)])

    if fraud_probability >= 0.70:
        risk = "HIGH"
    elif fraud_probability >= 0.30:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    return {
        "fraud_prediction": int(prediction),
        "fraud_probability": round(fraud_probability, 4),
        "risk_level": risk,
    }
