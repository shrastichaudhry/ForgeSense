import os
import sqlite3
from datetime import datetime

import joblib
import pandas as pd
import streamlit as st

from copilot import generate_recommendation

st.set_page_config(
    page_title="Predictive Maintenance AI",
    page_icon="⚙️",
    layout="wide"
)

MODEL_PATH = "models/best_model.joblib"
DB_PATH = "data/history.db"

os.makedirs("data", exist_ok=True)

# Database setup
def initialize_database():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT,
            machine_type TEXT,
            failure_probability REAL,
            prediction TEXT
        )
    """)
    conn.commit()
    conn.close()


initialize_database()


@st.cache_resource
def load_model():
    return joblib.load(MODEL_PATH)


if not os.path.exists(MODEL_PATH):
    st.error("Trained model not found. Run train_model.py first.")
    st.stop()

bundle = load_model()
model = bundle["model"]

# Sidebar
st.sidebar.title("⚙️ Maintenance Copilot")
page = st.sidebar.radio(
    "Navigation",
    [
        "Dashboard",
        "Failure Prediction",
        "AI Maintenance Copilot",
        "Prediction History",
        "About"
    ]
)

st.title("⚙️ Predictive Maintenance with AI Copilot")
st.caption("Machine Learning Based Industrial Equipment Failure Prediction")


# Dashboard
if page == "Dashboard":

    st.header("Project Dashboard")

    col1, col2, col3 = st.columns(3)

    conn = sqlite3.connect(DB_PATH)
    history = pd.read_sql_query(
        "SELECT * FROM predictions", conn
    )
    conn.close()

    col1.metric("Total Predictions", len(history))

    failures = (
        len(history[history["prediction"] == "Failure Risk"])
        if not history.empty else 0
    )

    col2.metric("High-Risk Predictions", failures)

    col3.metric(
        "Selected ML Model",
        bundle["model_name"]
    )

    st.subheader("Model Evaluation")

    metrics = bundle["metrics"]

    metric_cols = st.columns(4)

    metric_cols[0].metric(
        "Accuracy",
        f"{metrics['accuracy']:.2%}"
    )

    metric_cols[1].metric(
        "Precision",
        f"{metrics['precision']:.2%}"
    )

    metric_cols[2].metric(
        "Recall",
        f"{metrics['recall']:.2%}"
    )

    metric_cols[3].metric(
        "F1 Score",
        f"{metrics['f1']:.2%}"
    )

    if not history.empty:
        st.subheader("Recent Prediction History")
        st.dataframe(history.tail(10), use_container_width=True)


# Failure Prediction
elif page == "Failure Prediction":

    st.header("Machine Failure Prediction")

    st.write("Enter machine sensor readings.")

    with st.form("prediction_form"):

        machine_type = st.selectbox(
            "Machine Type",
            ["L", "M", "H"]
        )

        col1, col2 = st.columns(2)

        with col1:
            air_temp = st.number_input(
                "Air Temperature (K)",
                min_value=250.0,
                max_value=350.0,
                value=300.0
            )

            process_temp = st.number_input(
                "Process Temperature (K)",
                min_value=250.0,
                max_value=400.0,
                value=310.0
            )

            rotational_speed = st.number_input(
                "Rotational Speed (rpm)",
                min_value=500,
                max_value=3000,
                value=1500
            )

        with col2:
            torque = st.number_input(
                "Torque (Nm)",
                min_value=0.0,
                max_value=100.0,
                value=40.0
            )

            tool_wear = st.number_input(
                "Tool Wear (min)",
                min_value=0,
                max_value=300,
                value=100
            )

            threshold = st.slider(
                "Failure Alert Threshold",
                min_value=0.10,
                max_value=0.90,
                value=0.50,
                step=0.05
            )

        submitted = st.form_submit_button(
            "Predict Machine Failure",
            type="primary"
        )

    if submitted:

        # Prepare sensor values using the model's original feature names
        sensor_values = {
            "type": machine_type,
            "air temperature": air_temp,
            "process temperature": process_temp,
            "rotational speed": rotational_speed,
            "torque": torque,
            "tool wear": tool_wear
        }

        # Use exact feature names saved during model training
        feature_columns = bundle["feature_columns"]

        input_data = pd.DataFrame([{
            column: sensor_values[column.split("[")[0].strip().lower()]
            for column in feature_columns
        }])

        probability = float(
            model.predict_proba(input_data)[0][1]
        )

        prediction = (
            "Failure Risk"
            if probability >= threshold
            else "Normal"
        )

        st.session_state["last_prediction"] = prediction
        st.session_state["last_probability"] = probability
        st.session_state["last_sensor_data"] = input_data.iloc[0].to_dict()

        conn = sqlite3.connect(DB_PATH)

        conn.execute("""
            INSERT INTO predictions
            (timestamp, machine_type, failure_probability, prediction)
            VALUES (?, ?, ?, ?)
        """, (
            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            machine_type,
            probability,
            prediction
        ))

        conn.commit()
        conn.close()

        st.subheader("Prediction Result")

        col1, col2 = st.columns(2)

        col1.metric(
            "Failure Probability",
            f"{probability:.2%}"
        )

        col2.metric("Prediction", prediction)

        st.progress(probability)

        if prediction == "Failure Risk":
            st.error("Potential machine failure risk detected!")
            st.warning(
                "Inspect the machine and review maintenance requirements."
            )
        else:
            st.success("Machine classified as normal at the selected threshold.")


# AI Maintenance Copilot
elif page == "AI Maintenance Copilot":

    st.header("🤖 AI Maintenance Copilot")

    st.write(
        "Get maintenance guidance based on machine sensor readings "
        "or describe a machine problem."
    )

    query = st.text_area(
        "Describe the machine problem",
        placeholder="Example: My machine has high torque and temperature."
    )

    if st.button("Get Maintenance Recommendation"):

        if query.strip():

            results = generate_recommendation(query)

            for item in results:
                st.subheader(item["title"])
                st.write(item["advice"])

            st.info(
                "Recommendations are retrieved from a curated "
                "maintenance knowledge base. Verify findings "
                "with qualified maintenance personnel."
            )

        else:
            st.warning("Please describe the machine problem.")


# Prediction History
elif page == "Prediction History":

    st.header("Prediction History")

    conn = sqlite3.connect(DB_PATH)

    history = pd.read_sql_query(
        "SELECT * FROM predictions ORDER BY id DESC",
        conn
    )

    conn.close()

    if history.empty:
        st.info("No predictions available yet.")
    else:
        st.dataframe(history, use_container_width=True)

        csv = history.to_csv(index=False).encode("utf-8")

        st.download_button(
            "Download Prediction History",
            csv,
            "prediction_history.csv",
            "text/csv"
        )


# About
elif page == "About":

    st.header("About This Project")

    st.write("""
    Predictive Maintenance with AI Maintenance Copilot is an
    intelligent industrial maintenance system.

    **Technologies Used**

    - Python
    - Random Forest
    - XGBoost
    - Scikit-learn
    - Streamlit
    - TF-IDF and Cosine Similarity
    - SQLite
    - FastAPI
    - Docker

    **Main Features**

    1. Machine failure prediction.
    2. Failure probability estimation.
    3. AI-assisted maintenance recommendations.
    4. Prediction history tracking.
    5. Model performance monitoring.
    """)