import os
import joblib
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(
    title="Predictive Maintenance API",
    description="Machine Failure Prediction using Machine Learning",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://forge-sense-rho.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = "models/best_model.joblib"

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        "Trained model not found. Run train_model.py first."
    )

bundle = joblib.load(MODEL_PATH)
model = bundle["model"]
feature_columns = bundle["feature_columns"]


class MachineInput(BaseModel):
    machine_type: str = Field(pattern="^[LMH]$")
    air_temperature: float = Field(ge=250, le=350)
    process_temperature: float = Field(ge=250, le=400)
    rotational_speed: float = Field(ge=500, le=3000)
    torque: float = Field(ge=0, le=100)
    tool_wear: float = Field(ge=0, le=300)
    threshold: float = Field(default=0.50, ge=0.10, le=0.90)


@app.get("/")
def home():
    return {
        "message": "Predictive Maintenance API is running",
        "model": bundle["model_name"],
        "status": "Online"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/predict")
def predict_failure(data: MachineInput):

    try:
        sensor_values = {
            "type": data.machine_type,
            "air temperature": data.air_temperature,
            "process temperature": data.process_temperature,
            "rotational speed": data.rotational_speed,
            "torque": data.torque,
            "tool wear": data.tool_wear
        }

        input_data = pd.DataFrame([{
            column: sensor_values[
                column.split("[")[0].strip().lower()
            ]
            for column in feature_columns
        }])

        probability = float(
            model.predict_proba(input_data)[0][1]
        )

        prediction = (
            "Failure Risk"
            if probability >= data.threshold
            else "Normal"
        )

        return {
            "model": bundle["model_name"],
            "failure_probability": round(probability, 4),
            "failure_probability_percentage": round(
                probability * 100, 2
            ),
            "threshold": data.threshold,
            "prediction": prediction,
            "recommendation": (
                "Inspect the machine and schedule maintenance."
                if prediction == "Failure Risk"
                else "Continue routine monitoring."
            )
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )